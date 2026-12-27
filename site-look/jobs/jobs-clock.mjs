// The clock beside "Collapsed for others" on one's own page (0.0.6.7), laptop and phone, both themes, and its help
const v = { extVersion: '0.0.6.7', older: 3 }, laptop = { ...v, size: { width: 1120, height: 760 }, scale: 2 }
const both = page => page.getByText('Show the other 1').click({ timeout: 3000 }).then(() => page.waitForTimeout(300))
const help = async page => { await both(page); await page.locator('.card > .top', { hasText: 'Collapsed for others' }).first().getByRole('button').click({ timeout: 3000 }); await page.waitForTimeout(400) }
const path = '/y/sample_reader/'
export default [
  { name: 'clock-dark-L', path, v: laptop, act: both },
  { name: 'clock-light-L', path, v: { ...laptop, theme: 'light' }, act: both },
  { name: 'clock-help-L', path, v: laptop, act: help },
  { name: 'clock-dark-P', path, v, phone: true, act: both },
  { name: 'clock-help-P', path, v, phone: true, act: help },
  { name: 'clock-fallback-P', path, v: { ...v, extVersion: '0.0.6.6' }, phone: true, act: both },
]
