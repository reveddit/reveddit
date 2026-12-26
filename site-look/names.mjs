import { visitor, closeAll } from './harness.mjs'
const x = await visitor({ ext: 'running', extVersion: '0.0.6.5', theme: 'light', size: { width: 1200, height: 800 } })
await x.go('/y/sample_reader/', { settle: 1400 }); console.log((await x.page.locator('body').ariaSnapshot()).slice(0, 4200))
await x.page.getByRole('button', { name: 'Settings', exact: true }).first().click(); await x.page.waitForTimeout(400); console.log('--- settings\n' + (await x.page.getByRole('dialog').ariaSnapshot()))
await x.page.getByText('I have a Reddit API key').click(); await x.page.waitForTimeout(300); await x.page.getByRole('dialog').screenshot({ path: process.env.SITE_AUDIT_ROOT + '/shots/set-light.png' }); await closeAll()
