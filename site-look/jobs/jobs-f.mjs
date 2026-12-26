const U = '/y/sample_reader/'
const add = async p => { await p.evaluate(() => { for (const l of document.querySelectorAll('.comment-links, .post-links')) { const a = document.createElement('a'); a.href = ''; a.textContent = 'subscribe'; a.className = 'subscribe'; l.appendChild(a) } }); await p.waitForTimeout(300); return p.evaluate(() => { const l = document.querySelector('.comment-links'); const r = l.getBoundingClientRect(); return { row: Math.round(r.right), links: [...l.children].map(c => (c.innerText || '').trim().split('\n')[0] + ' ' + Math.round(c.getBoundingClientRect().left) + '..' + Math.round(c.getBoundingClientRect().right) + (getComputedStyle(c).visibility === 'hidden' || !c.offsetWidth ? ' hidden' : '')), page: document.documentElement.scrollWidth, w: innerWidth } }) }
export default [
  { name: 'f-sub-P', path: U, phone: true, settle: 900, act: add },
  { name: 'f-sub-L', path: U, settle: 900, act: add },
  { name: 'f-sub-320', path: U, v: { size: { width: 320, height: 700 } }, settle: 900, act: add },
  { name: 'f-sub-700', path: U, v: { size: { width: 760, height: 700 } }, settle: 900, act: add },
]
