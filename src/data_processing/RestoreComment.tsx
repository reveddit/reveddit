import React, { useEffect, useRef, useState } from 'react'
import {
  ifNumParseInt,
  isCommentID,
  now,
  normalizeTextForComparison,
  commentIsRemoved,
  commentRemovedByReddit,
} from 'utils'
import {
  useGlobalStore,
  urlParamKeys,
  create_qparams_and_adjust,
  updateURL,
} from 'state'
import { kindsReverse, queryUserPage, EmptyUserPageResult } from 'api/reddit'
import { getWaybackComments, WaybackStatus } from 'api/reveddit'
import { ItemLink } from 'components/common/ItemLinks'
import {
  copyFields,
  initializeComment,
  retrieveRedditComments_and_combineWithPushshiftComments,
} from 'data_processing/comments'
import { createCommentTree, getItemsInTree } from 'data_processing/thread'
import { usePageType } from 'contexts/page'
import { useTurnstile } from 'hooks/useTurnstile'

// What to search for to see only the comments whose words are here
export const ONLY_WITH_WORDS = '-"^\\[(removed|deleted)\\]$"'

const ONE_MONTH_IN_SECONDS = 30 * 60 * 60 * 24
const ONE_YEAR_IN_SECONDS = 365 * 60 * 60 * 24
const MAX_TIME_FOR_NEW_SORT = 5 * ONE_MONTH_IN_SECONDS
const MAX_SCORE_FOR_NEW_SORT = 5

export const get_userPageSortAndTime = ({
  created_utc,
  score,
  controversiality,
}) => {
  let userPageSort = 'new',
    userPageTime = ''
  const created_seconds_ago = now - created_utc
  if (created_seconds_ago > MAX_TIME_FOR_NEW_SORT) {
    if (score < 2 || controversiality > 0) {
      userPageSort = 'controversial'
    } else if (score >= MAX_SCORE_FOR_NEW_SORT) {
      userPageSort = 'top'
    }
    if (userPageSort !== 'new' && created_seconds_ago < ONE_YEAR_IN_SECONDS) {
      userPageTime = 'year'
    }
  }
  return { userPageSort, userPageTime }
}

// ---- looking for a copy ----

export const LOOK_FOR_COPY = 'Look for a copy'

export const LookForCopyHelp = () => (
  <>
    Asks the Internet Archive, archive.org, whether it saved a copy of the
    thread that still has the words of this comment. The line above says what
    came of it.
  </>
)

const STATUS: Record<WaybackStatus | 'searching', string> = {
  searching: 'Looking in the Internet Archive',
  found: '',
  not_found: 'The Internet Archive has no copy of it',
  timed_out: 'The Internet Archive took too long. You can try again.',
  failed: "Asking the Internet Archive didn't work. You can try again.",
}

// What a removed comment says in place of its words, and the link that looks
// for them
export interface CopySearch {
  status: string
  isSearching: boolean
  // the thread still loads, and the site's own archive may have them
  mayStillCome: boolean
  // to look for them
  links: ItemLink[]
  // about the ones that have none
  otherLinks: ItemLink[]
}

const NOTHING_TO_LOOK_FOR: CopySearch = {
  status: '',
  isSearching: false,
  mayStillCome: false,
  links: [],
  otherLinks: [],
}

const STATUS_IS_FINAL = new Set<string>(['found', 'not_found'])

// Before that, the archive is not asked
const MIN_AGE_IN_SECONDS = 161243 // ~ 44 hours

const hasLostWords = comment =>
  Boolean(
    comment.removed &&
    !comment.deleted &&
    (commentIsRemoved(comment) || commentRemovedByReddit(comment))
  )

