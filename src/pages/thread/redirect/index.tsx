import React, { useEffect } from 'react'
import { getPostWithComments } from 'api/reddit'
import { useGlobalStore } from 'state'
import { Loading } from 'components/LoadState'
import { Problem } from 'components/Problem'
import NotFound from 'pages/404'
import NoThread from 'pages/thread/NoThread'

// Nearly every thread's short name has a digit in it. A word without one is
// most likely a wrong address, such as /contact
const canBeThread = (threadID: string) =>
  window.location.pathname.startsWith('/comments/') ||
  /^[a-z0-9]*\d[a-z0-9]*$/i.test(threadID)

// An address with a thread's short name but not its subreddit, as in
// redd.it/abc123 and reddit.com/comments/abc123/title/comment
export const ThreadRedirect = ({ match }) => {
  const global = useGlobalStore()
  const { threadID, commentID } = match.params
  useEffect(() => {
    global.setLoading()
    const find = () => getPostWithComments({ threadID, limit: 0 })
    find()
      .catch(find)
      .then(({ post }) => {
        const { search, hash } = window.location
        window.location.href =
          post.permalink + (commentID ? `${commentID}/` : '') + search + hash
      })
      .catch(error => {
        console.error('unable to redirect for post id', threadID, error)
        // with a key Reddit's own words come, over the extension the status
        const isUnknown = Number(error?.error ?? error?.status) === 404
        global.setError({
          loadProblem: {
            isConnection: !isUnknown && canBeThread(threadID),
            message: error?.message,
            outcome: error?.outcome,
            fromPages: error?.fromPages,
          },
        })
      })
  }, [])

  const { error, loadProblem } = global.state
  if (!error) {
    return <Loading words="Looking for this thread" />
  }
  if (loadProblem?.isConnection) {
    return <Problem />
  }
  return canBeThread(threadID) ? <NoThread /> : <NotFound />
}

export default ThreadRedirect
