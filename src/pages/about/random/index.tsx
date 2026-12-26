import React, { useEffect } from 'react'
import { randomRedditor } from 'api/reddit'
import { useGlobalStore } from 'state'
import { Loading } from 'components/LoadState'
import { Problem } from 'components/Problem'
import { getLoadProblem } from 'components/RevdditFetcher'
import { PATH_STR_USER, SimpleURLSearchParams } from 'utils'

export const Random = ({ match }) => {
  const global = useGlobalStore()
  const subreddit = match.params.subreddit || 'all'
  useEffect(() => {
    let isCancelled = false
    global.setLoading()
    randomRedditor(subreddit)
      .then(author => {
        if (!author) {
          throw new Error('no answer')
        }
        if (!isCancelled) {
          const searchParams = new SimpleURLSearchParams(window.location.search)
          if (subreddit !== 'all') {
            searchParams.set('x_subreddit', subreddit)
          }
          // a page started any other way would keep this one's state
          window.location.href =
            `${PATH_STR_USER + '/' + author}/` + searchParams.toString()
        }
      })
      .catch(error => {
        console.error(error)
        if (!isCancelled) {
          global.setError({ loadProblem: getLoadProblem(error) })
        }
      })
    return () => {
      isCancelled = true
    }
  }, [])

  return global.state.error ? (
    <Problem />
  ) : (
    <Loading words={`Looking for a random person in r/${subreddit}`} />
  )
}

export default Random
