import { NO_BOT_CHECK, revedditErrorHandler } from 'api/common'
import { getAggregations } from 'api/reveddit'
import { getComments, getSubredditAbout } from 'api/reddit'
import { getCustomClientID, sortCreatedAsc } from 'utils'

// A subreddit's most upvoted removed comments or posts, from this site's own
// server. Each row stands for a period of 1,000 comments or posts: the share of
// its karma that was removed, and the removed one with the most points.

// The server fails on anything but whole seconds, so other values in an address
// are left out
export const toSeconds = (value): number | undefined =>
  Math.trunc(Number(value)) || undefined

// Not every row names the comment's post. Reddit tells which it is only to those
// who have an API key.
const addMissingPosts = async items => {
  const ids = items.filter(({ link_id }) => !link_id).map(({ id }) => id)
  if (!ids.length || !getCustomClientID()) {
    return
  }
  const comments = await getComments({ ids }).catch(() => ({}))
  for (const item of items) {
    item.link_id ||= comments[item.id]?.link_id.slice(3)
  }
}

export const getRevdditAggregations = async (
  subreddit,
  global,
  _archive_times_promise?,
  turnstile_token?
) => {
  const {
    content: type,
    n: limit,
    sort,
    rate_less,
    rate_more,
    ...state
  } = global.getState()
  const { over18 } = await getSubredditAbout(subreddit).catch(() => ({}))
  if (over18) {
    return global.returnSuccess({ over18 })
  }
  const answer = await getAggregations({
    subreddit,
    type,
    limit,
    sort,
    before: toSeconds(state.before),
    after: toSeconds(state.after),
    rate_less,
    rate_more,
    turnstile_token,
  }).catch(error => {
    throw turnstile_token ? error : new Error(NO_BOT_CHECK)
  })
  const { data, meta = {} } = answer || {}
  // a refusal is an answer too
  if (!Array.isArray(data)) {
    revedditErrorHandler('no history in the answer')
  }
  const kind = type === 'posts' ? 't3_' : 't1_'
  const items = data.map(row => {
    const id = row.id_of_max_pos_removed_item
    return {
      ...row,
      id,
      name: kind + id,
      removed: true,
      // its own time isn't always known, the end of its period is
      created_utc: row.created_utc || row.last_created_utc,
    }
  })
  if (type === 'comments') {
    await addMissingPosts(items)
  }
  const rates = items.map(({ rate }) => rate)
  const times = items.map(({ last_created_utc }) => last_created_utc)
  return global.returnSuccess({
    agg_most_recent_created_utc: meta.most_recent_created_utc,
    items,
    itemsSortedByDate: [...items].sort(sortCreatedAsc),
    over18: false,
    ...(items.length && {
      rate_least: Math.min(...rates),
      rate_most: Math.max(...rates),
      oldestTimestamp: Math.min(...times),
      newestTimestamp: Math.max(...times),
    }),
  })
}
