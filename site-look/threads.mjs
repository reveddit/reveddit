// Made-up threads, each for something a thread page has to deal with.
import * as D from './data.mjs'

const now = D.nowUtc
const H = 3600
const W = {
  rules: 'Please keep to the community rules. Questions about shops go in the weekly thread.',
  sun: 'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.',
  thanks: 'Thank you. I moved them this morning.',
  same: 'Mine did the same last year, just talking as a gardener here.',
  photos: 'We are looking into why some photos did not load.',
  label: 'Check the label before you buy it. Some of the bags sold as compost are mostly bark.',
  small: 'I would not do that in a small space. The roots spread further than you think.',
  slugs: 'Slugs were the whole problem. A [copper ring](https://example.com/rings) around each pot ended it.\n\n> Nothing else worked\n\n* beer traps\n* coffee grounds',
}
const GONE = { author: '[deleted]', body: '[removed]', author_fullname: undefined }
const DELETED = { author: '[deleted]', body: '[deleted]', author_fullname: undefined }

const makePost = (id, slug, over = {}) => {
  const sub = over.subreddit || D.SUB
  const permalink = `/r/${sub}/comments/${id}/${slug}/`
  return D.post(0, { id, name: 't3_' + id, title: 'A made-up thread', author: 'green_thumb_example', subreddit: sub, subreddit_name_prefixed: 'r/' + sub, permalink, url: 'https://www.reddit.com' + permalink, domain: 'self.' + sub, created_utc: now - 48 * H, link_flair_text: null, ...over })
}

// rows: [key, key of its parent or '', over]
const makeComments = (post, rows) => {
  const depths = { '': -1 }
  return rows.map(([key, parent, over = {}], i) => {
    const id = post.id.slice(1) + key
    depths[key] = depths[parent] + 1
    return D.comment(i, {
      post, id, name: 't1_' + id, author: 'potting_shed_test', author_fullname: 't2_zz' + key, body: W.sun, body_html: null, subreddit: post.subreddit,
      parent_id: parent ? 't1_' + post.id.slice(1) + parent : post.name, depth: depths[key], score: 40 - i, created_utc: post.created_utc + (i + 1) * 900,
      permalink: post.permalink + id + '/', ...over,
    })
  })
}

export const THREADS = {}
const add = (id, slug, over, rows = [], extra = {}) => {
  const post = makePost(id, slug, over)
  const comments = makeComments(post, rows)
  THREADS[id] = { post: { num_comments: comments.length, ...post, ...('num_comments' in over ? { num_comments: over.num_comments } : { num_comments: comments.length }) }, comments, more: [], ...extra }
}

// every kind of name and label, in a subreddit with a public moderators' log
add('1znames', 'names', { subreddit: 'examplelogs', title: 'My first tomatoes, any advice?', selftext: 'I have six plants on a south facing balcony and two of them are sulking. I water in the morning. What would you change first?', link_flair_text: 'Question' }, [
  ['pin', '', { author: 'garden_mod_test', distinguished: 'moderator', stickied: true, body: W.rules, score: 1 }],
  ['a', '', { score: 37 }],
  ['b', 'a', { author: 'green_thumb_example', body: W.thanks, score: 34, is_submitter: true, author_flair_text: 'Zone 7' }],
  ['c', '', { author: 'garden_mod_test', body: W.same, score: 31 }],
  ['d', '', { author: 'staff_example', distinguished: 'admin', body: W.photos, score: 28 }],
  ['e', '', { author: 'rainwater_example', body: W.label, score: 25, locked: true }],
  ['f', '', { author: 'compost_test', body: W.slugs, score: 22, collapsed: true, collapsed_reason_code: 'low_score', edited: now - 20 * H }],
  ['g', 'f', { ...GONE, score: 1 }],
  ['h', '', { ...GONE, score: 1 }],
  ['i', 'h', { author: 'allotment_test', body: W.small, score: 4 }],
  ['j', '', { ...DELETED, score: 2 }],
  ['k', 'j', { author: 'seed_swap_example', body: 'What did it say?', score: 3 }],
], { log: [['g', 'garden_mod_test', 'remove', 'You should all water at noon, whatever anyone says.']] })

