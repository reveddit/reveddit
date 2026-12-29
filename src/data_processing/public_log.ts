import {
  AUTOMOD_REMOVED,
  MOD_OR_AUTOMOD_REMOVED,
  USER_REMOVED,
} from 'components/common/RemovedBy'
import { isStandIn, titleSaysRemoved } from 'utils'

// Some subreddits make their moderators' log public. It names what was removed,
// so it is where a subreddit's list starts from.
//
// The list needs more than the log has, such as points, and whether something
// is still removed. Since October 2026 Reddit gives that only to those who have
// an API key. For everyone else, a card is made of what the log itself says.

// An action in the log, or a post from the subreddit's list of spam
export interface LogEntry {
  id: string
  created_utc: number
  subreddit: string
  link_id: string
  target_permalink: string
  action?: string
  target_fullname?: string
  target_author?: string
  target_title?: string
  target_body?: string
  mod?: string
  details?: string
  [key: string]: any
}

type Log = Record<string, LogEntry>

const getName = ({ target_fullname, name }: LogEntry): string =>
  target_fullname || name || ''

// The list of spam has only posts, also where comments were asked for
export const getEntriesOfKind = (log: Log, kind: 't1' | 't3'): Log =>
  Object.fromEntries(
    Object.entries(log || {}).filter(([, entry]) =>
      getName(entry).startsWith(kind + '_')
    )
  )

export const isBot = (mod = '') => /^(automoderator|bot)$/i.test(mod)

const getTitle = ({ target_title, title }: Partial<LogEntry>) =>
  target_title || title

// Reddit writes over the title of a removed post. The log may still have it.
export const restoreTitle = post => {
  const title = getTitle(post.modlog || {})
  if (
    post.removed &&
    titleSaysRemoved(post.title) &&
    title &&
    !isStandIn(title)
  ) {
    post.title = title
  }
}

export const getModlog = (entry: LogEntry) => ({
  author: entry.target_author,
  title: getTitle(entry),
  body: entry.target_body,
  link_id: entry.link_id,
  created_utc: entry.created_utc,
  mod: entry.mod || (entry.automodActionReason ? 'AutoModerator' : entry.mod),
  details: entry.details,
  log_source: entry.log_source,
  action: entry.action || '',
  automodActionReason: entry.automodActionReason || '',
})

// The log says when something was removed, not when it was written
const getTime = ({ action, created_utc }: LogEntry) =>
  action
    ? { created_utc, prefix: 'removed ', only_in_log: true }
    : { created_utc }

const getStatus = ({ action, mod, removed_by_category }: LogEntry) => {
  if (['author', 'deleted'].includes(removed_by_category)) {
    return { deleted: true, removedby: USER_REMOVED }
  }
  const byMod = action ? !isBot(mod) : removed_by_category === 'moderator'
  return {
    removed: true,
    removedby: byMod ? MOD_OR_AUTOMOD_REMOVED : AUTOMOD_REMOVED,
  }
}

export const NO_TITLE = 'A post without a title'

const getPostFields = ({
  title,
  target_title = title,
  selftext,
  target_body = selftext,
  url,
  domain,
  score,
  num_comments,
}: LogEntry) => ({
  title: target_title || NO_TITLE,
  selftext: target_body || '',
  ...(url && { url }),
  ...(domain && { domain }),
  ...(Number.isFinite(score) && { score }),
  ...(Number.isFinite(num_comments) && { num_comments }),
})

const getCommentFields = ({
  link_id,
  target_title,
  target_body,
  target_permalink,
}: LogEntry) => {
  const path = target_permalink.split('/')
  return {
    body: target_body || '',
    link_id,
    // as Reddit writes it in the address
    link_title: target_title || (path[5] || '').replace(/_/g, ' ').trim(),
    link_permalink: path.slice(0, 6).join('/') + '/',
  }
}

// Newest first
export const getItemsFromLog = (entries: LogEntry[]) =>
  entries
    .filter(({ over_18 }) => !over_18)
    .map(entry => {
      const name = getName(entry)
      return {
        name,
        id: entry.id,
        subreddit: entry.subreddit,
        author: entry.target_author || entry.author || '[deleted]',
        permalink: entry.target_permalink,
        removed_by_category: entry.removed_by_category,
        modlog: getModlog(entry),
        ...getTime(entry),
        ...getStatus(entry),
        ...(name.startsWith('t3_')
          ? getPostFields(entry)
          : getCommentFields(entry)),
      }
    })
    .sort((a, b) => b.created_utc - a.created_utc)
