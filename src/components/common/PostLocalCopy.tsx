import React from 'react'
import { usePageType } from 'contexts/page'
import { NO_TITLE } from 'data_processing/public_log'
import { isStandIn } from 'data_processing/threadView'
import { useHeldCopy, COPY_PAGES, type Held } from 'api/reddit/localCopies'
import LocalCopy from 'components/comment/LocalCopy'

const showsText = post => Boolean(post.selftext) && !isStandIn(post.selftext)
const showsTitle = post =>
  Boolean(post.title) && post.title !== NO_TITLE && !isStandIn(post.title)
// Where it leads outside Reddit, which a subreddit's log doesn't say. A text
// post's address is its own page
const showsLink = post =>
  Boolean(post.url) && !post.url.includes(post.permalink)

// Whether a removal took some of what this page would show of a post: its text,
// or its title, which Reddit writes over. Never its author's deletion, and not
// where the visitor's own words show.
export const lacksWords = post =>
  Boolean(
    post.removed && !post.deleted && !(showsText(post) && showsTitle(post))
  )

// Whether what the extension holds of it tells more than the page does
export const tellsMore = (held: Held, post) =>
  held === 'words' || !showsTitle(post) || (held === 'link' && !showsLink(post))

// The extension's copy of a removed post, only on the pages it answers
const PostLocalCopy = ({ post }) => {
  const page_type = usePageType()
  const held = useHeldCopy(
    post.name,
    lacksWords(post) && COPY_PAGES.has(page_type)
  )
  return held && tellsMore(held, post) ? (
    <LocalCopy id={post.name} isTitleShown={showsTitle(post)} />
  ) : null
}

export default PostLocalCopy
