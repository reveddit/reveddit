import {
  chunk,
  promiseDelay,
  getRandomInt,
  paramString,
  getCustomClientID,
} from 'utils'
import { getAuth, customKeyMintFailed } from './auth'
import { redditFetch } from './jsonp'
import { bridgeFetch } from './bridge'
import {
  mapRedditObj,
  NO_LOG,
  subredditHasModlogs,
  U_PUBLICMODLOGS_CODE,
  fetchWithCache,
  redditLimiter,
} from 'api/common'
import { getModerators } from 'api/reveddit'

const https = 'https://'
export const oauth_reddit = https + 'oauth.reddit.com/'
export const www_reddit = https + 'www.reddit.com'
export const www_reddit_slash = www_reddit + '/'
export const old_reddit = https + 'old.reddit.com'

const u_publicmodlogs_feed = '7e9b27126097f51ae6c9cd5b049af34891da6ba6'
const numRequestsBeforeWait = 100
const waitInterval = 5000
const maxNumItems = 100
const commentSortOptions = ['confidence', 'new', 'controversial', 'old', 'qa']
const MIN_COMMENT_KARMA = 1000

const errorHandler = e => {
  throw new Error(`Could not connect to Reddit: ${e}`)
}

export const getComments = ({ objects = undefined, ids = [] }) => {
  const full_ids = getFullIDsForObjects(objects, ids, 't1_')
  return getItems({ ids: full_ids, key: 'id' })
}

export const getPosts = ({ objects = undefined, ids = [] }) => {
  const full_ids = getFullIDsForObjects(objects, ids, 't3_')
  return getItems({ ids: full_ids, key: 'id' }).then(posts => {
    for (const p of Object.values(posts) as any[]) {
      p.url = p.url || ''
      p.domain = p.domain || ''
    }
    return posts
  })
}

export const getModeratedSubreddits = async user => {
  const host = www_reddit_slash
  const url = host + `user/${user}/moderated_subreddits/.json`
  const auth = await getAuth(host)
  return fetchWithCache(url, auth, 60 * 30).then(results => {
    return (results.data || []).reduce(
      (map, obj) => ((map[obj.sr.toLowerCase()] = true), map),
      { ['u_' + user]: true }
    )
  })
}

const userAboutUrl = user => www_reddit_slash + `user/${user}/about/.json`

// The page's own read of each account's about, by the account's key below
const pageAbouts = new Map<string, Promise<any>>()

export const getUserAbout = user => {
  const about = getAuth(www_reddit_slash)
    .then(auth =>
      fetchWithCache(userAboutUrl(user), auth, 60 * 60 * 24, () =>
        markServed(user)
      )
    )
    .then(data => data.data)
  pageAbouts.set(accountKey(user), about)
  return about
}

// When Reddit last served each account's list or about to this page. A read
// that fails minutes after that says more about the read than about the
// account, so queryUserPage doesn't check whether the account is gone then.
// Names are kept lowercased and as strings: thread pages pass an all-digit
// name as a number (ifNumParseInt).
const servedAt = new Map<string, number>()
const SERVED_RECENTLY_MS = 10 * 60 * 1000
const isRecent = (at = -Infinity) => Date.now() - at < SERVED_RECENTLY_MS
const accountKey = user => String(user).toLowerCase()
const markServed = user => servedAt.set(accountKey(user), Date.now())

// An account's about as Reddit serves it now, or null when the read fails.
// getUserAbout can't say: it keeps the about for a day, and hands back that
// copy when a read fails, so an account seen healthy then still looks healthy
// once it's shadowbanned or deleted.
const getUserAboutNow = async user => {
  const auth = await getAuth(www_reddit_slash)
  return redditFetch(userAboutUrl(user), auth)
    .then(response => (response.ok ? response.json() : null))
    .then(results => {
      const about = results?.data ?? null
      if (about) {
        markServed(user)
      }
      return about
    })
    .catch(() => null)
}

