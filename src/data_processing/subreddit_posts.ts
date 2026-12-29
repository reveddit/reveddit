import {
  getPostsBySubredditOrDomain as pushshiftGetPostsBySubredditOrDomain,
  PUSHSHIFT_MAX_COUNT_PER_QUERY,
} from 'api/pushshift'
import { getRemovedPostIDs } from 'api/removeddit'
import { getPosts as getRedditPosts } from 'api/reddit'
import { getModlogsPromises } from 'api/common'
import { postIsDeleted } from 'utils'
import { retrieveRedditPosts_and_combineWithPushshiftPosts } from 'data_processing/posts'
import {
  copyModlogItemsToArchiveItems,
  finishFromLog,
  getReason,
  lookUpSubreddit,
} from 'data_processing/comments'
import { getEntriesOfKind, getItemsFromLog } from 'data_processing/public_log'
import { PATHS_STR_SUB, sortCreatedAsc, markSelftextRemoved } from 'utils'

export const getRevdditPostsBySubreddit = async (
  subreddit,
  global,
  archive_times_promise
) => {
  const { n, before, before_id, after, frontPage, page } = global.getState()
  // /r/sub/new , /r/sub/controversial etc. are not implemented, so change path to indicate that
  if (
    window.location.pathname.match(
      new RegExp('^/[' + PATHS_STR_SUB + ']/([^/]*)/.+')
    )
  ) {
    window.history.replaceState(
      null,
      null,
      `/v/${subreddit}/` + window.location.search
    )
  }
  if (subreddit === 'all' || frontPage) {
    return getRemovedPostIDs(subreddit, page || 1)
      .then(ids => getRedditPosts({ ids }))
      .then(posts => {
        const posts_array = Object.values(posts) as any[]
        posts_array.forEach(post => {
          markSelftextRemoved(post)
          if (postIsDeleted(post)) {
            post.deleted = true
          } else {
            post.removed = true
          }
        })
        posts_array.sort(sortCreatedAsc)
        return global.returnSuccess({
          items: posts_array,
        })
      })
      .catch(global.returnError)
  } else {
    const { publicLog, subreddit_about_promise } = await lookUpSubreddit(
      subreddit,
      global
    )
    if (publicLog !== 'read') {
      return global.returnSuccess()
    }
    const modlogs_promises = await getModlogsPromises(subreddit, 'posts')
    await archive_times_promise
    const archiveTimes = global.getState().archiveTimes
    return finishFromLog(
      combinedGetPostsBySubredditOrDomain({
        global,
        subreddit,
        n,
        before,
        before_id,
        after,
        subreddit_about_promise,
        modlogs_promises,
        archiveTimes,
      }),
      global
    )
  }
}

export const combinedGetPostsBySubredditOrDomain = args => {
  return combinedGetItemsBySubredditOrDomain({
    ...args,
    kind: 't3',
    pushshiftQueryFn: pushshiftGetPostsBySubredditOrDomain,
    postProcessCombine_Fn: retrieveRedditPosts_and_combineWithPushshiftPosts,
    postProcessCombine_ItemsArgName: 'pushshiftPostsObj',
  })
}

const empty_arr_promise = Promise.resolve([])
const empty_obj_promise = Promise.resolve({})
const empty_modlogs_promises = [empty_obj_promise]

// If the log is refused as well, the page can say what Reddit answered for the
// subreddit itself
const getLogs = ({
  modlogs_promises = empty_modlogs_promises,
  subreddit_about_promise = empty_obj_promise,
}) =>
  Promise.all(modlogs_promises).catch(async error => {
    const about: Record<string, any> = await subreddit_about_promise
    throw Object.assign(
      error,
      about.error === 403 && { reason: getReason(about, {}) }
    )
  })

