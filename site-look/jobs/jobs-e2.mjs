const U = '/y/sample_reader/'
const text = p => p.evaluate(() => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, 420))
export default [
  { name: 'e-one', path: U + '?after=t1_pzzrs&limit=1&sort=new&show=t1_pzzrt&removal_status=all', settle: 1200, act: text },
  { name: 'e-one-gone', path: U + '?after=t1_pzzrs&limit=1&sort=new&show=t1_zzzzzzz&removal_status=all', settle: 1500, act: text },
  { name: 'e-light-badge', path: U, v: { theme: 'light' }, settle: 900 },
  { name: 'e-default', path: U + '?removal_status=all', settle: 900, act: async p => { await p.locator('.tools .menu-button').last().click(); await p.getByText('Use as my default').click(); await p.waitForTimeout(300); const said = await p.locator('.toast').allInnerTexts(); await p.goto('https://www.reveddit.com/y/sample_reader/'); await p.waitForTimeout(1500); const a = p.url(); const t = await text(p); await p.getByText('Stop using them').click(); await p.waitForTimeout(700); return { said, a, t, after: p.url(), t2: await text(p) } } },
  { name: 'e-top', path: U + '?sort=top&t=week', settle: 1200, act: text },
  { name: 'e-other', path: '/y/potting_shed_test/', settle: 1200, full: true, act: text },
]
