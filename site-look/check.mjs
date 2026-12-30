// Tries a build of the site in a headless browser, by itself or next to another
// build. CI runs it on every PR and every push to master.
//
//   node check.mjs ..                      tries the build in ../dist
//   node check.mjs .. ../../base           and compares it with another checkout's
//   node check.mjs https://deploy-preview-30--revddit.netlify.app production
//                                          the same with two builds on Netlify
//
// The browser can't reach the internet. What Reddit and the site's own server
// would answer is made up (harness.mjs, data.mjs, threads.mjs), because both turn
// headless browsers away. So this tests the site's code with the build's
// libraries, not the server.
//
// Each step has to end at the right address, show what it should and cause no script
// error. Next to another build, the pages also have to have the same words in the
// same places, and the console no new messages: a library update should change
// nothing. For a change made on purpose, --allow-differences lists what differs and
// fails only what breaks.
//
// Exit 0: fine. Exit 1: something broke or differs. Exit 2: it could not run.
// BREAK=chunk or BREAK=server spoils the first build on purpose, to see that the
// check notices.

import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join, resolve } from 'path'

const PRODUCTION = 'https://master--revddit.netlify.app'
const SAYINGS = 'src/data/what-people-say.json'

const args = process.argv.slice(2)
const allowDifferences = args.includes('--allow-differences')
const builds = args.filter(arg => !arg.startsWith('--')).map(arg => (arg === 'production' ? PRODUCTION : arg))
if (builds.length < 1 || builds.length > 2) {
  console.error('node check.mjs <build> [build to compare with] [--allow-differences]')
  process.exit(2)
}

// ---- copying a build ----

const get = async url => {
  const answer = await fetch(url, { redirect: 'manual' })
  if (answer.status !== 200) throw new Error(`${answer.status} from ${url}`)
  return answer
}

const KEPT_HEADERS = /^(content-security-policy|cross-origin-|x-content-type|x-frame|x-xss|referrer-policy|permissions-policy)/

