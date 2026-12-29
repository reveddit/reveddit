import { describe, expect, it } from 'vitest'
import { getFoundWithoutComments, getUnknownPosts } from './foundPosts'

const listing = ({ comments = 0, posts = 0, removed = 0, unknown = 0 }) =>
  ({
    numMatching: comments + posts,
    numMatchingPosts: posts,
    numRemovedPosts: removed,
    numUnknownPosts: unknown,
  }) as any

const found = parts => getFoundWithoutComments(listing(parts), 24)
const unknown = (parts, inHeadline = false) =>
  getUnknownPosts(listing(parts), inHeadline)

describe("the headline of someone else's page", () => {
  it('is about the posts, as Reddit says of those whether they were removed', () => {
    expect(found({ comments: 20, posts: 12, removed: 3 })).toBe(
      '3 of 12 posts were removed'
    )
    expect(found({ comments: 20, posts: 12 })).toBe(
      'None of the 12 posts were removed'
    )
  })

  it('leaves out the posts that Reddit doesn’t say it of', () => {
    expect(found({ posts: 12, unknown: 2 })).toBe(
      'None of the 10 posts were removed'
    )
    expect(found({ posts: 12, removed: 1, unknown: 2 })).toBe(
      '1 of 10 posts was removed'
    )
  })

  it('counts what there is where Reddit says it of nothing', () => {
    expect(found({ comments: 20 })).toBe('20 comments')
    expect(found({ comments: 1, posts: 3, unknown: 3 })).toBe(
      '1 comment and 3 posts'
    )
    expect(found({ posts: 1, unknown: 1 })).toBe('1 post')
    expect(found({})).toBe('None of the 24 match')
  })
})

describe('the line about the posts that Reddit doesn’t say it of', () => {
  it('counts them beside those in the headline', () => {
    expect(unknown({ posts: 12, unknown: 2 })).toBe(
      "Reddit doesn't say whether 2 more posts were removed."
    )
    expect(unknown({ posts: 12, unknown: 1 })).toBe(
      "Reddit doesn't say whether one more post was removed."
    )
  })

  it('counts them among those in the headline of one’s own page', () => {
    expect(unknown({ posts: 12, unknown: 2 }, true)).toBe(
      "Reddit doesn't say whether 2 of these posts were removed."
    )
    expect(unknown({ posts: 12, unknown: 1 }, true)).toBe(
      "Reddit doesn't say whether one of these posts was removed."
    )
  })

  it('speaks of all of them', () => {
    expect(unknown({ posts: 3, unknown: 3 })).toBe(
      "Reddit doesn't say whether these posts were removed."
    )
    expect(unknown({ comments: 5, posts: 1, unknown: 1 }, true)).toBe(
      "Reddit doesn't say whether this post was removed."
    )
  })
})
