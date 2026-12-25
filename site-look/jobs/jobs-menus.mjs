const btn = name => p => p.getByRole('button', { name, exact: false }).first().click()
const U = '/y/sample_reader/'
export default [
  { name: 'menu-sort', path: U, act: p => p.locator('.tools .menu-button').nth(0).click() },
  { name: 'menu-kind', path: U, act: p => p.locator('.tools .menu-button').nth(1).click() },
  { name: 'menu-sub', path: U, act: p => p.locator('.tools .menu-button').nth(2).click() },
  { name: 'menu-hap', path: U, act: p => p.locator('.tools .menu-button').nth(3).click() },
  { name: 'menu-more', path: U, act: p => p.locator('.tools .menu-button').nth(4).click() },
  { name: 'all-full', path: U, full: true, act: async p => { await p.locator('.check-button').click(); await p.waitForTimeout(200) } },
  { name: 'chip', path: U, act: p => p.locator('.running-chip').click() },
  { name: 'lookup', path: U, act: p => p.locator('.site-nav button').first().click() },
  { name: 'search-start', path: U, act: async p => { await p.getByRole('button', { name: 'Look for replies under' }).click(); await p.waitForTimeout(150) } },
  { name: 'search-done', path: U, act: async p => { await p.getByRole('button', { name: 'Look for replies under' }).click(); await p.waitForTimeout(9000); return p.locator('.note-line.harder').innerText() } },
  { name: 'words', path: U, act: async p => { await p.locator('.find-words input').fill('basil'); await p.waitForTimeout(700); return p.url() } },
  { name: 'words-none', path: U, act: async p => { await p.locator('.find-words input').fill('zebra'); await p.waitForTimeout(700); return p.locator('.empty').innerText() } },
  { name: 'P-sheet', path: U, phone: true, act: p => p.locator('.filter-fab').click() },
  { name: 'P-sheet-hap', path: U, phone: true, act: async p => { await p.locator('.filter-fab').click(); await p.locator('.accordion > button', { hasText: 'What happened' }).click(); await p.waitForTimeout(150) } },
  { name: 'P-more', path: U, phone: true, act: async p => { await p.locator('.item-links .menu > button').first().click(); await p.waitForTimeout(100) } },
  { name: 'light-L', path: U, v: { theme: 'light' }, act: async p => { await p.locator('.check-button').click() } },
  { name: 'help', path: U, act: p => p.locator('.label .help, button.label').first().click() },
  { name: 'settings', path: U, act: p => p.locator('.site-nav button[aria-label*="ettings"]').click() },
]
