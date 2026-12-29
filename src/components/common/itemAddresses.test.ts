import { describe, expect, it, vi } from 'vitest'
import { AddUserParam } from 'data_processing/RestoreComment'
import {
  getCommentAddresses,
  getDirectLink,
  getPermalink,
  getPostAddress,
} from './itemAddresses'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('state', () => ({
  urlParamKeys: { categoryFilter_author: 'author', add_user: 'add_user' },
}))
vi.mock('data_processing/thread', () => ({}))
vi.mock('components/common/ItemLinks', () => ({}))
vi.mock('hooks/useTurnstile', () => ({}))

const state = { userCommentsByPost: {}, sort: 'new', t: '' } as any
const link_permalink = 'https://www.reddit.com/r/gardening/comments/1abc/basil/'

describe('the link to one item on its author’s page', () => {
  const link = (item, extra = {}) =>
    getDirectLink({ name: 't1_k1', ...item }, { ...state, ...extra })

  it('names the one before it, of its own kind where there is one', () => {
    expect(link({ prev: 't1_a', prevOfKind: 't1_a', next: 't1_b' })).toBe(
      '?after=t1_a&limit=1&sort=new&show=t1_k1&removal_status=all'
    )
    expect(link({ prev: 't3_p', prevOfKind: 't1_a' })).toContain('?after=t1_a&')
    expect(link({ prev: 't3_p', nextOfKind: 't1_b', next: 't3_q' })).toContain(
      '?before=t1_b&'
    )
  })

  it('names whichever there is without', () => {
    expect(link({ prev: 't3_p', next: 't3_q' })).toContain('?after=t3_p&')
    expect(link({ next: 't3_q' })).toContain('?before=t3_q&')
    expect(link({}, { after: 't1_z' })).toContain('?after=t1_z&')
    expect(link({})).toBe('')
  })

  it('is none for a post that is pinned', () => {
    const post = { name: 't3_p', prev: 't3_a', prevOfKind: 't3_a' }
    expect(link({ ...post, stickied: true })).toBe('')
    expect(link(post)).toContain('?after=t3_a&')
  })
})

// What comes after an item is found with one request. For what comes before one,
// the extension may have to go through web pages from the top. Those have comments
// and posts apart, so the part is one of the comments wherever that can be.
describe('the part of an author’s page that a thread asks for', () => {
  // Their comments in one thread, as posts stand between them on the page
  const inThread = (count: number): Record<string, any>[] =>
    Array.from({ length: count }, (_, i) => ({
      name: `t1_k${i}`,
      author: 'someone',
      link_id: 't3_1abc',
      link_permalink,
      rev_position: 5 + i,
      prev: `t3_p${i}`,
      next: `t3_p${i + 1}`,
      prevOfKind: `t1_k${i - 1}`,
      nextOfKind: `t1_k${i + 1}`,
    }))
  const post = {
    name: 't3_1abc',
    permalink: '/r/gardening/comments/1abc/basil/',
    author: 'someone',
    rev_position: 4,
    prev: 't1_before',
    next: 't1_k0',
  }
  // what the thread's page reads from the link
  const part = (items, item, extra = {}) => {
    const page = {
      ...state,
      userCommentsByPost: { t3_other: [{}], t3_1abc: items },
      ...extra,
    }
    const address =
      item === post
        ? getPostAddress(item, page)
        : getCommentAddresses(item, page).thread
    const string = new URLSearchParams(address.split('?')[1]).get('add_user')
    if (!string) {
      return null
    }
    const [asked, ...others] = new AddUserParam({ string }).getItems()
    expect(others).toEqual([])
    return Object.fromEntries(
      Object.entries(asked).filter(([, value]) => value)
    )
  }
  const ofComments = { author: 'someone', sort: 'new', kind: 'c' }
  const ofAll = { author: 'someone', sort: 'new' }

  it('starts after what stands before the first of their comments there', () => {
    const items = inThread(3)
    expect(part(items, items[2])).toEqual({ ...ofComments, after: 't1_k-1' })
  })

  it('ends before what stands after the last where none stands before', () => {
    const items = inThread(3)
    delete items[0].prevOfKind
    expect(part(items, items[1])).toEqual({ ...ofComments, before: 't1_k3' })
  })

  it('has the comment itself where they are too many for one answer', () => {
    const items = inThread(250)
    expect(part(items, items[120])).toEqual({ ...ofComments, after: 't1_k20' })
    expect(part(items, items[10])).toEqual({ ...ofComments, after: 't1_k-1' })
    delete items[0].prevOfKind
    expect(part(items, items[10])).toEqual({ ...ofComments, before: 't1_k110' })
  })

  it('is one of the whole list where the page has no other comment', () => {
    const [only] = inThread(1)
    delete only.prevOfKind
    delete only.nextOfKind
    expect(part([only], only)).toEqual({ ...ofAll, before: 't3_p1' })
    delete only.next
    expect(part([only], only)).toEqual({ ...ofAll, after: 't3_p0' })
  })

  it('is one of the comments for a post that they commented under', () => {
    const items = inThread(2)
    expect(part(items, post)).toEqual({ ...ofComments, after: 't1_k-1' })
  })

  it('is none for a post that they have no comment under, if the page can tell', () => {
    expect(part([], post)).toBeNull()
    // the page starts further down, or in another order
    for (const extra of [
      { after: 't1_z' },
      { before: 't1_z' },
      { sort: 'top' },
    ]) {
      expect(part([], post, extra)).toEqual({
        ...ofAll,
        ...('sort' in extra && extra),
        before: 't1_k0',
      })
    }
    // or lists posts alone
    expect(part([], post, { userCommentsByPost: {} })).toEqual({
      ...ofAll,
      before: 't1_k0',
    })
  })
})

describe("an item's address", () => {
  it('is the one Reddit gives', () => {
    const permalink = '/r/gardening/comments/1abc/basil/k1/'
    expect(getPermalink({ name: 't1_k1', permalink, link_permalink })).toBe(
      permalink
    )
  })

  it('is put together where a copy lacks it', () => {
    expect(getPermalink({ name: 't1_k1', link_permalink })).toBe(
      '/r/gardening/comments/1abc/basil/k1/'
    )
    expect(getPermalink({ name: 't1_k1', link_id: 't3_1abc' })).toBe(
      '/comments/1abc/_/k1/'
    )
    expect(getPermalink({ name: 't3_1abc' })).toBe('/comments/1abc/')
  })

  it('is empty rather than wrong, and takes nothing down', () => {
    expect(getPermalink({ name: 't1_k1' })).toBe('')
    expect(getCommentAddresses({ name: 't1_k1' }, state)).toEqual({
      context: '',
      thread: '',
      authorOnly: '',
    })
  })
})
