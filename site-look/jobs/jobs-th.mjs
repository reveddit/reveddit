const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/'
const say = () => ({ title: document.title, h1: document.querySelector('h1')?.innerText, h2: [...document.querySelectorAll('h2')].slice(0, 2).map(e => e.innerText), text: document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 500), wide: document.documentElement.scrollWidth })
const states = [
  ['', T], ['author', T + '?author=allotment_test'], ['one', T + 'pthr2w/'], ['ctx', T + 'pthr2w/?context=3'], ['only', T + '?removal_status=removed'],
]
const N = '/v/examplelogs/comments/1znames/names/'
export default [
  { name: 'tn', path: N, full: true, settle: 2600, data: say },
  { name: 'tn-light', path: N, full: true, settle: 2600, v: { theme: 'light' }, data: say },
  { name: 'tn-P', phone: true, path: N, full: true, settle: 2600, data: say },
  { name: 'tn-none', path: N, full: true, settle: 2600, v: { ext: 'none' }, data: say },

  ...states.map(([n, path]) => ({ name: 'th' + (n && '-' + n), path, full: true, settle: 2600, data: say })),
  { name: 'th-light', path: T, full: true, settle: 2600, v: { theme: 'light' }, data: say },
  { name: 'th-none', path: T, full: true, settle: 2600, v: { ext: 'none' }, data: say },
  { name: 'th-off', path: T, full: true, settle: 2600, v: { ext: 'not-running' }, data: say },
  { name: 'th-missing', path: '/v/examplegarden/comments/9zzzz/not_there/', full: true, settle: 2600, data: say },
  { name: 'th-short', path: '/1zz2s', full: false, settle: 2600, data: say },
  { name: 'th-bare', path: '/comments/1zz2s/', full: false, settle: 2600, data: say },
  { name: 'th-P', phone: true, path: T, full: true, settle: 2600, data: say },
  { name: 'th-author-P', phone: true, path: T + '?author=allotment_test', full: true, settle: 2600, data: say },
  { name: 'th-one-P', phone: true, path: T + 'pthr2w/', full: true, settle: 2600, data: say },
  { name: 'th-none-P', phone: true, path: T, full: true, settle: 2600, v: { ext: 'none' }, data: say },
]
