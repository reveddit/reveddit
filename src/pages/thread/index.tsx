import React, { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PATH_STR_SUB } from 'utils'
import { useGlobalStore } from 'state'
import { ThreadViewProvider, useThreadView } from 'contexts/thread'
import { getThreadView, withOwnWords } from 'data_processing/threadView'
import { useIsMobile } from 'hooks/mobile'
import { useOwnWords } from 'hooks/ownWords'
import { withFetch } from 'components/RevdditFetcher'
import { FindWords } from 'components/filters'
import { Headline } from 'components/Headline'
import { SavedFiltersLine } from 'components/ItemList'
import { Bones, EmptyBox, Loading } from 'components/LoadState'
import { Problem } from 'components/Problem'
import { SubredditProblem } from 'components/SubredditProblem'
import CommentSection from 'components/thread/CommentSection'
import KeepPlace from 'components/thread/KeepPlace'
import { useJumpToLinked } from 'components/thread/commentLinks'
import ThreadHeadline, { useThreadPath } from 'components/thread/ThreadHeadline'
import ThreadPost from 'components/thread/ThreadPost'
import { Icon, IconName } from 'components/ui/Icon'
import { NewWindowLink } from 'components/ui/Links'

// ---- nothing to show ----

const NoThread = ({ subreddit }) => (
  <EmptyBox
    who={`r/${subreddit}`}
    icon="search"
    title="There is no thread at this address"
    actions={
      <a className="btn" href={`${PATH_STR_SUB}/${subreddit}/`}>
        See this subreddit
      </a>
    }
  >
    <p>
      Check the address. Reddit gives the same answer for every thread of a
      subreddit that it has banned.
    </p>
  </EmptyBox>
)

const ThreadRefused = ({ subreddit }) => {
  const { threadID } = useParams()
  return (
    <EmptyBox
      who={`r/${subreddit}`}
      icon="shield"
      title="Reddit refused to show this thread"
      actions={
        <>
          <NewWindowLink
            reddit={`/r/${subreddit}/comments/${threadID}/`}
            className="btn"
          >
            Open on Reddit
          </NewWindowLink>
          <button
            type="button"
            className="btn"
            onClick={() => window.location.reload()}
          >
            <Icon name="retry" small />
            Try again
          </button>
        </>
      }
    >
      <p>
        Its subreddit may be quarantined, which Reddit shows only after a
        warning, or Reddit may be refusing your network, as it does with some
        VPNs. Open the thread there to see which it is, then try again.
      </p>
    </EmptyBox>
  )
}

const LoadProblem = ({ subreddit }) => {
  const { loadProblem } = useGlobalStore().state
  const reason = loadProblem?.reason
  switch (reason) {
    case undefined:
      return <Problem who={`r/${subreddit}`} />
    case 'no_thread':
      return <NoThread subreddit={subreddit} />
    case 'forbidden':
      return <ThreadRefused subreddit={subreddit} />
  }
  return <SubredditProblem subreddit={subreddit} reason={reason} />
}

// ---- what to know about the comments below ----

const Note = ({
  icon,
  children,
}: {
  icon: IconName
  children: React.ReactNode
}) => (
  <div className="note-line">
    <Icon name={icon} small />
    <span>{children}</span>
  </div>
)

// The address names a comment that Reddit didn't send
const useIsLinkedCommentGone = () => {
  const { commentID } = useParams()
  const { linkedID } = useThreadView()
  return Boolean(commentID && !linkedID)
}

const LinkedCommentGone = () => {
  const { initialFocusCommentID } = useGlobalStore().state
  const path = useThreadPath()()
  return useIsLinkedCommentGone() ? (
    <Note icon="hidden">
      Reddit doesn't show the comment this link leads to. It may have been
      removed or deleted.{' '}
      {initialFocusCommentID ? (
        <a href={path}>Show the whole thread</a>
      ) : (
        'This is the whole thread.'
      )}
    </Note>
  ) : null
}

const FlatNote = () => {
  const { state, selection_update } = useGlobalStore()
  return state.showContext ? null : (
    <Note icon="bubble">
      Replies stand on their own in this list.{' '}
      <button
        type="button"
        className="link-button"
        onClick={() => selection_update('showContext', true, 'thread')}
      >
        Show them under their parent
      </button>
    </Note>
  )
}

