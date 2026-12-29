import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { getRevdditCommentsBySubreddit } from 'data_processing/comments'
import { getRevdditMissingComments } from 'data_processing/missing_comments'
import { getRevdditPostsBySubreddit } from 'data_processing/subreddit_posts'
import { getRevdditAggregations } from 'data_processing/aggregations'
import {
  getRevdditPostsByDomain,
  getRevdditDuplicatePosts,
} from 'data_processing/posts'
import { getRevdditUserItems } from 'data_processing/user'
import { getRevdditThreadItems } from 'data_processing/thread'
import { getRevdditItems, getRevdditSearch } from 'data_processing/info'
import {
  lookUpAccounts,
  markModsAndAdmins,
  takeAccountFromPage,
} from 'data_processing/accounts'
import { getListing } from 'data_processing/listing'
import { getAuth } from 'api/reddit/auth'
import {
  LoadProblem,
  create_qparams,
  getExtraGlobalStateVars,
  getStoreOfPage,
  startsOver,
  urlParamKeys_max_min,
  useGlobalStore,
} from 'state'
import { replaceAmpGTLT } from 'utils'
import { useSettings } from 'hooks/useSettings'
import { useTurnstile } from 'hooks/useTurnstile'
import Filters from 'components/filters'
import { makeJumpToLinked } from 'components/jumpToLinked'

// ---- what a page is called, and where its items come from ----

const getPageTitle = (page_type, name) => {
  switch (page_type) {
    case 'subreddit_posts':
    case 'thread': // until its own title is known
      return name && `r/${name}`
    case 'subreddit_comments':
      return `r/${name}/comments`
    case 'aggregations':
      return `r/${name}/history`
    case 'missing_comments':
      return `r/${name}: missing comments`
    case 'domain_posts':
      return name
    case 'duplicate_posts':
      return 'Other discussions'
    case 'user':
      return `u/${name}`
    case 'info':
      return 'Look up by link'
    case 'search':
      return 'Search'
  }
  return null
}

// null: nothing to ask for
const getLoadFunctionAndParams = (page_type, params, gs) => {
  const { subreddit, domain, user, kind, threadID, commentID } = params
  switch (page_type) {
    case 'subreddit_posts':
      return [getRevdditPostsBySubreddit, [subreddit]]
    case 'subreddit_comments':
      return [getRevdditCommentsBySubreddit, [subreddit]]
    case 'aggregations':
      return [getRevdditAggregations, [subreddit]]
    case 'missing_comments':
      return [getRevdditMissingComments, [subreddit]]
    case 'domain_posts':
      return [getRevdditPostsByDomain, [domain]]
    case 'duplicate_posts':
      return [getRevdditDuplicatePosts, [threadID]]
    case 'thread':
      return [
        getRevdditThreadItems,
        [
          threadID,
          commentID,
          gs.context,
          gs.add_user,
          gs.user_kind,
          gs.user_sort,
          gs.user_time,
          gs.before,
          gs.after,
          subreddit,
        ],
      ]
    case 'user':
      return [getRevdditUserItems, [user, kind]]
    case 'info':
      return window.location.search ? [getRevdditItems, []] : null
    case 'search':
      return [getRevdditSearch, []]
  }
  console.error('Unrecognized page type: [' + page_type + ']')
  return null
}

// ---- loading ----

// An answer that names a reason is about the subreddit. Anything else is a
// failure to get one.
export const getLoadProblem = (error): LoadProblem => {
  // what Reddit answered (jsonp.ts), or what the page found out from it
  const given = error?.data?.reason || error?.reason
  const message = String(error?.message || given || error || '')
  // a 403 for a reason without words of its own here, such as gold_only
  const isRefused = given && (error.status || error.error) === 403
  const [reason = isRefused ? 'forbidden' : undefined] =
    String(given || message).match(
      /\b(private|banned|quarantined|forbidden|no_subreddit|no_thread)\b/
    ) || []
  const { outcome, fromPages } = error || {}
  return {
    isConnection: !reason,
    ...(reason && { reason }),
    message,
    outcome,
    fromPages,
  }
}

// The store holds one page at a time
const startPage = ({ page_type, match, global, getToken }) => {
  const inLowerCase = name => (match.params[name] || '').toLowerCase()
  const params = {
    subreddit: inLowerCase('subreddit'),
    domain: inLowerCase('domain'),
    user: inLowerCase('user'),
    kind: match.params.kind || '',
    threadID: match.params.threadID,
    commentID: match.params.commentID,
  }
  const { subreddit, domain, user, kind, threadID } = params
  const title = getPageTitle(page_type, subreddit || user || domain)
  if (title) {
    document.title = title
  }
  const page = [page_type, subreddit, domain, user, kind, threadID].join()
  const { storedPage, error, threadPost } = global.getState()
  if (storedPage === page && !error) {
    // back here, e.g. from the F.A.Q.: it's all in the store, or on its way
    if (threadPost.title) {
      document.title = replaceAmpGTLT(threadPost.title)
    }
    return
  }
  if (storedPage !== undefined) {
    // loading adds to what the store has, so start over with an empty one
    if (!startsOver(page_type) || !startsOver(storedPage.split(',')[0])) {
      window.location.reload()
      return
    }
    global.startOver()
  }
  global.setState({ storedPage: page })
  const own = getStoreOfPage(page)
  load({ page_type, params, global: own, getToken }).catch(error => {
    console.error(error)
    own.setError({ loadProblem: getLoadProblem(error) })
  })
}

