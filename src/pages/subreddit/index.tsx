import React from 'react'
import { CopyLink } from 'components/CopyLink'
import { ItemList, ListHeadline, SavedFiltersLine } from 'components/ItemList'
import { Loading } from 'components/LoadState'
import { FROM_PUSHSHIFT, NoLongerAvailable } from 'components/NoLongerAvailable'
import { withFetch } from 'components/RevdditFetcher'
import { NewWindowLink } from 'components/ui/Links'
import { SubredditList } from './SubredditList'

// Two lists of removed posts whose sources are gone, for everyone. An old link
// can still lead to them.

const PostsFromAll = ({ who, subreddit }) => (
  <NoLongerAvailable who={who}>
    <p>
      It listed posts that had made it to r/all before they were removed. The
      site they came from no longer answers.
    </p>
    {subreddit !== 'all' && (
      <p>
        <a href={`/v/${subreddit}/`}>What else r/{subreddit} removed</a>
      </p>
    )}
  </NoLongerAvailable>
)

const PostsOfDomain = ({ domain }) => (
  <NoLongerAvailable who={domain}>
    <p>
      It listed removed posts that link to {domain}. {FROM_PUSHSHIFT}
    </p>
    <p>
      Reddit has its own list, of{' '}
      <NewWindowLink reddit={`/domain/${domain}/`}>
        those that are still up
      </NewWindowLink>
      .
    </p>
  </NoLongerAvailable>
)

const SubredditPosts = props => {
  const { match, page_type, global, listing, filters } = props
  const { subreddit, domain } = match.params
  const { items, loading, frontPage } = global.state
  const isDomain = page_type === 'domain_posts'
  if (!isDomain && subreddit.toLowerCase() !== 'all' && !frontPage) {
    return <SubredditList {...props} kind="posts" />
  }
  const who = isDomain ? domain : `r/${subreddit}`
  if (items.length) {
    return (
      <>
        <ListHeadline who={who} listing={listing} copy={<CopyLink />} />
        {filters}
        <SavedFiltersLine />
        <ItemList listing={listing} />
      </>
    )
  }
  if (loading) {
    return <Loading who={who} filters={filters} />
  }
  return isDomain ? (
    <PostsOfDomain domain={domain} />
  ) : (
    <PostsFromAll who={who} subreddit={subreddit} />
  )
}

export default withFetch(SubredditPosts)
