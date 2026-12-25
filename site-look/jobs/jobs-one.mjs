const w = () => ({ y: Math.round(scrollY), say: Math.round(document.querySelector('#say').getBoundingClientRect().top), h: document.documentElement.scrollHeight, words: document.querySelector('#say').innerText.slice(0, 90).replace(/\n+/g, ' | ') })
const go = async page => { const out = {}; for (const t of [0, 300, 800, 1500]) { await page.waitForTimeout(t); out[t] = await page.evaluate(w) } return out }
export default [
  { name: 'one-0-P', phone: true, path: '/?i=0#say', act: go },
  { name: 'one-3-P', phone: true, path: '/?i=3#say', act: go },
  { name: 'one-0', path: '/?i=0#say', act: go },
  { name: 'one-step', path: '/?i=3#say', act: async page => { const out = {}; out.start = await page.evaluate(w); await page.click('#say [aria-label="The next one"]'); await page.waitForTimeout(200); out.next = await page.evaluate(w); await page.click('#say [aria-label="The one before"]'); await page.waitForTimeout(200); out.before = await page.evaluate(w); await page.click('#say >> text=See all'); await page.waitForTimeout(200); out.all = await page.evaluate(w); return out } },
]
