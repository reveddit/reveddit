// A small stand-in for reveddit.com. Every flag in the address picks one version of one change.
// Nothing here talks to Reddit or to reveddit.com: all people, posts and communities are invented.
(() => {
'use strict'
const F = { page: 'user', theme: 'dark', head: 'a', btn: 'a', strip: 'b', ext: 'on', filt: 'a', sheet: 'a', show: 'a', card: 'a', links: 'a', note: 'a', thumb: 'a', w: 'b', post: 'a', del: 'b', home: 'a', faq: 'a', err: 'b', gone: 'a', why: 'b', harder: 'b', icons: 'a', open: '', y: '0', me: 'sample_reader', r2: '0', names: '', look: '', state: '', load: 'a', ptext: '', say: '', back: 'a', who: 'me', saved: '0', q: '', tshow: 'all', hid: 'a', foot: '', line: 'a', only: '', par: '', pst: '' }
const readHash = () => { for (const [k, v] of new URLSearchParams(location.hash.slice(1))) F[k] = v }
readHash()
const root = document.documentElement, app = document.getElementById('app')
const phone = () => innerWidth <= 700
// round 2: what the first round of picks and comments settled is on
const R = () => F.r2 === '1'
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

/* ---------- icons ---------- */
const P = {
  pin: '<path d="M9 3.500h6l-.700 6.200 3.200 3.300v1.500h-11V13l3.200-3.300ZM12 14.500V21"/>', bell: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H4S6 15 6 10ZM10 20a2.200 2.200 0 0 0 4 0"/>', retry: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500v4.200h-4.200"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>', down: '<path d="m6 9 6 6 6-6"/>', up2: '<path d="m6 15 6-6 6 6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.18V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 7.18 19.73l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.17 14H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.17V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.18l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.83 10H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>', link: '<path d="M10 14a4.5 4.5 0 0 0 6.6.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.6-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2M12 7.8v.1"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', filter: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  sort: '<path d="M7 4.500v15M3.500 16 7 19.500l3.500-3.500M13 6.500h8M13 12h5.500M13 17.500h3"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>', vote: '<path d="M12 3.500 4 12.500h4.500v7.500h7v-7.500H20Z"/>', label: '<path d="M3.500 5v6.700a2 2 0 0 0 .6 1.400l7.300 7.300a2 2 0 0 0 2.800 0l6.200-6.200a2 2 0 0 0 0-2.800L13.100 4.100a2 2 0 0 0-1.400-.6H5A1.500 1.500 0 0 0 3.500 5Z"/><path d="M8 8v.1"/>',
  lid: '<path d="M3 10c2.300 3.700 5.300 5.500 9 5.500s6.700-1.800 9-5.500M6.300 14 4.300 16.700M12 15.500v3.200M17.700 14l2 2.700"/>',
  bubble: '<path d="M5.500 4h13A2.500 2.500 0 0 1 21 6.500v8a2.500 2.500 0 0 1-2.500 2.500h-6L8 20.500V17H5.500A2.500 2.500 0 0 1 3 14.500v-8A2.500 2.500 0 0 1 5.500 4Z"/>', people: '<circle cx="9" cy="8" r="3.600"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M15.800 4.700a3.600 3.600 0 0 1 0 6.600M18.300 14.300a6.500 6.500 0 0 1 3.200 5.700"/>', shield: '<path d="M12 3 4.500 5.800v5.700c0 4.500 3 7.900 7.500 9.500 4.500-1.600 7.500-5 7.500-9.500V5.800Z"/>',
  both: '<path d="M7.500 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.500M7 7.300h5"/><path d="M13 11h6.500a1.800 1.800 0 0 1 1.800 1.800v4.400a1.800 1.800 0 0 1-1.800 1.800H17l-3.200 2.500V19H13a1.800 1.800 0 0 1-1.800-1.800v-4.400A1.800 1.800 0 0 1 13 11Z"/>', rslash: '<circle cx="12" cy="12" r="9.500"/><path d="M7.600 9.700v5.600M7.600 12.300c.4-1.700 1.500-2.600 3.300-2.500M16.300 7.500l-3.400 9.300"/>',
  under: '<path d="M4 9.800V6a2.500 2.500 0 0 1 2.500-2.500h11A2.500 2.500 0 0 1 20 6v3.800"/><path d="M2 12c1.700-1.600 3.300-1.600 5 0s3.300 1.600 5 0 3.300-1.600 5 0 3.300 1.600 5 0"/><path d="M4 15v.5A2.500 2.500 0 0 0 6.500 18H8v3l3.600-3h5.900a2.500 2.500 0 0 0 2.500-2.500V15" opacity=".6"/>',
  cross: '<path d="M5.500 4h13A2.500 2.500 0 0 1 21 6.500v8a2.500 2.500 0 0 1-2.500 2.500h-6L8 20.500V17H5.500A2.500 2.500 0 0 1 3 14.500v-8A2.500 2.500 0 0 1 5.500 4Z"/><path d="m9.500 8 5 5M14.500 8l-5 5"/>', eyeoff: '<path d="M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6ZM4.500 20 19.500 4"/><circle cx="12" cy="12" r="2.500"/>', rs: '<path d="M5 8v10M5 12c.6-2.700 2.400-4.200 5.500-4M19.500 4.500l-6 15"/>',
  shuffle: '<path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.6 0 2.9-1.3 4-3M13.5 10c1.1-1.7 2.400-3 4-3H21M18.500 4.500 21 7l-2.500 2.500M18.500 14.500 21 17l-2.500 2.500"/>', warn: '<path d="M12 3.800 2.800 19.500h18.400Z"/><path d="M12 10v4.200M12 17v.1"/>', up: '<path d="M12 19V6M6 11.500 12 5.500l6 6"/>', play: '<path d="M8 5.500v13l10.500-6.500Z" fill="currentColor"/>', right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>', thumb: '<path d="M7 11v9H4v-9ZM7 11l4.200-7.500c1.600 0 2.600 1.200 2.200 2.800L12.600 10H18a2 2 0 0 1 2 2.400l-1.300 6A2 2 0 0 1 16.700 20H7"/>',
}
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`
// which sign goes with which filter: [the usual shape, the one in the set with three of our own]
const SIGN = { sort: ['sort', 'sort'], what: ['bubble', 'both'], sub: ['people', 'rslash'], hap: ['shield', 'under'], tags: ['person', 'person'], nums: ['vote', 'vote'], fl: ['label', 'label'], more: ['filter', 'filter'] }
const fi = (k, c = 's') => F.icons === 'a' ? '' : ic(SIGN[k][F.icons === 'c' ? 1 : 0], c + ' fi')

/* ---------- the name, with the waterline (from the icon work) ---------- */
let nid = 0
const NAME = (() => {
  const K = 54.59 / 85, RW = 89.5 * K, GAP = 1.2, W = RW + GAP + 365.28
  const X = x => +((x - 25) * K).toFixed(3), Y = y => +(100 - (106 - y) * K).toFixed(3), R = r => +(r * K).toFixed(3)
  const r = `M0 ${Y(21)} H${X(49)} V100 H0Z M${X(49)} ${Y(42.5)} C ${X(56.5)} ${Y(27)} ${X(70)} ${Y(19)} ${X(88)} ${Y(19)} V${Y(60)} L${X(65.5)} ${Y(58.5)} C ${X(54.5)} ${Y(62.5)} ${X(49)} ${Y(72)} ${X(49)} ${Y(86)}Z M${X(61.5)} ${Y(45.5)} A${R(26.5)} ${R(26.5)} 0 1 1 ${X(114.5)} ${Y(45.5)} A${R(26.5)} ${R(26.5)} 0 1 1 ${X(61.5)} ${Y(45.5)}Z`
  let d = 'M-60 85', x = -60, s = -1
  while (x < W + 60) { const h = 37; d += ` C ${(x + h * .36).toFixed(1)} ${85 + s * 3.51} ${(x + h * .64).toFixed(1)} ${85 + s * 3.51} ${x + h} 85`; x += h; s = -s }
  return (px, top = 'var(--nametop)', wet = 'var(--namewet)') => {
    const id = 'n' + ++nid, L = f => `<g mask="url(#${id}h)"><path d="${r}" fill="${f}"/></g><text x="${(RW + GAP).toFixed(2)}" y="100" font-family="Inter, system-ui, sans-serif" font-size="100" font-weight="700" fill="${f}">eveddit</text>`
    return `<svg viewBox="0 20 ${W.toFixed(1)} 84" height="${(px * .84).toFixed(1)}" width="${(px * W / 100).toFixed(1)}" role="img" aria-label="reveddit"><defs><mask id="${id}h" maskUnits="userSpaceOnUse" x="-60" y="-20" width="620" height="220"><rect x="-60" y="-20" width="620" height="220" fill="#fff"/><circle cx="${X(91)}" cy="${Y(45.5)}" r="${R(12.5)}" fill="#000"/></mask><clipPath id="${id}w"><path d="${d} V260 H-60Z"/></clipPath></defs>${L(top)}<g clip-path="url(#${id}w)">${L(wet)}</g></svg>`
  }
})()
const TILE = px => { const id = 't' + ++nid; return `<svg viewBox="0 0 96 96" width="${px}" height="${px}" role="img" aria-label="reveddit"><clipPath id="${id}a"><rect width="96" height="96" rx="21"/></clipPath><clipPath id="${id}b"><path d="M0 73.5C19.5 64.5 33 79.5 55.500 73.500S84 67.500 96 71.200V96H0Z"/></clipPath><g clip-path="url(#${id}a)"><path fill="#2f8bd8" d="M0 0H96V96H0Z"/><path fill="#fff" d="M18 16H36V96H18ZM36 32C41.600 20.400 51.800 14 65 14V45L48.400 44C40.100 47 36 54.200 36 64.700Z"/><circle fill="#fff" cx="65" cy="34" r="20"/><circle fill="#071c30" cx="67" cy="34" r="9.400"/><g clip-path="url(#${id}b)"><path fill="#0f5aa9" d="M0 60H96V96H0Z"/><path fill="#79bdf0" d="M18 60H36V96H18Z"/></g></g></svg>` }

/* ---------- names and pins: the shapes and colors the site uses today ---------- */
const ROLE = { op: ['OP', 'Wrote the post'], mod: ['Mod', 'A moderator, speaking as one'], modq: ['Mod', 'A moderator, just commenting'], opmod: ['OP, mod', 'A moderator who wrote the post, just commenting'], adm: ['Admin', 'Reddit staff, speaking as staff'], admq: ['Admin', 'Reddit staff, just commenting'], opadm: ['OP, admin', 'Reddit staff who wrote the post, just commenting'] }
const who = (name, role) => { const x = F.names && ROLE[role]; return x ? `<span class="who r ${role}" title="${x[1]}">${name}</span>${F.names === 'b' ? `<span class="rw ${role}">${x[0]}</span>` : ''}` : `<span class="who">${name}</span>` }
// where: 'u' pinned on a profile (teal), 's' pinned in its community (green)
const pin = (where, t) => F.names === 'b' ? `<p class="pinl ${where}">${ic('pin', 's')}${t}</p>` : ''

/* ---------- invented content ---------- */
const G = 'examplegarden', K = 'examplekitchen', C = 'examplecycling', B = 'examplebooks'
const ITEMS = [
  // [kind, title, sub, points, hours, comments, words, happened, flair]
  ['c', 'What are you planting this winter?', G, 23, 5, 9, 'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.'],
  ['c', 'My first tomatoes, any advice?', G, 22, 10, 10, 'Check the label before you buy it. Some of the bags sold as compost are mostly bark.'],
  ['c', 'Is this normal for basil?', G, 21, 15, 11, 'This is the third time someone has asked, so maybe it belongs in the wiki.', 'unk'],
  ['c', 'A small balcony setup that finally works', G, 20, 20, 12, 'Thank you, this worked for me. Slugs were the whole problem.'],
  ['c', 'What do you cook when it rains all week?', K, 19, 25, 13, 'Lentils, onions and whatever is left in the drawer. It freezes well too.', 'orph'],
  ['p', 'Which knife do you reach for first?', K, 377, 54, 14, '', '', 'Question'],
  ['c', 'Rain cover that does not flap?', C, 17, 35, 9, 'The one with the drawstring. It has lasted me two winters so far.'],
  ['c', 'Is a pressure cooker worth it?', K, 16, 40, 10, 'Yes, if you cook beans. No, if you do not.', 'coll'],
  ['c', 'What are you reading this week?', B, 15, 45, 11, 'A slow start, but the second half made up for it.'],
  ['c', 'Weekly questions thread', G, 14, 50, 13, 'Mine took nearly three weeks to come up, so give it time.', 'unk'],
  ['c', 'A small balcony setup that finally works', G, 13, 55, 12, 'The library here lends out tools, which saved me a lot of money.'],
  ['p', 'My first tomatoes, any advice?', G, 335, 108, 20, '', 'unk', 'Question'],
  ['c', 'Quiet roads out of town', C, 11, 65, 9, 'Take the river path until the second bridge. Then it is all lanes.', 'coll'],
  ['c', 'Which knife do you reach for first?', K, 10, 70, 10, 'The small one, nine times out of ten.'],
  ['c', 'Is this normal for basil?', G, 9, 75, 11, 'That photo looks like early blight. Take the lower leaves off and keep the soil covered.', 'orph'],
  ['c', 'What are you reading this week?', B, 8, 80, 12, 'I gave up on page two hundred. No regrets.', 'lock'],
  ['c', 'Weekly questions thread', G, 7, 85, 13, 'Rain water is better if you can store it, but tap water is fine.', 'coll'],
  ['p', 'Is this normal for basil?', G, 293, 162, 26, '', '', ''],
  ['c', 'Chain cleaning, how often?', C, 5, 95, 9, 'Whenever I can hear it. So, not often enough.'],
  ['c', 'My first tomatoes, any advice?', G, 4, 100, 10, 'Not sure I agree. The guide says the opposite, on page two.', 'coll'],
  ['c', 'What do you cook when it rains all week?', K, 3, 105, 11, 'Same soup as you, with more garlic.'],
  ['c', 'A short book for a long train ride', B, 2, 110, 12, 'Anything under two hundred pages with a map in the front.'],
  ['c', 'Quiet roads out of town', C, 1, 115, 13, 'Seconded. Go early, before the coaches.'],
  ['p', 'A small balcony setup that finally works', G, 251, 216, 32, '', '', 'Photo'],
].map(([kind, title, sub, pts, h, n, words, hap = '', flair = ''], id) => ({ id, kind, title, sub, pts, h, n, words, hap, flair }))
// texts of the posts, for the choice about them; the photo has none
const PTEXT = { 11: 'I have six plants on a south facing balcony and two of them are sulking. I water in the morning and I feed them once a week. The leaves at the bottom turn yellow first, then the next ones up. Two neighbours have the same kind and theirs look fine. What would you change first?', 17: 'Small dark spots after a week of rain. Is this normal?', 5: 'I own nine and I use two. Before I give the rest away: is there one you would not want to miss? I cook for four, mostly vegetables, and I have a small board.' }
// comments under a post the same person wrote
const OWN = [1, 2, 3, 10, 14, 19]
const removedIds = ['unk', 'auto', 'mod', 'red']
// on someone else's page Reddit no longer shows which comments were removed, so only posts are marked there
const other = () => F.who === 'other'
const isRemoved = i => removedIds.includes(i.hap) && !(other() && i.kind === 'c')
// still there, but folded up for others, under something removed, or missing from its thread
const parOff = i => F.par && i.hap === 'orph' && S.pst !== 'done'
const isHard = i => ['coll', 'orph', 'miss'].includes(i.hap) && !other() && !parOff(i)
const ago = h => h < 24 ? h + ' hours ago' : h < 168 ? Math.floor(h / 24) + ' day' + (h >= 48 ? 's' : '') + ' ago' : Math.floor(h / 168) + ' week' + (h >= 336 ? 's' : '') + (h % 168 >= 24 ? ', ' + Math.floor(h % 168 / 24) + ' days' : '') + ' ago'
const HAP = [['mod', 'Removed by a moderator', '[removed] by mod'], ['auto', 'Removed automatically', '[removed] automatically'], ['unk', 'Removed by a moderator or a bot', '[removed] mod/auto'], ['red', 'Removed by Reddit', '[removed] by Reddit'], ['appr', 'Removed, then approved', '[approved] auto-removed, then approved'], ['lock', 'Locked', 'locked'], ['coll', 'Collapsed for others', 'collapsed'], ['miss', 'Missing in its thread', 'missing in thread'], ['orph', 'Its parent was removed', '[orphaned] parent removed', 'Its post was removed', '[orphaned] link removed'], ['', '', '']]
const HAPS = { mod: 'By a moderator', auto: 'Automatically', unk: 'Removed by a mod or a bot', red: 'Removed by Reddit', appr: 'Removed, then approved', lock: 'Locked', coll: 'Collapsed for others', miss: 'Missing in its thread', orph: 'Its parent or post was removed', '': 'Nothing, still up' }
const WHAT = [['both', 'Comments and posts'], ['c', 'Comments'], ['p', 'Posts'], ['g', 'Gilded']]
const SORT = [['new', 'New'], ['top', 'Top'], ['hot', 'Hot'], ['con', 'Controversial']]
const FROM = [['hour', 'Past hour'], ['day', 'Past 24 hours'], ['week', 'Past week'], ['month', 'Past month'], ['year', 'Past year'], ['all', 'All time']]
const TAGS = [['op', 'By the post\'s author'], ['mod', 'By a moderator'], ['adm', 'By Reddit staff'], ['quar', 'In a quarantined subreddit'], ['pin', 'Pinned']]
const NUMS = ['Points', 'Comments on the post', 'Points of the post', 'Age', 'Age of the post', 'Length', 'Subreddit size', 'Account age', 'Account karma']

/* ---------- what is chosen ---------- */
const S = { show: 'removed', what: 'both', sort: 'new', from: 'all', sub: '', hap: new Set(), hapEx: false, tags: new Set(), words: '', subq: '', min: '', hard: false, open: F.open, sub2: '', pst: F.pst, pn: 8, faqOpen: new Set(F.page === 'faq' ? [0] : []), faqq: F.q, faqAt: 0, faqAll: false, postOpen: false, faqOn: 0, texts: new Set(), unfold: new Set(), tshow: F.tshow, only: F.only }
if (F.saved === '1') { S.sort = 'top'; S.what = 'c' }
if (F.sel) for (const p of F.sel.split(',')) { const [k, v] = p.split(':'); if (k === 'hap' || k === 'tags') S[k].add(v); else S[k] = v }
const base = () => ITEMS.filter(i => (S.what === 'both' || S.what === i.kind) && (!S.words || (i.title + ' ' + i.words).toLowerCase().includes(S.words.toLowerCase())) && (!S.min || i.pts >= +S.min) && !(S.tags.size && !(S.tags.has('op') && i.kind === 'p')))
const passSub = i => !S.sub || i.sub === S.sub
const passHap = i => !S.hap.size || (S.hap.has(parOff(i) ? '' : i.hap) !== S.hapEx)
const passShow = i => S.show === 'all' || (S.show === 'hard' ? isHard(i) : isRemoved(i) || (F.harder === 'a' && few().includes(i))) || (S.hap.size && !S.hapEx && S.hap.has(i.hap))
const order = l => l.sort({ new: (a, b) => a.h - b.h, top: (a, b) => b.pts - a.pts, hot: (a, b) => b.pts / (b.h + 9) - a.pts / (a.h + 9), con: (a, b) => a.pts - b.pts }[S.sort])
// with nothing chosen under "What happened" or the tags, the removed list also has the first of each kind that is only harder to see
const hardAll = () => S.hap.size || S.tags.size ? [] : order(base().filter(i => passSub(i) && isHard(i)))
const few = () => { const l = hardAll(); return S.hard ? l : l.filter((i, n) => l.findIndex(x => x.hap === i.hap) === n) }
const shown = () => { const l = base().filter(i => passSub(i) && passHap(i) && passShow(i)); return order(l) }
const nActive = () => (S.what !== 'both') + (S.sort !== 'new') + !!S.sub + !!S.hap.size + !!S.tags.size + !!S.words + !!S.min
const subs = () => { const m = {}; for (const i of base().filter(i => passHap(i) && passShow(i))) m[i.sub] = (m[i.sub] || 0) + 1; return [G, K, C, B].map(s => [s, m[s] || 0]).sort((a, b) => b[1] - a[1]) }
const hapN = k => base().filter(i => passSub(i) && (parOff(i) ? '' : i.hap) === k).length
const reset = () => { S.what = 'both'; S.sort = 'new'; S.from = 'all'; S.sub = ''; S.hap.clear(); S.hapEx = false; S.tags.clear(); S.words = ''; S.min = ''; S.hard = false }

/* ---------- pieces ---------- */
const at = (k, v = '') => `data-do="${k}"${v !== '' ? ` data-v="${esc(v)}"` : ''}`
const opt = (on, act, v, label, count, type = 'r') => type === 'pick'
  ? `<button class="opt pick${on ? ' on' : ''}" role="option" aria-selected="${on}" ${at(act, v)}>${ic('check', 's tick')}<span>${label}</span>${count != null ? `<span class="ct">${count}</span>` : ''}</button>`
  : `<button class="opt${on ? ' on' : ''}" role="${type === 'r' ? 'radio' : 'checkbox'}" aria-checked="${on}" ${at(act, v)}${count === 0 && !on ? ' data-zero' : ''}><span class="box ${type}">${type === 'c' ? ic('check') : ''}</span><span>${label}</span>${count != null ? `<span class="ct">${count}</span>` : ''}</button>`
const segShow = (wide = '') => { const all = base().filter(passSub), r = all.filter(isRemoved).length; return `<div class="seg ${wide}" role="group" aria-label="Which items to show"><button aria-pressed="${S.show === 'removed'}" ${at('show', 'removed')}>Removed <span class="ct">${r}</span></button>${F.harder === 'c' ? `<button aria-pressed="${S.show === 'hard'}" ${at('show', 'hard')}>Harder to see <span class="ct">${all.filter(isHard).length}</span></button>` : ''}<button aria-pressed="${S.show === 'all'}" ${at('show', 'all')}>All <span class="ct">${all.length}</span></button></div>` }
const lbl = (list, v) => (list.find(x => x[0] === v) || ['', ''])[1]
const sortLabel = () => lbl(SORT, S.sort) + (['top', 'con'].includes(S.sort) ? ', ' + lbl(FROM, S.from).toLowerCase() : '')
const hapLabel = () => S.hap.size ? (S.hapEx ? 'Not: ' : '') + (S.hap.size === 1 ? HAPS[[...S.hap][0]] : S.hap.size + ' reasons') : ''
const optsWhat = t => WHAT.map(([k, l]) => opt(S.what === k, 'what', k, l, null, t)).join('')
const optsSort = t => SORT.map(([k, l]) => opt(S.sort === k, 'sort', k, l, null, t)).join('') + (['top', 'con'].includes(S.sort) ? `<div class="hr"></div>` + FROM.map(([k, l]) => opt(S.from === k, 'from', k, l, null, t)).join('') : '')
const optsSub = t => { const l = subs(), q = S.subq.toLowerCase(); return opt(!S.sub, 'sub', '', 'All subreddits', l.reduce((a, b) => a + b[1], 0), t) + l.filter(x => x[0].includes(q)).map(([s, n]) => opt(S.sub === s, 'sub', s, 'r/' + s, n, t)).join('') }
// Reddit does not say on a profile whether a moderator or a bot removed something, so these are all it can offer
const HAPU = ['unk', 'red', 'lock', 'coll', 'orph', 'miss', '']
// B: the look-up sits in the filter, where the reason has no count yet
const parRow = () => S.pst === 'run' ? `<div class="parrow"><span>${HAPS.orph}</span><span class="prg" role="status">${spin}${S.pn} of 20</span></div>` : `<div class="parrow"><span>${HAPS.orph}</span><button class="tl" ${at('par')}>Look for them</button></div>`
const optsHap = () => HAPU.map(k => F.par === 'b' && k === 'orph' && S.pst !== 'done' ? parRow() : opt(S.hap.has(k), 'hap', k, HAPS[k], hapN(k), 'c')).join('')
const exHap = () => `<button class="hide${S.hapEx ? ' on' : ''}" role="switch" aria-checked="${S.hapEx}" ${at('hapEx')}><span class="tog"></span>Hide these instead</button>`
const optsTags = () => TAGS.map(([k, l]) => opt(S.tags.has(k), 'tags', k, l, null, 'c')).join('')
const words = (ph = 'Words in the title or text') => `<label class="field">${ic('search', 's')}<input data-in="words" value="${esc(S.words)}" placeholder="${ph}" aria-label="${ph}"></label>`
const numbers = () => `<div class="row2"><label class="field"><input data-in="min" inputmode="numeric" value="${esc(S.min)}" placeholder="At least" aria-label="Points, at least"></label><label class="field"><input placeholder="At most" aria-label="Points, at most"></label></div>`

const spin = '<span class="spin"></span>'
/* ---------- header and the line above it ---------- */
const STR = {
  on: ['ok', 'check', '<b>Reveddit Real-Time is running.</b> It keeps this site connected to Reddit.', '', 1],
  none: ['info', 'info', '<b>This site now needs its free extension,</b> because Reddit blocks most visitors here.', '<button class="b main sm">Add to Chrome</button>', 1],
  off: ['warn', 'warn', '<b>Reveddit Real-Time is turned off.</b> This site needs it to reach Reddit.', '<button class="b sm">How to turn it on</button>', 1],
  old: ['info', 'up', '<b>Version 0.0.6.4 is out.</b> You have 0.0.6.1. Your browser should install it within a few hours.', '<a>Not updating?</a>'],
}
/* ---------- why it needs an extension: in words, as a picture, or on a page of its own ---------- */
const ROUTE = () => { const id = 'w' + ++nid, box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--surface)" stroke="var(--line2)"/>`, mark = (y, c, d) => `<circle cx="180" cy="${y}" r="12.500" fill="var(--card)" stroke="var(--${c})" stroke-width="2"/><path d="${d}" fill="none" stroke="var(--${c})" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`
  return `<svg class="route" viewBox="0 0 360 160" role="img" aria-label="The direct way from Reddit to this site is blocked for most visitors. The way through your browser, with the extension, works."><defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.500" markerHeight="5.500" orient="auto"><path d="M0 .8 9 5 0 9.200Z" fill="var(--bluet)"/></marker></defs>
  <path d="M86 31H274" stroke="var(--text3)" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/><g fill="none" stroke="var(--bluet)" stroke-width="2.600"><path d="M43 53V117Q43 129 55 129H84" marker-end="url(#${id})"/><path d="M273 129H305Q317 129 317 117V57" marker-end="url(#${id})"/></g>
  ${box(1, 10, 84, 42)}${box(275, 10, 84, 42)}${box(88, 103, 184, 54)}${mark(31, 'ambert', 'M175.500 26.500l9 9M184.500 26.500l-9 9')}${mark(100, 'greent', 'M174.500 100.300l3.800 3.800 7.200-7.600')}
  <g font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="600" fill="var(--text)" text-anchor="middle"><text x="43" y="36">Reddit</text><text x="317" y="36">This site</text><text x="200" y="131">Your browser</text></g><g font-family="Inter, system-ui, sans-serif" font-size="12.500" font-weight="500" fill="var(--text2)" text-anchor="middle"><text x="180" y="65">Blocked for most visitors</text><text x="200" y="147.500">with the extension</text></g><svg x="102" y="116" width="30" height="30" viewBox="0 0 30 30">${TILE(30)}</svg></svg>` }
const T1 = 'font-family="Inter, system-ui, sans-serif"'
// two views, compared: the r of the logo is a periscope, so it stands in the water and sees both sides
const SIDES = () => { const id = 'v' + ++nid, wave = 'M0 98C30 90 60 90 90 97S150 105 180 97 240 90 270 97 330 104 360 96'
  return `<svg class="route sides" viewBox="0 0 360 194" role="img" aria-label="Above the water, what you see: your comment. Below the water, what everyone else sees: comment removed by moderator. The extension looks at both."><defs><clipPath id="${id}a"><rect width="360" height="194" rx="12"/></clipPath><clipPath id="${id}b"><path d="${wave}V194H0Z"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f5aa9"/><stop offset="1" stop-color="#082a50"/></linearGradient></defs><g clip-path="url(#${id}a)"><rect width="360" height="194" fill="var(--bg)"/><path d="${wave}V194H0Z" fill="url(#${id}g)"/>
  ${['var(--nametop)', '#8cc8f7'].map((c, n) => `<g fill="${c}"${n ? ` clip-path="url(#${id}b)"` : ''}><g transform="translate(6 12) scale(1.12)"><path fill-rule="evenodd" d="M18 16H36V170H18ZM36 32C41.600 20.400 51.800 14 65 14A20 20 0 1 1 65 54C61 54 57 52.500 53.500 50 42 53 36 57 36 66ZM67 24.600A9.400 9.400 0 1 0 67 43.400 9.400 9.400 0 1 0 67 24.600Z"/></g></g>`).join('')}
  <path d="M106 48H128" stroke="var(--bluet)" stroke-width="2.200" stroke-dasharray="2 5" stroke-linecap="round"/><path d="M52 147H128" stroke="#8cc8f7" stroke-width="2.200" stroke-dasharray="2 5" stroke-linecap="round"/>
  <rect x="134" y="17" width="212" height="60" rx="10" fill="#fff" stroke="var(--line2)"/><rect x="134" y="117" width="212" height="60" rx="10" fill="#ffe6e6" stroke="#e03e3e" stroke-width="1.800"/>
  <g ${T1}><g font-size="12.500" font-weight="600"><text x="148" y="39" fill="#56606a">What you see</text><text x="148" y="139" fill="#7a3535">What everyone else sees</text></g><g font-size="13.500"><text x="148" y="60" fill="#1a1b1e">Here is the source, page 4.</text><text x="148" y="160" fill="#8c2626" font-weight="600">Comment removed</text></g></g></g><rect x=".5" y=".5" width="359" height="193" rx="11.500" fill="none" stroke="var(--line)"/></svg>` }
// the ways between Reddit, your browser, you and this site
const WAYS = () => { const id = 'w' + ++nid, box = (x, y, w, h, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--surface)" stroke="${on ? 'var(--bluet)' : 'var(--line2)'}"${on ? ' stroke-width="1.800"' : ''}/>`
  return `<svg class="route ways" viewBox="0 0 360 204" role="img" aria-label="Reddit answers your browser. There, the extension first tells you what was removed, and second makes this site work again. The direct way from Reddit to this site is blocked."><defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.500" markerHeight="5.500" orient="auto"><path d="M0 .8 9 5 0 9.200Z" fill="var(--bluet)"/></marker></defs>
  <path d="M28 56V176Q28 188 40 188H293Q305 188 305 176V160" fill="none" stroke="var(--text3)" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/><g fill="none" stroke="var(--bluet)" stroke-width="2.600"><path d="M88 31H120" marker-end="url(#${id})"/><path d="M177 58V96" marker-end="url(#${id})"/><path d="M305 58V96" marker-end="url(#${id})"/></g>
  ${box(1, 8, 84, 46)}${box(128, 5, 231, 52, 1)}${box(105, 101, 146, 56)}${box(260, 101, 99, 56)}<circle cx="28" cy="122" r="12.500" fill="var(--card)" stroke="var(--ambert)" stroke-width="2"/><path d="M23.500 117.500l9 9M32.500 117.500l-9 9" fill="none" stroke="var(--ambert)" stroke-width="2.400" stroke-linecap="round"/>
  <g ${T1} font-size="13.500" font-weight="600" fill="var(--text)"><text x="43" y="36" text-anchor="middle">Reddit</text><text x="176" y="28">Your browser,</text><text x="176" y="45">with the extension</text><text x="146" y="125">Tells you what</text><text x="146" y="142">was removed</text><text x="309.500" y="125" text-anchor="middle">Makes this</text><text x="309.500" y="142" text-anchor="middle">site work</text></g><text x="45" y="126" ${T1} font-size="12.500" font-weight="500" fill="var(--text2)">Blocked</text><svg x="139" y="16" width="30" height="30" viewBox="0 0 30 30">${TILE(30)}</svg><g transform="translate(116 118) scale(.92)" fill="none" stroke="var(--bluet)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${P.bell}</g></svg>` }
const story = t => `<a ${at('goto', 'changed')}>${t}</a>`
const whyPic = () => F.why === 'd' ? SIDES() : F.why === 'e' ? WAYS() : ROUTE()
const whyText = () => F.why === 'd' ? `${SIDES()}<p>Reddit shows you your own removed comments as if nothing happened. The extension compares what you see with what everyone else sees, and tells you.</p><p class="sm2">A website can't see your side. Reddit now blocks this site's own requests too, so its pages also load through the extension.</p><p class="sm2">Your login stays in your browser. Free, and its code is public. ${story('The full story')}</p>`
  : F.why === 'e' ? `${WAYS()}<p>The extension watches your account from your own browser and tells you when something is removed. It doesn't need this site for that.</p><p class="sm2">This site needs the extension, because Reddit blocks the site's own requests.</p><p class="sm2">Your login stays in your browser. Free, and its code is public. ${story('The full story')}</p>`
  : F.why === 'a' ? `<p>This site used to ask Reddit directly. Since 2026, Reddit turns most of those requests away.</p><p>Reddit still answers you in your own browser. So the extension asks from there and hands this page the answer.</p><p>Your login stays in your browser. The extension is free, and its code is public.</p><p>${story('The full story')}</p>`
  : `${ROUTE()}<p>Reddit turns most of this site's own requests away. It still answers you, so the extension asks from your browser.</p><p class="sm2">Your login stays in your browser. Free, and its code is public. ${story('The full story')}</p>`
const whyBox = on => `${on ? `<p class="run">${ic('check', 's')}Reveddit Real-Time is running</p><p>${R() ? 'It watches your account, and this site reads Reddit through it.' : 'This site reads Reddit through it.'}${F.why === 'c' ? ' ' + story('What changed?') : ''}</p>` : ''}${on && F.why === 'c' ? '' : `<h4>Why an extension?</h4>${whyText()}`}`
const whyPop = on => S.open === 'why' ? `<div class="pop right whyp">${whyBox(on)}</div>` : ''
const whyLink = () => F.why === 'c' ? story('What changed?') : `<span class="menu"><button class="wl" aria-expanded="${S.open === 'why'}" ${at('open', 'why')}>Why an extension?</button>${phone() ? '' : whyPop()}</span>`
const strip = (ext = F.ext, mode = F.strip) => {
  if (mode === 'b' && ext === 'on') return ''
  let [c, i, t, a, q] = STR[ext]
  if (R() && ext === 'none') t = `<b>A website can't see what was removed from your account.</b> ${phone() ? 'A free extension for computers can.' : 'The free extension can.'}`
  if (R() && ext === 'off') t = "<b>Reveddit Real-Time is turned off.</b> It can't tell you about removals, and this site can't reach Reddit."
  if (phone() && ext === 'none') [t, a] = R() ? [t, ''] : ['<b>This site now needs a free extension for computers.</b> Reddit blocks most visitors here.', '']
  if (q) t += ' ' + whyLink()
  const wide = phone() && ext === 'off', link = a.startsWith('<a') ? ' ' + a : '', btn = a.startsWith('<b') ? a : ''
  return `<div class="strip ${c}"><div class="in"><span class="st">${ic(i, 's')}</span><span${wide ? ' class="grow"' : ''}>${t}${wide ? `<span style="display:block;margin:8px 0 3px">${btn}</span>` : link}</span>${wide ? '' : btn + '<span class="grow"></span>'}<button class="x" aria-label="Hide this">${ic('x', 's')}</button></div>${phone() && q && F.why !== 'c' && S.open === 'why' ? `<div class="whyin">${whyBox()}</div>` : ''}</div>`
}
// the look-up box out of the header: behind a small icon, or only on the home page
const lookPop = () => S.open === 'look' ? `<div class="pop right lookp"><form class="look" onsubmit="return false">${ic('search', 's')}<input value="" placeholder="${hint()}" aria-label="Look up a user, a subreddit or a link"><button class="b main">Look up</button></form><button class="opt rnd">${ic('shuffle', 's')}A random user</button></div>` : ''
const lookBtn = () => F.look === 'a' ? `<div class="menu${S.open === 'look' ? ' open' : ''}"><button class="n i1" ${at('open', 'look')} aria-expanded="${S.open === 'look'}" aria-label="Look something up" title="Look something up">${ic('search')}</button>${lookPop()}</div>` : ''
const lookup = () => { const r = ['thread', 'community', 'tree', 'gone', 'loading', 'history'].includes(F.page), home = ['home', 'faq', 'changed'].includes(F.page); return `<form class="look" onsubmit="return false"><span class="pre">${home ? '' : r ? 'r/' : 'u/'}</span><input value="${home ? '' : r ? G : F.me}" placeholder="u/name, r/subreddit or a link" aria-label="Look up a user, a subreddit or a link">${!home && !r && !(phone() && F.head === 'b') ? `<button type="button" class="ico" title="A random user" aria-label="A random user">${ic('shuffle')}</button>` : ''}<button class="b main"${phone() && F.head === 'b' ? ' aria-label="Look up" style="padding:0 9px"' : ''}>${phone() && F.head === 'b' ? ic('search') : 'Look up'}</button></form>` }
const themeBtn = () => `<button class="n i1" ${at('theme')} aria-label="Light or dark" title="Light or dark">${ic(F.theme === 'dark' ? 'sun' : 'moon')}</button>`
const chip = () => R() ? (F.ext !== 'on' || F.strip !== 'b' || phone() ? '' : `<div class="menu${S.open === 'why' ? ' open' : ''}"><button class="chip" aria-expanded="${S.open === 'why'}" ${at('open', 'why')}>${ic('check', 's')}Extension on${ic('down', 's')}</button>${whyPop(1)}</div>`) : F.strip === 'b' && F.ext === 'on' ? `<div class="menu${S.open === 'why' ? ' open' : ''}">${phone() ? `<button class="n i1" title="Reveddit Real-Time is running" aria-label="Reveddit Real-Time is running" aria-expanded="${S.open === 'why'}" ${at('open', 'why')} style="min-width:30px;padding:0"><span class="dot"></span></button>` : `<button class="chip" aria-expanded="${S.open === 'why'}" ${at('open', 'why')}><span class="dot"></span>Extension on${ic('down', 's')}</button>`}${whyPop(1)}</div>` : ''
const header = () => {
  if (F.head === 'b') return `<header class="bar"><div class="in"><a class="name" aria-label="reveddit home" ${at('goto', 'home')}>${phone() ? TILE(36) : NAME(28)}</a>${F.page === 'home' ? '<span style="flex:1"></span>' : lookup()}<div class="nav">${phone() ? '' : chip()}<div class="menu${S.open === 'menu' ? ' open' : ''}"><button class="n i1" ${at('open', 'menu')} aria-label="Menu" style="min-width:44px;min-height:44px">${ic('menu')}</button>${S.open === 'menu' ? `<div class="pop right">${phone() ? `<button class="opt" ${at('open', 'why')}><span class="dot"></span>Extension on</button><div class="hr"></div>` : ''}${['F.A.Q.', 'Add-ons', 'Settings', 'Donate', 'Contact'].map(x => `<button class="opt">${x}</button>`).join('')}<div class="hr"></div><button class="opt" ${at('theme')}>${ic(F.theme === 'dark' ? 'sun' : 'moon', 's')}${F.theme === 'dark' ? 'Light theme' : 'Dark theme'}</button></div>` : ''}${phone() && F.ext === 'on' ? whyPop(1) : ''}</div></div></div></header>`
  return `<header class="bar"><div class="in"><a class="name" aria-label="reveddit home" ${at('goto', 'home')}>${NAME(phone() ? 25 : 28)}</a>${F.page === 'home' || F.look ? '' : lookup()}<nav class="nav">${chip()}<a ${at('goto', 'faq')}>F.A.Q.</a><a class="ad">Add-ons</a>${lookBtn()}<button class="n i1" aria-label="Settings" title="Settings">${ic('gear')}</button>${themeBtn()}</nav></div></header>`
}

/* ---------- filters ---------- */
const menu = (key, label, set, body, cls = '') => `<div class="menu${S.open === key ? ' open' : ''}"><button class="mb${set ? ' set' : ''}" aria-expanded="${S.open === key}" ${at('open', key)}>${fi(key)}${label}${ic('down', 's')}</button>${S.open === key ? `<div class="pop ${cls}">${body}</div>` : ''}</div>`
const toolsRow = () => `<div class="tools">${F.show !== 'b' ? segShow() : ''}
  ${menu('sort', sortLabel(), S.sort !== 'new', optsSort('pick'))}
  ${menu('what', F.harder === 'c' && S.what === 'both' ? 'Kind' : lbl(WHAT, S.what), S.what !== 'both', optsWhat('pick'))}
  ${menu('sub', S.sub ? 'r/' + S.sub : 'Subreddit', !!S.sub, `<label class="field">${ic('search', 's')}<input data-in="subq" value="${esc(S.subq)}" placeholder="Find a subreddit" aria-label="Find a subreddit"></label><div data-part="sub">${optsSub('pick')}</div>`)}
  ${menu('hap', hapLabel() || 'What happened', !!S.hap.size, optsHap() + '<div class="hr"></div>' + exHap())}
  ${menu('more', 'More', S.tags.size || S.min, moreBody(), 'wide right')}</div>`
const moreBody = () => `<div class="cols"><div><p class="lab">Who wrote it, and where</p>${optsTags()}</div><div><p class="lab">Points</p>${numbers()}<p class="lab" style="margin-top:14px">Another number</p><label class="field"><span style="flex:1">Choose one</span>${ic('down', 's')}</label><p class="lab" style="margin-top:14px">Flair</p><div class="row2"><label class="field"><input placeholder="Post flair" aria-label="Post flair"></label><label class="field"><input placeholder="User flair" aria-label="User flair"></label></div><p class="lab" style="margin-top:14px">Link</p><label class="field"><input placeholder="Part of the address" aria-label="Part of the address"></label></div></div><div class="foot"><button class="b sm" ${at('reset')}>Clear all</button><span class="grow"></span><button class="b sm">Use as my default</button></div>`
const sideCol = () => `<aside class="side" aria-label="Filters">
  ${F.show !== 'b' ? `<div class="grp">${segShow('wide')}</div>` : ''}
  <div class="grp"><p class="lab"><span class="ln">${fi('sort')}Sort by</span></p>${optsSort('r')}</div>
  <div class="grp"><p class="lab"><span class="ln">${fi('what')}Kind</span></p>${optsWhat('r')}</div>
  <div class="grp"><p class="lab"><span class="ln">${fi('sub')}Subreddit</span></p>${optsSub('r')}</div>
  <div class="grp"><p class="lab"><span class="ln">${fi('hap')}What happened</span> ${S.hap.size ? `<a ${at('clearhap')}>Clear</a>` : ''}</p>${optsHap()}</div>
  <div class="grp"><p class="lab">Words</p>${words('Title or text')}</div>
  <div class="grp"><button class="fold">${fi('tags')}Author and tags ${ic('down', 's')}</button><button class="fold">${fi('nums')}Points and other numbers ${ic('down', 's')}</button><button class="fold">${fi('fl')}Flair and link ${ic('down', 's')}</button></div>
  <div class="grp" style="display:flex;gap:8px;flex-wrap:wrap"><button class="b sm">Use as my default</button><button class="b sm text" ${at('reset')}>Clear</button></div></aside>`
const panelTop = () => `<div class="tools">${F.show !== 'b' ? segShow() : ''}<button class="mb${nActive() ? ' set' : ''}" aria-expanded="${S.open === 'panel'}" ${at('open', 'panel')}>${ic('filter', 's')}Filters${nActive() ? ' (' + nActive() + ')' : ''}${ic('down', 's')}</button></div>`
const panel = () => S.open !== 'panel' ? '' : `<div class="panel"><div class="grid">
  <div class="stack"><div><p class="lab"><span class="ln">${fi('what')}Kind</span></p>${optsWhat('r')}</div><div><p class="lab"><span class="ln">${fi('sort')}Sort by</span></p>${optsSort('r')}</div></div>
  <div class="stack"><div><p class="lab"><span class="ln">${fi('sub')}Subreddit</span></p>${optsSub('r')}</div><div><p class="lab"><span class="ln">${fi('tags')}Who wrote it, and where</span></p>${optsTags()}</div></div>
  <div><p class="lab"><span class="ln">${fi('hap')}What happened</span></p>${optsHap()}${exHap()}</div>
  <div class="stack"><div><p class="lab">Words</p>${words('Title or text')}</div><div><p class="lab"><span class="ln">${fi('nums')}Points</span></p>${numbers()}</div><div><p class="lab">Another number</p><label class="field"><span style="flex:1">Choose one</span>${ic('down', 's')}</label></div><div><p class="lab"><span class="ln">${fi('fl')}Flair</span></p><div class="row2"><label class="field"><input placeholder="Post" aria-label="Post flair"></label><label class="field"><input placeholder="User" aria-label="User flair"></label></div></div><div><p class="lab">Link</p><label class="field"><input placeholder="Part of the address" aria-label="Part of the address"></label></div></div>
  </div><div class="foot"><button class="b sm" ${at('reset')}>Clear all</button><button class="b sm">Use as my default</button><span class="grow"></span><button class="b sm text" ${at('open', '')}>Close</button></div></div>`
const accs = [['sort', 'Sort by', () => sortLabel(), () => S.sort !== 'new', () => optsSort('r')], ['what', 'Kind', () => lbl(WHAT, S.what), () => S.what !== 'both', () => optsWhat('r')], ['sub', 'Subreddit', () => S.sub ? 'r/' + S.sub : 'All', () => !!S.sub, () => optsSub('r')], ['hap', 'What happened', () => hapLabel() || 'Anything', () => !!S.hap.size, () => optsHap() + exHap()], ['tags', 'Author and tags', () => S.tags.size ? S.tags.size + ' on' : 'Any', () => !!S.tags.size, () => optsTags()], ['nums', 'Points and numbers', () => S.min ? 'At least ' + S.min : 'Any', () => !!S.min, () => numbers()], ['fl', 'Flair and link', () => 'Any', () => false, () => `<div class="row2"><label class="field"><input placeholder="Post flair" aria-label="Post flair"></label><label class="field"><input placeholder="User flair" aria-label="User flair"></label></div>`]]
const accList = () => accs.map(([k, l, v, on, body]) => `<button class="acc${S.sub2 === k ? ' open' : ''}" aria-expanded="${S.sub2 === k}" ${at('acc', k)}>${fi(k)}${l}<span class="v${on() ? ' set' : ''}">${v()}</span>${ic('down', 's')}</button>${S.sub2 === k ? `<div class="accb">${body()}</div>` : ''}`).join('')
const nShown = () => shown().length
const phoneSheet = () => {
  if (S.open === 'sheet') return `<div class="scrim" ${at('open', '')}></div><div class="sheet" role="dialog" aria-label="Filters"><div class="grab"></div><div class="hd">Filters<div class="r"><button class="b sm text" ${at('reset')}>Clear</button><button class="xb" ${at('open', '')} aria-label="Close">${ic('x')}</button></div></div><div class="bd">${words()}<div style="height:12px"></div>${F.show !== 'b' ? segShow('wide') + '<div style="height:12px"></div>' : ''}${accList()}<button class="acc" style="color:var(--bluet)">Use these as my default</button></div><div class="ft"><button class="b main" ${at('open', '')}>Show ${nShown()} item${nShown() === 1 ? '' : 's'}</button></div></div>`
  if (S.open === 'drawer') return `<div class="scrim" ${at('open', '')}></div><div class="draw" role="dialog" aria-label="Filters"><div class="hd">Filters<div class="r"><button class="xb" ${at('open', '')} aria-label="Close">${ic('x')}</button></div></div><div class="bd">${F.show !== 'b' ? segShow('wide') + '<div style="height:12px"></div>' : ''}${words('Find words')}<div style="height:12px"></div>${accList()}<button class="acc" style="color:var(--bluet)">Use these as my default</button></div><div class="ft"><button class="b" ${at('reset')}>Clear</button><button class="b main" ${at('open', '')}>Show ${nShown()}</button></div></div>`
  if (S.open.startsWith('chip-')) { const k = S.open.slice(5), a = accs.find(x => x[0] === k); if (k === 'more') return `<div class="scrim" ${at('open', '')}></div><div class="sheet" role="dialog" aria-label="More filters"><div class="grab"></div><div class="hd">More filters<div class="r"><button class="xb" ${at('open', '')} aria-label="Close">${ic('x')}</button></div></div><div class="bd">${words()}<div style="height:12px"></div>${accs.slice(4).map(([k, l, v, on, body]) => `<button class="acc${S.sub2 === k ? ' open' : ''}" ${at('acc', k)}>${fi(k)}${l}<span class="v">${v()}</span>${ic('down', 's')}</button>${S.sub2 === k ? `<div class="accb">${body()}</div>` : ''}`).join('')}<button class="acc" style="color:var(--bluet)">Use these as my default</button><button class="acc" ${at('reset')}>Clear all</button></div></div>`
    return `<div class="scrim" ${at('open', '')}></div><div class="sheet" role="dialog" aria-label="${a[1]}"><div class="grab"></div><div class="hd">${a[1]}<div class="r"><button class="xb" ${at('open', '')} aria-label="Close">${ic('x')}</button></div></div><div class="bd">${a[4]()}</div></div>` }
  return ''
}
const chipsRow = () => `<div class="chips"><button class="mb${S.sort !== 'new' ? ' set' : ''}" ${at('open', 'chip-sort')}>${fi('sort')}${sortLabel()}${ic('down', 's')}</button><button class="mb${S.sub ? ' set' : ''}" ${at('open', 'chip-sub')}>${fi('sub')}${S.sub ? 'r/' + S.sub : 'Subreddit'}${ic('down', 's')}</button><button class="mb${S.hap.size ? ' set' : ''}" ${at('open', 'chip-hap')}>${fi('hap')}${hapLabel() || 'What happened'}${ic('down', 's')}</button><button class="mb${S.what !== 'both' ? ' set' : ''}" ${at('open', 'chip-what')}>${fi('what')}${S.what === 'both' ? 'Kind' : lbl(WHAT, S.what)}${ic('down', 's')}</button><button class="mb" ${at('open', 'chip-more')}>${fi('more')}More</button></div>`

/* ---------- not removed, but harder to see ---------- */
const HARDWHY = 'Others see them collapsed, or under something that was removed.'
const hardLine = () => {
  if (S.show === 'hard') return `<div class="note line">${ic('info', 's')}<span>These weren't removed. ${HARDWHY}</span></div>`
  const all = hardAll().length, n = few().length
  if (F.harder !== 'a' || S.show !== 'removed' || !all) return ''
  if (F.par === 'a') return `<div class="note line hardl par">${ic('lid')}<span>Also here: ${S.hard || all === n ? all : `${n} of ${all}`} that ${all === 1 ? "isn't" : "aren't"} removed, only harder to see.${all > n || S.hard ? ` <button class="tl" ${at('hard')}>${S.hard ? 'Show fewer' : `Show the other ${all - n}`}</button>` : ''}<span class="par2">${S.pst === 'run' ? `<span class="prg" role="status">${spin}Looking under removed comments, ${S.pn} of 20</span><button class="tl" ${at('parstop')}>Stop</button>` : S.pst === 'done' ? `<span>Found 2 in your 20 newest replies.</span><button class="tl">Look at 20 more</button>` : `<button class="tl" ${at('par')}>Look for replies under removed comments</button>`}</span></span></div>`
  if (R()) return `<div class="note line hardl">${ic('lid')}<span>Also here: ${S.hard || all === n ? all : `${n} of ${all}`} that ${all === 1 ? "isn't" : "aren't"} removed, only harder to see.${all > n || S.hard ? ` <button class="tl" ${at('hard')}>${S.hard ? 'Show fewer' : `Show the other ${all - n}`}</button>` : ''}</span></div>`
  return `<div class="note line hardl">${ic('lid')}<span>${S.hard ? `Also showing all ${all}` : all > n ? `Also showing ${n} of ${all}` : `Also showing ${all}`} that ${all === 1 ? "isn't" : "aren't"} removed, only harder to see.${all > n || S.hard ? ` <button class="tl" ${at('hard')}>${S.hard ? 'Show fewer' : 'Show all ' + all}</button>` : ''}</span></div>`
}
const hardGroup = () => {
  const all = hardAll().length, l = few()
  if (F.harder !== 'b' || S.show !== 'removed' || !all) return ''
  return `<section class="hard"><div class="hh"><h2>${ic('lid')}Not removed, but harder to see</h2><p>${HARDWHY}</p></div>${l.map(item).join('')}${all > l.length || S.hard ? `<button class="b" ${at('hard')}>${S.hard ? 'Show fewer' : `Show the other ${all - l.length}`}</button>` : ''}</section>`
}

/* ---------- items ---------- */
const tag = (hap, card = F.card, onPost = false, by = '') => { let h = HAP.find(x => x[0] === hap); if (!h) return ''; if (by && R()) h = [hap, `Removed by u/${by}`, `[removed] by u/${by}`]; if (onPost && h[3]) h = [hap, h[3], h[4]]; const red = removedIds.includes(hap); return card === 'b' ? `<span class="tag k">${esc(h[2])}<button class="q" aria-label="What this means">?</button></span>` : `<span class="tag ${red ? 'r' : hap === 'appr' ? 'g' : ''}">${h[1]}<button class="q" aria-label="What this means">?</button></span>` }
const nkids = c => (c.kids || []).reduce((a, k) => a + 1 + nkids(k), 0)
const linksFit = (i, thread) => {
  const l = thread && i.gone ? ['Look for a copy', 'Look for copies of all of them', 'Hide the ones without a copy', 'As it was then', 'Open on Reddit', 'Message the mods'] : thread ? ['Context', ...(i.kids ? [`Hide replies (${nkids(i)})`] : []), 'Only this author', 'As it was then', 'Save this link', 'Open on Reddit', ...(i.hap && removedIds.includes(i.hap) ? ['Message the mods'] : [])] : i.kind === 'c' ? ['See it in context', `Full thread (${i.n})`, 'Only my comments in it', 'Open on Reddit', 'Copy direct link', 'Message the mods'] : [`Full thread (${i.n})`, 'Open on Reddit', 'Other discussions', 'Copy direct link', 'Message the mods']
  if (F.ptext === 'b' && !thread && PTEXT[i.id]) l.unshift(S.texts.has(i.id) ? 'Hide the text' : 'Show the text')
  const key = 'lk' + (thread ? 't' : '') + i.id
  return `<div class="links fit"${thread && i.gone ? ' data-max="1"' : ''}>${l.map((x, n) => `<a class="${n ? '' : 'first'}" data-l${/ the text$/.test(x) ? ' ' + at('text', i.id) : ''}>${x}</a>`).join('')}<div class="menu" hidden><button ${at('open', key)} aria-expanded="${S.open === key}">More ${ic('down', 's')}</button>${S.open === key ? '<div class="pop"></div>' : ''}</div></div>`
}
// measured on the page itself: as many as fit stay, the rest go under More
const fit = () => app.querySelectorAll('.links.fit').forEach(el => {
  const as = [...el.querySelectorAll('[data-l]')], more = el.querySelector('.menu'), W = el.clientWidth, gap = parseFloat(getComputedStyle(el).columnGap) || 18
  as.forEach(a => { a.hidden = false }); more.hidden = true
  const max = +el.dataset.max || 99, w = as.map(a => a.getBoundingClientRect().width); if (max > 90 && w.reduce((a, b) => a + b, 0) + gap * (as.length - 1) <= W + .5) return
  more.hidden = false; const mw = more.getBoundingClientRect().width; let n = 0, x = 0
  while (n < Math.min(as.length, max) && (max < 90 || x + w[n] + gap + mw <= W + .5)) x += w[n++] + gap
  n = Math.max(1, n); as.forEach((a, k) => { a.hidden = k >= n })
  const pop = more.querySelector('.pop'); if (pop) pop.innerHTML = as.slice(n).map(a => `<button class="opt">${a.textContent}</button>`).join('')
})
const linksOf = (i, thread) => {
  if (R()) return linksFit(i, thread)
  const all = thread && i.gone ? ['Look for a copy', 'Permalink', 'Parent', 'Hide replies (1)', 'As of', 'Message the mods'] : thread ? ['Permalink', 'Parent', 'Hide replies (1)', 'Only this author', 'As of', 'Preserve', 'Message the mods'] : i.kind === 'c' ? ['Context', `Full thread (${i.n})`, 'My comments in it', 'Reddit', 'Direct link', 'Message the mods'] : [`${i.n} comments`, 'Reddit', 'Other discussions', 'Subreddit list', 'Direct link', 'Message the mods']
  if (F.links === 'b') return `<div class="links">${all.map((x, n) => `<a class="${n ? '' : 'first'}">${x}</a>`).join('')}</div>`
  const two = thread && i.gone ? ['Look for a copy', 'Context'] : thread ? ['Context', 'Hide replies (1)'] : i.kind === 'c' ? ['See it in context', `Full thread (${i.n})`] : [`Full thread (${i.n})`, 'Reddit']
  const rest = thread && i.gone ? ['Look for copies of all of them', 'Hide the ones without a copy', 'As it was then', 'Open on Reddit', 'Message the mods'] : thread ? ['Only this author', 'As it was then', 'Save this link', 'Open on Reddit', 'Message the mods'] : i.kind === 'c' ? ['Only my comments in it', 'Open on Reddit', 'Copy direct link', 'Message the mods'] : ['Other discussions', 'Subreddit list', 'Copy direct link', 'Message the mods']
  const key = 'lk' + (thread ? 't' : '') + i.id
  return `<div class="links">${two.map((x, n) => `<a class="${n ? '' : 'first'}">${x}</a>`).join('')}<div class="menu"><button ${at('open', key)} aria-expanded="${S.open === key}">More ${ic('down', 's')}</button>${S.open === key ? `<div class="pop">${rest.map(x => `<button class="opt">${x}</button>`).join('')}</div>` : ''}</div></div>`
}
const ptext = i => {
  const t = F.ptext && i.kind === 'p' && PTEXT[i.id]; if (!t) return ''
  const on = S.texts.has(i.id)
  if (F.ptext === 'b') return on ? `<p class="words">${t}</p>` : ''
  return `<p class="words${on ? '' : ' two2l'}" data-clamp="${i.id}">${t}</p><button class="tl mor" ${at('text', i.id)}${on ? '' : ' hidden'}>${on ? 'Show less' : 'Show more'}</button>`
}
// two lines, and "Show more" only where there is more
const clamp = () => app.querySelectorAll('.two2l').forEach(p => { p.nextElementSibling.hidden = p.scrollHeight <= p.clientHeight + 2 })
const item = i => {
  if (R()) {
    const rem = isRemoved(i), mark = i.hap && !(other() && i.kind === 'c') && !parOff(i), meta = `${i.pts} points · ${ago(i.h)}`, own = F.names && !i.ex && i.kind === 'c' && OWN.includes(i.id)
    return `<article class="item${rem ? ' removed' : ''}${i.pin ? ' pin-' + i.pin : ''}">${mark ? `<div class="top">${tag(i.hap, 'a', i.id === 14)}<span class="meta">${meta}</span></div>` : ''}${i.pin ? pin(i.pin, i.pinT) : ''}<h3>${i.flair ? `<span class="flair">${i.flair}</span>` : ''}<a>${esc(i.title)}</a></h3><p class="where">${i.by ? `Post by ${who(i.by, i.role)}` : own ? who(mine(), 'op') : i.kind === 'c' ? 'Comment' : 'Post'} in <a>r/${i.sub}</a>${mark ? '' : ' · ' + meta}</p>${i.words ? `<p class="words">${esc(i.words)}</p>` : ''}${ptext(i)}${linksOf(i)}</article>`
  }
  const rem = isRemoved(i), fl = i.flair ? `<span class="flair">${i.flair}</span>` : '', meta = `${i.pts} points · ${ago(i.h)}`, w = i.words ? `<p class="words">${esc(i.words)}</p>` : ''
  if (F.card === 'b') return `<article class="item${rem ? ' removed' : ''}"><h3>${fl}<a>${esc(i.title)}</a></h3><p class="where" style="margin:1px 0 7px"><span class="who">${F.me}</span> in <a>r/${i.sub}</a> · ${meta}</p>${i.hap ? tag(i.hap, F.card, i.id === 14) : ''}${w}${linksOf(i)}</article>`
  return `<article class="item${rem ? ' removed' : ''}">${i.hap ? `<div class="top">${tag(i.hap, F.card, i.id === 14)}<span class="meta">${meta}</span></div>` : ''}<h3>${fl}<a>${esc(i.title)}</a></h3><p class="where">${i.kind === 'c' ? 'Comment' : 'Post'} in <a>r/${i.sub}</a>${i.hap ? '' : ' · ' + meta}</p>${w}${linksOf(i)}</article>`
}
const list = () => { const l = shown(); if (!l.length) { const more = S.show === 'all' ? 0 : base().filter(i => passSub(i) && passHap(i)).length; return `<div class="empty"><b>${S.words ? `No ${S.show === 'removed' ? 'removed item' : 'item'} has "${esc(S.words)}" in it` : 'Nothing matches these filters'}</b>${more ? `${more} of all ${ITEMS.length} ${more === 1 ? 'does' : 'do'}.<br><button class="b main" ${at('show', 'all')}>Show ${more === 1 ? 'it' : 'those ' + more}</button> ` : `${ITEMS.length} items are loaded.<br>`}<button class="b" ${at('reset')}>Clear the filters</button></div>` + hardGroup() } return l.map(item).join('') + hardGroup() + `<p class="end">That is all of the ${ITEMS.length} newest items.</p>` }
const NOTE = { short: 'Reddit no longer shows which of a profile\'s comments were removed. The ones marked here were found by your extension.', }
const savedLine = () => F.saved === '1' ? `<div class="note line sv">${ic('filter')}<span>Your saved filters are on. <button class="tl" ${at('unsave')}>Stop using them</button></span></div>` : ''
const note = () => R() ? savedLine() + (other() ? `<div class="note line">${ic('info', 's')}<span>Reddit no longer shows which of someone else's comments were removed.</span></div>` : '') : S.show === 'hard' ? '' : F.note === 'a' ? `<div class="note line">${ic('info', 's')}<span>Removed comments are the ones your extension found. <a>Why?</a></span></div>` : F.note === 'b' ? `<div class="note box1">${ic('info')}<span class="grow"><b>Removed comments</b><br>${NOTE.short} <a>More about this</a></span><button class="x" aria-label="Hide this">${ic('x', 's')}</button></div>` : ''
const loadedMark = () => F.thumb === 'b' ? `<span class="loaded">${ic('check', 's')}Loaded</span>` : ''
const find = () => !phone() && F.filt === 'a' ? `<label class="field find">${ic('search', 's')}<input data-in="words" value="${esc(S.words)}" placeholder="Find words" aria-label="Find words in these items"></label>` : ''
const sentence = () => { const all = base().filter(passSub), r = all.filter(isRemoved).length; return S.show === 'removed' ? `<h1>${r} of ${all.length} were removed</h1>${F.harder === 'c' ? `<button class="b sm" ${at('show', 'hard')}>Show ${all.filter(isHard).length} harder to see</button>` : ''}<button class="b sm" ${at('show', 'all')}>Show all ${all.length}</button>` : S.show === 'hard' ? `<h1>${all.filter(isHard).length} are harder to see</h1><button class="b sm" ${at('show', 'removed')}>Show only removed</button><button class="b sm" ${at('show', 'all')}>Show all ${all.length}</button>` : `<h1>All ${all.length}, with ${r} removed</h1><button class="b sm" ${at('show', 'removed')}>Show only removed</button>` }
const mine = () => other() ? 'someone_else' : F.me
const posts = () => base().filter(i => passSub(i) && i.kind === 'p')
const sentence2 = () => {
  const all = base().filter(passSub), r = all.filter(isRemoved).length, rest = all.length - all.filter(i => isRemoved(i) || few().includes(i)).length, on = S.show === 'all'
  const say = other() ? `${r} of ${posts().length} posts ${r === 1 ? 'was' : 'were'} removed` : `${r} of ${all.length} ${r === 1 ? 'was' : 'were'} removed`
  if (F.back === 'c') return `<h1>${say}</h1><button class="b sm chk${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" ${at('show', on ? 'removed' : 'all')}><span class="box c">${ic('check')}</span>Show all ${all.length}</button>`
  return on ? `<h1>All ${all.length}, with ${r} removed</h1><button class="b sm" ${at('show', 'removed')}>${F.back === 'b' ? `Hide the other ${rest}` : 'Show fewer'}</button>` : `<h1>${say}</h1><button class="b sm" ${at('show', 'all')}>Show all ${all.length}</button>`
}
const copyBtn = () => `<button class="b sm text">${ic('link', 's')}Copy link</button>`
const head2 = (body, right = `${find()}${copyBtn()}`) => `<div class="head hh2"><div class="hl"><p class="whose"><b>${NONE[F.state] ? NONE[F.state].pre ?? 'u/' : 'u/'}${mine()}</b><span>${NONE[F.state] ? NONE[F.state].facts : F.state === 'load' || F.state === 'fail' ? '' : 'The last 9 days'}</span></p><div class="hs">${body}</div></div>${right ? `<div class="r">${right}</div>` : ''}</div>`
const headLine = () => R() ? head2(sentence2()) : F.show === 'b' ? `<div class="head">${sentence()}${loadedMark()}<div class="r">${find()}<button class="b sm text">${ic('link', 's')}Copy link</button></div></div>` : `<div class="head"><div class="ti"><h1>u/${F.me}</h1><span class="sub">The last 9 days${phone() ? '' : ', ' + ITEMS.length + ' items'}</span></div>${loadedMark()}<div class="r">${find()}<button class="b sm text">${ic('link', 's')}Copy link</button></div></div>`
const bones = n => [[34, 92, 60], [28, 84], [38, 95, 72], [30, 66]].slice(0, n).map(w => `<div class="skb">${sk(...w)}</div>`).join('')
const details = () => `<details class="tdet"><summary>Technical details${ic('down', 's')}</summary><p>Direct access to Reddit: blocked. Extension: running, 0.0.6.5. Its request: refused (403). API key: none.</p></details>`
// [sign, headline, words, what can be done]. The age and the karma come with the answer the site already asks for
const go = (t, main) => `<button class="b${main ? ' main' : ''}">${t}</button>`
const NONE = {
  ban: { who: 'sample_reader', facts: 'Your account' },
  hidden: { who: 'quiet_account_test', facts: '4 years old · 10,016 karma', i: 'eyeoff', h: 'This history is most likely hidden', p: ['Reddit lists no posts or comments for this account, though it has karma. Reddit lets people hide them from their profile, and doesn\'t say when someone has. They may also have deleted everything.'], own: 'Is it yours? Sign in to it on Reddit in this browser, then reload. Your own list shows here, hidden or not.', act: go('Open on Reddit') },
  fresh: { t: 'A new account, or one that never wrote anything', who: 'new_account_test', facts: '2 days old · 1 karma', i: 'bubble', h: 'Nothing here yet', p: ['Reddit lists no posts or comments for this account.'], act: go('Open on Reddit') },
  tab: { t: 'One empty tab, such as Posts', who: 'potting_shed_test', facts: '3 years old · 8,204 karma', i: 'bubble', h: 'No posts to show', p: ['Its comments may still be listed.'], act: go('Show comments and posts') },
  nobody: { t: 'A name that nobody has', who: 'never_made_test', facts: '', i: 'search', h: 'No account has this name', p: ['Check the spelling.'], act: '<form class="look" onsubmit="return false"><span class="pre">u/</span><input value="never_made_test" aria-label="Look up another name"><button class="b main">Look up</button></form>' },
  suspended: { t: 'A suspended account', who: 'suspended_test', facts: '', i: 'shield', h: 'Reddit suspended this account', p: ['Reddit doesn\'t show its posts and comments while it is suspended.'], act: go('Open on Reddit') },
  gone: { t: 'Deleted or shadowbanned', who: 'gone_account_test', facts: '', i: 'cross', h: 'This account is deleted or shadowbanned', p: ['Reddit gives the same answer for both. If it is yours and you can still sign in, it is shadowbanned: only you see what you write.'], act: go('Open on Reddit') + go('Ask in r/ShadowBan') },
}
// a subreddit that can't be listed, and an address that leads nowhere
const still = (...l) => `<ul class="still">${l.map(x => `<li>${x}</li>`).join('')}</ul>`, lookF = `<form class="look" onsubmit="return false"><input placeholder="${innerWidth <= 700 ? 'u/name, r/name or a link' : 'u/name, r/subreddit or a link'}" aria-label="Look something up"><button class="b main">Look up</button></form>`
Object.assign(NONE, {
  nolog: { pre: 'r/', who: G, facts: '', i: 'rslash', h: "This subreddit doesn't publish what it removes", p: ["Some subreddits make their moderators' log public, and this site lists what they removed. This one doesn't."], own: `What still works here:${still('<a>Its most upvoted removed comments</a>, up to June 2021', 'Any of its threads. Paste a link and see where comments were removed:')}`, act: lookF },
  priv: { t: 'Private', pre: 'r/', who: 'privatetest', facts: '', i: 'shield', h: 'This subreddit is private', p: ['Only its members can see it.'], act: go('Open on Reddit') },
  banned: { t: 'Banned', pre: 'r/', who: 'bannedtest', facts: '', i: 'cross', h: 'Reddit banned this subreddit', p: ['<a>Its most upvoted removed comments</a> are still here, up to June 2021.'], act: go('Open on Reddit') },
  quar: { t: 'Quarantined', pre: 'r/', who: 'quarantinedtest', facts: '', i: 'warn', h: 'Reddit quarantined this subreddit', p: ["This site can't list it. On Reddit you can open it after a warning."], act: go('Open on Reddit') },
  nosub: { t: 'A name that no subreddit has', pre: 'r/', who: 'nosuchsubtest', facts: '', i: 'search', h: 'No subreddit has this name', p: ['Check the spelling.'], act: `<form class="look" onsubmit="return false"><span class="pre">r/</span><input value="nosuchsubtest" aria-label="Look up another name"><button class="b main">Look up</button></form>` },
  wrong: { pre: '', who: '', facts: '', i: 'search', h: "There is no page at this address", p: ['Look something up, or go to the <a>home page</a>, the <a>F.A.Q.</a> or <a>Why an extension?</a>'], act: lookF },
})
const noneView = (k, sheet) => {
  const x = NONE[k], st = F.state; F.state = k; const me = F.me; F.me = x.who
  const p = x.p.map(t => `<p>${t}</p>`).join('') + (x.own ? `<div class="sm3">${x.own}</div>` : ''), act = `<div class="go2">${x.act}</div>`
  const out = F.hid === 'a' ? head2(`<h1>${x.h}</h1>`, '') + `<div class="failm none1">${p}${act}</div>`
    : head2('', '') + `<section class="veil">${ic(x.i, 'xl')}<h1>${x.h}</h1>${p}${act}</section>${sheet ? '' : `<div class="gh" aria-hidden="true">${bones(2)}</div>`}`
  F.state = st; F.me = me; return out
}
const COPY = [['Before', '<span class="np">Its words and author are not public</span>', '', 1], ['While it looks', `<span class="np">${spin}Looking in the Internet Archive</span>`, ''], ['No copy', '<span class="np">The Internet Archive has no copy of it</span>', ''], ['Found', '', '<p class="words">You can plant them deeper than that. The stem grows roots.</p><p class="src1">From a copy at archive.org, saved on June 14, 2026. <a>Open the copy</a></p>']]
const casesPage = () => `<main class="scene cases">${(F.set === 'r' ? ['priv', 'banned', 'quar', 'nosub'] : ['fresh', 'tab', 'nobody', 'suspended', 'gone']).map(k => `<section><p class="lbl">${NONE[k].t}</p>${noneView(k, 1)}</section>`).join('')}</main>`
// one's own page while Reddit hides the account from everyone else: the extension noticed, and tells the site
const BAN = { h: 'Only you can see this account', p: 'Reddit hides your profile, posts and comments from everyone else. That is most likely a shadowban, and Reddit doesn\'t tell people about those.', s: 'Noticed on December 23. Removal alerts are paused until it ends.' }
const banPage = () => {
  const appeal = `<button class="b main">Appeal to Reddit</button>`, what = `<a class="bana">What is a shadowban?</a>`
  if (F.ban !== 'b') return `<main class="page">${head2('', '')}<section class="veil ban">${ic('eyeoff', 'xl')}<h1>${BAN.h}</h1><p>${BAN.p}</p><div class="sm3">${BAN.s}</div><div class="go2">${appeal}${go('Show my 24 items')}</div>${what}</section><div class="gh" aria-hidden="true">${bones(2)}</div>${foot()}</main>`
  S.show = 'all'
  const l = shown()
  return `<main class="page"><section class="banb">${ic('eyeoff')}<div><b>${BAN.h}</b><p>${BAN.p}</p><p class="sm">${BAN.s}</p><div class="go2">${appeal}${what}</div></div></section>${head2('<h1>Others see none of these 24</h1>', phone() ? '' : undefined)}${phone() ? '' : toolsRow()}${l.slice(0, phone() ? 6 : 8).map(item).join('')}</main>${phone() ? `<button class="fab">${ic('filter')}Filters</button>` : ''}`
}
const statePage = () => {
  if (F.state === 'ban') return banPage()
  if (NONE[F.state]) return `<main class="page">${noneView(F.state)}${foot()}</main>`
  const ph = phone(), a = F.load === 'a', fail = F.state === 'fail'
  const quiet = ph ? '' : `<div class="off" aria-hidden="true">${toolsRow()}</div>`
  if (F.state === 'more') { const l = shown(); return `<main class="page">${headLine()}${ph ? '' : toolsRow()}${hardLine()}${l.slice(0, 3).map(item).join('')}${a ? `<p class="endw" role="status">${spin}Loading older ones, 100 so far</p>` : ''}</main>` }
  if (a) return `<main class="page">${head2(fail ? `<h1>Reddit didn't answer</h1>` : `<h1 class="ld1" role="status">${spin}Loading from Reddit</h1>`, '')}${fail ? `<div class="failm"><p>The extension is running, so the problem is most likely on Reddit's side. It often works again a minute later.</p><button class="b main" ${at('retry')}>${ic('retry', 's')}Try again</button>${details()}</div>` : quiet + bones(4)}</main>`
  return `<main class="page">${head2(fail ? '' : '<h1 class="dim">&nbsp;</h1>', '')}${quiet}${fail ? '<p class="end">Nothing has loaded yet.</p>' : bones(4)}</main>`
}
const topLine = () => F.load === 'b' && F.state ? (F.state === 'fail' ? `<div class="strip warn"><div class="in"><span class="st">${ic('warn', 's')}</span><span><b>Reddit didn't answer.</b> It often works again a minute later.</span><button class="b sm" ${at('retry')}>${ic('retry', 's')}Try again</button><span class="grow"></span><button class="x" aria-label="Hide this">${ic('x', 's')}</button></div></div>` : '<div class="moving' + (F.state === 'more' ? ' stay' : '') + '" role="status" aria-label="Loading from Reddit"><i></i></div>') : ''
// on a phone the header has no word about the extension; it stands at the end of the page
const endLine = () => R() && phone() && F.ext === 'on' ? `<details class="endx"><summary>${ic('check', 's')}Reveddit Real-Time is running${ic('down', 's')}</summary><div class="whyf">${whyText()}</div></details>` : ''
const userPage = () => {
  const ph = phone()
  if (F.state) return statePage()
  if (ph) { const f = F.sheet; return `<main class="page">${headLine()}${F.show !== 'b' ? `<div class="pill2">${segShow('wide').replace('class="seg wide"', 'class="seg wide" style="flex:1"')}</div>` : ''}${f === 'c' ? chipsRow() : ''}${note()}${hardLine()}<div data-part="list">${list()}</div>${endLine()}${foot()}</main>${f === 'c' ? '' : `<button class="fab${f === 'b' ? ' left' : ''}" ${at('open', f === 'b' ? 'drawer' : 'sheet')}>${ic('filter')}Filters${nActive() ? `<span class="n">${nActive()}</span>` : ''}</button>`}${phoneSheet()}` }
  if (F.filt === 'b') return `<main class="page two">${sideCol()}<div>${headLine()}${note()}${hardLine()}<div data-part="list">${list()}</div></div></main>`
  return `<main class="page">${headLine()}${F.filt === 'c' ? panelTop() + panel() : toolsRow()}${note()}${hardLine()}<div data-part="list">${list()}</div>${foot()}</main>`
}

const SET = [['sort', 'Sort by', 'New', 'Lines that get shorter', ''], ['what', 'Comments and posts', 'Comments and posts', 'A speech bubble', 'A post with a comment on it'], ['sub', 'Subreddit', 'Subreddit', 'People', 'The r/ in front of every name'], ['hap', 'What happened', 'What happened', 'A shield, the usual sign for moderators', 'A comment going under, like the r in the logo'], ['tags', 'Author and tags', 'Author and tags', 'A person', ''], ['nums', 'Points and numbers', 'Points', 'A vote arrow', ''], ['fl', 'Flair and link', 'Flair', 'A label', ''], ['more', 'More', 'More', 'Sliders', '']]
const setPage = () => `<main class="page iset"><div class="ig">${SET.map(([k, l, s, one, own]) => `<div class="ic1"><div class="bigi">${fi(k, 'xl')}</div><b>${l}</b><span>${F.icons === 'a' ? 'The word alone' : F.icons === 'c' && own ? own : one}</span>${F.icons === 'c' && own ? '<em>Drawn for Reveddit</em>' : ''}<button class="mb">${fi(k)}${s}${ic('down', 's')}</button></div>`).join('')}</div>${F.icons === 'c' ? `<p class="spare"><b>Spares:</b><span>${ic('cross')}${ic('eyeoff')} for What happened</span><span>${ic('rs')} for Subreddit</span></p>` : ''}</main>`

/* ---------- thread ---------- */
const TREE = [
  { id: 1, who: 'potting_shed_test', pts: 14, t: '2 days ago', w: 'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.', kids: [
    { id: 2, who: 'rainwater_example', pts: 1, t: '1 day ago', hap: 'mod', by: 'garden_mod_test', w: 'I would not do that in a small space. The roots spread further than you think.', kids: [{ id: 3, who: 'sample_reader', me: 1, pts: 12, t: '1 day ago', w: 'This is the third time someone has asked, so maybe it belongs in the wiki.' }] }] },
  { id: 5, who: 'allotment_test', pts: 11, t: '1 day ago', hap: 'appr', w: 'Thank you, this worked for me. Slugs were the whole problem.', kids: [{ id: 6, who: 'seed_swap_example', pts: 1, t: '1 day ago', hap: 'mod', w: 'Rain water is better if you can store it, but tap water is fine.', kids: [{ id: 8, who: 'compost_test', pts: 9, t: '1 day ago', w: 'Mine took nearly three weeks to come up, so give it time.' }] }] },
  { id: 9, who: 'potting_shed_test', pts: 8, t: '1 day ago', w: 'The library here lends out tools, which saved me a lot of money.', kids: [{ id: 10, who: '[deleted]', pts: 1, t: '1 day ago', hap: 'unk', gone: 1, kids: [{ id: 4, who: '[deleted]', pts: 6, t: '1 day ago', del: 1, w: '' }] }] },
  { id: 11, who: 'allotment_test', pts: 5, t: '1 day ago', w: 'Not sure I agree. The guide says the opposite, on page two.', kids: [{ id: 12, who: '[deleted]', pts: 1, t: '1 day ago', hap: 'unk', gone: 1, kids: [{ id: 13, who: 'compost_test', pts: 3, t: '1 day ago', w: 'Check the label before you buy it. Some of the bags sold as compost are mostly bark.' }] }] },
]
// a thread with every kind of name that can stand in it, the same one as in the picture of today's site
const TREEN = [
  { id: 40, who: 'garden_mod_test', role: 'mod', pin: 1, fold: 1, pts: 1, t: '2 days ago', w: 'Please keep to the community rules. Questions about shops go in the weekly thread.' },
  { id: 41, who: 'potting_shed_test', pts: 37, t: '1 day ago', w: 'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.', kids: [{ id: 42, who: 'green_thumb_example', role: 'op', pts: 34, t: '1 day ago', w: 'Thank you. I moved them this morning.' }] },
  { id: 43, who: 'garden_mod_test', role: 'modq', pts: 31, t: '1 day ago', w: 'Mine did the same last year, just talking as a gardener here.' },
  { id: 44, who: 'staff_example', role: 'adm', pts: 28, t: '1 day ago', w: 'We are looking into why some photos did not load.' },
  { id: 45, who: 'staff_example', role: 'admq', pts: 25, t: '1 day ago', w: 'Nice plants, by the way.' },
  { id: 46, who: '[deleted]', pts: 1, t: '1 day ago', hap: 'unk', gone: 1 },
]
const ask = () => `<form class="look ask" onsubmit="return false"><span class="pre">u/</span><input placeholder="your username" aria-label="Your username"><button class="b main">Look up</button></form>`
const askRow = () => `<div class="askrow"><span><b>Were you in this thread?</b> See which of your comments were removed.</span>${ask()}</div>`
const goneBody = () => `<p class="words none">Its words and its author are not public.</p>${F.gone === 'b' ? `<div class="mine2"><span>Was it yours?</span>${ask()}</div>` : ''}`
const cm2 = c => {
  const red = c.hap && removedIds.includes(c.hap), name = c.del || c.gone ? `<span class="who" style="color:inherit">${c.who}</span>` : who(c.who, c.role), m = `<span class="mt"><span>${c.pts} point${c.pts === 1 ? '' : 's'}</span><span>${c.t}</span></span>`, kids = c.kids ? `<div class="kids">${c.kids.map(cm2).join('')}</div>` : ''
  const pn = c.pin && F.names === 'b' ? `<span class="pinl s in">${ic('pin', 's')}Pinned</span>` : ''
  if (c.fold && !S.unfold.has(c.id)) return `<button class="cm shut" ${at('unfold', c.id)} aria-expanded="false"><span class="meta">${name}${pn}${m}<span class="cut">${c.w}</span></span>${ic('down', 's')}</button>`
  // nothing to read: one line, with what can still be done at its end
  if (c.gone) return `<div class="cm removed gone1"><div class="meta">${name}${m}${tag(c.hap)}<span class="np">Its words and author are not public</span></div>${linksFit(c, true)}${kids}</div>`
  return `<div class="cm${red ? ' removed' : c.del ? ' deleted' : ''}"><div class="meta">${name}${pn}${m}${c.hap ? tag(c.hap, 'a', false, c.by) : ''}${c.del ? '<span class="tag">Deleted by its author</span>' : ''}${c.fold ? `<button class="xs" ${at('unfold', c.id)} aria-label="Fold this comment">${ic('up2', 's')}</button>` : ''}</div>${c.w ? `<p class="words">${c.w}</p>` : ''}${c.del ? '<div style="height:8px"></div>' : linksFit(c, true)}${kids}</div>`
}
const cm = c => R() ? cm2(c) : `<div class="cm${c.hap && removedIds.includes(c.hap) ? ' removed' : c.del ? ' deleted' : ''}"><div class="meta"><span class="who${c.me ? ' me' : ''}"${c.del || c.gone ? ' style="color:inherit"' : ''}>${c.who}</span><span>${c.pts} point${c.pts === 1 ? '' : 's'}</span><span>${c.t}</span>${c.hap ? tag(c.hap) : ''}${c.del ? `<span class="tag">Deleted by its author</span>` : ''}</div>${c.gone ? goneBody() : c.w ? `<p class="words">${c.w}</p>` : ''}${c.del ? '<div style="height:8px"></div>' : linksOf(c, true)}${c.kids ? `<div class="kids">${c.kids.map(cm).join('')}</div>` : ''}</div>`
const TREE2 = [TREEN[0], { ...TREE[0], kids: [...TREE[0].kids, { id: 7, who: 'green_thumb_example', role: 'op', pts: 10, t: '1 day ago', w: 'Thank you. I moved them this morning.' }] }, TREE[1], TREE[2], { ...TREE[3], who: 'garden_mod_test', role: 'modq' }]
const flat = l => l.flatMap(c => [c, ...flat(c.kids || [])])
const postBox = role => `<section class="post"><h1>My first tomatoes, any advice?</h1><p class="meta">by ${who('green_thumb_example', role)} in <a>r/${G}</a> · 412 points · 2 days ago</p><p class="words">I have six plants on a south facing balcony and two of them are sulking. I water in the morning. What would you change first?</p><div class="links"><a class="first">Open on Reddit</a><a>Other discussions</a><a>Copy link</a></div></section>`
// what a link left of the thread: [the headline, the short name on the chip, which comments]
const ONLY = {
  author: ['2 of 14 comments are by potting_shed_test', 'By potting_shed_test', c => c.who === 'potting_shed_test'],
  op: ["1 of 14 comments is by the post's author", "By the post's author", c => c.role === 'op'],
  asof: ['9 of 14 comments were here on Dec 23, 2:05 PM', 'Until Dec 23, 2:05 PM', c => c.id < 10],
  one: ['One comment and its 2 replies', 'One comment and its replies', c => [5, 6, 8].includes(c.id)],
}
const linesPage = () => `<main class="scene cases">${[['op', '"op-focus" today'], ['asof', '"as-of" today'], ['one', 'A link to a single comment']].map(([k, t]) => `<section><p class="lbl">${t}</p>${partLine(k)}</section>`).join('')}</main>`
const partLine = k => F.line === 'a' ? `<div class="head hh2 th"><div class="hs"><h1>${ONLY[k][0]}</h1><button class="b sm" ${at('only')}>Show all 14</button></div></div>`
  : `<div class="head hh2 th"><div class="hs"><h1>4 of 14 comments were removed</h1><button class="b sm">Show only those</button></div></div><p class="onlyc"><span>Showing only</span><button class="mb set" ${at('only')} aria-label="Stop showing only these">${ONLY[k][1]}${ic('x', 's')}</button></p>`
const partPage = () => {
  const ph = phone(), l = flat(TREE2).filter(ONLY[S.only][2]), post = ph && F.post === 'b' && !S.postOpen ? `<button class="fold1" ${at('post')}><span class="grow"><b>My first tomatoes, any advice?</b><span>r/${G} · 412 points · 2 days ago</span></span>${ic('down')}</button>` : postBox()
  const m = (k, t, on) => `<button class="mb${on ? ' set' : ''}">${fi(k)}${t}${ic('down', 's')}</button>`
  const tools = ph ? '' : `<div class="tools">${m('sort', 'Top')}${m('tags', S.only === 'author' ? 'potting_shed_test' : 'Author', S.only === 'author')}${m('hap', 'What happened')}${m('more', 'More')}<label class="field find">${ic('search', 's')}<input placeholder="Find words" aria-label="Find words"></label></div>`
  return `<main class="page">${post}${partLine(S.only)}${tools}${l.map(c => cm2({ ...c, kids: 0 })).join('')}${endLine()}${foot()}</main>${ph ? `<button class="fab">${ic('filter')}Filters<span class="n">1</span></button>` : ''}`
}
const threadPage2 = () => {
  if (S.only) return partPage()
  const ph = phone(), T = F.tree === 'names' ? TREEN : TREE2, all = flat(T), red = all.filter(c => c.hap && removedIds.includes(c.hap)), only = S.tshow === 'removed'
  const post = ph && F.post === 'b' && !S.postOpen ? `<button class="fold1" ${at('post')}><span class="grow"><b>My first tomatoes, any advice?</b><span>r/${G} · 412 points · 2 days ago</span></span>${ic('down')}</button>` : postBox()
  const n = red.length, line = `<div class="head hh2 th"><div class="hs"><h1>${n} of ${all.length} comments ${n === 1 ? 'was' : 'were'} removed</h1><button class="b sm" ${at('tshow', only ? 'all' : 'removed')}>${only ? `Show all ${all.length}` : n === 1 ? 'Show only that one' : 'Show only those'}</button></div></div>`
  const m = (k, l) => `<button class="mb">${fi(k)}${l}${ic('down', 's')}</button>`
  const tools = ph ? '' : `<div class="tools">${m('sort', 'Top')}${m('tags', 'Author')}${m('hap', 'What happened')}${m('more', 'More')}<label class="field find">${ic('search', 's')}<input placeholder="Find words" aria-label="Find words"></label></div>`
  return `<main class="page">${post}${line}${tools}${(only ? red.map(c => ({ ...c, kids: 0 })) : T).map(cm2).join('')}${endLine()}${foot()}</main>${ph ? `<button class="fab">${ic('filter')}Filters</button>` : ''}`
}
const threadPage = () => {
  if (R()) return threadPage2()
  const ph = phone(), fold = F.post === 'b' && !S.postOpen
  const post = fold ? `<button class="fold1" ${at('post')}><span class="grow"><b>My first tomatoes, any advice?</b><span>r/${G} · 412 points · 2 days ago</span></span>${ic('down')}</button>` : `<section class="post"><h1>My first tomatoes, any advice?</h1><p class="meta">by <span class="who">green_thumb_example</span> in <a>r/${G}</a> · 412 points · 2 days ago</p><p class="words">I have six plants on a south facing balcony and two of them are sulking. I water in the morning. What would you change first?</p><div class="links"><a class="first">Open on Reddit</a><a>Other discussions</a><div class="menu"><button>More ${ic('down', 's')}</button></div></div></section>`
  const seg = `<div class="seg${ph ? ' wide' : ''}"${ph ? ' style="flex:1"' : ''}><button aria-pressed="true">All <span class="ct">12</span></button><button aria-pressed="false">Removed <span class="ct">4</span></button></div>`
  const tools = ph ? `<div class="pill2">${seg}</div>${F.sheet === 'c' ? `<div class="chips"><button class="mb">Top${ic('down', 's')}</button><button class="mb">Author${ic('down', 's')}</button><button class="mb">What happened${ic('down', 's')}</button><button class="mb">More</button></div>` : ''}` : `<div class="tools">${seg}<button class="mb">Top${ic('down', 's')}</button><button class="mb">Author${ic('down', 's')}</button><button class="mb">What happened${ic('down', 's')}</button><button class="mb">More${ic('down', 's')}</button><label class="field find">${ic('search', 's')}<input placeholder="Find words" aria-label="Find words"></label></div>`
  return `<main class="page">${post}${tools}${F.gone === 'a' ? askRow() : ''}${TREE.map(cm).join('')}</main>${ph && F.sheet !== 'c' ? `<button class="fab${F.sheet === 'b' ? ' left' : ''}">${ic('filter')}Filters</button>` : ''}`
}

/* ---------- home ---------- */
const WAVE = `<svg class="wave" viewBox="0 0 1200 28" preserveAspectRatio="none" aria-hidden="true"><path fill="#0f5aa9" d="M0 16C100 2 200 2 300 14S500 28 600 14 800 2 900 14 1100 28 1200 12V28H0Z"/></svg>`
const surf = () => `<div class="surf"><div class="sky"><p class="cap">What you see</p><div class="rc"><div class="h"><span class="av"></span><b>you</b> 2 hours ago</div>Here is the source, page 4 of the report.<div class="f"><span>1 point</span><span>Reply</span><span>Share</span></div></div></div><div class="sea">${WAVE}<p class="cap">What everyone else sees</p><div class="rc gone"><div class="h"><span class="av"></span><b>[deleted]</b> 2 hours ago</div><span class="w">Comment removed by moderator</span></div></div></div>`
const hint = () => phone() && R() ? 'u/name, r/name or a link' : 'u/name, r/subreddit or a link'
const hlook = () => `<form class="look" onsubmit="return false"><input placeholder="${hint()}" aria-label="Look up a user, a subreddit or a link"><button class="b main">Look up</button></form>`
const onPhone = () => `<span>Install it on your computer: <a>Chrome</a>, <a>Firefox</a> or <a>Edge</a></span>`
const addBtn = big => F.ext === 'on' ? `<span class="loaded" style="font-size:15px">${ic('check')}Reveddit Real-Time is running</span>` : phone() ? onPhone() : `<button class="b main ${big ? 'big' : ''}">Add to Chrome, it's free</button><span>Also for <a>Firefox</a> and <a>Edge</a></span>`
// real quotes, word for word, from the site's own what-people-say.json
const three = () => `<div class="sec"><h2>What people say</h2><div class="three"><div>"Wow, very interesting to see how many of my comments have been removed with no notice and for no apparent reason."<span style="display:block;margin-top:10px;font-size:13px;color:var(--text3)">A comment in r/WatchRedditDie</span></div><div>"The sneakiest part is that without looking you will never know it was removed."<span style="display:block;margin-top:10px;font-size:13px;color:var(--text3)">A comment in r/NintendoSwitch</span></div><div>"Go to reveddit.com and enter your username. And have a look at all your posts that have been silently removed without a notice."<span style="display:block;margin-top:10px;font-size:13px;color:var(--text3)">A comment in r/Infographics</span></div></div></div>`
const QUOTES = [['Wow, very interesting to see how many of my comments have been removed with no notice and for no apparent reason.', 'WatchRedditDie', 'LegalPusher'], ["I almost never get messages about removed comments. They just silently disappear. Without the reveddit real-time extension I'd never know it.", 'IAmTheMainCharacter', 'PageFault'], ['The sneakiest part is that without looking you will never know it was removed.', 'NintendoSwitch', 'Occamslaser'], ["The thing that gets me is how they shadow ban so many of my comments, like I don't know they're doing it. I've got that reveddit extension so I know when they do it.", 'Conservative', 'Rush2201']]
const quotes = () => F.say === 'b' ? (() => { const n = S.qn || 0, [q, w] = QUOTES[n]; return `<div class="sec say1"><h2 class="sayh">What people say</h2><div class="one1"><button class="xb" ${at('q', (n + 3) % 4)} aria-label="The one before">${ic('left')}</button><blockquote>"${q}"<cite>A comment in r/${w}</cite></blockquote><button class="xb" ${at('q', (n + 1) % 4)} aria-label="The next one">${ic('right')}</button></div><p class="cnt">${n + 1} of 72 · <a>See all</a></p></div>` })()
  : `<div class="sec"><h2 class="sayh">What people say</h2><div class="three say3">${QUOTES.slice(0, 3).map(([q, w, by]) => `<blockquote>"${q}"<cite>${F.cite === '1' ? `<a>${by}</a> in <a>r/${w}</a>` : `A comment in r/${w}`}</cite></blockquote>`).join('')}</div><p class="cnt"><a>See more of them</a></p></div>`
const footer = () => `<footer class="foot1"><a ${at('goto', 'faq')}>F.A.Q.</a>${story(R() ? 'Why an extension?' : 'What changed?')}${F.foot ? '<a>Report a problem</a>' : ''}<a>Add-ons</a><a>Contact</a><a>Privacy</a><a>Donate</a>${R() ? '<a>GhostedWatch</a>' : ''}<a>GitHub</a><a>X</a><a>removed.substack.com</a></footer>`
// under a list: all of it, or only what someone in trouble looks for
const foot = () => F.foot === 'a' ? footer() : F.foot === 'b' ? `<footer class="foot1 few"><a ${at('goto', 'faq')}>F.A.Q.</a>${story('Why an extension?')}<a>Report a problem</a><a>Contact</a></footer>` : ''
// the three newest of the site's own News list, titles word for word
const NEWS = [['GhostedWatch — reveddit for patriots.win & scored.co', '5 months ago'], ['Shadow Bans Only Fool Humans, Not Bots', '3 years ago'], ["Hate Online Censorship? It's Way Worse Than You Think.", '3 years ago']]
const news = () => F.news === '0' ? '' : `<div class="sec"><h2 class="newsh">News</h2><ul class="news">${NEWS.map(([t, d]) => `<li><a>${esc(t)}</a><span>${d}</span></li>`).join('')}</ul><p class="cnt"><a>All news</a></p></div>`
const homePage2 = () => `<main class="home"><div class="hero"><h1>Know when your Reddit comments are secretly removed</h1><p>Moderators can remove your comments without telling you. They still look normal to you, but nobody else sees them.</p><div class="act">${addBtn(1)}</div></div>${surf()}<p style="text-align:center;margin-top:14px"><button class="b">${ic('play', 's')}Watch the demo, 1:20</button></p><div class="sec" style="text-align:center"><h2 class="lookh">Look something up</h2><div class="hero" style="padding:0">${hlook()}${F.look === 'b' ? `<p style="margin-top:10px;font-size:15px"><button class="b sm text">${ic('shuffle', 's')}A random user</button></p>` : ''}</div></div>${quotes()}${news()}${footer()}</main>`
const homePage = () => {
  if (R()) return homePage2()
  const h1 = 'Know when your Reddit comments are secretly removed', p = 'Moderators can remove your comments without telling you. They still look normal to you, but nobody else sees them.'
  if (F.home === 'a') return `<main class="home"><div class="hero"><h1>${h1}</h1><p>${p}</p><div class="act">${addBtn(1)}</div></div>${surf()}<p style="text-align:center;margin-top:14px"><button class="b">${ic('play', 's')}Watch the demo, 1:20</button></p><div class="sec" style="text-align:center"><h2>Look something up</h2><div class="hero" style="padding:0">${hlook()}</div></div>${three()}${footer()}</main>`
  if (F.home === 'b') return `<main class="home"><div class="hero"><h1>See what was removed from your Reddit history</h1><div style="height:14px"></div>${hlook()}<p style="margin-top:14px;font-size:15px">For example <a>u/sample_reader</a>, <a>r/examplegarden</a> or a link to a thread.</p></div><div class="sec" style="margin-top:8px"><div class="split" style="border:1px solid var(--line);border-radius:16px;background:var(--card);padding:24px"><div><h2 style="margin-bottom:8px">Get told when it happens</h2><p style="color:var(--text2);margin-bottom:16px">${p} Reveddit Real-Time, a free browser extension, watches your account and tells you.</p><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;color:var(--text2);font-size:14px">${addBtn()}</div></div><div class="poster"><img src="poster.jpg" alt="Your comment still looks fine to you. Everyone else sees it removed."></div></div></div>${three()}${footer()}</main>`
  return `<main class="home"><div class="hero"><h1>${h1}</h1><p>${p} <b style="color:var(--text)">Reveddit Real-Time</b>, a free browser extension, watches your account and notifies you when it happens.</p><div class="act">${addBtn(1)}</div></div><div class="poster" style="max-width:800px;margin:0 auto"><img src="poster.jpg" alt="Your comment still looks fine to you. Everyone else sees it removed."><button class="b main big" style="position:absolute;left:50%;bottom:7%;transform:translateX(-50%);border-radius:99px">${ic('play', 's')}Watch the demo 1:20</button></div><div class="sec" style="text-align:center"><h2>Look up a user, a subreddit or a thread</h2><div class="hero" style="padding:0">${hlook()}</div></div>${three()}${footer()}</main>`
}

/* ---------- F.A.Q. ---------- */
const FAQ = [
  ['About Reveddit', [['What is this?', ['Reveddit reveals content removed from Reddit by moderators. It does not show user-deleted content.', 'To use it, insert <b>ve</b> into the URL of any page on Reddit, including user pages, subreddits and threads.']], ['Why should I look up my username?', ['Reddit shows you your removed comments, and sometimes posts, as if they are not removed. In many cases, Reddit sends no message about removals.']], ['Is that true?', ['Yes, try it. Create any comment or post in r/CantSayAnything. It will be removed, you will not receive a message, and it will look normal to you while you are logged in.']], ['How do people react?', ['Here are some examples of how people react when they discover the way Reddit handles removals.']], ['Why haven\'t I heard about this?', ['']]]],
  ['Removals', [['Can I be notified of removals?', ['Yes. Reveddit Real-Time notifies you when any of your content on Reddit has been removed.']], ['How can I find out why something was removed?', ['']], ['How can I see replies to me that were removed?', ['']], ['What is a shadowban?', ['']], ['What does "unknown removed" mean?', ['']], ['Does Reveddit show user-deleted content?', ['No.']]]],
  ['When something looks wrong', [['An error appeared. What happened?', ['']], ['Why is removed content sometimes not visible?', ['']], ['Any limitations?', ['']], ['Why is JavaScript required?', ['']]]],
  ['More', [['How can I switch between sites?', ['']], ['How can I share it?', ['']], ['How else does Reddit look different for me?', ['']]]],
]
const FT = Object.fromEntries((window.FAQTEXT || []).map(([id, q, a]) => { const d = document.createElement('div'); d.innerHTML = a.replace(/<(p|li|h3|blockquote)/g, ' <$1'); return [id, { q, a, text: (q + ' ' + d.textContent).toLowerCase() }] }))
const FG = [['About Reveddit', ['description', 'need', 'true', 'react', 'heard']], ['Removals', ['extension', 'removal-reason', 'removed-replies', 'shadowban', 'reddit-does-not-say-post-removed', 'unknown-removed', 'user-deleted']], ['When something looks wrong', ['errors', 'unarchived', 'restore', 'limits', 'javascript']], ['More', ['linker-extension', 'share', 'altered']]]
const terms = () => [...new Set(S.faqq.toLowerCase().split(/\s+/).filter(t => t.length > 1))]
const hits = () => FG.flatMap(g => g[1]).filter(id => terms().every(t => FT[id].text.includes(t)))
const folds = () => { const q = terms().length, l = new Set(q ? hits() : FG.flatMap(g => g[1]))
  return FG.map(([g, ids]) => { const x = ids.filter(i => l.has(i)); return x.length ? `<p class="g">${g}</p>` + x.map(i => `<details class="qa" data-q="${i}"${q || S.faqAll || S.faqOpen.has(i) ? ' open' : ''}><summary><span>${esc(FT[i].q)}</span>${ic('down')}</summary><div class="in">${FT[i].a}<p class="lk1"><button class="tl">${ic('link', 's')}Copy a link to this answer</button></p></div></details>`).join('') : '' }).join('') || `<div class="empty"><b>No answer has "${esc(S.faqq)}" in it</b><button class="b" ${at('faqclear')}>Show all questions</button></div>` }
// marks every hit in the questions and the answers, then says how many there are
const markFaq = () => { const box = app.querySelector('[data-part="folds"]'), bar = app.querySelector('[data-part="faqn"]'); if (!box || !bar) return
  const t = terms(); let n = 0
  if (t.length) { const re = new RegExp('(' + t.sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'), w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: x => x.parentElement.closest('.g,.lk1,.empty') ? 2 : 1 }), l = []; while (w.nextNode()) l.push(w.currentNode)
    for (const x of l) { const parts = x.textContent.split(re); if (parts.length < 2) continue; const f = document.createDocumentFragment(); parts.forEach((y, k) => { if (k % 2) { const m = document.createElement('mark'); m.textContent = y; f.append(m); n++ } else if (y) f.append(y) }); x.replaceWith(f) } }
  const m = [...box.querySelectorAll('mark')]; S.faqAt = Math.min(S.faqAt, Math.max(0, m.length - 1)); m[S.faqAt]?.classList.add('on')
  const a = t.length ? hits().length : 0
  bar.innerHTML = t.length ? (n ? `<span><b>${S.faqAt + 1} of ${n}</b> in ${a} answer${a === 1 ? '' : 's'}</span><button class="xb" ${at('hit', -1)} aria-label="The match before">${ic('up2')}</button><button class="xb" ${at('hit', 1)} aria-label="The next match">${ic('down')}</button><button class="b sm text" ${at('faqclear')}>Clear</button>` : '') : `<span>${Object.keys(FT).length} questions</span><button class="b sm text" ${at('faqall')}>${S.faqAll ? 'Close all' : 'Open all'}</button>` }
const faqPage2 = () => `<main class="faq"><div class="folds"><h1>F.A.Q.</h1><label class="field">${ic('search')}<input data-in="faqq" value="${esc(S.faqq)}" placeholder="Search questions and answers" aria-label="Search questions and answers"></label><div class="faqn" data-part="faqn" role="status"></div><div data-part="folds">${folds()}</div></div>${footer()}</main>`
const faqPage = () => {
  if (R()) return faqPage2()
  if (F.faq === 'b') { let n = -1; const q = S.faqq.toLowerCase(); return `<main class="faq"><div class="folds"><h1>F.A.Q.</h1><label class="field">${ic('search')}<input data-in="faqq" value="${esc(S.faqq)}" placeholder="Search the questions" aria-label="Search the questions"></label><div data-part="folds">${FAQ.map(([g, qs]) => { const l = qs.map(([a, b]) => [++n, a, b]).filter(x => (x[1] + x[2].join(' ')).toLowerCase().includes(q)); return l.length ? `<p class="g">${g}</p>` + l.map(([k, a, b]) => `<div class="qa${S.faqOpen.has(k) ? ' open' : ''}"><button aria-expanded="${S.faqOpen.has(k)}" ${at('qa', k)}>${a}${ic('down')}</button>${S.faqOpen.has(k) ? `<div class="in">${b.map(x => `<p>${x || 'The answer opens here.'}</p>`).join('')}</div>` : ''}</div>`).join('') : '' }).join('')}</div></div></main>` }
  let n = -1, m = -1
  return `<main class="faq toc"><nav aria-label="Questions">${FAQ.map(([g, qs]) => `<b>${g}</b>` + qs.map(([a]) => `<a class="${++n === S.faqOn ? 'on' : ''}" ${at('toc', n)}>${a}</a>`).join('')).join('')}</nav><div class="ans"><h1>F.A.Q.</h1>${FAQ.map(([, qs]) => qs.map(([a, b]) => `<h2 id="q${++m}">${a}</h2>${b.filter(Boolean).map(x => `<p>${x}</p>`).join('') || '<p>The answer as it reads today.</p>'}`).join('')).join('')}</div></main>`
}

/* ---------- sheets of parts, only for pictures ---------- */
const namesPage = () => `<main class="scene"><dl class="nl">${[['potting_shed_test', '', 'Anyone else'], ['green_thumb_example', 'op'], ['garden_mod_test', 'mod'], ['garden_mod_test', 'modq'], ['garden_mod_test', 'opmod'], ['staff_example', 'adm'], ['staff_example', 'admq'], ['staff_example', 'opadm']].map(([n, k, t]) => `<dt>${who(n, k)}</dt><dd>${t || ROLE[k][1]}</dd>`).join('')}</dl></main>`
const PINS = { u: { id: 'pu', kind: 'p', title: 'My planting calendar, updated every month', sub: G, pts: 377, h: 54, n: 14, pin: 'u', pinT: 'Pinned on this profile' }, s: { id: 'ps', kind: 'p', title: 'Community rules, please read first', sub: G, pts: 412, h: 50, n: 12, pin: 's', pinT: `Pinned in r/${G}`, by: 'garden_mod_test', role: 'mod' } }
const pinsPage = () => `<main class="scene"><p class="lbl">Pinned on a profile</p>${item(PINS.u)}<p class="lbl">Pinned in its community</p>${item(PINS.s)}<p class="lbl">A pinned comment in a thread</p>${cm2(TREEN[0])}</main>`
const partsButtons = () => `<main class="scene"><p class="lbl">Look someone up</p><div class="rowx" style="max-width:620px">${lookup()}</div><p class="lbl">Filters</p><div class="rowx"><button class="b sm">Use as my default</button><button class="b sm">Clear all</button></div><p class="lbl">Under a removed comment in a thread</p><div class="rowx"><button class="b main">Restore</button><button class="b">Restore all</button><button class="b">Hide unarchived</button></div><p class="lbl">At the end of a list</p><div class="rowx"><button class="b main">Load more</button><button class="b">Load all</button></div><p class="lbl">Home</p><div class="rowx"><button class="b main big">Add to Chrome, it's free</button><button class="b big">${ic('play', 's')}Watch the demo 1:20</button></div></main>`
const partsStrips = () => ['on', 'none', 'off', 'old'].map((e, n) => { F.ext = e; const h = strip(e) + header(); return `<p class="lbl" style="margin:${n ? 22 : 0}px 0 8px">${['When the extension is running (most visits)', 'When it is not installed', 'When it is turned off', 'When an update is out'][n]}</p><div class="frame1">${h}</div>` }).join('')
const treePage = () => `<main class="page">${[TREE[2], TREE[1], TREE[0]].map(cm).join('')}</main>`
const gonePage = () => `<main class="page">${F.gone === 'a' && !R() ? askRow() : ''}${TREE.slice(2).map(cm).join('')}</main>`
/* ---------- picture for shared links, 1200 x 630 ---------- */
const BOXNAME = px => `<div class="boxn" style="--p:${px}px">${NAME(px, '#ffffff', '#9fd0f7')}</div>`
const ogPage = () => F.og === 'b' ? `<div class="og b">${WAVE}<div class="sea2"></div><div class="mid">${NAME(168, '#ffffff', '#8cc8f7')}<p>See what was removed from your Reddit history</p></div></div>`
  : `<div class="og a"><div class="sky2"></div><div class="sea2">${WAVE}</div><div class="nm">${NAME(74, '#eceef0', '#5aaeee')}</div><div class="one"><p class="cap">What you see</p><div class="rc"><div class="h"><span class="av"></span><b>you</b> 2 hours ago</div>Here is the source, page 4 of the report.</div></div><div class="two2"><p class="cap">What everyone else sees</p><div class="rc gone"><div class="h"><span class="av"></span><b>[deleted]</b> 2 hours ago</div><span class="w">Comment removed by moderator</span></div></div></div>`
const sharePage = () => `<main class="sharec"><div class="msg"><p>check whether any of yours are gone <a>https://www.reveddit.com</a></p><div class="lk">${F.og === 't' ? '' : `<img src="og-${F.og || 'a'}.png" alt="">`}<div class="tx"><span>www.reveddit.com</span><b>${F.og === 't' ? 'reveddit' : 'Reveddit: see what was removed from your Reddit history'}</b></div></div></div></main>`
/* ---------- a page that can't load: no extension, or switched off ---------- */
const failed = () => ['user', 'thread'].includes(F.page) && ['none', 'off'].includes(F.ext)
const errPage = () => {
  const off = F.ext === 'off', ph = phone(), fold = (s, x) => `<details><summary>${s}${ic('down', 's')}</summary><p>${x}</p></details>`
  const priv = fold('Already have it?', 'In a private window, the browser runs it only if you allow that. Open its details on the browser\'s extensions page, allow private windows, then reload this page.')
  const key = fold('Have a Reddit API key?', 'Adding it in <a>settings</a> also reconnects this site. Reddit no longer issues new keys.')
  const tech = fold('Technical details', `Direct access to Reddit: blocked. Extension: ${off ? 'turned off, last seen as version 0.0.6.4' : 'not found'}. API key: none.`)
  const why = F.why === 'c' ? '' : `<details><summary>Why an extension?${ic('down', 's')}</summary><div class="whyf">${whyText()}</div></details>`
  const head = R() && !off ? `<h1>This page needs the free extension</h1><p class="big">Reddit shows you your own removed comments as if nothing happened, and a website can't tell. Reveddit Real-Time can. It tells you when it happens, and it makes this page load.</p><div class="go">${ph ? `<button class="b main big">${ic('link')}Copy this page's address</button><span>Open it on a computer with Chrome, Edge or Firefox to install.</span>` : `<button class="b main big">Add to Chrome, it's free</button><span>Also for <a>Firefox</a> and <a>Edge</a></span>`}</div>`
    : off ? `<h1>Reveddit Real-Time is turned off</h1><p class="big">${R() ? 'It can\'t tell you about removals while it is off, and this page loads through it.' : 'This page loads through it.'} Turn it on in your browser's extensions page, then reload.</p><div class="go"><button class="b main big">Reload this page</button><span>Removed it? Add it again: <a>Chrome</a>, <a>Firefox</a> or <a>Edge</a></span></div>`
    : ph ? `<h1>This page needs the free extension</h1><p class="big">It runs in Chrome, Edge and Firefox on a computer. Reddit blocks this site's own requests for most visitors, so the extension loads the page through your browser instead.${F.why === 'c' ? ' ' + story('What changed?') : ''}</p><div class="go"><button class="b main big">${ic('link')}Copy this page's address</button><span>Open it on your computer to install.</span></div>`
    : `<h1>This page needs the free extension</h1><p class="big">Reddit blocks this site's own requests for most visitors. Reveddit Real-Time loads the page through your browser instead, and tells you when something of yours is removed.${F.why === 'c' ? ' ' + story('What changed?') : ''}</p><div class="go"><button class="b main big">Add to Chrome, it's free</button><span>Also for <a>Firefox</a> and <a>Edge</a></span></div>`
  const x = ITEMS.filter(isRemoved)[0], ex = F.err === 'b' ? `<section class="ex" aria-label="Example"><p class="lbl">What you see once it works (an example, not ${F.page === 'user' ? 'u/' + F.me : 'this thread'})</p><div inert>${F.page === 'user' ? item(R() ? { ...x, own: 0, ex: 1 } : x).replace(F.me, 'someone') + item({ ...ITEMS.filter(i => !i.hap)[0], id: 'ex2' }) : TREE.slice(0, 1).map(cm).join('')}</div></section>` : ''
  return `<main class="page err"><div class="msg1">${head}<div class="folds2">${why}${ph && !off ? '' : priv}${key}${tech}</div></div>${ex}</main>`
}
/* ---------- the full story ---------- */
const changedPage2 = () => `<main class="page chg"><h1>Why Reveddit is an extension now</h1><p class="sub">Last updated December 2026</p><p class="ld">Reddit shows you your own removed comments as if nothing happened. Reveddit Real-Time, a free browser extension, compares what you see with what everyone else sees, and tells you when something of yours is removed.</p>${whyPic()}${F.ext === 'on' ? '' : `<div class="go">${addBtn(1)}</div>`}<p>It doesn't need this website for that. This website needs it: Reddit refuses the requests that come from the site itself, so your own browser makes them, signed in to Reddit as you.</p>
  <h2>What works</h2><ul><li><b>Being told.</b> The extension watches your posts and comments, tells you when one is removed, and keeps a history of the changes.</li><li><b>Your user page here.</b> It marks the ones the extension found.</li><li><b>Threads.</b> A thread's page shows where comments were removed.</li><li><b>Communities that publish their moderators' log.</b> Their pages list what was removed.</li><li><b>Older removals.</b> A community's history page has its most upvoted removed comments up to June 2021.</li></ul>
  <h2>What no longer works</h2><ul><li><b>Removed comments on other people's profiles.</b> Reddit no longer shows which of a profile's comments were removed.</li><li><b>Lists of a community's removed posts and comments,</b> unless it publishes its log.</li><li><b>Quarantined communities.</b></li></ul>
  <h2>When it changed</h2><dl><dt>September 2025</dt><dd>Reddit began letting moderators remove a post or comment from its author's public profile as well as from the community. The author, signed in, still sees it as if nothing happened. <a>Reddit's announcement</a></dd><dt>Summer 2026</dt><dd>Reddit closed the access Reveddit's servers used. Since the end of August, the website loads Reddit through the extension.</dd></dl>
  <h2>Your Reddit login stays in your browser</h2><p>The extension reads Reddit with your login and hands this site the data, never the login.</p>
  <h2>The post from September 2025</h2><p>I wrote this when Reddit made the first change. It is kept as it was, so it describes the site at that time.</p><div class="folds2"><details><summary>A recent Reddit update breaks Reveddit and makes moderator removals much harder to track.${ic('down', 's')}</summary><p>Your post opens here, word for word.</p></details></div>${footer()}</main>`
const changedPage = () => R() ? changedPage2() : `<main class="page chg"><h1>What changed on Reddit, and how Reveddit works now</h1><p class="sub">Last updated December 2026</p><p class="ld">Reveddit's website now works through its free browser extension, Reveddit Real-Time. Reddit refuses most requests that come from this website itself. With the extension, your own browser makes them, signed in to Reddit as you.</p>${ROUTE()}${F.ext === 'on' ? '' : `<div class="go">${addBtn(1)}</div>`}
  <h2>What works</h2><ul><li><b>Your own posts and comments.</b> The extension checks them and tells you when one is removed. Your user page here marks the ones it found.</li><li><b>Threads.</b> A thread's page shows where comments were removed.</li><li><b>Communities that publish their moderators' log.</b> Their pages list what was removed.</li><li><b>Older removals.</b> A community's history page has its most upvoted removed comments up to June 2021.</li></ul>
  <h2>What no longer works</h2><ul><li><b>Removed comments on other people's profiles.</b> Reddit no longer shows which of a profile's comments were removed.</li><li><b>Lists of a community's removed posts and comments,</b> unless it publishes its log.</li><li><b>Quarantined communities.</b></li></ul>
  <h2>When it changed</h2><dl><dt>September 2025</dt><dd>Reddit began letting moderators remove a post or comment from its author's public profile as well as from the community. The author, signed in, still sees it as if nothing happened. <a>Reddit's announcement</a></dd><dt>Summer 2026</dt><dd>Reddit closed the access Reveddit's servers used. Since the end of August, the website loads Reddit through the extension.</dd></dl>
  <h2>Your Reddit login stays in your browser</h2><p>The extension reads Reddit with your login and hands this site the data, never the login.</p>
  <h2>The post from September 2025</h2><p>I wrote this when Reddit made the first change. It is kept as it was, so it describes the site at that time.</p><div class="folds2"><details><summary>A recent Reddit update breaks Reveddit and makes moderator removals much harder to track.${ic('down', 's')}</summary><p>Your post opens here, word for word.</p></details></div>${footer()}</main>`
/* ---------- sketches for the audit ---------- */
const sk = (...w) => w.map(x => `<i class="sk" style="width:${x}%"></i>`).join('')
const loadingPage = () => `<main class="page"><p class="wait" role="status"><span class="spin"></span>Loading this thread from Reddit</p><div class="skb plain">${sk(72, 40, 96, 88)}</div>${[[34, 92, 60], [28, 84], [38, 95, 72], [30, 66]].map(w => `<div class="skb">${sk(...w)}</div>`).join('')}</main>`
const row = (on, t, s) => `<button class="set${on ? ' on' : ''}" role="switch" aria-checked="${on}"><span class="grow"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span><span class="tog"></span></button>`
const settingsPage = () => userPage() + `<div class="scrim"></div><div class="modal" role="dialog" aria-label="Settings"><div class="hd">Settings<button class="xb" aria-label="Close">${ic('x')}</button></div><div class="bd"><p class="lab">Everywhere</p><div class="seg wide" role="group" aria-label="Theme"><button aria-pressed="${F.theme === 'dark'}">Dark</button><button aria-pressed="${F.theme === 'light'}">Light</button><button aria-pressed="false">Like my device</button></div>${row(true, 'Show the age and karma of accounts', 'Next to each name.')}<p class="lab" style="margin-top:14px">In threads</p>${row(true, 'Fold long chains of replies', 'One click opens them.')}${row(false, 'Show how long after the comment above it a reply came', 'For example "5 minutes later".')}<details><summary>I have a Reddit API key${ic('down', 's')}</summary><p>Reddit no longer issues new ones.</p></details></div><p class="ft">${ic('check', 's')}Saved. Changes show at once.</p></div>`
const HIST = [['What are you planting this winter?', 40, 'I had the same problem last spring. Moving the pots a metre to the left gave them two more hours of sun and that was enough.', '2%'], ['Is this normal for basil?', 39, 'That photo looks like early blight. Take the lower leaves off and keep the soil covered.', '5.5%'], ['Weekly questions thread', 38, 'Rain water is better if you can store it, but tap water is fine.', '9%']]
const historyPage = () => `<main class="page"><div class="head"><div class="ti"><h1>r/${G}</h1><span class="sub">Its most upvoted removed comments, up to 5 years ago</span></div><div class="r"><button class="b sm text">${ic('link', 's')}Copy link</button></div></div><div class="tools"><div class="seg"><button aria-pressed="true">Comments</button><button aria-pressed="false">Posts</button></div><button class="mb">Top${ic('down', 's')}</button><button class="mb">Any date${ic('down', 's')}</button></div>${HIST.map(([t, p, w, k]) => `<article class="item removed"><div class="top"><span class="tag r">Removed</span><span class="meta">${p} points · 5 years ago</span></div><h3><a>${t}</a></h3><p class="words">${w}</p><p class="where" style="margin-top:6px">${k} of the karma here was removed around that time <button class="q1" aria-label="What this means">?</button></p><div class="links"><a class="first">See it in context</a><a>Reddit</a></div></article>`).join('')}</main>`
const copyPage = () => `<main class="scene cases">${COPY.map(([t, np, w, first]) => `<section><p class="lbl">${t}</p><div class="cm removed${w ? '' : ' gone1'}"><div class="meta"><span class="who" style="color:inherit">[deleted]</span><span class="mt"><span>1 point</span><span>1 day ago</span></span>${tag('unk')}${np}</div>${w}<div class="links">${first ? '<a class="first">Look for a copy</a>' : ''}<a>As it was then</a><a>Open on Reddit</a><a>Message the mods</a></div></div></section>`).join('')}</main>`
const pages = { copy: copyPage, cases: casesPage, lines: linesPage, names: namesPage, pins: pinsPage, icons: setPage, changed: changedPage, gone: gonePage, loading: loadingPage, settings: settingsPage, history: historyPage, tree: treePage, og: ogPage, share: sharePage, user: userPage, thread: threadPage, home: homePage, faq: faqPage, buttons: partsButtons, strips: () => `<main class="scene">${partsStrips()}</main>` }

/* ---------- drawing ---------- */
function render() {
  root.dataset.theme = F.theme
  document.body.className = ['head', 'btn', 'strip', 'filt', 'sheet', 'show', 'card', 'links', 'note', 'w', 'post', 'del', 'icons', 'names', 'look', 'r2', 'und'].map(k => k + '-' + (F[k] || 'no')).join(' ')
  const bare = ['buttons', 'strips', 'og', 'share', 'icons', 'names', 'pins', 'cases', 'lines', 'copy'].includes(F.page)
  if (F.del === 'b') { root.style.setProperty('--delbg', F.theme === 'dark' ? '#2a2c31' : '#f0f2f5'); root.style.setProperty('--delline', F.theme === 'dark' ? '#6b7079' : '#98a1ab'); root.style.setProperty('--delt', 'var(--text2)'); root.style.setProperty('--deltag', F.theme === 'dark' ? '#6b7079' : '#626a75') }
  else if (F.del === 't') { root.style.setProperty('--delbg', F.theme === 'dark' ? 'rgb(33,77,149)' : 'rgb(219,234,254)'); root.style.setProperty('--delline', F.theme === 'dark' ? '#4c6ef5' : '#1971c2'); root.style.setProperty('--delt', F.theme === 'dark' ? '#cfe0ff' : '#1b4d86') }
  else for (const k of ['--delbg', '--delline', '--delt', '--deltag']) root.style.removeProperty(k)
  app.innerHTML = (bare ? '' : (failed() ? '' : strip()) + header() + (R() ? topLine() : '')) + (failed() ? errPage() : pages[F.page]())
  after()
}
// shows the loading page for a moment, then the list, as it would go
const play = () => { F.state = 'load'; render(); scrollTo(0, 0); setTimeout(() => { if (F.state === 'load') { F.state = ''; render() } }, 2600) }
function after() { clamp(); fit(); if (R() && F.page === 'faq') markFaq(); if (S.open === 'look') app.querySelector('.lookp input')?.focus({ preventScroll: true }) }
const part = (n, h) => { const e = app.querySelector(`[data-part="${n}"]`); if (e) e.innerHTML = h }
const flip = (set, v) => set.has(v) ? set.delete(v) : set.add(v)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]')
  if (!b) { if (S.open && !e.target.closest('.pop,.sheet,.draw,.panel,.whyin')) { if (S.open !== 'panel') { S.open = ''; render() } } return }
  const k = b.dataset.do, v = b.dataset.v || ''
  const y = scrollY, bd = app.querySelector('.sheet .bd,.draw .bd'), sy = bd ? bd.scrollTop : 0
  if (k === 'hit') { const m = app.querySelectorAll('mark'); if (!m.length) return; S.faqAt = (S.faqAt + +v + m.length) % m.length; hitTo(); return }
  if (k === 'text') flip(S.texts, +v)
  else if (k === 'unfold') flip(S.unfold, +v)
  else if (k === 'tshow') S.tshow = v
  else if (k === 'only') S.only = ''
  else if (k === 'unsave') { F.saved = '0'; reset() }
  else if (k === 'retry') { play(); return }
  else if (k === 'q') S.qn = +v
  else if (k === 'par') { S.pst = 'run'; S.pn = 0; lookOn() }
  else if (k === 'parstop') S.pst = ''
  else if (k === 'faqclear') { S.faqq = ''; S.faqAt = 0 }
  else if (k === 'faqall') { S.faqAll = !S.faqAll; S.faqOpen.clear() }
  else if (k === 'show') { S.show = v; S.hard = false }
  else if (k === 'hard') S.hard = !S.hard
  else if (k === 'what' || k === 'sort' || k === 'from' || k === 'sub') { S[k] = v; if (b.classList.contains('pick') && !(k === 'sort' && ['top', 'con'].includes(v))) S.open = '' ; if (S.open.startsWith('chip-') && !(k === 'sort' && ['top', 'con'].includes(v))) S.open = '' }
  else if (k === 'hap') flip(S.hap, v)
  else if (k === 'tags') flip(S.tags, v)
  else if (k === 'hapEx') S.hapEx = !S.hapEx
  else if (k === 'clearhap') S.hap.clear()
  else if (k === 'reset') { reset(); if (!S.open.match(/sheet|drawer|panel/)) S.open = '' }
  else if (k === 'open') S.open = S.open === v ? '' : v
  else if (k === 'goto') { F.page = v; S.open = ''; render(); scrollTo(0, 0); return }
  else if (k === 'acc') S.sub2 = S.sub2 === v ? '' : v
  else if (k === 'post') S.postOpen = !S.postOpen
  else if (k === 'qa') flip(S.faqOpen, +v)
  else if (k === 'toc') { S.faqOn = +v; render(); document.getElementById('q' + v)?.scrollIntoView({ block: 'start' }); return }
  else if (k === 'theme') { F.theme = F.theme === 'dark' ? 'light' : 'dark'; S.open = '' }
  render(); scrollTo(0, y); const nb = app.querySelector('.sheet .bd,.draw .bd'); if (nb) nb.scrollTop = sy
})
// counts up while the replies are looked at, then shows what was found
const lookOn = () => setTimeout(() => { if (S.pst !== 'run') return; S.pn += 2; if (S.pn >= 20) S.pst = 'done'; else lookOn(); const y = scrollY; render(); scrollTo(0, y) }, 320)
// from one match to the next, like the browser's own find
const hitTo = () => { const m = app.querySelectorAll('mark'); m.forEach((x, n) => x.classList.toggle('on', n === S.faqAt)); m[S.faqAt]?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const b = app.querySelector('[data-part="faqn"] b'); if (b) b.textContent = `${S.faqAt + 1} of ${m.length}` }
document.addEventListener('keydown', e => { if (R() && F.page === 'faq' && e.key === 'Enter' && e.target.dataset?.in === 'faqq') { e.preventDefault(); const m = app.querySelectorAll('mark'); if (m.length) { S.faqAt = (S.faqAt + (e.shiftKey ? -1 : 1) + m.length) % m.length; hitTo() } } })
document.addEventListener('toggle', e => { const q = e.target.dataset?.q; if (q && !terms().length && !S.faqAll) e.target.open ? S.faqOpen.add(q) : S.faqOpen.delete(q) }, true)
document.addEventListener('input', e => {
  const k = e.target.dataset.in; if (!k) return
  S[k] = e.target.value
  if (k === 'subq') return part('sub', optsSub('pick'))
  if (k === 'faqq' && R()) { S.faqAt = 0; part('folds', folds()); markFaq(); return }
  if (k === 'faqq') { const h = document.createElement('div'); h.innerHTML = faqPage(); return part('folds', h.querySelector('[data-part="folds"]').innerHTML) }
  part('list', list()); clamp(); fit()
})
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) { S.open = ''; render() } })
addEventListener('message', e => { const d = e.data; if (d && d.flags) { Object.assign(F, d.flags); if (d.reset) { S.open = F.open || ''; S.sub2 = ''; S.only = F.only || ''; S.pst = F.pst || '' } render(); if (d.reset) scrollTo(0, 0) } })
addEventListener('hashchange', () => { readHash(); render() })
let wasPhone = phone(); addEventListener('resize', () => { if (phone() !== wasPhone) { wasPhone = phone(); S.open = ''; render() } else { clamp(); fit() } })
if (F.sub2) S.sub2 = F.sub2
F.state === 'play' ? play() : render()
document.fonts.ready.then(() => { if (+F.y) scrollTo(0, +F.y); const to = F.to && app.querySelector(F.to); if (to) scrollTo(0, to.getBoundingClientRect().top + scrollY - (+F.up || 18)); root.dataset.ready = '1' })
})()
