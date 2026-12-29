import { create } from 'zustand'
import { SimpleURLSearchParams, get, put, ifNumParseInt } from 'utils'
import { getSettings } from 'hooks/useSettings'
import { agg_defaults_for_page } from 'api/reveddit'
import { pageTypes } from 'components/layout/DefaultLayout'
import type { WhosePage } from 'api/reddit/ownPage'

// ---------------------------------------------------------------------------
// Type definitions for the global Zustand store
// ---------------------------------------------------------------------------

/** Values allowed for the removal status filter. */
export type RemovedFilterType = 'all' | 'removed' | 'not_removed'

/** Sort orders available in the local (client-side) sort dropdown. */
export type LocalSortType =
  | 'score'
  | 'date'
  | 'num_comments'
  | 'controversiality'
  | 'controversiality1'
  | 'controversiality2'
  | 'comment_length'
  | 'num_crossposts'
  | 'num_replies'
  | 'subreddit_subscribers'
  | 'date_observed'
  | 'account_age'
  | 'account_combined_karma'

/** Shape of a single reddit item (post or comment) in the lookup map. */
export interface RedditItem {
  id: string
  name: string
  author: string
  created_utc: number
  score: number
  [key: string]: any
}

/** What kept a page from loading. */
export interface LoadProblem {
  // Reddit couldn't be reached. Otherwise it answered with a no, for reason
  isConnection: boolean
  reason?: string
  message?: string
  // How the extension's request for it ended, as status.ts says it
  outcome?: string
  // That is what Reddit's web page said, not only its data
  fromPages?: boolean
}

/** Shape of the store's nested `state` object. */
export interface GlobalState {
  n: number
  before: string
  before_id: string
  keywords: string
  post_flair: string
  user_flair: string
  filter_url: string
  thread_before: string
  items: RedditItem[]
  threadPost: Record<string, any>
  num_pages: number
  userNext: string | null
  removedFilter: RemovedFilterType
  removedByFilter: Record<string, boolean>
  exclude_action: boolean
  exclude_tag: boolean
  tagsFilter: Record<string, boolean>
  // so that a field with something in it that never counted is emptied too
  numTimesCleared: number
  categoryFilter_subreddit: string
  categoryFilter_domain: string
  categoryFilter_link_title: string
  categoryFilter_author: string
  localSort: LocalSortType | string
  localSortReverse: boolean
  sort: string
  sort_type: string
  showContext: boolean
  // why the page has nothing to show, for components/LoadState.tsx
  loadProblem: LoadProblem | null
  loading: boolean
  error: boolean
  /** The page whose data this is. undefined: no page's yet, '': the home page's too */
  storedPage: string | undefined
  userIssueDescription: string
  id: string
  context: string
  frontPage: boolean
  q: string
  author: string
  subreddit: string
  after: string
  domain: string
  or_domain: string
  title: string
  selftext: string
  ps_after: string
  content: string
  url: string
  over18: boolean | undefined
  quarantined: boolean | undefined
  selfposts: boolean
  itemsLookup: Record<string, RedditItem>
  commentTree: any[]
  initialFocusCommentID: string
  commentParentsAndPosts: Record<string, any>
  userCommentsByPost: Record<string, any[]>
  limitCommentDepth: boolean
  moderators: Record<string, any>
  moderated_subreddits: Record<string, any>
  user_about: Record<string, any>
  // whether a user page is the visitor's own, as the extension says
  whosePage: WhosePage
  // the list was read as its owner sees it, so it shows what was removed
  readAsOwner: boolean
  // others can't see the account, and its owner asked for the list
  showsHiddenAccount: boolean
  authors: Record<string, any>
  author_fullnames: Record<string, any>
  archiveTimes: any
  add_user: string
  all: boolean
  oldestTimestamp: number | undefined
  newestTimestamp: number | undefined
  stickied: boolean | undefined
  distinguished: string | undefined
  rate_less: number | undefined
  rate_more: number | undefined
  rate_least: number | undefined
  rate_most: number | undefined
  agg_most_recent_created_utc: number | undefined
  x_subreddit: string
  [key: string]: any // allow min/max dynamic keys
}

