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
  return isPost
    ? { thread, own: thread }
    : { thread, own: `${thread}_/${id}/?context=3` }
}

// The extension reads .post and .comment as something that is listed right now
// (its content-revddit.ts), so these have a class name of their own.
export const HistoryCard = ({ item, isPost, newest }) => {
  const { id, link_id, title, body, rate, score, num_comments } = item
  // not every record names the comment's post
  const hasThread = isPost || Boolean(link_id)
  const { thread, own } = getAddresses({ ...item, isPost })
  const name = replaceAmpGTLT(title || (hasThread ? 'See its thread' : ''))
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
          {hasThread ? <a href={PATH_STR_SUB + thread}>{name}</a> : name}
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
        <KarmaHelp newest={newest} />
      </p>
      {hasThread && (
        <ItemLinks
          links={[
            {
              text: isPost
                ? `Full thread${Number.isFinite(num_comments) ? ` (${num_comments})` : ''}`
                : 'See it in context',
              href: PATH_STR_SUB + own + (isPost ? '' : `#t1_${id}`),
            },
            {
              text: 'Open on Reddit',
              href: `${www_reddit}/r${own}`,
              isElsewhere: true,
            },
          ]}
        />
      )}
    </article>
  )
}

export default HistoryCard
