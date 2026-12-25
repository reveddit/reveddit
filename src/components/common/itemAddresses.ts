import { AddUserParam } from 'data_processing/RestoreComment'
import { SimpleURLSearchParams, convertPathSub, isPost } from 'utils'
import { GlobalState, urlParamKeys } from 'state'

// Where the links of a post or a comment lead

const getItemBeforeAndAfter = (item, { after, before }: GlobalState) => {
  if (isPost(item)) {
    // a pinned one leads its list, whatever stands beside it
    return item.stickied ? {} : { prev: item.prev, next: item.next }
  }
  return { prev: item.prev || after, next: item.next || before }
}

// To this one item on its author's page
export const getDirectLink = (item, state: GlobalState) => {
  const { prev, next } = getItemBeforeAndAfter(item, state)
  if (!prev && !next) {
    return ''
  }
  const from = prev ? `after=${prev}` : `before=${next}`
  return `?${from}&limit=1&sort=${state.sort}&show=${item.name}&removal_status=all`
}

// Names the part of the author's page where a thread finds the words of their
// comments in it, in case the thread itself no longer has them
const getAuthorPageParam = (item, state: GlobalState) => {
  const { prev, next } = getItemBeforeAndAfter(item, state)
  if (!prev && !next) {
    return ''
  }
  const { rev_position, author, kind } = item
  const { userCommentsByPost, sort, t } = state
  const inSameThread =
    userCommentsByPost[isPost(item) ? item.name : item.link_id] || []
  const [first = {}] = inSameThread
  const last = inSameThread.at(-1) || {}
  let range: { before?: string; after?: string } = {}
  if (last.rev_position - rev_position < 100 && last.next) {
    range = { before: last.next }
  } else if (rev_position - first.rev_position < 100 && first.prev) {
    range = { after: first.prev }
  } else {
    range = next ? { before: next } : { after: prev }
  }
  const param = new AddUserParam()
  param.addItems({
    author,
    ...(kind && { kind }),
    ...(sort && { sort }),
    ...(t && { time: t }),
    ...range,
  })
  return param.toString()
}

const toAddress = (path: string, params: string[], hash = '') => {
  const query = params.filter(Boolean).join('&')
  return convertPathSub(path) + (query && '?' + query) + hash
}

export const getCommentAddresses = (item, state: GlobalState) => {
  const { name, permalink, link_permalink = '', author } = item
  const authorPage = getAuthorPageParam(item, state)
  const thread = link_permalink.replace(/^https:\/\/[^/]*/, '')
  return {
    context: toAddress(permalink, ['context=3', authorPage], '#' + name),
    thread: thread && toAddress(thread, [authorPage]),
    authorOnly:
      thread &&
      toAddress(thread, [
        authorPage,
        `${urlParamKeys.categoryFilter_author}=${author}`,
      ]),
  }
}

export const getPostAddress = (item, state: GlobalState) => {
  const { add_user } = state
  const authorPage = getAuthorPageParam(item, state)
  const given = add_user
    ? new SimpleURLSearchParams()
        .set(urlParamKeys.add_user, add_user)
        .toString()
        .slice(1)
    : ''
  return toAddress(item.permalink, [authorPage || given])
}
