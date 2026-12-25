import React from 'react'
import { useParams } from 'react-router-dom'
import {
  PATH_STR_SUB,
  isPost,
  prettyFormatBigNumber,
  prettyScore,
  replaceAmpGTLT,
} from 'utils'
import { usePageType } from 'contexts/page'
import { Icon } from 'components/ui/Icon'
import Author, { useRole } from './Author'
import Flair from './Flair'
import RemovedBy, { GoneAbove, somethingHappened } from './RemovedBy'
import Time from './Time'

export const Points = ({ score }) => (
  <>
    {prettyScore(score)} point{score !== 1 && 's'}
  </>
)

const Numbers = item => (
  <>
    {Number.isFinite(item.score) && (
      <>
        <Points score={item.score} /> ·{' '}
      </>
    )}
    <Time {...(item as any)} />
  </>
)

export const SubredditLink = ({ subreddit, subreddit_subscribers }) => (
  <a
    href={`${PATH_STR_SUB}/${subreddit}/`}
    // Reddit gives the number with a post, not with a comment
    title={
      subreddit_subscribers > 0
        ? `${prettyFormatBigNumber(subreddit_subscribers)} subscribers`
        : undefined
    }
  >
    r/{subreddit}
  </a>
)

export const PinnedLine = item => {
  if (!item.pinned && !item.stickied) {
    return null
  }
  const where = item.pinned
    ? 'on this profile'
    : isPost(item)
      ? `in r/${item.subreddit}`
      : 'in its thread'
  return (
    <p className={`pinned-line ${item.pinned ? 'on-profile' : ''}`}>
      <Icon name="pin" small />
      Pinned {where}
    </p>
  )
}

// Everything on a card above the words: what happened to it, which post it is
// or belongs to, who wrote it, and where
export const CardHead = ({
  item,
  title,
  titleAddress,
  gone_above = undefined,
  website = '',
}: {
  item: Record<string, any>
  title: string
  titleAddress: string
  gone_above?: GoneAbove
  // where a post links to
  website?: string
}) => {
  const page_type = usePageType()
  const { subreddit = '' } = useParams()
  const role = useRole(item as any)
  const kind = isPost(item) ? 'Post' : 'Comment'
  const isUserPage = page_type === 'user'
  const isOnePlace =
    item.subreddit?.toLowerCase() === subreddit.toLowerCase() && !isUserPage
  const happened = somethingHappened({ ...item, gone_above })
  const numbers = <Numbers {...item} />
  return (
    <>
      {happened && (
        <div className="top">
          <RemovedBy {...item} gone_above={gone_above} />
          <span className="numbers">{numbers}</span>
        </div>
      )}
      <PinnedLine {...item} />
      <h2 className="item-title" dir="auto">
        <Flair {...item} field="link_flair_text" filter="post_flair" />
        <a href={titleAddress}>{replaceAmpGTLT(title || '')}</a>
      </h2>
      <p className="where">
        {/* A user page has one author, named above. A role is worth the name */}
        {!isUserPage && `${kind} by `}
        {isUserPage && !role ? kind : <Author {...item} />}
        {item.subreddit && !isOnePlace && (
          <>
            {' '}
            in <SubredditLink {...(item as any)} />
          </>
        )}
        {website && ` · ${website}`}
        {!happened && <> · {numbers}</>}
      </p>
    </>
  )
}

export default CardHead
