// The words of the visitor's own removed comments in a thread, and of their
// removed post, as the extension has them stored (real-time-extension
// src/src/bridge.ts, 'own-words', since 0.0.6.6). Their user page here shows
// them too. Reddit is asked nothing, whichever way the thread was read.
//
// They stay in the page's state (hooks/ownWords.ts), never in the site's comment
// data (itemsLookup, the store, the URL), so nothing the site sends anywhere
// depends on them.

import { askExtension } from './bridge'

const OWN_WORDS_MIN_VERSION = [0, 0, 6, 6]
// The most names the extension takes in one ask, and the names it takes
const MAX_IDS = 500
const ITEM_NAME = /^t[13]_[a-z0-9]{1,13}$/

export type OwnWords = {
  author: string
  // a comment's
  body?: string
  // a post's
  title?: string
  selftext?: string
}

const isText = (value: unknown): value is string => typeof value === 'string'

// By name. Of names, the removed items that the thread at this address shows.
export const getOwnWords = async (
  names: string[]
): Promise<Record<string, OwnWords>> => {
  const asked = [...new Set(names)].filter(name => ITEM_NAME.test(name))
  const found: Record<string, OwnWords> = {}
  for (let i = 0; i < asked.length; i += MAX_IDS) {
    const ids = asked.slice(i, i + MAX_IDS)
    const reply = await askExtension(
      OWN_WORDS_MIN_VERSION,
      { action: 'own-words', ids },
      'reveddit-own-words',
      { ids }
    )
    if (reply?.ok !== true || !isText(reply.author) || !reply.author) {
      continue
    }
    for (const id of ids) {
      const { body, title, selftext } = reply.words?.[id] || {}
      if (id.startsWith('t1_')) {
        if (isText(body) && body) {
          found[id] = { author: reply.author, body }
        }
      } else if (isText(title) && isText(selftext)) {
        found[id] = { author: reply.author, title, selftext }
      }
    }
  }
  return found
}
