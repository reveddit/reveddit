const labels = () => ({ h: document.querySelector('h1, .total, .content-summary')?.innerText, list: [...document.querySelectorAll('.comment, .post')].map(e => (e.querySelector('.removedby, .label, .removed-label, [class*=removed-by], .removedby-label')?.innerText || '').replace(/\s+/g, ' ') + ' / ' + (e.querySelector('time, .created, .time')?.innerText || e.innerText.match(/\d+ (hours?|days?)[^\n]*ago/)?.[0] || '')) })
export default [
  { name: 'nm-c', path: '/v/examplelogs/comments/', shot: true, settle: 2500, data: labels },
  { name: 'nm-c-all', path: '/v/examplelogs/comments/?removal_status=all&removedby=', shot: true, settle: 2500, data: labels },
  { name: 'nm-p', path: '/v/examplelogs/', shot: true, settle: 2500, data: labels },
]
