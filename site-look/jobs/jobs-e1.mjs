const L = '/y/long_history_test/'
const text = p => p.evaluate(() => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, 260) + ' ... ' + (document.querySelector('.end-line') ? document.querySelector('.end-line').innerText : 'no end line') + ' // cards ' + document.querySelectorAll('.card').length)
export default [
  { name: 'e-long', path: L, settle: 1500, full: true, act: text },
  { name: 'e-long-older', path: L, settle: 1500, full: true, act: async p => { const a = await text(p); const b = p.getByRole('button', { name: 'Load older ones' }); if (await b.count()) await b.click(); await p.waitForTimeout(1500); return a + ' ==> ' + await text(p) } },
  { name: 'e-long-all', path: L, settle: 1500, full: true, act: async p => { const b = p.getByRole('button', { name: 'Load all' }); if (await b.count()) await b.click(); await p.waitForTimeout(2500); return text(p) } },
  { name: 'e-long-showall-scroll', path: L + '?removal_status=all', settle: 1500, act: async p => { const a = await text(p); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 6000); await p.waitForTimeout(400) } return a + ' ==> ' + await text(p) } },
]
