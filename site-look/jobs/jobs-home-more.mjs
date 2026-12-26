const dialog = () => { const d = document.querySelector('[role=dialog]'); const f = d?.querySelector('iframe, video, img'); return { open: Boolean(d), words: d?.innerText.slice(0, 160).replace(/\n+/g, ' | '), media: f ? f.tagName + ' ' + (f.src || '').slice(0, 80) + ' ' + Math.round(f.getBoundingClientRect().width) + 'x' + Math.round(f.getBoundingClientRect().height) : null, wide: document.documentElement.scrollWidth > innerWidth } }
const D = ['news_ribbon', 'only_fool_humans', 'spread_word', 'csa', 'youtube_shadow', 'censorship_worse']
export default [
  ...D.flatMap(h => [
    { name: 'dlg-' + h, path: '/#' + h, settle: 700, data: dialog },
    { name: 'dlg-' + h + '-P', phone: true, path: '/#' + h, settle: 700, data: dialog },
  ]),
  { name: 'faq-light', path: '/about/faq/', v: { theme: 'light' }, act: async page => { await page.click('.faq input'); await page.keyboard.type('shadow'); await page.waitForTimeout(200) } },
  { name: 'faq-light-P', phone: true, path: '/about/faq/#removal-reason', v: { theme: 'light' }, data: () => ({ open: [...document.querySelectorAll('details[open]')].map(d => d.id), y: scrollY }) },
  { name: 'faq-copy', path: '/about/faq/', act: async page => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
    await page.click('#true summary'); await page.locator('#true').getByRole('button', { name: 'Copy a link to this answer' }).click(); await page.waitForTimeout(300)
    return page.evaluate(async () => ({ clip: await navigator.clipboard.readText().catch(e => 'cannot read: ' + e.message), said: document.querySelector('#true .copied')?.innerText })) } },
  { name: 'addons-copy', path: '/add-ons/', act: async page => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
    await page.click('text=Copy a direct sharelink'); await page.waitForTimeout(300)
    return page.evaluate(async () => ({ clip: await navigator.clipboard.readText().catch(e => 'cannot read: ' + e.message), toast: document.querySelector('.toast')?.innerText, mark: document.querySelector('.bookmarklet').getAttribute('href') })) } },
  { name: 'contact-hash', shot: false, path: '/about/contact/#privacy', data: () => ({ y: scrollY, h: document.documentElement.scrollHeight, at: document.getElementById('privacy')?.getBoundingClientRect().top }) },
  { name: 'changed-fold', path: '/about/reddit-change/', full: true, v: { ext: 'none' }, act: async page => { await page.click('.article .folds summary'); await page.waitForTimeout(200) } },
  { name: 'changed-fold-P', phone: true, path: '/about/reddit-change/', full: true, v: { theme: 'light' }, act: async page => { await page.click('.article .folds summary'); await page.waitForTimeout(200) } },
  { name: 'changed-off', path: '/about/reddit-change/', v: { ext: 'not-running' } },
  { name: 'changed-light', path: '/about/reddit-change/', v: { theme: 'light', ext: 'none' } },
  { name: 'faq-need', shot: false, path: '/about/faq/#need', data: () => ({ open: [...document.querySelectorAll('details[open]')].map(d => d.id), y: scrollY, top: document.getElementById('need').getBoundingClientRect().top }) },
  { name: 'faq-unknown', shot: false, path: '/about/faq/#nothing-like-this', data: () => ({ open: [...document.querySelectorAll('details[open]')].map(d => d.id), y: scrollY }) },
  { name: 'faq-settings', path: '/about/faq/', act: async page => { await page.click('text=Open all'); const b = page.locator('.faq .words button:not(:has-text("Copy"))').first(); const t = await b.textContent(); await b.click(); await page.waitForTimeout(300); return page.evaluate(t => ({ button: t, dialog: document.querySelector('[role=dialog]')?.innerText.slice(0, 80).replace(/\n+/g, ' | ') }), t) } },
]
