// Made-up Reddit and api.reveddit.com answers. No real person, post or community.
const now = Math.floor(Date.now() / 1000)
const H = 3600, D = 86400

export const SUB = 'examplegarden'
export const ME = 'sample_reader'

const words = [
  'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.',
  'Check the label before you buy it. Some of the bags sold as compost are mostly bark.',
  'This is the third time someone has asked, so maybe it belongs in the wiki.',
  'Thank you, this worked for me. Slugs were the whole problem.',
  'I would not do that in a small space. The roots spread further than you think.',
  'Mine took nearly three weeks to come up, so give it time.',
  'The library here lends out tools, which saved me a lot of money.',
  'Rain water is better if you can store it, but tap water is fine.',
  'That photo looks like early blight. Take the lower leaves off and keep the soil covered.',
  'Not sure I agree. The guide says the opposite, on page two.',
]
const titles = [
  'What are you planting this winter?',
  'My first tomatoes, any advice?',
  'Is this normal for basil?',
  'A small balcony setup that finally works',
  'Weekly questions thread',
]
const b36 = n => n.toString(36)

export const post = (i, over = {}) => {
  const id = '1zz' + b36(100 + i)
  return {
    subreddit: SUB, subreddit_id: 't5_9zzzz', subreddit_name_prefixed: 'r/' + SUB, subreddit_type: 'public',
    subreddit_subscribers: 48211,
    id, name: 't3_' + id, title: titles[i % titles.length], author: over.author || ['green_thumb_example', 'potting_shed_test', ME][i % 3],
    author_fullname: 't2_zz' + i, selftext: 'A made-up post body for the audit. Nothing here is from a real person.', selftext_html: null,
    is_self: true, domain: 'self.' + SUB, url: `https://www.reddit.com/r/${SUB}/comments/${id}/a_made_up_post/`,
    permalink: `/r/${SUB}/comments/${id}/a_made_up_post/`, created_utc: now - (i + 1) * 9 * H, score: 412 - i * 7, ups: 412 - i * 7, num_comments: 9 + i,
    num_crossposts: 0, over_18: false, stickied: false, locked: false, is_robot_indexable: true, removed_by_category: null,
    whitelist_status: 'all_ads', quarantine: false, link_flair_text: i % 2 ? 'Question' : null, author_flair_text: null, gilded: 0, thumbnail: 'self', distinguished: null, edited: false,
    ...over,
  }
}
export const comment = (i, over = {}) => {
  const id = 'pzz' + b36(1000 + i)
  const p = over.post || post(i % 5)
  const o = { ...over }; delete o.post
  return {
    id, name: 't1_' + id, author: ME, author_fullname: 't2_zzme', body: words[i % words.length], body_html: `<div class="md"><p>${words[i % words.length]}</p></div>`,
    link_id: p.name, link_title: p.title, link_author: p.author, link_permalink: 'https://www.reddit.com' + p.permalink, link_url: p.url, parent_id: i % 2 ? p.name : 't1_pzz' + b36(5000 + i),
    subreddit: SUB, subreddit_id: 't5_9zzzz', subreddit_type: 'public', permalink: p.permalink + id + '/', created_utc: now - (i + 1) * 5 * H, score: 23 - i, ups: 23 - i,
    controversiality: 0, num_comments: p.num_comments, over_18: false, stickied: false, locked: false, quarantine: false, gilded: 0, edited: false, distinguished: null, collapsed: false, collapsed_reason_code: null,
    score_hidden: false, author_flair_text: null, removal_reason: null, depth: 0, ...o,
  }
}
export const listing = (kind, items, after = null) => ({ kind: 'Listing', data: { after, before: null, dist: items.length, modhash: '', geo_filter: '', children: items.map(d => ({ kind: d.name.slice(0, 2), data: d })) } })

