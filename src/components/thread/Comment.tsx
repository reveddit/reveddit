import React, { useState } from 'react'
import { getRemovedWithinText, markdownToHTML, validAuthor } from 'utils'
import { useGlobalStore } from 'state'
import { useThreadView } from 'contexts/thread'
import { getName, getSorter } from 'data_processing/threadView'
import { useCopySearch } from 'data_processing/RestoreComment'
import CommentBody, { hasWords } from 'components/comment/CommentBody'
import Author from 'components/common/Author'
import { Points } from 'components/common/CardHead'
import { ItemLink, ItemLinks } from 'components/common/ItemLinks'
import RemovedBy, { ActionLabel, RESTORED } from 'components/common/RemovedBy'
import Time from 'components/common/Time'
import { Icon } from 'components/ui/Icon'
import { NewWindowLink } from 'components/ui/Links'
import {
  getPermalink,
  inPage,
  useCommentLinks,
  useThreadNavigation,
} from './commentLinks'

const MIN_DEPTH = 4
const MAX_DEPTH = 15

// How many comments fit inside one another
const getMaxDepth = () =>
  Math.min(
    MAX_DEPTH,
    Math.max(MIN_DEPTH, Math.round(window.screen.availWidth / 100))
  )

const isLink = (link): link is ItemLink => Boolean(link)

// ---- parts ----

// Found on its author's page, or that is the only place it is known from
const isCopy = comment =>
  !comment.deleted &&
  !comment.removal_reason &&
  hasWords(comment) &&
  (comment.is_unconfirmed || (comment.removed && comment.from_add_user))

const CopyLabel = comment => (
  <ActionLabel
    action={RESTORED}
    details={
      comment.archive_body_removed && comment.retrieved_on
        ? [<p>It was removed{getRemovedWithinText(comment)}.</p>]
        : []
    }
  />
)

const getPlainWords = body =>
  new DOMParser().parseFromString(markdownToHTML(body), 'text/html').body
    .textContent

// /web/20260614101500/https://… holds the time it was saved
const getSavedOn = (path: string) => {
  const [, year, month, day] = path.match(/\/(\d{4})(\d\d)(\d\d)\d*/) || []
  return (
    year &&
    new Date(+year, +month - 1, +day).toLocaleDateString('en-US', {
      dateStyle: 'long',
    })
  )
}

const Source = ({ path }: { path: string }) => {
  const savedOn = getSavedOn(path)
  return (
    <p className="source">
      From a copy at archive.org{savedOn && `, saved on ${savedOn}`}.{' '}
      <NewWindowLink href={'https://web.archive.org' + path}>
        Open the copy
      </NewWindowLink>
    </p>
  )
}

// What stands where the words were, and how the search for them goes
const NoWords = ({ author, status, isSearching }) => (
  <span className="no-words" role="status">
    {isSearching && <span className="spinner small" />}
    {status ||
      (validAuthor(author)
        ? 'Its words are not public'
        : 'Its words and author are not public')}
  </span>
)

// ---- a comment, with the replies to it ----

interface CommentProps {
  comment: any
  depth?: number
  isRoot?: boolean
  // the filters leave it out, and someone clicked to see it
  isAskedFor?: boolean
}

const Replies = ({ comment, depth, shown, isBelowBrief }) => {
  const { state } = useGlobalStore()
  const { filterKey, getLatest } = useThreadView()
  const { goTo } = useThreadNavigation()
  // for the filters of that time
  const [askedForAll, setAskedForAll] = useState('')
  const all = comment.replies
  const showsAll = askedForAll === filterKey
  const replies = showsAll ? getSorter(state)(all.map(getLatest)) : shown
  const numHidden = all.length - replies.length
  if (!all.length) {
    return null
  }
  // What the filters let in shows however deep it is. From here on, the lines
  // above it no longer move in.
  const isDeep = state.limitCommentDepth && depth >= getMaxDepth()
  if (isDeep && !isBelowBrief) {
    const href = getPermalink(comment)
    return (
      <div className="replies">
        <a
          className="link-button more-replies"
          href={href}
          onClick={inPage(() => goTo(href))}
        >
          Continue this thread
          <Icon name="right" small />
        </a>
      </div>
    )
  }
  return (
    <div className={isDeep ? 'replies level' : 'replies'}>
      {replies.map(reply => (
        <Comment
          key={reply.id}
          comment={reply}
          depth={depth + 1}
          isAskedFor={showsAll}
        />
      ))}
      {numHidden > 0 && (
        <button
          type="button"
          className="link-button more-replies"
          onClick={() => setAskedForAll(filterKey)}
        >
          <Icon name="down" small />
          Show hidden replies ({numHidden.toLocaleString('en-US')})
        </button>
      )}
    </div>
  )
}

