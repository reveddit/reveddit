// The page before its script runs: slow, missing, no JavaScript, and the theme "like my device"
import { createRequire } from 'module'
import fs from 'fs'
const S = (process.env.SITE_AUDIT_ROOT || '/tmp/look')
const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', ico: 'image/x-icon' }
const run = async (engine, name, { script, js = true, scheme = 'dark', stored, wait = 600 }) => {
  const b = await engine.launch(); const c = await b.newContext({ viewport: { width: 390, height: 700 }, javaScriptEnabled: js, colorScheme: scheme, serviceWorkers: 'block' })
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)))
  if (stored) await p.addInitScript(t => localStorage.setItem('reveddit-theme', t), stored)
  await p.route('**/*', async r => {
    const u = new URL(r.request().url())
    if (u.host !== 'www.reveddit.com') return r.abort()
    let f = S + '/new-try' + u.pathname
    if (u.pathname.startsWith('/x-files/index-') && u.pathname.endsWith('.js')) { if (script === 'slow') return; if (script === 'missing') return r.fulfill({ status: 404, body: '' }) }
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = S + '/new-try/index.html'
    return r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[f.split('.').pop()] || 'text/plain' })
  })
  if (wait > 5000) await p.clock.install(); await p.goto('https://www.reveddit.com/about/faq/', { waitUntil: 'commit' }); await p.waitForTimeout(600); if (wait > 5000) { await p.clock.fastForward(wait); await p.waitForTimeout(200) }
  const out = js ? await p.evaluate(() => ({ boot: document.getElementById('boot')?.innerText || 'gone', theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor })) : { boot: await p.locator('body').innerText() }
  if (script !== 'slow') await p.screenshot({ path: `${S}/new/shots/boot-${name}.png`, timeout: 6000 }); console.log(engine.name(), name, JSON.stringify(out), errs.join(' | ')); await b.close()
}
await Promise.all([{ chromium, webkit }[process.argv[2]]].flatMap(e => [
  run(e, 'slow', { script: 'slow' }), run(e, 'slow-16s', { script: 'slow', wait: 15800 }), run(e, 'missing', { script: 'missing' }),
  run(e, 'nojs', { js: false }), run(e, 'device-light', { scheme: 'light', stored: 'device', script: 'slow' }), run(e, 'device-dark', { scheme: 'dark', stored: 'device', script: 'slow' }), run(e, 'ok', { wait: 16500 }),
]))
