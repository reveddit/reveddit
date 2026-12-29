import {
  queryUserPage,
  usernameAvailable,
  getModeratedSubreddits,
  getUserAbout,
  OVERVIEW,
  SUBMITTED,
  COMMENTS,
  GILDED,
} from 'api/reddit'
import { endBridgePause } from 'api/reddit/bridge'
import { getWhosePage } from 'api/reddit/ownPage'
import { getMissingComments } from 'api/reveddit'
import {
  getCommentsByID,
  getPostsByID,
  post_fields_for_user_page_lookup,
  comment_fields_for_user_page_lookup,
} from 'api/pushshift'
import {
  AUTOMOD_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
  MOD_OR_AUTOMOD_REMOVED,
  UNKNOWN_REMOVED,
  NOT_REMOVED,
  ANTI_EVIL_REMOVED,
  NO_LABEL,
  AUTOMOD_LATENCY_THRESHOLD,
  isRemovedByStaff,
} from 'components/common/RemovedBy'
import {
  itemIsRemovedOrDeleted,
  commentIsRemoved,
  isComment,
  isPost,
  SimpleURLSearchParams,
} from 'utils'
import { setMissingCommentMeta } from 'data_processing/missing_comments'
import { showOwnersView } from 'data_processing/ownersView'

function _lookupAndSetRemovedBy(global) {
  const comment_ids = []
  const post_ids = []
  const comments_removedBy_undefined = []
  const posts_removedBy_undefined = []
  const gs = global.getState()
  gs.items.forEach(item => {
    if (item.removedby === undefined && !item.unknown) {
      if (isComment(item)) {
        comments_removedBy_undefined.push(item)
        comment_ids.push(item.id)
      } else if (isPost(item)) {
        posts_removedBy_undefined.push(item)
        post_ids.push(item.id)
      }
    }
  })
  let comments_promise = Promise.resolve()
  if (comments_removedBy_undefined.length) {
    comments_promise = getCommentsByID({
      ids: comment_ids,
      fields: comment_fields_for_user_page_lookup,
    }).then(ps_comments => {
      setRemovedBy(comments_removedBy_undefined, ps_comments)
    })
  }
  let posts_promise = Promise.resolve()
  if (posts_removedBy_undefined.length) {
    posts_promise = getPostsByID({
      ids: post_ids,
      fields: post_fields_for_user_page_lookup,
    }).then(ps_posts => {
      setRemovedBy(posts_removedBy_undefined, ps_posts)
    })
  }

  return Promise.all([comments_promise, posts_promise])
}

// this can handle posts or comments but not both together
// should change ps_autoremoved_map key if want to do both at same time
// - the fix: check for existence of a field that's always existed in one
//      but not the other, e.g. link_id is in all PS comments and not in submissions
function setRemovedBy(items_removedBy_undefined, ps_items) {
  items_removedBy_undefined.forEach(item => {
    const ps_item = ps_items[item.id]
    if (ps_item) {
      const retrievalLatency = ps_item.retrieved_on - ps_item.created_utc
      const archiveRemoved = itemIsRemovedOrDeleted(ps_item, false)
      if (ps_item.author_flair_text) {
        item.author_flair_text = ps_item.author_flair_text
      }
      if (item.removed) {
        if (archiveRemoved) {
          if (retrievalLatency <= AUTOMOD_LATENCY_THRESHOLD) {
            item.removedby = AUTOMOD_REMOVED
          } else {
            item.removedby = UNKNOWN_REMOVED
          }
        } else {
          // when archive item is not removed, it's less likely to have been auto-removed.
          // so, regardless of retrieval latency, can mark as mod removed
          item.removedby = MOD_OR_AUTOMOD_REMOVED
        }
      } else if (archiveRemoved) {
        item.removedby = AUTOMOD_REMOVED_MOD_APPROVED
      } else {
        item.removedby = NOT_REMOVED
      }
    } else if (item.removed) {
      item.removedby = UNKNOWN_REMOVED
    } else {
      item.removedby = NOT_REMOVED
    }
    if (item.removal_reason && isComment(item) && !item.rev_mod_removed) {
      // Reset the status for comments only removed by Reddit (that is, not also removed by moderators)
      // Easier to overwrite this value here than modify above code.
      item.removedby = NO_LABEL
    }
  })
}
const blankMissingComments = { comments: {} }
let missing_comments_promise = Promise.resolve(blankMissingComments)

const acceptable_kinds = [OVERVIEW, COMMENTS, SUBMITTED, GILDED, '']
const acceptable_sorts = ['new', 'top', 'controversial', 'hot']

const isKnownKind = kind => acceptable_kinds.includes(kind)

