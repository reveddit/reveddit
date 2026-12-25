import React, { useEffect } from 'react'
import { getPostWithComments } from 'api/reddit'
import { useGlobalStore } from 'state'
import { Loading } from 'components/LoadState'
import { Problem } from 'components/Problem'
import NotFound from 'pages/404'

// Nearly every thread's short name has a digit in it. A word without one is
// most likely a wrong address, such as /contact
const canBeThread = (threadID: string) =>
  /^[a-z0-9]*\d[a-z0-9]*$/i.test(threadID)

// An address of one word: a thread's short name, as in redd.it/abc123
export const ThreadRedirect = ({ match }) => {
  const global = useGlobalStore()
  const { threadID } = match.params
  useEffect(() => {
    global.setLoading()
    const find = () => getPostWithComments({ threadID, limit: 0 })
    find()
      .catch(find)
      .then(({ post }) => {
        window.location.href =
          post.permalink + window.location.search + window.location.hash
      })
      .catch(error => {
        console.error('unable to redirect for post id', threadID, error)
        const isUnknown = Number(error?.error) === 404
        global.setError({
          loadProblem: {
            isConnection: !isUnknown && canBeThread(threadID),
            message: error?.message,
          },
        })
      })
  }, [])

  const { error, loadProblem } = global.state
  if (!error) {
    return <Loading words="Looking for this thread" />
  }
  return loadProblem?.isConnection ? <Problem /> : <NotFound />
}

export default ThreadRedirect
