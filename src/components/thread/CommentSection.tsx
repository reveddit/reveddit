import React, { useState } from 'react'
import { useGlobalStore } from 'state'
import { useThreadView } from 'contexts/thread'
import { getSorter } from 'data_processing/threadView'
import { Icon } from 'components/ui/Icon'
import Comment from './Comment'
import { getWordsPredicate } from './foundInThread'

const MAX_COMMENTS_AT_FIRST = 200

const NothingMatches = () => {
  const { state, clearFilters } = useGlobalStore()
  const words = String(state.keywords ?? '').trim()
  return (
    <div className="empty">
      <b>
        {words
          ? `No comment ${getWordsPredicate(words, true)}`
          : 'Nothing matches these filters'}
      </b>
      <button
        type="button"
        className="btn"
        onClick={() => clearFilters('thread')}
      >
        Clear all filters
      </button>
    </div>
  )
}

// As many as have the first 200 comments in them, counting the replies
const getFirst = (comments, numBelow) => {
  let numShown = 0
  const end = comments.findIndex(({ id }) => {
    const isEnough = numShown >= MAX_COMMENTS_AT_FIRST
    numShown += 1 + (numBelow[id] || 0)
    return isEnough
  })
  return end < 0 ? comments : comments.slice(0, end)
}

// The comments, each inside the one it replies to. A long thread starts with
// the first of them.
export const CommentSection = () => {
  const { state } = useGlobalStore()
  const { roots, numBelow, linkedID, filterKey, getLatest } = useThreadView()
  const [showsMore, setShowsMore] = useState(false)
  // for the filters of that time
  const [askedForAll, setAskedForAll] = useState('')
  const { commentTree, limitCommentDepth, showContext } = state

  const isWholeTree = showContext && !linkedID
  const showsAll = isWholeTree && askedForAll === filterKey
  const comments = showsAll
    ? getSorter(state)(commentTree.map(getLatest))
    : roots
  const numHidden = isWholeTree ? commentTree.length - comments.length : 0

  const atFirst =
    showsMore || !limitCommentDepth ? comments : getFirst(comments, numBelow)

  return (
    <div className="threadComments">
      {atFirst.map(comment => (
        <Comment
          key={comment.id}
          comment={comment}
          isRoot={Boolean(linkedID)}
          isAskedFor={showsAll}
        />
      ))}
      {!comments.length && <NothingMatches />}
      {atFirst.length < comments.length ? (
        <button
          type="button"
          className="btn more-comments"
          onClick={() => setShowsMore(true)}
        >
          Load more comments
        </button>
      ) : (
        numHidden > 0 && (
          <button
            type="button"
            className="link-button more-replies"
            onClick={() => setAskedForAll(filterKey)}
          >
            <Icon name="down" small />
            Show hidden comments ({numHidden.toLocaleString('en-US')})
          </button>
        )
      )}
    </div>
  )
}

export default CommentSection