// Whether Reddit serves an account's about, once it has answered 404 for the
// account's list. The page asks for the about along with the list (user.ts), and
// gets nothing only if Reddit refused it just now. Anything else can be the copy
// from an earlier visit.
const servesAbout = async user => {
  const asked = pageAbouts.get(accountKey(user))
  const isRefused = asked && !(await asked.catch(() => null))
  return (
    !isRefused &&
    (isRecent(servedAt.get(accountKey(user))) ||
      Boolean(await getUserAboutNow(user)))
  )
}

// Whether Reddit serves each kind of list to anyone, in the way that it answered
// 404: as data, or as the web page that the extension reads where Reddit refuses
// the data. Once Reddit closes an address, it can answer 404 there for everyone,
// as it does for its RSS feeds since November 2026. Any account's list says that
// it hasn't, and without one, that of Reddit's own account, which is always
// there. The page asks for that one once, unless no answer came.
const servedWays = new Set<string>()
const getWay = (kind: string, fromPages: boolean) =>
  `${kind} ${fromPages ? 'page' : 'data'}`
const kindChecks = new Map<string, Promise<void>>()
const servesKind = async (kind: string, fromPages: boolean) => {
  const way = getWay(kind, fromPages)
  if (!servedWays.has(way)) {
    if (!kindChecks.has(kind)) {
      kindChecks.set(kind, checkKind(kind))
    }
    await kindChecks.get(kind)
  }
  return servedWays.has(way)
}

const checkKind = (kind: string) => {
  const url = www_reddit_slash + `user/reddit/${kind}.json?limit=1`
  return getAuth(www_reddit_slash)
    .then(auth => fetchJson(url, auth))
    .then(({ json, fromPages }) => {
      if (json.data?.children) {
        servedWays.add(getWay(kind, fromPages))
      }
    })
    .catch(error => {
      if (!error?.status) {
        kindChecks.delete(kind)
      }
    })
}

// A subreddit's page and its history both go by this, and one can take the
// other's place without a reload, so Reddit is asked once
const subredditAbouts = new Map<string, Promise<any>>()
export const getSubredditAbout = (subreddit: string) => {
  const name = subreddit.toLowerCase()
  if (!subredditAbouts.has(name)) {
    subredditAbouts.set(name, askSubredditAbout(name))
  }
  return subredditAbouts.get(name)
}

const askSubredditAbout = (subreddit: string) => {
  const host = getHost()
  const url = host + `r/${subreddit}/about/.json`
  return (
    getAuth()
      .then(auth => redditFetch(url, auth))
      .then(response => response.json())
      // Reddit's answer to a refusal, or only its status: the extension passes
      // on no more than that, except for a subreddit that is for members only
      .catch(({ status, data }) => data || (status ? { error: status } : {}))
      .then(results => {
        if (results.reason === 'quarantined') {
          throw results
        }
        return results.data || results
      })
  )
}

export const getPostsForURLs = async (urls, auth = null) => {
  const results = {}
  if (!auth) {
    auth = await getAuth()
  }
  return groupRequests(getPostsByURL, urls, [auth, results], 1)
    .then(_res => results)
    .catch(errorHandler)
}

const getPostsByURL = (urlParam, auth = null, results) => {
  const params = { url: encodeURIComponent(urlParam), raw_json: 1, limit: 100 }
  const url = oauth_reddit + 'api/info' + '?' + paramString(params)
  return query(url, auth, 'id', results).catch(errorHandler)
}

const getFullIDsForObjects = (objects, ids, prefix) => {
  let full_ids: string[]
  if (typeof objects === 'object') {
    if (Array.isArray(objects)) {
      full_ids = objects.map(o => prefix + o.id)
    } else {
      full_ids = (Object.values(objects) as any[]).map(o => prefix + o.id)
    }
  } else {
    full_ids = ids.map(id => prefix + id)
  }
  return full_ids
}

export const getItems = async ({ ids, key = 'name' }) => {
  const results = {}
  if (!ids.length) {
    return results
  }
  const host = getHost()
  await getAuth()
  return groupRequests(queryByID, ids, [key, results, host], maxNumItems).then(
    () => {
      return results
    }
  )
}

