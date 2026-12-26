// A thread with the visitor's own removed comments (the extension's 0.0.6.6): their words show, however the thread was
// read, others' don't, and no server is sent them.   node own-thread.mjs [chromium|firefox|webkit] [folder for pictures]
import { visitor, closeAll } from './harness.mjs'
import * as D from './data.mjs'
const [, , engine = 'chromium', out] = process.argv
const all = D.threadComments(), removed = all.filter(c => c.body === '[removed]').map(c => c.name)
const T = D.threadPost().permalink.replace('/r/', '/v/'), GONE = '/v/examplegarden/comments/1zgone/removed_post/'
// the made-up archive has words for the first two, and those stay
const [, archived, mine, other] = removed, WORDS = 'My own words that nobody else sees'
const ownWords = { [mine]: { body: WORDS + ', with **bold** ones, 1 < 2 & 3 > 2, `a <b>` and <img src=x onerror="window.__ran = 1"> <script>window.__ran = 1</script>' }, [archived]: { body: WORDS + ' twice' } }
const base = { ext: 'running', extVersion: '0.0.6.6', theme: 'dark', size: { width: 1200, height: 900 }, ownWords, ...(engine !== 'chromium' && { browser: 'firefox' }) }
let bad = 0
const say = (name, ok, what = '') => { if (!ok) bad++; console.log(ok ? 'ok       ' : 'NOT RIGHT', name, what) }
const look = (x, id) => x.page.evaluate(id => {
  const e = document.getElementById(id), own = e && [...e.children].filter(c => !c.matches('.replies')).map(c => c.innerText).join(' ').replace(/\s+/g, ' ')
  return { text: own || '', red: !!e?.classList.contains('removed'), wordless: !!e?.classList.contains('wordless'), author: e?.querySelector('.author')?.innerText, bold: !!e?.querySelector('.comment-body strong'), h: [...document.querySelectorAll('h2, .headline')].map(h => h.innerText).join(' / ').slice(0, 90) }
}, id)
const jobs = []
const check = (name, v, path, then) => jobs.push([name, v, path, then])
const shows = async (name, x) => {
  const a = await look(x, mine), b = await look(x, archived), c = await look(x, other)
  say(name, a.text.includes(WORDS) && a.bold && a.red && !a.wordless && a.author === D.ME && !a.text.includes('Look for a copy') && a.text.includes('1 < 2 & 3 > 2, a <b> and <img src=x') && !(await x.page.evaluate(() => window.__ran || document.querySelectorAll('.comment-body img, .comment-body script').length)) && !b.text.includes(WORDS) && !c.text.includes(WORDS) && c.wordless && c.red, JSON.stringify([a, c]))
}
const hides = async (name, x) => { const a = await look(x, mine); say(name, !(await x.page.content()).includes('My own words') && a.red && a.wordless, a.text) }
check('own words', {}, T, async (n, x) => {
  await shows(n, x)
  const asked = await x.page.evaluate(() => window.__askedWords)
  say(n + ', each without words asked about once', new Set(asked).size === asked.length && asked.includes(mine) && asked.includes(other) && asked.every(id => removed.includes(id)), asked.join())
  await x.page.getByPlaceholder('Find words').first().pressSequentially('nobody else sees') // Firefox's fill() goes unnoticed, typing and pasting don't
  await x.page.waitForFunction(() => /nobody else sees/.test(document.querySelector('h2')?.innerText), null, { timeout: 8000 }).catch(() => {})
  const found = await x.page.evaluate(() => document.querySelectorAll('.comment:not(.folded)').length)
  say(n + ', found by a search', found === 1 && (await look(x, mine)).text.includes(WORDS), found + ' ' + (await look(x, mine)).h)
})
check('own words, only this author', {}, T, async (n, x) => {
  await x.page.locator(`#${mine} .comment-links`).first().getByText('Only this author', { exact: true }).click(); await x.page.waitForTimeout(1200)
  await shows0(n, x)
})
const shows0 = async (n, x) => { const a = await look(x, mine); say(n, a.text.includes(WORDS), a.h + ' ' + x.page.url().split('?')[1]) }
check('own words, at the comment’s own address', {}, T + mine.slice(3) + '/', async (n, x) => { await shows0(n, x); say(n + ', no search of the archive', !x.sent.some(r => r.includes('wayback'))) })
check('own words, with an API key', { apikey: true }, T, shows)
check('own words, Firefox’s way', { browser: 'edge' }, T, shows)
check('own words, Reddit answers the page itself', { jsonp: 'ok' }, T, shows)
check('own words, extension refuses to read', { apikey: true, bridge: 'rate_limited' }, T, shows)
check('own words, light', { theme: 'light' }, T, shows)
check('own words, phone', { browser: 'androidfx', size: { width: 390, height: 844 }, scale: 2 }, T, shows)
check('older extension', { extVersion: '0.0.6.5' }, T, hides)
check('no extension', { ext: 'none', apikey: true }, T, hides)
check('none of them the visitor’s', { ownWords: {} }, T, hides)
const post = { t3_1zgone: { title: 'x', selftext: WORDS + ' in a post' } }
check('own removed post', { ownWords: post }, GONE, async (n, x) => {
  const t = await x.page.evaluate(() => { const e = document.querySelector('article.thread-post'); return { text: e.innerText.replace(/\s+/g, ' '), red: e.classList.contains('removed') } })
  say(n, t.text.includes(WORDS + ' in a post') && t.text.includes('Where do you all buy seeds?') && !t.text.includes('not public') && t.red, t.text.slice(0, 200))
})
const run = async (name, v, path, then) => {
  const x = await visitor({ ...base, ...v }, engine), errors = []
  x.sent = []
  x.page.on('request', r => x.sent.push(decodeURIComponent((r.url() + ' ' + (r.postData() || '')).replace(/%(?![0-9a-f]{2})/gi, '%25').replace(/\+/g, ' '))))
  x.page.on('pageerror', e => !/service.?worker/i.test(e.message) && errors.push(e.message.slice(0, 160)))
  await x.go(path, { settle: 2200 })
  await then(name, x)
  if (out) await x.page.screenshot({ path: `${out}/${name.replace(/\W+/g, '-')}.png` })
  const wide = await x.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const told = x.sent.filter(r => /own words/i.test(r))
  say(name + ', nothing sent, nothing sticks out, no errors', !told.length && wide <= 0 && !errors.length, `${x.sent.length} requests ${told.join().slice(0, 200)} ${errors}`)
  await x.close()
}
await Promise.all(Array.from({ length: engine === 'firefox' ? 1 : 5 }, async () => { for (let j; (j = jobs.shift());) await run(...j) }))
await closeAll()
console.log(bad ? bad + ' not right' : 'all right')
