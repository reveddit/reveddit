import { Listing } from 'data_processing/listing'
import { count, getFound, howMany } from 'components/found'

// What a user page says of the posts on it: Reddit shows which of someone else's
// posts were removed, and no longer which of their comments

export const POSTS = { one: 'post', many: 'posts' }
const COMMENTS = { one: 'comment', many: 'comments' }

// On another page, the headline is about the posts, those that Reddit says it of
export const getFoundWithoutComments = (listing: Listing, numItems: number) => {
  const { numMatching, numMatchingPosts, numRemovedPosts } = listing
  const numKnownPosts = numMatchingPosts - listing.numUnknownPosts
  if (numKnownPosts) {
    return getFound(
      { numMatching: numKnownPosts, numRemoved: numRemovedPosts },
      0,
      POSTS
    )
  }
  return (
    howMany(
      [numMatching - numMatchingPosts, COMMENTS],
      [numMatchingPosts, POSTS]
    ) || getFound(listing, numItems)
  )
}

// And the others. inHeadline: whether the headline counts them too.
export const getUnknownPosts = (
  { numMatchingPosts, numUnknownPosts }: Listing,
  inHeadline: boolean
) => {
  const isOne = numUnknownPosts === 1
  const some = isOne ? 'one' : count(numUnknownPosts)
  const which =
    numUnknownPosts === numMatchingPosts
      ? isOne
        ? 'this post'
        : 'these posts'
      : inHeadline
        ? `${some} of these posts`
        : `${some} more ${isOne ? 'post' : 'posts'}`
  return `Reddit doesn't say whether ${which} ${isOne ? 'was' : 'were'} removed.`
}
