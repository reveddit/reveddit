// A small server for the picking page's folder, and pictures of the mock kit from it.
import { createRequire } from 'module'
import http from 'http'
import { readFileSync, existsSync, mkdirSync } from 'fs'
import { extname } from 'path'
export const S = (process.env.SITE_AUDIT_ROOT || '/tmp/look')
export const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }
export const serve = async dir => {
  const srv = http.createServer((q, r) => {
    const f = dir + decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')
    if (!existsSync(f)) { r.writeHead(404); r.end(); return }
    r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f))
  }).listen(0)
  await new Promise(r => srv.on('listening', r))
  return { base: 'http://127.0.0.1:' + srv.address().port + '/', close: () => srv.close() }
}
// every pick so far; anything after it wins
export const PICKED = 'r2=1&strip=b&del=b&filt=a&sheet=a&show=b&harder=a&icons=c&card=a&links=a&w=b&post=b&err=b&head=a&home=a&faq=b&btn=a&why=e&names=b&look=a&load=a&back=c&ptext=a&say=a&cite=1&theme=dark'
export const flags = x => { const p = new URLSearchParams(PICKED); for (const [k, v] of new URLSearchParams(x)) p.set(k, v); return p.toString() }
// jobs: { name, x: flags, w, h, scale, full, el, act }
export const shoot = async (jobs, out, kind = chromium) => {
  mkdirSync(out, { recursive: true })
  const { base, close } = await serve(S + '/page'), b = await kind.launch(), errs = [], queue = [...jobs]
  const work = async () => { for (let j; (j = queue.shift());) {
    const c = await b.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.scale || 1.5, colorScheme: 'dark' }), p = await c.newPage()
    p.on('pageerror', e => errs.push(j.name + ': ' + e.message))
    p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errs.push(j.name + ': ' + m.text()) })
    try {
      await p.goto(base + 'mock/index.html#' + flags(j.x)); await p.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 8000 })
      if (j.act) await j.act(p)
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push(j.name + ' sideways ' + o)
      const file = `${out}/${j.name}.png`
      if (j.fit) { const h = await p.evaluate(() => Math.ceil(document.querySelector('#app').getBoundingClientRect().height)); await p.setViewportSize({ width: j.w, height: Math.min(Math.max(h, 200), 1400) }); await p.waitForTimeout(80) }
      await p.screenshot({ path: file, fullPage: !!j.full })
    } catch (e) { errs.push(j.name + ' FAILED ' + String(e).slice(0, 160)) }
    await c.close()
  } }
  await Promise.all(Array.from({ length: 6 }, work)); await b.close(); close(); return errs
}
