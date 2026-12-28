// Client for the extension's local copies of removed comments and posts
// (real-time-extension src/background.ts, 'local-copies' and 'local-copy'). The
// extension keeps copies of what its user read on Reddit, in this browser only.
// A page here may ask which of the removed comments and posts it shows have such
// a copy, and gets a copy's words only for a click on that item's button.
// Nothing here sends them anywhere else, and the extension reads nothing of
// Reddit's to answer.
// The ids and copies stay in this module's memory and LocalCopy's state, never
// in the site's comment data (itemsLookup, the store, localStorage, the URL),
// so nothing the site sends to api.reveddit.com depends on them.
//
// The extension answers for the page it hears from, by its address: a thread
// gets only copies from that thread, a profile only that person's, a
// community's page only that community's, any other page none.
//
// The transports are bridge.ts's: externally_connectable at EXTENSION_ID where
// something answers there, else the content script's relay, as
// reveddit-copies-request answered by reveddit-copies-response.

import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { askExtension } from './bridge'

const COPIES_MIN_VERSION = [0, 0, 6, 2]
// The first that answers for posts: one before it refuses an ask that names any
const POSTS_MIN_VERSION = [0, 0, 6, 9]
// The most ids the extension takes in one ask, and the ids it takes: comments
// and posts
export const MAX_IDS = 500
const COPY_ID = /^t[13]_[a-z0-9]{1,13}$/
const isOfPost = (id: string) => id.startsWith('t3_')
// The pages the extension answers with copies (DefaultLayout's page_type)
export const COPY_PAGES = new Set([
  'thread',
  'user',
  'subreddit_comments',
  'subreddit_posts',
])

// A post's has its title, and its link where it had one off Reddit. Its html is
// empty where it has no text.
export type LocalCopy = {
  id: string
  author: string
  html: string
  created?: number
  score?: number
  readAt: number
  removedAt: number
  byReddit?: true
  title?: string
  link?: string
}

// The extension's refusals (forbidden, not_found, bad_request), or unavailable
// when nothing answered or no extension that answers is running. A private
// window, a container tab and keeping copies switched off are answered as if
// nothing were kept, so the page can't tell them apart; earlier builds of
// 0.0.6.2 said off or unsupported_context, still passed on here.
export type Answer<T> = ({ ok: true } & T) | { ok: false; error: string }

const unavailable = { ok: false as const, error: 'unavailable' }

const ask = (message: object, ofPosts: boolean) =>
  askExtension(
    ofPosts ? POSTS_MIN_VERSION : COPIES_MIN_VERSION,
    message,
    'reveddit-copies',
    { message }
  )

const refusal = (reply: any) =>
  reply && reply.ok === false && typeof reply.error === 'string'
    ? { ok: false as const, error: reply.error }
    : unavailable

const namedIn = (list: unknown, ids: string[]) =>
  Array.isArray(list) ? ids.filter(id => list.includes(id)) : []

type Found = { ids: string[]; linkOnly?: string[]; titleOnly?: string[] }

