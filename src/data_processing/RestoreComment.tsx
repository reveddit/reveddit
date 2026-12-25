import React, { useContext, useState, useEffect, useRef } from 'react'
import {
  ifNumParseInt,
  isCommentID,
  validAuthor,
  now,
  formatBytes,
  getPrettyTimeLength,
  normalizeTextForComparison,
  time_is_in_archive_storage_window,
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
import ModalContext from 'contexts/modal'
import { ItemLink } from 'components/common/ItemLinks'
import { RESTORED_META } from 'components/common/RemovedBy'
import { NewWindowLink } from 'components/ui/Links'
import {
  copyFields,
  initializeComment,
  retrieveRedditComments_and_combineWithPushshiftComments,
} from 'data_processing/comments'
import {
  createCommentTree,
  getItemsInTree,
  ignoreArchiveErrors_comments,
} from 'data_processing/thread'
import { getAuth } from 'api/reddit/auth'
import { redditLimiter } from 'api/common'
import { getCommentsByThread as getPushshiftCommentsByThread } from 'api/pushshift'
import { usePageType } from 'contexts/page'
import { useTurnstile } from 'hooks/useTurnstile'

// What to search for to see only the comments whose words are here
export const ONLY_WITH_WORDS = '-"^\\[(removed|deleted)\\]$"'

const MAX_AUTHORS_NEARBY_BY_DATE = 25
const MAX_AUTHORS_TO_SEARCH = 100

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

const addAuthorIfExists = (comment, set, alreadySearchedAuthors) => {
  if (
    comment &&
    validAuthor(comment.author) &&
    !alreadySearchedAuthors[comment.author]
  ) {
    set.add(comment.author)
  }
}

export const unarchived_search_button_word = 'Restore'
const unarchived_search_button_word_plus_all =
  unarchived_search_button_word + ' All'
const unarchived_label_text = RESTORED_META.label
const code_button = <code>{unarchived_search_button_word_plus_all}</code>
export const unarchived_search_button_word_code = (
  <code>{unarchived_search_button_word}</code>
)

export const unarchived_search_see_more = (
  <>
    See{' '}
    <NewWindowLink reddit={'/r/removeddit/comments/hy5z7g/_/g4xlrne/'}>
      search for unarchived comments
    </NewWindowLink>{' '}
    and{' '}
    <NewWindowLink reddit="/ih86wk" short>
      {unarchived_label_text}
    </NewWindowLink>{' '}
    for more information.
  </>
)

export const unarchived_search_help_content = (
  <>
    <p>
      Clicking {unarchived_search_button_word_code} searches for unarchived
      comments, adds them if they are found, and updates the URL to save their
      location so the results can be shared. Comments restored in this manner
      come from /user pages and are labeled <code>{unarchived_label_text}</code>
      .
    </p>
    <p>
      Note, this works best when the page loads from a link to all comments
      rather than a specific comment. If a page loads from a direct link to a
      comment, then some authors may not be visible to the search process.
    </p>
    <p>
      Restoring comments is useful because sometimes the archive service, called
      "Pushshift", does not archive data in time. If something is removed before
      it can be archived then it can only be found on the author's /user page.
      To find it you need to know the author first. Reveddit can search /user
      pages of nearby authors, such as the grandparent comment's author, to fill
      in some of these comments.
    </p>
    <p>
      Clicking {unarchived_search_button_word_code} performs this search once
      for a group of users who have successfully commented in the thread. If
      there is no result after the first click, clicking more times may yield a
      result. Clicking <code>Only this author</code>,{' '}
      <code>Only the author's comments</code>, or <code>Save this link</code>{' '}
      automatically searches for missing comments from the given author.
    </p>
    <p>
      Some new comments that can only be found on user pages may appear. This
      happens when a comment has not yet been archived and it has no replies,
      since removed comments that have no replies do not appear in Reddit's
      comment tree API.
    </p>
    <p>{unarchived_search_see_more}</p>
  </>
)

// These two are worth another try. Not finding it there is not the end yet.
const waybackMessages: Partial<Record<WaybackStatus | 'searching', string>> = {
  timed_out:
    'Searching archive.org ran out of time. Click Restore to try again.',
  failed: "Searching archive.org didn't work. Click Restore to try again.",
}

export const getAddUserMeta = (
  props,
  distance_input,
  userPageSort,
  userPageTime,
  state: {
    itemsLookup?: any
    alreadySearchedAuthors?: any
    threadPost?: any
    itemsSortedByDate?: any
  } = {}
) => {
  const { itemsLookup, alreadySearchedAuthors, threadPost, itemsSortedByDate } =
    state
  const grandparentComment = getAncestor(props, itemsLookup, 2)
  const grandchildComment = ((props.replies[0] || {}).replies || [])[0] || {}
  // START nearby authors
  const authors_nearbyByDate = new Set()
  let distance = distance_input
  if (itemsSortedByDate.length > 1 && 'by_date_i' in props) {
    const comment_i = props.by_date_i
    while (authors_nearbyByDate.size < MAX_AUTHORS_NEARBY_BY_DATE) {
      distance += 1
      addAuthorIfExists(
        itemsSortedByDate[comment_i - distance],
        authors_nearbyByDate,
        alreadySearchedAuthors
      )
      if (authors_nearbyByDate.size < MAX_AUTHORS_NEARBY_BY_DATE) {
        addAuthorIfExists(
          itemsSortedByDate[comment_i + distance],
          authors_nearbyByDate,
          alreadySearchedAuthors
        )
      }
      if (
        comment_i + distance + 1 >= itemsSortedByDate.length &&
        comment_i - distance - 1 < 0
      ) {
        break
      }
    }
  }
  // END nearby authors
  const aug = new AddUserGroup({
    alreadySearchedAuthors,
    sort: userPageSort,
    time: userPageTime,
  })
  //NOTE: Some previous logic here would search users found in add_user param.
  //      Removed this because it messed up rate limiting and was not likely to turn up new results
  //TODO:  breadth first search for grandchildren
  aug.add(
    grandparentComment.author,
    grandchildComment.author,
    threadPost.author,
    ...Array.from(authors_nearbyByDate)
  )
  return { aug, distance }
}

// What a removed comment says in place of its words, and the links that look
// for them. Restore looks in archive.org, then on the pages of some people who
// wrote in the thread. The next click goes on with others, until none are left.
export interface Restore {
  status: string
  isSearching: boolean
  // to look for them
  links: ItemLink[]
  // about the ones that can't be found
  otherLinks: ItemLink[]
}

export const canBeRestored = comment =>
  Boolean(
    comment.removed &&
    !comment.deleted &&
    (commentIsRemoved(comment) || commentRemovedByReddit(comment))
  )

export const useRestore = (comment): Restore => {
  const global = useGlobalStore()
  const page_type = usePageType()
  const { openModal, closeModal } = useContext(ModalContext)
  const { getToken } = useTurnstile()
  const [localLoading, setLocalLoading] = useState(false)
  const [meta, setMeta] = useState({ distance: 0, aug: null })
  const [searchAll, setSearchAll] = useState(false)
  const [archiveSearched, setArchiveSearched] = useState(false)
  const [waybackSearched, setWaybackSearched] = useState(false)
  const [waybackStatus, setWaybackStatus] = useState<
    WaybackStatus | 'searching'
  >()
  const [hasSearched, setHasSearched] = useState(false)
  const waybackAutoSearchStarted = useRef(false)

  const isNeeded = canBeRestored(comment)
  const { id, created_utc, retrieved_on, link_id } = comment
  const {
    itemsLookup,
    alreadySearchedAuthors,
    threadPost,
    authors: globalAuthors,
    loading: globalLoading,
    items,
    commentTree,
    initialFocusCommentID,
    archiveTimes,
    add_user_on_page_load,
    ps_after,
  } = global.state

  const loading = localLoading || globalLoading
  const { userPageSort, userPageTime } = get_userPageSortAndTime(comment)
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])
  const stopLocalLoading = () => {
    if (isMounted.current) {
      setLocalLoading(false)
      setHasSearched(true)
    }
  }

  useEffect(() => {
    if (isNeeded && !loading) {
      setMeta(
        getAddUserMeta(
          comment,
          meta.distance,
          userPageSort,
          userPageTime,
          global.state
        )
      )
    }
    // the result of this effect changes each time it runs b/c the output is used as input (distance)
    // it should only run once per comment per search
    // do not add 'add_user' as a dependency: it causes a separate state update
  }, [isNeeded && JSON.stringify(alreadySearchedAuthors), globalLoading])
  const removedByReddit = commentRemovedByReddit(comment)
  const countRemaining = ({ alreadySearchedAuthors }) =>
    removedByReddit
      ? 0
      : Object.keys(global.getState().authors).length -
        Object.keys(alreadySearchedAuthors).length
  const targetNotFound = () =>
    !itemsLookup[id] || commentIsRemoved(itemsLookup[id]) || removedByReddit

  useEffect(() => {
    let isCancelled = false
    const searchAllLoop = async () => {
      let meta_var = meta
      let numRemaining = countRemaining(global.getState())
      setLocalLoading(true)
      // either numRemaining > 0 or meta_var.aug.length() > 0 would be enough without the other.
      // doing both in case to avoid bugs causing an infinite loop
      while (
        !isCancelled &&
        targetNotFound() &&
        numRemaining > 0 &&
        meta_var.aug.length() > 0
      ) {
        const state = await searchFromMeta(meta_var)
        numRemaining = countRemaining(state)
        meta_var = getAddUserMeta(
          comment,
          meta_var.distance,
          userPageSort,
          userPageTime,
          global.getState()
        )
        // others wait until this one is done
        await global.setLoading(state)
      }
    }
    if (searchAll) {
      searchAllLoop()
        .catch(console.error)
        .then(() => {
          stopLocalLoading()
          if (isMounted.current) {
            setSearchAll(false)
          }
          return global.setSuccess()
        })
    }
    return () => {
      isCancelled = true
    }
  }, [searchAll])

  const searchFromMeta = async meta => {
    const { alreadySearchedAuthors, add_user, commentTree } = global.getState()
    const { authors, promises } = await meta.aug.query()
    const { user_comments, newComments } = (await Promise.all(promises).then(
      getUserCommentsForPost.bind(null, threadPost, itemsLookup)
    )) as any
    Object.assign(alreadySearchedAuthors, authors)
    const { new_commentTree, new_add_user } =
      await addUserComments_updateURL_createTreeIfNeeded({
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
    return {
      alreadySearchedAuthors,
      add_user: new_add_user || add_user,
      ...(new_commentTree && { commentTree: new_commentTree }),
    }
  }
  const comment_age_in_seconds = now - created_utc
  const ps_after_list = ps_after ? ps_after.split(',') : []
  const this_query_ps_after = (created_utc - 1).toString()
  const canRunArchiveSearch =
    !archiveSearched &&
    !retrieved_on &&
    // comment overwrites began some time prior to 1630649330
    (created_utc < 1630649330 ||
      time_is_in_archive_storage_window(created_utc, archiveTimes)) &&
    !ps_after_list.includes(this_query_ps_after)
  const canRunWaybackSearch =
    !waybackSearched && comment_age_in_seconds > 161243 // ~ 44 hours
  const searchWayback = async () => {
    const known_removed_ids = []
    for (const c of Object.values(itemsLookup) as any[]) {
      if (c.score !== 1 && commentIsRemoved(c) && c.id !== id) {
        known_removed_ids.push(c.id)
      }
    }
    // A search that ran out of time or failed may have left a cached answer, so a retry skips the cache
    const retry = waybackStatus === 'timed_out' || waybackStatus === 'failed'
    setWaybackStatus('searching')
    // Without a token the server refuses the search, which shows as failed and leaves Restore available
    const turnstile_token = await getToken().catch(() => undefined)
    if (!isMounted.current) {
      return {}
    }
    // The server finds the thread's archived pages from this path
    const path =
      itemsLookup[id]?.permalink ||
      (threadPost?.subreddit &&
        `/r/${threadPost.subreddit}/comments/${link_id.substr(3)}/_/${id}/`)
    const { comments, status } = await getWaybackComments({
      link_id: link_id.substr(3),
      ids: [id],
      known_removed_ids,
      path,
      created_utc: itemsLookup[id]?.created_utc || created_utc,
      turnstile_token,
      retry,
    })
    if (!isMounted.current) {
      return {}
    }
    setWaybackStatus(status)
    // After a timeout or failure, Restore stays available to try again
    if (status === 'found' || status === 'not_found') {
      setWaybackSearched(true)
    }
    if (!Object.keys(comments).length) {
      return {}
    }
    for (const [id, comment] of Object.entries(comments)) {
      if (itemsLookup[id]) {
        Object.assign(itemsLookup[id], comment)
        itemsLookup[id].archive_processed = true
        delete itemsLookup[id].archive_body_removed
      }
    }
    return {
      itemsLookup,
      add_user_on_page_load: add_user_on_page_load + 1, // triggers re-render
    }
  }
  const searchArchive = async () => {
    const { comments: pushshiftComments } = await getPushshiftCommentsByThread({
      link_id: threadPost.id,
      after: this_query_ps_after,
      options: { timeout: 8000 },
    }).catch(ignoreArchiveErrors_comments)
    let new_ps_after = ps_after
    for (const c of Object.values(pushshiftComments) as any[]) {
      const currentCommentState = itemsLookup[c.id]
      if (
        !currentCommentState ||
        (commentIsRemoved(currentCommentState) && !commentIsRemoved(c))
      ) {
        new_ps_after = global.get_updated_ps_after(this_query_ps_after)
        break
      }
    }
    setArchiveSearched(true)
    // only need to update global state if new data was found.
    if (new_ps_after == ps_after) {
      return {}
    }
    // updateArchiveComments retrieves reddit comments, which is not necessary, but simplifies code
    // b/c it reuses existing logic for state update and commentTree creation.
    // Recreating commentTree b/c loading more archive comments may reveal more 'missing parent' IDs
    const new_commentTree = await updateArchiveComments({
      archiveComments: pushshiftComments,
      itemsLookup,
      items,
      threadPost,
      commentTree,
      authors: globalAuthors,
      isPartOfThread: Boolean(initialFocusCommentID),
    })
    return {
      commentTree: new_commentTree || commentTree,
      itemsLookup,
      items,
      authors: globalAuthors,
      ps_after: new_ps_after,
      add_user_on_page_load: add_user_on_page_load + 1, // triggers re-render
    }
  }
  const search = async () => {
    const state = {}
    setLocalLoading(true)
    try {
      // ! retrieved_on means it hasn't been looked up in the archive yet
      if (canRunArchiveSearch) {
        Object.assign(state, await searchArchive())
      }
      if (targetNotFound() && canRunWaybackSearch) {
        Object.assign(state, await searchWayback())
      }
      if (targetNotFound() && !removedByReddit && meta.aug) {
        Object.assign(state, await searchFromMeta(meta))
      }
    } catch (error) {
      console.error(error)
    }
    stopLocalLoading()
    return global.setSuccess(state)
  }
  // When the page was loaded from this comment's link, search archive.org right away
  // instead of waiting for a click on Restore
  useEffect(() => {
    if (
      isNeeded &&
      !globalLoading &&
      !waybackAutoSearchStarted.current &&
      id === initialFocusCommentID &&
      canRunWaybackSearch &&
      targetNotFound()
    ) {
      waybackAutoSearchStarted.current = true
      const autoSearch = async () => {
        setLocalLoading(true)
        const state = await searchWayback()
        stopLocalLoading()
        if (Object.keys(state).length) {
          global.setSuccess(state)
        }
      }
      autoSearch()
    }
  }, [globalLoading])

  if (!isNeeded) {
    return { status: '', isSearching: false, links: [], otherLinks: [] }
  }

  const numLeft = countRemaining({ alreadySearchedAuthors })
  const usersLeft = `${numLeft.toLocaleString('en-US')} user${numLeft === 1 ? '' : 's'} left`
  const canSearchUsers =
    Boolean(meta.aug?.length()) && numLeft > 0 && !removedByReddit
  const canSearch = canSearchUsers || canRunArchiveSearch || canRunWaybackSearch

  const getStatus = () => {
    if (waybackStatus === 'searching') {
      return 'Searching archive.org'
    }
    if (localLoading) {
      return numLeft > 0
        ? `Looking for its words, ${usersLeft}`
        : 'Looking for its words'
    }
    if (waybackMessages[waybackStatus]) {
      return waybackMessages[waybackStatus]
    }
    if (hasSearched) {
      return canSearchUsers
        ? `No copy found so far, ${usersLeft}`
        : 'No copy found'
    }
    return ''
  }

  const askToSearchAll = () =>
    openModal({
      title: unarchived_search_button_word_plus_all,
      content: (
        <RestoreAllWarning
          {...{ id, numLeft }}
          age={comment_age_in_seconds}
          start={() => {
            closeModal()
            setSearchAll(true)
          }}
        />
      ),
    })

  const links: ItemLink[] = []
  if (searchAll) {
    links.push({ text: 'Cancel', onClick: () => setSearchAll(false) })
  } else if (canSearch || localLoading) {
    links.push({
      text: unarchived_search_button_word,
      onClick: search,
      disabled: loading,
    })
  }
  if (canSearchUsers && !searchAll) {
    links.push({
      text: `${unarchived_search_button_word_plus_all} (${usersLeft})`,
      onClick: askToSearchAll,
      disabled: loading,
    })
  }
  const otherLinks: ItemLink[] = [
    {
      text: 'Hide Unarchived',
      onClick: () =>
        global.selection_update('keywords', ONLY_WITH_WORDS, page_type),
    },
  ]
  if (canSearch) {
    otherLinks.push({
      text: `What does ${unarchived_search_button_word} do?`,
      onClick: () =>
        openModal({
          title: unarchived_search_button_word + ' Comment',
          content: unarchived_search_help_content,
        }),
    })
  }
  return { status: getStatus(), isSearching: localLoading, links, otherLinks }
}

const RestoreAllWarning = ({ id, numLeft, age, start }) => {
  const { initialFocusCommentID } = useGlobalStore().state
  const { pathname, search } = window.location
  return (
    <>
      <p>
        {code_button} searches every known commenter's last 100 comments for
        this comment. It may use excessive bandwidth. Estimated usage for{' '}
        {numLeft} user queries:
      </p>
      <ul>
        <li>{formatBytes(30720 * numLeft)}</li>
      </ul>
      {age > ONE_MONTH_IN_SECONDS && (
        <p>
          This comment is {getPrettyTimeLength(age)} old. It may not be
          recoverable if it is no longer among the author's most recent 100
          comments.
        </p>
      )}
      <p>
        {initialFocusCommentID && (
          <>
            This page was loaded through a comment's direct link. Loading the{' '}
            <a href={`${pathname.split('/', 6).join('/')}/${search}#t1_${id}`}>
              full comments page
            </a>{' '}
            first may yield more results.{' '}
          </>
        )}
        To continue, click {code_button}.
      </p>
      <p>
        <button type="button" className="btn main" onClick={start}>
          {unarchived_search_button_word_plus_all}
        </button>
      </p>
    </>
  )
}

class AddUserGroup {
  alreadySearchedAuthors: Record<string, any>
  max: number
  sort: any
  time: any
  authorsToSearch: Record<string, boolean>
  itemsToSearch: AddUserItem[]
  constructor({
    alreadySearchedAuthors = {},
    max = MAX_AUTHORS_TO_SEARCH,
    sort = undefined,
    time = undefined,
  } = {}) {
    this.alreadySearchedAuthors = alreadySearchedAuthors
    this.max = max
    this.sort = sort
    this.time = time
    this.authorsToSearch = {}
    this.itemsToSearch = []
  }
  length() {
    return this.itemsToSearch.length
  }
  getAlreadySearchedAuthors() {
    return this.alreadySearchedAuthors
  }
  add(...authors) {
    let allAdded = true
    for (const author of authors) {
      if (
        validAuthor(author) &&
        !(author in this.alreadySearchedAuthors) &&
        !(author in this.authorsToSearch) &&
        this.itemsToSearch.length < this.max
      ) {
        this.itemsToSearch.push(
          new AddUserItem({
            author,
            kind: 'c',
            sort: this.sort,
            time: this.time,
          })
        )
        this.authorsToSearch[author] = true
      } else {
        allAdded = false
      }
    }
    return allAdded
  }
  async query() {
    await getAuth()
    return {
      promises: this.itemsToSearch.map(i =>
        redditLimiter.schedule(() => i.query())
      ),
      authors: this.authorsToSearch,
    }
  }
}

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
    }).catch(_e => {
      console.error('USER PAGE LOOKUP FAILED:', this.author || '[]')
      return { ...EmptyUserPageResult, isFailure: true }
    })
  }
  toString() {
    return this.getOrderedProps().join(ADDUSERITEM_SEPARATOR)
  }
}

const getAncestor = (props, itemsLookup, n) => {
  if (n === 0) {
    return props
  } else {
    const [type, id] = props.parent_id.split('_')
    const parent = itemsLookup[id]
    if (isCommentID(type) && parent) {
      return getAncestor(parent, itemsLookup, n - 1)
    } else {
      return props
    }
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
        copyFields(addUserFields, user_comment, comment)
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
      if (post.name === c.link_id) {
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
  //itemsSortedByDate could also be resorted here to get accurate time summary
  //but it's not worth the cost for large threads
  const [new_commentTree] = createCommentTree(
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
