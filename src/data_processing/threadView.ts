import {
  isCommentID,
  reversible,
  textSaysDeleted,
  textSaysRemoved,
} from 'utils'
import {
  getCategoryTest,
  getMatchTest,
  getStatusTest,
  itemIsRemoved,
} from 'data_processing/listing'
import { getSortFn } from 'components/thread/common'
import { OwnWords } from 'api/reddit/ownWords'

// Which comments of a thread its page shows, and in which order. A comment
// that the filters leave out still shows, as one line, above one they let in.

export interface ThreadView {
  // at the top level: the whole thread's, the linked comment or the one above
  // it that comes first, or everything when replies aren't under their parents
  roots: any[]
  // the others, by the ID of the comment they reply to
  repliesTo: Record<string, any[]>
  // how many of those there are below each comment
  numBelow: Record<string, number>
  // what the filters let in
  matches: Set<string>
  // the comment in the address
  linkedID: string
  // those above it that show because the address asks for its context
  aboveLinked: Set<string>
  // of the comments in this part of the thread, whatever the filters say
  numInPart: number
  numRemoved: number
  // changes when other comments are let in
  filterKey: string
  // a comment of the tree as the page shows it
  getLatest: (comment: any) => any
}

export const getName = ({ id }) => 't1_' + id

// What stands in for a post's own title or text: "[ Removed by moderator ]",
// "[removed]", or Reddit's notice, which may give a reason with a link
const STAND_IN =
  /^\[\s*(removed|deleted)\b(?:[^[\]]|\[[^[\]]*\]\([^()]*\))*\]$/i
export const isStandIn = (words?: string) =>
  STAND_IN.test((words || '').replace(/\\/g, ''))

export const getSorter = ({ localSort, localSortReverse, ...gs }) => {
  const sortFn = getSortFn(localSort, gs)
  return (comments: any[]) =>
    sortFn
      ? [...comments].sort(reversible(sortFn, localSortReverse))
      : [...comments]
}

// The comments above this one that are loaded, the nearest first
export const getCommentsAbove = (comment, itemsLookup, max = Infinity) => {
  const above = []
  let at = comment
  while (above.length < max && isCommentID(at.parent_id)) {
    at = itemsLookup[at.parent_id.slice(3)]
    if (!at) {
      break
    }
    above.push(at)
  }
  return above
}

const getFilterKey = gs =>
  JSON.stringify([
    gs.removedFilter,
    gs.removedByFilter,
    gs.exclude_action,
    gs.tagsFilter,
    gs.exclude_tag,
    gs.categoryFilter_author,
    gs.keywords,
    gs.user_flair,
    gs.thread_before,
    gs.showContext,
  ])

// The visitor's own removed comment with its words, or their post, as only they
// see it. The one in the store stays without them: what the site sends is made
// from those.
export const withOwnWords = (item, own?: OwnWords, postAuthor = '') => {
  if (!own || !item.removed) {
    return item
  }
  const { author, body, title, selftext } = own
  if (body) {
    return textSaysRemoved(item.body)
      ? {
          ...item,
          author,
          body,
          reveddit_own_body: body,
          is_op: author === postAuthor,
        }
      : item
  }
  return {
    ...item,
    ...(isStandIn(item.title) && { author, title }),
    ...(selftext &&
      isStandIn(item.selftext) &&
      !textSaysDeleted(item.selftext) && { selftext }),
  }
}

// ownWords: by name, those of the visitor's own removed comments
export const getThreadView = (
  gs,
  commentID = '',
  ownWords: Record<string, OwnWords> = {}
): ThreadView => {
  const { itemsLookup, commentTree, context, showContext } = gs
  const linked = itemsLookup[commentID]
  const above = linked
    ? getCommentsAbove(linked, itemsLookup, parseInt(context) || 0)
    : []
  const aboveLinked = new Set<string>(above.map(({ id }) => id))
  const inOrder = getSorter(gs)
  const tests = [
    getMatchTest(gs, 'thread'),
    getStatusTest(gs),
    getCategoryTest(gs, 'author', 'author'),
  ]

  const view = {
    repliesTo: {},
    numBelow: {},
    matches: new Set<string>(),
    linkedID: linked ? commentID : '',
    aboveLinked,
    filterKey: getFilterKey(gs),
  }
  const inPart = []
  // The tree has the order of things. Words found since may only be here.
  const getLatest = comment =>
    withOwnWords(
      itemsLookup[comment.id] || comment,
      ownWords[getName(comment)],
      gs.threadPost?.author
    )
  // Adds a comment and those below it. Whether any of them shows.
  const add = inTree => {
    const comment = getLatest(inTree)
    const { id } = comment
    inPart.push(comment)
    const isMatch = tests.every(test => test(comment))
    if (isMatch) {
      view.matches.add(id)
    }
    // above the linked comment, only the way to it
    const replies = inTree.replies.filter(
      reply =>
        !aboveLinked.has(id) ||
        aboveLinked.has(reply.id) ||
        reply.id === commentID
    )
    const shown = inOrder(replies.filter(add).map(getLatest))
    view.repliesTo[id] = shown
    view.numBelow[id] = shown.reduce(
      (sum, reply) => sum + 1 + view.numBelow[reply.id],
      0
    )
    return isMatch || shown.length > 0
  }
  const trees = linked ? [above.at(-1) || linked] : commentTree
  const shownTrees = trees.filter(add)
  let roots = linked ? trees.map(getLatest) : inOrder(shownTrees.map(getLatest))
  if (!showContext) {
    roots = inOrder(inPart.filter(({ id }) => view.matches.has(id)))
    view.repliesTo = {}
    view.numBelow = {}
  }
  return {
    ...view,
    getLatest,
    roots,
    numInPart: inPart.length,
    numRemoved: inPart.filter(itemIsRemoved).length,
  }
}
