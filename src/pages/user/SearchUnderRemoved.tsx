import React, { useEffect, useRef, useState } from 'react'
import { getTransportStatus } from 'api/reddit/status'
import {
  REPLIES_PER_SEARCH,
  findRemovedParents,
  getUncheckedReplies,
} from 'data_processing/removed_parents'

const getWhatFailed = () =>
  /budget_exhausted|rate_limited/.test(getTransportStatus('bridge'))
    ? 'That is as much as Reddit answers for now. Wait a few minutes. '
    : "Reddit didn't answer. "

// A reply is hard to find once the comment above it is removed, and nobody
// tells its author. Finding out takes one request per reply, so it starts with
// a click and goes 20 at a time.
export const SearchUnderRemoved = ({ global }) => {
  const [progress, setProgress] = useState(null)
  const [found, setFound] = useState({ numChecked: 0, numFound: 0 })
  const [hasFailed, setHasFailed] = useState(false)
  const isStopped = useRef(false)
  const numLeft = getUncheckedReplies(global.state.items).length
  const { numChecked, numFound } = found

  useEffect(
    () => () => {
      isStopped.current = true
    },
    []
  )

  const search = async () => {
    isStopped.current = false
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
      numFound: before.numFound + result.numFound,
    }))
  }
  const button = words => (
    <button type="button" className="link-button" onClick={search}>
      {words}
    </button>
  )

  if (progress) {
    return (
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
  }
  if (!numChecked && !hasFailed) {
    return numLeft ? (
      <span className="search">
        {button('Look for replies under removed comments')}
      </span>
    ) : null
  }
  return (
    <span className="search">
      <span role="status">
        {hasFailed && getWhatFailed()}
        {numChecked > 0 &&
          `Found ${numFound || 'none'} in the ${numChecked === 1 ? 'newest reply' : `${numChecked} newest replies`}.`}
      </span>
      {hasFailed
        ? button('Try again')
        : numLeft > 0 &&
          button(`Look at ${Math.min(numLeft, REPLIES_PER_SEARCH)} more`)}
    </span>
  )
}

export default SearchUnderRemoved
