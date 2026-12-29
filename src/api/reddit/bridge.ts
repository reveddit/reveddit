// Client for the extension's reddit-data bridge (real-time-extension
// src/src/bridge.ts). The extension's background fetches run under
// host_permissions, so they bypass both page CORS and reddit's blocks on
// website-origin requests. Used for the endpoints JSONP cannot serve and as
// the fallback if reddit removes JSONP. The extension protects the user's own
// monitoring: it refuses with rate_limited/busy/budget_exhausted rather than
// queueing, and this client then falls back to JSONP (jsonp.ts), which spends
// the page's own budget instead, for the reads JSONP can serve.
//
// Two transports, one message shape:
// - Chrome/Edge: chrome.runtime.sendMessage(EXTENSION_ID, ...) via
//   externally_connectable
// - Firefox (no externally_connectable), and builds with another ID (Edge
//   Add-ons, unpacked): window.postMessage relayed by the content script
// The page's other questions go the same way (askExtension): which removed
// comments and posts it kept a copy of (localCopies.ts), and whose page this is
// (ownPage.ts).

import { recordTransport } from './status'
import {
  getExtensionStatus,
  getShownExtensionStatus,
  extensionStatusSettled,
  extensionRelayReady,
  getKnownExtensionVersion,
  getRunningExtensionVersion,
  noteExtensionStopped,
} from './extensionStatus'

declare const EXTENSION_ID: string

const BRIDGE_MIN_VERSION = [0, 0, 5, 21]
const BRIDGE_TIMEOUT_MS = 10000

// The version running in this browser, or the last one seen there. Whether it
// is running now comes from extensionStatus.ts.
export const getExtensionVersion = (): string | null =>
  getKnownExtensionVersion()

export const extensionSupportsBridge = (): boolean =>
  extensionVersionAtLeast(BRIDGE_MIN_VERSION)

export const extensionVersionAtLeast = (
  min: number[],
  v = getExtensionVersion()
): boolean => {
  try {
    if (!v) {
      return false
    }
    const parts = v.split('.').map(Number)
    for (let i = 0; i < min.length; i++) {
      const p = parts[i] || 0
      if (p > min[i]) {
        return true
      }
      if (p < min[i]) {
        return false
      }
    }
    return true
  } catch {
    return false
  }
}

// A miss (no listener/timeout) pauses bridge attempts briefly, not for the
// whole visit: a service worker that was still waking shouldn't cost the rest
// of the session. Refusals prove the bridge exists and clear the pause.
const BRIDGE_ABSENT_RETRY_MS = 60 * 1000
let bridgeAbsentUntil = 0

// Someone asks to try again
export const endBridgePause = () => {
  bridgeAbsentUntil = 0
}

const chromeRuntime = (): any => {
  try {
    const runtime = (window as any).chrome?.runtime
    return runtime?.sendMessage ? runtime : null
  } catch {
    return null
  }
}

// chrome.runtime's lastError when nothing is installed under the ID. Edge
// Add-ons and unpacked builds have other IDs, but their externally_connectable
// still puts chrome.runtime on reveddit pages.
const NO_RECEIVER =
  'Could not establish connection. Receiving end does not exist.'

const sendViaChrome = (message: object): Promise<any> =>
  new Promise((resolve, reject) => {
    const runtime = chromeRuntime()
    if (!runtime) {
      return reject(new Error('bridge unavailable'))
    }
    const timer = setTimeout(
      () => reject(new Error('bridge unavailable')),
      BRIDGE_TIMEOUT_MS
    )
    try {
      runtime.sendMessage(EXTENSION_ID, message, (resp: any) => {
        clearTimeout(timer)
        // lastError must be read to avoid an unchecked-error console warning
        const err = (window as any).chrome?.runtime?.lastError
        if (err?.message === NO_RECEIVER) {
          return reject(new Error(NO_RECEIVER))
        }
        if (err || !resp) {
          return reject(new Error('bridge unavailable'))
        }
        resolve(resp)
      })
    } catch {
      clearTimeout(timer)
      reject(new Error('bridge unavailable'))
    }
  })

let relayListening = false
let nextRelayID = 1
const relayPending = new Map<
  number,
  { type: string; resolve: (r: any) => void; timer: any }
>()

// relay names the content script's channel: it takes `${relay}-request` and
// answers `${relay}-response` with the same id
const sendViaRelay = async (relay: string, fields: object): Promise<any> => {
  // The content script starts relaying at document_idle, which can be well
  // after the extension's mark showed it running
  if (!(await extensionRelayReady())) {
    throw new Error('bridge unavailable')
  }
  return new Promise((resolve, reject) => {
    if (!relayListening) {
      relayListening = true
      window.addEventListener('message', e => {
        const d: any = e.data
        if (e.source !== window || !d || typeof d.id !== 'number') {
          return
        }
        const entry = relayPending.get(d.id)
        if (entry && d.type === entry.type) {
          relayPending.delete(d.id)
          clearTimeout(entry.timer)
          entry.resolve(d)
        }
      })
    }
    const id = nextRelayID++
    const timer = setTimeout(() => {
      relayPending.delete(id)
      reject(new Error('bridge unavailable'))
    }, BRIDGE_TIMEOUT_MS)
    relayPending.set(id, { type: `${relay}-response`, resolve, timer })
    window.postMessage(
      { type: `${relay}-request`, id, ...fields },
      window.location.origin
    )
  })
}