const groupRequests = async (func, items, params, localMaxNumItems) => {
  const promises = []
  let i = 0
  for (let items_chunk of chunk(items, localMaxNumItems)) {
    if (i > 0 && i % numRequestsBeforeWait === 0) {
      await promiseDelay(waitInterval)
    }
    if (localMaxNumItems == 1) {
      items_chunk = items_chunk[0]
    }
    promises.push(func(items_chunk, ...params))
    i += 1
  }
  return Promise.all(promises)
}

// subreddit: the thread's, where the page knows it
export const getPostWithComments = ({
  threadID,
  subreddit = '',
  commentID: comment = undefined,
  context = 0,
  sort = 'old',
  limit = 500,
}) => {
  const params: Record<string, any> = {
    limit,
    sort,
    depth: 10,
    threaded: false,
    showmore: true,
    ...(comment && { comment }),
    ...(context && { context }),
  }
  const host = getHost()
  const url = host + `comments/${threadID}.json` + '?' + paramString(params)
  return getAuth(host)
    .then(auth => fetchJson(url, auth, { subreddit }))
    .then(({ json: results, fromPages }) => {
      if (!Array.isArray(results)) {
        throw results
      }
      const post = results[0].data.children[0].data
      post.url = post.url || ''
      post.domain = post.domain || ''
      const items = results[1].data.children
      const comments = {},
        moreComments = {},
        moreCommentIDs = {}
      // how many comments Reddit says it left out
      let numLeftOut = 0
      let oldestComment: any = {}
      items.forEach(item => {
        const itemData = item.data
        if (item.kind === 't1') {
          comments[itemData.id] = itemData
          oldestComment = get_by_op_on_created_utc('<', itemData, oldestComment)
          //newestComment = get_by_op_on_created_utc('>', itemData, newestComment)
        } else if (item.kind === 'more') {
          // NOTE: This object is also used to make "continue this thread" links, per reddit.com/54qknz
          //       Those instances have itemData.count == 0
          moreComments[itemData.parent_id] = true
          numLeftOut += itemData.count || 0
          item?.data?.children?.forEach(id => (moreCommentIDs[id] = 1))
        }
      })
      return {
        post,
        comments,
        moreComments,
        moreCommentIDs,
        numLeftOut,
        oldestComment,
        //newestComment, // not currently used
        // Reddit's web page gives up to 100 comments, however many are asked for
        fromPages,
      }
    })
}

const operators = {
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
}

// compareComment < varComment, or compareComment > varComment
const get_by_op_on_created_utc = (op, compareComment, varComment) => {
  if (
    !varComment.created_utc ||
    operators[op](compareComment.created_utc, varComment.created_utc)
  ) {
    return compareComment
  }
  return varComment
}

export const OVERVIEW = 'overview',
  SUBMITTED = 'submitted',
  COMMENTS = 'comments',
  GILDED = 'gilded'
// when kind = 'posts', page redirects via src/index.js
const kinds = {
  c: COMMENTS,
  s: SUBMITTED,
  g: GILDED,
  o: OVERVIEW,
  [COMMENTS]: COMMENTS,
  [SUBMITTED]: SUBMITTED,
  [GILDED]: GILDED,
  [OVERVIEW]: OVERVIEW,
  '': '',
  null: '',
  undefined: '',
}
export const kindsReverse = {
  [COMMENTS]: 'c',
  [SUBMITTED]: 's',
  [GILDED]: 'g',
  [OVERVIEW]: 'o',
  c: 'c',
  s: 's',
  g: 'g',
  o: 'o',
  '': '',
}

const getHost = () => {
  // Reddit deleted Reveddit's API apps in 2026: no token for oauth.reddit.com.
  // All requests go to www.reddit.com over JSONP (jsonp.ts), unless the user
  // supplied an API key in Settings: then to oauth.reddit.com until Reddit
  // refuses the key's mint or a read with it, and not while the key rests
  // after a network error (redditFetch).
  if (!getCustomClientID() || customKeyMintFailed()) {
    return www_reddit_slash
  }
  return oauth_reddit
}