/** Actions exposed by the Zustand store. */
export interface GlobalActions {
  state: GlobalState
  startOver: () => void
  setState: (partial: Partial<GlobalState>) => Promise<void>
  setStateFromCurrentURL: (page_type: string) => Promise<void>
  setStateFromQueryParams: (
    page_type: string,
    queryParams: any,
    extraGlobalStateVars?: Record<string, any>
  ) => Promise<void>
  getStateFromQueryParams: (
    page_type: string,
    queryParams: any,
    extraGlobalStateVars?: Record<string, any>
  ) => Record<string, any>
  setValuesForParam: (
    param: string,
    value: any,
    stateVar: Record<string, any>,
    page_type: string
  ) => void
  updateURLandState: (
    queryParams: any,
    page_type: string,
    other?: Record<string, any>
  ) => Promise<void>
  selection_update: (
    selection: string,
    value: any,
    page_type: string,
    other?: Record<string, any>
  ) => Promise<void>
  updateURLFromGivenState: (
    page_type: string,
    stateObj: Record<string, any>
  ) => void
  context_update: (
    context: number | string,
    page_type: string,
    history: any,
    path_and_search?: string
  ) => Promise<void>
  categoryFilter_update: (
    type: string,
    value: string,
    page_type: string
  ) => Promise<void>
  removedFilter_update: (
    value: RemovedFilterType,
    page_type: string
  ) => Promise<void>
  removedByFilter_update: (
    target: { checked: boolean; value: string },
    page_type: string
  ) => Promise<void>
  tagsFilter_update: (
    target: { checked: boolean; value: string },
    page_type: string
  ) => Promise<void>
  get_updated_ps_after: (ps_after_entry: string, ps_after?: string) => string
  removedByFilterIsUnset: () => boolean
  tagsFilterIsUnset: () => boolean
  saveDefaults: (page_type: string) => void
  resetDefaults: (page_type: string) => void
  savedFiltersAreOn: (page_type: string) => boolean
  stopUsingSavedFilters: (page_type: string) => void
  clearFilters: (page_type: string) => void
  setQueryParamsFromSavedDefaults: (page_type: string) => void
  resetFilters: (
    page_type: string,
    setObj?: Record<string, any>
  ) => Promise<void>
  accountFilterOrSortIsSet: () => boolean
  accountMetaQueryParamIsSet: () => boolean
  getState: () => GlobalState
  returnError: (
    stateObj?: Record<string, any>
  ) => Promise<[false, Record<string, any>]>
  returnSuccess: (
    stateObj?: Record<string, any>
  ) => Promise<[true, Record<string, any>]>
  setSuccess: (other?: Partial<GlobalState>) => Promise<void>
  setError: (other?: Partial<GlobalState>) => Promise<void>
  setLoading: (other?: Partial<GlobalState>) => Promise<void>
}

/** Combined store type. */
export type GlobalStore = GlobalActions

const defaultFilters_str = 'defaultFilters'

export const hasClickedRemovedUserCommentContext = () => {
  put('hasClickedRemovedUserCommentContext', true)
}

const loadingVars = { loading: true, loadProblem: null }

export const getExtraGlobalStateVars = (page_type, sort) => {
  //when condition is true, set the var to true, otherwise keep the locally stored var value
  const extraGlobalStateVars = {
    hasVisitedUserPage: page_type === 'user',
    hasVisitedUserPage_sortTop: page_type === 'user' && sort === 'top',
    hasVisitedSubredditPage: page_type === pageTypes.subreddit_posts,
    hasClickedRemovedUserCommentContext: false,
    hasVisitedTopRemovedPage: page_type === pageTypes.aggregations,
  }
  const results = {}
  for (const [varName, condition] of Object.entries(extraGlobalStateVars)) {
    results[varName] = false
    if (get(varName, null)) {
      results[varName] = true
    } else if (condition) {
      results[varName] = true
      put(varName, true)
    }
  }
  return { ...results, ...loadingVars }
}

export const urlParamKeys_account_max_min_base = {
  account_age: 'account_age',
  account_combined_karma: 'account_combined_karma',
}

