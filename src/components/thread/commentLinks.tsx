import React, { useContext, useEffect, useRef, useState } from 'react'
import {
  NavigationType,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom'
import {
  PATH_STR_SUB,
  SimpleURLSearchParams,
  convertPathSub,
  copyToClipboard,
  isCommentID,
  jumpToHash,
  validAuthor,
} from 'utils'
import { useGlobalStore } from 'state'
import { old_reddit, www_reddit } from 'api/reddit'
import ModalContext from 'contexts/modal'
import {
  AddUserItem,
  addUserComments_and_updateURL,
  addUserComments_updateURL_createTreeIfNeeded,
  getUserCommentsForPost,
  get_userPageSortAndTime,
} from 'data_processing/RestoreComment'
import { insertParent } from 'data_processing/thread'
import { getCommentsAbove, getName } from 'data_processing/threadView'
import { getMessageModsPath } from 'components/Misc'
import { ItemLink } from 'components/common/ItemLinks'
import { preserve_desc } from 'components/common/RemovedBy'
import { ExtensionLink } from 'components/ui/Extensions'
import { showToast } from 'components/ui/Toast'

// How many of the comments above one its context shows
const CONTEXT = 3

const HELP = 'What do these do?'

const HIDES_OTHERS = ' and hides all other comments.'

const LinksHelp = () => (
  <>
    <p>
      <b>Only this author:</b> Shows only comments by this comment's author
      {HIDES_OTHERS} This may also insert unarchived comments as described in{' '}
      <b>Save this link</b>.
    </p>
    <p>
      <b>As it was then:</b> Shows only comments created before this comment
      {HIDES_OTHERS} Scores are current and do not reflect values from the time
      this comment was created.
    </p>
    <p>{preserve_desc} It may also,</p>
    <ul>
      <li>
        update the body of removed comments with any edits made after archival,
        and
      </li>
      <li>insert unarchived comments found via the author's user page.</li>
    </ul>
    <p>
      <b>Message the mods:</b> Prepares a message with a link to the comment
      addressed to the subreddit's moderators.
    </p>
    <p>
      <b>follow:</b> When <ExtensionLink /> is installed, sends a notification
      when this comment is removed, approved, locked or unlocked.
    </p>
  </>
)

// ---- looking on an author's page ----

const alreadyLookedUp = {}

// What came of looking for a comment to put into the address
const SAVED = {
  found: 'Link copied',
  missing:
    "Link copied, but it can't keep this comment, which isn't on its author's page",
  failed:
    "Link copied, but it can't keep this comment, because its author's page didn't load",
}

// Looks through an author's page for what they wrote in this thread. That adds
// what is missing here, and the address then says where it was found.
export const useAuthorPage = item => {
  const global = useGlobalStore()
  const [isLooking, setIsLooking] = useState(false)
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])
  const { author } = item

  const look = async (isForAddress = false) => {
    const {
      add_user,
      itemsLookup,
      threadPost,
      items,
      commentTree,
      initialFocusCommentID,
    } = global.getState()
    // if the thread is old and the comment's score is high or low, then maybe
    // so is the score of a removed comment from the same author
    const { userPageSort, userPageTime } = get_userPageSortAndTime(item)
    alreadyLookedUp[author] = true
    setIsLooking(true)
    let result: keyof typeof SAVED = 'failed'
    try {
      const userPage: any = await new AddUserItem({
        author,
        sort: userPageSort,
        time: userPageTime,
        kind: 'c',
      }).query()
      const { user_comments, newComments } = getUserCommentsForPost(
        threadPost,
        itemsLookup,
        [userPage]
      )
      if (user_comments.some(({ id }) => id === item.id)) {
        result = 'found'
      } else if (userPage.items && !userPage.isFailure) {
        result = 'missing'
      }
      const found = await addUserComments_updateURL_createTreeIfNeeded({
        user_comments,
        itemsLookup,
        add_user,
        threadPost,
        newComments,
        items,
        commentTree,
        userPageSort,
        userPageTime,
        isPartOfThread: Boolean(initialFocusCommentID),
      })
      let new_add_user = found.new_add_user || add_user
      if (isForAddress) {
        // An empty list of known comments puts the page in the address even if
        // it had nothing new
        const saved = addUserComments_and_updateURL(
          user_comments.map(comment => ({ ...comment })),
          {},
          new_add_user,
          userPageSort,
          userPageTime
        )
        new_add_user = saved.new_add_user || new_add_user
      }
      if (new_add_user !== add_user || found.new_commentTree) {
        await global.setSuccess({
          add_user: new_add_user,
          ...(found.new_commentTree && { commentTree: found.new_commentTree }),
        })
      }
    } catch (error) {
      console.error(error)
    }
    if (isMounted.current) {
      setIsLooking(false)
    }
    return result
  }

  const showOnlyAuthor = async (hash = '') => {
    await global.resetFilters('thread', { categoryFilter_author: author })
    jumpToHash(hash)
    const { alreadySearchedAuthors } = global.getState()
    if (!alreadySearchedAuthors[author] && !alreadyLookedUp[author]) {
      await look()
    }
  }

  const saveLink = async () => {
    const result = await look(true)
    showToast(
      copyToClipboard(window.location.href)
        ? SAVED[result]
        : "Your browser didn't allow the copy. The link is this page's address."
    )
  }

  return {
    isLooking,
    canLook: !item.deleted && validAuthor(author),
    showOnlyAuthor,
    saveLink,
  }
}