export const EmptyUserPageResult = { items: [], after: null }

// What a page of a user's list holds, or the error Reddit sent in its place
const readUserPage = (json, user) => {
  if (json.data?.children) {
    markServed(user)
    return {
      items: json.data.children.map(item => item.data),
      after: json.data.after,
    }
  }
  const empty: Record<string, any> = { ...EmptyUserPageResult }
  if ('message' in json && 'error' in json) {
    empty.message = json.message
    empty.error = json.error
  }
  return empty
}

// asOwner: 'first' for the first page of the visitor's own list, 'only' for a
// page that must come the same way or not at all.
// saysIfGone: whether to find out if the account is gone, once Reddit answers 404
// for the list. That can take two requests more.
export const queryUserPage = async ({
  user,
  kind,
  sort = '',
  before = '',
  after = '',
  t = '',
  limit = 100,
  asOwner = '' as '' | 'first' | 'only',
  saysIfGone = true,
}) => {
  const params: Record<string, any> = {
    ...(sort && { sort }),
    ...(limit && { limit }),
    ...(t && { t }),
    ...(after && { after }),
    ...(before && { before }),
  }
  const path = `user/${user}/${kinds[kind]}.json` + '?' + paramString(params)
  // Only the extension sees which of one's own comments were removed. A key
  // reads the list as anyone else gets it, and so does JSONP.
  if (asOwner) {
    try {
      const response = await bridgeFetch(www_reddit_slash + path, {
        asOwner: true,
      })
      const page = readUserPage(await response.json(), user)
      if (!page.error || asOwner === 'only') {
        return { ...page, asOwner: true }
      }
    } catch (e: any) {
      if (asOwner === 'only') {
        return e
      }
    }
  }
  const host = getHost()
  const auth: any = await getAuth(host)
  try {
    const { json, fromPages } = await fetchJson(host + path, auth)
    // a key's answer says nothing of the public transports
    if (json.data?.children && host === www_reddit_slash) {
      servedWays.add(getWay(kinds[kind], fromPages))
    }
    return readUserPage(json, user)
  } catch (e: any) {
    // Only a failure of the public transports gets here. redditFetch sends a
    // read to them when the key is refused, resting, or fails on the network.
    // So the check below reads over them too, with a key or without one,
    // whatever the key's rest says by now.
    // An account is gone (deleted, shadowbanned or never there) when Reddit
    // answers 404 for its list, which the extension passes on and JSONP hides,
    // and serves no about for it either, but gives others their lists. It needs
    // no other list where its web page answers 404 as well as its data, which the
    // extension says (gone).
    // Its owner gets the list even while others don't, so for them a 404 says
    // nothing about the account.
    const isGone =
      e?.status === 404 &&
      !asOwner &&
      saysIfGone &&
      !(await servesAbout(user)) &&
      (e.gone || (await servesKind(kinds[kind], Boolean(e.fromPages))))
    return isGone
      ? { ...EmptyUserPageResult, error: 404, message: 'Not Found' }
      : e
  }
}

export const usernameAvailable = user => {
  const params = { user: user, raw_json: 1 }
  const url =
    oauth_reddit + 'api/username_available' + '?' + paramString(params)
  return (
    getAuth()
      .then(auth => redditFetch(url, auth))
      .then(response => response.json())
      // not JSONP-able; null = indeterminate (vs. true/false from the API)
      .catch(() => null)
  )
}

const queryByID = async (
  ids,
  key = 'name',
  results = {},
  host = oauth_reddit
) => {
  const params: Record<string, any> = { id: ids.join(), raw_json: 1 }
  const auth = await getAuth(host)
  let path = 'api/info'
  if (host === www_reddit_slash) {
    path += '.json'
  }
  // a refused key's read goes to the public transports in redditFetch
  const url = host + path + '?' + paramString(params)
  return redditLimiter
    .schedule(() => query(url, auth, key, results))
    .catch(errorHandler)
}

const getNumberFromHeader = (response, header) =>
  Number(response?.headers?.get(header))