const load = async ({ page_type, params, global, getToken }) => {
  global.setQueryParamsFromSavedDefaults(page_type)
  const queryParams = create_qparams()
  await global.setStateFromQueryParams(
    page_type,
    queryParams,
    getExtraGlobalStateVars(page_type, queryParams.get('sort'))
  )
  // The pages about a subreddit ask this site's own server first, and a thread
  // starts the check for bots, so they don't wait for the visitor's key
  if (!startsOver(page_type) && page_type !== 'thread') {
    await getAuth().catch(() => {})
  }
  const [loadItems, loadParams] = (getLoadFunctionAndParams(
    page_type,
    params,
    global.getState()
  ) || []) as [(...args: any[]) => Promise<any>, any[]]
  if (!loadItems) {
    await global.setSuccess()
    return
  }
  const archive_times_promise = Promise.resolve({})
  const jumpToLinked = makeJumpToLinked(global)
  const [isLoaded, loaded] = await loadItems(
    ...loadParams,
    global,
    archive_times_promise,
    getToken,
    jumpToLinked
  )
  if (!isLoaded) {
    throw loaded
  }
  await global.setSuccess(loaded)
  const { items } = global.getState()
  if (!items.length && !params.threadID) {
    return
  }
  await markModsAndAdmins(global)
  jumpToLinked()
}

export const withFetch = WrappedComponent => {
  const WithFetchComponent = props => {
    const { match, page_type } = props
    const global = useGlobalStore()
    const { getToken } = useTurnstile()
    const [isStarted, setIsStarted] = useState(false)

    // Until then, the store has what the last page left. This comes before the
    // first paint, so nobody sees a page without anything on it.
    useLayoutEffect(() => {
      startPage({ page_type, match, global, getToken })
      setIsStarted(true)
    }, [])

    return isStarted ? (
      <PageWithItems {...{ WrappedComponent, global, ...props }} />
    ) : null
  }
  return WithFetchComponent
}

// ---- what of it is listed ----

const BY_SUBREDDIT = {
  category: 'subreddit',
  category_unique_field: 'subreddit',
}
const BY_POST = { category: 'link_title', category_unique_field: 'link_id' }
const BY_WEBSITE = { category: 'domain', category_unique_field: 'domain' }
const BY_AUTHOR = { category: 'author', category_unique_field: 'author' }

const getCategory = (page_type, subreddit) => {
  const isOneSubreddit = subreddit && subreddit !== 'all'
  switch (page_type) {
    case 'thread':
      return BY_AUTHOR
    case 'subreddit_posts':
      return isOneSubreddit ? BY_WEBSITE : BY_SUBREDDIT
    case 'subreddit_comments':
    case 'missing_comments':
      return isOneSubreddit ? BY_POST : BY_SUBREDDIT
  }
  return BY_SUBREDDIT
}

// Items get added to the same list as they come in, so their number counts
// too, not only which list it is
const getFilterValues = gs =>
  JSON.stringify([
    ...Object.keys(urlParamKeys_max_min).map(name => gs[name]),
    gs.items.length,
    gs.show,
    gs.thread_before,
    gs.keywords,
    gs.post_flair,
    gs.user_flair,
    gs.filter_url,
    gs.removedFilter,
    gs.removedByFilter,
    gs.exclude_action,
    gs.tagsFilter,
    gs.exclude_tag,
    gs.localSort,
    gs.localSortReverse,
  ])

const isAskedFor = (accountFields, gs) =>
  accountFields.some(name => (gs[name] ?? '') !== '')

const ACCOUNT_NUMBERS = [
  'account_age_min',
  'account_age_max',
  'account_combined_karma_min',
  'account_combined_karma_max',
]
const ACCOUNT_SORTS = ['account_age', 'account_combined_karma']

const PageWithItems = ({ WrappedComponent, global, ...props }) => {
  const { match, page_type } = props
  const gs = useGlobalStore().state
  const { showAccountInfo } = useSettings()
  const [showsAllHarder, setShowsAllHarder] = useState(false)
  const subreddit = (match.params.subreddit || '').toLowerCase()
  const category = getCategory(page_type, subreddit)
  const chosenCategory = gs['categoryFilter_' + category.category]
  // links to some of a user's items, made by others: ?show=t1_abc,t3_def
  const shownNames = page_type === 'user' && gs.show ? gs.show.split(',') : null

  const listing = useMemo(
    () =>
      getListing({
        gs: shownNames
          ? { ...gs, items: gs.items.filter(i => shownNames.includes(i.name)) }
          : gs,
        page_type,
        showsAllHarder,
        ...category,
      }),
    [
      getFilterValues(gs),
      gs.items,
      gs.moderators,
      gs.moderated_subreddits,
      gs.authors,
      gs.author_fullnames,
      chosenCategory,
      showsAllHarder,
    ]
  )

  const needsAccounts =
    showAccountInfo ||
    isAskedFor(ACCOUNT_NUMBERS, gs) ||
    ACCOUNT_SORTS.includes(gs.localSort)
  useEffect(() => {
    if (needsAccounts && !gs.loading && gs.items.length) {
      const getAccounts =
        page_type === 'user' ? takeAccountFromPage : lookUpAccounts
      getAccounts(global)
    }
  }, [needsAccounts, gs.loading, gs.items.length, gs.user_about])

  const filters = (
    <Filters subreddit={subreddit} listing={listing} {...category} />
  )

  return (
    <WrappedComponent
      {...props}
      {...{ global, listing, filters, showsAllHarder, setShowsAllHarder }}
    />
  )
}
