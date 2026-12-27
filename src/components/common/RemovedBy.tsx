import React from 'react'
import {
  itemIsCollapsed,
  commentIsMissingInThread,
  isPost,
  getRemovedWithinText,
  postRemovedUnknownWithin,
  commentIsRemoved,
  getPrettyDate,
  getPrettyTimeLength,
} from 'utils'
import ModalContext from 'contexts/modal'
import { ActionHelp } from 'components/modals/ActionHelp'
import { modlogSaysBotRemoved } from 'data_processing/comments'
import { getCollapseCheck } from 'data_processing/collapseCheck'
import { Icon } from 'components/ui/Icon'
import { LinkWithCloseModal, NewWindowLink } from 'components/ui/Links'

const APPROVED = 'approved'
export const ANTI_EVIL_REMOVED = 'anti_evil_ops'
export const AUTOMOD_REMOVED = 'automod'
export const AUTOMOD_REMOVED_MOD_APPROVED = 'automod-rem-mod-app'
export const MOD_OR_AUTOMOD_REMOVED = 'mod'
export const UNKNOWN_REMOVED = 'unknown'
export const NOT_REMOVED = 'none'
export const NO_LABEL = 'no_label'
export const USER_REMOVED = 'user'
export const LOCKED = 'locked'
export const COLLAPSED = 'collapsed'
export const MISSING_IN_THREAD = 'missing'
export const ORPHANED = 'orphaned'
export const RESTORED = 'restored'
export const STILL_UP = 'still_up'
export const AUTOMOD_LATENCY_THRESHOLD = 25

// Without a moderators' log, all three say the same: removed, by a moderator
// or by a bot
export const REMOVED_BY_SOMEONE = [
  UNKNOWN_REMOVED,
  MOD_OR_AUTOMOD_REMOVED,
  AUTOMOD_REMOVED,
]

// What Reddit gives as removed_by_category where its own staff took a post down
const STAFF = [
  'anti_evil_ops',
  'community_ops',
  'content_takedown',
  'copyright_takedown',
  'legal_operations',
]

export const isRemovedByStaff = ({ removed_by_category }) =>
  STAFF.includes(removed_by_category)

// By Reddit too, but by its spam filter
export const isRemovedAsSpam = ({ removed, removed_by_category }) =>
  Boolean(removed && removed_by_category === 'reddit')

const faq = '/about/faq/'

const RESTORED_LABEL = "Copied from its author's page"
const AUTOMOD_LINK = (
  <NewWindowLink reddit="/wiki/automoderator">AutoModerator</NewWindowLink>
)
const SPAM_FILTER_LINK = (
  <NewWindowLink reddit="/r/modnews/comments/6bj5de/state_of_spam/">
    spam filter
  </NewWindowLink>
)
const CROWD_CONTROL_LINK = (
  <NewWindowLink reddit="/r/reveddit/comments/qi1r55/fyi_crowd_control_can_now_remove_comments/higolif/">
    crowd control
  </NewWindowLink>
)
const REVEDDIT_POST_ON_ADMIN_REMOVED_CONTENT =
  '/r/reveddit/comments/w8i11a/good_news_admins_are_being_more_transparent_by/'

interface ActionMeta {
  // on a card or a comment
  label: string
  // in the list of filters, where it differs
  filter_text: string
  // in a headline: of one thing, and of several
  said?: [string, string]
  desc: string
  jsx_desc?: React.ReactNode
  jsx_link?: React.ReactNode
  reddit_link?: string
  local_link?: string
}

