import { describe, expect, it, vi } from 'vitest'
import { setMissingCommentMeta } from './missing_comments'

// utils pulls in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('api/reddit', () => ({}))
vi.mock('api/reveddit', () => ({}))

const THREAD = '/r/pics/comments/post/a_title/'

describe('the link to where a comment is missing in its thread', () => {
  it.each([
    ['goes to the comment above it', 't1_above', THREAD + 'above/'],
    ['goes to the thread of a comment on the post', 't3_post', THREAD],
    [
      'goes to the thread where nothing says what is above it',
      undefined,
      THREAD,
    ],
  ])('%s', (_, parent_id, parent_context) => {
    const comment = { id: 'reply', permalink: THREAD + 'reply/', parent_id }
    setMissingCommentMeta(comment, { reply: { observed_utc: 5 } })
    expect(comment).toMatchObject({
      ...{ missing_in_thread: true, observed_utc: 5 },
      parent_context,
    })
  })
})
