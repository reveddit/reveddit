import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { startsOver } from 'state'
import { PATH_STR_SUB } from 'utils'
import { usePageType } from 'contexts/page'
import { askAhead } from 'data_processing/aggregations'
import { useTurnstile } from 'hooks/useTurnstile'

// Where what this site knows of a subreddit's history ends. The history page
// itself goes by the data.
const HISTORY_ENDS = 'June 2021'

export const getHistoryPath = (subreddit: string) =>
  `${PATH_STR_SUB}/${subreddit}/history/`

// On a subreddit's page, the history loads while people read what is there, and
// then takes its place without a reload
export const HistoryLink = ({
  subreddit,
  children = 'most upvoted removed comments',
}: {
  subreddit: string
  children?: React.ReactNode
}) => {
  const loadsAhead = startsOver(usePageType())
  const [lacksCode, setLacksCode] = useState(false)
  const { getToken } = useTurnstile()

  useEffect(() => {
    if (loadsAhead) {
      askAhead(subreddit, getToken)
      import('pages/subreddit/aggregations').catch(() => setLacksCode(true))
    }
  }, [loadsAhead, subreddit, getToken])

  return (
    <>
      <Link
        to={getHistoryPath(subreddit)}
        reloadDocument={!loadsAhead || lacksCode}
      >
        {children}
      </Link>
      , up to {HISTORY_ENDS}
    </>
  )
}
