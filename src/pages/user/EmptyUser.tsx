import React from 'react'
import { PATH_STR_USER, getTimeSpan, now } from 'utils'
import { COMMENTS, GILDED, SUBMITTED } from 'api/reddit'
import { loadMoreUserItems } from 'data_processing/user'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { getTrouble } from 'components/Problem'
import { NewWindowLink } from 'components/ui/Links'

// A user page that loaded and has nothing to list says why, as far as Reddit's
// answers tell

const EMPTY_TABS = {
  [COMMENTS]: {
    title: 'No comments to show',
    words: 'Its posts may still be listed.',
  },
  [SUBMITTED]: {
    title: 'No posts to show',
    words: 'Its comments may still be listed.',
  },
  [GILDED]: {
    title: 'Nothing gilded to show',
    words: 'Its posts and comments may still be listed.',
  },
}

// Reddit doesn't say when an account hides its history. Karma from more than
// a new account's first few votes means it had posts or comments.
const HAS_WRITTEN = 10

// Reddit's web page of an account can leave it out
const getKarma = ({ link_karma = undefined, comment_karma = undefined }) =>
  link_karma === undefined && comment_karma === undefined
    ? undefined
    : (link_karma || 0) + (comment_karma || 0)

export const getAccountFacts = user_about => {
  const { created_utc, is_suspended } = user_about
  if (!created_utc || is_suspended) {
    return []
  }
  const karma = getKarma(user_about)
  return [
    `${getTimeSpan(now - created_utc)} old`,
    ...(karma === undefined ? [] : [`${karma.toLocaleString('en-US')} karma`]),
  ]
}

const OpenOnReddit = ({ user }) => (
  <NewWindowLink reddit={`/user/${user}/`} className="btn">
    Open on Reddit
  </NewWindowLink>
)

export const EmptyUser = ({ user, kind, global }) => {
  const { user_about = {}, loadProblem, sort, t } = global.state
  const { after, before, show, userNext, items, error } = global.state
  const reason = user_about.is_suspended ? 'suspended' : loadProblem?.reason
  const who = `u/${user_about.name || user}`
  const page = `${PATH_STR_USER}/${user}/`
  const box = { who, facts: getAccountFacts(user_about) }

  if (reason === 'nobody') {
    return (
      <EmptyBox
        {...box}
        icon="search"
        title="No account has this name"
        actions={<LookUp prefix="u/" startsWith={user} />}
      >
        <p>Check the spelling.</p>
      </EmptyBox>
    )
  }
  if (reason === 'suspended') {
    return (
      <EmptyBox
        {...box}
        icon="shield"
        title="Reddit suspended this account"
        actions={<OpenOnReddit user={user} />}
      >
        <p>Reddit doesn't show its posts and comments while it is suspended.</p>
      </EmptyBox>
    )
  }
  if (reason === 'gone' || reason === 'not_shown') {
    const isTaken = reason === 'gone'
    return (
      <EmptyBox
        {...box}
        icon="cross"
        title={
          isTaken
            ? 'This account is deleted or shadowbanned'
            : 'Reddit shows no account with this name'
        }
        actions={
          <>
            <OpenOnReddit user={user} />
            <NewWindowLink reddit="/r/ShadowBan/" className="btn">
              Ask in r/ShadowBan
            </NewWindowLink>
          </>
        }
      >
        <p>
          {isTaken
            ? 'Reddit gives the same answer for both.'
            : 'It may be deleted or shadowbanned, or the name may be misspelled.'}{' '}
          If the account is yours and you can still sign in, it is shadowbanned:
          only you see what you write.
        </p>
      </EmptyBox>
    )
  }
  if (show && userNext && !after && !before) {
    const trouble = error && getTrouble(loadProblem)
    return (
      <EmptyBox
        {...box}
        icon="search"
        title={`Not among the first ${items.length} here`}
        actions={
          <>
            <button
              type="button"
              className="btn main"
              onClick={() => loadMoreUserItems(user, kind, global, true)}
            >
              {error ? 'Try again' : 'Look through the rest'}
            </button>
            <a className="btn" href={page}>
              Show the whole page
            </a>
          </>
        }
      >
        <p>
          {trouble ? (
            <>
              The rest didn't load: {trouble.title}. {trouble.words}
            </>
          ) : (
            'What this link was made for may be further down the list.'
          )}
        </p>
      </EmptyBox>
    )
  }
  if (show || after || before) {
    return (
      <EmptyBox
        {...box}
        icon="bubble"
        title="This item is no longer listed"
        actions={
          <a className="btn" href={page}>
            Show the whole page
          </a>
        }
      >
        <p>It may have been deleted, or removed from the profile.</p>
      </EmptyBox>
    )
  }
  if (['top', 'controversial'].includes(sort) && t && t !== 'all') {
    return (
      <EmptyBox
        {...box}
        icon="bubble"
        title={`Nothing from the past ${t}`}
        actions={
          <a
            className="btn"
            href={`${window.location.pathname}?sort=${sort}&t=all`}
          >
            Show all time
          </a>
        }
      />
    )
  }
  if (EMPTY_TABS[kind]) {
    const { title, words } = EMPTY_TABS[kind]
    return (
      <EmptyBox
        {...box}
        icon="bubble"
        title={title}
        actions={
          <a className="btn" href={page}>
            Show comments and posts
          </a>
        }
      >
        <p>{words}</p>
      </EmptyBox>
    )
  }
  const karma = getKarma(user_about)
  // no answer about the account, so nothing to tell the two apart by
  if (!user_about.created_utc || karma === undefined) {
    return (
      <EmptyBox
        {...box}
        icon="bubble"
        title="Nothing to show"
        actions={<OpenOnReddit user={user} />}
      >
        <p>
          Reddit lists no posts or comments for this account. Either there are
          none, or they are hidden from its profile.
        </p>
      </EmptyBox>
    )
  }
  if (karma <= HAS_WRITTEN) {
    return (
      <EmptyBox
        {...box}
        icon="bubble"
        title="Nothing here yet"
        actions={<OpenOnReddit user={user} />}
      >
        <p>Reddit lists no posts or comments for this account.</p>
      </EmptyBox>
    )
  }
  return (
    <EmptyBox
      {...box}
      icon="hidden"
      title="This history is most likely hidden"
      actions={<OpenOnReddit user={user} />}
    >
      <p>
        Reddit lists no posts or comments for this account, though it has karma.
        Reddit lets people hide them from their profile, and doesn't say when
        someone has. They may also have deleted everything.
      </p>
      <p className="aside">
        Is it yours? Sign in to it on Reddit in this browser, then reload. Your
        own list shows here, hidden or not.
      </p>
    </EmptyBox>
  )
}

export default EmptyUser