const IncompleteNote = () => {
  const { items, threadPost, numCommentsNotLoaded, initialFocusCommentID } =
    useGlobalStore().state
  if (!numCommentsNotLoaded) {
    return null
  }
  const { num_comments, permalink } = threadPost
  const hasNumbers = !initialFocusCommentID && num_comments > items.length
  return (
    <Note icon="info">
      Reddit gave this page only{' '}
      {hasNumbers
        ? `${items.length.toLocaleString('en-US')} of the ${num_comments.toLocaleString('en-US')} comments`
        : 'some of the comments'}
      , so more may have been removed.{' '}
      <NewWindowLink reddit={permalink}>See the others on Reddit</NewWindowLink>
    </Note>
  )
}

const StoppedNote = () =>
  useGlobalStore().state.error ? (
    <Note icon="warn">
      The rest of this thread didn't load.{' '}
      <button
        type="button"
        className="link-button"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </Note>
  ) : null

const NoComments = () => {
  const { num_comments, permalink } = useGlobalStore().state.threadPost
  const isLinkedCommentGone = useIsLinkedCommentGone()
  const path = useThreadPath()()
  if (isLinkedCommentGone) {
    return (
      <div className="empty">
        <b>Reddit doesn't show the comment this link leads to</b>
        It may have been removed or deleted.
        <br />
        <a className="btn" href={path}>
          Show the whole thread
        </a>
      </div>
    )
  }
  return num_comments > 0 ? (
    <div className="empty">
      <b>
        {num_comments === 1
          ? 'Reddit counts one comment here, but shows none'
          : `Reddit counts ${num_comments.toLocaleString('en-US')} comments here, but shows none`}
      </b>
      They may have been removed or deleted.
      <br />
      <NewWindowLink reddit={permalink} className="btn">
        Open on Reddit
      </NewWindowLink>
    </div>
  ) : (
    <div className="empty">
      <b>No comments yet</b>
    </div>
  )
}

// ---- the page ----

// As high as the headline that comes in its place, with its button
const LoadingHeadline = () => {
  const { linkedID, numRemoved } = useThreadView()
  const hasButton = linkedID || numRemoved
  return (
    <Headline>
      <span
        className={`loading rest ${hasButton ? 'has-button' : ''}`}
        role="status"
      >
        <span className="spinner" />
        Loading the rest of this thread
      </span>
    </Headline>
  )
}

// While the rest of the thread loads, people read what is here. So the comments
// stay the same ones, and what stands above them has its place from the start.
const Comments = ({ filters, isLoading }) => {
  const { items } = useGlobalStore().state
  const isMobile = useIsMobile()
  if (!items.length) {
    return isLoading ? (
      <>
        <LoadingHeadline />
        <Bones />
      </>
    ) : (
      <>
        <StoppedNote />
        <NoComments />
      </>
    )
  }
  // on a phone they are one button, over the comments
  const hasTools = !isLoading || !isMobile
  return (
    <>
      {isLoading ? <LoadingHeadline /> : <ThreadHeadline />}
      {hasTools && (
        <div
          className={`thread-tools ${isLoading ? 'not-yet' : ''}`}
          inert={isLoading}
        >
          {filters}
          {!isMobile && <FindWords />}
        </div>
      )}
      <SavedFiltersLine />
      {!isLoading && <LinkedCommentGone />}
      <FlatNote />
      <IncompleteNote />
      <StoppedNote />
      <CommentSection />
    </>
  )
}

const Thread = withFetch(({ filters }) => {
  const { state } = useGlobalStore()
  const { subreddit, commentID } = useParams()
  const { threadPost, loading, error } = state
  // Links under a comment load things too, long after the page did
  const [hasLoaded, setHasLoaded] = useState(false)
  const isThere = Boolean(threadPost.id)
  useJumpToLinked()
  useEffect(() => {
    if (isThere && !loading) {
      setHasLoaded(true)
    }
  }, [isThere, loading])
  const ownWords = useOwnWords(state)
  // the store hands out a new state for every change
  const view = useMemo(
    () => getThreadView(state, commentID, ownWords),
    [state, commentID, ownWords]
  )

  if (!isThere) {
    return error && !loading ? (
      <LoadProblem subreddit={subreddit} />
    ) : (
      <Loading filters={filters} words="Loading this thread from Reddit" />
    )
  }
  return (
    <ThreadViewProvider value={view}>
      <KeepPlace isLoading={loading}>
        <ThreadPost
          post={withOwnWords(threadPost, ownWords[threadPost.name])}
        />
        <Comments filters={filters} isLoading={loading && !hasLoaded} />
      </KeepPlace>
    </ThreadViewProvider>
  )
})

export default Thread
