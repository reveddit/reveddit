const U = '/y/sample_reader/'
export default [
  { name: 'P-sheet', path: U, phone: true, settle: 900, act: async p => { await p.locator('.filter-fab').click(); await p.waitForTimeout(350); return p.evaluate(() => { const b = document.querySelector('.sheet > .foot .btn'); const c = getComputedStyle(b); const out = {}; for (const k of ['lineHeight','paddingTop','paddingBottom','flexDirection','height','fontSize','writingMode','aspectRatio','gridTemplateRows','position','flexWrap','flexBasis','boxSizing']) out[k] = c[k]; const rules = []; for (const s of document.styleSheets) { let rs; try { rs = s.cssRules } catch { continue } for (const r of rs) { if (r.selectorText && b.matches(r.selectorText)) rules.push(r.cssText.slice(0, 200)) } } return { out, html: b.outerHTML, rules } }) } },
]
