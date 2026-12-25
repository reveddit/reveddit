import React, { useEffect } from 'react'
import {
  SimpleURLSearchParams,
  getCustomClientID,
  getTimeSpan,
  isComment,
  now,
} from 'utils'
import { Listing, itemIsRemoved } from 'data_processing/listing'
import { loadMoreUserItems } from 'data_processing/user'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import {
  HarderLine,
  ItemList,
  ListHeadline,
  SavedFiltersLine,
  getFound,
} from 'components/ItemList'
import { Loading } from 'components/LoadState'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { Icon } from 'components/ui/Icon'
import { CopyButton } from 'components/ui/Links'
import { EmptyUser } from './EmptyUser'
import { EndOfList } from './EndOfList'
import { SearchUnderRemoved } from './SearchUnderRemoved'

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
// visitor's own page. This page can't tell whose it is, so it goes by what is
// marked: with no comment marked, the headline is about the posts.
const getFoundWithoutComments = (listing: Listing, numItems: number) => {
  const { numMatching, numMatchingPosts } = listing
  if (numMatchingPosts) {
    return getFound({ ...listing, numMatching: numMatchingPosts }, 0, POSTS)
  }
  return numMatching
    ? `${numMatching} ${numMatching === 1 ? 'comment' : 'comments'}`
    : getFound(listing, numItems)
}

const getAddressWithout = (param: string) =>
  window.location.pathname +
  new SimpleURLSearchParams(window.location.search).delete(param)

// How close to the end of the page scrolling loads more. The list ends above
// the page's footer.
const NEAR_THE_END = 260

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
        left < NEAR_THE_END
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
  useLoadingAtTheEnd({ user, kind, global })

  const who = `u/${user_about?.name || user}`
  if (loading && !items.length) {
    return <Loading who={who} filters={filters} />
  }
  if (loadProblem?.isConnection && !items.length) {
    return <Problem who={who} />
  }
  const shownNames = show ? show.split(',') : []
  if (
    !items.length ||
    (show && !items.some(({ name }) => shownNames.includes(name)))
  ) {
    return <EmptyUser user={user} kind={kind} state={state} />
  }

  const comments = items.filter(isComment)
  const marksComments = comments.some(itemIsRemoved)
  const isOneItem = show && (after || before)
  return (
    <>
      <ListHeadline
        who={who}
        facts={[getTimeCovered(state)]}
        listing={listing}
        found={
          marksComments ? '' : getFoundWithoutComments(listing, items.length)
        }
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
            {isOneItem ? 'Open the whole page' : 'Show all'}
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
          search={
            (isRunning || Boolean(getCustomClientID())) && (
              <SearchUnderRemoved global={global} />
            )
          }
        />
      )}
      <ItemList listing={listing} itemProps={{ kind }} />
      <EndOfList user={user} kind={kind} global={global} />
    </>
  )
}

export default withFetch(User)