export const REMOVAL_META: Record<string, ActionMeta> = {
  [ANTI_EVIL_REMOVED]: {
    filter_text: 'Removed by Reddit',
    label: 'Removed by Reddit',
    said: ['was removed by Reddit', 'were removed by Reddit'],
    desc: "Removed by Reddit's own staff, or by its spam filter where the label says so.",
    jsx_desc: (
      <>
        Removed by Reddit's own staff, or by its spam filter where the label
        says so.{' '}
        <NewWindowLink reddit="/9qf5ma" short>
          More info
        </NewWindowLink>
        <p>
          See also:{' '}
          <NewWindowLink reddit={REVEDDIT_POST_ON_ADMIN_REMOVED_CONTENT}>
            Good news: Admins are being more transparent by labeling the content
            they remove. Bad news: Reveddit won't show this content.
          </NewWindowLink>
        </p>
      </>
    ),
  },
  [MOD_OR_AUTOMOD_REMOVED]: {
    filter_text: 'Removed by a moderator',
    label: 'Removed by a moderator',
    said: ['was removed by a moderator', 'were removed by a moderator'],
    desc: 'Likely removed by a moderator. There is also a chance it was removed automatically.',
    reddit_link: '/fifhp7',
  },
  [AUTOMOD_REMOVED]: {
    filter_text: 'Removed automatically',
    label: 'Removed automatically',
    said: ['was removed automatically', 'were removed automatically'],
    desc: "Likely removed by a bot such as AutoModerator or Reddit's spam filter.",
    jsx_desc: (
      <>
        Likely removed by a bot such as {AUTOMOD_LINK}, or Reddit's{' '}
        {CROWD_CONTROL_LINK} or {SPAM_FILTER_LINK}.
      </>
    ),
  },
  [AUTOMOD_REMOVED_MOD_APPROVED]: {
    filter_text: 'Removed, then approved',
    label: 'Removed, then approved',
    said: ['was removed, then approved', 'were removed, then approved'],
    desc: 'It was removed automatically at first. Later a moderator approved it.',
    jsx_link: (
      <>
        See {AUTOMOD_LINK} and {SPAM_FILTER_LINK}
      </>
    ),
  },
  [UNKNOWN_REMOVED]: {
    filter_text: 'Removed by a mod or a bot',
    label: 'Removed by a moderator or a bot',
    said: ['was removed by a mod or a bot', 'were removed by a mod or a bot'],
    desc: "Reddit doesn't say whether a moderator or a bot removed it.",
    local_link: faq + '#unknown-removed',
  },
  [LOCKED]: {
    filter_text: 'Locked',
    label: 'Locked',
    said: ['is locked', 'are locked'],
    desc: 'Nobody can reply to it.',
    reddit_link: '/brgr8i',
  },
}

const SPAM_META: ActionMeta = {
  filter_text: 'Removed by Reddit',
  label: "Removed by Reddit's spam filter",
  desc: "Reddit's own filter took it for spam.",
}

// Where the log names the moderator, there is nothing to guess
const NAMED_META: ActionMeta = {
  filter_text: 'Removed by a moderator',
  label: 'Removed by a moderator',
  desc: "The moderators' log says who removed it.",
}

const APPROVED_META: ActionMeta = {
  filter_text: 'Approved',
  label: 'Approved by a moderator',
  desc: 'A moderator approved it.',
}

export const COLLAPSED_META: ActionMeta = {
  filter_text: 'Collapsed for others',
  label: 'Collapsed for others',
  said: ['is collapsed for others', 'are collapsed for others'],
  desc: 'Its score is positive, and still its thread shows it collapsed.',
  reddit_link: '/r/modnews/comments/e8vl4d/announcing_the_crowd_control_beta/',
}

// Where it's the extension that saw it, once
const FOUND_COLLAPSED_META: ActionMeta = {
  ...COLLAPSED_META,
  desc: 'Its score is positive, and still its thread showed it collapsed.',
}

export const MISSING_IN_THREAD_META: ActionMeta = {
  filter_text: 'Missing in its thread',
  label: 'Missing in its thread',
  said: ['is missing in its thread', 'are missing in their threads'],
  desc: 'It only appears on Reddit through a direct link to it, and not in its thread.',
  reddit_link: '/r/reveddit/comments/gwzbxp/tracking_missing_comments/',
}

