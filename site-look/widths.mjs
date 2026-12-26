// node widths.mjs engine path[,path...] [theme]  -> what sticks out of the screen, is cut off, or is too small to tap, at every width
import { visitor, closeAll } from './harness.mjs'
const [, , engine = 'chromium', paths, theme = 'dark', ext = 'running'] = process.argv
const SEEN = { hasVisitedUserPage: 'true', hasVisitedUserPage_sortTop: 'true', hasVisitedSubredditPage: 'true', hidePinPostNotice: 'true' }
const WIDTHS = [320, 345, 375, 430, 600, 700, 701, 820, 1024, 1280, 1720]
const measure = phone => {
  const out = [], w = document.documentElement.clientWidth
  const name = e => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName.toLowerCase()) + ' "' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30).replace(/\n/g, ' ') + '"'
  if (document.documentElement.scrollWidth > w) out.push('page is ' + document.documentElement.scrollWidth + ' wide')
  const seen = new Set()
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
    if (e.closest('svg') && e.tagName !== 'svg') continue
    let clip = false; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { if (q.matches('main.main')) continue; const o = getComputedStyle(q); if (/(auto|scroll|hidden|clip)/.test(o.overflowX)) { clip = true; break } }
    if (!clip && (r.right > w + 1 || r.left < -1)) { const n = 'sticks out: ' + name(e) + ' ' + Math.round(r.left) + '..' + Math.round(r.right); if (!seen.has(name(e))) { seen.add(name(e)); out.push(n) } }
    if (phone && /^(BUTTON|A|INPUT|SELECT|SUMMARY)$/.test(e.tagName) && !e.closest('p, li, h3, .where, .words-of-item, .md') && (r.height < 30 || r.width < 24)) { const n = 'small: ' + name(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); if (!seen.has(n)) { seen.add(n); out.push(n) } }
    if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden' && !e.closest('.two-lines')) { const n = 'cut off: ' + name(e); if (!seen.has(n)) { seen.add(n); out.push(n) } }
  }
  return out
}
const jobs = paths.split(',').flatMap(path => WIDTHS.map(width => ({ path, width })))
const res = []
await Promise.all(Array.from({ length: 5 }, async () => {
  while (jobs.length) {
    const { path, width } = jobs.shift(); const phone = width <= 700
    const x = await visitor({ ext, extVersion: '0.0.6.5', theme, storage: SEEN, size: { width, height: phone ? 780 : 900 }, ...(phone && engine === 'webkit' ? { browser: 'iphone' } : {}) }, engine)
    const errs = []; x.page.on('pageerror', e => !/service ?worker/i.test(e.message) && errs.push('ERROR ' + e.message.slice(0, 200)))
    try { await x.go(path, { settle: 900 }); res.push([path, width, [...errs, ...await x.page.evaluate(measure, phone)]]) } catch (e) { res.push([path, width, ['job ' + String(e).slice(0, 200)]]) }
    await x.close()
  }
}))
await closeAll()
const by = {}
for (const [p, w, l] of res) for (const t of l) (by[p + '  ' + t] ??= []).push(w)
console.log(engine, theme, 'checked', res.length, 'pages')
for (const [t, ws] of Object.entries(by).sort()) console.log(' ', t, ' @', ws.sort((a, b) => a - b).join(' '))