const big = (id, w = 640, h = 480) => ({
  status: 'valid', e: 'Image', m: 'image/jpg', id,
  p: [108, 216, 320, 640].map(x => ({ x, y: Math.round(x * h / w), u: `https://preview.redd.it/${id}.jpg?width=${x}&amp;s=made-up` })),
  s: { x: 1600, y: Math.round(1600 * h / w), u: `https://preview.redd.it/${id}.jpg?width=1600&amp;s=made-up` },
})
add('1zpics', 'pictures', { title: 'Four pots, one balcony', selftext: 'Before:\n\nhttps://preview.redd.it/inthetext.jpg?width=640&amp;format=pjpg&amp;auto=webp&amp;s=made-up\n\nAnd after, below.', media_metadata: { inthetext: big('inthetext'), one: big('one'), two: big('two', 480, 640), three: big('three') } }, [['a', ''], ['b', 'a', { body: W.thanks }]])
add('1zadult', 'adult', { title: 'A post marked 18+', selftext: 'Some words.', over_18: true, media_metadata: { one: big('one') }, thumbnail: 'https://b.thumbs.redditmedia.com/made-up.jpg', thumbnail_width: 140, thumbnail_height: 105 }, [['a', '']])
add('1zlink', 'a_link', { title: 'How to grow anything on a balcony that gets four hours of sun &amp; a lot of wind', is_self: false, selftext: '', domain: 'example.com', url: 'https://example.com/balcony?a=1&amp;b=2', thumbnail: 'https://b.thumbs.redditmedia.com/made-up.jpg', thumbnail_width: 140, thumbnail_height: 105, stickied: true, locked: true, author: 'garden_mod_test', distinguished: 'moderator' }, [['a', ''], ['b', '', GONE]])
add('1zgone', 'removed_post', { title: 'Where do you all buy seeds?', selftext: '[removed]', removed_by_category: 'moderator', is_robot_indexable: false }, [['a', '', { body: W.label }], ['b', 'a', { body: W.thanks, author: 'green_thumb_example', is_submitter: true }]])
// A link moderators removed, as Reddit gives one since 2025: its title written over
add('1ztitle', 'removed_link', { title: '[ Removed by moderator ]', is_self: false, domain: 'example.com', url: 'https://www.example.com/tomatoes', selftext: '', removed_by_category: 'moderator', is_robot_indexable: false }, [['a', '', { body: W.label }]])
add('1zwords', 'removed_post_with_words', { title: 'Where do you all buy seeds?', removed_by_category: 'automod_filtered', is_robot_indexable: false }, [['a', '', { body: W.label }]])
add('1zdel', 'deleted_post', { title: 'A question', selftext: '[deleted]', author: '[deleted]', removed_by_category: 'deleted', is_robot_indexable: false }, [['a', '', { body: W.label }], ['b', '', GONE]])

const deepKeys = Array.from({ length: 18 }, (_, i) => 'd' + (i + 10))
add('1zdeep', 'deep', { title: 'A long argument about watering' }, [...deepKeys.map((k, i) => [k, i ? deepKeys[i - 1] : '', { author: i % 2 ? 'rainwater_example' : 'potting_shed_test', body: i % 2 ? 'No, in the evening.' : 'In the morning.', ...(i === 7 ? GONE : {}) }]), ['z', '', { body: W.label }]])

const bigRows = Array.from({ length: 260 }, (_, i) => {
  const key = 'b' + (i + 100)
  return [key, i % 4 ? 'b' + (i + 100 - (i % 4 === 3 ? 2 : 1)) : '', { author: ['potting_shed_test', 'rainwater_example', 'allotment_test', 'compost_test'][(i * 7) % 4], score: 300 - i, body: `${W.small} (${i})`, ...(i % 9 === 5 ? GONE : {}) }]
})
add('1zbig', 'big', { title: 'Weekly questions thread', num_comments: 640 }, bigRows, { more: Array.from({ length: 380 }, (_, i) => 'zbigm' + (i + 100)) })

// Reddit counts 278 comments here and lists 82: the first 42 in an answer of up
// to 200, and all of them in a bigger one
const longRows = Array.from({ length: 82 }, (_, i) => {
  const key = 'l' + (i + 100)
  return [key, i % 3 ? 'l' + (i + 100 - (i % 3)) : '', { author: ['potting_shed_test', 'rainwater_example', 'allotment_test'][i % 3], score: 200 - i, body: `${W.label} (${i})`, ...(i % 7 === 6 ? GONE : {}) }]
})
add('1zlong', 'long', { title: 'Town council bans hosepipes on balconies', num_comments: 278, link_flair_text: 'News' }, longRows, { numAtFirst: 42 })