const Comment = ({
  comment,
  depth = 0,
  isRoot = false,
  isAskedFor = false,
}: CommentProps) => {
  const { limitCommentDepth, showContext } = useGlobalStore().state
  const view = useThreadView()
  const [hidesReplies, setHidesReplies] = useState(false)
  // what someone chose, until the filters change
  const [chosen, setChosen] = useState({ look: '', filterKey: '' })
  const copySearch = useCopySearch(comment)
  const { links, isLooking } = useCommentLinks(comment, { isRoot })

  const { id, author, score, stickied, deleted, wayback_path } = comment
  const name = getName(comment)
  const isLinked = id === view.linkedID
  const leadsToLinked = isLinked || view.aboveLinked.has(id)
  const isLeftOut =
    !isAskedFor && !leadsToLinked && !isRoot && !view.matches.has(id)
  const words = hasWords(comment)

  // folded: one line, without its replies
  // brief: one line above its replies, for a comment the filters leave out
  const lookAtFirst = isLeftOut
    ? 'brief'
    : stickied && limitCommentDepth && !leadsToLinked
      ? 'folded'
      : 'open'
  const look = chosen.filterKey === view.filterKey ? chosen.look : lookAtFirst
  const isOpen = look === 'open'
  const toggle = () =>
    setChosen({
      look: isOpen ? (isLeftOut ? 'brief' : 'folded') : 'open',
      filterKey: view.filterKey,
    })

  const shownReplies = view.repliesTo[id] || []
  const numBelow = view.numBelow[id] || 0
  const repliesLink = showContext &&
    numBelow > 0 && {
      text: `${hidesReplies ? 'Show' : 'Hide'} replies (${numBelow.toLocaleString('en-US')})`,
      onClick: () => setHidesReplies(!hidesReplies),
    }
  const row = [
    ...(words ? [] : copySearch.links),
    links.context,
    repliesLink,
    links.author,
    links.asOf,
    links.reddit,
    links.mods,
    links.parent,
    links.permalink,
    ...(words ? copySearch.links : []),
    ...copySearch.otherLinks,
    links.help,
  ].filter(isLink)

  const classes = ['comment', 'reply']
  for (const word of ['removed', 'deleted', 'locked']) {
    if (comment[word]) {
      classes.push(word)
    }
  }
  if (isLinked) {
    classes.push('focus')
  }
  if (!isOpen) {
    classes.push('folded')
  } else if (!words) {
    classes.push('wordless')
  }
  const isFoldable = words || !isOpen || lookAtFirst !== 'open'

  return (
    <div
      id={name}
      className={classes.join(' ')}
      data-created_utc={comment.created_utc}
    >
      <div className="meta">
        <Author {...comment} name={name} />
        {stickied && (
          <span className="pinned-line inline">
            <Icon name="pin" small />
            Pinned
          </span>
        )}
        <span className="numbers">
          {Number.isFinite(score) && (
            <span>
              <Points score={score} />
            </span>
          )}
          <Time {...comment} />
          {look === 'folded' && numBelow > 0 && (
            <span>
              {numBelow.toLocaleString('en-US')} repl
              {numBelow === 1 ? 'y' : 'ies'}
            </span>
          )}
        </span>
        <RemovedBy {...comment} name={name} />
        {isCopy(comment) && <CopyLabel {...comment} />}
        {isOpen && !words && !deleted && (
          <NoWords author={author} {...copySearch} />
        )}
        {!isOpen && words && (
          <span className="start-of-words" dir="auto">
            {getPlainWords(comment.body)}
          </span>
        )}
        {isLooking && (
          <span className="no-words" role="status">
            <span className="spinner small" />
            Looking on the author's page
          </span>
        )}
        {isFoldable && (
          <button
            type="button"
            className="icon-button fold-button"
            aria-label={`Comment by ${deleted ? '[deleted]' : author}`}
            aria-expanded={isOpen}
            onClick={toggle}
          >
            <Icon name={isOpen ? 'up' : 'down'} />
          </button>
        )}
      </div>
      {/* The extension looks for these class names (its content-revddit.ts).
          What is folded stays in the page for it. It reads the words when this
          is new, so once they come in, it is. */}
      <div
        key={words ? 'words' : 'no words'}
        className="comment-body-and-links"
        hidden={!isOpen}
      >
        <CommentBody {...comment} />
        {words && wayback_path && <Source path={wayback_path} />}
        {words && copySearch.status && (
          <NoWords author={author} {...copySearch} />
        )}
        <ItemLinks
          className="comment-links"
          links={row}
          // nothing to read, so the links are what the line is for. What its
          // author deleted has none worth a place in it.
          max={deleted ? 0 : words ? Infinity : 1}
        />
      </div>
      {look !== 'folded' && showContext && !hidesReplies && (
        <Replies
          comment={comment}
          depth={depth}
          shown={shownReplies}
          isBelowBrief={look === 'brief'}
        />
      )}
    </div>
  )
}

export default Comment
