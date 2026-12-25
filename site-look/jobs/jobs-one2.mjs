const init = `(() => { const o = Element.prototype.scrollIntoView; window.__log = []; const st = () => ({ t: Math.round(performance.now()), y: Math.round(scrollY), h: document.documentElement.scrollHeight }); Element.prototype.scrollIntoView = function (a) { const b = st(); o.call(this, a); window.__log.push({ what: 'into ' + (this.id || this.tagName), b, a: st(), top: Math.round(this.getBoundingClientRect().top) }) }; const s = window.scrollTo; window.scrollTo = function (...x) { const b = st(); s.apply(window, x); window.__log.push({ what: 'scrollTo ' + JSON.stringify(x), b, a: st() }) }; addEventListener('scroll', () => window.__log.push({ what: 'scroll', a: st() })) })()`
const go = async page => { await page.addInitScript(init); await page.reload(); await page.waitForTimeout(1500); return page.evaluate(() => window.__log) }
export default [
  { name: 'one-0-Pi', phone: true, path: '/?i=0#say', act: go },
  { name: 'say-Pi', phone: true, path: '/#say', act: go },
]
