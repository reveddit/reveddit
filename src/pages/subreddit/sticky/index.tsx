import React, { useEffect } from 'react'
import { getSticky } from 'api/reddit'
import { SimpleURLSearchParams } from 'utils'
import { useGlobalStore } from 'state'
import { EmptyBox, Loading } from 'components/LoadState'
import { NewWindowLink } from 'components/ui/Links'

const NUM = 'num'

// Leads to the post pinned in a subreddit
const SubredditSticky = ({ match }) => {
  const { subreddit } = match.params
  const global = useGlobalStore()
  useEffect(() => {
    global.setLoading()
    const params = new SimpleURLSearchParams(window.location.search)
    getSticky(subreddit, params.get(NUM))
      .catch(() => '')
      .then(permalink => {
        if (permalink) {
          params.delete(NUM)
          window.location.href = permalink + params.toString()
        } else {
          global.setError()
        }
      })
  }, [])
  const who = `r/${subreddit}`
  if (!global.state.error) {
    return <Loading who={who} words="Looking for the pinned post" />
  }
  return (
    <EmptyBox
      who={who}
      icon="pin"
      title="No pinned post found"
      actions={
        <NewWindowLink
          reddit={`/r/${subreddit}/about/sticky${window.location.search}`}
          className="btn"
        >
          Open on Reddit
        </NewWindowLink>
      }
    >
      <p>This subreddit may have none, or Reddit didn't answer.</p>
    </EmptyBox>
  )
}

export default SubredditSticky
