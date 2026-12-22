import React from 'react'
import { prettyFormatBigNumber } from 'utils'

const SubscribersCount = ({
  subreddit_subscribers,
}: {
  subreddit_subscribers?: number
}) => {
  // Reddit gives the number with a post, not with a comment
  if (typeof subreddit_subscribers !== 'number') {
    return null
  }
  const summary_count = prettyFormatBigNumber(subreddit_subscribers)
  return <span title={summary_count + ' subscribers'}>({summary_count})</span>
}

export default SubscribersCount
