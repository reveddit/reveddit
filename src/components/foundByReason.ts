import { asksByReason, Listing } from 'data_processing/listing'
import { removedFilter_types } from 'state'
import {
  ALL_ACTIONS_META,
  REMOVAL_META,
  REMOVED_BY_SOMEONE,
  LOCKED,
  STILL_UP,
  UNKNOWN_REMOVED,
} from 'components/common/RemovedBy'
import { Nouns, count, allOf, noneOf } from 'components/found'

// What a headline says where a list isn't the usual one of what was removed:
// "2 of 24 are locked"

const isRemoval = (action: string) =>
  action in REMOVAL_META && action !== LOCKED

const say = (
  num: number,
  total: number,
  [ofOne, ofMany]: [string, string],
  { one = '', many = '' }: Partial<Nouns> = {}
) => {
  if (total === 1) {
    return num ? `This ${one && one + ' '}${ofOne}` : 'Nothing matches'
  }
  if (!num) {
    return `${noneOf(total, many)} ${total === 2 ? ofOne : ofMany}`
  }
  if (num === total) {
    return `${allOf(total, many)} ${ofMany}`
  }
  const some = `${count(num)} of ${count(total)} ${many}`.trim()
  return `${some} ${num === 1 ? ofOne : ofMany}`
}

// '' for the usual list
export const getFoundByReason = (
  gs,
  { shownItems, numMatching }: Listing,
  // the ones a removal can be seen of, where that isn't all of them
  visible?: { total: number; nouns: Nouns }
) => {
  const { removedFilter, removedByFilter } = gs
  const chosen = Object.keys(removedByFilter)
  const isStillUp = removedFilter === removedFilter_types.not_removed
  if (!numMatching || (!chosen.length && !isStillUp)) {
    return ''
  }
  // Without a moderators' log these are one choice, not three
  const isAnyone = chosen.every(action => REMOVED_BY_SOMEONE.includes(action))
  const reasons = !chosen.length
    ? [STILL_UP]
    : isAnyone && chosen.length > 1
      ? [UNKNOWN_REMOVED]
      : chosen
  const [action] = reasons
  const said = ALL_ACTIONS_META[action]?.said
  if (reasons.length > 1 || !said || (chosen.length && !asksByReason(gs))) {
    return say(shownItems.length, numMatching, ['matches', 'match'])
  }
  return visible?.total && isRemoval(action)
    ? say(shownItems.length, visible.total, said, visible.nouns)
    : say(shownItems.length, numMatching, said)
}
