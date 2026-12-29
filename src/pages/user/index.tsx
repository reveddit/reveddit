import React, { useEffect, useRef } from 'react'
import {
  SimpleURLSearchParams,
  getCustomClientID,
  getTimeSpan,
  isComment,
  now,
} from 'utils'
import { removedFilter_types } from 'state'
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
import { count } from 'components/found'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { Icon } from 'components/ui/Icon'
import { CopyButton } from 'components/ui/Links'
import { EmptyUser, getAccountFacts } from './EmptyUser'
import { EndOfList } from './EndOfList'
import { POSTS, getFoundWithoutComments, getUnknownPosts } from './foundPosts'
import { HiddenAccount, getFoundHidden } from './HiddenAccount'
import { useSearchUnderRemoved } from './SearchUnderRemoved'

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
// visitor's own page. Since 0.0.6.6 it says whether this is that page, and the
// list is then read through it. Before, or while it doesn't know, its marks on
// the items tell: it notes which of the visitor's own comments it hasn't
// confirmed lately, and marks the ones it knows were removed. What Reddit's
// staff removed says so on every page.
// (A moderator gets marks on someone else's page too, for what was removed in
// their own subreddits, so without the extension's word that page looks like
// their own.)
const showsRemovedComments = ({ items, whosePage, readAsOwner }) =>
  whosePage.own !== 'no' &&
  (readAsOwner ||
    items.some(
      item =>
        item.reveddit_unverified ||
        (isComment(item) && item.removed && !item.removedby_evil)
    ))

// Until the extension has checked the account since its owner signed in (it says
// so from 0.0.6.8), it marks nothing, which says nothing of a comment. The
// headline is then about the posts, as on someone else's page. An account that
// others can't see stays unchecked while that lasts, and has words of its own.
const isUnchecked = ({ items, whosePage }) =>
  whosePage.unchecked === true &&
  whosePage.hiddenSince === undefined &&
  !items.some(item => isComment(item) && item.removed && !item.removedby_evil)

// It doesn't check an account that only this window is signed in to, such as a
// second one in a Firefox private window, nor the older part of any account's
// list. A private window isn't told either that this is its owner's page. The
// extension's marks do tell: they're on the owner's items alone, and here on
// every one.
const isNeverChecked = (comments, { whosePage }) =>
  whosePage.own === 'unknown' &&
  comments.length > 0 &&
  comments.every(comment => comment.reveddit_unverified)

// The visitor's own account, which nobody else can see, until its owner asks
// for the list
const isBehindBox = ({ whosePage, showsHiddenAccount }) =>
  whosePage.hiddenSince !== undefined && !showsHiddenAccount

const getAddressWithout = (param: string) =>
  window.location.pathname +
  new SimpleURLSearchParams(window.location.search).delete(param)

// Scrolling loads more only at the very end, as it always has. Every page of a
// list is a request to Reddit.
const AT_THE_END = 2

const useLoadingAtTheEnd = ({ user, kind, global }) => {
  useEffect(() => {
    const loadMoreAtTheEnd = () => {
      const state = global.getState()
      const { items, userNext, loading, error, show } = state
      const left =
        document.body.offsetHeight - window.innerHeight - window.scrollY
      if (
        items.length &&
        userNext &&
        !loading &&
        !error &&
        !show &&
        !isBehindBox(state) &&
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
    isRunning || Boolean(getCustomClientID()),
    () => setShowsAllHarder(true)
  )
  useLoadingAtTheEnd({ user, kind, global })

  // Its box goes with the click on "Show my items", and whoever goes from one
  // thing to the next with the keyboard goes on at the headline
  const hasBox = isBehindBox(state)
  const hadBox = useRef(false)
  useEffect(() => {
    const headline = document.querySelector<HTMLElement>('.headline h1')
    if (hadBox.current && state.showsHiddenAccount && headline) {
      headline.tabIndex = -1
      headline.focus({ preventScroll: true })
    }
    hadBox.current = hasBox
  }, [hasBox, state.showsHiddenAccount])

  const who = `u/${user_about?.name || user}`
  if (loading && !items.length) {
    return <Loading who={who} filters={filters} />
  }
  if (hasBox) {
    const { hiddenSince, suspended, unsure } = state.whosePage
    return (
      <HiddenAccount
        who={who}
        since={hiddenSince}
        isSuspended={!!suspended}
        isUnsure={!!unsure}
      />
    )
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
  const neverChecked = isNeverChecked(comments, state)
  const unchecked = isUnchecked(state)
  const marksComments =
    !unchecked && !neverChecked && showsRemovedComments(state)
  const isOwn = marksComments || neverChecked || state.whosePage.own === 'yes'
  const isHidden = state.whosePage.hiddenSince !== undefined
  const showsAll = state.removedFilter === removedFilter_types.all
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
          isHidden && listing.numMatching && showsAll
            ? getFoundHidden(
                listing.numMatching,
                state.whosePage.suspended || state.whosePage.unsure
              )
            : marksComments
              ? ''
              : getFoundWithoutComments(listing, items.length)
        }
        visible={
          // Reddit's staff and a moderator's own removals show on comments too
          marksComments || listing.shownItems.some(isComment)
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
              isHidden
                ? "Link copied. Others can't see this account."
                : isOwn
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
      {!isOwn && comments.length > 0 && !show && (
        <Line>
          Reddit no longer shows which of someone else's comments were removed.
        </Line>
      )}
      {listing.numUnknownPosts > 0 && !show && (
        <Line>{getUnknownPosts(listing, marksComments)}</Line>
      )}
      {unchecked && comments.length > 0 && !show && (
        <Line>
          The extension hasn't checked this account since you signed in. Once it
          has, reload this page to see which comments were removed.
        </Line>
      )}
      {neverChecked && !show && (
        <Line>
          The extension hasn't checked these comments lately, so it can't tell
          which of them were removed.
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
