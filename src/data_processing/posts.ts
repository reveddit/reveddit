import {
  getPosts as getRedditPosts,
  getPostsForURLs as getRedditPostsForURLs,
  querySearch as queryRedditSearch,
} from 'api/reddit'
import {
  queryPosts as pushshiftQueryPosts,
  getPost as getPushshiftPost,
  getPostsByID as pushshiftQueryPostsByID,
} from 'api/pushshift'
import {
  itemIsRemovedOrDeleted,
  postIsDeleted,
  display_post,
  getUniqueItems,
  SimpleURLSearchParams,
  parse,
  replaceAmpGTLT,
  PATHS_STR_SUB,
  stripHTTP,
  stripRedditLikeDomain_noHTTP,
  sortCreatedAsc,
  markSelftextRemoved,
} from 'utils'
import { modlogSaysBotRemoved, copyFields } from 'data_processing/comments'
import { restoreTitle } from 'data_processing/public_log'
import {
  ANTI_EVIL_REMOVED,
  AUTOMOD_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
  MOD_OR_AUTOMOD_REMOVED,
  UNKNOWN_REMOVED,
  NOT_REMOVED,
  USER_REMOVED,
  AUTOMOD_LATENCY_THRESHOLD,
  USER_DELETED_BUT_FIRST_REMOVED_BY,
  isRemovedByStaff,
} from 'components/common/RemovedBy'
import { combinedGetPostsBySubredditOrDomain } from 'data_processing/subreddit_posts'

export const retrieveRedditPosts_and_combineWithPushshiftPosts = async ({
  pushshiftPosts,
  pushshiftPostsObj = {},
  includePostsWithZeroComments = false,
  existingRedditPosts = {},
  subreddit_about_promise = Promise.resolve({}),
}) => {
  const ids = []
  if (!pushshiftPosts) {
    pushshiftPosts = Object.values(pushshiftPostsObj)
  }
  const idsNotInPushshift = [],
    idsInPushshift = new Set()
  pushshiftPosts.forEach(post => {
    idsInPushshift.add(post.id)
    if (!(post.id in existingRedditPosts)) {
      ids.push(post.id)
    }
  })
  for (const id of Object.keys(existingRedditPosts)) {
    if (!idsInPushshift.has(id)) {
      idsNotInPushshift.push(id)
    }
  }
  if (idsNotInPushshift.length) {
    const morePushshiftPosts = await pushshiftQueryPostsByID({
      ids: idsNotInPushshift,
    }).catch(() => {
      return {}
    }) // not critical, this only makes removed-by labels more accurate
    pushshiftPosts.push(...Object.values(morePushshiftPosts))
  }

  return getRedditPosts({ ids }).then(redditPosts => {
    Object.values(existingRedditPosts).forEach((post: any) => {
      redditPosts[post.id] = post
    })
    return combinePushshiftAndRedditPosts({
      pushshiftPosts,
      redditPosts: Object.values(redditPosts),
      includePostsWithZeroComments,
      subreddit_about_promise,
    })
  })
}

export const getRevdditPosts = pushshiftPosts => {
  return retrieveRedditPosts_and_combineWithPushshiftPosts({ pushshiftPosts })
}

export const combinePushshiftAndRedditPosts = async ({
  pushshiftPosts,
  redditPosts,
  includePostsWithZeroComments = false,
  isInfoPage = false,
  subreddit_about_promise = Promise.resolve({}),
}) => {
  const subredditAbout = ((await subreddit_about_promise) || {}) as Record<
    string,
    any
  >
  const redditPosts_lookup = {}
  redditPosts.forEach(post => {
    redditPosts_lookup[post.id] = post
  })
  const pushshiftPosts_lookup = {}
  const missingPosts = []
  pushshiftPosts.forEach(post => {
    pushshiftPosts_lookup[post.id] = post
    if (!redditPosts_lookup[post.id]) {
      missingPosts.push(post.id)
    }
  })
  if (missingPosts.length) {
    console.log('missing posts: ' + missingPosts.join(' '))
  }
  const show_posts = []
  redditPosts.forEach(reddit_post => {
    const ps_post = pushshiftPosts_lookup[reddit_post.id]
    const post = combineRedditAndPushshiftPost(reddit_post, ps_post)
    post.link_created_utc = post.created_utc
    post.link_score = post.score
    if (post.deleted || post.removed) {
      if (
        (post.num_comments > 0 ||
          includePostsWithZeroComments ||
          post.removed ||
          post.selftext_said_removed ||
          USER_DELETED_BUT_FIRST_REMOVED_BY[
            post.archived_removed_by_category
          ]) &&
        !subredditAbout.over18
      ) {
        display_post(show_posts, post, ps_post, isInfoPage)
      }
    } else {
      show_posts.push(post)
    }
  })
  return show_posts
}

