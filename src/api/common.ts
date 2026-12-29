import Bottleneck from 'bottleneck'
import { get, put, getNow, paramString } from 'utils'
import { redditFetch } from 'api/reddit/jsonp'

declare const REVEDDIT_FLASK_HOST_SHORT: string

import {
  getModlogsPosts,
  getModlogsComments,
  fetchRatelimitHeaders,
} from 'api/reddit'
import { getUmodlogsPosts, getUmodlogsComments } from 'api/reveddit'

const FETCH_CACHE = 'FETCH_CACHE'
const MAX_URLS_IN_CACHE = 30
// {
//   url: {
//     data: ... ,
//     updated: ... ,
//   }
// }
// onRead runs when Reddit answers, not when a kept copy stands in
export const fetchWithCache = async (url, options, age, onRead = () => {}) => {
  const url_cache = get(FETCH_CACHE, {})[url] || {}
  const now = getNow()
  // only fetch data if it's older than age seconds
  if (!url_cache?.updated || now - url_cache.updated > age) {
    url_cache.data = await redditFetch(url, options)
      .then(response => {
        if (!response.ok) {
          // return stale data (or undefined) if fetch fails
          return url_cache.data
        }
        return response.json().then(json => {
          onRead()
          return json
        })
      })
      .catch(() => {
        return url_cache.data
      })
    if (url_cache.data) {
      url_cache.updated = now
      // get() again to reduce overwrites caused by simultaneous fetch. Seems to work.
      // Could guarantee no issue by storing data in separate keys, and
      // tracking & deleting old items by using a common key prefix.
      // Keep the newest copies, this one among them.
      const newest = Object.entries(get(FETCH_CACHE, {}))
        .filter(([key]) => key !== url)
        .sort(
          ([_akey, a]: [string, any], [_bkey, b]: [string, any]) =>
            (b?.updated || 0) - (a?.updated || 0)
        )
        .slice(0, MAX_URLS_IN_CACHE - 1)
      try {
        put(FETCH_CACHE, Object.fromEntries([...newest, [url, url_cache]]))
      } catch {
        // localStorage is full: the page still gets the read
      }
    }
  }
  return url_cache.data || {}
}

const reservoir = 100

export const redditLimiter = new Bottleneck({
  reservoir, // requests per minute, increased b/c each user has own api key
  reservoirRefreshAmount: reservoir,
  reservoirRefreshInterval: 60 * 1000, // ms, must be divisible by 250
  maxConcurrent: 30,
})
const wait = ms => new Promise((resolve, _reject) => setTimeout(resolve, ms))
redditLimiter.on('depleted', empty => {
  fetchRatelimitHeaders().then(({ reset, used, remaining }) => {
    if (!empty && reset) {
      if (remaining > 0) {
        return redditLimiter.updateSettings({ reservoir: remaining })
      } else {
        console.log('Waiting for rate limit to reset,', reset, 'seconds.')
        return wait(reset * 1000).then(() => {
          const newReservoir = used + remaining - 10
          console.log('Updating reservoir', newReservoir)
          return redditLimiter.updateSettings({ reservoir: newReservoir })
        })
      }
    }
    return undefined
  })
})

export const pushshiftLimiter = new Bottleneck({
  reservoir: 1, // 1 request per 1.5 seconds. pushshift allows ??
  reservoirRefreshAmount: 1,
  reservoirRefreshInterval: 1500, // ms, must be divisible by 250
  maxConcurrent: 1,
  minTime: 1000, // How long to wait after launching a job before launching another one.
  // PREVIOUS setup before api delays began @ end of 2022
  // reservoir: 5, // 5 requests per 7 seconds. pushshift allows 60 per minute
  // reservoirRefreshAmount: 5,
  // reservoirRefreshInterval: 7 * 1000, // ms, must be divisible by 250
  // maxConcurrent: 4,
})

export const mapRedditObj = (map, obj, key = 'name') => (
  (map[obj.data[key]] = obj.data),
  map
)

export const getModeratorsPostProcess = results => {
  if (results.reason === 'quarantined') {
    throw results
  }
  if (results.data) {
    return results.data.children.reduce(
      (map, obj) => ((map[obj.name] = true), map),
      {}
    )
  } else {
    return results
  }
}

// What went wrong at this site's own server, rather than at Reddit
const OWN_SERVER = 'Reveddit error'

export const NO_BOT_CHECK = `${OWN_SERVER}: no answer from the check for bots`

export const isOwnServerError = (message = '') => message.startsWith(OWN_SERVER)

export const revedditErrorHandler = e => {
  throw new Error(`${OWN_SERVER}: ${e}`)
}