const urlParamKeys_max_min_base = {
  num_subscribers: 'num_subscribers',
  score: 'score',
  num_comments: 'num_comments',
  age: 'age',
  link_age: 'link_age',
  link_score: 'link_score',
  comment_length: 'comment_length',
  ...urlParamKeys_account_max_min_base,
}
const MIN = '_min',
  MAX = '_max'
export const urlParamKeys_max_min = Object.keys(
  urlParamKeys_max_min_base
).reduce((map, key) => {
  map[key + MIN] = key + MIN
  map[key + MAX] = key + MAX
  return map
}, {})

const urlParamKeys_max_min_defaults = Object.keys(urlParamKeys_max_min).reduce(
  (m, k) => ((m[k] = ''), m),
  {}
)

// separate b/c I don't want to remove backslashes from the value of these on page load in src/index.js.
// need to remove backslashes from other param values due to bug with reddit text editor
// e.g.
//    created on new reddit: ?localSort=num_comments
//    appears on old reddit: ?localSort=num\_comments
// also: unable to encode _ character in URL b/c history.replaceState and pushState decode it for some reason.
//       so if someone creates a link on new reddit with a below filter that has a value containing _ then it will be wrong on old reddit.
//       should rarely happen
export const urlParamKeys_textFilters = {
  keywords: 'keywords',
  post_flair: 'post_flair',
  user_flair: 'user_flair',
  filter_url: 'filter_url',
  thread_before: 'thread_before',
}

//everything except removedFilter can use the default value when resetting to show all items
const urlParamKeys_filters_for_reset_to_show_all_items = {
  removedByFilter: 'removedby',
  exclude_action: 'exclude_action',
  exclude_tag: 'exclude_tag',
  categoryFilter_subreddit: 'subreddit',
  categoryFilter_domain: 'domain',
  categoryFilter_link_title: 'link_title',
  categoryFilter_author: 'author',
  tagsFilter: 'tags',
  ...urlParamKeys_textFilters,
  ...urlParamKeys_max_min,
}

const excludeMaps = {
  exclude_action: 'removedByFilter',
  exclude_tag: 'tagsFilter',
}

export const urlParamKeys = {
  removedFilter: 'removal_status', // removedFilter should appear above removedByFilter
  localSort: 'localSort',
  localSortReverse: 'localSortReverse',
  showContext: 'showContext',
  before: 'before',
  before_id: 'before_id',
  id: 'id',
  context: 'context',
  frontPage: 'frontPage',
  n: 'n',
  q: 'q',
  author: 'author',
  subreddit: 's_subreddit',
  after: 'after',
  domain: 's_domain',
  or_domain: 's_or_domain',
  s_user_flair: 's_user_flair',
  ps_after: 'ps_after',
  title: 'title',
  selftext: 'selftext',
  content: 'content',
  url: 'url',
  selfposts: 'selfposts',
  limitCommentDepth: 'limitCommentDepth',
  page: 'page',
  add_user: 'add_user',
  user_sort: 'user_sort', // for legacy add_user code
  user_kind: 'user_kind', // for legacy add_user code
  user_time: 'user_time', // for legacy add_user code
  t: 't',
  sort: 'sort',
  sort_type: 'sort_type',
  limit: 'limit',
  show: 'show',
  all: 'all',
  stickied: 'stickied',
  distinguished: 'distinguished',
  rate_less: 'rate_less',
  rate_more: 'rate_more',
  x_subreddit: 'x_subreddit',
  quarantined: 'quarantined',
  ...urlParamKeys_filters_for_reset_to_show_all_items,
}

