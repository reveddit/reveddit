import {
  itemIsActioned,
  itemIsCollapsed,
  commentIsOrphaned,
  commentIsMissingInThread,
  escapeRegExp,
  isPost,
  matchOrIncludes,
  now,
  replaceAmpGTLT,
  reversible,
} from 'utils'
import { removedFilter_types } from 'state'
import {
  COLLAPSED,
  ORPHANED,
  MISSING_IN_THREAD,
} from 'components/common/RemovedBy'
import {
  itemIsOneOfSelectedActions,
  itemIsOneOfSelectedTags,
  filterSelectedActions,
} from 'data_processing/filters'
import { getSortFn } from 'data_processing/sort'

// Which of the loaded items a page shows, in which order, and the counts its
// headline and its filters give

// Taken down by a moderator, a bot or Reddit. These are the red ones.
export const itemIsRemoved = item =>
  Boolean(item.removed || item.removedby_evil)

// Whether Reddit says if others can see a post. Its web pages, which the extension
// reads once Reddit refuses its data, don't say it of every post in a list.
const isPostStateKnown = post =>
  itemIsRemoved(post) ||
  'is_robot_indexable' in post ||
  'is_crosspostable' in post

const HARDER_TO_SEE = {
  [COLLAPSED]: itemIsCollapsed,
  [ORPHANED]: commentIsOrphaned,
  [MISSING_IN_THREAD]: commentIsMissingInThread,
}

// Not removed, but others see it folded up, under something that was removed,
// or not in its thread at all. Which of these, or nothing.
export const getHarderToSee = item =>
  (!itemIsRemoved(item) &&
    !item.deleted &&
    Object.keys(HARDER_TO_SEE).find(kind => HARDER_TO_SEE[kind](item))) ||
  ''

// Pages that list a person's or a subreddit's comments show one of each of
// those with the removed ones, so that people learn that it happens
const pagesThatPreviewHarder = ['user', 'subreddit_comments']

const curlyQuotes = { '‘': "'", '’': "'", '“': '"', '”': '"' }
const curlyQuotesRegex = new RegExp(
  '[' + Object.keys(curlyQuotes).join('') + ']',
  'g'
)
const straightenQuotes = text =>
  text.replace(curlyQuotesRegex, match => curlyQuotes[match])

// As it reads on the page, where Reddit's &amp; is an &
const toComparable = text =>
  straightenQuotes(replaceAmpGTLT(text).toLocaleLowerCase())

// What to look for to find a flair and nothing longer
export const getExactWords = (text: string) =>
  `"^${escapeRegExp(text).replace(/"/g, '.')}$"`

// The flair in that, as it reads on the page
export const getPlainWords = (words: string) => {
  const [, pattern = null] = words.match(/^"\^(.*)\$"$/) || []
  return pattern === null ? words : pattern.replace(/\\(.)/g, '$1')
}

export const textMatch = (gs, item, [globalVarName, fields]) => {
  const searchString = gs[globalVarName] ?? ''
  const keywords =
    searchString
      .toString()
      .replace(/\s\s+/g, ' ')
      .trim()
      .toLocaleLowerCase()
      .match(/(-?"[^"]+"|[^"\s]+)/g) || []
  return keywords.every(keyword => {
    const isNegated = keyword.startsWith('-')
    let word = keyword.replace(/^-/, '')
    const isPhraseRegex = word.startsWith('"')
    if (isPhraseRegex) {
      word = word.replace(/^"(.+)"$/, '$1')
    }
    const isInItem = fields.some(
      field =>
        item[field] &&
        matchOrIncludes(
          toComparable(item[field]),
          straightenQuotes(word),
          isPhraseRegex
        )
    )
    return isInItem !== isNegated
  })
}

const getAccount = (gs, item) => gs.author_fullnames?.[item.author_fullname]

const fieldValue = field => (_gs, item) => item[field]
const ageInMinutes = (item, field) =>
  field in item ? (now - item[field]) / 60 : undefined

