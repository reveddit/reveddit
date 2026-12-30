import { get, put } from 'utils'

// Which answers are open when the page is opened

// On someone's first visit
export const FIRST_IDS = ['description', 'need', 'true']

const FIRST_VISIT_AT = 'firstFaqVisitAt'
const FIRST_VISIT_MS = 60 * 60 * 1000

// It lasts an hour, so that a reload, or going back to this page, doesn't close
// what someone reads. A link to a topic doesn't start it.
const isFirstVisit = (canStart: boolean) => {
  try {
    const startedAt = get(FIRST_VISIT_AT)
    if (!startedAt && canStart) {
      put(FIRST_VISIT_AT, Date.now())
    }
    return startedAt ? Date.now() - startedAt < FIRST_VISIT_MS : canStart
  } catch {
    // storage blocked: nobody knows
    return canStart
  }
}

// A link that names an answer, or a topic, leads there past the first ones
export const getFirstOpen = (hash: string, named: string): string[] => {
  if (named) {
    return [named]
  }
  return isFirstVisit(!hash) ? FIRST_IDS : []
}
