const U = '/y/sample_reader/'
const measure = p => p.evaluate(() => { const f = document.querySelector('.sheet > .foot'), b = f.querySelector('.btn'), s = document.querySelector('.sheet'), o = document.querySelector('.sheet > .body'); const r = e => { const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.height)] }; const c = getComputedStyle(b); return { sheet: r(s), body: r(o), foot: r(f), btn: r(b), disp: c.display, h: c.height, minH: c.minHeight, align: c.alignItems, inner: innerHeight } })
export default [
  { name: 'P-sheet', path: U, phone: true, settle: 900, act: async p => { await p.locator('.filter-fab').click(); await p.waitForTimeout(350); return measure(p) } },
  { name: 'P-sheet-hap', path: U, phone: true, settle: 900, act: async p => { await p.locator('.filter-fab').click(); await p.locator('.accordion > button', { hasText: 'What happened' }).click(); await p.waitForTimeout(350); return measure(p) } },
]