// Which of ids, removed comments or posts this page shows, the extension holds a
// copy of, and which of those are posts kept with no text: with a link, or with
// the title alone
export const localCopyIds = async (ids: string[]): Promise<Answer<Found>> => {
  const asked = [...new Set(ids)].filter(id => COPY_ID.test(id))
  if (!asked.length || asked.length > MAX_IDS) {
    return { ok: false, error: 'bad_request' }
  }
  const reply = await ask(
    { action: 'local-copies', ids: asked },
    asked.some(isOfPost)
  )
  if (reply?.ok === true && Array.isArray(reply.ids)) {
    const held = namedIn(reply.ids, asked)
    const linkOnly = namedIn(reply.linkOnly, held)
    const titleOnly = namedIn(reply.titleOnly, held)
    return {
      ok: true,
      ids: held,
      ...(linkOnly.length && { linkOnly }),
      ...(titleOnly.length && { titleOnly }),
    }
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
  (isOfPost(id)
    ? typeof copy.title === 'string' &&
      copy.title !== '' &&
      (copy.link === undefined || typeof copy.link === 'string')
    : copy.html !== '') &&
  Number.isFinite(copy.readAt) &&
  Number.isFinite(copy.removedAt) &&
  isFiniteOrMissing(copy.created) &&
  isFiniteOrMissing(copy.score)

// One comment's or post's copy, asked for on a click of its button
export const localCopy = async (
  id: string
): Promise<Answer<{ copy: LocalCopy }>> => {
  if (!COPY_ID.test(id)) {
    return { ok: false, error: 'bad_request' }
  }
  const reply = await ask({ action: 'local-copy', id }, isOfPost(id))
  if (reply?.ok === true) {
    return isCopy(reply.copy, id) ? { ok: true, copy: reply.copy } : unavailable
  }
  return refusal(reply)
}

// Which removed comments and posts shown here have copies, kept by the page they
// were asked from. Each is asked about once per page, as it shows removed there,
// and those a render shows go together in asks of up to MAX_IDS, posts apart
// from comments, which earlier extensions answer for too.
export type Held = 'words' | 'link' | 'title'
type Page = { asked: Set<string>; held: Map<string, Held>; waiting: string[] }
const pages = new Map<string, Page>()
const listeners = new Set<() => void>()

// The page at an address. A thread is one page, as it is to the extension,
// though going from comment to comment changes its address.
const keyOf = (path: string) =>
  /\/comments\/[a-z0-9]+/i.exec(path)?.[0].toLowerCase() ?? path

const pageAt = (key: string): Page => {
  let page = pages.get(key)
  if (!page) {
    page = { asked: new Set(), held: new Map(), waiting: [] }
    pages.set(key, page)
  }
  return page
}

const askWaiting = async (key: string) => {
  const page = pageAt(key)
  const ids = page.waiting
  page.waiting = []
  const kinds = [ids.filter(id => !isOfPost(id)), ids.filter(isOfPost)]
  const batches = kinds.flatMap(ofKind =>
    Array.from({ length: Math.ceil(ofKind.length / MAX_IDS) }, (_, i) =>
      ofKind.slice(i * MAX_IDS, (i + 1) * MAX_IDS)
    )
  )
  for (const [i, batch] of batches.entries()) {
    // An ask goes out with the address shown, so ids noted on a page left
    // since wait for its next showing
    if (keyOf(window.location.pathname) !== key) {
      batches
        .slice(i)
        .flat()
        .forEach(id => page.asked.delete(id))
      return
    }
    const answer = await localCopyIds(batch)
    if (answer.ok && answer.ids.length) {
      answer.ids.forEach(id => page.held.set(id, 'words'))
      answer.linkOnly?.forEach(id => page.held.set(id, 'link'))
      answer.titleOnly?.forEach(id => page.held.set(id, 'title'))
      listeners.forEach(listener => listener())
    }
    // Unanswered, or answered for the page shown since, which has none of
    // these: asked again when this one next shows them
    if (!answer.ok || keyOf(window.location.pathname) !== key) {
      batch
        .filter(id => !page.held.has(id))
        .forEach(id => page.asked.delete(id))
    }
  }
}

export const noteRemoved = (id: string, path = window.location.pathname) => {
  const key = keyOf(path)
  const page = pageAt(key)
  if (page.asked.has(id) || !COPY_ID.test(id)) {
    return
  }
  page.asked.add(id)
  page.waiting.push(id)
  if (page.waiting.length === 1) {
    setTimeout(() => askWaiting(key), 0)
  }
}

export const heldCopy = (id: string, path = window.location.pathname) =>
  pages.get(keyOf(path))?.held.get(id)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// What the extension holds of this comment or post, which the page shows as
// removed (by moderators or Reddit, never its author's deletion): its words, or
// of a post kept with no text its title and link, or its title alone
export const useHeldCopy = (id: string, removed: boolean): Held | undefined => {
  // A move within the site renders again, and asks from the new address
  useLocation()
  const path = window.location.pathname
  useEffect(() => {
    if (removed) {
      noteRemoved(id, path)
    }
  }, [id, removed, path])
  return useSyncExternalStore(subscribe, () =>
    removed ? heldCopy(id, path) : undefined
  )
}

export const useHasLocalCopy = (id: string, removed: boolean) =>
  Boolean(useHeldCopy(id, removed))