export const removedFilter_types = {
  all: 'all' as const,
  removed: 'removed' as const,
  not_removed: 'not_removed' as const,
}
export const localSort_types = {
  score: 'score',
  date: 'date',
  num_comments: 'num_comments',
  controversiality: 'controversiality',
  controversiality1: 'controversiality1',
  controversiality2: 'controversiality2',
  comment_length: 'comment_length',
  num_crossposts: 'num_crossposts',
  num_replies: 'num_replies',
  subreddit_subscribers: 'subreddit_subscribers',
  date_observed: 'date_observed',
  account_age: 'account_age',
  account_combined_karma: 'account_combined_karma',
}
// These defaults are for the URL
export const filter_pageType_defaults = {
  removedFilter: {
    user: removedFilter_types.removed,
    thread: removedFilter_types.all,
    subreddit_posts: removedFilter_types.removed,
    subreddit_comments: removedFilter_types.removed,
    domain_posts: removedFilter_types.removed,
    duplicate_posts: removedFilter_types.all,
    aggregations: removedFilter_types.all,
    missing_comments: removedFilter_types.all,
  },
  removedByFilter: '', // this is different than the state initialization value
  exclude_action: false,
  exclude_tag: false,
  tagsFilter: '',
  localSort: {
    user: localSort_types.date,
    thread: localSort_types.score,
    subreddit_posts: localSort_types.date,
    subreddit_comments: localSort_types.date,
    domain_posts: localSort_types.date,
    duplicate_posts: localSort_types.num_comments,
    missing_comments: localSort_types.date,
    aggregations: localSort_types.date,
  },
  localSortReverse: false,
  showContext: true,
  categoryFilter_subreddit: 'all',
  categoryFilter_domain: 'all',
  categoryFilter_link_title: 'all',
  categoryFilter_author: 'all',
  n: {
    domain_posts: 200,
    aggregations: agg_defaults_for_page.limit,
  },
  sort: {
    aggregations: agg_defaults_for_page.sort,
  },
  content: {
    aggregations: agg_defaults_for_page.type,
  },
  sort_type: '',
  before: '',
  before_id: '',
  keywords: '',
  post_flair: '',
  user_flair: '',
  filter_url: '',
  thread_before: '',
  id: '',
  context: '',
  frontPage: false,
  q: '',
  author: '',
  subreddit: '',
  after: '',
  domain: '',
  or_domain: '',
  title: '',
  selftext: '',
  ps_after: '',
  url: '',
  selfposts: true,
  get limitCommentDepth() {
    return getSettings().limitCommentDepth
  },
  add_user: '',
  add_user_on_page_load: undefined,
  limit: 100,
  t: 'all',
  stickied: undefined,
  distinguished: undefined,
  ...urlParamKeys_max_min_defaults,
}

const getMultiFilterSettings = stringValue => {
  const settings = {}
  stringValue.split(',').forEach(type => {
    if (type.trim()) {
      settings[type.trim()] = true
    }
  })
  return settings
}

// Loading writes into some of these objects, so each start gets its own
const getInitialState = (): GlobalState => ({
  n: 300,
  before: '',
  before_id: '',
  keywords: '',
  post_flair: '',
  user_flair: '',
  filter_url: '',
  thread_before: '',
  items: [],
  threadPost: {},
  num_pages: 0,
  userNext: null,
  removedFilter: removedFilter_types.all,
  removedByFilter: {},
  exclude_action: false,
  exclude_tag: false,
  tagsFilter: {},
  numTimesCleared: 0,
  categoryFilter_subreddit: 'all',
  categoryFilter_domain: 'all',
  categoryFilter_link_title: 'all',
  categoryFilter_author: 'all',
  localSort: localSort_types.date,
  localSortReverse: false,
  sort: 'new',
  sort_type: '',
  showContext: true,
  loading: false,
  error: false,
  loadProblem: null,
  storedPage: undefined,
  userIssueDescription: '',
  id: '',
  context: '',
  frontPage: false,
  q: '',
  author: '',
  subreddit: '',
  after: '',
  domain: '',
  or_domain: '',
  title: '',
  selftext: '',
  ps_after: '',
  content: 'all',
  url: '',
  over18: undefined,
  quarantined: undefined,
  selfposts: true,
  itemsLookup: {},
  commentTree: [],
  initialFocusCommentID: '',
  commentParentsAndPosts: {},
  userCommentsByPost: {},
  limitCommentDepth: true,
  moderators: {},
  moderated_subreddits: {},
  user_about: {},
  whosePage: { own: 'unknown' },
  readAsOwner: false,
  showsHiddenAccount: false,
  authors: {},
  author_fullnames: {},
  archiveTimes: null,
  add_user: '',
  all: false,
  oldestTimestamp: undefined,
  newestTimestamp: undefined,
  stickied: undefined,
  distinguished: undefined,
  rate_less: undefined,
  rate_more: undefined,
  rate_least: undefined,
  rate_most: undefined,
  ...urlParamKeys_max_min_defaults,
  agg_most_recent_created_utc: undefined,
  x_subreddit: '',
})
const initialState = getInitialState()

