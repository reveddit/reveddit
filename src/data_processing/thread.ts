import {
  combinePushshiftAndRedditComments,
  copyModlogItemsToArchiveItems,
} from 'data_processing/comments'
import { markModsAndAdmins } from 'data_processing/accounts'
import { combineRedditAndPushshiftPost } from 'data_processing/posts'
import { restoreTitle } from 'data_processing/public_log'
import {
  getPost as getPushshiftPost,
  getCommentsByThread as getPushshiftCommentsByThread,
  commentsByThreadReturnValueDefaults,
  PUSHSHIFT_MAX_COUNT_PER_QUERY,
} from 'api/pushshift'
import {
  getComments as getRedditComments,
  getPostWithComments as getRedditPostWithComments,
  getModlogsComments,
  getModlogsPosts,
} from 'api/reddit'
import { getAuth } from 'api/reddit/auth'
import {
  submitMissingComments,
  getUmodlogsThread,
  getModerators,
  getCommentsByThread,
  getArchivedCommentsByID,
} from 'api/reveddit'
import { redditLimiter, pushshiftLimiter } from 'api/common'
import {
  convertPathSub,
  replaceAmpGTLT,
  sortCreatedAsc,
  validAuthor,
  commentIsRemoved,
  commentIsDeleted,
  isCommentID,
} from 'utils'
import {
  AddUserParam,
  AddUserItem,
  getUserCommentsForPost,
  addUserComments,
  addUserComments_and_updateURL,
} from 'data_processing/RestoreComment'
import {
  localSort_types,
  filter_pageType_defaults,
  create_qparams,
} from 'state'

const NumAddUserItemsToLoadAtFirst = 10
const numCommentsWithPost = 200 // lower threshold returns more "more" comment IDs. unclear why
// What else to ask Reddit for in a long thread, once someone wants more of it.
// Each answer has up to 500 comments, and about half of those are new.
// From a web page, up to 100, and the same ones each time for the same order.
const SORTS_FOR_MORE = ['top', 'new', 'old', 'controversial']
const MAX_COMMENTS_PER_ANSWER = 500
const NumPushshiftResultsConsideredAsFull = PUSHSHIFT_MAX_COUNT_PER_QUERY * 0.8
const archiveError = false

export const ignoreArchiveErrors_comments = () =>
  ignoreArchiveErrors(commentsByThreadReturnValueDefaults)

const ignoreArchiveErrors = (returnValue = {}) => {
  // archiveError = true // disabled error reporting since Pushshift is no longer publicly accessible
  // clone here so that the passed in object doesn't get used later and potentially modified
  return JSON.parse(JSON.stringify(returnValue))
}

// Since October 2026 Reddit looks comments up by their IDs only for those with
// an API key. For anyone else, a thread shows what came with it, and the page
// says how much of it is missing.
const lookUpComments = async (ids: string[]) => {
  try {
    return { comments: await getRedditComments({ ids }), isRefused: false }
  } catch (error) {
    console.warn('Reddit did not look up comments by ID', error)
    return { comments: {}, isRefused: true }
  }
}

const NO_COMMENTS = {
  comments: {},
  moreComments: {},
  moreCommentIDs: {},
}

const REASONS = { 403: 'forbidden', 404: 'no_thread' }

// Where Reddit gives no reason, its number still tells something. With an API
// key, its answer is the error.
const nameReason = error => {
  const { status, error: code, reason, data } = error
  if (!reason && !data?.reason) {
    error.reason = REASONS[status] || REASONS[code]
  }
  throw error
}

// Those that can be shown. An archive or a person's page may also have some
// from elsewhere in the thread.
export const getItemsInTree = commentTree =>
  commentTree.flatMap(comment => [comment, ...getItemsInTree(comment.replies)])

// maps reddit sort value to reveddit sort
const sortMap = {
  controversial: { localSort: localSort_types.controversiality1 },
  new: { localSort: localSort_types.date },
  old: { localSort: localSort_types.date, localSortReverse: true },
}

const scheduleAddUserItems = addUserItems =>
  addUserItems.map(item => redditLimiter.schedule(() => item.query()))

const processAddUserPromises = async (
  promises,
  combinedComments,
  reddit_post
) => {
  return await Promise.all(promises).then(userPages =>
    getUserCommentsForPost(reddit_post, combinedComments, userPages)
  )
}

