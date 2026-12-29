import {
  getComments as getRedditComments,
  getItems as getRedditItems,
  getSubredditAbout,
} from 'api/reddit'
import { getModerators } from 'api/reveddit'
import { getCommentsBySubreddit as pushshiftGetCommentsBySubreddit } from 'api/pushshift'
import {
  getKeptLogKind,
  getModlogsPromises,
  getPublicLogKind,
  NO_LOG,
} from 'api/common'
import {
  commentIsDeleted,
  commentIsRemoved,
  postIsDeleted,
  postIsRemoved,
  titleSaysRemoved,
} from 'utils'
import {
  AUTOMOD_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
  MOD_OR_AUTOMOD_REMOVED,
  UNKNOWN_REMOVED,
  NOT_REMOVED,
  ANTI_EVIL_REMOVED,
  AUTOMOD_LATENCY_THRESHOLD,
} from 'components/common/RemovedBy'
import { LogEntry, getModlog, isBot } from 'data_processing/public_log'
import { combinedGetItemsBySubredditOrDomain } from 'data_processing/subreddit_posts'

// ---------------------------------------------------------------------------
// Lightweight interfaces for the Reddit/Pushshift/Modlog shapes used here.
// Using index signatures so extra fields pass through without complaint.
// ---------------------------------------------------------------------------

export interface CommentRecord {
  id: string
  name?: string
  link_id?: string
  subreddit?: string
  removed?: boolean
  deleted?: boolean
  archive_processed?: boolean
  link_title?: string
  body?: string
  author?: string
  created_utc?: number
  retrieved_on?: number
  permalink?: string
  parent_id?: string
  removedby?: string
  modlog?: ModlogEntry
  from_add_user?: boolean
  removal_reason?: string
  over_18?: boolean
  [key: string]: any
}

interface PostRecord {
  title?: string
  whitelist_status?: string
  over_18?: boolean
  over18?: boolean
  is_robot_indexable?: boolean
  name?: string
  link_flair_text?: string
  created_utc?: number
  score?: number
  url?: string
  num_comments?: number
  author?: string
  quarantine?: boolean
  subreddit_subscribers?: number
  [key: string]: any
}

interface ModlogItem {
  id?: string
  link_id?: string
  target_author?: string
  target_body?: string
  created_utc?: number
  mod?: string
  details?: string
  log_source?: string
  action?: string
  automodActionReason?: string
  [key: string]: any
}

interface ModlogEntry {
  author?: string
  body?: string
  link_id?: string
  created_utc?: number
  mod?: string
  details?: string
  log_source?: string
  action?: string
  automodActionReason?: string
}

export type CommentMap = Record<string, CommentRecord>
export type PostMap = Record<string, PostRecord>
type ModlogMap = Record<string, ModlogItem>

export const retrieveRedditComments_and_combineWithPushshiftComments = (
  pushshiftComments: CommentMap
) => {
  return getRedditComments({
    objects: pushshiftComments,
  }).then((redditComments: CommentMap) => {
    return combinePushshiftAndRedditComments(pushshiftComments, redditComments)
  })
}

const copy_fields = [
  'permalink',
  'score',
  'controversiality',
  'locked',
  'collapsed',
  'edited',
  'subreddit_subscribers',
  'quarantine',
  'url',
  'link_title',
  // below fields added for modlog comments that may not appear in pushshift yet
  // and were added to the pushshiftComments object
  'subreddit',
  'created_utc',
  'parent_id',
]

const copy_if_value_fields = [
  'distinguished',
  'stickied',
  'author_fullname',
  'removal_reason',
  'from_add_user',
  'reveddit_note',
]

export const initializeComment = (comment, post) => {
  if (
    post &&
    post.author === comment.author &&
    comment.author !== '[deleted]'
  ) {
    comment.is_op = true
  }
  comment.replies = []
  comment.ancestors = {}
}

