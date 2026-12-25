// what each link and filter of a thread does: the address after it, what was copied, what the page says
import { visitor, closeAll } from './harness.mjs'
const [engine = 'chromium'] = process.argv.slice(2)
const N = '/v/examplelogs/comments/1znames/names/', L = [1280, 900], P = [390, 844]
const state = () => ({ url: location.pathname.replace('/v/examplelogs/comments/1znames', '…') + decodeURIComponent(location.search) + location.hash, h: [...document.querySelectorAll('h1,h2')].map(e => e.innerText.replace(/\s+/g, ' ')).slice(1, 3).join(' / '), n: document.querySelectorAll('[id^=t1_]').length, toast: document.querySelector('.toast')?.innerText, first: [...document.querySelectorAll('[id^=t1_] > .top .author, [id^=t1_] .author')].slice(0, 4).map(e => e.innerText).join(), copied: window.__copied, dialog: document.querySelector('[role=dialog]')?.innerText?.replace(/\s+/g, ' ').slice(0, 260) })
const link = (id, text) => async p => { await p.locator(`#t1_${id} .comment-links`).first().getByText(text, { exact: true }).click() }
const menu = (button, option) => async p => { await p.getByRole('button', { name: button }).first().click(); await p.waitForTimeout(200); if (option) await p.getByText(option, { exact: true }).last().click() }
const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/'
const save = id => async p => { await p.locator(`#t1_${id} .comment-links`).first().getByText('Save this link', { exact: true }).click() }
const pick = (button, option) => async p => { await p.getByRole('button', { name: button }).first().click(); await p.waitForTimeout(250); await p.locator('.popover').getByText(option, { exact: true }).first().click() }
const JOBS = (process.argv[3] === 'two') ? [
  ['save found', N, save('znamesd'), { users: 'inthread' }], ['save removed', N, save('znamesg'), { users: 'inthread' }], ['save elsewhere', T, save('pthr2v')], ['save missing', N, save('znamesd')], ['save failed', N, save('znamesd'), { users: 'down' }], ['save phone', N, async p => { await p.locator('#t1_znamesd .comment-links').first().getByText('More', { exact: true }).click(); await p.waitForTimeout(250); await p.locator('.popover').getByText('Save this link', { exact: true }).first().click() }, { size: { width: 390, height: 844 } }],
  ['pick author', N, pick(/^Author/, 'garden_mod_test')], ['pick locked', N, pick(/^What happened/, 'Locked')], ['pick new', N, pick('Sort by: Top', 'New')], ['help', N, async p => { await p.locator('#t1_znamesa .comment-links .help').first().click() }], ['more', N, async p => { await p.getByRole('button', { name: 'More', exact: true }).first().click() }],
  ['pick other way', N, async p => { await p.getByRole('button', { name: 'Sort by: Top' }).first().click(); await p.waitForTimeout(200); await p.getByText('The other way round').click() }],
] : [
  ['Context', N, link('znamesb', 'Context')], ['Hide replies', N, link('znamesa', 'Hide replies (1)')], ['Only this author', N, link('znamesi', 'Only this author')], ['As it was then', N, link('znamesd', 'As it was then')],
  ['Save this link', N, link('znamesd', 'Save this link')], ['Permalink', N, link('znamesb', 'Permalink')], ['Parent', N, link('znamesb', 'Parent')], ['help', N, async p => { await p.locator('#t1_znamesa .comment-links button').last().click() }],
  ['Copy link', N, async p => { await p.locator('.post-links').getByText('Copy link').click() }], ["Only the author's", N, async p => { await p.locator('.post-links').getByText("Only the author's comments").click() }], ['Show only those', N, menu('Show only those')],
  ['sort new', N, menu('Sort by: Top', 'New')], ['author menu', N, menu(/^Author/, 'garden_mod_test')], ['what happened', N, menu(/^What happened/, 'Locked')], ['find words', N, async p => { await p.getByPlaceholder('Find words').first().fill('slugs'); await p.waitForTimeout(500) }],
  ['name', N, async p => { await p.locator('#t1_znamesa .author').first().click() }], ['label', N, async p => { await p.locator('#t1_znamesg button.label').first().click() }],
  ['Restore none', N, async p => { await p.getByText('Restore', { exact: true }).first().click(); await p.waitForTimeout(1500) }], ['Restore found', N, async p => { await p.getByText('Restore', { exact: true }).first().click(); await p.waitForTimeout(1500) }, { wayback: 'found' }],
  ['Restore timeout', N, async p => { await p.getByText('Restore', { exact: true }).first().click(); await p.waitForTimeout(1500) }, { wayback: 'timeout' }], ['Restore failed', N, async p => { await p.getByText('Restore', { exact: true }).first().click(); await p.waitForTimeout(1500) }, { wayback: 'failed' }], ['Restore own copy', N, async p => { await p.getByText(/Restore|copy/, { exact: false }).first().click(); await p.waitForTimeout(1500) }, { copies: ['t1_znamesh', 'znamesh'] }],
  ['no-ext page', N, null, { ext: 'none' }],
]
const out = []
await Promise.all(Array.from({ length: 5 }, async () => { for (let j; (j = JOBS.shift());) { const [name, path, act, v = {}] = j
  const x = await visitor({ ext: 'running', extVersion: '0.0.6.5', theme: 'dark', size: { width: L[0], height: L[1] }, ...v }, engine)
  const errs = []; x.page.on('pageerror', e => !/service.?worker/i.test(e.message) && errs.push(e.message.slice(0, 120))); x.page.setDefaultTimeout(5000)
  try {
    await x.go(path, { settle: 1900 })
    await x.page.evaluate(() => { window.__copied = ''; const keep = t => { window.__copied += t }; try { navigator.clipboard.writeText = async t => keep(t) } catch {} document.addEventListener('copy', () => keep(String(document.getSelection() || document.activeElement?.value))) ; const old = document.execCommand.bind(document); document.execCommand = c => { if (c === 'copy') keep(document.activeElement?.value ?? String(getSelection())); return old(c) } })
    if (act) await act(x.page); await x.page.waitForTimeout(900)
    const s = await x.page.evaluate(state)
    const r = /Restore/.test(name) ? await x.page.evaluate(() => { const e = document.querySelector('#t1_znamesh'); return e?.innerText.replace(/\s+/g, ' ').slice(0, 330) }) : undefined
    await x.page.screenshot({ path: `../shots/tu-${name.replace(/\W+/g, '-')}.png` })
    out.push([name, { ...s, ...(r && { card: r }), pages: x.log.pageLoads.length, asked: x.log.reddit.length, popups: x.log.popups }, errs])
  } catch (e) { out.push([name, 'FAILED ' + e.message.slice(0, 300), errs]) }
  await x.close() } }))
await closeAll()
for (const [n, s, e] of out.sort((a, b) => a[0].localeCompare(b[0]))) console.log(n.padEnd(17), JSON.stringify(s), e.length ? 'ERRORS ' + e : '')