// cf cache is 2 hours, make the period longer than that
const period_in_minutes = 300
const period_in_seconds = period_in_minutes * 60
// increment the count every `seconds_until_increment` seconds
const DEFAULT_SECONDS_UNTIL_INCREMENT = 60
const offset = new Date().getTimezoneOffset() * 60 * 1000

export const getCount = (
  seconds_until_increment = DEFAULT_SECONDS_UNTIL_INCREMENT
) => {
  const date = new Date()
  //normalize hours across timezones
  date.setTime(date.getTime() + offset)
  const seconds_since_day_began =
    date.getHours() * 60 * 60 + date.getMinutes() * 60 + date.getSeconds()
  const seconds_since_beginning_of_current_period =
    seconds_since_day_began -
    Math.floor(seconds_since_day_began / period_in_seconds) * period_in_seconds
  const count_within_period = Math.floor(
    seconds_since_beginning_of_current_period / seconds_until_increment
  )
  return 'mxc' + count_within_period.toString(36)
}

export const fetchWithTimeout = async (
  resource: RequestInfo | URL,
  options: RequestInit & { timeout?: number } = {}
) => {
  const { timeout = 8000 } = options
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  const response = await fetch(resource, {
    ...options,
    signal: controller.signal,
  })
  clearTimeout(id)

  return response
}

export const flaskQuery = ({
  path,
  params = {},
  host = REVEDDIT_FLASK_HOST_SHORT,
  options,
}: {
  path: string
  params?: Record<string, any>
  host?: string
  options?: RequestInit & { timeout?: number }
}) => {
  const param_str =
    params && Object.keys(params).length ? '?' + paramString(params) : ''
  const url = host + path + param_str
  return fetchWithTimeout(url, options)
    .then(response => response.json())
    .catch(revedditErrorHandler)
}

const MODLOGS_SUBREDDITS = 'modlogs-subreddits'
export const U_PUBLICMODLOGS_CODE = 'pml'
export const U_MODLOGS_CODE = 'ml'
export const ALL_MODLOGS_CODES = [U_PUBLICMODLOGS_CODE, U_MODLOGS_CODE]

export const subredditHasModlogs = async (subreddit, type) => {
  if (!ALL_MODLOGS_CODES.includes(type)) {
    console.error('bad modlogs code', type)
    return false
  }
  const modlogs = await getAllSubredditsWithModlogs()
  return modlogs[subreddit.toLowerCase()]?.[type]
}

// How a subreddit publishes its moderators' log: where this site can read it,
// through u/modlogs, whose site no longer answers, or not at all. Whether the
// first kind is gone since, only Reddit's answer for the log says.
export type PublicLogKind = 'read' | 'elsewhere' | 'none' | 'gone'

// Why there is no log: Reddit says that it isn't there
export const NO_LOG = 'no_log'

// null: there is no list
const getKindIn = (subreddits, subreddit): PublicLogKind | null => {
  if (!Object.keys(subreddits || {}).length) {
    return null
  }
  const codes = subreddits[subreddit.toLowerCase()] || {}
  if (codes[U_PUBLICMODLOGS_CODE]) {
    return 'read'
  }
  return codes[U_MODLOGS_CODE] ? 'elsewhere' : 'none'
}

export const getPublicLogKind = async (subreddit): Promise<PublicLogKind> =>
  getKindIn(await getAllSubredditsWithModlogs(), subreddit) ||
  revedditErrorHandler("the list of public moderators' logs didn't load")

// The same by the list this browser has, however old that is
export const getKeptLogKind = (subreddit): PublicLogKind | null =>
  getKindIn(get(MODLOGS_SUBREDDITS, {})?.data, subreddit)

export const getAllSubredditsWithModlogs = async () => {
  let modlogsStorage = get(MODLOGS_SUBREDDITS, { data: {} })
  const now = getNow()
  // only fetch modlogs-subreddits data if it's older than 10 minutes
  if (
    !modlogsStorage ||
    !modlogsStorage.updated ||
    now - modlogsStorage.updated > 60 * 10
  ) {
    const data = await flaskQuery({
      path: 'modlogs-subreddits/',
      params: { c: getCount() },
    }).catch(() => undefined)
    if (data) {
      modlogsStorage = { data, updated: now }
      put(MODLOGS_SUBREDDITS, modlogsStorage)
    }
  }
  return modlogsStorage.data
}

export const getModlogsPromises = async (subreddit, type = 'comments') => {
  await getAllSubredditsWithModlogs() // cache the result prior to two function calls below. Saves 1 duplicate query
  if (type === 'comments') {
    return [
      getModlogsComments({ subreddit, limit: 100, mustAnswer: true }),
      getUmodlogsComments(subreddit),
    ]
  } else {
    return [
      getModlogsPosts({ subreddit, mustAnswer: true }),
      getUmodlogsPosts(subreddit),
    ]
  }
}