export const fetchRatelimitHeaders = async () => {
  // JSONP responses expose no headers; without a working user API key, report
  // a fixed budget so redditLimiter's depleted handler just waits for its
  // refresh
  if (!getCustomClientID() || customKeyMintFailed()) {
    return { reset: 600, used: 0, remaining: 100 }
  }
  const auth = await getAuth()
  // that getAuth may have just discovered the key is dead
  if (customKeyMintFailed()) {
    return { reset: 600, used: 0, remaining: 100 }
  }
  try {
    const response = await fetch(oauth_reddit, auth)
    const reset = getNumberFromHeader(response, 'X-Ratelimit-Reset')
    const remaining = getNumberFromHeader(response, 'X-Ratelimit-Remaining')
    const used = getNumberFromHeader(response, 'X-Ratelimit-Used')
    // a refusal's headers would hold back reads that no longer use the key
    if (reset && response.status !== 401 && response.status !== 403) {
      return { reset, remaining, used }
    }
  } catch {
    // opaque CORS failure; fall through to the fixed budget
  }
  return { reset: 600, used: 0, remaining: 100 }
}

const fetchJson = async (url, init: any = {}, hints = {}) => {
  if (getCustomClientID() || url.startsWith(www_reddit_slash)) {
    init.cache = 'reload'
  }
  const response = await redditFetch(url, init, hints)
  let json
  try {
    json = await response.json()
  } catch (e) {
    console.error('fetchJson:', e)
  }
  return { json: json || {}, fromPages: Boolean(response.fromPages) }
}
const fetchJsonAndValidate = async (url, init: any = {}) =>
  (await fetchJson(url, init)).json

const query = async (url, auth, key, results = {}) => {
  return fetchJsonAndValidate(url, auth).then(json =>
    json.data.children.reduce(
      (map, obj) => mapRedditObj(map, obj, key),
      results
    )
  )
}

// Results must include a post w/created_utc less than encompass_created_utc
// reference on async recursion w/promises: https://blog.scottlogic.com/2017/09/14/asynchronous-recursion.html#asynchronous-recursion-with-promises
export const querySubredditPageUntil = (
  subreddit,
  encompass_created_utc,
  after = ''
) => {
  return querySubredditPage({ subreddit, sort: 'new', after }).then(data => {
    if (
      data.posts.slice(-1)[0].created_utc > encompass_created_utc &&
      data.after
    ) {
      return querySubredditPageUntil(
        subreddit,
        encompass_created_utc,
        data.after
      ).then(nextData => data.posts.concat(nextData))
    } else {
      return data.posts
    }
  })
}

export const querySubredditPage = async ({
  subreddit,
  sort,
  after = '',
  t = '',
}) => {
  const host = getHost()
  const params = {
    ...(after && { after }),
    ...(t && { t }),
    limit: 100,
    raw_json: 1,
  }
  const url = host + `r/${subreddit}/${sort}.json` + '?' + paramString(params)
  const auth = await getAuth(host)
  return redditFetch(url, auth)
    .then(response => response.json())
    .then(results => {
      if (results.data) {
        return {
          posts: results.data.children.map(post => post.data),
          after: results.data.after,
        }
      }
      // a quarantined or banned subreddit: no listing
      return undefined
    })
    .catch(errorHandler)
}

export const querySearch = ({ selftexts = [], urls = [] }) => {
  const params = { q: '', sort: 'new', limit: 100, t: 'all' }
  if (selftexts.length) {
    params.q += encodeURIComponent(
      selftexts.map(x => `selftext:"${x}"`).join(' OR ')
    )
  }
  if (urls.length) {
    params.q += encodeURIComponent(urls.map(x => `url:"${x}"`).join(' OR '))
  }
  const url = oauth_reddit + 'search/.json' + '?' + paramString(params)
  return getAuth()
    .then(auth => redditFetch(url, auth))
    .then(response => response.json())
    .then(json =>
      json.data.children.reduce((map, obj) => mapRedditObj(map, obj, 'id'), {})
    )
}

