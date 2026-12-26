const typeIn = async (page, text) => { await page.click('.faq input'); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text, { delay: 15 }); await page.waitForTimeout(150) }
const state = () => { const r = e => e ? Math.round(e.getBoundingClientRect().top) : -1; return {
  text: document.querySelector('.faq input').value,
  found: document.querySelector('.found').innerText.replace(/\n/g, ' | '),
  marks: document.querySelectorAll('mark').length,
  cur: [...document.querySelectorAll('mark.current')].map(m => m.textContent).join('+') + ' in ' + document.querySelector('mark.current')?.closest('details').id + ' at ' + r(document.querySelector('mark.current')),
  open: [...document.querySelectorAll('.faq details[open]')].filter(d => !d.hidden).map(d => d.id + ':' + r(d)).join(' '),
  shown: [...document.querySelectorAll('.faq details')].filter(d => !d.hidden).length,
  y: Math.round(scrollY), bar: r(document.querySelector('.bar')) + '-' + Math.round(document.querySelector('.bar').getBoundingClientRect().bottom), focus: document.activeElement.tagName + '.' + (document.activeElement.closest('details')?.id || document.activeElement.getAttribute('aria-label') || document.activeElement.className || ''),
} }
const steps = async (page, list) => { const out = {}; for (const [name, f] of list) { await f(); await page.waitForTimeout(120); out[name] = await page.evaluate(state) } return out }
export default [
  { name: 'faq-search', path: '/about/faq/', act: async page => steps(page, [
    ['start', async () => {}],
    ['one letter', () => typeIn(page, 's')],
    ['shadow', () => typeIn(page, 'shadow')],
    ['enter 1', () => page.keyboard.press('Enter')],
    ['enter 2', () => page.keyboard.press('Enter')],
    ['shift+enter', () => page.keyboard.press('Shift+Enter')],
    ['shift+enter x2', async () => { await page.keyboard.press('Shift+Enter'); await page.keyboard.press('Shift+Enter') }],
    ['escape', () => page.keyboard.press('Escape')],
  ]) },
  { name: 'faq-search-P', phone: true, path: '/about/faq/', act: async page => steps(page, [
    ['shadow', () => typeIn(page, 'shadow')],
    ['next', () => page.click('[aria-label="The next match"]')],
    ['next 2', () => page.click('[aria-label="The next match"]')],
    ['before', () => page.click('[aria-label="The match before"]')],
    ['clear', () => page.click('text=Clear')],
  ]) },
  { name: 'faq-many-words', path: '/about/faq/', act: async page => steps(page, [
    ['why was my comment removed', () => typeIn(page, 'why was my comment removed')],
    ['clear', () => page.click('text=Clear')],
    ['quarantined', () => typeIn(page, 'quarantined')],
    ['erase', async () => { for (let i = 0; i < 11; i++) await page.keyboard.press('Backspace') }],
    ['real time', () => typeIn(page, 'real time')],
    ['escape', () => page.keyboard.press('Escape')],
  ]) },
  { name: 'faq-far', path: '/about/faq/', act: async page => steps(page, [
    ['quarantined', () => typeIn(page, 'quarantined')],
    ['clear', () => page.click('text=Clear')],
  ]) },
  { name: 'faq-far-P', phone: true, path: '/about/faq/', act: async page => steps(page, [
    ['quarantined', () => typeIn(page, 'quarantined')],
    ['enter', () => page.keyboard.press('Enter')],
  ]) },
  { name: 'faq-nothing-P', phone: true, path: '/about/faq/', act: async page => steps(page, [['xyz', () => typeIn(page, 'xyzzy')]]) },
  { name: 'faq-clear', path: '/about/faq/', act: async page => steps(page, [
    ['open one', () => page.click('#true summary')],
    ['pushshift', () => typeIn(page, 'pushshift')],
    ['enter x5', async () => { for (let i = 0; i < 5; i++) await page.keyboard.press('Enter') }],
    ['clear', () => page.click('text=Clear')],
  ]) },
  { name: 'faq-hash', path: '/about/faq/#errors', act: async page => steps(page, [
    ['arrived', async () => {}],
    ['link inside', async () => { await page.click('#unarchived summary'); await page.click('#unarchived a:has-text("restore")') }],
    ['back', () => page.goBack()],
    ['search, then a link to an answer with a hit', async () => { await typeIn(page, 'pushshift'); await page.click('#unarchived a:has-text("restore")') }],
    ['search, then a link to one without', async () => { await typeIn(page, 'shadow'); await page.click('#true a:has-text("4")') }],
    ['search, then a link to one that is hidden', async () => { await typeIn(page, 'successfully shared'); await page.click('#heard a:has-text("listed here")') }],
  ]) },
  { name: 'faq-hash-P', phone: true, path: '/about/faq/#limits', act: async page => steps(page, [['arrived', async () => {}]]) },
  { name: 'faq-all', path: '/about/faq/', full: true, act: async page => steps(page, [
    ['open all', () => page.click('text=Open all')],
  ]) },
  { name: 'faq-all-close', shot: false, path: '/about/faq/', act: async page => steps(page, [
    ['open all', () => page.click('text=Open all')],
    ['search', () => typeIn(page, 'quarantined')],
    ['clear', () => page.click('text=Clear')],
    ['close all', () => page.click('text=Close all')],
  ]) },
  { name: 'faq-speed', shot: false, path: '/about/faq/', act: async page => page.evaluate(async () => {
    const input = document.querySelector('.faq input'), set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set, out = {}
    for (const t of ['re', 'th', 'e ', 'reddit', 'removed comments', 'zzz', '']) { const a = performance.now(); set.call(input, t); input.dispatchEvent(new Event('input', { bubbles: true })); document.body.offsetHeight; out[t] = Math.round(performance.now() - a) + 'ms ' + document.querySelectorAll('mark').length; await new Promise(r => setTimeout(r, 50)) }
    return out }) },
]