// pushshift max per call is now 100 (previously was 1000)
const maxN = 2000

const filterNames = Object.keys(
  urlParamKeys_filters_for_reset_to_show_all_items
)

// "Clear all" takes these back. Whether the page shows the removed ones or all
// of them stays as it is.
const clearedNames = [...filterNames, 'localSort', 'localSortReverse']
export const clearFilterParams = (page_type, queryParams) =>
  unset(page_type, queryParams, clearedNames)

// "Use as my default" keeps these
const savedNames = [
  'localSort',
  'localSortReverse',
  'removedFilter',
  'showContext',
  'limitCommentDepth',
  'n',
  'sort',
  't',
  ...filterNames.filter(name => name !== 'thread_before'),
]

// Reddit is asked again when one of these changes
const namesThatLoad = ['n', 'sort', 't']

const isSameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export const create_qparams = (path_and_search?: string) =>
  new SimpleURLSearchParams(
    path_and_search
      ? new URL(path_and_search, window.location.origin).search
      : window.location.search
  )

export const create_qparams_and_adjust = (page_type, selection, value) => {
  const queryParams = create_qparams()
  adjust_qparams_for_selection(page_type, queryParams, selection, value)
  return queryParams
}

const parseType = value => {
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).join()
  } else if (value === 'false') {
    return false
  } else if (value === 'true') {
    return true
  } else {
    return ifNumParseInt(value)
  }
  return value
}

// What a page has on its own, with nothing chosen
const getPageDefault = (page_type, selection) => {
  const value = filter_pageType_defaults[selection]
  if (typeof value !== 'object') {
    return value
  }
  return page_type in value ? value[page_type] : initialState[selection]
}

// A page opens with what was saved for it, except where its address says
// otherwise. So the address has to name a choice that undoes a saved one, even
// where it is what the page has on its own.
const isSavedOtherwise = (page_type, selection, value) => {
  const saved = get(defaultFilters_str, {})[page_type] || {}
  return selection in saved && !isSameValue(parseType(saved[selection]), value)
}

export const adjust_qparams_for_selection = (
  page_type,
  queryParams,
  selection,
  value
) => {
  value = parseType(value)
  if (
    value === getPageDefault(page_type, selection) &&
    !isSavedOtherwise(page_type, selection, value)
  ) {
    queryParams.delete(urlParamKeys[selection])
  } else {
    queryParams.set(urlParamKeys[selection], value)
  }
  return queryParams
}

// Takes choices back
export const unset = (page_type, queryParams, selections: string[]) =>
  selections.forEach(selection =>
    adjust_qparams_for_selection(
      page_type,
      queryParams,
      selection,
      getPageDefault(page_type, selection)
    )
  )

// What the address last got from the filters, and for which page
let written = { pathname: '', search: '' }

export const updateURL = queryParams => {
  const { pathname, hash } = window.location
  const search = queryParams.toString()
  window.history.replaceState(null, null, pathname + search + hash)
  written = { pathname, search }
}

// Back and forward can lead to an entry of this same page from before that,
// while the page still shows what was chosen last
export const keepWrittenAddress = () => {
  const { pathname, search, hash } = window.location
  if (pathname === written.pathname && search !== written.search) {
    const address = pathname + written.search + hash
    window.history.replaceState(window.history.state, '', address)
  }
}

const queryParamsOnPageLoad = create_qparams()

export const getPageType = page_type => {
  return page_type === 'info' && queryParamsOnPageLoad.get('url')
    ? 'duplicate_posts'
    : page_type
}