const NUM_TOP_POSTS_TO_CONSIDER = 10
export const randomRedditor = async (subreddit = 'all') => {
  const mods_promise =
    subreddit === 'all' ? Promise.resolve({}) : getModerators(subreddit)
  return querySubredditPage({ subreddit, sort: 'top', t: 'month' }).then(
    data => {
      const posts_with_most_comments = data.posts
        .sort((a, b) => b.num_comments - a.num_comments)
        .slice(0, NUM_TOP_POSTS_TO_CONSIDER)
      const post =
        posts_with_most_comments[getRandomInt(posts_with_most_comments.length)]
      return selectRandomCommenter(
        post,
        commentSortOptions[getRandomInt(commentSortOptions.length)],
        mods_promise
      )
    }
  )
}

const NUM_AUTHORS_WHEN_COMMENT_KARMA_IS_LOW = 20
export const selectRandomCommenter = async (
  post,
  sort = 'new',
  mods_promise
) => {
  const host = getHost()
  const params = {
    sort,
    limit: 200,
  }
  const url =
    host +
    `r/${post.subreddit}/comments/${post.id}.json` +
    '?' +
    paramString(params)
  const auth = await getAuth(host)
  return redditFetch(url, auth)
    .then(response => response.json())
    .then(result => result[1].data.children)
    .then(traverseComments_collectAuthors)
    .then(async authors => {
      // user_data_by_account_ids is not JSONP-able; on failure fall back to
      // the author names already collected from the thread
      const authorInfo = await getAuthorInfo(Object.keys(authors)).catch(
        () => ({})
      )
      const mods = await Promise.resolve(mods_promise)
      const authorsWithoutMods = (Object.values(authorInfo) as any[]).filter(
        x => !mods[x.name]
      )
      let authors_with_most_comment_karma = authorsWithoutMods.filter(
        x => x.comment_karma >= MIN_COMMENT_KARMA
      )
      if (authors_with_most_comment_karma.length < 5) {
        authors_with_most_comment_karma = authorsWithoutMods
          .sort((a: any, b: any) => b.comment_karma - a.comment_karma)
          .slice(0, NUM_AUTHORS_WHEN_COMMENT_KARMA_IS_LOW)
      }
      if (!authors_with_most_comment_karma.length) {
        const names = (Object.values(authors) as string[]).filter(
          name => !mods[name]
        )
        return names[getRandomInt(names.length)]
      }
      const author =
        authors_with_most_comment_karma[
          getRandomInt(authors_with_most_comment_karma.length)
        ]
      return author.name
    })
}

const traverseComments_collectAuthors = (comments, authors = {}) => {
  comments.forEach(child => {
    const c = child.data
    if (c && c.author_fullname && !c.distinguished) {
      authors[c.author_fullname] = c.author
    }
    if (
      c.replies &&
      typeof c.replies === 'object' &&
      c.replies.kind === 'Listing' &&
      c.replies.data.children
    ) {
      traverseComments_collectAuthors(c.replies.data.children, authors)
    }
  })
  return authors
}

export const getAuthorInfo = (ids, results = {}) => {
  const url =
    oauth_reddit + `api/user_data_by_account_ids.json?ids=${ids.join(',')}`

  return getAuth()
    .then(auth => redditFetch(url, auth))
    .then(result => result.json())
    .then(data => {
      Object.assign(results, data)
      return data
    })
}

export const getAuthorInfoByName = ids => {
  const results: Record<string, any> = {}
  return (
    groupRequests(getAuthorInfo, ids, [results], 200)
      .then(() => {
        const authors: Record<string, any> = {}
        if (!('error' in results) || !('message' in results)) {
          ;(Object.values(results) as any[]).forEach(obj => {
            obj.combined_karma = obj.link_karma + obj.comment_karma
            authors[obj.name] = obj
          })
        }
        return {
          authors,
          author_fullnames: results,
        }
      })
      // author meta comes from user_data_by_account_ids, which is not
      // JSONP-able; pages render without karma/admin info rather than failing
      .catch(() => ({ authors: {}, author_fullnames: {} }))
  )
}

