const init = `(() => { const o = Element.prototype.scrollIntoView; window.__log = []; Element.prototype.scrollIntoView = function (a) { const r = this.getBoundingClientRect(); const b = { h: document.documentElement.scrollHeight, top: Math.round(r.top), height: Math.round(r.height), inner: innerHeight, client: document.documentElement.clientHeight, body: getComputedStyle(document.body).overflow, sm: getComputedStyle(this).scrollMarginTop, sp: getComputedStyle(document.documentElement).scrollPaddingTop }; o.call(this, a); window.__log.push({ id: this.id, b, y: scrollY, max: document.documentElement.scrollHeight - innerHeight }); setTimeout(() => { o.call(this, a); window.__log.push({ again: scrollY }) }, 50) } })()`
const go = async page => { await page.addInitScript(init); await page.reload(); await page.waitForTimeout(1500); return page.evaluate(() => window.__log) }
export default [
  { name: 'one-0-Pj', phone: true, path: '/?i=0#say', act: go },
  { name: 'one-0-j', path: '/?i=0#say', act: go },
  { name: 'say-Pj', phone: true, path: '/#say', act: go },
]