const markRemoved = (redditComment, commentToMark, is_reddit = false) => {
  const commentSaysRemoved = commentIsRemoved(redditComment)
  if (
    redditComment.removed ||
    commentSaysRemoved ||
    redditComment.removal_reason
  ) {
    commentToMark.removed = true
    if (redditComment.removal_reason) {
      commentToMark.removedby_evil = ANTI_EVIL_REMOVED
      if (commentSaysRemoved) {
        commentToMark.removedby = UNKNOWN_REMOVED
      }
    } else if (is_reddit) {
      commentToMark.removedby = UNKNOWN_REMOVED
    }
  } else if (commentIsDeleted(redditComment)) {
    commentToMark.deleted = true
  }
}

export const set_link_permalink = (revedditComment, redditComment) => {
  revedditComment.link_permalink =
    redditComment.permalink.split('/').slice(0, 6).join('/') + '/'
}

export const combinePushshiftAndRedditComments = (
  pushshiftComments: CommentMap,
  redditComments: CommentMap,
  requirePushshiftData = false,
  post: PostRecord | undefined = undefined
) => {
  const combinedComments: CommentMap = {}
  if (!requirePushshiftData) {
    Object.values(redditComments).forEach(comment => {
      initializeComment(comment, post)
      combinedComments[comment.id] = comment
      markRemoved(comment, comment, true)
    })
  }
  // Replace pushshift data with reddit and mark removedby
  Object.values(pushshiftComments).forEach(ps_comment => {
    const redditComment = redditComments[ps_comment.id]
    if (redditComment) {
      markRemoved(redditComment, ps_comment)
    }
    ps_comment.name = 't1_' + ps_comment.id // name needed for info page render
    initializeComment(ps_comment, post)
    if (ps_comment.archive_processed) {
      combinedComments[ps_comment.id] = ps_comment
    } else if (redditComment !== undefined) {
      setupCommentMeta(ps_comment, redditComment)
      combinedComments[ps_comment.id] = ps_comment
    } else {
      // known issue: r/all/comments?before=1538269380 will show some comments whose redditComment has no data
      //              looks like spam that was removed
      //console.log(ps_comment.id)
    }
  })

  console.log(`Pushshift: ${Object.keys(pushshiftComments).length} comments`)
  console.log(`Reddit: ${Object.keys(redditComments).length} comments`)
  return combinedComments
}

// if dont_overwrite is true and target[field] is not '' or null, then the field's value won't be copied
// this allows displaying the originally archived value, if one exists, and only showing the live value if it doesn't overwrite a previous one
export const copyFields = (
  fields,
  source,
  target,
  if_value = false,
  dont_overwrite = false
) => {
  for (const field of fields) {
    if (!if_value || (source[field] && (!dont_overwrite || !target[field]))) {
      target[field] = source[field]
    }
  }
}

