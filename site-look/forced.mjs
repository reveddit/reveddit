import { chromium } from './harness.mjs'
import { visitor, closeAll } from './harness.mjs'
const x = await visitor({ ext: 'running', extVersion: '0.0.6.5', theme: 'dark', size: { width: 1200, height: 760 } })
await x.page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' }); await x.go('/y/sample_reader/?removal_status=all', { settle: 1300 })
await x.page.getByRole('button', { name: 'What happened' }).click(); await x.page.waitForTimeout(300); await x.page.screenshot({ path: process.env.SITE_AUDIT_ROOT + '/shots/forced1.png' })
await x.page.keyboard.press('Escape'); await x.page.getByRole('button', { name: 'Settings' }).click(); await x.page.waitForTimeout(400); await x.page.screenshot({ path: process.env.SITE_AUDIT_ROOT + '/shots/forced2.png' }); await closeAll()