const download = async (from, dist) => {
  mkdirSync(join(dist, 'x-files'), { recursive: true })
  const home = await get(from + '/')
  const headers = [...home.headers].filter(([name]) => KEPT_HEADERS.test(name))
  writeFileSync(join(dist, '_headers'), '/*\n' + headers.map(([name, value]) => `  ${name}: ${value}\n`).join(''))
  // Netlify adds a toolbar to a PR's preview, which production doesn't have
  const toolbar = /<div data-netlify-deploy-id=[^>]*>[\s\S]*?<\/div>/
  const texts = { 'index.html': (await home.text()).replace(toolbar, '') }
  for (const name of ['service-worker.js', '404.html']) texts[name] = await (await get(`${from}/${name}`)).text()
  for (const name in texts) writeFileSync(join(dist, name), texts[name])

  // The service worker lists the build's files; each script names the ones it loads
  const known = new Set()
  let next = []
  const look = text => {
    for (const [, name] of text.matchAll(/(?:x-files\/|["'`]\.\/)([\w.-]+\.(?:js|css|woff2?|svg|png))/g)) {
      if (!known.has(name)) next.push(name)
      known.add(name)
    }
  }
  Object.values(texts).forEach(look)
  while (next.length) {
    const names = next
    next = []
    await Promise.all(
      names.map(async name => {
        const answer = await fetch(`${from}/x-files/${name}`)
        const type = answer.headers.get('content-type') || ''
        if (answer.status !== 200 || type.startsWith('text/html')) return
        const body = Buffer.from(await answer.arrayBuffer())
        writeFileSync(join(dist, 'x-files', name), body)
        if (/\.(js|css)$/.test(name)) look(body.toString())
      })
    )
  }
}

// harness.mjs wants the build in site/dist, and what-people-say.json where it is in the repo
const copies = []
const copyBuild = async from => {
  const root = mkdtempSync(join(tmpdir(), 'site-build-'))
  copies.push(root)
  const dist = join(root, 'site/dist')
  mkdirSync(join(root, 'site/src/data'), { recursive: true })
  copyFileSync(new URL(`../${SAYINGS}`, import.meta.url), join(root, 'site', SAYINGS))
  if (/^https:\/\//.test(from)) await download(from, dist)
  else {
    if (!existsSync(join(from, 'dist/index.html'))) throw new Error(`${from} has no build, run yarn build there first`)
    cpSync(join(from, 'dist'), dist, { recursive: true })
  }
  const [entry] = readFileSync(join(dist, 'index.html'), 'utf8').match(/index-[\w-]+\.js/) || ['no script']
  return { from: /^https:/.test(from) ? from : resolve(from), root, entry, files: readdirSync(join(dist, 'x-files')).sort() }
}

// ---- the steps ----

const SUB = 'examplegarden'
const THREAD = `/v/${SUB}/comments/1zz2s/my_first_tomatoes_any_advice/`
const PICTURES = `/v/${SUB}/comments/1zpics/pictures/`
const LONG = `/v/${SUB}/comments/1zlong/long/`
const REMOVED = `/v/${SUB}/comments/1ztitle/removed_link/`
const COPIES = ['t3_1ztitle', 't3_1zz33']
const link = (page, name) => page.getByRole('link', { name }).first()
const showCopy = async (v, path) => {
  await v.go(path)
  await v.page.getByRole('button', { name: "Show your extension's local copy" }).first().click()
}

// [what it is, how to do it, what the page has to show, the address it ends at]
const STEPS = [
  ['the home page', v => v.go('/'), /reddit/i, '/'],
  [
    `looking up r/${SUB}`,
    async ({ page }) => {
      const box = page.getByPlaceholder('r/subreddit').first()
      await box.fill('r/' + SUB)
      await box.press('Enter')
    },
    new RegExp('r/' + SUB),
    `/v/${SUB}/`,
  ],
  ['its most upvoted removed comments', ({ page }) => link(page, /most upvoted removed comments/i).click(), /My first tomatoes/, `/v/${SUB}/history/`],
  ['its removed posts', ({ page }) => page.getByText('Posts', { exact: true }).first().click(), /My first tomatoes/, `/v/${SUB}/history/`],
  ['a thread', v => v.go(THREAD), /My first tomatoes/, THREAD],
  [
    "a post's pictures, and the arrow key",
    async v => {
      await v.go(PICTURES)
      await v.page.getByRole('button', { name: 'Enlarge picture 1 of 3' }).click()
      await v.page.keyboard.press('ArrowRight')
    },
    /2 of 4/,
    PICTURES,
  ],
  [
    'a long thread, and more of it',
    async v => {
      await v.go(LONG)
      await v.page.getByRole('button', { name: 'Ask Reddit for more' }).click()
    },
    /278 comments.* of 82 comments were removed.*could load only 82 of the 278 comments/,
    LONG,
  ],
  ["a subreddit whose log isn't there", v => v.go('/v/gonelogtest/'), /log is no longer public.*What still works here/, '/v/gonelogtest/'],
  ['a user', v => v.go('/y/sample_reader/'), /sample_reader/, '/y/sample_reader/'],
  ['F.A.Q. from the menu', ({ page }) => link(page, 'F.A.Q.').click(), /What is this\?.*Moderators can send you a message/, '/about/faq/'],
  ['Add-ons from the menu', ({ page }) => link(page, 'Add-ons').click(), /extension/i, '/add-ons/'],
  ['Back', ({ page }) => page.goBack(), /What is this\?.*Moderators can send you a message/, '/about/faq/'],
  [
    'two links in its answers, one after the other',
    async ({ page }) => {
      await page.locator('#true a[href$="#shadowban"]').first().click()
      await page.locator('#shadowban[open]').waitFor()
      await page.waitForTimeout(300)
      await page.locator('#true a[href*="#reddit-does-not-say"]').first().click()
    },
    /A shadowban hides all.*Reddit itself tells you in two ways/,
    '/about/faq/',
  ],
  ["the extension's copy of a removed post", v => showCopy(v, REMOVED), /Local copy, kept by.*How deep do you plant tomatoes\?.*example\.com.*deeper than that/, REMOVED],
  ["the same on its author's page", v => showCopy(v, '/y/potting_shed_test/'), /Local copy, kept by.*How deep do you plant tomatoes\?.*deeper than that/, '/y/potting_shed_test/'],
  [
    "the address of a topic on the F.A.Q.",
    async v => {
      await v.go('/about/faq/#removals')
      const top = await v.page.locator('#removals').evaluate(topic => Math.round(topic.getBoundingClientRect().top))
      if (top < 0 || top > 60) throw new Error(`the topic is ${top} px down the window`)
    },
    /Can I be notified of removals\?/,
    '/about/faq/',
  ],
]

// The words on the page, and where each thing is and how it looks
const readPage = () => {
  const things = [...document.querySelectorAll('body *')]
    .filter(e => e.checkVisibility() && !e.closest('svg, .picture, [aria-hidden="true"]'))
    .map(e => {
      const { x, y, width, height } = e.getBoundingClientRect()
      const s = getComputedStyle(e)
      const place = [x, y + scrollY, width, height].map(n => Math.round(n * 10) / 10)
      return { place, look: `${e.tagName} ${s.color} ${s.backgroundColor} ${s.fontSize} ${s.fontWeight}` }
    })
  return { path: location.pathname, title: document.title, words: document.body.innerText.replace(/\s+/g, ' ').trim(), things }
}

// Once the words have stayed the same for a second, or for four on a page that is
// empty or still loading
const settle = async page => {
  let last
  let same = 0
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(500)
    const words = await page.evaluate(() => document.body.innerText).catch(() => '')
    same = words === last ? same + 1 : 0
    if (i > 2 && same >= (!words || /\bLoading\b/.test(words) ? 8 : 2)) return
    last = words
  }
}

// harness.mjs reads its build once, so each build gets a copy of its own
const open = async (copy, tag, options = {}) => {
  process.env.SITE_AUDIT_ROOT = copy.root
  const harness = await import(`./harness.mjs?${tag}`)
  return { ...harness, options }
}

// Playwright's block on service workers trips over the site's sandboxed frame
const isOurs = error => /'serviceWorker' property from 'Navigator'/.test(error)

const runSteps = async ({ visitor, closeAll, options }) => {
  const v = await visitor({ ext: 'running', extVersion: '0.0.6.9', copies: COPIES, theme: 'dark', ...options })
  v.page.setDefaultTimeout(8000)
  await v.page.emulateMedia({ reducedMotion: 'reduce' })
  const results = []
  for (const [name, act, shows, path] of STEPS) {
    const before = [v.log.errors.length, v.log.console.length]
    let failed = ''
    try {
      await act(v)
    } catch (error) {
      failed = String(error.message).split('\n')[0].slice(0, 160)
    }
    await settle(v.page)
    const seen = await v.page.evaluate(readPage)
    const errors = v.log.errors.slice(before[0]).filter(error => !isOurs(error))
    // What follows an error's first line names the build's own files
    const messages = v.log.console.slice(before[1]).map(message => message.split('\n')[0])
    if (!failed && seen.path !== path) failed = `ended at ${seen.path}`
    if (!failed && !shows.test(seen.words)) failed = `the page doesn't show ${shows}: "${seen.words.slice(0, 120)}"`
    results.push({ name, failed, errors, messages, ...seen })
  }
  await v.close()
  await closeAll()
  return results
}

// ---- comparing ----

// The first place where two texts part, with a few words around it
const firstDifference = (a, b) => {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const cut = text => `"${text.slice(Math.max(0, i - 30), i + 50)}"`
  return `${cut(a)} instead of ${cut(b)}`
}

// A width can come out a hair different in two browsers with the same build
const isSame = (a, b) => b && a.look === b.look && a.place.every((n, i) => Math.abs(n - b.place[i]) <= 1)
const say = thing => (thing ? `${thing.look} at ${thing.place}` : 'nothing')

// then: the same step in the other build, if there is one
const judge = (now, then) => {
  const broke = now.failed ? [now.failed] : []
  now.errors.filter(error => !then?.errors.includes(error)).forEach(error => broke.push('script error: ' + error))
  const differs = []
  // The made-up answers cause some messages themselves, so they tell nothing without another build
  if (then) now.messages.filter(message => !then.messages.includes(message)).forEach(message => differs.push('new in the console: ' + message))
  if (then?.failed) differs.push(`the other build fails here: ${then.failed}`)
  if (then && now.title !== then.title) differs.push(`title "${now.title}" instead of "${then.title}"`)
  if (then && now.words !== then.words) differs.push('words: ' + firstDifference(now.words, then.words))
  const moved = then ? now.things.filter((thing, i) => !isSame(thing, then.things[i])) : []
  if (then && (moved.length || now.things.length !== then.things.length)) {
    differs.push(`${moved.length} of ${now.things.length} things are elsewhere or look different (the other build has ${then.things.length})`)
    if (moved.length) differs.push(`the first: ${say(moved[0])} instead of ${say(then.things[now.things.indexOf(moved[0])])}`)
  }
  return { ...now, broke, differs, bad: broke.length > 0 || (differs.length > 0 && !allowDifferences) }
}

const tryAll = async opened => {
  const [now, then] = await Promise.all(opened.map(runSteps))
  return now.map((step, i) => judge(step, then?.[i]))
}

try {
  const [mine, other] = await Promise.all(builds.map(copyBuild))
  const describe = ({ from, files, entry }) => `${from}  ${files.length} files, starts with ${entry}`
  console.log(`build          ${describe(mine)}`)
  if (other) {
    console.log(`compared with  ${describe(other)}`)
    const fresh = mine.files.filter(name => !other.files.includes(name)).length
    console.log(fresh ? `${fresh} files are new, so visitors would download those.` : 'Their files have the same names, so visitors would download nothing new.')
  }
  if (process.env.BREAK === 'chunk') {
    const name = mine.files.find(file => /^vendor-react-.*\.js$/.test(file))
    writeFileSync(join(mine.root, 'site/dist/x-files', name), 'throw new Error("spoiled on purpose")')
  }
  const opened = [await open(mine, 'build', process.env.BREAK === 'server' ? { api: 'down' } : {})]
  if (other) opened.push(await open(other, 'other'))

  // A few wrong steps have to show up twice: a slow moment in one of the browsers, or
  // a "15 hours ago" that turned while they ran, isn't the build's fault
  let steps = await tryAll(opened)
  const first = steps.filter(step => step.bad).map(step => step.name)
  if (first.length && first.length < steps.length / 2) {
    const again = await tryAll(opened)
    const only = first.filter(name => !again.find(step => step.name === name).bad)
    if (only.length) console.log(`Wrong the first time, fine the second: ${only.join(', ')}`)
    steps = again.map(step => ({ ...step, bad: step.bad && first.includes(step.name) }))
  }

  for (const { name, path, words, broke, differs, bad } of steps) {
    const mark = bad ? 'BAD ' : broke.length || differs.length ? 'DIFF' : 'ok  '
    console.log(`${mark}  ${name}  (${path}, ${words.split(' ').length} words)`)
    ;[...broke, ...differs].forEach(problem => console.log('        ' + problem))
  }
  const bad = steps.filter(step => step.bad).length
  const different = steps.filter(step => step.differs.length).length
  if (bad) console.log(`${bad} of ${steps.length} steps are wrong.`)
  else if (different) console.log(`All ${steps.length} steps work. ${different} differ from the other build, which is allowed here.`)
  else console.log(`All ${steps.length} steps work${other ? ' and end the same in both builds' : ''}.`)
  process.exitCode = bad ? 1 : 0
} catch (error) {
  console.error('The check could not run: ' + error.message)
  process.exitCode = 2
} finally {
  copies.forEach(root => rmSync(root, { recursive: true, force: true }))
}