// What each number filter compares. A post counts as the post it is, and by its
// own words. An item whose number Reddit didn't give passes.
const numbers = {
  // the size of a quarantined subreddit isn't known
  num_subscribers: (_gs, item) =>
    item.quarantine ? undefined : item.subreddit_subscribers,
  num_comments: fieldValue('num_comments'),
  score: fieldValue('score'),
  link_score: (_gs, item) => (isPost(item) ? item.score : item.link_score),
  age: (_gs, item) => ageInMinutes(item, 'created_utc'),
  link_age: (_gs, item) =>
    ageInMinutes(item, isPost(item) ? 'created_utc' : 'link_created_utc'),
  comment_length: (_gs, item) =>
    (isPost(item) ? item.selftext : item.body)?.length ?? 0,
}

// Whether a filter for it would leave anything out: not where Reddit gave it
// for none of them
export const isNumberKnown = (gs, name: string) =>
  !numbers[name] ||
  gs.items.some(
    item =>
      !(name.startsWith('link_') && isPost(item)) &&
      numbers[name](gs, item) !== undefined
  )

// Asked for only when wanted, so an account that is not known does not pass
const accountNumbers = {
  account_age: (gs, item) => {
    const created_utc = getAccount(gs, item)?.created_utc
    return created_utc ? (item.created_utc - created_utc) / 86400 : undefined
  },
  account_combined_karma: (gs, item) => getAccount(gs, item)?.combined_karma,
}

const isSet = value => value !== '' && value !== undefined && value !== null

const numbersMatch = (gs, item) =>
  [
    ...Object.entries(numbers).map(entry => [...entry, true] as const),
    ...Object.entries(accountNumbers).map(entry => [...entry, false] as const),
  ].every(([name, getValue, unknownPasses]) => {
    const min = gs[name + '_min']
    const max = gs[name + '_max']
    if (!isSet(min) && !isSet(max)) {
      return true
    }
    const value = getValue(gs, item)
    if (value === undefined) {
      return unknownPasses
    }
    return (!isSet(min) || value >= min) && (!isSet(max) || value <= max)
  })

const asOfMatch = (gs, item) =>
  !/^\d+$/.test(gs.thread_before) ||
  item.created_utc <= parseInt(gs.thread_before)

const getWordFields = (item, page_type) => {
  // every comment of a thread belongs to the same post
  if (page_type === 'thread') {
    return ['body']
  }
  return ['body', 'selftext', 'title' in item ? 'title' : 'link_title']
}

const wordsMatch = (gs, item, page_type) =>
  textMatch(gs, item, ['keywords', getWordFields(item, page_type)]) &&
  textMatch(gs, item, ['post_flair', ['link_flair_text']]) &&
  textMatch(gs, item, ['user_flair', ['author_flair_text']]) &&
  textMatch(gs, item, ['filter_url', ['url']])

const tagsMatch = (gs, item) =>
  Object.keys(gs.tagsFilter).length === 0 ||
  itemIsOneOfSelectedTags(item, gs) !== Boolean(gs.exclude_tag)

// The words, tags and numbers chosen in the filters
export const getMatchTest =
  (gs, page_type = '') =>
  item =>
    tagsMatch(gs, item) &&
    numbersMatch(gs, item) &&
    asOfMatch(gs, item) &&
    wordsMatch(gs, item, page_type)

export const getCategoryTest = (gs, category, category_unique_field) => {
  const chosen = String(gs['categoryFilter_' + category] ?? '').toLowerCase()
  if (!chosen || chosen === 'all') {
    return () => true
  }
  const values = chosen.split(',')
  return item =>
    values.includes(String(item[category_unique_field]).toLowerCase())
}

