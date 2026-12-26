import { createRequire } from 'module'
// node axe.mjs [only]  -> runs axe-core over many states of the site: names, roles, contrast, structure
import { visitor, closeAll } from './harness.mjs'
import { readFileSync } from 'fs'
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'), [only] = process.argv.slice(2)
const btn = name => async p => { await p.getByRole('button', { name, exact: true }).first().click(); await p.waitForTimeout(350) }
const L = [1200, 800], P = [390, 844], own = '/y/sample_reader/', NM = '/v/examplelogs/comments/1znames/names/'
export const STATES = [
  ['own', own, L], ['own-all', own + '?removal_status=all', L], ['own-phone', own, P],
  ['menu-sort', own, L, btn('Sort by: New')], ['menu-kind', own, L, btn('Kind: Comments and posts')], ['menu-sub', own, L, btn('Subreddit: All subreddits')], ['menu-hap', own, L, btn('What happened: Anything')], ['menu-more', own, L, btn('More')],
  ['menu-ext', own, L, btn('Extension on')], ['look', own, L, async p => { await p.getByRole('button', { name: 'Look something up' }).first().click(); await p.waitForTimeout(350) }],
  ['settings', own, L, btn('Settings')], ['help', own, L, async p => { await p.locator('button.label').first().click(); await p.waitForTimeout(350) }],
  ['sheet', own, P, btn('Filters')], ['sheet-open', own, P, async p => { await btn('Filters')(p); for (const b of await p.locator('.accordion > button').all()) await b.click(); await p.waitForTimeout(300) }], ['card-more', own, P, async p => { await p.locator('.card').first().getByRole('button', { name: 'More' }).click(); await p.waitForTimeout(300) }],
  ['welcome', '/#welcome', L], ['other', '/y/potting_shed_test/', L], ['hidden', '/y/quiet_account_test/', L], ['suspended', '/y/suspended_test/', L], ['gone', '/y/gone_account_test/', L], ['never', '/y/never_made_test/', L], ['404', '/nothing-here/', L], ['lookups', '/y/', L], ['subs', '/v/', L],
  ['p-home', '/', L, null, 'none'], ['p-home-phone', '/', P, null, 'not-running'], ['p-home-say', '/#say', L], ['p-home-one', '/?i=3#say', L], ['p-home-demo', '/', L, btn('Watch the demo, 1 minute 20')], ['p-home-news', '/', L, btn('All news')],
  ['p-faq', '/about/faq/', L, btn('Open all')], ['p-faq-search', '/about/faq/', P, async p => { await p.locator('.faq input').fill('shadow'); await p.waitForTimeout(300) }], ['p-faq-vain', '/about/faq/', L, async p => { await p.locator('.faq input').fill('xyzzy'); await p.waitForTimeout(300) }],
  ['p-why', '/about/reddit-change/', L, null, 'none'], ['p-login', '/about/reddit-login/', L], ['p-addons', '/add-ons/', L, null, 'none'], ['p-contact', '/about/contact/', L], ['p-donate', '/about/donate/', L], ['p-privacy', '/about/extension-privacy/', L], ['p-update', '/update-help/', L], ['p-news-dialog', '/#news_ribbon', L],
  ['s-log', '/v/examplelogs/', L], ['s-logc', '/v/examplelogs/comments/', L], ['s-log-phone', '/v/examplelogs/', P], ['s-nolog', '/v/examplegarden/', L], ['s-hist', '/v/examplegarden/history/', L], ['s-hist-graph', '/v/examplegarden/history/', L, btn('Karma graph')], ['s-hist-phone', '/v/examplegarden/history/', P],
  ['s-private', '/v/privatetest/', L], ['s-nosuch', '/v/nosuchsubtest/', L], ['s-all', '/v/all/', L], ['s-missing', '/v/examplegarden/missing-comments/', L], ['s-info', '/info?id=t1_pzzrs,t3_1zz2s', L], ['s-info-none', '/info', L], ['s-search', '/search?q=tomatoes', L],
  ['t-menu-sort', NM, L, btn('Sort by: Top')], ['t-menu-author', NM, L, btn('Author: All authors')], ['t-menu-hap', NM, L, btn('What happened: Anything')], ['t-menu-more', NM, L, btn('More')], ['t-help', NM, L, async p => { await p.locator('#t1_znamesa .comment-links .help').first().click(); await p.waitForTimeout(350) }], ['t-label', NM, L, async p => { await p.locator('#t1_znamesg button.label').first().click(); await p.waitForTimeout(350) }],
  ['t-restored', NM, L, async p => { await p.getByText('Look for a copy', { exact: true }).first().click(); await p.waitForTimeout(1500) }], ['t-sheet', NM, P, btn('Filters')], ['t-more-phone', NM, P, async p => { await p.locator('#t1_znamesa .comment-links').getByText('More').first().click(); await p.waitForTimeout(350) }], ['t-post-open', NM, P, async p => { await p.locator('.folded-post h1 button').click(); await p.waitForTimeout(350) }], ['t-toast', NM, L, async p => { await p.locator('.post-links').getByText('Copy link').click(); await p.waitForTimeout(350) }], ['t-vain', NM, L, async p => { await p.getByPlaceholder('Find words').first().fill('xyzzy'); await p.waitForTimeout(500) }], ['t-none', NM, L, null, 'none'], ['t-none-phone', NM, P, null, 'none'], ['t-off', NM, L, null, 'not-running'],
  ['own-hidden', own, L, null, { hidden: Date.now() - 2 * 864e5 }], ['own-hidden-phone', own, P, null, { hidden: Date.now() - 2 * 864e5 }], ['own-hidden-all', own, L, btn('Show my 24 items'), { hidden: Date.now() - 2 * 864e5 }],
  ['none', own, L, null, 'none'], ['none-phone', own, P, null, 'none'], ['off', own, L, null, 'not-running'],
]
const jobs = []; for (const s of STATES) if (!only || s[0].match(only)) for (const theme of ['dark', 'light']) jobs.push([s, theme])
const all = new Map()
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift());) { const [[name, path, [width, height], act, ext = 'running'], theme] = j
  const x = await visitor({ ext: 'running', extVersion: '0.0.6.6', theme, size: { width, height }, ...(typeof ext === 'string' ? { ext } : ext) })
  x.page.setDefaultTimeout(6000)
  try { await x.go(path, { settle: 1400 }); if (act) await act(x.page); await x.page.evaluate(AXE)
    const r = await x.page.evaluate(() => axe.run(document, { resultTypes: ['violations'] }))
    for (const v of r.violations) for (const n of v.nodes) { const k = `${v.impact} ${v.id}: ${n.target.join(' ').slice(0, 110)}`; if (!all.has(k)) all.set(k, { help: v.help, html: n.html.slice(0, 170), more: (n.any[0] || n.all[0] || n.none[0])?.message.slice(0, 200), where: new Set() }); all.get(k).where.add(name + '/' + theme) }
  } catch (e) { console.log('FAILED', name, theme, e.message.slice(0, 200)) } } }))
await closeAll()
for (const [k, v] of [...all].sort()) console.log(`${k}\n    ${v.help} | ${v.more}\n    ${v.html}\n    in ${[...v.where].slice(0, 6).join(', ')}${v.where.size > 6 ? ` and ${v.where.size - 6} more` : ''}`)
console.log(`${STATES.length} states, ${all.size} findings`)