export const ORPHANED_META: ActionMeta = {
  filter_text: 'Its parent or post was removed',
  label: 'Its parent or post was removed',
  said: ['stands under something removed', 'stand under something removed'],
  desc: 'The post, or the comment it replies to, was removed.',
  local_link:
    '/r/TheoryOfReddit/comments/hctddn/reddit_has_a_problem_false_posts_get_removed/fvi50y9/?context=3&add_user=rhaksw.1..new...t1_fvi5di8#t1_fvi50y9',
}

export const USER_REMOVED_META: ActionMeta = {
  filter_text: 'Deleted by its author',
  label: 'Deleted by its author',
  said: ['was deleted by its author', 'were deleted by their authors'],
  desc: 'Its author deleted it.',
  reddit_link:
    '/r/removeddit/comments/ir1oyw/_/g5fgxgl/?context=3#thing_t1_g5fgxgl',
}

const STILL_UP_META: ActionMeta = {
  filter_text: 'Nothing, still up',
  label: 'Still up',
  said: ['is still up', 'are still up'],
  desc: 'Nothing happened to it that this page knows of.',
}

export const RESTORED_META: ActionMeta = {
  filter_text: RESTORED_LABEL,
  label: RESTORED_LABEL,
  desc: "This comment or edit was not archived but could be copied from the author's page on Reddit.",
  local_link: '/about/faq/#restore',
}

export const ALL_ACTIONS_META: Record<string, ActionMeta> = {
  ...REMOVAL_META,
  [COLLAPSED]: COLLAPSED_META,
  [MISSING_IN_THREAD]: MISSING_IN_THREAD_META,
  [ORPHANED]: ORPHANED_META,
  [USER_REMOVED]: USER_REMOVED_META,
  [RESTORED]: RESTORED_META,
  [APPROVED]: APPROVED_META,
  [STILL_UP]: STILL_UP_META,
}

// This should only contain keys that do not signify user deletion
// That is, do not add 'deleted'
export const USER_DELETED_BUT_FIRST_REMOVED_BY = {
  reddit: "Removed by Reddit's spam filter",
  automod_filtered: 'Removed automatically',
  moderator: 'Removed by a moderator',
  anti_evil_ops: 'Removed by Reddit',
  community_ops: 'Removed by Reddit',
  legal_operations: 'Removed by Reddit',
}

const TEMPORARILY_VISIBLE = 'Temporarily visible'
const temporarilyVisibleUntil =
  'here until it falls out of the most recent mod log items.'

const ModlogDetails = ({ modlog, text, created_utc, only_in_log = false }) => {
  const when = only_in_log
    ? getPrettyDate(modlog.created_utc)
    : `${getPrettyTimeLength(modlog.created_utc - created_utc)} after it was written`
  const detailsText =
    modlog.details && modlog.details !== 'remove'
      ? modlog.details
      : modlog.action.includes('spam')
        ? 'Spam'
        : ''
  return (
    <>
      <h3>
        From the{' '}
        <LinkWithCloseModal to="/about/faq/#removal-reason">
          moderators' log
        </LinkWithCloseModal>
      </h3>
      <ul>
        {/* a post from the list of spam comes without an action */}
        <li>{modlog.action ? `${text} ${when}` : 'In the list of spam'}</li>
        {modlog.mod && <li>Moderator: {modlog.mod}</li>}
        {detailsText && <li>Details: {detailsText}</li>}
      </ul>
    </>
  )
}