add('1zempty', 'empty', { title: 'Nobody has said anything yet' })
add('1zghost', 'ghosts', { title: 'Five comments that Reddit keeps to itself', num_comments: 5 })
add('1zone', 'one', { title: 'One comment only' }, [['a', '', { body: W.label }]])
add('1zall', 'all_removed', { title: 'All of it removed' }, [['a', '', GONE], ['b', 'a', GONE]])
add('1zevil', 'by_reddit', { title: 'What Reddit itself removed' }, [
  ['a', '', { author: '[deleted]', body: '[ Removed by Reddit ]', removal_reason: 'legal' }],
  ['b', '', { author: 'potting_shed_test', body: '[ Removed by Reddit ]' }],
  ['c', '', { body: W.label }],
])
// removed, but its words are still there, as for the moderators of a subreddit
add('1zmod', 'for_mods', { title: 'Seen by one of its moderators' }, [
  ['a', '', { banned_by: 'garden_mod_test', removed: true, body: W.small, author: 'rainwater_example' }],
  ['b', 'a', { body: W.label, approved_by: 'garden_mod_test' }],
])

const REASONS = { privatetest: [403, 'private'], quarantinedtest: [403, 'quarantined'], bannedtest: [404, 'banned'] }

const descendants = (comments, id) => {
  const direct = comments.filter(c => c.parent_id === 't1_' + id)
  return direct.flatMap(c => [c, ...descendants(comments, c.id)])
}
const part = (comments, id, context) => {
  const root = comments.find(c => c.id === id)
  if (!root) return []
  const above = []
  for (let at = root; above.length < context && at.parent_id.startsWith('t1_');) {
    at = comments.find(c => c.id === at.parent_id.slice(3))
    if (!at) break
    above.unshift(at)
  }
  return [...above, root, ...descendants(comments, id)]
}

// null: not one of these
export const threadAnswer = (path, q) => {
  const [, sub, id] = path.match(/^(?:\/r\/([^/]+))?\/comments\/([^/]+)/) || []
  const thread = id === D.THREAD ? { post: D.threadPost(), comments: D.threadComments(), more: [] } : THREADS[id]
  if (REASONS[sub] || /^1z(priv|quar|ban)$/.test(id)) {
    const [status, reason] = REASONS[sub] || { '1zpriv': REASONS.privatetest, '1zquar': REASONS.quarantinedtest, '1zban': REASONS.bannedtest }[id]
    return { status, data: { reason, message: status === 403 ? 'Forbidden' : 'Not Found', error: status } }
  }
  if (!thread) return null
  const want = q.get('comment')
  const all = want ? part(thread.comments, want, +(q.get('context') || 0)) : thread.comments
  const comments = +(q.get('limit') || 200) > 200 ? all : all.slice(0, thread.numAtFirst)
  const answer = D.listing('t1', comments)
  const others = all.slice(comments.length).filter(c => c.parent_id === thread.post.name)
  if (others.length) answer.data.children.push({ kind: 'more', data: { count: all.length - comments.length, name: others[0].name, id: others[0].id, parent_id: thread.post.name, depth: 0, children: others.map(c => c.id) } })
  if (thread.more.length && !want) answer.data.children.push({ kind: 'more', data: { count: thread.more.length, name: 't1_' + thread.more[0], id: thread.more[0], parent_id: thread.post.name, depth: 0, children: thread.more } })
  return { status: 200, data: [D.listing('t3', [thread.post]), answer] }
}

// what the public moderators' log says about them
export const threadLog = (sub, type) =>
  Object.values(THREADS).filter(t => t.log && t.post.subreddit === sub).flatMap(t => t.log.map(([key, mod, details, body]) => {
    const c = t.comments.find(x => x.id === t.post.id.slice(1) + key)
    return { kind: 'modaction', data: { id: 'ModAction_zt' + key, action: type, mod, mod_id36: 'zzt', details, description: null, created_utc: c.created_utc + 1200, subreddit: sub, sr_id36: '9zzzy', subreddit_name_prefixed: 'r/' + sub, target_author: 'allotment_test', target_title: null, target_body: body, target_fullname: c.name, target_permalink: c.permalink } }
  }))

// made-up pictures, one color each
export const picture = url => {
  const { pathname, searchParams } = new URL(url)
  const w = +(searchParams.get('width') || 140), hue = [...pathname].reduce((a, x) => a + x.charCodeAt(0), 0) * 47 % 360
  const tall = pathname.includes('two')
  const h = Math.round(w * (tall ? 4 / 3 : 3 / 4))
  return { status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 4 3" preserveAspectRatio="none"><rect width="4" height="3" fill="hsl(${hue} 40% 55%)"/><circle cx="2" cy="1.7" r=".8" fill="hsl(${hue} 60% 35%)"/></svg>` }
}