export const useGlobalStore = create<GlobalStore>()((set, getStore) => {
  // Merges partial state into the nested state object, returns a Promise
  // to maintain compatibility with existing callers that do .then() / await.
  const mergeState = obj => {
    set(s => ({ state: { ...s.state, ...obj } }))
    return Promise.resolve()
  }

  const setValuesForParam = (param, value, stateVar, page_type) => {
    if (value === null) {
      if (param === 'removedByFilter' || param === 'tagsFilter') {
        stateVar[param] = {}
      } else if (param in filter_pageType_defaults) {
        if (typeof filter_pageType_defaults[param] !== 'object') {
          stateVar[param] = filter_pageType_defaults[param]
        } else if (page_type in filter_pageType_defaults[param]) {
          stateVar[param] = filter_pageType_defaults[param][page_type]
        } else {
          stateVar[param] = initialState[param]
        }
      }
    } else {
      switch (param) {
        case 'removedFilter': {
          if (value !== removedFilter_types.removed) {
            stateVar.removedByFilter = {}
          }
          stateVar[param] = value
          break
        }
        case 'tagsFilter':
        case 'removedByFilter': {
          stateVar[param] = getMultiFilterSettings(value)
          break
        }
        case 'n': {
          stateVar[param] = value > maxN ? maxN : value
          break
        }
        case 'after':
        case 'before': {
          if (!value.includes('_')) {
            stateVar[param] = parseType(value)
          } else if (page_type === 'user') {
            stateVar[param] = value
          }
          break
        }
        case 'ps_after':
          // don't parse type — code expects a splittable string
          stateVar[param] = value
          break
        default:
          stateVar[param] = parseType(value)
      }
    }
  }

  const getStateFromQueryParams = (
    page_type,
    queryParams,
    extraGlobalStateVars = {}
  ) => {
    if (!page_type) {
      console.error('page_type is undefined')
    }
    page_type = getPageType(page_type)
    const stateVar = extraGlobalStateVars
    for (const [param, urlParamKey] of Object.entries(urlParamKeys)) {
      setValuesForParam(
        param,
        queryParams.get(urlParamKey),
        stateVar,
        page_type
      )
    }
    return stateVar
  }

  const setStateFromQueryParams = (
    page_type,
    queryParams,
    extraGlobalStateVars = {}
  ) =>
    mergeState(
      getStateFromQueryParams(page_type, queryParams, extraGlobalStateVars)
    )

  const getPageDefaults = page_type =>
    getStateFromQueryParams(page_type, new SimpleURLSearchParams(''), {})

  const updateURLandState = (queryParams, page_type, other = {}) => {
    updateURL(queryParams)
    return setStateFromQueryParams(page_type, queryParams, other)
  }

  const selection_update = (selection, value, page_type, other = {}) => {
    const queryParams = create_qparams_and_adjust(page_type, selection, value)
    return updateURLandState(queryParams, page_type, other)
  }

  return {
    state: getInitialState(),

    // for a page that takes another one's place without a reload
    startOver: () => set({ state: getInitialState() }),

    setState: mergeState,

    setStateFromCurrentURL: page_type =>
      setStateFromQueryParams(page_type, create_qparams()),

    setStateFromQueryParams,
    getStateFromQueryParams,
    setValuesForParam,
    updateURLandState,
    selection_update,

    updateURLFromGivenState: (page_type, stateObj) => {
      const queryParams = create_qparams()
      for (const [key, value] of Object.entries(stateObj)) {
        adjust_qparams_for_selection(page_type, queryParams, key, value)
      }
      updateURL(queryParams)
    },

    context_update: (context, page_type, history, path_and_search = '') => {
      const queryParams = create_qparams(path_and_search)
      adjust_qparams_for_selection(page_type, queryParams, 'context', context)
      adjust_qparams_for_selection(page_type, queryParams, 'showContext', true)
      // if 'limit comment depth' and 'show context' are false, the page freezes when clicking a context link
      adjust_qparams_for_selection(
        page_type,
        queryParams,
        'limitCommentDepth',
        true
      )
      let queryParamsWithoutContextZero = queryParams
      if (context === 0) {
        queryParamsWithoutContextZero = create_qparams(
          queryParams.toString()
        ).delete('context')
      }
      if (path_and_search) {
        const url = new URL(path_and_search, window.location.origin)
        const to =
          url.pathname + queryParamsWithoutContextZero.toString() + url.hash
        history.push(to)
      } else {
        const to =
          window.location.pathname + queryParamsWithoutContextZero.toString()
        history.replace(to)
      }
      return setStateFromQueryParams(page_type, queryParams, {})
    },

    categoryFilter_update: (type, value, page_type) =>
      selection_update('categoryFilter_' + type, value, page_type),

    // To show all is also to show them whatever happened to them. Reasons to
    // hide stay hidden.
    removedFilter_update: (value, page_type) => {
      const queryParams = create_qparams()
      if (
        value !== removedFilter_types.removed &&
        !getStore().state.exclude_action
      ) {
        unset(page_type, queryParams, ['removedByFilter'])
      }
      adjust_qparams_for_selection(
        page_type,
        queryParams,
        'removedFilter',
        value
      )
      return updateURLandState(queryParams, page_type)
    },

    removedByFilter_update: (target, page_type) => {
      const queryParams = create_qparams()
      const removedby_settings = getMultiFilterSettings(
        queryParams.get(urlParamKeys.removedByFilter) || ''
      )
      for (const action of target.value.split(',')) {
        if (target.checked) {
          removedby_settings[action] = true
        } else {
          delete removedby_settings[action]
        }
      }
      const value = Object.keys(removedby_settings).join()
      if (!value) {
        unset(page_type, queryParams, ['exclude_action'])
      }
      adjust_qparams_for_selection(
        page_type,
        queryParams,
        'removedByFilter',
        value
      )
      return updateURLandState(queryParams, page_type)
    },

    tagsFilter_update: (target, page_type) => {
      const queryParams = create_qparams()
      const settings = getMultiFilterSettings(
        queryParams.get(urlParamKeys.tagsFilter) || ''
      )
      if (target.checked) {
        settings[target.value] = true
      } else {
        delete settings[target.value]
      }
      const value = Object.keys(settings).join()
      adjust_qparams_for_selection(page_type, queryParams, 'tagsFilter', value)
      if (!value) {
        unset(page_type, queryParams, ['exclude_tag'])
      }
      return updateURLandState(queryParams, page_type)
    },

    // updates URL with new ps_after and returns string value.
    // then it can be included in the next call to setState() or setSuccess()
    get_updated_ps_after: (ps_after_entry, ps_after) => {
      if (ps_after === undefined) ps_after = getStore().state.ps_after
      const ps_after_list = ps_after ? ps_after.split(',') : []
      if (ps_after_entry) {
        ps_after_list.push(ps_after_entry)
      }
      const new_ps_after = ps_after_list.join(',')
      updateURL(create_qparams_and_adjust('thread', 'ps_after', new_ps_after))
      return new_ps_after
    },

    removedByFilterIsUnset: () =>
      Object.keys(getStore().state.removedByFilter).length === 0,

    tagsFilterIsUnset: () =>
      Object.keys(getStore().state.tagsFilter).length === 0,

    saveDefaults: page_type => {
      const filters = get(defaultFilters_str, {})
      filters[page_type] = {}
      for (const name of savedNames) {
        filters[page_type][name] = getStore().state[name]
      }
      put(defaultFilters_str, filters)
    },

    resetDefaults: page_type => {
      const filters = get(defaultFilters_str, {})
      delete filters[page_type]
      put(defaultFilters_str, filters)
    },

    savedFiltersAreOn: page_type => {
      const saved = get(defaultFilters_str, {})[page_type] || {}
      const defaults = getPageDefaults(page_type)
      const { state } = getStore()
      return Object.entries(saved).some(
        ([name, value]) =>
          !isSameValue(value, defaults[name]) && isSameValue(value, state[name])
      )
    },

    stopUsingSavedFilters: page_type => {
      const { state, resetDefaults } = getStore()
      const defaults = getPageDefaults(page_type)
      const queryParams = create_qparams()
      for (const name of savedNames) {
        queryParams.delete(urlParamKeys[name])
      }
      resetDefaults(page_type)
      if (namesThatLoad.some(name => state[name] !== defaults[name])) {
        window.location.href = window.location.pathname + queryParams.toString()
      } else {
        updateURLandState(queryParams, page_type)
      }
    },

    setQueryParamsFromSavedDefaults: page_type => {
      const saved = get(defaultFilters_str, {})[page_type]
      if (!saved) {
        return
      }
      const origQueryParams = create_qparams()
      const queryParams = create_qparams()
      for (let [selection, value] of Object.entries(saved)) {
        // what the address says comes first
        if (
          !urlParamKeys[selection] ||
          queryParams.has(urlParamKeys[selection])
        ) {
          continue
        }
        // whether to hide what is chosen goes with what was chosen then
        if (
          value &&
          excludeMaps[selection] &&
          origQueryParams.get(urlParamKeys[excludeMaps[selection]])
        ) {
          continue
        }
        if (value !== null && typeof value === 'object') {
          value = Object.keys(value).join()
        }
        adjust_qparams_for_selection(page_type, queryParams, selection, value)
      }
      updateURL(queryParams)
    },

    clearFilters: page_type => {
      const queryParams = create_qparams()
      clearFilterParams(page_type, queryParams)
      updateURLandState(queryParams, page_type, {
        numTimesCleared: getStore().state.numTimesCleared + 1,
      })
    },

    resetFilters: (page_type, setObj = {}) => {
      const queryParams = create_qparams()
      adjust_qparams_for_selection(
        page_type,
        queryParams,
        'removedFilter',
        removedFilter_types.all
      )
      unset(page_type, queryParams, filterNames)
      for (const [globalVarName, value] of Object.entries(setObj)) {
        adjust_qparams_for_selection(
          page_type,
          queryParams,
          globalVarName,
          value
        )
      }
      return updateURLandState(queryParams, page_type)
    },

    accountFilterOrSortIsSet: () => {
      const s = getStore().state
      if (s.localSort.startsWith('account_')) return true
      for (const base of Object.keys(urlParamKeys_account_max_min_base)) {
        if (s[base + MIN] !== '' || s[base + MAX] !== '') return true
      }
      return false
    },

    accountMetaQueryParamIsSet: () => {
      const qparams = create_qparams()
      for (const base of Object.values(urlParamKeys_account_max_min_base)) {
        if (qparams.has(base + MIN) || qparams.has(base + MAX)) return true
      }
      return false
    },

    getState: () => getStore().state,

    returnError: async (stateObj = {}) => [false, stateObj],
    returnSuccess: async (stateObj = {}) => [true, stateObj],

    setSuccess: (other = {}) => mergeState({ loading: false, ...other }),

    setError: (other = {}) =>
      mergeState({ loading: false, error: true, ...other }),

    setLoading: (other = {}) => mergeState({ ...loadingVars, ...other }),
  }
})

// The pages about a subreddit lead to each other, and the next one takes the
// place of the last without a reload
const PAGES_THAT_START_OVER = [
  'subreddit_posts',
  'subreddit_comments',
  'aggregations',
]
export const startsOver = (page_type: string) =>
  PAGES_THAT_START_OVER.includes(page_type)

// The store as the loading of one page sees it. An answer that comes in once
// another page has taken its place changes nothing there.
export const getStoreOfPage = (page: string): GlobalStore => {
  const store = useGlobalStore.getState()
  const isStored = () => store.getState().storedPage === page
  const whileStored =
    (write: (values?: Partial<GlobalState>) => Promise<void>) =>
    (values?: Partial<GlobalState>) =>
      isStored() ? write(values) : Promise.resolve()
  let last = store.getState()
  return {
    ...store,
    getState: () => {
      if (isStored()) {
        last = store.getState()
      }
      return last
    },
    setState: whileStored(store.setState),
    setSuccess: whileStored(store.setSuccess),
    setError: whileStored(store.setError),
    setLoading: whileStored(store.setLoading),
  }
}