// The action that names what happened to an item, or nothing
const getAction = item => {
  const {
    removed,
    deleted,
    modlog,
    removal_reason,
    removedby_evil,
    rev_mod_removed,
  } = item
  let { removedby } = item
  if (removedby === NO_LABEL) {
    return ''
  }
  if (
    removedby_evil &&
    !rev_mod_removed &&
    (!removedby || removedby === UNKNOWN_REMOVED)
  ) {
    // a reason has a label of its own
    removedby = removal_reason ? undefined : ANTI_EVIL_REMOVED
  } else if (removed && !removedby && (!removal_reason || rev_mod_removed)) {
    removedby = UNKNOWN_REMOVED
  }
  if (REMOVAL_META[removedby] || removedby === USER_REMOVED) {
    return removedby
  }
  if (commentIsMissingInThread(item)) {
    return MISSING_IN_THREAD
  }
  if (itemIsCollapsed(item)) {
    return COLLAPSED
  }
  if (deleted) {
    return USER_REMOVED
  }
  if (modlog && removedby === NOT_REMOVED) {
    return APPROVED
  }
  return ''
}

// The moderator who removed it, where the log names one
const getNamedMod = (item: Record<string, any>, action: string): string => {
  const { removed, modlog } = item
  return removed &&
    modlog?.mod &&
    action !== ANTI_EVIL_REMOVED &&
    !modlogSaysBotRemoved(modlog, item)
    ? modlog.mod
    : ''
}

// What a label means, where that isn't what its action means elsewhere
const getOwnMeta = (item, action): ActionMeta | undefined => {
  if (getNamedMod(item, action)) {
    return NAMED_META
  }
  if (action === COLLAPSED && getCollapseCheck(item)) {
    return FOUND_COLLAPSED_META
  }
  return REMOVAL_META[action] && isRemovedAsSpam(item) ? SPAM_META : undefined
}

// What a label says, beyond the name of the action
const getLabelText = (item, action) => {
  const {
    removed,
    deleted,
    modlog,
    archived_removed_by_category,
    selftext_said_removed,
  } = item
  const is_post = item.name && isPost(item)
  const wasSpam = archived_removed_by_category === 'reddit'
  if (action === USER_REMOVED) {
    if (deleted && is_post) {
      const firstRemoved =
        USER_DELETED_BUT_FIRST_REMOVED_BY[archived_removed_by_category] ||
        (selftext_said_removed && USER_DELETED_BUT_FIRST_REMOVED_BY.moderator)
      if (firstRemoved) {
        return `${firstRemoved}, then deleted by its author`
      }
    }
  } else if (action === AUTOMOD_REMOVED_MOD_APPROVED) {
    if (wasSpam) {
      return 'Removed as spam, then approved'
    }
  } else if (removed && modlog && action !== ANTI_EVIL_REMOVED) {
    const details =
      modlog.details && modlog.details !== 'remove' ? `: ${modlog.details}` : ''
    const mod = getNamedMod(item, action)
    if (mod) {
      return `Removed by u/${mod}${details}`
    }
    if (details) {
      return ALL_ACTIONS_META[action].label + details
    }
  }
  if (REMOVAL_META[action]) {
    if (isRemovedAsSpam(item)) {
      return SPAM_META.label
    }
    if (action === AUTOMOD_REMOVED && is_post && wasSpam) {
      return ALL_ACTIONS_META[action].label + ', as spam'
    }
    if (
      action === UNKNOWN_REMOVED &&
      is_post &&
      postRemovedUnknownWithin({ ...item, removedby: action })
    ) {
      return ALL_ACTIONS_META[action].label + ',' + getRemovedWithinText(item)
    }
  }
  return ALL_ACTIONS_META[action].label
}

const isTemporarilyVisible = item =>
  item.removed &&
  item.modlog &&
  item.archive_body_removed_before_modlog_copy &&
  item.modlog.log_source !== 'u_modlogs' &&
  !item.also_in_add_user

