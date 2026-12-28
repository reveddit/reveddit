// A user page the extension knows to be the visitor's own (0.0.6.6), and one it knows isn't: who reads it, what it
// counts, and the red box while nobody else can see the account.   node own-page.mjs [chromium|firefox|webkit] [folder for pictures]
import { visitor, closeAll } from './harness.mjs'
const [, , engine = 'chromium', out] = process.argv
const ME = '/y/sample_reader/', OTHER = '/y/potting_shed_test/', LONG = { width: 1200, height: 900 }
const base = { ext: 'running', extVersion: '0.0.6.6', theme: 'dark', size: LONG, ...(engine !== 'chromium' && { browser: 'firefox' }) }
const jobs = []
let bad = 0
const look = x => x.page.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent, someone: /someone else/.test(document.body.innerText),
  red: document.querySelectorAll('.removed').length, cards: document.querySelectorAll('.card, .removed, .deleted').length,
  own: (window.__bridged || []).filter(u => u.startsWith('own ') && u.includes('/user/')).length,
  plain: (window.__bridged || []).filter(u => /^https.*\/user\/[^/]+\/?\.json/.test(u)).length,
}))
const check = (...job) => jobs.push(job)
const run = async (name, v, path, want, then) => {
  const x = await visitor({ ...base, ...v }, engine), oauth = []
  x.page.on('request', r => { if (/oauth\.reddit\.com\/user\/[^/]+\.json|oauth\.reddit\.com\/user\/[^/]+\/\.json/.test(r.url())) oauth.push(r.url()) })
  await x.go(path, { settle: 1500 })
  const got = { ...await look(x), key: oauth.length }
  const wrong = Object.entries(want).filter(([k, w]) => w instanceof RegExp ? !w.test(got[k]) : got[k] !== w)
  if (wrong.length) bad++
  console.log(wrong.length ? 'NOT RIGHT' : 'ok       ', name, JSON.stringify(got), wrong.length ? 'wanted ' + wrong.map(([k, w]) => k + ' ' + w).join(', ') : '')
  const wide = await x.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (wide > 0) say(name + ', sticks out', false, wide)
  if (out) await x.page.screenshot({ path: `${out}/${name.replace(/\W+/g, '-')}.png` })
  await then?.(x)
  await x.close()
}
const say = (name, ok, what = '') => { if (!ok) bad++; console.log(ok ? 'ok       ' : 'NOT RIGHT', name, what) }
const COUNTS = /^3 of 24 were removed$/, POSTS = /^1 of 4 posts was removed$/
const hidden = new Date(new Date().getFullYear(), 11, 23, 9).getTime()
check('own, key and extension', { apikey: true }, ME, { h1: COUNTS, someone: false, own: 1, key: 0 })
const MINE = 'The words of my own removed'
const shows = x => x.page.evaluate(() => { const t = document.querySelector('main, #root, body').innerText; return { words: (t.match(/The words of my own removed (comment|post)/g) || []).length, blank: (t.match(/\[removed\]/g) || []).length, collapsed: [...document.querySelectorAll('.card .label, .card button, .card span')].filter(e => e.textContent.trim() === 'Collapsed for others').length > 0, also: (t.match(/Also here[^.]*\./) || [''])[0] } })
check('own, extension alone', {}, ME, { h1: COUNTS, someone: false, own: 1, plain: 0 }, async x => {
    const sent = []
    x.page.on('request', r => sent.push(r.url() + ' ' + (r.postData() || '')))
    const s = await shows(x)
    say('own, the words of what was removed', s.words === 3 && s.blank === 0, JSON.stringify(s))
    say('own, collapsed ones', /2/.test(s.also) || s.collapsed, s.also)
    await x.page.goto(x.page.url().split('?')[0] + '?keywords=removed%20comment%209&all=true'); await x.page.waitForTimeout(1500)
    const found = await look(x)
    say('own, its words can be searched', (await shows(x)).words === 1, found.h1)
    say('own, no server is sent them', !sent.some(r => !r.includes('/y/sample_reader/?keywords=') && decodeURIComponent(r.replace(/%(?![0-9a-f]{2})/gi, '%25')).includes(MINE)), sent.length + ' requests')
  })