const setupCommentMeta = (archiveComment, redditComment) => {
  const retrievalLatency = archiveComment.retrieved_on
    ? archiveComment.retrieved_on - archiveComment.created_utc
    : 9999
  set_link_permalink(archiveComment, redditComment)
  copyFields(copy_fields, redditComment, archiveComment)
  copyFields(copy_if_value_fields, redditComment, archiveComment, true)
  // copying body and author for when publicmodlogs is the initial source of data (as opposed to pushshift)
  copyFields(
    ['author_flair_text', 'body', 'author'],
    redditComment,
    archiveComment,
    true,
    true
  )
  if (!redditComment.link_title) {
    archiveComment.link_title = redditComment.permalink
      .split('/')[5]
      .replace(/_/g, ' ')
  }
  if (typeof redditComment.num_comments !== 'undefined') {
    archiveComment.num_comments = redditComment.num_comments
  }
  if (!redditComment.deleted) {
    const modlog = archiveComment.modlog
    const modlog_says_bot_removed = modlogSaysBotRemoved(modlog, redditComment)
    if (archiveComment.body) {
      // Some pushshift comments have body = [deleted] whereas reddit has [removed]
      // In this case, use reddit's value
      if (commentIsDeleted(archiveComment)) {
        archiveComment.body = redditComment.body
      }
      // on r/subreddit/comments pages this is inaccurate b/c modlogs are only combined with the first set of results from pushshift
      // so, the 'temporarily visible' tag there is missing for older comments
      // works fine on thread pages: when combine is done, all results from pushshift are available to compare with modlogs
      archiveComment.archive_body_removed_before_modlog_copy =
        commentIsRemoved(archiveComment)
    } else if (modlog && !commentIsRemoved(modlog)) {
      //handles case where the archive has no record of the comment
      archiveComment.archive_body_removed_before_modlog_copy = true
    }
    if (
      modlog &&
      !archiveComment.from_add_user &&
      !redditComment.removal_reason
    ) {
      archiveComment.author = modlog.author
      archiveComment.body = modlog.body
    }
    if (archiveComment.body && archiveComment.author) {
      archiveComment.archive_body_removed = commentIsRemoved(archiveComment)
    }
    //- redditComments with .from_add_user=true will have .removed=true and, unintuitively, ! commentIsRemoved()
    //  so, ! commentIsRemoved() by itself is not sufficient to check removal status at this point
    if (!commentIsRemoved(redditComment) && !redditComment.removed) {
      if (!archiveComment.removed) {
        if (archiveComment.archive_body_removed || modlog_says_bot_removed) {
          archiveComment.removedby = AUTOMOD_REMOVED_MOD_APPROVED
        } else {
          archiveComment.removedby = NOT_REMOVED
        }
      }
      archiveComment.author = redditComment.author
      archiveComment.body = redditComment.body
    } else {
      //- comments removed by reddit, but not by a moderator, will also have .removed=true and ! commentIsRemoved(),
      //  which makes them land in this block. Do not add a mod/auto label for those
      if (!redditComment.removal_reason || commentIsRemoved(redditComment)) {
        if (
          archiveComment.archive_body_removed ||
          !archiveComment.retrieved_on
        ) {
          if (
            retrievalLatency <= AUTOMOD_LATENCY_THRESHOLD ||
            modlog_says_bot_removed
          ) {
            archiveComment.removedby = AUTOMOD_REMOVED
          } else {
            archiveComment.removedby = UNKNOWN_REMOVED
          }
        } else if (modlog_says_bot_removed) {
          archiveComment.removedby = AUTOMOD_REMOVED
        } else {
          archiveComment.removedby = MOD_OR_AUTOMOD_REMOVED
        }
      }
      // comments from add_user should always override whatever is in the archive
      if (redditComment.from_add_user && !redditComment.removal_reason) {
        archiveComment.author = redditComment.author
        archiveComment.body = redditComment.body
      }
    }
  } else if (commentIsDeleted(redditComment)) {
    // modlog entries that were later deleted by the user didn't have author and body fields,
    // causing errors in later processing where those fields are assumed to exist
    archiveComment.author = redditComment.author
    archiveComment.body = redditComment.body
  }

  archiveComment.archive_processed = true
}

// Using Pushshift (getPushshiftPostsForCommentData) may be faster, but it is missing the quarantine field in submissions data
export const getPostDataForComments = ({
  comments,
  link_ids_set,
}: {
  comments?: CommentMap
  link_ids_set?: Record<string, boolean>
} = {}) => {
  if (!link_ids_set) {
    link_ids_set = Object.values(comments!).reduce<Record<string, boolean>>(
      (map, obj) => ((map[obj.link_id!] = true), map),
      {}
    )
  }
  return getRedditItems({
    ids: Object.keys(link_ids_set),
    key: 'name',
  }).catch(() => {
    console.error('Unable to retrieve full titles from reddit')
  })
}

// What an address says once Reddit changed it along with the title
const SAYS_REMOVED =
  /^(removed|deleted)( by (moderator|user|reddit( (on account|in response)\b.*)?))?$/i

// Reddit writes over the title of a removed post, but a comment's address may
// still have that title's words, if it had any with letters
const keepsTitleFromAddress = ({ link_title }, post) => {
  const words = (link_title || '').trim()
  return (
    postIsRemoved(post) &&
    titleSaysRemoved(post.title) &&
    Boolean(words) &&
    !SAYS_REMOVED.test(words)
  )
}

