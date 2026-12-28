import { NO_BOT_CHECK, revedditErrorHandler } from 'api/common'
import { agg_defaults_for_page, getAggregations } from 'api/reveddit'
import { getComments, getSubredditAbout } from 'api/reddit'
import { getCustomClientID } from 'utils'

// A subreddit's most upvoted removed comments or posts, from this site's own
// server. Each row stands for a period of 1,000 comments or posts: the share of
// its karma that was removed, and the removed one with the most points.

// The server fails on anything but whole seconds, so other values in an address
// are left out
export const toSeconds = (value): number | undefined =>
  Math.trunc(Number(value)) || undefined

// ---- asking the server ----

// It answers only with a token from the check for bots, which takes seconds
const askServer = async (question, getToken) => {
  const turnstile_token = await getToken().catch(() => undefined)
  const answer = await getAggregations({ ...question, turnstile_token }).catch(
    error => {
      throw turnstile_token ? error : new Error(NO_BOT_CHECK)
    }
  )
  // a refusal is an answer too
  return Array.isArray(answer?.data)
    ? answer
    : revedditErrorHandler('no history in the answer')
}

// What was asked before its page was opened
const askedAhead = new Map<string, Promise<any>>()

const getKey = question =>
  Object.entries(question)
    .filter(([, value]) => value)
    .join()

// For a page that links to a subreddit's history: the list can be on its way
// while people read what the page says
export const askAhead = (subreddit: string, getToken) => {
  const { type, limit, sort } = agg_defaults_for_page
  const question = { subreddit: subreddit.toLowerCase(), type, limit, sort }
  const key = getKey(question)
  if (!askedAhead.has(key)) {
    const answer = askServer(question, getToken)
    askedAhead.set(key, answer)
    // the history's page asks again
    answer.catch(() => askedAhead.delete(key))
  }
}

// ---- the page ----

// Not every row names the comment's post. Reddit tells which it is only to those
// who have an API key.
const needsPost = ({ link_id }) => !link_id && Boolean(getCustomClientID())

const addMissingPosts = async (items, global) => {
  const ids = items.filter(needsPost).map(({ id }) => id)
  if (!ids.length) {
    return
  }
  const comments = await getComments({ ids }).catch(() => ({}))
  for (const item of items) {
    item.link_id ||= comments[item.id]?.link_id?.slice(3)
    item.awaits_post = false
  }
  await global.setState({ items: [...items] })
}

export const getRevdditAggregations = async (
  subreddit,
  global,
  _archive_times_promise,
  getToken
) => {
  const {
    content: type,
    n: limit,
    sort,
    rate_less,
    rate_more,
    ...state
  } = global.getState()
  const question = {
    subreddit,
    type,
    limit,
    sort,
    before: toSeconds(state.before),
    after: toSeconds(state.after),
    rate_less,
    rate_more,
  }
  const about_promise = getSubredditAbout(subreddit).catch(() => ({}))
  const answer_promise =
    askedAhead.get(getKey(question)) || askServer(question, getToken)
  // a failure counts only once Reddit has answered
  answer_promise.catch(() => {})
  const { over18 } = await about_promise
  if (over18) {
    return global.returnSuccess({ over18 })
  }
  const { data, meta = {} } = await answer_promise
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
      awaits_post: type === 'comments' && needsPost(row),
    }
  })
  if (type === 'comments') {
    // the list doesn't wait for them
    void addMissingPosts(items, global)
  }
  const rates = items.map(({ rate }) => rate)
  const times = items.map(({ last_created_utc }) => last_created_utc)
  return global.returnSuccess({
    agg_most_recent_created_utc: meta.most_recent_created_utc,
    items,
    over18: false,
    ...(items.length && {
      rate_least: Math.min(...rates),
      rate_most: Math.max(...rates),
      oldestTimestamp: Math.min(...times),
      newestTimestamp: Math.max(...times),
    }),
  })
}
