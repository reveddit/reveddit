const U = '/y/sample_reader/'
const all = async p => { await p.locator('.check-button').click(); await p.waitForTimeout(150) }
export default [
  { name: 'd-all', path: U, full: true, settle: 900, act: all },
  { name: 'd-light', path: U, v: { theme: 'light' }, settle: 900, act: all },
  { name: 'd-lookup', path: U, settle: 900, act: async p => { await p.locator('.site-nav button').nth(1).click(); return p.evaluate(() => [...document.querySelectorAll('.site-nav button')].map(b => b.getAttribute('aria-label') || b.innerText)) } },
  { name: 'd-help', path: U, settle: 900, act: async p => { await p.locator('.label .help').first().click(); await p.waitForTimeout(250) } },
  { name: 'd-long', path: '/y/long_history_test/', settle: 1200, full: true },
]
