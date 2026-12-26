import React from 'react'
import { useLocation } from 'react-router-dom'
import { stripRedditLikeDomain } from 'utils'
import { hasClickedRemovedUserCommentContext, useGlobalStore } from 'state'
import { old_reddit, www_reddit } from 'api/reddit'
import { getMessageModsPath } from 'components/Misc'
import { copyLink } from 'components/ui/Links'
import CardHead from 'components/common/CardHead'
import {
  getCommentAddresses,
  getDirectLink,
  getPermalink,
} from 'components/common/itemAddresses'
import { ItemLink, ItemLinks } from 'components/common/ItemLinks'
import CommentBody from './CommentBody'

// On the page of comments that are missing in their threads
const getMissingCommentLinks = ({ parent_context, permalink }): ItemLink[] => [
  {
    text: 'See where it is missing',
    href: parent_context + '?removedby=missing',
  },
  {
    text: 'The same place on Reddit',
    href: `${www_reddit}${parent_context}?limit=500`,
    isElsewhere: true,
  },
  {
    text: 'Open on Reddit',
    href: www_reddit + permalink,
    isElsewhere: true,
  },
]

const getLinks = (comment, state, pathname): ItemLink[] => {
  const { num_comments, num_replies, removed } = comment
  const permalink = getPermalink(comment)
  if (comment.parent_context) {
    return getMissingCommentLinks(comment)
  }
  const { context, thread, authorOnly } = getCommentAddresses(comment, state)
  const directLink = getDirectLink(comment, state)
  const links: ItemLink[] = []
  if (context) {
    links.push({
      text: `See it in context${num_replies ? ` (${num_replies})` : ''}`,
      href: context,
      onClick:
        removed && directLink ? hasClickedRemovedUserCommentContext : undefined,
    })
  }
  if (thread) {
    links.push(
      {
        text: `Full thread${Number.isFinite(num_comments) ? ` (${num_comments})` : ''}`,
        href: thread,
      },
      { text: "Only this author's comments", href: authorOnly }
    )
  }
  if (permalink) {
    links.push({
      text: 'Open on Reddit',
      href: `${old_reddit}${permalink}?context=3`,
      isElsewhere: true,
    })
  }
  if (directLink) {
    links.push({
      text: 'Copy direct link',
      onClick: () =>
        copyLink(
          pathname + directLink,
          removed
            ? "Link copied. Others can't see it there, because it was removed."
            : undefined
        ),
    })
  }
  links.push({
    text: 'Message the mods',
    href: www_reddit + getMessageModsPath({ ...comment, permalink }),
    isElsewhere: true,
  })
  return links
}

// A comment in a list
const Comment = comment => {
  const { state } = useGlobalStore()
  const { pathname } = useLocation()
  const { name, url, link_title, deleted } = comment
  const classes = ['card', 'comment']
  for (const word of ['locked', 'stickied', 'removed', 'deleted']) {
    if (comment[word]) {
      classes.push(word)
    }
  }
  const { thread } = getCommentAddresses(comment, state)
  return (
    <article
      id={name}
      className={classes.join(' ')}
      data-fullname={name}
      data-created_utc={comment.created_utc}
    >
      <CardHead
        item={comment}
        title={link_title || 'See its thread'}
        titleAddress={thread || (url && stripRedditLikeDomain(url))}
        gone_above={{
          parent: comment.parent_removed_label,
          post: comment.post_removed_label,
        }}
      />
      {/* The extension looks for these class names (its content-revddit.ts) */}
      <div className="comment-body-and-links">
        <CommentBody {...comment} noWords={<p>[removed]</p>} />
        {!deleted && (
          <ItemLinks
            className="comment-links"
            links={getLinks(comment, state, pathname)}
          />
        )}
      </div>
    </article>
  )
}

export default Comment