// The clock beside "Collapsed for others", and what a click on the label says
const clocks = x => x.page.$$eval('.card > .top', all => all.filter(t => /Collapsed for others/.test(t.textContent)).map(t => t.querySelector('.checked')?.textContent || 'no clock').join(', '))
const behind = async x => {
  await x.page.locator('.card > .top', { hasText: 'Collapsed for others' }).last().getByRole('button', { name: 'Collapsed for others' }).click()
  await x.page.waitForTimeout(300)
  return (await x.page.locator('[role=dialog], dialog[open]').last().innerText()).replace(/\s+/g, ' ')
}
const SHOWED = 'Its score is positive, and still its thread showed it collapsed. More info', SINCE = "Once the extension finds a comment collapsed, it doesn't check it again, so this may have changed."
for (const [name, v, want, help] of [
  ['says when (0.0.6.7)', { extVersion: '0.0.6.7' }, 'no clock, checked 2 days, 22 hours ago', 'Checked 2 days, 22 hours ago, 1 minute after you posted it.'],
  ['says when, two months on', { extVersion: '0.0.6.7', older: 56 }, 'checked 1 month, 4 weeks ago, checked 1 month, 4 weeks ago', 'Checked 1 month, 4 weeks ago, 1 minute after you posted it.'],
  ['says when, phone', { extVersion: '0.0.6.7', browser: 'androidfx', size: { width: 390, height: 844 }, older: 4 }, 'checked 4 days, 1 hour ago, checked 6 days, 22 hours ago', 'Checked 6 days, 22 hours ago, 1 minute after you posted it.'],
  ['doesn’t say when (0.0.6.6)', { extVersion: '0.0.6.6' }, 'no clock, no clock', 'Checked in its first two days.'],
  ['doesn’t say when, older', { extVersion: '0.0.6.6', older: 4 }, 'checked in its first two days, checked in its first two days', 'Checked in its first two days.'],
])
  check('collapsed, extension ' + name, v, ME, {}, async x => {
    await x.page.getByText('Show the other 1').click({ timeout: 3000 })
    await x.page.waitForTimeout(300)
    const got = await clocks(x)
    say('collapsed, ' + name + ', the clock', got === want, got)
    const said = await behind(x)
    say('collapsed, ' + name + ', behind the label', said.includes(`${SHOWED} ${help} ${SINCE}`), said)
    if (out) await x.page.screenshot({ path: `${out}/collapsed-${name.replace(/\W+/g, '-')}-help.png` })
  })
check('own, words stay out with an older extension', { extVersion: '0.0.6.5' }, ME, { h1: COUNTS }, async x => { const s = await shows(x); say('older extension, [removed]', s.words === 0 && s.blank === 2, JSON.stringify(s)) })
check('own, key and extension, Firefox’s way', { apikey: true, browser: 'edge' }, ME, { h1: COUNTS, someone: false, own: 1, key: 0 })
check('own, typed in capitals', { apikey: true }, '/y/Sample_Reader/', { someone: false, own: 1, key: 0 })
check('own, key alone', { apikey: true, ext: 'none' }, ME, { h1: POSTS, someone: true, own: 0, key: 1 })
check('own, key, extension refuses', { apikey: true, bridge: 'rate_limited' }, ME, { h1: POSTS, someone: false, own: 1, key: 1 })
check('own, key, extension too old', { apikey: true, extVersion: '0.0.6.5' }, ME, { h1: POSTS, someone: true, own: 0, key: 1 })
check('own, extension alone and too old', { extVersion: '0.0.6.5' }, ME, { h1: COUNTS, someone: false, own: 0, plain: 1 })
check('own, extension doesn’t know (private window)', { own: 'unknown' }, ME, { h1: COUNTS, someone: false, own: 0, plain: 1 })
check('someone else, key and extension', { apikey: true }, OTHER, { h1: POSTS, someone: true, own: 0, key: 1 })
check('someone else, moderator', { moderator: true }, OTHER, { h1: POSTS, someone: true, own: 0 })
check('someone else, moderator, too old', { moderator: true, extVersion: '0.0.6.5' }, OTHER, { h1: COUNTS, someone: false })
check('someone else while one’s own is hidden', { hidden }, OTHER, { h1: POSTS, someone: true })
// Right after its owner signed in, no check has read it (0.0.6.8): the posts are counted, and a line says why
for (const [name, v] of [['not checked yet', {}], ['not checked yet, key', { apikey: true }], ['not checked yet, phone', { browser: 'androidfx', size: { width: 390, height: 844 }, scale: 2 }]])
  check(name, { extVersion: '0.0.6.8', unchecked: true, ...v }, ME, { h1: POSTS, someone: false, own: 1, key: 0 }, async x => {
      const t = await x.page.evaluate(() => [...document.querySelectorAll('.note-line')].map(l => l.innerText.replace(/\s+/g, ' ').trim()).join(' | '))
      say(name + ', the line', t.includes("The extension hasn't checked this account since you signed in. Once it has, reload this page to see which comments were removed."), t)
    })