// Which list to ask for. A link made for one item names the one before or after
// it (itemAddresses.ts). Where both are comments, or both posts, the item has the
// same place among those alone, and once Reddit refuses its data, only there can
// the extension find it: Reddit's web pages have comments and posts apart.
const getListKind = (kind, { show, after, before }) => {
  const [prefix] = /^t[13]_(?=[a-z0-9]+$)/.exec(show) || []
  const isBoth = !kind || kind === OVERVIEW
  // an address can have a number in their place (state.ts parseType)
  if (!isBoth || !prefix || !String(after || before).startsWith(prefix)) {
    return kind
  }
  return prefix === 't1_' ? COMMENTS : SUBMITTED
}

// Each item's neighbors of its own kind, for the link to it. A pinned post leads
// its list, whatever stands beside it.
const setNeighborsOfKind = items => {
  for (const ofKind of [items.filter(isComment), items.filter(isPost)]) {
    ofKind.forEach((item, i) => {
      const prev = ofKind[i - 1]
      item.prevOfKind = prev?.stickied ? undefined : prev?.name
      item.nextOfKind = ofKind[i + 1]?.name
    })
  }
}

export const getRevdditUserItems = async (user, kind, global) => {
  const gs = global.getState()
  let { sort } = gs
  const { before, after, t, limit, all } = gs
  const pathParts = window.location.pathname.split('/')
  const badKind = !isKnownKind(kind)
  const badSort = !acceptable_sorts.includes(sort)
  const badPath = pathParts.length > 5
  if (badKind || badSort || badPath) {
    let path = pathParts.slice(0, 4).join('/')
    const params = new SimpleURLSearchParams(window.location.search)
    if (badKind) {
      kind = ''
      path = pathParts.slice(0, 3).join('/')
    }
    if (badSort) {
      params.delete('sort')
      sort = 'new'
      // for the pages after this one
      global.setState({ sort })
    }
    if (path.slice(-1) !== '/') {
      path += '/'
    }
    window.history.replaceState(
      null,
      null,
      path + params.toString() + window.location.hash
    )
  }
  // only request missing comments once. this will always resolve immediately
  await missing_comments_promise.then(({ comments }) => {
    if (Object.keys(comments).length === 0) {
      missing_comments_promise = getMissingComments({ limit: 200 }).catch(
        () => {
          return blankMissingComments
        }
      )
    }
  })
  getModeratedSubreddits(user)
    .then(moderated_subreddits => global.setState({ moderated_subreddits }))
    .catch(() => {})
  // Asked at once, so that the list waits for the answer as little as possible
  const whosePage_promise = getWhosePage(user)
  const about_promise = getUserAbout(user)
    .then(user_about => user_about && global.setState({ user_about }))
    .catch(() => {})
  await global.setState({ whosePage: await whosePage_promise })
  await getItems(
    user,
    kind,
    global,
    sort,
    before,
    after,
    t,
    all ? 100 : limit,
    all,
    about_promise
  )
  if (!global.getState().items.length) {
    // An account with karma and no items most likely hides them, so an empty
    // page waits for the answer that says how much karma it has
    await about_promise
  }
  return global.returnSuccess()
}

// The next page of the list, or all that is left of it
export const loadMoreUserItems = async (user, kind, global, all = false) => {
  const { sort, t, limit, userNext, error } = global.getState()
  if (error) {
    // only a click asks for more after a failure
    endBridgePause()
  }
  await global.setLoading({
    error: false,
    userIssueDescription: '',
    ...(all && { all }),
  })
  await getItems(
    user,
    isKnownKind(kind) ? kind : '',
    global,
    sort,
    '',
    userNext,
    t,
    all ? 100 : limit,
    all
  )
  // a failure has left its reason in the state by now
  return global.setSuccess()
}

// What each of getItems's problems means for the page
const getLoadProblem = (userIssueDescription = '', { outcome }: any = {}) => {
  const reasons = {
    'does not exist': 'nobody',
    deleted_shadowbanned: 'gone',
    not_shown: 'not_shown',
    suspended: 'suspended',
  }
  const reason = reasons[userIssueDescription]
  return {
    isConnection: !reason,
    ...(reason && { reason }),
    message: userIssueDescription
      .replace(/^ERROR: /, '')
      .replace('transport_failed', ''),
    outcome,
  }
}

// How to read the next page of the list. One's own is read as its owner sees
// it, or as others do if the extension refuses the first page. The other pages
// come the way the first one did, so that all of it says the same about what
// was removed. Others get nothing of an account that only its owner can see.
const getAsOwner = ({ whosePage, readAsOwner, num_pages }) => {
  if (whosePage.own !== 'yes') {
    return ''
  }
  if (whosePage.hiddenSince) {
    return 'only'
  }
  if (num_pages === 0) {
    return 'first'
  }
  return readAsOwner ? 'only' : ''
}