export const useCopySearch = (comment): CopySearch => {
  const global = useGlobalStore()
  const page_type = usePageType()
  const { getToken } = useTurnstile()
  const [status, setStatus] = useState<WaybackStatus | 'searching'>()
  const hasSearchedOnLoad = useRef(false)
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  const isNeeded = hasLostWords(comment)
  const { id, created_utc, link_id } = comment
  const { threadPost, loading, initialFocusCommentID } = global.state
  const isSearching = status === 'searching'
  // Not finding it is the end. The other two are worth another try.
  const canSearch =
    now - created_utc > MIN_AGE_IN_SECONDS && !STATUS_IS_FINAL.has(status)

  const search = async () => {
    // A search that ran out of time or failed may have left a cached answer, so a retry skips the cache
    const retry = status === 'timed_out' || status === 'failed'
    setStatus('searching')
    const known_removed_ids = (
      Object.values(global.getState().itemsLookup) as any[]
    )
      .filter(c => c.score !== 1 && commentIsRemoved(c) && c.id !== id)
      .map(c => c.id)
    // Without a token the server refuses the search, which shows as failed
    const turnstile_token = await getToken().catch(() => undefined)
    if (!isMounted.current) {
      return
    }
    // The server finds the thread's archived pages from this path
    const path =
      comment.permalink ||
      (threadPost?.subreddit &&
        `/r/${threadPost.subreddit}/comments/${link_id.slice(3)}/_/${id}/`)
    const { comments, status: outcome } = await getWaybackComments({
      link_id: link_id.slice(3),
      ids: [id],
      known_removed_ids,
      path,
      created_utc,
      turnstile_token,
      retry,
    })
    if (!isMounted.current) {
      return
    }
    // More of the thread may have come in by now
    const { itemsLookup, add_user_on_page_load } = global.getState()
    // The answer may have only others of this thread
    setStatus(outcome === 'found' && !comments[id] ? 'not_found' : outcome)
    const found = Object.entries(comments).filter(([id]) => itemsLookup[id])
    for (const [id, copy] of found) {
      Object.assign(itemsLookup[id], copy)
      itemsLookup[id].archive_processed = true
      delete itemsLookup[id].archive_body_removed
    }
    if (found.length) {
      await global.setSuccess({
        itemsLookup,
        add_user_on_page_load: add_user_on_page_load + 1, // triggers re-render
      })
    }
  }

  // The page was loaded from this comment's link, so its words are what
  // someone came for
  useEffect(() => {
    if (
      isNeeded &&
      canSearch &&
      !loading &&
      !hasSearchedOnLoad.current &&
      id === initialFocusCommentID
    ) {
      hasSearchedOnLoad.current = true
      search()
    }
  }, [loading])

  if (!isNeeded) {
    return NOTHING_TO_LOOK_FOR
  }
  return {
    status: status ? STATUS[status] : '',
    isSearching,
    mayStillCome: loading,
    links: canSearch
      ? [
          {
            text: LOOK_FOR_COPY,
            onClick: search,
            disabled: loading || isSearching,
          },
        ]
      : [],
    otherLinks: [
      {
        text: 'Hide the ones without a copy',
        onClick: () =>
          global.selection_update('keywords', ONLY_WITH_WORDS, page_type),
      },
    ],
  }
}

// ---- looking on an author's page ----

//AddUserItem represents properties used on thread pages to load data from a user page
const ADDUSERITEM_SEPARATOR = '.'
const ADDUSER_PROPS = [
  'author',
  'limit',
  'kind',
  'sort',
  'time',
  'before',
  'after',
  // An 8th field once named a quarantined subreddit for a proxy that is gone.
  // Older links may still carry it: setPropsFromString ignores it.
]
export class AddUserItem {
  [key: string]: any
  constructor({ string = '', ...props }: Record<string, any> = {}) {
    if (string) {
      this.setPropsFromString(string)
    } else {
      Object.assign(this, props)
      this.kind = kindsReverse[this.kind]
    }
  }
  getOrderedProps() {
    return ADDUSER_PROPS.map(p => this[p])
  }
  setPropsFromString(string) {
    const parts = string.split(ADDUSERITEM_SEPARATOR)
    for (let i = 0; i < Math.min(parts.length, ADDUSER_PROPS.length); i++) {
      this[ADDUSER_PROPS[i]] = ifNumParseInt(parts[i])
    }
  }
  query() {
    return queryUserPage({
      user: this.author,
      kind: this.kind || '',
      sort: this.sort,
      before: this.before,
      after: this.after,
      t: this.time,
      limit: this.limit || 100,
      // the thread doesn't show it
      saysIfGone: false,
    }).catch(_e => {
      console.error('USER PAGE LOOKUP FAILED:', this.author || '[]')
      return { ...EmptyUserPageResult, isFailure: true }
    })
  }
  toString() {
    return this.getOrderedProps().join(ADDUSERITEM_SEPARATOR)
  }
}