// What is known about when and how it happened, for the label's help
const getDetails = (item, action) => {
  const {
    removed,
    deleted,
    modlog,
    permalink,
    created_utc,
    retrieved_on,
    removed_by_category,
    archived_removed_by_category,
    selftext_said_removed,
  } = item
  const is_post = item.name && isPost(item)
  const details = []
  const archivedAfter =
    retrieved_on && getPrettyTimeLength(retrieved_on - created_utc)
  if (removed && modlog) {
    details.push(<ModlogDetails {...item} modlog={modlog} text="Removed" />)
    if (isTemporarilyVisible(item)) {
      details.push(
        <p>
          {TEMPORARILY_VISIBLE} {temporarilyVisibleUntil}
        </p>
      )
    }
  } else if (removed && retrieved_on) {
    if (
      (!is_post && !commentIsRemoved(item) && !item.from_add_user) ||
      (is_post && action === MOD_OR_AUTOMOD_REMOVED)
    ) {
      // removed after archival. For a comment: no mod log, its body exists, and
      // it isn't restored from add_user logic
      details.push(
        <p>
          It was archived {archivedAfter} after it was written, and removed
          later.
        </p>
      )
    } else if (
      (is_post &&
        [AUTOMOD_REMOVED, AUTOMOD_REMOVED_MOD_APPROVED].includes(action)) ||
      (!is_post && commentIsRemoved(item))
    ) {
      details.push(<p>Removed within {archivedAfter}.</p>)
      if (
        is_post &&
        action === AUTOMOD_REMOVED &&
        archived_removed_by_category === 'reddit' &&
        removed_by_category &&
        removed_by_category !== archived_removed_by_category
      ) {
        details.push(
          <p>
            Originally removed by Reddit's spam filter, later marked as removed
            by: {removed_by_category}
          </p>
        )
      }
    }
  } else if (action === APPROVED) {
    details.push(<ModlogDetails {...item} modlog={modlog} text="Approved" />)
  } else if (
    deleted &&
    is_post &&
    (selftext_said_removed ||
      USER_DELETED_BUT_FIRST_REMOVED_BY[archived_removed_by_category])
  ) {
    details.push(
      <p>
        It was originally removed by{' '}
        {archived_removed_by_category || 'a moderator'}.{' '}
        <NewWindowLink reddit={permalink} redesign={true}>
          New reddit
        </NewWindowLink>{' '}
        may show more details.
      </p>
    )
  } else if (archivedAfter && action === AUTOMOD_REMOVED_MOD_APPROVED) {
    details.push(
      <p>Removal time was recorded {archivedAfter} after it was written.</p>
    )
  }
  const collapseCheck = action === COLLAPSED && getCollapseCheck(item)
  if (collapseCheck) {
    details.push(
      <p className="checked-when">
        <Icon name="clock" small />
        {collapseCheck.detail} Once the extension finds a comment collapsed, it
        doesn't check it again, so this may have changed.
      </p>
    )
  }
  if (removed_by_category === 'reddit') {
    details.push(
      <p>
        The author was likely not notified of the removal. See{' '}
        <LinkWithCloseModal to="/about/faq/#reddit-does-not-say-post-removed">
          Why didn't Reddit tell me my post was removed?
        </LinkWithCloseModal>
      </p>
    )
  }
  if (item.wayback_path) {
    details.push(
      <p>
        Source:{' '}
        <NewWindowLink href={'https://web.archive.org' + item.wayback_path}>
          Wayback Machine
        </NewWindowLink>
      </p>
    )
  }
  return details
}

// What is gone above a comment, each 'removed' or 'deleted'
export interface GoneAbove {
  parent?: string
  post?: string
}

const getGoneAboveText = ({ parent, post }: GoneAbove) => {
  if (parent && post) {
    return parent === post
      ? `Its parent and post were ${post}`
      : `Its parent was ${parent}, its post ${post}`
  }
  return parent ? `Its parent was ${parent}` : `Its post was ${post}`
}

export interface Happened {
  gone_above?: GoneAbove
  [key: string]: any
}

// Whether there is a label to show for it
export const somethingHappened = ({ gone_above = {}, ...item }: Happened) =>
  Boolean(
    getAction(item) ||
    item.locked ||
    item.quarantine ||
    item.removal_reason ||
    gone_above.parent ||
    gone_above.post ||
    isTemporarilyVisible(item)
  )

