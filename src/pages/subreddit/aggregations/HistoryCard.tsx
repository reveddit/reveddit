import React from 'react'
import { PATH_STR_SUB, replaceAmpGTLT } from 'utils'
import { www_reddit } from 'api/reddit'
import { Points } from 'components/common/CardHead'
import { ItemLinks } from 'components/common/ItemLinks'
import Time from 'components/common/Time'
import { KarmaHelp } from './KarmaHelp'

// The records keep no more of a comment than this
const MAX_LENGTH = 300

export const formatRate = (rate: number) => {
  const percent = rate * 100
  if (percent > 0 && percent < 0.1) {
    return 'Less than 0.1%'
  }
  return `${percent < 10 ? Math.round(percent * 10) / 10 : Math.round(percent)}%`
}

const getAddresses = ({ id, link_id, subreddit, isPost }) => {
  const thread = `/${subreddit}/comments/${isPost ? id : link_id}/`
  const own = isPost ? thread : `${thread}_/${id}/?context=3`
  return {
    thread: PATH_STR_SUB + thread,
    own: PATH_STR_SUB + own + (isPost ? '' : `#t1_${id}`),
    onReddit: `${www_reddit}/r${own}`,
  }
}

// The extension reads .post and .comment as something that is listed right now
// (its content-revddit.ts), so these have a class name of their own.
export const HistoryCard = ({ item, isPost, newest }) => {
  const { id, link_id, title, body, rate, score, num_comments } = item
  // Not every record names the comment's post. While Reddit is asked which it
  // is, the links to it keep their places.
  const hasThread = isPost || Boolean(link_id)
  const hasLinks = hasThread || item.awaits_post
  const { thread, own, onReddit } = hasThread
    ? getAddresses({ ...item, isPost })
    : {}
  const name = replaceAmpGTLT(title || (hasLinks ? 'See its thread' : ''))
  const words = replaceAmpGTLT(body || '')
  return (
    <article id={id} className="card removed history-card">
      <div className="top">
        <span className="label removed-label">Removed</span>
        <span className="numbers">
          <Points score={score} /> · <Time created_utc={item.created_utc} />
        </span>
      </div>
      {name && (
        <h2 className="item-title" dir="auto">
          {thread ? <a href={thread}>{name}</a> : name}
        </h2>
      )}
      {words && (
        <p className="words-of-item" dir="auto">
          {words}
          {words.length >= MAX_LENGTH && '…'}
        </p>
      )}
      <p className="karma">
        {formatRate(rate)} of the karma here was removed around that time{' '}
        <KarmaHelp isPosts={isPost} newest={newest} />
      </p>
      {hasLinks && (
        <ItemLinks
          links={[
            {
              text: isPost
                ? `Full thread${Number.isFinite(num_comments) ? ` (${num_comments})` : ''}`
                : 'See it in context',
              href: own,
              disabled: !own,
            },
            {
              text: 'Open on Reddit',
              href: onReddit,
              isElsewhere: true,
              disabled: !onReddit,
            },
          ]}
        />
      )}
    </article>
  )
}

export default HistoryCard