const ADDUSERPARAM_SEPARATOR = ','
export class AddUserParam {
  items: AddUserItem[]
  constructor({
    string = undefined,
    items = undefined,
  }: { string?: string; items?: AddUserItem[] } = {}) {
    if (string) {
      this.items = string
        .split(ADDUSERPARAM_SEPARATOR)
        .map(i => new AddUserItem({ string: i }))
    } else if (items) {
      this.items = items
    } else {
      this.items = []
    }
  }
  addItems(...items) {
    for (const item of items) {
      this.addItem(item)
    }
  }
  addItem(item) {
    if (item instanceof AddUserItem) {
      this.items.push(item)
    } else {
      this.items.push(new AddUserItem(item))
    }
  }
  getItems() {
    return this.items
  }
  getAuthors() {
    return this.items.map(i => i.author.toString())
  }
  toString() {
    if (this.items) {
      const itemKeys = this.items.map(i => i.toString())
      const uniqueItemKeys = [...new Set(itemKeys)]
      return (
        urlParamKeys.add_user +
        '=' +
        uniqueItemKeys.join(ADDUSERPARAM_SEPARATOR)
      )
    }
    return ''
  }
}

const addUserFields = [
  'body',
  'edited',
  'author',
  'author_fullname',
  'author_flair_text',
  'is_op',
]
export const addUserComments = (user_comments, commentsLookup) => {
  const changed = [],
    changedAuthors = {}
  for (const user_comment of user_comments) {
    const comment = commentsLookup[user_comment.id]
    user_comment.from_add_user = true
    if (comment) {
      if (!user_comment.removal_reason) {
        comment.also_in_add_user = true
        if (
          normalizeTextForComparison(comment.body) !==
          normalizeTextForComparison(user_comment.body)
        ) {
          comment.from_add_user = true
          changed.push(user_comment)
          changedAuthors[user_comment.author] = user_comment
        }
        // the ones the list gives: a web page has fewer than Reddit's data
        const given = addUserFields.filter(field => field in user_comment)
        copyFields(given, user_comment, comment)
      }
    } else {
      user_comment.is_unconfirmed = true
      commentsLookup[user_comment.id] = user_comment
      changed.push(user_comment)
      changedAuthors[user_comment.author] = user_comment
    }
  }
  return { changed, changedAuthors }
}

const updateUrlFromChangedAuthors = (
  changedAuthors,
  add_user,
  userPageSort,
  userPageTime
) => {
  if (Object.keys(changedAuthors).length) {
    const aup = new AddUserParam({ string: add_user })
    for (const [author, comment] of Object.entries(changedAuthors) as [
      string,
      any,
    ][]) {
      const item = new AddUserItem({
        author,
        kind: 'c',
        sort: userPageSort,
        time: userPageTime,
        ...(userPageSort === 'new' ? comment.before_after : {}),
      })
      const item_str = item.toString()
      //      if (! add_user.match(new RegExp('(^|,)'+author+'\\b'))) {

      if (!add_user.includes(item_str)) {
        aup.addItem(item)
      }
    }
    const [paramName, value] = aup.toString().split('=')
    updateURL(create_qparams_and_adjust('', paramName, value))
    return value
  }
  return undefined
}

