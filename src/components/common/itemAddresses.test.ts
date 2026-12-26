import { describe, expect, it, vi } from 'vitest'
import { getCommentAddresses, getPermalink } from './itemAddresses'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('state', () => ({ urlParamKeys: { categoryFilter_author: 'author' } }))
vi.mock('data_processing/RestoreComment', () => ({ AddUserParam: class {} }))

const state = { userCommentsByPost: {}, sort: 'new', t: '' } as any
const link_permalink = 'https://www.reddit.com/r/gardening/comments/1abc/basil/'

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