// asOwner: since 0.0.6.6, what only they see of it, on a page that asks for their own list. saysWhen: since 0.0.6.7,
// when a comment was found collapsed: number 4 at the second look, an hour ago, number 13 a minute after it was posted
export const userItems = (user, own, asOwner, saysWhen) => {
  const out = []
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 5) out.push(post(i, { author: user, title: titles[(i / 6 | 0) % titles.length] + ' (made up)', ...(i === 11 ? { removed_by_category: 'moderator', is_robot_indexable: false, selftext: '[removed]', ...(asOwner ? { is_self: true, reveddit_own_selftext: 'The words of my own removed post' } : { title: '[ Removed by moderator ]' }) } : {}) }))
    // The bridge rewrites the comments the extension found removed, on the visitor's own profile only
    else out.push(comment(i, { author: user, ...(own && (i === 2 || i === 9) ? { body: '[removed]', author: '[deleted]', body_html: '&lt;div class="md"&gt;&lt;p&gt;[removed]&lt;/p&gt;\\n&lt;/div&gt;', ...(asOwner && { reveddit_own_body: `The words of my own removed comment ${i}` }) } : {}), ...(asOwner && (i === 4 || i === 13) && { reveddit_collapsed: true, ...(saysWhen && { reveddit_collapsed_utc: now - (i + 1) * 5 * H + (i === 4 ? 24 * H + 300 : 60) }) }) }))
  }
  return out
}
export const userAbout = user => ({ kind: 't2', data: { name: user, id: 'zzme', created_utc: now - 4 * 365 * D, link_karma: 1204, comment_karma: 8812, total_karma: 10016, is_suspended: false, is_mod: false, verified: true, subreddit: { display_name: 'u_' + user } } })

// A thread: 12 comments, 4 of them removed, 1 deleted by its author
export const THREAD = '1zz2s'
export const threadPost = (over = {}) => ({ ...post(0), id: THREAD, name: 't3_' + THREAD, title: 'My first tomatoes, any advice?', author: 'green_thumb_example', num_comments: 12, permalink: `/r/${SUB}/comments/${THREAD}/my_first_tomatoes_any_advice/`, url: `https://www.reddit.com/r/${SUB}/comments/${THREAD}/my_first_tomatoes_any_advice/`, created_utc: now - 2 * D, ...over })
export const threadComments = () => {
  const p = threadPost()
  const names = ['potting_shed_test', 'rainwater_example', ME, 'allotment_test', 'seed_swap_example', 'compost_test']
  const out = []
  for (let i = 0; i < 12; i++) {
    const removed = [1, 4, 7, 10].includes(i)
    const deleted = i === 8
    const parent = i % 3 === 0 ? p.name : 't1_pthr' + b36(100 + i - 1)
    out.push(comment(i, {
      post: p, id: 'pthr' + b36(100 + i), name: 't1_pthr' + b36(100 + i), author: removed || deleted ? '[deleted]' : names[i % names.length],
      body: removed ? '[removed]' : deleted ? '[deleted]' : words[i % words.length], body_html: null, parent_id: parent, depth: i % 3, created_utc: now - 2 * D + (i + 1) * 1800,
      permalink: p.permalink + 'pthr' + b36(100 + i) + '/', score: removed ? 1 : 14 - i,
    }))
  }
  return out
}
// What the site's archive holds for that thread: words for two of the four removed comments
export const archivedThread = () => {
  const out = {}
  for (const i of [1, 4]) {
    const c = threadComments()[i]
    out[c.id] = { id: c.id, link_id: c.link_id, parent_id: c.parent_id, author: i === 1 ? 'rainwater_example' : 'seed_swap_example', body: words[(i + 3) % words.length], created_utc: c.created_utc, retrieved_on: c.created_utc + 90, retrieved_utc: c.created_utc + 90, subreddit: SUB, score: 1 }
  }
  return out
}
export const subAbout = sub => ({ kind: 't5', data: { display_name: sub, display_name_prefixed: 'r/' + sub, id: '9zzzz', name: 't5_9zzzz', subscribers: 48211, subreddit_type: 'public', over18: /^adult/.test(sub), quarantine: false, public_description: 'A made-up community', title: sub, created_utc: now - 3000 * D } })
export const subPosts = sub => Array.from({ length: 25 }, (_, i) => post(i, { subreddit: sub, subreddit_name_prefixed: 'r/' + sub, ...(i % 4 === 1 ? { removed_by_category: i % 8 === 1 ? 'moderator' : 'automod_filtered', is_robot_indexable: false, selftext: '[removed]' } : {}), ...(i === 6 ? { removed_by_category: 'deleted', author: '[deleted]', is_robot_indexable: false } : {}) }))
export const aggregations = (sub, type) => ({
  meta: { most_recent_created_utc: 1623283200 },
  data: Array.from({ length: 60 }, (_, i) => ({
    id_of_max_pos_removed_item: (type === 'posts' ? 'nzz' : 'gzz') + b36(400 + i), last_id: 'gzz' + b36(500 + i), link_id: 'mzz' + b36(400 + i), last_created_utc: 1623283200 - i * 20 * D, total_items: 100, rate: 0.02 + ((i * 7) % 40) / 200,
    score: 40 + ((i * 37) % 900), title: titles[i % titles.length], num_comments: 20 + i, created_utc: 1623283200 - i * 20 * D, subreddit: sub, permalink: `/r/${sub}/comments/mzz${b36(400 + i)}/x/`, author: 'potting_shed_test', body: words[i % words.length],
  })),
})
export const whatPeopleSay = () => {
  const mk = (i, body) => ({ id: 'wps' + b36(100 + i), name: 't1_wps' + b36(100 + i), author: ['quiet_example', 'reader_two_test', 'another_example', 'reader_four_test'][i % 4], body, created_utc: now - (20 + i) * D, score: 88 - i * 5, subreddit: SUB, link_id: 't3_1zz2s', link_title: titles[i % titles.length], parent_id: 't3_1zz2s', permalink: `/r/${SUB}/comments/1zz2s/x/wps${b36(100 + i)}/` })
  return [mk(0, 'Made-up quote one. I had no idea my comments were gone until I looked here.'), mk(1, 'Made-up quote two. Check yours, it is eye opening.'), mk(2, 'Made-up quote three. Half of my replies were never seen by anyone.'), mk(3, 'Made-up quote four. Everyone should know about this.')]
}
export const nowUtc = now

