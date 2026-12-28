import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  postIsRemovedAndSelftextSaysRemoved,
  replaceAmpGTLT,
  stripRedditLikeDomain,
} from 'utils'
import { useGlobalStore } from 'state'
import { www_reddit } from 'api/reddit'
import { isPicture, readPictures } from 'data_processing/pictures'
import { useIsMobile } from 'hooks/mobile'
import { getMessageModsPath } from 'components/Misc'
import Author from 'components/common/Author'
import { PinnedLine, Points, SubredditLink } from 'components/common/CardHead'
import Flair from 'components/common/Flair'
import { ItemLink, ItemLinks } from 'components/common/ItemLinks'
import { getPostLinks, isOwnText } from 'components/common/Post'
import PictureViewer from 'components/common/PictureViewer'
import PostLocalCopy from 'components/common/PostLocalCopy'
import {
  OnePicture,
  PictureRow,
  Selftext,
  Thumbnail,
  getThumbnail,
} from 'components/common/PostMedia'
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

// A line that breaks here does so after a dot, not before it
const Numbers = ({ post }) => (
  <>
    {Number.isFinite(post.score) && (
      <>
        <Points score={post.score} />
        {'\u00a0· '}
      </>
    )}
    {post.num_comments > 0 && (
      <>
        {post.num_comments.toLocaleString('en-US')}
        {post.num_comments === 1 ? '\u00a0comment' : '\u00a0comments'}
        {'\u00a0· '}
      </>
    )}
    <Time {...post} />
  </>
)

// ---- its text and its pictures ----

// What to show of them. Who comes for one comment sees the start of the text,
// so the pictures in it stand with the others.
const useContent = post => {
  const { initialFocusCommentID, limitCommentDepth, user_about, over18 } =
    useGlobalStore().state
  const isAdult = Boolean(
    post.over_18 || user_about?.subreddit?.over_18 || over18
  )
  const isCut = Boolean(limitCommentDepth && initialFocusCommentID)
  const selftext = decodeEntities(post.selftext)
  const { text, pictures } = post.deleted
    ? { text: [selftext], pictures: [] }
    : readPictures({ ...post, selftext })
  const inText = text.filter(isPicture)
  const hasPictures = Boolean(
    pictures.length || inText.length || getThumbnail(post)
  )
  return isAdult
    ? { isCut, text: [selftext], tiles: [], all: [], hides: hasPictures }
    : {
        isCut,
        text,
        tiles: isCut ? [...pictures, ...inText] : pictures,
        all: [...pictures, ...inText],
        hides: false,
      }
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

const FullPost = ({ post, isHidden, fold }) => {
  const { links, isLooking } = usePostLinks(post)
  const { isCut, text, tiles, all, hides } = useContent(post)
  const [opened, setOpened] = useState(-1)
  const [isUncovered, setIsUncovered] = useState(false)
  const { url = '', domain, title, removed } = post
  const address = stripRedditLikeDomain(replaceAmpGTLT(url))
  const linksToWebsite = Boolean(url) && !isOwnText(domain)
  const words = replaceAmpGTLT(title || '')
  const opens = {
    isCovered: Boolean(post.spoiler) && !isUncovered,
    open: picture => {
      setOpened(all.indexOf(picture))
      setIsUncovered(true)
    },
  }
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
      {tiles.length === 1 && <OnePicture picture={tiles[0]} {...opens} />}
      {!all.length && !hides && getThumbnail(post) && (
        <Thumbnail
          post={post}
          address={linksToWebsite && address}
          isVideo={post.is_video || /video$/.test(post.post_hint)}
        />
      )}
      <div className="below">
        {tiles.length > 1 && <PictureRow pictures={tiles} {...opens} />}
        {hasText(post) &&
          (isCut ? (
            <PostText selftext={post.selftext} />
          ) : (
            <div className="words-of-item">
              <Selftext text={text} {...opens} />
            </div>
          ))}
        {removed && postIsRemovedAndSelftextSaysRemoved(post) && (
          <p className="no-words">Its text is not public</p>
        )}
        <PostLocalCopy post={post} />
        {hides && (
          <p className="source">
            Its pictures aren't shown here, because it is marked 18+.
          </p>
        )}
        {isLooking && (
          <p className="no-words" role="status">
            <span className="spinner small" />
            Looking on the author's page
          </p>
        )}
        <ItemLinks className="post-links" links={links} />
      </div>
      {opened >= 0 && (
        <PictureViewer
          pictures={all}
          start={opened}
          close={() => setOpened(-1)}
        />
      )}
    </article>
  )
}

export const ThreadPost = ({ post }) => {
  const isMobile = useIsMobile()
  const [isOpen, setIsOpen] = useState(false)
  const looks = ['folded-post', ...getLooks(post)].join(' ')
  return (
    <>
      {isMobile && (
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
      )}
      {/* One and the same for both, so that a phone can be turned with a
          picture open */}
      <FullPost
        post={post}
        isHidden={isMobile && !isOpen}
        fold={
          isMobile && (
            <button
              type="button"
              className="icon-button large fold-button"
              aria-label="The post"
              aria-expanded="true"
              onClick={() => setIsOpen(false)}
            >
              <Icon name="up" />
            </button>
          )
        }
      />
    </>
  )
}

export default ThreadPost
