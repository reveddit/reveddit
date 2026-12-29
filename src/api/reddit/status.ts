// Last-known outcome of each reddit transport, recorded where the attempts
// happen (jsonp.ts, bridge.ts) and read by error UIs, so "could not connect"
// messages can say which paths failed instead of guessing at a cause.
// In-memory only; resets on page load.

import { useSyncExternalStore } from 'react'
import {
  getShownExtensionStatus,
  getKnownExtensionVersion,
} from './extensionStatus'

export type TransportName = 'jsonp' | 'bridge' | 'apikey'

// The bridge's outcome when the extension refuses this tab: in Firefox, a
// private window or a container tab, where its requests would carry the
// regular window's Reddit login (the extension's isOtherIdentity)
export const BRIDGE_UNSUPPORTED_CONTEXT = 'refused (unsupported_context)'

const status: Record<TransportName, string> = {
  jsonp: 'untried',
  bridge: 'untried',
  apikey: 'untried',
}

const listeners = new Set<() => void>()

export const recordTransport = (name: TransportName, outcome: string) => {
  if (status[name] === outcome) return
  status[name] = outcome
  listeners.forEach(listener => listener())
}

export const getTransportStatus = (name: TransportName): string => status[name]

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// For UI that follows a transport's last outcome, like the site's banner
export const useTransportStatus = (name: TransportName): string =>
  useSyncExternalStore(subscribe, () => status[name])

// What went wrong with the visitor's own API key at its last request. Only a
// refusal says that the key is bad.
export const getKeyTrouble = (
  outcome = status.apikey
): '' | 'refused' | 'too_many' | 'no_answer' => {
  if (/^token mint failed|^HTTP 40[13]$/.test(outcome)) {
    return 'refused'
  }
  if (outcome === 'HTTP 429') {
    return 'too_many'
  }
  return /^HTTP 5|^network error$/.test(outcome) ? 'no_answer' : ''
}

// What came of a click that asked Reddit for more
export const getWhatFailed = () =>
  /budget_exhausted|rate_limited/.test(status.bridge) ||
  getKeyTrouble() === 'too_many'
    ? 'That is as much as Reddit answers for now. Wait a few minutes. '
    : "Reddit didn't answer. "

const capitalized = (words: string) => words[0].toUpperCase() + words.slice(1)

// For error UIs. The caller passes API-key state to avoid an import cycle with
// utils.
export const getTechnicalDetails = ({
  hasApiKey,
  message = '',
}: {
  hasApiKey: boolean
  // what the page's own request said
  message?: string
}): string => {
  const shown = getShownExtensionStatus()
  const version = getKnownExtensionVersion()
  const extension =
    shown === 'running'
      ? `running${version ? `, ${version}` : ''}`
      : shown === 'not-running'
        ? `turned off${version ? `, last seen as version ${version}` : ''}`
        : 'not found'
  const apiKey = !hasApiKey
    ? 'none'
    : status.apikey === 'untried'
      ? 'set, not tried'
      : status.apikey
  return [
    `Direct access to Reddit: ${status.jsonp}.`,
    `Extension: ${extension}.`,
    ...(shown === 'running' ? [`Its request: ${status.bridge}.`] : []),
    `API key: ${apiKey}.`,
    ...(message ? [`This page: ${capitalized(message)}.`] : []),
  ].join(' ')
}
