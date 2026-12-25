import { removedFilter_types, urlParamKeys_max_min } from 'state'
import { allOf, count, getFound, noneOf } from 'components/found'
import { ONLY_WITH_WORDS } from 'data_processing/RestoreComment'
import { ThreadView } from 'data_processing/threadView'

// What the headline of a thread says: how much of it was removed or, when the
// page shows only a part of it, which part that is

// The filters that are on, except for showing only what was removed
export const getFiltersOn = gs => {
  const isOn = {
    author:
      gs.categoryFilter_author &&
      gs.categoryFilter_author.toLowerCase() !== 'all',
    asOf: /^\d+$/.test(gs.thread_before),
    words: String(gs.keywords ?? '').trim(),
    not_removed: gs.removedFilter === removedFilter_types.not_removed,
    actions: Object.keys(gs.removedByFilter).length,
    tags: Object.keys(gs.tagsFilter).length,
    flair: gs.user_flair,
    ...Object.fromEntries(
      Object.keys(urlParamKeys_max_min).map(name => [
        name,
        (gs[name] ?? '') !== '',
      ])
    ),
  }
  return Object.keys(isOn).filter(name => isOn[name])
}

// In the reader's own time
const toDateAndTime = (seconds: number) => {
  const date = new Date(seconds * 1000)
  const isThisYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(!isThisYear && { year: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  })
}

// What the comments with these words have in common. Quotes and a minus mean
// something in a search: a pattern, and what must not be there.
export const getWordsPredicate = (words: string, isOne: boolean) => {
  if (words === ONLY_WITH_WORDS) {
    return `${isOne ? 'has' : 'have'} words to read`
  }
  return /"|(^|\s)-/.test(words)
    ? `${isOne ? 'matches' : 'match'} ${words}`
    : `${isOne ? 'has' : 'have'} "${words}" in ${isOne ? 'it' : 'them'}`
}

// What those that show have in common
const getPredicate = (gs, filtersOn: string[], isOne: boolean) => {
  const [filter, ...others] = filtersOn
  const { categoryFilter_author: author, removedFilter, threadPost } = gs
  const isOnlyFilter =
    !others.length && removedFilter !== removedFilter_types.removed
  if (isOnlyFilter) {
    switch (filter) {
      case 'author':
        if (author === threadPost.author) {
          return `${isOne ? 'is' : 'are'} by the post's author`
        }
        if (!author.includes(',')) {
          return `${isOne ? 'is' : 'are'} by ${author}`
        }
        break
      case 'asOf':
        return `${isOne ? 'was' : 'were'} here on ${toDateAndTime(parseInt(gs.thread_before))}`
      case 'words':
        return getWordsPredicate(String(gs.keywords).trim(), isOne)
      case 'not_removed':
        return `${isOne ? 'is' : 'are'} still up`
    }
  }
  const filters = filtersOn.length > 1 ? 'these filters' : 'this filter'
  return `${isOne ? 'matches' : 'match'} ${filters}`
}

const getSubject = (num: number, numTotal: number, comments: string) => {
  if (!num) {
    return noneOf(numTotal, comments)
  }
  if (num < numTotal) {
    return `${count(num)} of ${count(numTotal)} ${comments}`
  }
  return numTotal === 1 ? 'This comment' : allOf(numTotal, comments)
}

// "One comment and its 2 replies"
const getLinkedPart = ({ numInPart, aboveLinked }: ThreadView) => {
  const numAbove = aboveLinked.size
  const numBelow = numInPart - 1 - numAbove
  const replies =
    numBelow &&
    (numBelow === 1 ? 'its reply' : `its ${count(numBelow)} replies`)
  const above =
    numAbove &&
    (numAbove === 1 ? 'the one above it' : `the ${numAbove} above it`)
  if (replies && above) {
    return `One comment, ${replies} and ${above}`
  }
  if (replies || above) {
    return `One comment and ${replies || above}`
  }
  return 'One comment without replies'
}

export const getFoundInThread = (gs, view: ThreadView) => {
  const { numInPart, numRemoved, linkedID, matches } = view
  const filtersOn = getFiltersOn(gs)
  const many = linkedID ? 'comments in this part' : 'comments'
  if (!filtersOn.length) {
    return linkedID && gs.removedFilter !== removedFilter_types.removed
      ? getLinkedPart(view)
      : getFound({ numRemoved, numMatching: numInPart }, numInPart, {
          one: 'comment',
          many,
        })
  }
  // "neither" goes with "is", as one does
  const isOne = matches.size === 1 || (!matches.size && numInPart === 2)
  return `${getSubject(matches.size, numInPart, many)} ${getPredicate(gs, filtersOn, isOne)}`
}
