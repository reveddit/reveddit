const U = '/y/sample_reader/'
export default [
  { name: 'chip', path: U, act: p => p.locator('.running-chip').click() },
  { name: 'search-start', path: U, act: async p => { await p.getByRole('button', { name: 'Look for replies under' }).click(); await p.waitForTimeout(300); return p.locator('.note-line.harder').innerText() } },
  { name: 'search-done', path: U, full: true, act: async p => { await p.getByRole('button', { name: 'Look for replies under' }).click(); await p.waitForTimeout(12000); return p.locator('.note-line.harder').innerText() } },
  { name: 'P-search-done', path: U, phone: true, act: async p => { await p.getByRole('button', { name: 'Look for replies under' }).click(); await p.waitForTimeout(12000); return p.locator('.note-line.harder').innerText() } },
  { name: 'settings', path: U, act: async p => { await p.locator('.site-nav button[aria-label*="ettings"]').click(); await p.locator('.api-key summary').click(); await p.waitForTimeout(100) } },
  { name: 'P-settings', path: U, phone: true, act: async p => { await p.locator('.site-nav button[aria-label*="ettings"]').click(); await p.locator('.api-key summary').click(); await p.waitForTimeout(100) } },
]
