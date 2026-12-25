import { createRequire } from 'module'
// node sweep.mjs engine [only] [ext]  -> every page: loads once on a laptop and once on a phone, then looks at
// width (320 to 1720), faint text in both themes, axe-core in both themes, titles, headings and errors
import { visitor, closeAll } from './harness.mjs'
import { readFileSync } from 'fs'
const [engine = 'chromium', only = '', ext = 'running'] = process.argv.slice(2)
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/', g = (id, slug) => `/v/examplegarden/comments/${id}/${slug}/`
export const PAGES = {
  'u-own': '/y/sample_reader/', 'u-own-all': '/y/sample_reader/?removal_status=all', 'u-own-posts': '/y/sample_reader/submitted/', 'u-other': '/y/potting_shed_test/', 'u-hidden': '/y/quiet_account_test/', 'u-long': '/y/long_history_test/', 'u-susp': '/y/suspended_test/', 'u-gone': '/y/gone_account_test/', 'u-never': '/y/never_made_test/', 'u-blank': '/y/',
  't-thread': T, 't-author': T + '?author=allotment_test', 't-only': T + '?removal_status=removed', 't-one': T + 'pthr2w/?context=3', 't-goneone': T + 'pzzrs/', 't-names': '/v/examplelogs/comments/1znames/names/',
  't-pics': g('1zpics', 'pictures'), 't-adult': g('1zadult', 'adult'), 't-link': g('1zlink', 'a_link'), 't-gone': g('1zgone', 'removed_post'), 't-words': g('1zwords', 'removed_post_with_words'), 't-del': g('1zdel', 'deleted_post'), 't-deep': g('1zdeep', 'deep'), 't-big': g('1zbig', 'big'), 't-empty': g('1zempty', 'empty'), 't-ghost': g('1zghost', 'ghosts'), 't-oneonly': g('1zone', 'one'), 't-all': g('1zall', 'all_removed'), 't-evil': g('1zevil', 'by_reddit'), 't-mod': g('1zmod', 'for_mods'),
  't-missing': g('9zzzz', 'x'), 't-private': '/v/privatetest/comments/9zzzz/x/', 't-banned': '/v/bannedtest/comments/9zzzz/x/',
  's-log': '/v/examplelogs/', 's-logc': '/v/examplelogs/comments/', 's-nolog': '/v/examplegarden/', 's-empty': '/v/emptylogtest/', 's-adult': '/v/adultlogtest/', 's-hist': '/v/examplegarden/history/', 's-nohist': '/v/nohistorytest/history/', 's-private': '/v/privatetest/', 's-banned': '/v/bannedtest/', 's-quar': '/v/quarantinedtest/', 's-nosuch': '/v/nosuchsubtest/', 's-all': '/v/all/', 's-missing': '/v/examplegarden/missing-comments/', 's-dup': '/v/examplegarden/duplicates/1zz2s/', 's-info': '/info?id=t1_pzzrs,t3_1zz2s', 's-infourl': '/info?url=https%3A%2F%2Fexample.com%2F', 's-infonone': '/info', 's-search': '/search?q=tomato', 's-domain': '/domain/example.com/', 's-blank': '/v/', 's-blankc': '/comments/',
  'p-home': '/', 'p-faq': '/about/faq/', 'p-why': '/about/reddit-change/', 'p-login': '/about/reddit-login/', 'p-addons': '/add-ons/', 'p-direct': '/add-ons/direct/', 'p-rt': '/add-ons/real-time/', 'p-contact': '/about/contact/', 'p-donate': '/about/donate/', 'p-privacy': '/about/extension-privacy/', 'p-update': '/update-help/', 'p-404': '/nothing-here/',
}
const measure = phone => {
  const out = [], w = document.documentElement.clientWidth
  const name = e => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName.toLowerCase()) + ' "' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30).replace(/\n/g, ' ') + '"'
  if (document.documentElement.scrollWidth > w) out.push('page is wider than the screen')
  const seen = new Set()
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
    if (e.closest('svg') && e.tagName !== 'svg') continue
    let clip = false; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { if (q.matches('main.main')) continue; const o = getComputedStyle(q); if (/(auto|scroll|hidden|clip)/.test(o.overflowX)) { clip = true; break } }
    if (!clip && (r.right > w + 1 || r.left < -1)) { const n = 'sticks out: ' + name(e); if (!seen.has(n)) { seen.add(n); out.push(n) } }
    if (phone && /^(BUTTON|A|INPUT|SELECT|SUMMARY)$/.test(e.tagName) && !e.closest('p, li, h3, .where, .words-of-item, .md') && (r.height < 30 || r.width < 24)) { const n = 'small: ' + name(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); if (!seen.has(n)) { seen.add(n); out.push(n) } }
    if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden' && !e.closest('.two-lines')) { const n = 'cut off: ' + name(e); if (!seen.has(n)) { seen.add(n); out.push(n) } }
  }
  // two things one on top of the other
  const act = [...document.querySelectorAll('main a, main button, main input, header a, header button')].filter(e => e.checkVisibility?.() && !e.closest('[class*=float], .phone-filters'))
  const box = act.map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height)
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < Math.min(box.length, i + 12); j++) { const [a, p] = box[i], [b, q] = box[j]; if (a.contains(b) || b.contains(a)) continue; const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (ox > 6 && oy > 6 && getComputedStyle(a).position !== 'fixed' && getComputedStyle(b).position !== 'fixed') { const n = 'on top of each other: ' + name(a) + ' and ' + name(b); if (!seen.has(n)) { seen.add(n); out.push(n) } } }
  return out
}
const faint = () => {
  const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(srgb') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1] }
  const over = (a, b) => { const k = a[3]; return [0, 1, 2].map(i => a[i] * k + b[i] * (1 - k)).concat(1) }
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) }
  const bg = e => { const l = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none' && /gradient|url/.test(s.backgroundImage) && x !== document.documentElement) return null; const c = rgb(s.backgroundColor); if (c[3]) { l.push(c); if (c[3] === 1) break } } let b = [255, 255, 255, 1]; for (const c of l.reverse()) b = over(c, b); return b }
  const fade = e => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o }
  const out = new Map()
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let t; (t = w.nextNode());) {
    const e = t.parentElement, text = t.data.trim(); if (!text || !e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('[aria-hidden=true]') || s.clipPath !== 'none' || (r.width < 3 && r.height < 3)) continue
    const b = bg(e); if (!b) continue
    const c = rgb(s.color); c[3] *= fade(e); const f = over(c, b), a = lum(f), z = lum(b), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05)
    const px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700)
    if (k < (big ? 3 : 4.5) && !e.closest(':disabled, [aria-disabled=true]')) { const key = `faint ${k.toFixed(2)} ${e.tagName.toLowerCase()}.${String(e.className).slice(0, 30)}`; if (!out.has(key)) out.set(key, text.slice(0, 40)) }
  }
  return [...out].map(([k, t]) => k + ' "' + t + '"')
}
const theme = t => { document.documentElement.setAttribute('data-theme', t) }
const found = new Map(), note = (what, where) => { if (!found.has(what)) found.set(what, new Set()); found.get(what).add(where) }
const heads = []
const jobs = Object.entries(PAGES).filter(([n]) => !only || n.match(only)).flatMap(([n, p]) => [[n, p, false], [n, p, true]])
const total = jobs.length
await Promise.all(Array.from({ length: +(process.env.WORKERS || 5) }, async () => {
  for (let j; (j = jobs.shift());) {
    const [name, path, phone] = j
    const x = await visitor({ ext, extVersion: '0.0.6.5', theme: 'dark', size: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, ...(phone && engine === 'webkit' ? { browser: 'iphone' } : {}) }, engine)
    x.page.on('pageerror', e => !/service.?worker/i.test(e.message) && note('ERROR ' + e.message.slice(0, 160), name))
    try {
      await x.go(path, { settle: 1700 })
      if (!phone) heads.push([name, await x.page.evaluate(() => `${document.title} | ${[...document.querySelectorAll('h1')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' + ')}`)])
      const at = phone ? 'phone' : 'laptop'
      for (const th of ['light', 'dark']) {
        await x.page.evaluate(theme, th); await x.page.waitForTimeout(260)
        for (const f of await x.page.evaluate(faint)) note(f, `${name} ${at} ${th}`)
      }
      if (engine === 'chromium') {
        await x.page.evaluate(AXE)
        const r = await x.page.evaluate(() => axe.run(document, { resultTypes: ['violations'], rules: { 'color-contrast': { enabled: false } } }))
        for (const v of r.violations) for (const n of v.nodes) note(`axe ${v.impact} ${v.id}: ${n.target.join(' ').slice(0, 90)} ${n.html.slice(0, 110)}`, `${name} ${at}`)
      }
      if (phone) for (const f of await x.page.evaluate(measure, true)) note(f, `${name} touch 390`)
      else for (const w of [1720, 1440, 1280, 1024, 820, 701, 700, 600, 430, 375, 345, 320]) {
        await x.page.setViewportSize({ width: w, height: w <= 700 ? 780 : 900 }); await x.page.waitForTimeout(130)
        for (const f of await x.page.evaluate(measure, false)) note(f, `${name} ${w}`)
      }
    } catch (e) { note('FAILED ' + e.message.slice(0, 160), `${name} ${phone ? 'phone' : 'laptop'}`) }
    await x.close()
  }
}))
await closeAll()
if (process.env.HEADS) for (const [n, h] of heads.sort()) console.log(n.padEnd(12), h)
console.log(`${engine} ${ext}: ${total} loads, ${found.size} findings`)
for (const [k, w] of [...found].sort()) console.log(' ', k, '@', [...w].slice(0, 7).join(', ') + (w.size > 7 ? ` and ${w.size - 7} more` : ''))