// Beside the label of a comment the extension found collapsed: that it was
// checked a while ago
const CollapseChecked = item => {
  const check = getCollapseCheck(item)
  return check?.isOld ? (
    <span
      className="checked"
      title={check.utc && new Date(check.utc * 1000).toString()}
    >
      <Icon name="clock" small />
      {check.text}
    </span>
  ) : null
}

// What happened to a post or a comment, one label for each thing
const RemovedBy = ({ gone_above = {}, ...item }: Happened) => {
  const action = getAction(item)
  return (
    <>
      {action && (
        <ActionLabel
          action={action}
          meta={getOwnMeta(item, action)}
          details={getDetails(item, action)}
        >
          {getLabelText(item, action)}
        </ActionLabel>
      )}
      {action === COLLAPSED && <CollapseChecked {...item} />}
      {item.locked && action !== LOCKED && <ActionLabel action={LOCKED} />}
      {item.removal_reason && (
        <ActionLabel action={ANTI_EVIL_REMOVED}>
          {`${REMOVAL_META[ANTI_EVIL_REMOVED].label} ${item.removal_reason}`}
        </ActionLabel>
      )}
      {(gone_above.parent || gone_above.post) && (
        <ActionLabel action={ORPHANED}>
          {getGoneAboveText(gone_above)}
        </ActionLabel>
      )}
      {isTemporarilyVisible(item) && (
        <LabelButton
          dialog={{
            title: TEMPORARILY_VISIBLE,
            content: (
              <p>This comment is only visible {temporarilyVisibleUntil}</p>
            ),
          }}
        >
          {TEMPORARILY_VISIBLE}
        </LabelButton>
      )}
      <QuarantinedLabel quarantine={item.quarantine} />
    </>
  )
}

const LOOKS = {
  [ANTI_EVIL_REMOVED]: 'removed-label',
  [MOD_OR_AUTOMOD_REMOVED]: 'removed-label',
  [AUTOMOD_REMOVED]: 'removed-label',
  [UNKNOWN_REMOVED]: 'removed-label',
  [AUTOMOD_REMOVED_MOD_APPROVED]: 'approved',
  [APPROVED]: 'approved',
  [USER_REMOVED]: 'deleted-label',
}

// A click anywhere on a label opens what it means
const LabelButton = ({ look = '', desc = '', dialog, children }) => {
  const { openModal } = React.useContext(ModalContext)
  return (
    <button
      type="button"
      className={`label ${look}`}
      title={desc}
      onClick={() => openModal(dialog)}
    >
      <span>{children}</span>
      <span className="help" aria-hidden="true">
        ?
      </span>
    </button>
  )
}

export const ActionLabel = ({
  action,
  meta = ALL_ACTIONS_META[action],
  details = [],
  children = undefined,
}: {
  action: string
  meta?: ActionMeta
  details?: React.ReactNode[]
  children?: string
}) => {
  const dialog = details.length
    ? {
        title: meta.label,
        content: (
          <>
            <ActionHelp meta={meta} />
            {details.map((detail, i) => (
              <div key={i}>{detail}</div>
            ))}
          </>
        ),
      }
    : { hash: `action_${action}_help` }
  return (
    <LabelButton look={LOOKS[action]} desc={meta.desc} dialog={dialog}>
      {children || meta.label}
    </LabelButton>
  )
}

export const QuarantinedLabel = ({ quarantine }) =>
  quarantine ? (
    <LabelButton
      look="quarantined-label"
      dialog={{
        title: 'Quarantined',
        content: (
          <p>
            Reddit shows this subreddit only after a warning.{' '}
            <NewWindowLink href="https://reddit.zendesk.com/hc/en-us/articles/360043069012-Quarantined-Subreddits">
              More info
            </NewWindowLink>
          </p>
        ),
      }}
    >
      Quarantined
    </LabelButton>
  ) : null

export default RemovedBy