const getItems = async (
  user,
  kind,
  global,
  sort,
  before = '',
  after = '',
  time,
  limit,
  all = false,
  about_promise = Promise.resolve()
) => {
  const gs = global.getState()
  const { userCommentsByPost } = gs
  let { oldestTimestamp, newestTimestamp } = gs
  const data: any = await queryUserPage({
    user,
    kind: getListKind(kind, gs),
    sort,
    before,
    after,
    t: time,
    limit,
    asOwner: getAsOwner(gs),
  })
  if ('error' in data) {
    let user_issue_description
    if (data.error == 404) {
      const avail = await usernameAvailable(user)
      if (avail === true) {
        user_issue_description = 'does not exist'
      } else if (avail === false) {
        // a taken name that 404s: deleted or shadowbanned.
        // Telling those apart needs reddit's HTML profile page, which
        // api.reveddit.com can no longer fetch (reddit blocks its IP)
        user_issue_description = 'deleted_shadowbanned'
      } else {
        // it can also be a name that nobody ever had
        user_issue_description = 'not_shown'
      }
    } else if (data.message?.toLowerCase() == 'forbidden') {
      user_issue_description = 'suspended'
    } else if (data.message) {
      user_issue_description = 'ERROR: ' + data.message
    }
    return global.setError({
      userIssueDescription: user_issue_description,
      loadProblem: getLoadProblem(user_issue_description),
    })
  }
  if (!Array.isArray(data?.items)) {
    // no data and no HTTP error to report: every reddit transport failed.
    // (A real 429 arrives as data.message above, via the API-key path.)
    // Or the account is suspended: Reddit refuses its list the way it refuses
    // a blocked visitor, and only the account's own page says which it is.
    await about_promise
    const problem = global.getState().user_about?.is_suspended
      ? 'suspended'
      : 'transport_failed'
    return global.setError({
      userIssueDescription: problem,
      loadProblem: getLoadProblem(problem, data),
    })
  }
  const { comments: missingComments } = await missing_comments_promise
  const num_pages = gs.num_pages + 1
  const items = gs.items
  // A profile lists only its owner's items. The name as reddit spells it,
  // when an item shows it
  const owner =
    data.items.find(item => item.author?.toLowerCase() === user.toLowerCase())
      ?.author || user

  data.items.forEach((item, i) => {
    item.rev_position = items.length + i
    if (item.removal_reason) {
      item.removed = true
      item.removedby_evil = ANTI_EVIL_REMOVED
    }
    if (!oldestTimestamp) {
      if (!item.stickied || !data.after) {
        oldestTimestamp = item.created_utc
      }
      newestTimestamp = item.created_utc
    } else if (item.created_utc > newestTimestamp) {
      newestTimestamp = item.created_utc
    } else if (item.created_utc < oldestTimestamp) {
      // item.stickied is never true here b/c stickied items appear first in the list
      oldestTimestamp = item.created_utc
    }
    if (isPost(item)) {
      if (itemIsRemovedOrDeleted(item, false)) {
        item.removed = true
        if (isRemovedByStaff(item)) {
          item.removedby_evil = ANTI_EVIL_REMOVED
        }
      }
    } else {
      // Reddit's own listing never reads [removed] by [deleted]: it leaves a
      // profile's removed comments out for others and shows them to their
      // author as if nothing happened. The extension's bridge rewrites the
      // ones its monitoring confirmed removed (and, for a moderator, the ones
      // removed in their communities) to how logged-out visitors see them in
      // their threads. The author is the profile's owner.
      if (commentIsRemoved(item)) {
        item.removed = true
        item.author = owner
      }
      if (item.link_author === item.author) {
        item.is_op = true
      }
      if (item.id in missingComments) {
        setMissingCommentMeta(item, missingComments)
      }
      if (!userCommentsByPost[item.link_id]) {
        userCommentsByPost[item.link_id] = []
      }
      userCommentsByPost[item.link_id].push(item)
    }
    // After the above, which goes by what others see
    if (data.asOwner) {
      showOwnersView(item)
    }
    if (items.length > 0) {
      const prevItem = items[items.length - 1]
      if (!prevItem.stickied) {
        item.prev = prevItem.name
      }
    }
    items.push(item)
  })
  // [...items] would be more clear here than slice() but it gives syntax error for some reason
  items
    .slice()
    .reverse()
    .forEach((item, index, array) => {
      if (index > 0) {
        item.next = array[index - 1].name
      }
    })
  // gilded ones stand beside others than in the list of comments, or of posts
  if (kind !== GILDED) {
    setNeighborsOfKind(items)
  }
  await global.setState({
    items,
    num_pages,
    readAsOwner: Boolean(data.asOwner),
    userNext: data.after,
    oldestTimestamp,
    newestTimestamp,
  })
  // "Load all" can be pressed while a page is on its way
  if (data.after && (all || global.getState().all)) {
    return getItems(user, kind, global, sort, '', data.after, time, 100, true)
  }
  return data.after
}
