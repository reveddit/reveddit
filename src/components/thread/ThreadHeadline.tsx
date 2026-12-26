import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PATH_STR_SUB, SimpleURLSearchParams } from 'utils'
import { removedFilter_types, urlParamKeys, useGlobalStore } from 'state'
import { useThreadView } from 'contexts/thread'
import { Headline } from 'components/Headline'
import { getFiltersOn, getFoundInThread } from './foundInThread'

const { removed, all } = removedFilter_types

// The address of a thread or of one comment in it, with what people's own
// pages have added to it
export const useThreadPath = () => {
  const { add_user } = useGlobalStore().state
  const { subreddit, threadID, urlTitle } = useParams()
  return (commentID = '', context: string | number = '') => {
    const params = new SimpleURLSearchParams()
    if (add_user) {
      params.set(urlParamKeys.add_user, add_user)
    }
    if (context) {
      params.set(urlParamKeys.context, String(context))
    }
    const comment = commentID && commentID + '/'
    return `${PATH_STR_SUB}/${subreddit}/comments/${threadID}/${urlTitle || '_'}/${comment}${params.toString()}`
  }
}

// From the whole thread to what was removed, and from any part back to all of
// it. It stays the same button, so the keyboard's place is not lost.
const SwitchPart = () => {
  const { state, removedFilter_update, resetFilters } = useGlobalStore()
  const { linkedID, numRemoved, numInPart } = useThreadView()
  const navigate = useNavigate()
  const path = useThreadPath()()
  const { initialFocusCommentID, items, threadPost, removedFilter } = state
  const isWhole =
    !linkedID && !getFiltersOn(state).length && removedFilter === all

  if (isWhole && (!numRemoved || numRemoved === numInPart)) {
    return null
  }
  if (!isWhole && initialFocusCommentID) {
    // the others were not asked for yet
    const { num_comments } = threadPost
    return (
      <a className="btn small" href={path}>
        Show all
        {num_comments > 1 ? ` ${num_comments.toLocaleString('en-US')}` : ''}
      </a>
    )
  }
  const showAll = async () => {
    await resetFilters('thread')
    if (linkedID) {
      navigate(path)
    }
  }
  const showOnlyRemoved = () => removedFilter_update(removed, 'thread')
  return (
    <button
      type="button"
      className="btn small"
      onClick={isWhole ? showOnlyRemoved : showAll}
    >
      {isWhole
        ? `Show only ${numRemoved === 1 ? 'that one' : 'those'}`
        : `Show all ${items.length.toLocaleString('en-US')}`}
    </button>
  )
}

export const ThreadHeadline = () => (
  <Headline beside={<SwitchPart />}>
    {getFoundInThread(useGlobalStore().state, useThreadView())}
  </Headline>
)

export default ThreadHeadline
