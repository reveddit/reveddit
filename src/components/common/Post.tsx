import React from 'react'
import { useLocation } from 'react-router-dom'
import {
  PATH_STR_SUB,
  getCustomClientID,
  replaceAmpGTLT,
  stripRedditLikeDomain,
} from 'utils'
import { useGlobalStore } from 'state'
import { getMessageModsPath } from 'components/Misc'
import { www_reddit } from 'api/reddit'
import { copyLink } from 'components/ui/Links'
import { getDirectLink, getPermalink, getPostAddress } from './itemAddresses'
import CardHead from './CardHead'
import { ItemLink, ItemLinks } from './ItemLinks'
import PostLocalCopy from './PostLocalCopy'
import { PostText, hasText } from './PostText'

export const isOwnText = domain => /^self\.[^.]+$/.test(domain || '')

// Reddit has refused the lookup that this site's own list of them starts with
// since October 2026, except to those who still have a key
const getOtherDiscussions = ({ subreddit, id }): Partial<ItemLink> => {
  const path = `/${subreddit}/duplicates/${id}`
  return getCustomClientID()
    ? { href: PATH_STR_SUB + path }
    : { href: `${www_reddit}/r${path}`, isElsewhere: true }
}

export const getPostLinks = (post, state): ItemLink[] => {
  const { num_comments, num_crossposts } = post
  return [
    {
      text: `Full thread${Number.isFinite(num_comments) ? ` (${num_comments})` : ''}`,
      href: getPostAddress(post, state),
    },
    {
      text: 'Open on Reddit',
      href: www_reddit + getPermalink(post),
      isElsewhere: true,
    },
    {
      text: `Other discussions${num_crossposts ? ` (${num_crossposts}+)` : ''}`,
      ...getOtherDiscussions(post),
    },
  ]
}

// A post in a list
const Post = post => {
  const { state } = useGlobalStore()
  const { pathname } = useLocation()
  const { name, title, url = '', domain } = post
  if (!title) {
    return null
  }
  const directLink = getDirectLink(post, state)
  const classes = ['card', 'post']
  for (const word of ['locked', 'stickied', 'pinned', 'removed', 'deleted']) {
    if (post[word]) {
      classes.push(word)
    }
  }
  const links = getPostLinks(post, state)
  if (directLink) {
    links.push({
      text: 'Copy direct link',
      onClick: () => copyLink(pathname + directLink),
    })
  }
  links.push({
    text: 'Message the mods',
    href: www_reddit + getMessageModsPath(post),
    isElsewhere: true,
  })
  return (
    <article
      id={name}
      className={classes.join(' ')}
      data-created_utc={post.created_utc}
    >
      <CardHead
        item={post}
        title={title}
        titleAddress={
          url
            ? stripRedditLikeDomain(replaceAmpGTLT(url))
            : getPostAddress(post, state)
        }
        website={isOwnText(domain) ? '' : domain}
      />
      {hasText(post) && <PostText selftext={post.selftext} />}
      <PostLocalCopy post={post} />
      <ItemLinks className="post-links" links={links} />
    </article>
  )
}

export default Post
