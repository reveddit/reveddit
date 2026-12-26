import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findRemovedParents } from './removed_parents'

const answers: Record<string, any> = {}
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('api/reddit', () => ({
  getPostWithComments: async ({ commentID }) => answers[commentID],
}))

const REMOVED = { body: '[removed]', author: '[deleted]' }
const DELETED = { body: '[deleted]', author: '[deleted]' }
const UP = { body: 'Is it that hard?', author: 'someone' }
const POST_UP = { name: 't3_post', author: 'someone', is_robot_indexable: true }
const POST_REMOVED = {
  name: 't3_post',
  author: 'someone',
  is_robot_indexable: false,
  removed_by_category: 'moderator',
}
const POST_DELETED = {
  name: 't3_post',
  author: '[deleted]',
  is_robot_indexable: false,
  removed_by_category: 'deleted',
}

let count = 0
// A reply on a user's page, and what its thread says about what is above it
const reply = (parent, post) => {
  const id = 'reply' + ++count
  answers[id] = { post, comments: { above: parent, [id]: UP } }
  return {
    ...{ id, name: 't1_' + id, created_utc: count, link_id: 't3_post' },
    ...{ parent_id: 't1_above', body: 'Yes', author: 'me' },
  } as Record<string, any>
}

const search = async items => {
  const setState = vi.fn()
  const result = await findRemovedParents({
    global: { getState: () => ({ items }), setState },
    isStopped: () => false,
    onProgress: () => {},
  })
  return { ...result, numUpdates: setState.mock.calls.length }
}

const getLabels = item => ({
  parent: item.parent_removed_label,
  post: item.post_removed_label,
})

describe('what is gone above a reply', () => {
  beforeEach(() => {
    Object.keys(answers).forEach(id => delete answers[id])
  })

  it('is a removed comment, or a removed post', async () => {
    const underComment = reply(REMOVED, POST_UP)
    const underPost = reply(UP, POST_REMOVED)
    const result = await search([underComment, underPost, reply(UP, POST_UP)])
    expect(getLabels(underComment)).toEqual({ parent: 'removed' })
    expect(getLabels(underPost)).toEqual({ post: 'removed' })
    // both count, and both show at once
    expect(result).toMatchObject({ numChecked: 3, numFound: 2, numUpdates: 2 })
  })

  it('is said of both, also where an author deleted one of them', async () => {
    const both = reply(REMOVED, POST_REMOVED)
    const parentDeleted = reply(DELETED, POST_REMOVED)
    const postDeleted = reply(REMOVED, POST_DELETED)
    await search([both, parentDeleted, postDeleted])
    expect(getLabels(both)).toEqual({ parent: 'removed', post: 'removed' })
    expect(getLabels(parentDeleted)).toEqual({
      parent: 'deleted',
      post: 'removed',
    })
    expect(getLabels(postDeleted)).toEqual({
      parent: 'removed',
      post: 'deleted',
    })
  })

  it('is nothing to report where only authors deleted something', async () => {
    const items = [reply(DELETED, POST_UP), reply(DELETED, POST_DELETED)]
    expect(await search(items)).toMatchObject({ numFound: 0, numUpdates: 0 })
    expect(items.map(getLabels)).toEqual([{}, {}])
  })
})
