import { describe, expect, it, vi } from 'vitest'
import {
  getExactWords,
  getListing,
  getPlainWords,
  isNumberKnown,
} from 'data_processing/listing'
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

const post = (hoursAgo, extra = {}) => {
  const made = item(hoursAgo, { title: 'A title', selftext: '', ...extra })
  return { ...made, name: 't3_' + made.id, body: undefined }
}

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

  it("finds words in a post's own text, and as they read on the page", () => {
    const items = [
      post(1, { ...removed, selftext: 'Salt &amp; vinegar, 5 &gt; 3' }),
      post(2, { ...removed, title: 'Slugs &lt;3 beer' }),
      item(3, { ...removed, body: 'It\u2019s basil' }),
    ]
    const found = keywords =>
      list(state(items, { keywords })).shownItems.map(x => items.indexOf(x))
    expect(found('vinegar')).toEqual([0])
    expect(found('&')).toEqual([0])
    expect(found('"5 > 3"')).toEqual([0])
    expect(found('<3')).toEqual([1])
    expect(found("it's")).toEqual([2])
  })

  it('measures a post by its own points, age and length', () => {
    const long = post(2, { ...removed, score: 40, selftext: 'x'.repeat(200) })
    const comment = item(1, { ...removed, link_score: 3 })
    const only = extra => list(state([comment, long], extra)).shownItems
    expect(only({ link_score_min: 10 })).toEqual([long])
    expect(only({ link_age_min: 90 })).toContain(long)
    expect(only({ link_age_max: 90 })).not.toContain(long)
    expect(only({ comment_length_min: 100 })).toEqual([long])
  })

  it('offers no filter for a number Reddit never gave', () => {
    const gs = state([item(1, { score: 5 }), post(2, { score: 9 })])
    expect(isNumberKnown(gs, 'score')).toBe(true)
    // the posts have it, but only as the points they have anyway
    expect(isNumberKnown(gs, 'link_score')).toBe(false)
  })

  it('still shows an example of what is harder to see while reasons are hidden', () => {
    const items = [item(1, collapsed), item(2, removed)]
    const hidden = reason =>
      list(
        state(items, {
          removedByFilter: { [reason]: true },
          exclude_action: true,
        })
      )
    expect(hidden(ANTI_EVIL_REMOVED).shownItems).toEqual(items)
    expect(hidden(COLLAPSED).shownItems).toEqual([items[1]])
  })

  it('knows how many "Show all" would show', () => {
    const items = [item(1, { locked: true }), item(2, removed), item(3)]
    expect(list(state(items)).numWithAll).toBe(3)
    const byReason = { removedByFilter: { [LOCKED]: true } }
    expect(list(state(items, byReason)).numWithAll).toBe(3)
    expect(
      list(state(items, { ...byReason, exclude_action: true })).numWithAll
    ).toBe(2)
  })
})

// The extension reads Reddit's web pages once Reddit refuses its data. A page
// doesn't say of every post in a list whether others can see it.
describe('posts that Reddit says nothing of', () => {
  it('are counted apart from those that are up or were removed', () => {
    const items = [
      post(1, { is_robot_indexable: true }),
      post(1, { is_robot_indexable: false, ...removed }),
      post(1, removed),
      post(1, { is_crosspostable: true }),
      post(1),
      post(1),
      item(1),
    ]
    expect(list(state(items))).toMatchObject({
      numMatching: 7,
      numMatchingPosts: 6,
      numRemovedPosts: 2,
      numUnknownPosts: 2,
    })
  })
})

describe('the words for one flair', () => {
  it('find it and nothing longer', () => {
    const items = ['Zone 7 (b)', 'Zone 7 (b) again', 'Q&amp;A', 'a "b" c'].map(
      author_flair_text => item(1, { ...removed, author_flair_text })
    )
    const found = flair =>
      list(state(items, { user_flair: getExactWords(flair) })).shownItems.map(
        x => items.indexOf(x)
      )
    expect(found('Zone 7 (b)')).toEqual([0])
    expect(found('Q&A')).toEqual([2])
    expect(found('a "b" c')).toEqual([3])
  })

  it('read as the flair itself in its field', () => {
    for (const flair of ['Zone 7 (b)', 'Q&A', 'C++ | $5']) {
      expect(getPlainWords(getExactWords(flair))).toBe(flair)
    }
    expect(getPlainWords('basil "in pots"')).toBe('basil "in pots"')
  })
})