// ---- the site's own records, as its server answers for them ----
const END = 1623283200
const LONG = 'A made-up comment that goes on for longer than the records keep. It explains at some length which kind of soil holds water best, why the pots on the south side dry out first, how often they were moved during the summer, and what the neighbour said about it, before it gets to the point, which would be right about here in the text if'
const records = (sub, type) => {
  if (/^nohistory/.test(sub)) return []
  const isPosts = type === 'posts'
  const count = /^small/.test(sub) ? 5 : /^one/.test(sub) ? 1 : 260
  const gap = /^busy/.test(sub) ? 3600 : 4.3 * D
  return Array.from({ length: count }, (_, i) => {
    const t = Math.round(END - i * gap)
    return {
      subreddit: sub, rate: /^tiny/.test(sub) ? ((i * 7) % 40) / 90000 + 0.0003 : 0.0004 + (((i * 37) % 97) / 97) ** 3 * 0.83, last_created_utc: t, last_id: 'gzz' + b36(500 + i), total_items: 1000,
      id_of_max_pos_removed_item: (isPosts ? 'nzz' : 'gzz') + b36(4000 + i), created_utc: i % 9 === 4 ? null : t - 3 * 3600, title: titles[i % titles.length], score: i % 7 === 3 ? 1 : 40 + ((i * 137) % 23900),
      ...(isPosts ? { num_comments: 20 + i } : { body: i % 11 === 2 ? LONG.slice(0, 300) : words[i % words.length], link_id: i % 13 === 5 ? null : 'mzz' + b36(4000 + i) }),
    }
  })
}
export const history = q => {
  const num = name => (q.get(name) === null ? null : Number(q.get(name)))
  if (['before', 'after'].some(name => q.get(name) !== null && !/^\d+$/.test(q.get(name)))) return null
  const all = records(q.get('subreddit'), q.get('type'))
  const data = all
    .filter(r => (num('before') === null || r.last_created_utc <= num('before')) && (num('after') === null || r.last_created_utc >= num('after')) && (num('rate_less') === null || r.rate <= num('rate_less')) && (num('rate_more') === null || r.rate >= num('rate_more')))
    .sort((a, b) => (q.get('sort') === 'new' ? b.last_created_utc - a.last_created_utc : b.rate - a.rate))
    .slice(0, num('limit') ?? 50)
  return { data, meta: { most_recent_created_utc: data.length ? all[0].last_created_utc : null } }
}
export const missing = q => {
  const sub = q.get('subreddit') || ''
  if (/^nomissing/.test(sub)) return { comments: {}, meta: { total_count: 0, page_number: 1, items_per_page: 100, num_pages: 1 } }
  const page = Number(q.get('page') || 1)
  const comments = {}
  const count = page === 3 ? 30 : 100
  for (let i = 0; i < count; i++) {
    const id = 'mis' + b36(1000 + page * 200 + i)
    comments[id] = { id, observed_utc: now - i * 3600, link_id: 't3_1zz2s' }
  }
  return { comments, meta: { total_count: 230, page_number: page, items_per_page: 100, num_pages: 3 } }
}
