import { www_reddit, www_reddit_slash } from 'api/reddit'
import { getCustomClientID } from 'utils'
import { recordTransport } from './status'

declare const REDDIT_API_CLIENT_ID: string

// Token for reddit API
let token: string | undefined, expires: number | undefined

// Reddit deletes app registrations; a mint that ends without a token means
// this session cannot use oauth, and redditFetch then routes over the public
// transports instead of firing unauthenticated oauth calls that fail as
// opaque CORS errors. Set on ANY tokenless outcome: reddit omits CORS headers
// on error responses, so a dead key's 401 reaches JS as a rejected fetch,
// indistinguishable from offline (where jsonp/bridge fail too, harmlessly).
// Also set when oauth.reddit.com refuses a read: a 401, or a 403 the key check
// confirms (markCustomKeyDead).
let custom_key_mint_failed = false
// A read that fails as a network error only rests the key (pauseCustomKey): an
// offline moment, a network change, or an error answer without CORS headers
// looks the same as a refusal. The first rest is short, since a visitor with
// no public route has no reads during one. A network error after a rest ended,
// with no answer from the key since, doubles it, up to the JSONP pause's
// length, which is also the window Reddit counts its rate limit over. Any
// answer the page can read from the key ends the rest (customKeyAnswered).
// getToken reads the flag above, not this, so a rest doesn't stop token
// renewal.
const FIRST_REST_MS = 60 * 1000
const LONGEST_REST_MS = 10 * 60 * 1000
let custom_key_paused_until = 0
// the last rest's length; 0 once the key answered after it
let custom_key_rest_ms = 0
// whether to leave the key out of reads now: refused, or resting
export const customKeyMintFailed = () =>
  custom_key_mint_failed || Date.now() < custom_key_paused_until
// whether Reddit refused the key for the session
export const customKeyRefused = () => custom_key_mint_failed
// A key whose token Reddit refuses on a read is as dead for the session as one
// whose mint was refused (redditFetch, jsonp.ts)
export const markCustomKeyDead = () => {
  custom_key_mint_failed = true
}
export const pauseCustomKey = () => {
  const now = Date.now()
  if (now >= custom_key_paused_until) {
    custom_key_rest_ms = custom_key_rest_ms
      ? Math.min(2 * custom_key_rest_ms, LONGEST_REST_MS)
      : FIRST_REST_MS
  }
  custom_key_paused_until = now + custom_key_rest_ms
}
export const customKeyAnswered = () => {
  custom_key_paused_until = 0
  custom_key_rest_ms = 0
}

let client_id: string = REDDIT_API_CLIENT_ID

const getToken = async () => {
  // already have an unexpired token
  if (token !== undefined && expires > Date.now() / 1000) {
    return Promise.resolve(token)
  }
  // don't repeat a mint that reddit already refused
  if (custom_key_mint_failed) {
    return null
  }
  const user_client_id = getCustomClientID()
  // use user-set client ID if it exists and is non-empty, otherwise use Reveddit client ID
  client_id = user_client_id || client_id

  if (!client_id) {
    console.error('REDDIT_API_CLIENT_ID is undefined')
    return null
  }
  // Headers for getting reddit api token
  const tokenInit = {
    headers: {
      Authorization: 'Basic ' + window.btoa(client_id + ':'),
      'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
    },
    method: 'POST',
    body: `grant_type=${encodeURIComponent('https://oauth.reddit.com/grants/installed_client')}&device_id=DO_NOT_TRACK_THIS_DEVICE`,
  }

  return window
    .fetch(www_reddit + '/api/v1/access_token', tokenInit)
    .then(response => response.json())
    .then(response => {
      token = response.access_token
      expires = Date.now() / 1000 + response.expires_in - 1
      if (!token) {
        // reddit answers 401 {"message": "Unauthorized"} for deleted apps
        if (getCustomClientID()) {
          custom_key_mint_failed = true
        }
        recordTransport(
          'apikey',
          `token mint failed (${response.message || response.error || 'no token'})`
        )
      }
      return token
    })
    .catch(() => {
      if (getCustomClientID()) {
        custom_key_mint_failed = true
      }
      recordTransport('apikey', 'token mint failed (unreadable or network)')
      return null
    })
}

// Get header for general api calls
export const getAuth = async (host?: string) => {
  if (host === www_reddit_slash) {
    return {}
  }
  // Reddit deleted Reveddit's registered apps in 2026, so there is no token to
  // mint. Requests go unauthenticated over the JSONP transport (see jsonp.ts)
  // unless the user supplied their own API key in Settings.
  if (!getCustomClientID()) {
    return {}
  }
  const token = await getToken()
  if (token) {
    return {
      headers: {
        Authorization: `bearer ${token}`,
        'Accept-Language': 'en',
      },
    }
  }
  return {}
}