const addRemainingRedditComments_andCombine = async (
  reddit_post,
  pushshiftComments,
  redditComments,
  ids,
  user_comments,
  add_user = undefined,
  updateURL = false
) => {
  let isRefused = false
  if (ids.length) {
    const found = await lookUpComments(ids)
    isRefused = found.isRefused
    Object.assign(redditComments, found.comments)
  }
  // consider: change this logic to update combinedComments incrementally rather than recreating it from scratch
  // currently, combinePushshiftAndRedditComments() is called 3x or 4x:
  //     once with only reddit comments
  //     once with all Pushshift comments and some reddit comments
  //     once with all Pushshift comments and remaining reddit comments
  //     (depends..) once if we found any removed leaf comments
  // The third call, here, could simply update based on the remainingRedditComments
  // To do that, would need to use early_combinedComments as the basis for a return value
  const combinedComments = combinePushshiftAndRedditComments(
    pushshiftComments,
    redditComments,
    false,
    reddit_post
  )
  let changed, new_add_user
  if (updateURL) {
    ;({ new_add_user, changed } = addUserComments_and_updateURL(
      user_comments,
      combinedComments,
      add_user
    ))
  } else {
    ;({ changed } = addUserComments(user_comments, combinedComments))
  }
  return { combinedComments, changed, new_add_user, isRefused }
}

