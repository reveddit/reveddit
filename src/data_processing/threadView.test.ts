import { describe, expect, it, vi } from 'vitest'
import { getThreadView } from 'data_processing/threadView'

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

// a > b > c > d, a > e, f > g, by score: f, a and e, b
const comment = (id, parent, score, extra = {}) => ({
  id,
  name: 't1_' + id,
  parent_id: parent ? 't1_' + parent : 't3_post',
  author: 'sample_reader',
  body: 'words',
  score,
  stickied: false,
  replies: [],
  ...extra,
})

const getState = (extra = {}) => {
  const itemsLookup: Record<string, any> = {
    a: comment('a', '', 5),
    b: comment('b', 'a', 1),
    c: comment('c', 'b', 1, { removed: true }),
    d: comment('d', 'c', 1),
    e: comment('e', 'a', 3),
    f: comment('f', '', 9, { author: 'potting_shed_test' }),
    g: comment('g', 'f', 1),
  }
  for (const item of Object.values(itemsLookup)) {
    itemsLookup[item.parent_id.slice(3)]?.replies.push(item)
  }
  return {
    itemsLookup,
    commentTree: [itemsLookup.a, itemsLookup.f],
    items: Object.values(itemsLookup),
    showContext: true,
    context: '',
    removedFilter: 'all',
    removedByFilter: {},
    tagsFilter: {},
    localSort: 'score',
    localSortReverse: false,
    ...extra,
  }
}

const ids = comments => comments.map(({ id }) => id).join('')

describe('getThreadView', () => {
  it('shows a whole thread in the order chosen', () => {
    const view = getThreadView(getState())
    expect(ids(view.roots)).toBe('fa')
    expect(ids(view.repliesTo.a)).toBe('eb')
    expect(view.numBelow).toMatchObject({ a: 4, b: 2, c: 1, d: 0, f: 1 })
    expect(view.numInPart).toBe(7)
    expect(view.numRemoved).toBe(1)
    expect(view.matches.size).toBe(7)
  })

  it('keeps what stands above a match, and tells the two apart', () => {
    const view = getThreadView(getState({ removedFilter: 'removed' }))
    expect(ids(view.roots)).toBe('a')
    expect(ids(view.repliesTo.a)).toBe('b')
    expect(ids(view.repliesTo.b)).toBe('c')
    expect(ids(view.repliesTo.c)).toBe('')
    expect([...view.matches]).toEqual(['c'])
    expect(view.numBelow.a).toBe(2)
  })

  it('shows a linked comment with what is below it', () => {
    const view = getThreadView(getState(), 'b')
    expect(ids(view.roots)).toBe('b')
    expect(view.numInPart).toBe(3)
    expect(view.aboveLinked.size).toBe(0)
  })

  it('shows the comments above it when asked, without their other replies', () => {
    const view = getThreadView(getState({ context: '3' }), 'c')
    expect(ids(view.roots)).toBe('a')
    expect(ids(view.repliesTo.a)).toBe('b')
    expect([...view.aboveLinked].sort()).toEqual(['a', 'b'])
    expect(view.numInPart).toBe(4)
    expect(ids(getThreadView(getState({ context: '1' }), 'c').roots)).toBe('b')
  })

  it('shows the linked comment even if the filters leave it out', () => {
    const gs = getState({ categoryFilter_author: 'nobody' })
    const view = getThreadView(gs, 'b')
    expect(ids(view.roots)).toBe('b')
    expect(view.matches.size).toBe(0)
  })

  it('makes one list of the matches when replies stand on their own', () => {
    const gs = getState({ showContext: false, categoryFilter_author: '' })
    expect(ids(getThreadView(gs).roots)).toHaveLength(7)
    const removed = getThreadView({ ...gs, removedFilter: 'removed' })
    expect(ids(removed.roots)).toBe('c')
    expect(removed.repliesTo).toEqual({})
  })

  it('shows the whole thread when the linked comment is not there', () => {
    const view = getThreadView(getState(), 'gone')
    expect(ids(view.roots)).toBe('fa')
    expect(view.linkedID).toBe('')
  })
})
