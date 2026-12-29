import React, { useState } from 'react'
import { useGlobalStore } from 'state'
import { endBridgePause } from 'api/reddit/bridge'
import { getWhatFailed } from 'api/reddit/status'
import { loadMoreComments } from 'data_processing/thread'
import { NewWindowLink } from 'components/ui/Links'
import Note from './Note'

// Reddit gives a long thread in parts, and each of them takes a request. So the
// page asks for the others only when someone wants them.
// A hook of the page, which keeps the reader's place when they come in.
export const useMoreComments = () => {
  const global = useGlobalStore()
  const [isAsking, setIsAsking] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  const ask = async () => {
    if (hasFailed) {
      endBridgePause()
    }
    setHasFailed(false)
    setIsAsking(true)
    try {
      await loadMoreComments(global)
    } catch (error) {
      console.error(error)
      setHasFailed(true)
    }
    setIsAsking(false)
  }
  return { isAsking, hasFailed, ask }
}

// It gets no wider while it asks, so the line stays as high as it is
const getButtonWords = ({ isAsking, hasFailed }) =>
  isAsking ? (
    <>
      <span className="spinner small" />
      Asking Reddit
    </>
  ) : hasFailed ? (
    'Try again'
  ) : (
    'Ask Reddit for more'
  )

// How much of the thread is here, if Reddit counts more. It counts comments
// that it doesn't list too, so this says nothing about what became of them.
export const IncompleteNote = ({
  more,
  isLoading,
}: {
  more: ReturnType<typeof useMoreComments>
  isLoading: boolean
}) => {
  const {
    items,
    threadPost,
    initialFocusCommentID,
    numCommentsNotLoaded,
    numLeftOut,
    sortsForMore = [],
  } = useGlobalStore().state
  const { num_comments, permalink } = threadPost
  const others = (
    <NewWindowLink reddit={permalink}>See the others on Reddit</NewWindowLink>
  )

  if (initialFocusCommentID) {
    // only that comment and what is around it was asked for
    return numCommentsNotLoaded ? (
      <Note icon="info">
        This page could load only some of the comments. {others}
      </Note>
    ) : null
  }
  if (!(num_comments > items.length)) {
    return null
  }
  const numbers = `${items.length.toLocaleString('en-US')} of the ${num_comments.toLocaleString('en-US')} comments`
  const canAsk = numLeftOut > 0 && sortsForMore.length > 0
  return (
    <Note icon="info">
      <span role="status">
        {canAsk || isLoading
          ? `This page has only ${numbers} so far. `
          : `This page could load only ${numbers}. `}
        {more.hasFailed && getWhatFailed()}
      </span>
      {canAsk ? (
        <button
          type="button"
          className="link-button"
          disabled={isLoading}
          aria-disabled={more.isAsking}
          onClick={more.isAsking ? undefined : more.ask}
        >
          {getButtonWords(more)}
        </button>
      ) : (
        numLeftOut > 0 && others
      )}
    </Note>
  )
}

export default IncompleteNote