export const applyPostAndParentDataToComment = (
  postData,
  comment,
  applyPostLabels = true
) => {
  const post = postData[comment.link_id]
  if (post.title && !keepsTitleFromAddress(comment, post)) {
    comment.link_title = post.title
  }
  comment.link_flair_text = post.link_flair_text
  comment.link_created_utc = post.created_utc
  comment.link_score = post.score
  if (post.url) {
    comment.url = post.url
  }
  if (typeof post.num_comments !== 'undefined') {
    comment.num_comments = post.num_comments
  }
  ;['quarantine', 'subreddit_subscribers'].forEach(field => {
    comment[field] = post[field]
  })
  if (
    'author' in post &&
    post.author === comment.author &&
    comment.author !== '[deleted]'
  ) {
    comment.is_op = true
  }
  if (!post.over_18 && !comment.over_18 && applyPostLabels) {
    if (!post.is_robot_indexable) {
      if (postIsDeleted(post)) {
        comment.post_removed_label = 'deleted'
      } else {
        comment.post_removed_label = 'removed'
      }
    }
    const parent = postData[comment.parent_id]
    if (comment.parent_id && parent && comment.parent_id.slice(0, 2) === 't1') {
      if (commentIsRemoved(parent)) {
        comment.parent_removed_label = 'removed'
      } else if (commentIsDeleted(parent)) {
        comment.parent_removed_label = 'deleted'
      }
    }
  }
}

export const getRevdditComments = ({
  pushshiftComments,
  subreddit_about_promise = Promise.resolve({}),
}) => {
  const postDataPromise = getPostDataForComments({
    comments: pushshiftComments,
  })
  const combinePromise =
    retrieveRedditComments_and_combineWithPushshiftComments(pushshiftComments)
  return Promise.all([
    postDataPromise,
    combinePromise,
    subreddit_about_promise,
  ]).then(values => {
    const show_comments: CommentRecord[] = []
    const postData = values[0] as PostMap | undefined
    const combinedComments = values[1] as CommentMap
    const subredditAbout = (values[2] || {}) as PostRecord
    Object.values(combinedComments).forEach(comment => {
      if (postData && comment.link_id in postData) {
        const post_thisComment = postData[comment.link_id]
        if (
          !(
            post_thisComment.whitelist_status === 'promo_adult_nsfw' &&
            (comment.removed || comment.deleted)
          )
        ) {
          applyPostAndParentDataToComment(
            postData,
            comment,
            !subredditAbout.over18
          )
          show_comments.push(comment)
        }
      } else {
        show_comments.push(comment)
      }
    })
    return show_comments
  })
}

export const copyModlogItemsToArchiveItems = (
  modlogsItems: ModlogMap,
  archiveItems: CommentMap
) => {
  for (const ml_item of Object.values(modlogsItems)) {
    const id = ml_item.id
    if (!id) {
      continue
    }
    const link_id = ml_item.link_id
    const archive_item = archiveItems[id]
    const modlog = getModlog(ml_item as LogEntry)
    if (archive_item) {
      archive_item.modlog = modlog
    } else {
      archiveItems[id] = { id, link_id, modlog }
    }
  }
}

export const combinedGetCommentsBySubreddit = args => {
  return combinedGetItemsBySubredditOrDomain({
    ...args,
    kind: 't1',
    pushshiftQueryFn: pushshiftGetCommentsBySubreddit,
    postProcessCombine_Fn: getRevdditComments,
    postProcessCombine_ItemsArgName: 'pushshiftComments',
  })
}

// Why Reddit doesn't show a subreddit, as far as can be told. Mostly there is
// only a status to go by. 404 is for one that is banned and for a name that
// nobody has. 403 is for one that is private or quarantined, and for a browser
// that Reddit refuses everything. An empty answer is what a failed read gives,
// and the reads after it tell what is wrong.
export const getReason = (about, moderators) => {
  const reason = about.reason || moderators.reason
  if (/^(private|banned|quarantined)$/.test(reason)) {
    return reason
  }
  if (about.error === 403 || about.message === 'Forbidden') {
    return 'forbidden'
  }
  // for a name that nobody has taken, Reddit can also answer with a search
  return about.error === 404 || about.children ? 'no_subreddit' : ''
}

// The moderators' log can be public even so
const hasReadableLog = subreddit =>
  getPublicLogKind(subreddit).then(
    kind => kind === 'read',
    () => false
  )

