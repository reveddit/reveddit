// what suspended, gone and never made accounts show, with /api/info answered and refused
import { visitor, closeAll } from './harness.mjs'
const refuse = process.argv[2] === 'refused'
for (const ext of ['running', 'none']) for (const who of ['suspended_test', 'gone_account_test', 'never_made_test', 'quiet_account_test']) {
  const x = await visitor({ ext, extVersion: '0.0.6.5', theme: 'dark' })
  if (refuse) await x.ctx.route(/__made_up_bridge__.*api%2Finfo|reddit\.com\/api\/info/, r => /bridge/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, status: 403, data: null }) }) : r.fulfill({ status: 403, contentType: 'text/html', body: 'blocked' }))
  await x.go('/y/' + who + '/', { settle: 2500 }); console.log(ext.padEnd(8), who.padEnd(20), await x.page.evaluate(() => (document.querySelector('h1')?.innerText || document.querySelector('.main, main')?.innerText.slice(0, 200) || 'NOTHING').replace(/\s+/g, ' ')), '| asked', x.log.reddit.filter(l => /^bridge/.test(l)).length, x.log.reddit.filter(l => /info/.test(l)).length); await x.close()
}
await closeAll()
