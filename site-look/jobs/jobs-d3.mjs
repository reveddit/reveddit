const U = '/y/sample_reader/'
export default [
  { name: 'd-saved', path: U, settle: 900, act: async p => { await p.locator('.tools .menu-button').nth(1).click(); await p.locator('.popover .option', { hasText: 'Posts' }).last().click(); await p.waitForTimeout(700); return p.url() } },
  { name: 'd-usedefault', path: U + '?localSort=score', settle: 900, act: async p => { await p.locator('.tools .menu-button').last().click(); await p.getByText('Use as my default').click(); await p.waitForTimeout(300); await p.goto('https://www.reveddit.com' + '/y/sample_reader/'); await p.waitForTimeout(1500); return p.url() } },
  { name: 'd-one', path: U + '?after=t1_pzzrs&limit=1&sort=new&show=t1_pzzrt', settle: 1200, act: p => p.evaluate(() => document.querySelector('main').innerText.slice(0, 500)) },
  { name: 'd-tabcomments', path: '/y/quiet_account_test/comments/', settle: 900 },
  { name: 'd-top', path: '/y/quiet_account_test/?sort=top&t=hour', settle: 900 },
  { name: 'd-404', path: '/contact', settle: 2500 },
  { name: 'd-lookupuser', path: '/y/', settle: 700 },
]