export const setSubredditMeta = async (
  subreddit,
  global,
  // whether the page can show something from the log alone
  startsFromLog = false
) => {
  const moderators_promise = getModerators(subreddit)
  // for a quarantined one, Reddit's answer is thrown
  const subreddit_about_promise = getSubredditAbout(subreddit).catch(answer => {
    if (answer.reason !== 'quarantined') {
      throw answer
    }
    return { ...answer, quarantine: true }
  })
  let over18 = false
  let quarantined = false
  const setQuarantined = value => {
    quarantined = value
  }
  const subreddit_lc = subreddit.toLowerCase()
  await Promise.all([moderators_promise, subreddit_about_promise])
    .catch(e => {
      if (e.reason === 'quarantined') {
        setQuarantined(true)
      }
      return Promise.all([moderators_promise, subreddit_about_promise])
    })
    .then(async ([moderators, subreddit_about]) => {
      const reason = getReason(subreddit_about, moderators)
      // The extension gives these two reasons from 0.0.6.10 on. Before that it
      // gave only the status, and the page asked for the log. With a visitor's
      // own key, which always gave them, the page never asked for more.
      const isGivenReason = /^(private|quarantined)$/.test(reason)
      const mayHaveLog =
        reason === 'forbidden' ||
        (startsFromLog && isGivenReason && subreddit_about.viaExtension)
      if (reason && !(mayHaveLog && (await hasReadableLog(subreddit)))) {
        throw Object.assign(new Error(`r/${subreddit}: ${reason}`), { reason })
      }
      over18 = subreddit_about.over18
      if (
        !quarantined &&
        Object.prototype.hasOwnProperty.call(subreddit_about, 'quarantine')
      ) {
        setQuarantined(subreddit_about.quarantine)
      }
      global.setState({
        moderators: { [subreddit_lc]: moderators },
        over18,
        quarantined,
      })
    })
  return { subreddit_about_promise }
}

// What a subreddit's page starts from: whether its log can be read, and what
// Reddit says about it. This site knows the first without Reddit, so the page
// doesn't wait for Reddit to say that there is none.
export const lookUpSubreddit = async (subreddit, global) => {
  const setPublicLog = publicLog => global.setState({ publicLog })
  const kept = getKeptLogKind(subreddit)
  if (kept) {
    setPublicLog(kept)
  }
  const publicLog_promise = getPublicLogKind(subreddit)
  publicLog_promise.then(setPublicLog, () => {})
  const { subreddit_about_promise } = await setSubredditMeta(
    subreddit,
    global,
    true
  )
  return { publicLog: await publicLog_promise, subreddit_about_promise }
}

// That the log isn't there is an answer too. Trying again wouldn't change it, so
// the page doesn't offer that.
export const finishFromLog = (items_promise, global) =>
  items_promise.then(global.returnSuccess, error => {
    if (error.reason !== NO_LOG) {
      throw error
    }
    return global.returnSuccess({ publicLog: 'gone' })
  })

export const getRevdditCommentsBySubreddit = async (
  subreddit,
  global,
  archive_times_promise
) => {
  const { n, before, before_id, after } = global.getState()

  // those came from Pushshift
  if (subreddit === 'all') {
    return global.returnSuccess()
  }
  const { publicLog, subreddit_about_promise } = await lookUpSubreddit(
    subreddit,
    global
  )
  if (publicLog !== 'read') {
    return global.returnSuccess()
  }
  const modlogs_promises = await getModlogsPromises(subreddit, 'comments')
  await archive_times_promise
  const archiveTimes = global.getState().archiveTimes
  return finishFromLog(
    combinedGetCommentsBySubreddit({
      global,
      subreddit,
      n,
      before,
      before_id,
      after,
      subreddit_about_promise,
      modlogs_promises,
      archiveTimes,
    }),
    global
  )
}

export const modlogSaysBotRemoved = (modlog, item) =>
  modlog &&
  (isBot(modlog.mod) ||
    // removed so soon after it was written that nobody can have read it
    (!item.only_in_log &&
      modlog.created_utc - item.created_utc <= AUTOMOD_LATENCY_THRESHOLD))