// Nor is that said of one others can't see, which no check can read
check('hidden, not checked yet', { hidden, extVersion: '0.0.6.8', unchecked: true }, ME, { h1: /^Only you can see this account$/ }, async x => {
    await x.page.getByRole('button', { name: 'Show my 24 items' }).click(); await x.page.waitForTimeout(400)
    const t = await x.page.evaluate(() => document.body.innerText)
    say('hidden, not checked yet, its items', (await look(x)).h1 === 'Others see none of these 24' && !/hasn't checked/.test(t), (await look(x)).h1)
  })
check('hidden, too old', { hidden, extVersion: '0.0.6.5' }, ME, { h1: /deleted or shadowbanned/ })
for (const [name, v] of [['hidden, extension alone', {}], ['hidden, key too', { apikey: true }], ['hidden, light', { theme: 'light' }], ['hidden, phone', { browser: 'androidfx', size: { width: 390, height: 844 }, scale: 2 }], ['hidden, narrow', { size: { width: 320, height: 700 } }]])
  check(name, { hidden, ...v }, ME, { h1: /^Only you can see this account$/, own: 1, key: 0, someone: false }, async x => {
      const t = await x.page.evaluate(() => document.querySelector('.empty-box').innerText.replace(/\s+/g, ' ').trim())
      say(name + ', its words', t === "Only you can see this account Reddit hides your profile, posts and comments from everyone else. That is most likely a shadowban, and Reddit doesn't tell people about those. Noticed on December 23. Removal alerts are paused until it ends. Appeal to Reddit Show my 24 items What is a shadowban?", t)
      const links = await x.page.$$eval('.empty-box a', all => all.map(a => a.getAttribute('href')))
      say(name + ', its links', links.join() === 'https://www.reddit.com/appeals,/about/faq/#shadowban', links.join())
      await x.page.keyboard.press('Tab')
      const b = x.page.getByRole('button', { name: 'Show my 24 items' })
      await b.focus(); await x.page.keyboard.press('Enter'); await x.page.waitForTimeout(400)
      const after = await look(x), focus = await x.page.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.textContent)
      say(name + ', its items', after.h1 === 'Others see none of these 24' && after.cards >= 24 && !after.someone && after.own === 1, JSON.stringify(after))
      say(name + ', keyboard goes on at the headline', focus.startsWith('H1'), focus)
      if (out) await x.page.screenshot({ path: `${out}/${name.replace(/\W+/g, '-')}-items.png` })
    })
// Reddit suspended it (0.0.6.8): the popup's words, and nothing of a shadowban
for (const [name, v] of [['suspended', {}], ['suspended, light', { theme: 'light' }], ['suspended, phone', { browser: 'androidfx', size: { width: 390, height: 844 }, scale: 2 }], ['suspended, narrow', { size: { width: 320, height: 700 } }]])
  check(name, { hidden, suspended: true, extVersion: '0.0.6.8', ...v }, ME, { h1: /^Reddit suspended your account$/, own: 1, key: 0, someone: false }, async x => {
      const t = await x.page.evaluate(() => document.querySelector('.empty-box').innerText.replace(/\s+/g, ' ').trim())
      say(name + ', its words', t === "Reddit suspended your account Others can't see your profile while it's suspended, and your posts and comments may be hidden too. Reddit sends a message that says why. Noticed on December 23. Removal alerts are paused until it ends. Appeal to Reddit Show my 24 items", t)
      const links = await x.page.$$eval('.empty-box a', all => all.map(a => a.getAttribute('href')))
      say(name + ', its links', links.join() === 'https://www.reddit.com/appeals', links.join())
      await x.page.getByRole('button', { name: 'Show my 24 items' }).click(); await x.page.waitForTimeout(400)
      say(name + ', its items', (await look(x)).h1 === "Others can't see this list", (await look(x)).h1)
    })
// Reddit wouldn't say whether it suspended it (0.0.6.9): both are named, and only the profile is said to be gone
for (const [name, v] of [['unsure', {}], ['unsure, light', { theme: 'light' }], ['unsure, phone', { browser: 'androidfx', size: { width: 390, height: 844 }, scale: 2 }], ['unsure, narrow', { size: { width: 320, height: 700 } }]])
  check(name, { hidden, unsure: true, extVersion: '0.0.6.9', ...v }, ME, { h1: /^Only you can see this account$/, own: 1, key: 0, someone: false }, async x => {
      const t = await x.page.evaluate(() => document.querySelector('.empty-box').innerText.replace(/\s+/g, ' ').trim())
      say(name + ', its words', t === "Only you can see this account Others can't see your profile. Unless Reddit told you that it suspended your account, that's most likely a shadowban. Reddit doesn't tell people about those. Noticed on December 23. Removal alerts are paused until it ends. Appeal to Reddit Show my 24 items What is a shadowban?", t)
      const links = await x.page.$$eval('.empty-box a', all => all.map(a => a.getAttribute('href')))
      say(name + ', its links', links.join() === 'https://www.reddit.com/appeals,/about/faq/#shadowban', links.join())
      await x.page.getByRole('button', { name: 'Show my 24 items' }).click(); await x.page.waitForTimeout(400)
      say(name + ', its items', (await look(x)).h1 === "Others can't see this list", (await look(x)).h1)
    })
check('hidden, extension refuses', { hidden, bridge: 'rate_limited' }, ME, { h1: /^Only you can see this account$/ }, async x => {
    await x.page.getByRole('button', { name: 'Show my items' }).click(); await x.page.waitForTimeout(400)
    say('hidden, refused, after the click', !/deleted|Only you/.test((await look(x)).h1), (await look(x)).h1)
  })
await Promise.all(Array.from({ length: engine === 'firefox' ? 1 : 6 }, async () => { for (let j; (j = jobs.shift());) await run(...j) }))
await closeAll()
console.log(bad ? bad + ' not right' : 'all right')