export const addUserComments_and_updateURL = (
  user_comments,
  itemsLookup,
  add_user,
  userPageSort = 'new',
  userPageTime = 'all'
) => {
  const { changed, changedAuthors } = addUserComments(
    user_comments,
    itemsLookup
  )
  const new_add_user = updateUrlFromChangedAuthors(
    changedAuthors,
    add_user,
    userPageSort,
    userPageTime
  )
  return { new_add_user, changed }
}

//existingIDs: IDs already looked up via api/info
//newComments: Comments found via user page that do not appear in existingIDs
export const getUserCommentsForPost = (post, existingIDs, userPages) => {
  const user_comments = []
  const newComments = {}
  for (const userPage of userPages) {
    const comments = userPage.items || []
    let last_comment, first_comment
    const this_user_this_link_comments = []
    for (const [i, c] of comments.entries()) {
      if (i > 0) {
        c.prev = comments[i - 1].name
      }
      if (i + 1 < comments.length) {
        c.next = comments[i + 1].name
      }
      // Reddit's web pages, which the extension reads once Reddit refuses its
      // data, don't say what a listed comment replies to. The thread does, for
      // those it has. The others have no place in it.
      c.parent_id ||= existingIDs[c.id]?.parent_id
      if (post.name === c.link_id && c.parent_id) {
        initializeComment(c, post)
        user_comments.push(c)
        this_user_this_link_comments.push(c)
        if (!(c.id in existingIDs)) {
          newComments[c.id] = c
        }
        if (isCommentID(c.parent_id)) {
          const parent_id = c.parent_id.substring(3)
          if (!(parent_id in existingIDs)) {
            newComments[parent_id] = { id: parent_id }
          }
        }
        if (!first_comment) {
          first_comment = c
        }
        last_comment = c
      }
    }
    if (last_comment) {
      const before = last_comment.next || ''
      const after = first_comment.prev || ''
      const before_after = before ? { before } : { after }
      for (const c of this_user_this_link_comments) {
        c.before_after = before_after
      }
    }
  }
  return { user_comments, newComments }
}

const updateArchiveComments = async ({
  archiveComments,
  itemsLookup,
  items,
  threadPost,
  commentTree,
  authors = {},
  isPartOfThread,
}) => {
  if (!Object.keys(archiveComments).length) {
    return undefined
  }
  const combinedComments =
    await retrieveRedditComments_and_combineWithPushshiftComments(
      archiveComments
    ).catch(error => {
      // Those from their authors' pages are in itemsLookup already. Whether
      // they were removed stays unknown.
      console.warn('Reddit did not look up comments by ID', error)
      return {}
    })
  for (const comment of Object.values(combinedComments)) {
    delete comment.is_unconfirmed
    itemsLookup[comment.id] = comment
    authors[comment.author] = comment.author_fullname
  }
  const new_commentTree = createCommentTree(
    threadPost.id,
    isPartOfThread ? commentTree[0]?.id : undefined,
    itemsLookup
  )
  const listed = new Set(items.map(({ id }) => id))
  items.push(
    ...getItemsInTree(new_commentTree).filter(({ id }) => !listed.has(id))
  )
  return new_commentTree
}

export const addUserComments_updateURL_createTreeIfNeeded = async ({
  user_comments,
  itemsLookup,
  add_user,
  threadPost,
  newComments,
  items,
  commentTree,
  userPageSort,
  userPageTime,
  isPartOfThread,
}) => {
  const { new_add_user } = addUserComments_and_updateURL(
    user_comments,
    itemsLookup,
    add_user,
    userPageSort,
    userPageTime
  )
  const new_commentTree = await updateArchiveComments({
    archiveComments: newComments,
    itemsLookup,
    items,
    threadPost,
    commentTree,
    isPartOfThread,
  })
  return { new_add_user, new_commentTree }
}