export const combinedGetItemsBySubredditOrDomain = args => {
  const {
    global,
    kind,
    subreddit,
    domain,
    n,
    before,
    before_id,
    after,
    numItemsQueried = 0,
    combinePromise = empty_arr_promise,
    subreddit_about_promise = empty_obj_promise,
    prev_last_id,
    pushshiftQueryFn,
    archiveTimes,
    postProcessCombine_Fn,
    postProcessCombine_Args: _postProcessCombine_Args,
    postProcessCombine_ItemsArgName,
  } = args
  const usingAfter = after && !before
  return pushshiftQueryFn({
    subreddit,
    domain,
    n,
    before,
    before_id,
    after,
    archiveTimes,
  })
    .catch(_error => {
      return []
    }) // if ps is down, can still return modlog results
    .then(pushshiftItemsUnfiltered => {
      // make sure previous promise completes b/c it sets state
      const newCombinePromise = combinePromise.then(() => {
        const { items, itemsLookup } = global.getState()
        let { oldestTimestamp, newestTimestamp } = global.getState()
        let foundStartingPoint = false
        let pushshiftItems = {}
        const pushshiftItemsAll = {}
        // this loop does duplicate checking b/c pushshift does not support before_id.
        // pushshiftItemsUnfiltered must be ordered as date desc
        for (const item of pushshiftItemsUnfiltered) {
          if (before_id && item.id === before_id) {
            foundStartingPoint = true
          }
          if (!(item.id in itemsLookup)) {
            pushshiftItemsAll[item.id] = item
            if (!before_id || foundStartingPoint) {
              pushshiftItems[item.id] = item
              itemsLookup[item.id] = item
            }
          }
        }
        if (pushshiftItemsUnfiltered.length) {
          const first_created_utc = pushshiftItemsUnfiltered[0].created_utc
          const last_created_utc =
            pushshiftItemsUnfiltered[pushshiftItemsUnfiltered.length - 1]
              .created_utc
          if (!usingAfter) {
            if (!newestTimestamp) {
              newestTimestamp = first_created_utc
            }
            oldestTimestamp = last_created_utc
          } else {
            newestTimestamp = first_created_utc
            if (!oldestTimestamp) {
              oldestTimestamp = last_created_utc
            }
          }
        }
        if (before_id && !foundStartingPoint) {
          console.error(
            'data displayed is an approximation, starting id not found in first set of results: ' +
              before_id
          )
          pushshiftItems = pushshiftItemsAll
          if (!newestTimestamp && pushshiftItemsUnfiltered.length) {
            newestTimestamp = pushshiftItemsUnfiltered[0].created_utc
          }
        }
        return getLogs(args).then(async results => {
          const logs = results.map(log => getEntriesOfKind(log, kind))
          for (const modlogsItems of logs) {
            if (Object.keys(modlogsItems).length)
              Object.values(modlogsItems).forEach((item: any) => {
                itemsLookup[item.id] = item
              })
            copyModlogItemsToArchiveItems(modlogsItems, pushshiftItems)
          }
          const about: Record<string, any> = await subreddit_about_promise
          const entries = logs.flatMap(log => Object.values(log))
          // on an 18+ subreddit, what it removed isn't listed
          const getFromLog = () =>
            about.over18 ? [] : getItemsFromLog(entries)
          // Reddit gives nothing of what is in a subreddit it refuses
          const combinedItems =
            about.error === 403
              ? getFromLog()
              : await postProcessCombine_Fn({
                  [postProcessCombine_ItemsArgName]: pushshiftItems,
                  subreddit_about_promise,
                }).catch(error => {
                  if (!entries.length) {
                    throw error
                  }
                  return getFromLog()
                })
          const allItems = items.concat(combinedItems)
          return global
            .setState({
              items: items.concat(combinedItems),
              itemsLookup,
              oldestTimestamp,
              newestTimestamp,
            })
            .then(() => allItems) // need this return value here for posts.js -> getRevdditPostsByDomain()
        })
      })
      const newNumItemsQueried =
        numItemsQueried + pushshiftItemsUnfiltered.length
      // need the prev_last_id condition b/c of the way
      // querying pushshift by date works. must query by the timestamp, and to get all results,
      // you end up at least including the last result from the previous set.
      // (There may be two posts/comments made in the same second, one of which may have
      // been cut off by the previous query's length limit.)
      // Without this condition, the code infinitely queries pushshift when reaching the
      // last set of results for the subreddit.
      if (
        pushshiftItemsUnfiltered.length &&
        !(
          pushshiftItemsUnfiltered.length === 1 &&
          prev_last_id &&
          pushshiftItemsUnfiltered[0].id === prev_last_id
        ) &&
        !(
          after &&
          pushshiftItemsUnfiltered.length < PUSHSHIFT_MAX_COUNT_PER_QUERY
        ) &&
        newNumItemsQueried < n
      ) {
        const first = pushshiftItemsUnfiltered[0]
        const last =
          pushshiftItemsUnfiltered[pushshiftItemsUnfiltered.length - 1]
        // unset before_id and modlogs_promises: they only need to be used once.
        // if pushshift supports before_id in the future, duplicate checking above is not needed
        const beforeAfter: { before?: number; after?: number } = {}
        if (!usingAfter) {
          beforeAfter.before = last.created_utc
        } else {
          beforeAfter.after = first.created_utc
        }
        return combinedGetItemsBySubredditOrDomain({
          ...args,
          ...beforeAfter,
          before_id: undefined,
          numItemsQueried: newNumItemsQueried,
          combinePromise: newCombinePromise,
          subreddit_about_promise,
          modlogs_promises: empty_modlogs_promises,
          prev_last_id: last.id,
        })
      } else {
        return newCombinePromise
      }
    })
}