// ---- the links ----

const getPath = ({ permalink, subreddit, link_id, id }) =>
  permalink
    ? convertPathSub(permalink)
    : `${PATH_STR_SUB}/${subreddit}/comments/${link_id.slice(3)}/_/${id}/`

// The filters stay on from one part of the thread to another
const getParams = () =>
  new SimpleURLSearchParams(window.location.search)
    .delete('context')
    .delete('showContext')
    .delete('showFilters')

const opensElsewhere = event =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

// To the comment that a link on this page leads to, once it's at its new place.
// After back and forward, the browser returns to where one was.
export const useJumpToLinked = () => {
  const { hash, key } = useLocation()
  const navigationType = useNavigationType()
  useEffect(() => {
    if (navigationType !== NavigationType.Pop) {
      jumpToHash(hash)
    }
  }, [hash, key, navigationType])
}

// To a part of the thread, without loading the page again if it is all here
export const useThreadNavigation = () => {
  const { context_update } = useGlobalStore()
  const navigate = useNavigate()
  const history = {
    push: (to: string) => navigate(to),
    replace: (to: string) => navigate(to, { replace: true }),
  }
  return {
    history,
    goTo: (path: string, context = 0) =>
      context_update(context, 'thread', history, path),
  }
}

export const inPage = (go: () => void) => event => {
  if (!opensElsewhere(event)) {
    event.preventDefault()
    go()
  }
}

export const getPermalink = comment =>
  getPath(comment) + getParams().toString() + '#' + getName(comment)

export const useCommentLinks = (comment, { isRoot }: { isRoot: boolean }) => {
  const global = useGlobalStore()
  const { openModal } = useContext(ModalContext)
  const { goTo, history } = useThreadNavigation()
  const { isLooking, canLook, showOnlyAuthor, saveLink } =
    useAuthorPage(comment)
  const { itemsLookup, loading } = global.state
  const { id, parent_id, permalink, deleted, removed, created_utc } = comment
  const hash = '#' + getName(comment)
  const isWaiting = loading || isLooking

  const above = getCommentsAbove(comment, itemsLookup, CONTEXT)
  const top = above.at(-1) || comment
  // or else the link loads the page with them
  const hasContext = above.length === CONTEXT || !isCommentID(top.parent_id)

  const contextLink =
    getPath(comment) +
    getParams().set('context', String(CONTEXT)).toString() +
    hash
  const showContext = async () => {
    for (const { id } of [comment, ...above.slice(0, -1)]) {
      await insertParent(id, global)
    }
    await goTo(contextLink, CONTEXT)
  }

  const parentLink =
    isCommentID(parent_id) &&
    getPath(comment).split('/').slice(0, 6).join('/') +
      `/${parent_id.slice(3)}/${getParams().toString()}#${parent_id}`
  const showParent = async () => {
    await insertParent(id, global)
    if (!isRoot && document.getElementById(parent_id)) {
      const { pathname, search } = window.location
      history.replace(pathname + search + '#' + parent_id)
    } else {
      await goTo(parentLink)
    }
  }

  const links = {
    context: !deleted && {
      text: 'Context',
      href: contextLink,
      onClick: hasContext ? inPage(showContext) : undefined,
    },
    author: canLook && {
      text: 'Only this author',
      onClick: () => showOnlyAuthor(hash),
      disabled: isWaiting,
    },
    asOf: {
      text: 'As it was then',
      onClick: () =>
        global
          .resetFilters('thread', { thread_before: created_utc })
          .then(() => jumpToHash(hash)),
    },
    save: canLook && {
      text: 'Save this link',
      onClick: saveLink,
      disabled: isWaiting,
    },
    reddit: !deleted &&
      permalink && {
        text: 'Open on Reddit',
        href: `${old_reddit}${permalink}?context=${CONTEXT}`,
        isElsewhere: true,
      },
    mods: removed &&
      !deleted && {
        text: 'Message the mods',
        href: www_reddit + getMessageModsPath(comment),
        isElsewhere: true,
      },
    parent: parentLink && {
      text: 'Parent',
      href: parentLink,
      onClick: above.length ? inPage(showParent) : undefined,
    },
    permalink: !deleted && {
      text: 'Permalink',
      href: getPermalink(comment),
      onClick: inPage(() => goTo(getPermalink(comment))),
    },
    help: {
      text: (
        <>
          <span className="help" role="img" aria-label={HELP} title={HELP}>
            ?
          </span>
          <span className="words">{HELP}</span>
        </>
      ),
      onClick: () =>
        openModal({ title: 'Comment links', content: <LinksHelp /> }),
    },
  }
  return { links: links as Record<string, ItemLink | false>, isLooking }
}
