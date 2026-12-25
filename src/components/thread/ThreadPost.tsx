import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  postIsRemovedAndSelftextSaysRemoved,
  redditThumbnails,
  replaceAmpGTLT,
  stripRedditLikeDomain,
} from 'utils'
import { useGlobalStore } from 'state'
import { www_reddit } from 'api/reddit'
import { useIsMobile } from 'hooks/mobile'
import { getMessageModsPath } from 'components/Misc'
import Author from 'components/common/Author'
import { PinnedLine, Points, SubredditLink } from 'components/common/CardHead'
import Flair from 'components/common/Flair'
import { ItemLink, ItemLinks } from 'components/common/ItemLinks'
import { getPostLinks, isOwnText } from 'components/common/Post'
import { Gallery, Selftext } from 'components/common/PostMedia'
import { PostText, decodeEntities, hasText } from 'components/common/PostText'
import RemovedBy, { somethingHappened } from 'components/common/RemovedBy'
import Time from 'components/common/Time'
import { Icon } from 'components/ui/Icon'
import { copyLink } from 'components/ui/Links'
import { useAuthorPage } from './commentLinks'
import { useThreadPath } from './ThreadHeadline'

// The post that a thread's comments belong to, on top of them

const getLooks = post =>
  ['locked', 'stickied', 'pinned', 'removed', 'deleted'].filter(
    word => post[word]
  )

const Labels = ({ post }) =>
  somethingHappened(post) && (
    <div className="top">
      <RemovedBy {...post} />
    </div>
  )

const Numbers = ({ post }) => (
  <>
    {Number.isFinite(post.score) && (
      <>
        <Points score={post.score} /> ·{' '}
      </>
    )}
    <Time {...post} />
  </>
)

// ---- its text and its pictures ----

// Half its size, as on Reddit
const getThumbnail = ({ archive_thumbnail, thumbnail, ...post }) => {
  const src =
    archive_thumbnail ||
    (![...redditThumbnails, 'spoiler'].includes(thumbnail) && thumbnail)
  return (
    src && {
      src: replaceAmpGTLT(src),
      width: (post.thumbnail_width || 140) / 2,
      height: (post.thumbnail_height || 140) / 2,
    }
  )
}

const Pictures = ({ post, address }) => {
  const { media_metadata, selftext = '', deleted } = post
  const thumbnail = getThumbnail(post)
  if (media_metadata && !deleted) {
    return (
      <Gallery
        media_metadata={media_metadata}
        isInText={id => selftext.includes(`preview.redd.it/${id}.`)}
      />
    )
  }
  return thumbnail ? (
    <div className="media">
      <a href={address}>
        <img {...thumbnail} alt="Preview of what the post links to" />
      </a>
    </div>
  ) : null
}

const Content = ({ post, address }) => {
  const { initialFocusCommentID, limitCommentDepth, user_about, over18 } =
    useGlobalStore().state
  const { media_metadata, selftext, removed } = post
  const isAdult = post.over_18 || user_about?.subreddit?.over_18 || over18
  // who comes for one comment sees the start of the post
  const isCut = Boolean(limitCommentDepth && initialFocusCommentID)
  const hasPictures = Boolean(media_metadata || getThumbnail(post))
  return (
    <>
      {hasText(post) &&
        (isCut ? (
          <PostText selftext={selftext} />
        ) : (
          <div className="words-of-item">
            <Selftext
              selftext={decodeEntities(selftext)}
              media_metadata={isAdult ? undefined : media_metadata}
            />
          </div>
        ))}
      {removed && postIsRemovedAndSelftextSaysRemoved(post) && (
        <p className="no-words">Its text is not public</p>
      )}
      {isAdult
        ? hasPictures && (
            <p className="source">
              Its pictures aren't shown here, because it is marked 18+.
            </p>
          )
        : hasPictures && (
            <Pictures
              post={isCut ? { ...post, selftext: '' } : post}
              address={address}
            />
          )}
    </>
  )
}

// ---- its links ----

const usePostLinks = (post): { links: ItemLink[]; isLooking: boolean } => {
  const { state } = useGlobalStore()
  const { commentID } = useParams()
  const getPath = useThreadPath()
  const { canLook, isLooking, showOnlyAuthor } = useAuthorPage(post)
  const { itemsLookup, context, loading } = state
  // one that is gone has left the address too
  const linkedID = itemsLookup[commentID] ? commentID : ''
  const [, openOnReddit, otherDiscussions] = getPostLinks(post, state)
  return {
    isLooking,
    links: [
      openOnReddit,
      otherDiscussions,
      {
        text: 'Copy link',
        onClick: () => copyLink(getPath(linkedID, linkedID && context)),
      },
      ...(canLook
        ? [
            {
              text: "Only the author's comments",
              onClick: () => showOnlyAuthor(),
              disabled: loading || isLooking,
            },
          ]
        : []),
      {
        text: 'Message the mods',
        href: www_reddit + getMessageModsPath(post),
        isElsewhere: true,
      },
    ],
  }
}

// ---- all of it ----

const FullPost = ({ post, isHidden, fold = undefined }) => {
  const { links, isLooking } = usePostLinks(post)
  const { url = '', domain, title } = post
  const address = stripRedditLikeDomain(replaceAmpGTLT(url))
  const linksToWebsite = Boolean(url) && !isOwnText(domain)
  const words = replaceAmpGTLT(title || '')
  return (
    // The extension looks for .post and .post-links (its content-revddit.ts)
    <article
      id={post.name}
      className={['thread-post', 'post', ...getLooks(post)].join(' ')}
      data-created_utc={post.created_utc}
      hidden={isHidden}
    >
      {fold}
      <Labels post={post} />
      <PinnedLine {...post} />
      <h1 dir="auto">
        <Flair {...post} field="link_flair_text" filter="post_flair" />
        {linksToWebsite ? <a href={address}>{words}</a> : words}
      </h1>
      <p className="meta">
        by <Author {...post} /> in <SubredditLink {...post} />
        {linksToWebsite && ` · ${domain}`} · <Numbers post={post} />
      </p>
      <Content post={post} address={address} />
      {isLooking && (
        <p className="no-words" role="status">
          <span className="spinner small" />
          Looking on the author's page
        </p>
      )}
      <ItemLinks className="post-links" links={links} />
    </article>
  )
}

export const ThreadPost = () => {
  const { threadPost: post } = useGlobalStore().state
  const isMobile = useIsMobile()
  const [isOpen, setIsOpen] = useState(false)
  if (!isMobile) {
    return <FullPost post={post} isHidden={false} />
  }
  const looks = ['folded-post', ...getLooks(post)].join(' ')
  return (
    <>
      <div className={looks} hidden={isOpen}>
        <Labels post={post} />
        <PinnedLine {...post} />
        <h1>
          <button
            type="button"
            aria-expanded="false"
            onClick={() => setIsOpen(true)}
          >
            <span className="words">
              <b dir="auto">{replaceAmpGTLT(post.title || '')}</b>
              <span>
                r/{post.subreddit} · <Numbers post={post} />
              </span>
            </span>
            <Icon name="down" />
          </button>
        </h1>
      </div>
      <FullPost
        post={post}
        isHidden={!isOpen}
        fold={
          <button
            type="button"
            className="icon-button large fold-button"
            aria-label="The post"
            aria-expanded="true"
            onClick={() => setIsOpen(false)}
          >
            <Icon name="up" />
          </button>
        }
      />
    </>
  )
}

export default ThreadPost
