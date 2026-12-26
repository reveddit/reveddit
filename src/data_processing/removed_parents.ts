import { getPostWithComments } from 'api/reddit'
import { getTransportStatus } from 'api/reddit/status'
import {
  commentIsDeleted,
  commentIsRemoved,
  postIsDeleted,
  postIsRemoved,
  sortCreatedAsc,
} from 'utils'

// Finds replies whose parent comment or post was removed. Reddit doesn't say so with
// the reply, only in its thread, so this asks for one small part of a thread
// per reply. It runs only when someone clicks.

export const REPLIES_PER_SEARCH = 20

// Asked for already, whatever came of it
const checked = new Set<string>()
// No answer yet. These go last, so that one of them never holds up the others.
const failed = new Set<string>()

const isReply = item =>
  item.name.startsWith('t1_') && item.parent_id?.startsWith('t1_')

// Newest first, whatever order the page has
export const getUncheckedReplies = items =>
  items
    .filter(
      item =>
        isReply(item) &&
        !item.removed &&
        !item.deleted &&
        !checked.has(item.name)
    )
    .sort(
      (a, b) =>
        Number(failed.has(a.name)) - Number(failed.has(b.name)) ||
        sortCreatedAsc(b, a)
    )

// Whether it found something
const markWhatIsGone = async item => {
  const { post, comments } = await getPostWithComments({
    threadID: item.link_id.slice(3),
    commentID: item.id,
    context: 1,
  })
  checked.add(item.name)
  const parent = comments[item.parent_id.slice(3)]
  const parentIsRemoved = Boolean(parent) && commentIsRemoved(parent)
  // What authors deleted themselves is no moderator's doing, so that alone
  // isn't a find. Beside something removed, it is said too.
  if (!parentIsRemoved && !postIsRemoved(post)) {
    return false
  }
  if (parentIsRemoved) {
    item.parent_removed_label = 'removed'
  } else if (parent && commentIsDeleted(parent)) {
    item.parent_removed_label = 'deleted'
  }
  if (postIsRemoved(post)) {
    item.post_removed_label = 'removed'
  } else if (postIsDeleted(post)) {
    item.post_removed_label = 'deleted'
  }
  return true
}

// Reddit answered, and doesn't show this one thread: it is gone, or its
// subreddit is private. With an API key the answer itself says so.
const threadIsNotShown = error =>
  /^refused \((403|404)\)$/.test(getTransportStatus('bridge')) ||
  [403, 404].includes(Number(error?.status || error?.error)) ||
  /\b(private|banned|quarantined|forbidden)\b/i.test(
    String(error?.data?.reason || error?.reason || error?.message || '')
  )

// One after another: the extension has room for 100 requests in 10 minutes
export const findRemovedParents = async ({
  global,
  isStopped,
  onProgress,
}: {
  global: any
  isStopped: () => boolean
  onProgress: (progress: { numChecked: number; total: number }) => void
}) => {
  const replies = getUncheckedReplies(global.getState().items).slice(
    0,
    REPLIES_PER_SEARCH
  )
  const total = replies.length
  let numChecked = 0
  let numFound = 0
  let hasFailed = false
  onProgress({ numChecked, total })
  for (const reply of replies) {
    if (isStopped()) {
      break
    }
    try {
      if (await markWhatIsGone(reply)) {
        numFound += 1
        // a new list, so that the page counts again
        await global.setState({ items: [...global.getState().items] })
      }
    } catch (error) {
      if (!threadIsNotShown(error)) {
        console.error(error)
        failed.add(reply.name)
        hasFailed = true
        break
      }
      checked.add(reply.name)
    }
    numChecked += 1
    onProgress({ numChecked, total })
  }
  return { numChecked, numFound, hasFailed }
}
