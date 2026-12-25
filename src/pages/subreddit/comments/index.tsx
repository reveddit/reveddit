import React from 'react'
import { CopyLink } from 'components/CopyLink'
import { SimpleURLSearchParams } from 'utils'
import { isOwnServerError } from 'api/common'
import { getTransportStatus } from 'api/reddit/status'
import { ItemList, ListHeadline, SavedFiltersLine } from 'components/ItemList'
import { EmptyBox, Loading } from 'components/LoadState'
import { FROM_PUSHSHIFT, NoLongerAvailable } from 'components/NoLongerAvailable'
import { Pages } from 'components/Pagination'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { SubredditProblem } from 'components/SubredditProblem'
import { NewWindowLink } from 'components/ui/Links'
import { SubredditList } from '../SubredditList'

const MORE_ABOUT_MISSING = '/r/reveddit/comments/gwzbxp/'

const WhatMissingMeans = () => (
  <>
    Nobody removed these. They are on their authors' pages, but Reddit left them
    out of their threads.{' '}
    <NewWindowLink reddit={MORE_ABOUT_MISSING}>More about this</NewWindowLink>
  </>
)

const getPageAddress = (page: number) => {
  const params = new SimpleURLSearchParams(window.location.search)
  return (
    window.location.pathname +
    (page > 1 ? params.set('page', page) : params.delete('page')).toString()
  )
}

const MissingComments = ({ match, global, listing, filters }) => {
  const { subreddit } = match.params
  const { items, loading, loadProblem, paginationMeta } = global.state
  const who = `r/${subreddit}`
  if (loading && !items.length) {
    return <Loading who={who} filters={filters} />
  }
  if (loadProblem?.reason) {
    return (
      <SubredditProblem subreddit={subreddit} reason={loadProblem.reason} />
    )
  }
  if (loadProblem) {
    return getTransportStatus('apikey') === 'ok' ||
      isOwnServerError(loadProblem.message) ? (
      <Problem who={who} />
    ) : (
      <NoLongerAvailable who={who} worksWithKey>
        <p>
          It listed comments that Reddit leaves out of their threads, though
          nobody removed them. Reddit no longer gives this site what it needs to
          show them.
        </p>
      </NoLongerAvailable>
    )
  }
  if (!items.length) {
    return (
      <EmptyBox who={who} icon="check" title="No missing comments found">
        <p>
          None of the comments this site knows of are missing from their threads
          here.
        </p>
      </EmptyBox>
    )
  }
  const { page_number = 1, num_pages = 1, total_count } = paginationMeta || {}
  const { numMatching } = listing
  return (
    <>
      <ListHeadline
        who={who}
        listing={listing}
        found={
          numMatching < items.length
            ? `${numMatching} of ${items.length} missing comments match`
            : `${(total_count || items.length).toLocaleString('en-US')} comments missing from their threads`
        }
        canShowAll={false}
        copy={<CopyLink />}
      />
      {filters}
      <SavedFiltersLine />
      <div className="note-line">
        <span>
          <WhatMissingMeans />
        </span>
      </div>
      <ItemList listing={listing} />
      {num_pages > 1 && (
        <Pages
          back={page_number > 1 ? getPageAddress(page_number - 1) : ''}
          next={page_number < num_pages ? getPageAddress(page_number + 1) : ''}
        >
          <span>
            Page {page_number} of {num_pages}
          </span>
        </Pages>
      )}
    </>
  )
}

const CommentsOfAll = () => (
  <NoLongerAvailable who="r/all">
    <p>
      It listed the newest comments that were removed anywhere on Reddit.{' '}
      {FROM_PUSHSHIFT}
    </p>
  </NoLongerAvailable>
)

const SubredditComments = props => {
  const { match, page_type } = props
  if (page_type === 'missing_comments') {
    return <MissingComments {...props} />
  }
  if (match.params.subreddit.toLowerCase() === 'all') {
    return <CommentsOfAll />
  }
  return <SubredditList {...props} kind="comments" />
}

export default withFetch(SubredditComments)
