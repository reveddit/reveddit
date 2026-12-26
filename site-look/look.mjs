// node look.mjs jobs.mjs outDir [engine]   jobs.mjs exports default [{name, path, v, size, scale, settle, full, act(page, x), data}]
import { mkdirSync } from 'fs'
import { pathToFileURL } from 'url'
import { visitor, closeAll } from './harness.mjs'
const [, , jobsFile, out = './shots', engine = 'chromium', only = ''] = process.argv
const { default: jobs } = await import(pathToFileURL(jobsFile).href)
mkdirSync(out, { recursive: true })
export const SEEN = { hasVisitedUserPage: 'true', hasVisitedUserPage_sortTop: 'true', hasVisitedSubredditPage: 'true', hidePinPostNotice: 'true', hasSeenRedditBreakingChangeBanner_2024: 'true' }
const L = { width: 1440, height: 900 }
const P = { width: 390, height: 844 }
const run = async j => {
  const x = await visitor({ ext: 'running', extVersion: '0.0.6.5', theme: 'dark', storage: SEEN, size: j.phone ? P : L, scale: j.phone ? 2 : 1, ...(j.phone ? { browser: 'iphone' } : {}), ...j.v }, engine)
  const errs = []
  x.page.on('pageerror', e => errs.push('pageerror ' + String(e.stack || e).slice(0, 600)))
  x.page.on('console', m => m.type() === 'error' && errs.push('console ' + m.text().slice(0, 300)))
  const res = {}
  try {
    await x.go(j.path, { settle: j.settle ?? 1600 })
    if (j.act) res.data = await j.act(x.page, x)
    if (j.shot !== false) await x.page.screenshot({ path: `${out}/${j.name}.png`, fullPage: Boolean(j.full) })
    if (j.data) res.data = await x.page.evaluate(j.data)
  } catch (e) { errs.push('job ' + String(e).slice(0, 500)) }
  await x.close()
  return { name: j.name, errs: errs.filter(e => !/serviceWorker|service.worker|Failed to load resource|Failed to preconnect|net::ERR/i.test(e)), ...res }
}
const picked = jobs.filter(j => !only || j.name.includes(only))
const results = []
const queue = [...picked]
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) { const j = queue.shift(); results.push(await run(j)) } }))
await closeAll()
for (const r of results.sort((a, b) => a.name.localeCompare(b.name))) console.log(r.name, r.errs.length ? '\n   ' + r.errs.join('\n   ') : 'ok', r.data !== undefined ? JSON.stringify(r.data) : '')