export const combineRedditAndPushshiftPost = (post, ps_post) => {
  let retrievalLatency = undefined
  if (ps_post) {
    if (ps_post.retrieved_on) {
      retrievalLatency = ps_post.retrieved_on - ps_post.created_utc
      post.retrieved_on = ps_post.retrieved_on
      post.retrievalLatency = retrievalLatency
    }
    post.archived_removed_by_category = ps_post.removed_by_category
    copyFields(
      ['modlog', 'media_metadata', 'author_fullname'],
      ps_post,
      post,
      true
    )
    const fillInDomain = () => {
      if (ps_post.url) {
        const domain_match = ps_post.url.match(/^https?:\/\/([^/]+)/)
        if (domain_match) {
          post.domain = domain_match[1]
        }
      }
    }
    if (!post.removal_reason) {
      // Handle PS bug where domain is set to the permalink, e.g. t3_10scvaw
      if (ps_post.domain && ps_post.domain[0] !== '/') {
        post.domain = ps_post.domain
      } else if (!post.domain || post.domain[0] === '/') {
        fillInDomain()
      }
      copyFields(['url', 'title'], ps_post, post, true)
    } else {
      copyFields(['title'], ps_post, post, true)
    }
    if (post.domain?.[0] === '/') {
      post.domain = 'self.' + post.subreddit
      fillInDomain()
    }
    copyFields(['author_flair_text'], ps_post, post, true)
  }
  const modlog_says_bot_removed = modlogSaysBotRemoved(post.modlog, post)
  if (post.crosspost_parent_list) {
    post.num_crossposts += post.crosspost_parent_list.reduce(
      (total, x) => total + x.num_crossposts,
      0
    )
  }
  if (itemIsRemovedOrDeleted(post)) {
    if (postIsDeleted(post)) {
      post.deleted = true
      markSelftextRemoved(post)
      post.removedby = USER_REMOVED
    } else {
      post.removed = true
      restoreTitle(post)
      if (isRemovedByStaff(post)) {
        post.removedby_evil = ANTI_EVIL_REMOVED
      } else if (modlog_says_bot_removed) {
        post.removedby = AUTOMOD_REMOVED
      } else if (
        ps_post &&
        'is_robot_indexable' in ps_post &&
        !ps_post.is_robot_indexable
      ) {
        if (
          retrievalLatency !== undefined &&
          retrievalLatency <= AUTOMOD_LATENCY_THRESHOLD
        ) {
          post.removedby = AUTOMOD_REMOVED
        } else {
          post.removedby = UNKNOWN_REMOVED
        }
      } else if (!ps_post || !('is_robot_indexable' in ps_post)) {
        post.removedby = UNKNOWN_REMOVED
      } else {
        // at this point, ps_post.is_robot_indexable must be true
        post.removedby = MOD_OR_AUTOMOD_REMOVED
      }
    }
  } else {
    // Note: There is no check for retrievalLatency for AUTOMOD_REMOVED_MOD_APPROVED
    // In rare cases, the auto-removed-then-approved label may be incorrectly applied when retrievalLatency is large.
    // For example, t3_ec7j5g was not autoremoved. It was removed at the time of a Pushshift re-ingest, and later approved again.
    // That label could be corrected by adding the condition `&& retrievalLatency <= AUTOMOD_LATENCY_THRESHOLD` below.
    // However, that would essentially erase all historic auto-removed-then-approved labels.
    // As it is with the Pushshift re-ingest, a lot of AUTOMOD_REMOVED labels have already been lost.
    // The basic assumption is that mods don't generally flip back and forth between removed/approved status;
    // a decision is made, and the status from Reddit represents that decision as either removed or approved.
    // If that status differs from Pushshift's, then you can infer some auto or manual action occurred.
    // So when Pushshift has 'removed' and Reddit has 'approved', one assumes auto-removed-then-approved, even when a re-ingest occurred.
    if (
      (ps_post &&
        'is_robot_indexable' in ps_post &&
        !ps_post.is_robot_indexable) ||
      modlog_says_bot_removed
    ) {
      post.removedby = AUTOMOD_REMOVED_MOD_APPROVED
    } else {
      post.removedby = NOT_REMOVED
    }
  }
  if (post.removal_reason) {
    post.removedby_evil = ANTI_EVIL_REMOVED
  }
  // thumbnails for user and admin deleted posts do not load, so don't copy urls for those
  if (
    ps_post?.thumbnail?.match(/^https?:\/\//) &&
    !post.deleted &&
    !post.removal_reason
  ) {
    post.archive_thumbnail = ps_post.thumbnail
  }
  return post
}

const reduceDomain = (map, e) => {
  if (e.split('.').length > 1) {
    map[e] = 1
    const base = e.replace(/^www\./i, '')
    map[base] = 1
    if (base.split('.').length - 1 == 1) {
      map['www.' + base] = 1
    }
    if (base in youtube_aliases) {
      Object.keys(youtube_aliases).forEach(alias => {
        map[alias] = 1
      })
    }
  }
  return map
}

export const getRevdditPostsByDomain = async (domain, global) => {
  const { n, before, before_id, after, selfposts } = global.getState()
  const domains = Object.keys(domain.split('+').reduce(reduceDomain, {}))
  if (domains.length) {
    const linkpost_promise = combinedGetPostsBySubredditOrDomain({
      global,
      domain: domains.join('+'),
      n,
      before,
      before_id,
      after,
    })
    let selfpost_promise = Promise.resolve([])
    if (selfposts && domains.length) {
      selfpost_promise = pushshiftQueryPosts({
        selftext: domains.join('|'),
        n,
        before,
        after,
      }).then(pushshiftPosts =>
        retrieveRedditPosts_and_combineWithPushshiftPosts({ pushshiftPosts })
      )
    }
    const promises = [linkpost_promise, selfpost_promise]
    return Promise.all(promises)
      .then(results => {
        return results[0].concat(results[1])
      })
      .then(items => {
        return global.returnSuccess({ items })
      })
  } else {
    return global.returnError()
  }
}

const getMinimalPostPath = (path, shortest = false) => {
  let start = 0
  if (shortest) {
    start = 3
  }
  return path.split('/').slice(start, 5).join('/')
}

const youtube_suffix = '/watch?v='

const youtube_aliases = {
  'youtu.be': '/',
  'www.youtube.com': youtube_suffix,
  'youtube.com': youtube_suffix,
  'm.youtube.com': youtube_suffix,
}

const getYoutubeURL_pushshift = id => {
  return `((${Object.keys(youtube_aliases).join('|')}) "${id}")`
}

const getYoutubeURLs = id => {
  return Object.keys(youtube_aliases).map(
    x => 'https://' + x + youtube_aliases[x] + id
  )
}

const getUrlMeta = url => {
  const url_nohttp = stripHTTP(url).replace(
    /((?:[^/]*\.|)twitter\.com\/)([^?]+)\?.*/i,
    '$1$2'
  )
  const redditlikeDomainStripped = stripRedditLikeDomain_noHTTP(url_nohttp)
  const isRedditDomain = redditlikeDomainStripped.match(/^\//)
  const isRedditPostURL = redditlikeDomainStripped.match(
    new RegExp('^/[' + PATHS_STR_SUB + ']/[^/]*/comments/[a-z0-9]', 'i')
  )
  let pushshift_urls = [url_nohttp]
  const reddit_info_urls = [url]
  let reddit_search_selftext = [url_nohttp]
  let reddit_search_url = [url_nohttp]
  const isYoutubeURL = url.match(
    /^https?:\/\/(?:www\.|m\.)?(youtube\.com|youtu\.be)\/(.+)/i
  )
  if (isRedditPostURL) {
    const minPostPath = getMinimalPostPath(redditlikeDomainStripped)
    pushshift_urls = [minPostPath]
    reddit_search_selftext = [
      getMinimalPostPath(redditlikeDomainStripped, true),
    ]
    reddit_search_url = [minPostPath]
  } else if (isYoutubeURL && isYoutubeURL[2]) {
    let id: string
    if (isYoutubeURL[1] === 'youtube.com') {
      const params = new SimpleURLSearchParams(isYoutubeURL[2].split('?')[1])
      id = params.get('v')
    } else {
      id = isYoutubeURL[2].split('?')[0]
    }
    if (id) {
      pushshift_urls = [getYoutubeURL_pushshift(id)]
      const full_yt_urls = getYoutubeURLs(id)
      reddit_info_urls.push(...full_yt_urls)
      reddit_search_selftext.push(...full_yt_urls)
      reddit_search_url.push(...full_yt_urls)
    }
  }
  const postURL_ID = redditlikeDomainStripped.split('/')[4]
  return {
    isRedditDomain,
    isRedditPostURL,
    pushshift_urls,
    postURL_ID,
    reddit_info_urls,
    reddit_search_selftext,
    reddit_search_url,
  }
}

class SearchInput {
  pushshift_urls: string[]
  pushshift_selftext_urls: string[]
  reddit_info_urls: string[]
  reddit_search_selftext: string[]
  reddit_search_url: string[]
  constructor(meta: Partial<SearchInput> = {}) {
    this.pushshift_urls = [...(meta.pushshift_urls || [])]
    this.pushshift_selftext_urls = [...(meta.pushshift_urls || [])] // using same value as pushshift_urls is intentional
    this.reddit_info_urls = [...(meta.reddit_info_urls || [])] // api/info?url=
    this.reddit_search_selftext = [...(meta.reddit_search_selftext || [])] // /search?q=selftext:
    this.reddit_search_url = [...(meta.reddit_search_url || [])] // /search?url=
  }
}

export const getRevdditDuplicatePosts = async (threadID, global) => {
  const drivingPosts_ids = threadID.split('+')
  return await getRedditPosts({ ids: drivingPosts_ids }).then(
    async redditPosts => {
      const searchInput = new SearchInput()
      const secondary_lookup_ids_set = {}
      for (const drivingPost of Object.values(redditPosts) as any[]) {
        let firstLink = ''
        let meta
        if (
          drivingPost.selftext &&
          !(drivingPost.removal_reason || drivingPost.selftext[0] === '[')
        ) {
          let selftext = drivingPost.selftext
          if (drivingPost.is_robot_indexable === false) {
            const ps_drivingPost = await getPushshiftPost({
              id: drivingPost.id,
            }).catch(() => {}) // this ps query may fail while later ps/reddit queries succeed
            if (ps_drivingPost) {
              selftext = ps_drivingPost.selftext
            }
          }
          const matches = parse(selftext).match(/<a href="([^"]+)">/)
          if (matches && matches.length > 1) {
            firstLink = replaceAmpGTLT(matches[1])
          }
        }
        if (firstLink) {
          meta = getUrlMeta(firstLink)
        } else {
          meta = getUrlMeta(drivingPost.url)
        }
        searchInput.pushshift_urls.push(...meta.pushshift_urls)
        searchInput.reddit_info_urls.push(...meta.reddit_info_urls)
        searchInput.reddit_search_selftext.push(...meta.reddit_search_selftext)
        searchInput.reddit_search_url.push(...meta.reddit_search_url)
        if (meta.isRedditPostURL) {
          if (!drivingPosts_ids.includes(meta.postURL_ID)) {
            secondary_lookup_ids_set[meta.postURL_ID] = true
          }
        } else {
          const minimalPostPath = getMinimalPostPath(drivingPost.permalink)
          searchInput.pushshift_urls.push(minimalPostPath)
          searchInput.pushshift_selftext_urls.push(minimalPostPath)
          searchInput.reddit_search_selftext.push(
            getMinimalPostPath(drivingPost.permalink, true)
          )
          searchInput.reddit_search_url.push(minimalPostPath)
        }
        if (!meta.isRedditDomain || meta.isRedditPostURL) {
          searchInput.pushshift_selftext_urls.push(...meta.pushshift_urls)
        }
      }
      const secondary_lookup_ids = Object.keys(secondary_lookup_ids_set)
      if (secondary_lookup_ids.length) {
        ;(
          Object.values(
            await getRedditPosts({ ids: secondary_lookup_ids })
          ) as any[]
        ).forEach((secondary_post: any) => {
          const meta = getUrlMeta(secondary_post.url)
          if (meta.isRedditPostURL) {
            searchInput.pushshift_urls.push(...meta.pushshift_urls)
            searchInput.reddit_info_urls.push(...meta.reddit_info_urls)
            searchInput.reddit_search_selftext.push(
              ...meta.reddit_search_selftext
            )
            searchInput.reddit_search_url.push(...meta.reddit_search_url)
          } else {
            searchInput.pushshift_urls.push(secondary_post.url)
            searchInput.reddit_info_urls.push(secondary_post.url)
            searchInput.reddit_search_selftext.push(secondary_post.url)
          }
        })
      }
      return searchRedditAndPushshiftPosts(global, searchInput)
    }
  )
}

export const getPostsByURL = (global, url) => {
  const meta = getUrlMeta(url)
  if (meta.isRedditPostURL) {
    return getRevdditDuplicatePosts(meta.postURL_ID, global)
  } else {
    const searchInput = new SearchInput(meta)
    return searchRedditAndPushshiftPosts(global, searchInput)
  }
}

const getPushshiftURLString = urls => {
  return urls
    .map(u => {
      if (u.match(/^\(/)) {
        return u
      } else {
        return '"' + u + '"'
      }
    })
    .join('|')
}

// Reddit refuses some of these, except to those who have an API key. The others
// are enough for a list.
const getAnswers = async (promises: Promise<Record<string, any>>[]) => {
  const results = await Promise.allSettled(promises)
  const answers = results.flatMap(result =>
    result.status === 'fulfilled' ? [result.value] : []
  )
  if (promises.length && !answers.length) {
    throw (results[0] as PromiseRejectedResult).reason
  }
  return answers
}

const searchRedditAndPushshiftPosts = (global, searchInput) => {
  const pushshift_promises = [],
    reddit_promises = []
  const {
    reddit_info_urls,
    reddit_search_selftext,
    reddit_search_url,
    pushshift_urls,
    pushshift_selftext_urls,
  } = searchInput
  if (reddit_info_urls.length) {
    reddit_promises.push(getRedditPostsForURLs(reddit_info_urls))
  }
  if (reddit_search_selftext.length) {
    reddit_promises.push(
      queryRedditSearch({ selftexts: reddit_search_selftext })
    )
  }
  if (reddit_search_url.length) {
    reddit_promises.push(queryRedditSearch({ urls: reddit_search_url }))
  }
  if (pushshift_urls.length) {
    // DISABLE, api in 2022/12 does not support query by URL
    // pushshift_promises.push(
    //   pushshiftQueryPosts({url: getPushshiftURLString(pushshift_urls), before})
    //   .catch(() => {}) // ignore intermittent ps errors
    // )
  }
  if (pushshift_selftext_urls.length) {
    pushshift_promises.push(
      pushshiftQueryPosts(
        // DISABLE. api in 2022/12 query by selftext does not work as expected
        //{selftext: getPushshiftURLString(pushshift_selftext_urls), before})
        { q: getPushshiftURLString(pushshift_selftext_urls) }
      ).catch(() => {}) // ignore intermittent ps errors
    )
  }
  return getAnswers(reddit_promises)
    .then(reddit_results => {
      const redditPosts = {}
      reddit_results.forEach(posts => {
        Object.values(posts).forEach((post: any) => {
          redditPosts[post.id] = post
        })
      })
      return combinePushshiftAndRedditPosts({
        pushshiftPosts: [],
        redditPosts: Object.values(redditPosts),
        includePostsWithZeroComments: true,
      })
        .then(items => {
          items.sort(sortCreatedAsc)
          global.setState({ items })
          return Promise.all(pushshift_promises).then(pushshift_results => {
            if (pushshift_results.length === 1) {
              return pushshift_results[0]
            } else {
              return getUniqueItems(pushshift_results)
            }
          })
        })
        .then(pushshiftPosts => {
          return retrieveRedditPosts_and_combineWithPushshiftPosts({
            pushshiftPosts,
            includePostsWithZeroComments: true,
            existingRedditPosts: redditPosts,
          })
        })
    })
    .then(items => {
      items.sort(sortCreatedAsc)
      return global.returnSuccess({ items })
    })
}
