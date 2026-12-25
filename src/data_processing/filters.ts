import {
  USER_REMOVED,
  LOCKED,
  COLLAPSED,
  MISSING_IN_THREAD,
  ORPHANED,
  AUTOMOD_REMOVED,
  MOD_OR_AUTOMOD_REMOVED,
  UNKNOWN_REMOVED,
  ANTI_EVIL_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
  STILL_UP,
  isRemovedAsSpam,
} from 'components/common/RemovedBy'
import {
  itemIsActioned,
  itemIsCollapsed,
  commentIsOrphaned,
  commentIsMissingInThread,
  postRemovedUnknownWithin,
} from 'utils'

export const IS_OP = 'is_op'
export const MOD = 'mod'
export const QUARANTINE = 'quarantine'
export const ADMIN = 'admin'
export const STICKIED = 'stickied'

export const TAG_META = {
  [IS_OP]: {
    field: 'is_op',
    values: [true],
    text: "By the post's author",
  },
  [MOD]: {
    field: 'distinguished',
    values: ['moderator'],
    text: 'By a moderator',
  },
  [ADMIN]: {
    field: 'distinguished',
    values: ['admin', 'special'],
    text: 'By Reddit staff',
  },
  [QUARANTINE]: {
    field: 'quarantine',
    values: [true],
    text: 'In a quarantined subreddit',
  },
  [STICKIED]: {
    field: 'stickied',
    values: [true],
    text: 'Pinned',
  },
}

const otherActions = {
  [USER_REMOVED]: 1,
  [LOCKED]: 1,
  [COLLAPSED]: 1,
  [MISSING_IN_THREAD]: 1,
  [ORPHANED]: 1,
  [ANTI_EVIL_REMOVED]: 1,
  [STILL_UP]: 1,
}

const actions_that_are_other_and_removedBy = { [AUTOMOD_REMOVED]: 1 }

const actions_that_are_unknown_without_archive_data = {
  [MOD_OR_AUTOMOD_REMOVED]: 1,
  [AUTOMOD_REMOVED]: 1,
  [UNKNOWN_REMOVED]: 1,
}

export const filterSelectedActions = selectedActions => {
  const selectedOtherActions = selectedActions.filter(
    a => a in otherActions || a in actions_that_are_other_and_removedBy
  )
  const selectedRemovedByActions = selectedActions.filter(
    a => !(a in otherActions)
  )
  return [selectedOtherActions, selectedRemovedByActions]
}

export const itemIsOneOfSelectedActions = (
  item,
  selectedOtherActions,
  selectedRemovedByActions,
  exclude_action = undefined
) => {
  const not_exclude_or_not_removed =
    !exclude_action ||
    (!item.removed && item.removedby !== AUTOMOD_REMOVED_MOD_APPROVED)
  for (const action of selectedOtherActions) {
    switch (action) {
      case USER_REMOVED:
        if (item.deleted) return true
        break
      case LOCKED:
        if (item.locked && not_exclude_or_not_removed) return true
        break
      case COLLAPSED:
        if (itemIsCollapsed(item) && not_exclude_or_not_removed) return true
        break
      case MISSING_IN_THREAD:
        if (commentIsMissingInThread(item) && not_exclude_or_not_removed)
          return true
        break
      case ORPHANED:
        if (commentIsOrphaned(item) && not_exclude_or_not_removed) return true
        break
      case AUTOMOD_REMOVED:
        if (postRemovedUnknownWithin(item) || isRemovedAsSpam(item)) return true
        break
      case ANTI_EVIL_REMOVED:
        if (item.removedby_evil || isRemovedAsSpam(item)) return true
        break
      case STILL_UP:
        if (!itemIsActioned(item)) return true
        break
    }
  }
  // its label names Reddit
  const isByReddit =
    isRemovedAsSpam(item) || (item.removedby_evil && !item.rev_mod_removed)
  for (const type of selectedRemovedByActions) {
    if (isByReddit && type === UNKNOWN_REMOVED) {
      continue
    }
    if (
      (!item.removedby &&
        item.removed &&
        !isByReddit &&
        type in actions_that_are_unknown_without_archive_data) ||
      item.removedby === type
    ) {
      return true
    }
  }
  return false
}

export const itemIsOneOfSelectedTags = (item, gs) => {
  const { moderators, moderated_subreddits, authors } = gs
  const subreddit_lc = (item.subreddit || '').toLowerCase()
  for (const type of Object.keys(gs.tagsFilter)) {
    if (!TAG_META[type]) {
      continue
    } else if (TAG_META[type].values.includes(item[TAG_META[type].field])) {
      return true
    } else if (
      type === MOD &&
      ((moderators[subreddit_lc] || {})[item.author] ||
        moderated_subreddits[subreddit_lc])
    ) {
      return true
    } else if (type === ADMIN && authors?.[item.author]?.is_admin) {
      return true
    }
  }
  return false
}
