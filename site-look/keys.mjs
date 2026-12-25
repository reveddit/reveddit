// node keys.mjs path [n]  -> what Tab reaches in order, and every clickable thing it can't reach
import { visitor, closeAll } from './harness.mjs'
const [, , path, n = '40'] = process.argv
const SEEN = { hasVisitedUserPage: 'true', hasVisitedUserPage_sortTop: 'true', hasVisitedSubredditPage: 'true', hidePinPostNotice: 'true' }
const x = await visitor({ ext: 'running', extVersion: '0.0.6.5', theme: 'dark', storage: SEEN, size: { width: 1280, height: 900 } }, 'chromium')
await x.go(path, { settle: 1200 })
const order = []
for (let i = 0; i < +n; i++) { await x.page.keyboard.press('Tab'); order.push(await x.page.evaluate(() => { const e = document.activeElement; const o = getComputedStyle(e); return (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34) + (o.outlineStyle === 'none' && !e.closest('.field, .lookup') ? ' (NO RING)' : '') })) }
console.log(order.join(' > '))
console.log('not reachable:', JSON.stringify(await x.page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('main *, header *, footer *')) { const key = Object.keys(e).find(k => k.startsWith('__reactProps')); if (key && e[key]?.onClick && !/^(A|BUTTON|INPUT|SELECT|SUMMARY|LABEL)$/.test(e.tagName)) out.push(e.tagName + '.' + e.className) } for (const a of document.querySelectorAll('a:not([href])')) if (!a.closest('[inert]')) out.push('a without address: ' + a.innerText.slice(0, 30)); for (const e of document.querySelectorAll('button, a[href], input, select')) { if (e.closest('[inert]')) continue; const name = e.getAttribute('aria-label') || e.innerText.trim() || e.title || e.labels?.[0]?.innerText; if (!name) out.push('no name: ' + e.outerHTML.slice(0, 100)) } return [...new Set(out)] })))
await closeAll()
