import { describe, expect, it, vi } from 'vitest'
import { getListing } from 'data_processing/listing'
import {
  ANTI_EVIL_REMOVED,
  COLLAPSED,
  LOCKED,
  STILL_UP,
  UNKNOWN_REMOVED,
} from 'components/common/RemovedBy'

// the store and the labels pull in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('data_processing/comments', () => ({
  modlogSaysBotRemoved: () => false,
}))
vi.mock('state', () => ({
  removedFilter_types: {
    all: 'all',
    removed: 'removed',
    not_removed: 'not_removed',
  },
  localSort_types: { date: 'date', score: 'score' },
}))

const HOUR = 3600
const now = Math.floor(Date.now() / 1000)

let made = 0
const item = (hoursAgo, extra = {}) => ({
  id: String(++made),
  name: 't1_' + made,
  author: 'sample_reader',
  subreddit: 'gardening',
  body: 'words',
  score: 1,
  created_utc: now - hoursAgo * HOUR,
  ...extra,
})

const state = (items, extra = {}) => ({
  items,
  removedFilter: 'removed',
  removedByFilter: {},
  exclude_action: false,
  tagsFilter: {},
  exclude_tag: false,
  localSort: 'date',
  localSortReverse: false,
  moderators: {},
  moderated_subreddits: {},
  authors: {},
  author_fullnames: {},
  ...extra,
})

const list = (gs, extra = {}) =>
  getListing({ gs, page_type: 'subreddit_comments', ...extra })

const removed = { removed: true, removedby: UNKNOWN_REMOVED }
const collapsed = { collapsed: true, score: 3 }

describe('getListing', () => {
  it('counts the removed ones and shows them, in the order chosen', () => {
    const old = item(9, removed)
    const recent = item(2, removed)
    const listing = list(state([old, item(5), recent]))
    expect(listing.shownItems).toEqual([recent, old])
    expect(listing.numRemoved).toBe(2)
    expect(listing.numMatching).toBe(3)
  })

  it('adds the first of each kind that is only harder to see', () => {
    const first = item(3, collapsed)
    const second = item(6, collapsed)
    const orphan = item(7, { parent_removed_label: 'removed' })
    const items = [second, first, orphan, item(4, removed), item(1)]
    const listing = list(state(items))
    expect(listing.shownItems.map(x => x.id)).toEqual(
      [first, items[3], orphan].map(x => x.id)
    )
    expect(listing.numHarder).toBe(3)
    expect(listing.numHarderShown).toBe(2)
    expect(list(state(items), { showsAllHarder: true }).numHarderShown).toBe(3)
  })

  it('leaves those out once a reason or a tag is chosen', () => {
    const items = [item(1, collapsed), item(2, removed)]
    const byReason = state(items, {
      removedByFilter: { [UNKNOWN_REMOVED]: true },
    })
    expect(list(byReason).shownItems).toEqual([items[1]])
    const byTag = state(items, { tagsFilter: { is_op: true } })
    expect(list(byTag).numHarder).toBe(0)
  })

  it('shows what is asked for by name, removed or not', () => {
    const locked = item(1, { locked: true })
    const items = [locked, item(2, removed), item(3)]
    const only = action =>
      list(state(items, { removedByFilter: { [action]: true } })).shownItems
    expect(only(LOCKED)).toEqual([locked])
    expect(only(STILL_UP)).toEqual([items[2]])
  })

  it('can hide the chosen reasons instead', () => {
    const byReddit = item(1, { removedby_evil: ANTI_EVIL_REMOVED })
    const items = [byReddit, item(2, removed)]
    const gs = state(items, {
      removedByFilter: { [ANTI_EVIL_REMOVED]: true },
      exclude_action: true,
    })
    expect(list(gs).shownItems).toEqual([items[1]])
  })

  it('goes by both ends of a number, and by zero', () => {
    const items = [-4, 0, 3, 12].map((score, i) =>
      item(i, { ...removed, score })
    )
    const scores = extra =>
      list(state(items, extra)).shownItems.map(x => x.score)
    expect(scores({ score_min: 0, score_max: 3 })).toEqual([0, 3])
    expect(scores({ score_max: 0 })).toEqual([-4, 0])
    expect(scores({ score_min: '-4', score_max: '' })).toEqual([-4, 0, 3, 12])
  })

  it('lets items through that do not have the number, but not unknown accounts', () => {
    const items = [item(1, removed)]
    expect(list(state(items, { num_comments_min: 5 })).numRemoved).toBe(1)
    expect(list(state(items, { account_age_min: 5 })).numRemoved).toBe(0)
  })

  it('finds words, phrases and what lacks a word', () => {
    const items = ['Blight on basil', 'Basil in pots', 'Rain water'].map(body =>
      item(1, { ...removed, body })
    )
    const bodies = keywords =>
      list(state(items, { keywords })).shownItems.map(x => x.body)
    expect(bodies('basil')).toHaveLength(2)
    expect(bodies('basil -blight')).toEqual(['Basil in pots'])
    expect(bodies('"in pots"')).toEqual(['Basil in pots'])
    expect(bodies('nothing')).toEqual([])
  })

  it("looks for words in a thread's comments, not in its title", () => {
    const comment = item(1, { body: 'compost', link_title: 'Slugs again' })
    const gs = state([comment], { removedFilter: 'all', keywords: 'slugs' })
    expect(getListing({ gs, page_type: 'thread' }).shownItems).toEqual([])
    expect(getListing({ gs, page_type: 'user' }).shownItems).toEqual([comment])
  })

  it('counts each category as if it was chosen', () => {
    const items = [
      item(1, removed),
      item(2, { ...removed, subreddit: 'baking' }),
      item(3, { subreddit: 'baking' }),
    ]
    const gs = state(items, { categoryFilter_subreddit: 'baking' })
    const listing = list(gs, {
      category: 'subreddit',
      category_unique_field: 'subreddit',
    })
    expect(listing.shownItems).toEqual([items[1]])
    expect(listing.numMatching).toBe(2)
    expect(listing.countsByCategory).toEqual({ gardening: 1, baking: 1 })
    expect(listing.countAction(UNKNOWN_REMOVED)).toBe(1)
    expect(listing.countAction(COLLAPSED)).toBe(0)
  })
})
