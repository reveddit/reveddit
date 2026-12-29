import { beforeEach, describe, expect, it, vi } from 'vitest'

let findRemovedParents: typeof import('./removed_parents').findRemovedParents

const answers: Record<string, any> = {}
const asked: string[] = []
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('api/reddit', () => ({
  getPostWithComments: async ({ commentID }) => {
    asked.push(commentID)
    if (answers[commentID] instanceof Error) {
      throw answers[commentID]
    }
    return answers[commentID]
  },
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

// Each test is a page of its own, which knows nothing of the others' threads
beforeEach(async () => {
  vi.resetModules()
  ;({ findRemovedParents } = await import('./removed_parents'))
})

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

  // Its author's web page doesn't say what a comment replies to. Its thread does.
  it('is found where the list doesn’t say what the comment replies to', async () => {
    const unsaid = reply(REMOVED, POST_UP)
    const toPost = reply(REMOVED, POST_UP)
    const alone = reply(UP, POST_UP)
    for (const [item, parent_id] of [
      [unsaid, 't1_above'],
      [toPost, 't3_post'],
      [alone, undefined],
    ] as const) {
      const { comments } = answers[item.id]
      comments[item.id] = { ...comments[item.id], parent_id }
      delete item.parent_id
    }
    expect(await search([unsaid, toPost, alone])).toMatchObject({
      numChecked: 3,
      numFound: 1,
      hasFailed: false,
    })
    expect([unsaid, toPost].map(getLabels)).toEqual([{ parent: 'removed' }, {}])
  })

  it('is nothing to report where only authors deleted something', async () => {
    const items = [reply(DELETED, POST_UP), reply(DELETED, POST_DELETED)]
    expect(await search(items)).toMatchObject({ numFound: 0, numUpdates: 0 })
    expect(items.map(getLabels)).toEqual([{}, {}])
  })
})

describe('a search whose threads Reddit doesn’t show', () => {
  const refused = (subreddit: string) => {
    const item = reply(UP, POST_UP)
    answers[item.id] = Object.assign(new Error('refused'), { status: 403 })
    return Object.assign(item, { subreddit })
  }

  it('stops after three communities, as Reddit refuses them all', async () => {
    const items = ['a', 'b', 'b', 'c', 'd', 'e'].map(refused)
    asked.length = 0
    expect(await search(items)).toMatchObject({
      numChecked: 0,
      numFound: 0,
      hasFailed: true,
    })
    expect(asked).toHaveLength(3)
    // and looks at them again when asked to
    items.forEach(({ id }) => {
      answers[id] = { post: POST_UP, comments: { above: REMOVED, [id]: UP } }
    })
    expect(await search(items)).toMatchObject({
      numChecked: 6,
      numShown: 6,
      numFound: 6,
      hasFailed: false,
    })
  })

  it('takes a second refusal for the answer, so that it comes to an end', async () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map(refused)
    const results = []
    for (let i = 0; i < 4; i++) {
      results.push(await search(items))
    }
    // three at a time, and first those that it hasn't asked for
    expect(results.map(({ numChecked }) => numChecked)).toEqual([0, 1, 3, 1])
    expect(results.map(({ hasFailed }) => hasFailed)).toEqual([
      true,
      true,
      true,
      false,
    ])
    expect(results.every(({ numShown }) => numShown === 0)).toBe(true)
  })

  it('knows from an earlier search that Reddit shows some', async () => {
    expect(await search([reply(UP, POST_UP)])).toMatchObject({ numShown: 1 })
    const items = ['a', 'b', 'c', 'd'].map(refused)
    expect(await search(items)).toMatchObject({
      numChecked: 4,
      numShown: 0,
      hasFailed: false,
    })
  })

  it('goes on where they are of one or two, or it has shown some', async () => {
    const ofTwo = ['a', 'a', 'b', 'b', 'a'].map(refused)
    expect(await search(ofTwo)).toMatchObject({
      numChecked: 5,
      numShown: 0,
      hasFailed: false,
    })
    const oldest = ['c', 'd', 'e', 'f'].map(refused)
    expect(await search([...oldest, reply(REMOVED, POST_UP)])).toMatchObject({
      numChecked: 5,
      numShown: 1,
      numFound: 1,
      hasFailed: false,
    })
  })
})
