import base from './jobs-named.mjs'
const help = async p => { await p.locator('.comment, .post').first().locator('button.label').first().click(); await p.waitForTimeout(400); return p.evaluate(() => document.querySelector('[role=dialog]')?.innerText) }
export default [...base, { name: 'nm-help', path: '/v/examplelogs/comments/', settle: 2500, act: help }, { name: 'nm-help-p', path: '/v/examplelogs/', settle: 2500, act: help }]