// A list of a subreddit's log, or only the status Reddit refused it with
const getLogListing = (url, auth) =>
  redditFetch(url, auth)
    .then(response =>
      response.ok ? response.json() : { error: response.status }
    )
    .catch(({ status }) => (status ? { error: status } : {}))

const getModlogsItems = async ({
  subreddit,
  itemType,
  limit = 100,
  link_id,
  // a list that starts from the log can't do without it
  mustAnswer = false,
}) => {
  const hasModlogs = await subredditHasModlogs(subreddit, U_PUBLICMODLOGS_CODE)
  if (!hasModlogs) {
    return {}
  }
  const approved = link_id && itemType == 'link' ? '&type=approvelink' : ''
  const remove = '&type=remove' + itemType
  const spam = '&type=spam' + itemType

  let auth = {}
  const urls = []
  const _subreddit_lower = subreddit.toLowerCase()
  const params = `?feed=${u_publicmodlogs_feed}&user=publicmodlogs`
  const baseUrl = oauth_reddit + `r/${subreddit}/about/log/.json${params}`
  const spamParams = `${params}&only=links&limit=50`
  const spamUrl = oauth_reddit + `r/${subreddit}/about/spam/.json${spamParams}`
  auth = await getAuth()
  urls.push(
    ...[
      spamUrl,
      baseUrl + remove + `&limit=${limit}`,
      baseUrl + spam + '&limit=50',
    ]
  )
  if (approved) {
    urls.push(baseUrl + approved + '&limit=50')
  }
  const promises = urls.map(u => getLogListing(u, auth))
  return Promise.all(promises).then(listings => {
    // few give access to their list of spam, the first of these
    const [, log] = listings
    if (mustAnswer && !log?.data) {
      throw Object.assign(
        new Error("Could not connect to Reddit: the moderators' log"),
        log?.error === 404 && { reason: NO_LOG }
      )
    }
    return postProcessModlogsListings(listings, link_id)
  })
}

export const getModlogsPosts = ({
  subreddit,
  limit = 100,
  link_id = undefined,
  mustAnswer = false,
}) => {
  return getModlogsItems({
    subreddit,
    itemType: 'link',
    limit,
    link_id,
    mustAnswer,
  })
}

export const getModlogsComments = ({
  subreddit,
  limit = 500,
  link_id = undefined,
  mustAnswer = false,
}) => {
  return getModlogsItems({
    subreddit,
    itemType: 'comment',
    limit,
    link_id,
    mustAnswer,
  })
}

const postProcessModlogsListings = (listings, link_id = '') => {
  const items = {}
  for (const listing of listings) {
    if (listing && listing.data) {
      postProcessModlogsList(listing.data.children, link_id, items)
    }
  }
  return items
}

//input: list, link_id
//output: items
const postProcessModlogsList = (list, link_id = '', items = {}) => {
  for (const item of list) {
    let data = item // coronavirus log items have no 'data' item -> that service is down now, but keep this just in case
    if (item.data) {
      data = item.data
    }
    data.target_permalink = (data.target_permalink || data.permalink).replace(
      /^https?:\/\/[^/]*/,
      ''
    )
    data.link_id = 't3_' + data.target_permalink.split('/')[4]
    if (link_id && data.link_id !== 't3_' + link_id) {
      continue
    }
    data.id = (data.target_fullname || data.name).slice(3)
    data.log_source = 'u_publicmodlogs'
    items[data.id] = data
  }
  return items
}

export const getSticky = async (subreddit, num) => {
  const url = oauth_reddit + `r/${subreddit}/hot.json?limit=2`
  const auth = await getAuth()
  return getJson(url, auth, '')
    .then(data => {
      let count = 1,
        prevStickyPermalink
      for (const child of data.data.children) {
        if (child.data.stickied) {
          if (count == num) {
            return child.data.permalink
          }
          prevStickyPermalink = child.data.permalink
          count += 1
        }
      }
      return prevStickyPermalink
    })
    .catch(_error => '')
}

export const getJson = (url, options, valueOnError = {}) => {
  return redditFetch(url, options)
    .then(response => response.json())
    .catch(_error => {
      return valueOnError
    })
}