// What happened to it is one of the things chosen, or none of them
const getReasonTest = gs => {
  const { removedByFilter } = gs
  const hidesThem = Boolean(gs.exclude_action)
  const actions = Object.keys(removedByFilter)
  if (!actions.length) {
    return () => true
  }
  const [otherActions, removedByActions] = filterSelectedActions(actions)
  return item =>
    itemIsOneOfSelectedActions(
      item,
      otherActions,
      removedByActions,
      hidesThem
    ) !== hidesThem
}

// Whether things are asked for by what happened to them. They show then,
// removed or not.
export const asksByReason = gs =>
  Object.keys(gs.removedByFilter).length > 0 && !gs.exclude_action

// Removed or not, and what happened to it
export const getStatusTest = gs => {
  const isAskedFor = asksByReason(gs)
  const passesReasons = getReasonTest(gs)
  return item => {
    if (!passesReasons(item)) {
      return false
    }
    switch (gs.removedFilter) {
      case removedFilter_types.removed:
        return isAskedFor || itemIsRemoved(item)
      case removedFilter_types.not_removed:
        return !itemIsActioned(item)
      default:
        return true
    }
  }
}

export interface Listing {
  // in the order chosen
  shownItems: any[]
  // of the ones that match the words, tags, numbers and category chosen
  numMatching: number
  numMatchingPosts: number
  numRemoved: number
  numRemovedPosts: number
  // the posts that Reddit doesn't say it of
  numUnknownPosts: number
  // how many "Show all" shows
  numWithAll: number
  // not removed but harder to see, when they stand among the removed ones
  numHarder: number
  numHarderShown: number
  // what the filters say beside each choice
  countAction: (action: string) => number
  countsByCategory: Record<string, number>
}

export const getListing = ({
  gs,
  page_type,
  category = '',
  category_unique_field = '',
  showsAllHarder = false,
}): Listing => {
  const sortFn = getSortFn(page_type, gs.localSort, gs)
  const inOrder = list =>
    sortFn ? list.sort(reversible(sortFn, gs.localSortReverse)) : list

  const matching = gs.items.filter(getMatchTest(gs, page_type))
  const inCategory = matching.filter(
    getCategoryTest(gs, category, category_unique_field)
  )
  const posts = inCategory.filter(isPost)
  const passesStatus = getStatusTest(gs)

  const passesReasons = getReasonTest(gs)

  const harder =
    pagesThatPreviewHarder.includes(page_type) &&
    gs.removedFilter === removedFilter_types.removed &&
    !asksByReason(gs) &&
    !Object.keys(gs.tagsFilter).length
      ? inOrder(
          inCategory.filter(item => getHarderToSee(item) && passesReasons(item))
        )
      : []
  // the first of each kind, in the order chosen
  const isFirstOfItsKind = (item, i) =>
    harder.findIndex(
      other => getHarderToSee(other) === getHarderToSee(item)
    ) === i
  const harderShown = new Set(
    showsAllHarder ? harder : harder.filter(isFirstOfItsKind)
  )

  const countsByCategory: Record<string, number> = {}
  for (const item of gs.items) {
    countsByCategory[item[category_unique_field]] = 0
  }
  for (const item of matching.filter(passesStatus)) {
    countsByCategory[item[category_unique_field]] += 1
  }

  return {
    shownItems: inOrder(
      inCategory.filter(item => harderShown.has(item) || passesStatus(item))
    ),
    numMatching: inCategory.length,
    numMatchingPosts: posts.length,
    numRemoved: inCategory.filter(itemIsRemoved).length,
    numRemovedPosts: posts.filter(itemIsRemoved).length,
    numUnknownPosts: posts.filter(post => !isPostStateKnown(post)).length,
    numWithAll: asksByReason(gs)
      ? inCategory.length
      : inCategory.filter(passesReasons).length,
    numHarder: harder.length,
    numHarderShown: harderShown.size,
    countAction: action => {
      const [other, removedBy] = filterSelectedActions([action])
      return inCategory.filter(item =>
        itemIsOneOfSelectedActions(item, other, removedBy)
      ).length
    },
    countsByCategory,
  }
}
