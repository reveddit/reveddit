import React from 'react'
import { useGlobalStore } from 'state'
import { getPrettyTimeLength, PATH_STR_USER } from 'utils'
import { useSettings } from 'hooks/useSettings'
import Flair from './Flair'

const DELETED = '[deleted]'

interface Role {
  // Filled: speaking as a moderator (green) or as Reddit staff (red).
  // Outlined: one of them, just commenting. Blue: wrote the post.
  look: string
  word: string
  title: string
}

const getRole = ({ isOP, isMod, isAdmin, distinguished }): Role | null => {
  const speaksAsMod = distinguished === 'moderator'
  const speaksAsAdmin = ['admin', 'special'].includes(distinguished)
  const kind =
    isAdmin || speaksAsAdmin ? 'admin' : isMod || speaksAsMod ? 'mod' : ''
  if (!kind) {
    return isOP
      ? { look: 'submitter', word: 'OP', title: 'Wrote the post' }
      : null
  }
  const speaks = speaksAsAdmin || speaksAsMod
  const who = kind === 'admin' ? 'Reddit staff' : 'A moderator'
  const how = !speaks
    ? 'just commenting'
    : kind === 'admin'
      ? 'speaking as staff'
      : 'speaking as one'
  return {
    look: speaks
      ? { admin: 'admin', mod: 'moderator' }[kind]
      : `${isOP ? 'submitter' : ''} ${{ admin: 'is_admin', mod: 'is_moderator' }[kind]}`,
    word: isOP ? `OP, ${kind}` : { admin: 'Admin', mod: 'Mod' }[kind],
    title: `${who}${isOP ? ' who wrote the post' : ''}, ${how}`,
  }
}

export const useRole = ({
  author,
  author_fullname = '',
  is_op = false,
  distinguished = '',
  subreddit = '',
}): Role | null => {
  const { moderators, moderated_subreddits, authors, author_fullnames } =
    useGlobalStore().state
  const inLowerCase = subreddit.toLowerCase()
  const account = authors[author] || author_fullnames[author_fullname]
  return getRole({
    isOP: is_op,
    isMod:
      Boolean(moderators[inLowerCase]?.[author]) ||
      Boolean(moderated_subreddits[inLowerCase]),
    isAdmin: Boolean(account?.is_admin),
    distinguished,
  })
}

// How old the account was at the time, and its karma now
const AccountFacts = ({ account, created_utc, isComment }) => {
  const karma = isComment ? account.comment_karma : account.link_karma
  const age = created_utc - account.created_utc
  if (!(age >= 0) || karma === undefined) {
    return null
  }
  return (
    <span
      className="account-facts"
      title={`The account's age when this was written, and its ${isComment ? 'comment' : 'post'} karma now`}
    >
      {getPrettyTimeLength(age)} old, {karma.toLocaleString('en-US')} karma
    </span>
  )
}

const Author = props => {
  const { author, author_fullname, name, created_utc } = props
  const { authors, author_fullnames } = useGlobalStore().state
  const { showAccountInfo } = useSettings()
  const role = useRole(props)
  if (props.deleted || author === DELETED) {
    return <span className="author">{DELETED}</span>
  }
  const account = authors[author] || author_fullnames[author_fullname]
  const showsFacts =
    account?.created_utc &&
    (showAccountInfo || Object.keys(author_fullnames).length > 0)
  return (
    <>
      <a
        href={`${PATH_STR_USER}/${author}/`}
        className={`author ${role ? 'boxed ' + role.look : ''}`}
        title={role?.title}
      >
        {author}
      </a>
      {role && (
        <span className={`role ${role.word.split(' ').at(-1).toLowerCase()}`}>
          {role.word}
        </span>
      )}
      {showsFacts && (
        <AccountFacts
          account={account}
          created_utc={created_utc}
          isComment={name.slice(0, 2) === 't1'}
        />
      )}
      <Flair {...props} field="author_flair_text" filter="user_flair" />
    </>
  )
}

export default Author
