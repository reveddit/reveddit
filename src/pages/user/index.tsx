import React, { useEffect } from 'react'
import {
  SimpleURLSearchParams,
  getCustomClientID,
  getTimeSpan,
  isComment,
  now,
} from 'utils'
import { Listing } from 'data_processing/listing'
import { loadMoreUserItems } from 'data_processing/user'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { useSettings } from 'hooks/useSettings'
import {
  HarderLine,
  ItemList,
  ListHeadline,
  SavedFiltersLine,
} from 'components/ItemList'
import { Loading } from 'components/LoadState'
import { count, getFound } from 'components/found'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { Icon } from 'components/ui/Icon'
import { CopyButton } from 'components/ui/Links'
import { EmptyUser, getAccountFacts } from './EmptyUser'
import { EndOfList } from './EndOfList'
import { useSearchUnderRemoved } from './SearchUnderRemoved'

const POSTS = { one: 'post', many: 'posts' }

const toDay = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

// The time the list covers. Only a list by date has one.
const getTimeCovered = ({
  sort,
  after,
  before,
  show,
  oldestTimestamp,
  newestTimestamp,
}) => {
  if (sort !== 'new' || show || !oldestTimestamp) {
    return ''
  }
  if (!after && !before) {
    return `The last ${getTimeSpan(now - oldestTimestamp)}`
  }
  const days = [toDay(oldestTimestamp), toDay(newestTimestamp)]
  return [...new Set(days)].join(' to ')
}

// Only the extension can tell which comments were removed, and only on the
// visitor's own page. It doesn't say whose page it is, but it notes which of
// the visitor's own comments it hasn't confirmed lately, and marks the ones it
// knows were removed. What Reddit's staff removed says so on every page.
// (A moderator sees marks on someone else's page too, for what was removed in
// their own subreddits. This page can't tell those apart yet.)
const isOwnPage = (items: any[]) =>
  items.some(
    item =>
      item.reveddit_unverified ||
      (isComment(item) && item.removed && !item.removedby_evil)
  )

// On another page, the headline is about the posts
const getFoundWithoutComments = (listing: Listing, numItems: number) => {
  const { numMatching, numMatchingPosts } = listing
  if (numMatchingPosts) {
    return getFound({ ...listing, numMatching: numMatchingPosts }, 0, POSTS)
  }
  return numMatching
    ? `${count(numMatching)} ${numMatching === 1 ? 'comment' : 'comments'}`
    : getFound(listing, numItems)
}

const getAddressWithout = (param: string) =>
  window.location.pathname +
  new SimpleURLSearchParams(window.location.search).delete(param)

// Scrolling loads more only at the very end, as it always has. Every page of a
// list is a request to Reddit.
const AT_THE_END = 2

const useLoadingAtTheEnd = ({ user, kind, global }) => {
  useEffect(() => {
    const loadMoreAtTheEnd = () => {
      const { items, userNext, loading, error, show } = global.getState()
      const left =
        document.body.offsetHeight - window.innerHeight - window.scrollY
      if (
        items.length &&
        userNext &&
        !loading &&
        !error &&
        !show &&
        left < AT_THE_END
      ) {
        loadMoreUserItems(user, kind, global)
      }
    }
    window.addEventListener('scroll', loadMoreAtTheEnd, { passive: true })
    return () => window.removeEventListener('scroll', loadMoreAtTheEnd)
  }, [])
}

const Line = ({ icon = 'info' as const, children }) => (
  <div className="note-line">
    <Icon name={icon} small />
    <span>{children}</span>
  </div>
)

const User = ({
  match,
  global,
  listing,
  filters,
  showsAllHarder,
  setShowsAllHarder,
}) => {
  const { user, kind = '' } = match.params
  const { state } = global
  const { items, loading, loadProblem, user_about, show, after, before } = state
  const isRunning = useExtensionStatus() === 'running'
  const { showAccountInfo } = useSettings()
  const { search, staysInView } = useSearchUnderRemoved(
    global,
    isRunning || Boolean(getCustomClientID())
  )
  useLoadingAtTheEnd({ user, kind, global })

  const who = `u/${user_about?.name || user}`
  if (loading && !items.length) {
    return <Loading who={who} filters={filters} />
  }
  if (loadProblem?.isConnection && !items.length) {
    return <Problem who={who} />
  }
  const shownNames = show ? show.split(',') : []
  const isMissing = show && !items.some(({ name }) => shownNames.includes(name))
  if (isMissing && loading) {
    return (
      <Loading
        who={who}
        words={`Looking for it, ${count(items.length)} so far`}
      />
    )
  }
  if (!items.length || isMissing) {
    return <EmptyUser user={user} kind={kind} global={global} />
  }

  const comments = items.filter(isComment)
  const marksComments = isOwnPage(items)
  const isOneItem = show && (after || before)
  return (
    <>
      <ListHeadline
        who={who}
        facts={[
          getTimeCovered(state),
          ...(showAccountInfo ? getAccountFacts(user_about || {}) : []),
        ]}
        listing={listing}
        found={
          marksComments ? '' : getFoundWithoutComments(listing, items.length)
        }
        visible={
          marksComments
            ? undefined
            : { total: listing.numMatchingPosts, nouns: POSTS }
        }
        canShowAll={!show}
        copy={
          <CopyButton
            className="btn small text"
            path={
              window.location.pathname.replace(/^\/user/, '/y') +
              window.location.search
            }
            said={
              marksComments
                ? "Link copied. Others won't see which comments were removed."
                : undefined
            }
          >
            <Icon name="link" small />
            Copy link
          </CopyButton>
        }
      />
      {filters}
      <SavedFiltersLine />
      {show && (
        <Line>
          {isOneItem
            ? 'This link shows one item. '
            : 'Showing only the items this link was made for. '}
          <a
            href={
              isOneItem ? window.location.pathname : getAddressWithout('show')
            }
          >
            Open the whole page
          </a>
        </Line>
      )}
      {!marksComments && comments.length > 0 && !show && (
        <Line>
          Reddit no longer shows which of someone else's comments were removed.
        </Line>
      )}
      {!show && (
        <HarderLine
          listing={listing}
          showsAllHarder={showsAllHarder}
          setShowsAllHarder={setShowsAllHarder}
          search={search}
          staysInView={staysInView}
        />
      )}
      <ItemList listing={listing} itemProps={{ kind }} />
      <EndOfList {...{ user, kind, global, listing }} />
    </>
  )
}

export default withFetch(User)
