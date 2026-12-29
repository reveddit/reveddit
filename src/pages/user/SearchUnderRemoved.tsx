import React, { useEffect, useRef, useState } from 'react'
import { endBridgePause } from 'api/reddit/bridge'
import { getWhatFailed } from 'api/reddit/status'
import {
  REPLIES_PER_SEARCH,
  findRemovedParents,
  getUncheckedReplies,
} from 'data_processing/removed_parents'

const NOTHING_YET = { numChecked: 0, numShown: 0, numFound: 0 }

// numShown: how many of them have a thread that Reddit shows
export const getWhatCameOfIt = ({ numChecked, numShown, numFound }) => {
  if (!numChecked) {
    return ''
  }
  const isOne = numChecked === 1
  const replies = isOne ? 'newest reply' : `${numChecked} newest replies`
  return numShown
    ? `Found ${numFound || 'none'} in the ${replies}.`
    : `Reddit doesn't show the ${isOne ? 'thread' : 'threads'} of the ${replies}.`
}

// A reply is hard to find once the comment above it is removed, and nobody
// tells its author. Finding out takes one request per reply, so it starts with
// a click and goes 20 at a time.
// A hook of the page, so that a search goes on while the filters change.
export const useSearchUnderRemoved = (
  global,
  canSearch: boolean,
  // whoever asks for them wants to see all of them
  onStart: () => void
) => {
  const [progress, setProgress] = useState(null)
  const [found, setFound] = useState(NOTHING_YET)
  const [hasFailed, setHasFailed] = useState(false)
  const isStopped = useRef(false)
  const numLeft = getUncheckedReplies(global.state.items).length
  // those refused twice are done with
  const canTryAgain = hasFailed && numLeft > 0

  useEffect(
    () => () => {
      isStopped.current = true
    },
    []
  )

  const start = async () => {
    isStopped.current = false
    onStart()
    if (hasFailed) {
      endBridgePause()
    }
    setHasFailed(false)
    const result = await findRemovedParents({
      global,
      isStopped: () => isStopped.current,
      onProgress: setProgress,
    })
    setProgress(null)
    setHasFailed(result.hasFailed)
    setFound(before => ({
      numChecked: before.numChecked + result.numChecked,
      numShown: before.numShown + result.numShown,
      numFound: before.numFound + result.numFound,
    }))
  }
  const button = words => (
    <button type="button" className="link-button" onClick={start}>
      {words}
    </button>
  )

  if (!canSearch) {
    return { search: null, staysInView: false }
  }
  if (progress) {
    const search = (
      <span className="search">
        <span className="progress" role="status">
          <span className="spinner small" />
          Looking under removed comments, {progress.numChecked} of{' '}
          {progress.total}
        </span>
        <button
          type="button"
          className="link-button"
          onClick={() => (isStopped.current = true)}
        >
          Stop
        </button>
      </span>
    )
    return { search, staysInView: true }
  }
  if (!found.numChecked && !hasFailed) {
    const search = numLeft > 0 && (
      <span className="search">
        {button('Look for replies under removed comments')}
      </span>
    )
    return { search: search || null, staysInView: false }
  }
  const search = (
    <span className="search">
      <span role="status">
        {canTryAgain && getWhatFailed()}
        {getWhatCameOfIt(found)}
      </span>
      {canTryAgain
        ? button('Try again')
        : numLeft > 0 &&
          button(`Look at ${Math.min(numLeft, REPLIES_PER_SEARCH)} more`)}
    </span>
  )
  return { search, staysInView: true }
}

export default useSearchUnderRemoved
