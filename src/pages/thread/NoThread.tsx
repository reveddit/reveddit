import React from 'react'
import { useParams } from 'react-router-dom'
import { PATH_STR_SUB } from 'utils'
import { useGlobalStore } from 'state'
import { EmptyBox } from 'components/LoadState'
import { NewWindowLink } from 'components/ui/Links'

// Reddit answered 404 for a thread. An address that names no subreddit has only
// the thread's short name. Where only its data was asked for, that can also be how
// Reddit refuses them all.
export const NoThread = ({ subreddit = '' }) => {
  const { threadID } = useParams()
  const isSure = useGlobalStore().state.loadProblem?.fromPages
  return (
    <EmptyBox
      who={subreddit && `r/${subreddit}`}
      icon="search"
      title={
        isSure
          ? 'Reddit shows no thread at this address'
          : 'Reddit answered "not found"'
      }
      actions={
        <>
          <NewWindowLink reddit={`/comments/${threadID}/`} className="btn">
            Open on Reddit
          </NewWindowLink>
          {subreddit && (
            <a className="btn" href={`${PATH_STR_SUB}/${subreddit}/`}>
              See this subreddit
            </a>
          )}
        </>
      }
    >
      <p>
        {isSure
          ? 'Check the address. Reddit gives the same answer for every thread of a subreddit that it has banned.'
          : "The address may be wrong, or Reddit may have banned the subreddit. If you see this for every thread, Reddit is refusing this site's requests."}
      </p>
    </EmptyBox>
  )
}

export default NoThread
