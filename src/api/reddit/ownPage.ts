// Whether a user page is the visitor's own, as the extension knows it
// (real-time-extension src/src/bridge.ts, 'own-page', since 0.0.6.6). It
// answers yes, no or unknown from what it has stored, without asking Reddit,
// and never names the account that is signed in. With a yes comes since when
// others can't see that account, if they can't.
//
// The answer stays in the page's state. Nothing the site sends anywhere
// depends on it, except that one's own list is read through the extension.

import { askExtension } from './bridge'

export type WhosePage = {
  own: 'yes' | 'no' | 'unknown'
  // when the extension noticed that only its owner can see the account (ms)
  hiddenSince?: number
  // and that it's because Reddit suspended it (from 0.0.6.8)
  suspended?: true
  // or that it may be, as Reddit didn't say (from 0.0.6.9)
  unsure?: true
  // no check has read this account since its owner signed in (from 0.0.6.8)
  unchecked?: true
}

export const NOT_KNOWN: WhosePage = { own: 'unknown' }

const OWN_PAGE_MIN_VERSION = [0, 0, 6, 6]
// The list waits for the answer, which needs no request. Without one by then
// the page loads as it does where no extension runs.
const ANSWER_LIMIT_MS = 3000

export const getWhosePage = async (user: string): Promise<WhosePage> => {
  let timer: any
  const reply = await Promise.race([
    askExtension(
      OWN_PAGE_MIN_VERSION,
      { action: 'own-page', user },
      'reveddit-own-page',
      { user }
    ),
    new Promise<null>(resolve => {
      timer = setTimeout(() => resolve(null), ANSWER_LIMIT_MS)
    }),
  ])
  clearTimeout(timer)
  if (reply?.ok !== true) {
    return NOT_KNOWN
  }
  if (reply.own === 'no') {
    return { own: 'no' }
  }
  if (reply.own !== 'yes') {
    return NOT_KNOWN
  }
  return {
    own: 'yes',
    ...(Number.isFinite(reply.hiddenSince) && {
      hiddenSince: reply.hiddenSince,
      ...(reply.suspended === true && { suspended: true }),
      ...(reply.unsure === true && { unsure: true }),
    }),
    ...(reply.unchecked === true && { unchecked: true }),
  }
}
