// Client for the extension's local copies of removed comments (real-time-extension
// src/background.ts, 'local-copies' and 'local-copy'). The extension keeps
// copies of comments its user read on Reddit, in this browser only. A page here
// may ask which of the removed comments it shows have such a copy, and gets a
// copy's words only for a click on that comment's button. Nothing here sends
// them anywhere else, and the extension reads nothing of Reddit's to answer.
// The ids and copies stay in this module's memory and LocalCopy's state, never
// in the site's comment data (itemsLookup, the store, localStorage, the URL),
// so nothing the site sends to api.reveddit.com depends on them.
//
// The extension answers for the page it hears from, by its address: a thread
// gets only copies from that thread, a profile only that person's, a
// community's comments page only that community's, any other page none.
//
// The transports are bridge.ts's: externally_connectable at EXTENSION_ID where
// something answers there, else the content script's relay, as
// reveddit-copies-request answered by reveddit-copies-response.

import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { sendToExtension, extensionVersionAtLeast } from './bridge'
import {
  getExtensionStatus,
  getShownExtensionStatus,
  extensionStatusSettled,
  getRunningExtensionVersion,
} from './extensionStatus'

const COPIES_MIN_VERSION = [0, 0, 6, 2]
// The most ids the extension takes in one ask, and the ids it takes: comments
export const MAX_IDS = 500
const COMMENT_ID = /^t1_[a-z0-9]{1,13}$/
// The pages the extension answers with copies (DefaultLayout's page_type)
export const COPY_PAGES = new Set(['thread', 'user', 'subreddit_comments'])

export type LocalCopy = {
  id: string
  author: string
  html: string
  created?: number
  score?: number
  readAt: number
  removedAt: number
  byReddit?: true
}

// The extension's refusals (forbidden, not_found, bad_request), or unavailable
// when nothing answered or no extension that answers is running. A private
// window, a container tab and keeping copies switched off are answered as if
// nothing were kept, so the page can't tell them apart; earlier builds of
// 0.0.6.2 said off or unsupported_context, still passed on here.
export type Answer<T> = ({ ok: true } & T) | { ok: false; error: string }

const unavailable = { ok: false as const, error: 'unavailable' }

const ask = async (message: object): Promise<any> => {
  // As bridgeFetch: wait for the live check unless it expects no extension
  let status = getExtensionStatus()
  if (status === 'checking' && getShownExtensionStatus() !== 'absent') {
    status = await extensionStatusSettled()
  }
  // The running version, never the last one seen here
  if (
    status !== 'running' ||
    !extensionVersionAtLeast(COPIES_MIN_VERSION, getRunningExtensionVersion())
  ) {
    return null
  }
  try {
    const reply = await sendToExtension(
      message,
      'reveddit-copies',
      { message },
      response => response.reply
    )
    return reply && typeof reply === 'object' ? reply : null
  } catch {
    return null
  }
}

const refusal = (reply: any) =>
  reply && reply.ok === false && typeof reply.error === 'string'
    ? { ok: false as const, error: reply.error }
    : unavailable

// Which of ids, removed comments this page shows, the extension holds a copy of
export const localCopyIds = async (
  ids: string[]
): Promise<Answer<{ ids: string[] }>> => {
  const asked = [...new Set(ids)].filter(id => COMMENT_ID.test(id))
  if (!asked.length || asked.length > MAX_IDS) {
    return { ok: false, error: 'bad_request' }
  }
  const reply = await ask({ action: 'local-copies', ids: asked })
  if (reply?.ok === true && Array.isArray(reply.ids)) {
    return { ok: true, ids: asked.filter(id => reply.ids.includes(id)) }
  }
  return refusal(reply)
}

const isFiniteOrMissing = (value: unknown) =>
  value === undefined || Number.isFinite(value)

const isCopy = (copy: any, id: string): copy is LocalCopy =>
  Boolean(copy) &&
  copy.id === id &&
  typeof copy.author === 'string' &&
  typeof copy.html === 'string' &&
  copy.html !== '' &&
  Number.isFinite(copy.readAt) &&
  Number.isFinite(copy.removedAt) &&
  isFiniteOrMissing(copy.created) &&
  isFiniteOrMissing(copy.score)

// One comment's copy, asked for on a click of its button
export const localCopy = async (
  id: string
): Promise<Answer<{ copy: LocalCopy }>> => {
  if (!COMMENT_ID.test(id)) {
    return { ok: false, error: 'bad_request' }
  }
  const reply = await ask({ action: 'local-copy', id })
  if (reply?.ok === true) {
    return isCopy(reply.copy, id) ? { ok: true, copy: reply.copy } : unavailable
  }
  return refusal(reply)
}

// Which removed comments shown here have copies, kept by the address they
// were asked from. Each comment is asked about once per address, as the page
// shows it removed, and the comments a render shows go together in asks of up
// to MAX_IDS.
type Page = { asked: Set<string>; held: Set<string>; waiting: string[] }
const pages = new Map<string, Page>()
const listeners = new Set<() => void>()

const pageAt = (path: string): Page => {
  let page = pages.get(path)
  if (!page) {
    page = { asked: new Set(), held: new Set(), waiting: [] }
    pages.set(path, page)
  }
  return page
}

const askWaiting = async (path: string) => {
  const page = pageAt(path)
  const ids = page.waiting
  page.waiting = []
  for (let i = 0; i < ids.length; i += MAX_IDS) {
    // An ask goes out with the address shown, so ids noted on a page left
    // since wait for its next showing
    if (window.location.pathname !== path) {
      ids.slice(i).forEach(id => page.asked.delete(id))
      return
    }
    const batch = ids.slice(i, i + MAX_IDS)
    const answer = await localCopyIds(batch)
    if (!answer.ok) {
      // unanswered: asked again when the page next shows them
      batch.forEach(id => page.asked.delete(id))
    } else if (answer.ids.length) {
      answer.ids.forEach(id => page.held.add(id))
      listeners.forEach(listener => listener())
    }
  }
}

export const noteRemovedComment = (
  id: string,
  path = window.location.pathname
) => {
  const page = pageAt(path)
  if (page.asked.has(id) || !COMMENT_ID.test(id)) {
    return
  }
  page.asked.add(id)
  page.waiting.push(id)
  if (page.waiting.length === 1) {
    setTimeout(() => askWaiting(path), 0)
  }
}

export const hasLocalCopy = (id: string, path = window.location.pathname) =>
  Boolean(pages.get(path)?.held.has(id))

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Whether the extension holds a copy of this comment, which the page shows as
// removed (by moderators or Reddit, never its author's deletion)
export const useHasLocalCopy = (id: string, removed: boolean): boolean => {
  // A move within the site renders again, and asks from the new address
  useLocation()
  const path = window.location.pathname
  useEffect(() => {
    if (removed) {
      noteRemovedComment(id, path)
    }
  }, [id, removed, path])
  return useSyncExternalStore(
    subscribe,
    () => removed && hasLocalCopy(id, path)
  )
}