// Set once nothing answers at EXTENSION_ID, so the rest of this page load goes
// straight to the relay, which every build runs
let relayOnly = false
// Something did answer there on this page. When nothing does any more, the
// extension was turned off or removed, and its relay is gone as well.
let hasAnswered = false

// One message to the extension: at EXTENSION_ID while something answers there,
// else through the relay, whose response unwrap reads as the answer
export const sendToExtension = async (
  message: object,
  relay: string,
  fields: object,
  unwrap: (response: any) => any = response => response
): Promise<any> => {
  if (chromeRuntime() && !relayOnly) {
    try {
      const response = await sendViaChrome(message)
      hasAnswered = true
      return response
    } catch (e: any) {
      if (e?.message !== NO_RECEIVER) {
        throw e
      }
      if (hasAnswered) {
        noteExtensionStopped()
        throw e
      }
      relayOnly = true
    }
  }
  return unwrap(await sendViaRelay(relay, fields))
}

// A question the extension answers without asking Reddit. null when none that
// knows the question is running, or none answered.
export const askExtension = async (
  min: number[],
  message: object,
  relay: string,
  fields: object
): Promise<any> => {
  // As bridgeFetch: wait for the live check unless it expects no extension
  let status = getExtensionStatus()
  if (status === 'checking' && getShownExtensionStatus() !== 'absent') {
    status = await extensionStatusSettled()
  }
  // The running version, never the last one seen here
  if (
    status !== 'running' ||
    !extensionVersionAtLeast(min, getRunningExtensionVersion())
  ) {
    return null
  }
  try {
    const reply = await sendToExtension(
      message,
      relay,
      fields,
      response => response.reply
    )
    return reply && typeof reply === 'object' ? reply : null
  } catch {
    return null
  }
}

// Response-like result so existing .then(response => response.json()) chains
// work unchanged; rejects on refusal or absence so callers can fall back
const BRIDGE_BUSY_RETRY_MAX_MS = 20000

// The error says how its own request ended. By the time a page tells of it, the
// last outcome on record can be another request's.
const failWith = (outcome: string, error: Error, answer = {}) => {
  recordTransport('bridge', outcome)
  throw Object.assign(error, { ...answer, outcome })
}

// asOwner: a page of the visitor's own list, which the extension then also
// passes on while others can't see the account (0.0.6.6; older ones answer 404)
// subreddit: a thread's, where the page knows it. Once Reddit refuses the site's
// address, which has none, the extension opens the thread's web page, and the
// name spares it a redirect.
export const bridgeFetch = async (
  url: string,
  { asOwner = false, subreddit = '', isRetry = false } = {}
): Promise<any> => {
  const fields = {
    url,
    ...(asOwner && { own: true }),
    ...(subreddit && { subreddit }),
  }
  // Wait for the live check unless it expects no extension at all, which skips
  // the timeout when the extension is off
  let extensionStatus = getExtensionStatus()
  if (
    extensionStatus === 'checking' &&
    getShownExtensionStatus() !== 'absent'
  ) {
    extensionStatus = await extensionStatusSettled()
  }
  if (extensionStatus !== 'running') {
    failWith(
      extensionStatus === 'not-running' ? 'not running' : 'not detected',
      new Error('bridge unavailable')
    )
  }
  if (!extensionVersionAtLeast(BRIDGE_MIN_VERSION)) {
    failWith('needs update', new Error('bridge unavailable'))
  }
  if (Date.now() < bridgeAbsentUntil) {
    throw new Error('bridge unavailable')
  }
  let resp
  try {
    resp = await sendToExtension(
      { action: 'bridge-fetch', ...fields },
      'reveddit-bridge',
      fields
    )
  } catch (e: any) {
    const isOff = getExtensionStatus() !== 'running'
    if (!isOff) {
      bridgeAbsentUntil = Date.now() + BRIDGE_ABSENT_RETRY_MS
    }
    failWith(isOff ? 'not running' : 'no response', e)
  }
  bridgeAbsentUntil = 0
  if (!resp.ok) {
    // busy means the user's own monitoring cycle is in flight; it finishes
    // within seconds, so wait the suggested interval and ask once more before
    // giving up (JSONP, the other transport, rarely works any more)
    if (
      !isRetry &&
      resp.error === 'busy' &&
      typeof resp.retryAfterMs === 'number' &&
      resp.retryAfterMs > 0 &&
      resp.retryAfterMs <= BRIDGE_BUSY_RETRY_MAX_MS
    ) {
      await new Promise(r => setTimeout(r, resp.retryAfterMs))
      return bridgeFetch(url, { asOwner, subreddit, isRetry: true })
    }
    // rate_limited | busy | budget_exhausted | not_logged_in (no reddit login
    // in this browser; ConnectError says so) | no_identity (older versions) |
    // invalid url | http failure — the extension exists but declined; the
    // caller falls back to JSONP where JSONP can serve the read
    const reason = resp.error || resp.status
    // With what Reddit answered, for a caller that can tell more from it.
    // fromPages: the answer is that of Reddit's web page. gone: its data and its
    // web page both answered 404.
    failWith(`refused (${reason})`, new Error(`bridge refused: ${reason}`), {
      status: resp.status,
      data: resp.data,
      gone: resp.gone === true,
      fromPages: resp.from === 'pages',
    })
  }
  recordTransport('bridge', 'ok')
  return {
    ok: true,
    status: resp.status,
    json: async () => resp.data,
    headers: { get: (_name: string) => null },
    // read from Reddit's web pages, which show less
    fromPages: resp.from === 'pages',
  }
}