export const getRevdditThreadItems = async (
  threadID,
  commentID,
  context,
  add_user,
  user_kind,
  user_sort,
  user_time,
  before,
  after,
  subreddit,
  global,
  archive_times_promise,
  getToken,
  jumpToLinked
) => {
  // The check for bots takes seconds, and only this site's own server wants its
  // token. So it runs while Reddit answers, and what Reddit has shows meanwhile.
  const token_promise = getToken().catch(() => undefined)
  const getArchivedComments = async question =>
    getCommentsByThread({ ...question, turnstile_token: await token_promise })
  // the address as this load left it
  let path = window.location.pathname
  // Someone may go on to another page of the site while this loads, and that one
  // has its own title and address
  const isOnThread = () =>
    window.location.pathname.includes('/comments/' + threadID)
  const setTitle = ({ title }) => {
    if (isOnThread()) {
      document.title = replaceAmpGTLT(title)
    }
  }
  const { localSort, localSortReverse, ps_after } = global.getState()
  let { quarantined } = global.getState()
  const ps_after_set = ps_after
    ? new Set(ps_after.split(',').slice(0, 20))
    : new Set()
  const ps_after_list = ps_after ? [...ps_after_set] : []
  const sort = create_qparams().get('sort') // don't get this value from state. it's used elsewhere w/a default value 'new' which isn't desired here
  const localStateForURLUpdate =
    sortMap[sort] &&
    localSort === filter_pageType_defaults.localSort.thread &&
    !localSortReverse
      ? sortMap[sort]
      : {}
  const sortsForRedditCommentThreadQuery = sort ? sort.split(',') : ['new']
  let pushshift_comments_promise: Promise<any> = Promise.resolve({})
  let reveddit_comments_promise: Promise<any> = Promise.resolve({})
  const pushshift_remaining_promises = []
  const schedulePsAfter = async this_ps_after => {
    await archive_times_promise
    const archiveTimes = global.getState().archiveTimes
    pushshift_remaining_promises.push(
      pushshiftLimiter.schedule(() =>
        getPushshiftCommentsByThread({
          link_id: threadID,
          after: this_ps_after,
          archiveTimes,
        }).catch(ignoreArchiveErrors_comments)
      )
    )
  }
  if (ps_after) {
    for (const this_ps_after of ps_after_list) {
      await schedulePsAfter(this_ps_after)
    }
  }
  await getAuth()
  const add_user_promises = [],
    add_user_promises_remainder = []
  const add_user_authors = {}
  if (add_user) {
    const addUserItems = new AddUserParam({ string: add_user }).getItems()
    const addUserItems_first = addUserItems.slice(
      0,
      NumAddUserItemsToLoadAtFirst
    )
    add_user_promises.push(...scheduleAddUserItems(addUserItems_first))
    const addUserItems_remainder = addUserItems.slice(
      NumAddUserItemsToLoadAtFirst
    )
    add_user_promises_remainder.push(
      ...scheduleAddUserItems(addUserItems_remainder)
    )
    Object.assign(
      add_user_authors,
      addUserItems.reduce((map, item) => ((map[item.author] = 1), map), {})
    )
  }
  let root_comment_promise: Promise<any> = Promise.resolve({ comments: {} })
  let pushshift_post_promise = Promise.resolve(undefined)
  if (commentID) {
    root_comment_promise = lookUpComments([commentID])
  }
  const uModlogs_promise = getUmodlogsThread(subreddit, threadID)
  const reddit_pwc_baseArgs = {
    threadID,
    subreddit,
    commentID,
    context,
    limit: numCommentsWithPost,
  }
  const reddit_pwc_promise = getRedditPostWithComments({
    ...reddit_pwc_baseArgs,
    sort: 'top',
  }).then(
    async ({
      post: reddit_post,
      comments: redditComments,
      moreComments,
      oldestComment,
      moreCommentIDs,
      numLeftOut,
      fromPages,
    }) => {
      // No token: moderators/ is not Turnstile-gated (the page's one token
      // is single-use and belongs to thread-comments/ below).
      const moderators_promise = getModerators(reddit_post.subreddit)
      const modlogs_comments_promise = getModlogsComments({
        subreddit: reddit_post.subreddit,
        link_id: reddit_post.id,
        limit: 500,
      })
      const modlogs_posts_promise = getModlogsPosts({
        subreddit: reddit_post.subreddit,
        link_id: reddit_post.id,
      })
      setTitle(reddit_post)
      if (reddit_post.quarantine && !quarantined) {
        quarantined = true
        // the URL marks the thread as quarantined, so a shared link shows it from the start
        localStateForURLUpdate.quarantined = true
      }
      const resetPath = (commentID?: any) => {
        // Someone may have gone on by now, to a comment or to another page
        if (window.location.pathname !== path) {
          return
        }
        const commentPath = commentID ? commentID + '/' : ''
        window.history.replaceState(
          null,
          null,
          convertPathSub(reddit_post.permalink) +
            commentPath +
            window.location.search +
            window.location.hash
        )
        path = window.location.pathname
      }
      if ((window.location.pathname.match(/\//g) || []).length < 6) {
        resetPath()
      }
      const post_without_pushshift_data = combineRedditAndPushshiftPost(
        reddit_post,
        undefined
      )

      // comments/article lookup may return no comments if a comment is removed,
      // so, need to query the root comment separately so that pushshift comments
      // lookup can make use of its created_utc
      let oldest_comment_promise = Promise.resolve(oldestComment)
      if (!Object.keys(oldestComment).length && commentID) {
        oldest_comment_promise = root_comment_promise.then(({ comments }) => {
          Object.assign(redditComments, comments)
          return comments[commentID] || {}
        })
      }
      oldestComment = await oldest_comment_promise
      const reddit_comments_promises = [
        Promise.resolve({
          comments: redditComments,
          moreComments,
          moreCommentIDs,
        }),
      ]
      let root_comment_id
      await archive_times_promise
      const archiveTimes = global.getState().archiveTimes
      if (commentID) {
        root_comment_id = oldestComment.id
        const after = oldestComment.created_utc - 1
        // The focused comment's archive.org search runs from RestoreComment, which shows its progress
        reveddit_comments_promise = getArchivedComments({
          comment_id: commentID,
          link_id: threadID,
          after,
          root_comment_id,
          num_comments: reddit_post.num_comments,
          post_created_utc: reddit_post.created_utc,
        })
        pushshift_comments_promise = pushshiftLimiter.schedule(() =>
          getPushshiftCommentsByThread({
            link_id: threadID,
            after: after,
            archiveTimes,
          }).catch(ignoreArchiveErrors_comments)
        )
      } else {
        pushshift_comments_promise = pushshiftLimiter.schedule(() =>
          getPushshiftCommentsByThread({
            link_id: threadID,
            after: reddit_post.created_utc - 1,
            archiveTimes,
          }).catch(ignoreArchiveErrors_comments)
        )
        reveddit_comments_promise = getArchivedComments({
          link_id: threadID,
          after,
          root_comment_id,
          num_comments: reddit_post.num_comments,
          post_created_utc: reddit_post.created_utc,
        })
      }
      pushshift_post_promise = pushshiftLimiter.schedule(() =>
        getPushshiftPost({ id: threadID, archiveTimes }).catch(
          ignoreArchiveErrors
        )
      )
      const { user_comments, newComments: remainingRedditIDs } =
        await processAddUserPromises(
          add_user_promises,
          redditComments,
          post_without_pushshift_data
        )
      const { combinedComments, isRefused } =
        await addRemainingRedditComments_andCombine(
          post_without_pushshift_data,
          {},
          redditComments,
          Object.keys(remainingRedditIDs),
          user_comments
        )

      const commentTree = createCommentTree(
        threadID,
        root_comment_id,
        combinedComments
      )
      // Add 100 to threshhold b/c if post.num_comments <= numCommentsWithPost, first call could return
      // numCommentsWithPost and second call (sort by 'new') might return 50.
      // In that case you still need to call api/info, getting 100 items per request.
      // Needs more testing, setting numCommentsWithPost=500 seemed slower than 100
      const otherSorts =
        reddit_post.num_comments > numCommentsWithPost + 100 && !commentID
          ? sortsForRedditCommentThreadQuery
          : []
      await global
        .setState({
          ...localStateForURLUpdate,
          threadPost: post_without_pushshift_data,
          items: getItemsInTree(commentTree),
          itemsLookup: combinedComments,
          commentTree,
          initialFocusCommentID: commentID,
          numLeftOut,
          // but those whose web page this load has read, or is about to
          sortsForMore: SORTS_FOR_MORE.filter(
            sort =>
              !fromPages || commentID || !['top', ...otherSorts].includes(sort)
          ),
          quarantined,
        })
        .then(() => {
          if (Object.keys(localStateForURLUpdate).length) {
            global.updateURLFromGivenState('thread', {
              ...localStateForURLUpdate,
            })
          }
        })
      jumpToLinked({ isFirstView: true })
      reddit_comments_promises.push(
        ...otherSorts.map(sort =>
          getRedditPostWithComments({
            ...reddit_pwc_baseArgs,
            sort,
          }).catch(error => {
            // the page has the first answer, so it does without this one
            console.warn('Reddit did not give more comments', error)
            return NO_COMMENTS
          })
        )
      )
      return {
        reddit_post,
        root_comment_id,
        reddit_comments_promises,
        resetPath,
        reveddit_comments_promise,
        pushshift_comments_promise,
        moderators_promise,
        modlogs_comments_promise,
        modlogs_posts_promise,
        user_comments,
        isRefused,
        numLeftOut,
      }
    },
    nameReason
  )

  const addArchivedPost = async ({ reddit_post, modlogs_posts_promise }) => {
    const modlogsPosts = await modlogs_posts_promise
    const ps_post = await pushshift_post_promise
    const uModlogsItems = await uModlogs_promise
    const uModlogsPost = uModlogsItems.posts[threadID]
    const combined_post = combineRedditAndPushshiftPost(reddit_post, ps_post)
    let modlog
    if (combined_post.id in modlogsPosts || uModlogsPost) {
      modlog = modlogsPosts[combined_post.id] || uModlogsPost
      combined_post.modlog = modlog
      restoreTitle(combined_post)
    }
    setTitle(combined_post)
    const ps_exists_and_has_selftext = ps_post && 'selftext' in ps_post
    if (
      combined_post.removed &&
      (combined_post.is_self || ps_exists_and_has_selftext)
    ) {
      // publicmodlogs entries carry no body, so target_body can be undefined.
      // Only override selftext from a source that actually has one, otherwise
      // fall through (leaving e.g. reddit's '[removed]') instead of blanking it.
      if (modlog && modlog.target_body != null) {
        combined_post.selftext = modlog.target_body
      } else if (uModlogsPost && uModlogsPost.target_body != null) {
        combined_post.selftext = uModlogsPost.target_body
      } else if (ps_exists_and_has_selftext) {
        combined_post.selftext = ps_post.selftext
      }
    }
    return global
      .setState({ threadPost: combined_post })
      .then(() => combined_post)
  }
  // when there is no post, the next line says so
  reddit_pwc_promise.then(addArchivedPost, () => {})
  const {
    reddit_post,
    reddit_comments_promises,
    resetPath,
    moderators_promise,
    modlogs_comments_promise,
    user_comments,
    isRefused: wasRefusedAtFirst,
  } = await reddit_pwc_promise
  let { root_comment_id, numLeftOut } = await reddit_pwc_promise
  const redditCommentsResults = await Promise.all(reddit_comments_promises)
  const redditComments = {},
    moreComments = {},
    moreCommentIDs = {}
  for (const {
    comments: thisRC,
    moreComments: thisMC,
    moreCommentIDs: thisMCIDs,
  } of redditCommentsResults) {
    Object.assign(redditComments, thisRC)
    Object.assign(moreComments, thisMC)
    Object.assign(moreCommentIDs, thisMCIDs)
  }
  const [firstAnswer, ...otherAnswers] = redditCommentsResults
  if (
    otherAnswers.some(({ comments }) =>
      Object.keys(comments).some(id => !firstAnswer.comments[id])
    )
  ) {
    // a long thread's other comments don't wait for the archive either
    const { combinedComments } = await addRemainingRedditComments_andCombine(
      reddit_post,
      {},
      redditComments,
      [],
      user_comments
    )
    const commentTree = createCommentTree(
      threadID,
      root_comment_id,
      combinedComments
    )
    await global.setState({
      items: getItemsInTree(commentTree),
      itemsLookup: combinedComments,
      commentTree,
    })
    jumpToLinked()
  }
  const pushshiftResult = await pushshift_comments_promise
  const { comments: pushshiftComments } = pushshiftResult
  let { last: last_ps_created_utc } = pushshiftResult
  const revedditComments = await reveddit_comments_promise
  const modlogsComments = await modlogs_comments_promise
  const uModlogsItems = await uModlogs_promise
  const { comments: rootComment } = await root_comment_promise
  if (rootComment[commentID] && !redditComments[commentID]) {
    redditComments[commentID] = rootComment[commentID]
  }
  // await pushshift_remaining_promises, put the results into pushshiftComments
  // an alternate code location for this is after the next global.setState
  // the reason to put it here is,
  //     (a) the focus comment lookup may preempt user page lookups which often add to URL despite not finding target content
  //     (b) these lookups are fast enough now
  const remainingPushshiftResults = await Promise.all(
    pushshift_remaining_promises
  )
  let last_ps_comment_created_utc = last_ps_created_utc
  let num_comments_in_last_ps_query = Object.keys(pushshiftComments).length
  for (const { comments, last } of remainingPushshiftResults) {
    Object.assign(pushshiftComments, comments)
    const comments_length = Object.keys(comments).length
    if (last > last_ps_comment_created_utc && comments_length) {
      last_ps_comment_created_utc = last
      num_comments_in_last_ps_query = comments_length
    }
  }

  let new_ps_after = ps_after
  if (
    last_ps_created_utc &&
    reddit_post.num_comments > num_comments_in_last_ps_query &&
    num_comments_in_last_ps_query > NumPushshiftResultsConsideredAsFull
  ) {
    let this_psComments
    let next_ps_after = (last_ps_created_utc - 1).toString()
    // if the first next_ps_after was already queried, start from most recent ps comment
    // (only if the last query had a nearly full result)
    if (ps_after_set.has(next_ps_after)) {
      next_ps_after = (last_ps_comment_created_utc - 1).toString()
    }
    // loop for all comments until result is less than max response size (indicating there are no more results)
    while (!ps_after_set.has(next_ps_after)) {
      ps_after_set.add(next_ps_after)
      const { comments, last } = await pushshiftLimiter.schedule(() =>
        getPushshiftCommentsByThread({
          link_id: threadID,
          after: next_ps_after,
        }).catch(ignoreArchiveErrors_comments)
      )
      this_psComments = comments
      last_ps_created_utc = last
      Object.assign(pushshiftComments, this_psComments)
      new_ps_after = global.get_updated_ps_after(next_ps_after, new_ps_after)
      if (
        Object.keys(this_psComments).length <
        NumPushshiftResultsConsideredAsFull
      ) {
        break
      }
      next_ps_after = (last_ps_created_utc - 1).toString()
    }
  }

  for (const c of Object.values(revedditComments) as any[]) {
    const psComment = pushshiftComments[c.id]
    if (
      !psComment ||
      commentIsRemoved(psComment) ||
      commentIsDeleted(psComment)
    ) {
      pushshiftComments[c.id] = c
    }
  }
  copyModlogItemsToArchiveItems(modlogsComments, pushshiftComments)
  //copy uModlogs items last b/c:
  // 1. these will overwrite any previous modlogs items
  // 2. the content will probably be retrievable in the future, since lookup method is by link ID.
  //    And, when log_source == u_modlogs, then 'temporarily visible' label is not shown
  copyModlogItemsToArchiveItems(uModlogsItems.comments, pushshiftComments)
  const focusComment_reddit = redditComments[commentID]

  // fill in focus comment: not needed when querying for all pushshift results
  // if (focusComment_reddit && commentIsRemoved(focusComment_reddit)
  //     && (! focusComment_pushshift ||
  //         (commentIsRemoved(focusComment_pushshift)
  //           && ! focusComment_pushshift.retrieved_on))) {
  //   const focusComment_ps_after = (focusComment_reddit.created_utc - 1).toString()
  //   if (! ps_after_list.includes(focusComment_ps_after)) {
  //     await schedulePsAfter(focusComment_ps_after)
  //     new_ps_after = global.get_updated_ps_after(focusComment_ps_after)
  //   }
  // }

  const focusComment_pushshift = pushshiftComments[commentID]

  const add_user_promises_forURL = []
  if (!focusComment_pushshift && !focusComment_reddit) {
    if (commentID) {
      // Reddit was only asked for that one
      numLeftOut = reddit_post.num_comments
    }
    commentID = undefined
    root_comment_id = undefined
    resetPath()
  } else {
    resetPath(commentID)
    if (focusComment_pushshift) {
      const focusCommentAuthor = focusComment_pushshift.author
      if (
        focusComment_reddit &&
        commentIsRemoved(focusComment_reddit) &&
        validAuthor(focusCommentAuthor) &&
        !add_user_authors[focusCommentAuthor]
      ) {
        //if the focus comment is removed, and the author does not appear in the add_user parameter,
        //check for edits on the author's user page. Any edits will cause the URL to update
        const aui = new AddUserItem({ author: focusCommentAuthor })
        add_user_promises_forURL.push(aui.query())
      }
    }
  }
  const origRedditComments = { ...redditComments }
  const early_combinedComments = combinePushshiftAndRedditComments(
    pushshiftComments,
    redditComments,
    false,
    reddit_post
  )
  // those that only their authors' pages have are on the page already
  for (const comment of user_comments) {
    early_combinedComments[comment.id] ||= comment
  }
  const early_commentTree = createCommentTree(
    threadID,
    root_comment_id,
    early_combinedComments,
    false
  )
  await global.setState({
    items: getItemsInTree(early_commentTree),
    itemsLookup: early_combinedComments,
    commentTree: early_commentTree,
    initialFocusCommentID: commentID,
    numLeftOut,
    ps_after: new_ps_after,
  })
  jumpToLinked()

  const {
    user_comments: user_comments_forURL,
    newComments: remainingRedditIDs,
  } = await processAddUserPromises(
    add_user_promises_forURL,
    early_combinedComments,
    reddit_post
  )

  // <---- await pushshift_remaining_promises alternate code location ---->

  // when commentID is set, do additional checking to see if added comments would be in the tree or not
  Object.values(pushshiftComments)
    .sort(sortCreatedAsc)
    .forEach((archiveComment: any) => {
      const id = archiveComment.id
      const parentID =
        archiveComment.parent_id?.substr(0, 2) === 't1'
          ? archiveComment.parent_id.substr(3)
          : null
      if (
        !(id in redditComments) &&
        (!commentID ||
          archiveComment.wayback_path ||
          (parentID &&
            (parentID in redditComments || parentID in remainingRedditIDs)))
      ) {
        remainingRedditIDs[id] = 1
        // add missing parents.
        // previously, a single pushshift request would return all comments for a thread, so this wasn't necessary
        // now the number of comments retrieved per request is limited to 100.
        // adding parents is an easy way to fix some broken chains
        // without making extra requests to pushshift for all comments
        if (
          !commentID &&
          parentID &&
          !(parentID in redditComments) &&
          !(parentID in remainingRedditIDs)
        ) {
          remainingRedditIDs[parentID] = 1
        }
      }
    })
  // update 2024/06/10: pushshift comments is now always empty, so it can be ignored
  for (const id of Object.keys(moreCommentIDs)) {
    if (!redditComments[id]) {
      remainingRedditIDs[id] = 1
    }
  }

  const { combinedComments, isRefused } =
    await addRemainingRedditComments_andCombine(
      reddit_post,
      pushshiftComments,
      redditComments,
      Object.keys(remainingRedditIDs),
      user_comments
    )
  const { new_add_user, changed } = isOnThread()
    ? addUserComments_and_updateURL(
        user_comments_forURL,
        combinedComments,
        add_user,
        'new',
        'all'
      )
    : {
        new_add_user: undefined,
        ...addUserComments(user_comments_forURL, combinedComments),
      }
  //could: check if pushshiftComments has any parent_ids that are not in combinedComments
  //      and do a reddit query for these. Possibly query twice if the result has items whose parent IDs
  //      are not in combinedComments after adding the result of the first query
  const logErrorsHere = add_user_promises_remainder.length ? false : true
  const commentTree = createCommentTree(
    threadID,
    root_comment_id,
    combinedComments,
    logErrorsHere
  )
  const stateObj = {
    items: getItemsInTree(commentTree),
    itemsLookup: combinedComments,
    commentTree,
    add_user: new_add_user || add_user,
    add_user_on_page_load: 0,
  }

  const processAUP_addRemaining_combine = async (
    promises,
    combinedComments_input
  ) => {
    const { user_comments, newComments } = await processAddUserPromises(
      promises,
      combinedComments_input,
      reddit_post
    )
    const { combinedComments, changed } =
      await addRemainingRedditComments_andCombine(
        reddit_post,
        pushshiftComments,
        redditComments,
        Object.keys(newComments),
        user_comments
      )
    return { combinedComments, changed }
  }

  let commentsUpdated_treeNotYetRebuilt = false
  const remaining_removed_comment_ids = []
  let oldestRemainingRemovedComment = undefined
  for (const c of Object.values(stateObj.itemsLookup)) {
    if (c.score != 1 && !revedditComments[c.id] && commentIsRemoved(c)) {
      remaining_removed_comment_ids.push(c.id)
      if (
        !oldestRemainingRemovedComment ||
        c.created_utc < oldestRemainingRemovedComment.created_utc
      ) {
        oldestRemainingRemovedComment = c
      }
    }
  }
  if (remaining_removed_comment_ids.length) {
    await archive_times_promise
    if (
      global.getState().archiveTimes?.beta_comment >
      oldestRemainingRemovedComment.created_utc
    ) {
      const remainingRemovedComments = await getArchivedCommentsByID(
        remaining_removed_comment_ids
      )
      combinePushshiftAndRedditComments(
        remainingRemovedComments,
        redditComments,
        true,
        reddit_post
      )
      Object.assign(stateObj.itemsLookup, remainingRemovedComments)
      commentsUpdated_treeNotYetRebuilt = true
    }
  }
  const missing = []
  markTreeMeta(
    // whether these are missing or removed takes a lookup to tell
    isRefused || wasRefusedAtFirst ? null : missing,
    origRedditComments,
    moreComments,
    commentTree,
    reddit_post.num_comments,
    root_comment_id,
    commentID
  )
  if (missing.length) {
    submitMissingComments(missing)
  }
  const moderators = await moderators_promise
  const subreddit_lc = reddit_post.subreddit.toLowerCase()
  stateObj.add_user_on_page_load += changed.length
  const updateState = {
    moderators: { [subreddit_lc]: moderators },
    numCommentsNotLoaded: Object.keys(moreCommentIDs).filter(
      id => !stateObj.itemsLookup[id]
    ).length,
  }
  Object.assign(stateObj, updateState)
  if (add_user_promises_remainder.length || commentsUpdated_treeNotYetRebuilt) {
    if (!commentsUpdated_treeNotYetRebuilt) {
      // only update state earlier when tree has already been rebuilt
      await global.setState(stateObj)
    }
    if (add_user_promises_remainder.length) {
      // n.b. removed comments whose entries (1) were not discovered via reddit and pushshift normal + beta lookups, and
      //                                     (2) are discovered here via add_user
      //      may have incorrect removedby labels. 'beta' has the correct retrieved_utc but we never looked up those IDs there.
      //      This will be resolved in the future when pushshift updates its api
      const { combinedComments: combinedComments_2, changed: changed_2 } =
        await processAUP_addRemaining_combine(
          add_user_promises_remainder,
          stateObj.itemsLookup
        )
      stateObj.itemsLookup = combinedComments_2
      stateObj.add_user_on_page_load += changed_2.length
    }
    // NOTE: previous TODO: if removed_leaf_comments_promise exists, do not run this createCommentTree() when removed_leaf_comments_promise is set
    //       To do that, instead of storing comment objects in replies array,
    //       just store the IDs and use commentsLookup to retrieve them when used
    //  WHY: The previous "if (removed_leaf_comments_promise) {" code did not change reply IDs, it only changed the objects that represent them
    const commentTree_2 = createCommentTree(
      threadID,
      root_comment_id,
      stateObj.itemsLookup,
      true
    )
    stateObj.commentTree = commentTree_2
    stateObj.items = getItemsInTree(commentTree_2)
    if (commentsUpdated_treeNotYetRebuilt) {
      await global.setState(stateObj)
    }
  }
  //set success/failure after everything from the archive is returned,
  //pushshift_post_promise will time out, and it only sends a request for self posts, so it's okay to wait for this non-critical request
  await pushshift_post_promise
  if (!archiveError) {
    return global.returnSuccess(stateObj)
  } else {
    return global.returnError(stateObj)
  }
}

// More of a long thread than came with the page, for one request. If all of
// that is here already, it asks in the next order too.
export const loadMoreComments = async global => {
  const { threadPost, sortsForMore } = global.getState()
  const [sort, ...otherSorts] = sortsForMore
  const { comments, numLeftOut } = await getRedditPostWithComments({
    threadID: threadPost.id,
    subreddit: threadPost.subreddit,
    limit: MAX_COMMENTS_PER_ANSWER,
    sort,
  })
  // what the page has by now, with the words found meanwhile
  const { items: itemsBefore, itemsLookup } = global.getState()
  const others = (Object.entries(comments) as [string, any][]).filter(
    ([id]) => !itemsLookup[id] || itemsLookup[id].is_unconfirmed
  )
  const newComments = combinePushshiftAndRedditComments(
    {},
    Object.fromEntries(others),
    false,
    threadPost
  )
  // those that only their authors' pages had until now
  addUserComments(
    others.flatMap(([id]) => itemsLookup[id] || []),
    newComments
  )
  const allComments = { ...itemsLookup, ...newComments }
  const commentTree = createCommentTree(threadPost.id, undefined, allComments)
  const items = getItemsInTree(commentTree)
  await global.setState({
    items,
    itemsLookup: allComments,
    commentTree,
    numLeftOut,
    sortsForMore: otherSorts,
  })
  if (items.length === itemsBefore.length && numLeftOut && otherSorts.length) {
    return loadMoreComments(global)
  }
  return markModsAndAdmins(global)
}

// A page opened from a comment's link has a tree that starts there, or a few
// comments above it. This puts the one above in the tree, if it is loaded.
export const insertParent = (child_id, global) => {
  const { commentTree, itemsLookup } = global.getState()
  const child = itemsLookup[child_id]
  const parent =
    isCommentID(child.parent_id) && itemsLookup[child.parent_id.slice(3)]
  if (!parent || !commentTree.some(({ id }) => id === child_id)) {
    return Promise.resolve()
  }
  if (!parent.replies.some(({ id }) => id === child_id)) {
    parent.replies.push(child)
  }
  addAncestor(child, parent.id)
  return global.setState({ commentTree: [parent] })
}

const addAncestor = (descendant, ancestor_id) => {
  descendant.ancestors[ancestor_id] = true
  for (const reply of descendant.replies) {
    addAncestor(reply, ancestor_id)
  }
}

const maxDepth = 9
const markTreeMeta = (
  missing,
  origRedditComments,
  moreComments,
  comments,
  post_numComments,
  root_comment_id,
  focusCommentID,
  depth = 0
) => {
  const now = Math.floor(new Date().getTime() / 1000)
  comments.forEach(comment => {
    comment.depth = depth
    if (
      missing &&
      !origRedditComments[comment.id] &&
      (origRedditComments[comment.parent_id.substr(3)] ||
        (!root_comment_id && comment.parent_id.slice(0, 2) === 't3')) &&
      (!focusCommentID || comment.ancestors[focusCommentID]) &&
      !moreComments[comment.parent_id] &&
      depth <= maxDepth &&
      !comment.removed &&
      !comment.deleted &&
      now - comment.created_utc > 120
    ) {
      missing.push(comment.id)
      comment.missing_in_thread = true
    }
    if (comment.replies.length && depth < maxDepth) {
      markTreeMeta(
        missing,
        origRedditComments,
        moreComments,
        comment.replies,
        post_numComments,
        root_comment_id,
        focusCommentID,
        depth + 1
      )
    }
  })
}

export const createCommentTree = (
  postID,
  root_comment_id,
  commentsLookup,
  logErrors = false
) => {
  const commentTree = []
  const commentsSortedByDate: any[] =
    Object.values(commentsLookup).sort(sortCreatedAsc)
  for (const comment of commentsSortedByDate) {
    comment.replies = []
    const parentID = comment.parent_id
    const parentID_short = parentID.substr(3)
    const parentComment = commentsLookup[parentID_short]

    if (
      (!root_comment_id && parentID === 't3_' + postID) ||
      comment.id === root_comment_id
    ) {
      //add root comment
      commentTree.push(comment)
    } else if (parentComment === undefined && !root_comment_id && logErrors) {
      // don't show error if root_comment_id is defined b/c in that case
      // the pushshift query may return results that can't be shown
      console.error('MISSING PARENT ID:', parentID, 'for comment', comment)
    } else if (parentComment) {
      if (!parentComment.replies) {
        parentComment.replies = []
      }
      parentComment.replies.push(comment)
    }
  }
  setAncestors(commentTree)
  return commentTree
}

const setAncestors = (commentTree, ancestors = {}) => {
  for (const comment of commentTree) {
    comment.ancestors = ancestors
    const ancestorsOfChild = { [comment.id]: true, ...ancestors }
    setAncestors(comment.replies, ancestorsOfChild)
  }
}
