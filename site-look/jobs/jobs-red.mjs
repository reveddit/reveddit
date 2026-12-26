const f = () => [...document.querySelectorAll('#say .comment, #say .card')].filter(c => /rgb\(99, 54, 54\)/.test(getComputedStyle(c).backgroundColor) || c.matches('.removed, .locked, .collapsed')).map(c => ({ id: c.id, cls: c.className, bg: getComputedStyle(c).backgroundColor, text: c.innerText.slice(0, 160).replace(/\n+/g, ' | ') })).slice(0, 12)
export default [
  { name: 'say-red', path: '/#say', data: f, act: async page => { await page.evaluate(() => document.querySelector('#t1_fim3oud')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(200) } },
  { name: 'say-red-l', path: '/#say', v: { theme: 'light' }, data: f, act: async page => { await page.evaluate(() => document.querySelector('#t1_fim3oud')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(200) } },
]
