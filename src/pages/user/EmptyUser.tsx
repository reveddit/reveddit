import React from 'react'
import { PATH_STR_USER, getTimeSpan, now } from 'utils'
import { COMMENTS, GILDED, SUBMITTED } from 'api/reddit'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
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

const getKarma = ({ link_karma = 0, comment_karma = 0 }) =>
  link_karma + comment_karma

export const getAccountFacts = user_about => {
  const { created_utc, is_suspended } = user_about
  if (!created_utc || is_suspended) {
    return []
  }
  return [
    `${getTimeSpan(now - created_utc)} old`,
    `${getKarma(user_about).toLocaleString('en-US')} karma`,
  ]
}

const OpenOnReddit = ({ user }) => (
  <NewWindowLink reddit={`/user/${user}/`} className="btn">
    Open on Reddit
  </NewWindowLink>
)

export const EmptyUser = ({ user, kind, state }) => {
  const { user_about = {}, loadProblem, sort, t, after, before, show } = state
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
  if (reason === 'gone') {
    return (
      <EmptyBox
        {...box}
        icon="cross"
        title="This account is deleted or shadowbanned"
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
          Reddit gives the same answer for both. If it is yours and you can
          still sign in, it is shadowbanned: only you see what you write.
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
  if (getKarma(user_about) <= HAS_WRITTEN) {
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
