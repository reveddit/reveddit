import React from 'react'
import { PATH_STR_SUB } from 'utils'

// Where what this site knows of a subreddit's history ends. The history page
// itself goes by the data.
const HISTORY_ENDS = 'June 2021'

export const getHistoryPath = (subreddit: string) =>
  `${PATH_STR_SUB}/${subreddit}/history/`

export const HistoryLink = ({
  subreddit,
  children = 'most upvoted removed comments',
}: {
  subreddit: string
  children?: React.ReactNode
}) => (
  <>
    <a href={getHistoryPath(subreddit)}>{children}</a>, up to {HISTORY_ENDS}
  </>
)
