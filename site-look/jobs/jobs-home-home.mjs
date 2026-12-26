const where = () => { const r = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null }; return { y: Math.round(scrollY), say: r('#say'), url: location.pathname + location.search + location.hash, h2: document.querySelector('#say h2')?.textContent, buttons: [...document.querySelectorAll('#say a, #say button')].filter(b => /See|Show|revious|ext|of/.test(b.textContent + (b.getAttribute('aria-label')||''))).map(b => (b.textContent || b.getAttribute('aria-label')).trim()).slice(0, 8), quotes: document.querySelectorAll('#say figure, #say .comment').length, focus: document.activeElement.tagName + '.' + (document.activeElement.textContent || '').slice(0, 30) } }
const steps = async (page, list, f = where) => { const out = {}; for (const [name, g] of list) { await g(); await page.waitForTimeout(250); out[name] = await page.evaluate(f) } return out }
export default [
  { name: 'home-say', path: '/#say', act: async page => steps(page, [
    ['arrived', async () => {}],
    ['fewer', () => page.click('#say >> text=Show fewer')],
    ['more', () => page.click('#say >> text=See more')],
  ]) },
  { name: 'home-say-P', phone: true, path: '/#say', act: async page => steps(page, [['arrived', async () => {}]]) },
  { name: 'home-one', path: '/?i=3#say', act: async page => steps(page, [
    ['arrived', async () => {}],
    ['next', () => page.click('#say >> [aria-label*="ext"], #say >> text=/next/i')],
    ['previous', () => page.click('#say >> [aria-label*="revious"], #say >> text=/previous/i')],
    ['see all', () => page.click('#say >> text=See all')],
  ]) },
  { name: 'home-one-P', phone: true, path: '/?i=0#say', act: async page => steps(page, [['arrived', async () => {}]]) },
  { name: 'home-bad-i', shot: false, path: '/?i=9999#say', act: async page => steps(page, [['arrived', async () => {}]]) },
  { name: 'home-from-faq', shot: false, path: '/about/faq/', act: async page => steps(page, [
    ['to say', async () => { await page.click('#react summary'); await page.click('#react a:has-text("What people say")'); await page.waitForTimeout(800) }],
  ]) },
  { name: 'home-news', path: '/', full: true, act: async page => steps(page, [
    ['start', async () => {}],
    ['all news', () => page.click('text=All news')],
  ], () => ({ y: Math.round(scrollY), news: document.querySelectorAll('.news li, .news article').length, focus: document.activeElement.tagName + '.' + document.activeElement.textContent.slice(0, 40) })) },
  { name: 'home-demo', path: '/', act: async page => steps(page, [
    ['start', async () => {}],
    ['play', () => page.click('text=Watch the demo')],
  ], () => { const v = document.querySelector('video'); const r = v?.getBoundingClientRect(); return { y: Math.round(scrollY), video: v ? { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), paused: v.paused, poster: v.poster, src: (v.currentSrc || v.querySelector('source')?.src || '').slice(-60), tracks: v.textTracks.length, hidden: v.closest('[hidden]') !== null } : null, focus: document.activeElement.tagName } }) },
  { name: 'home-demo-P', phone: true, path: '/', act: async page => steps(page, [
    ['play', () => page.click('text=Watch the demo')],
  ], () => { const v = document.querySelector('video'); const r = v?.getBoundingClientRect(); return { video: v && { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), paused: v.paused } } }) },
  { name: 'home-look', path: '/', act: async page => { const out = {}
    const input = page.locator('.home-page .look input').first(), go = async t => { await input.fill(t); await input.press('Enter'); await page.waitForTimeout(400); out[t || 'nothing'] = await page.evaluate(() => ({ url: location.pathname + location.search + location.hash, words: document.querySelector('.home-page .look')?.innerText.replace(/\n+/g, ' | ').slice(0, 260) })); if (!/^\/$/.test(await page.evaluate(() => location.pathname))) { await page.goBack(); await page.waitForTimeout(400) } }
    for (const t of ['', '???', 'u/some_name', 'https://www.reddit.com/r/pics/comments/abc123/x/', 'r/pics', 'reddit']) await go(t)
    return out } },
  { name: 'home-off', path: '/', v: { ext: 'not-running' }, full: true },
  { name: 'home-off-P', phone: true, path: '/', v: { ext: 'not-running' } },
  { name: 'home-old', path: '/', v: { ext: 'running', extVersion: '0.0.5.18' } },
  { name: 'home-on', path: '/', v: { ext: 'running' } },
  { name: 'home-none-light', path: '/', v: { ext: 'none', theme: 'light' }, full: true },
  { name: 'home-ff', path: '/', v: { ext: 'none', browser: 'firefox' } },
  { name: 'home-edge', path: '/', v: { ext: 'none', browser: 'edge' } },
  { name: 'home-safari', path: '/', v: { ext: 'none', browser: 'safari' } },
  { name: 'home-android-P', phone: true, path: '/', v: { ext: 'none', browser: 'android' } },
]
