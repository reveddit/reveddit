const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/'
const P = [['thread', T], ['sub', '/v/examplegarden/'], ['subc', '/v/examplegarden/comments/'], ['log', '/v/examplelogs/'], ['logc', '/v/examplelogs/comments/'], ['hist', '/v/examplegarden/history/'], ['info', '/info?id=t1_pzzrs,t3_1zz2s'], ['private', '/v/privatetest/'], ['nosuch', '/v/nosuchsubtest/'], ['all', '/v/all/']]
export default [
  ...P.map(([n, path]) => ({ name: 'tr-' + n, path, full: true, settle: 2600, data: () => ({ title: document.title, h1: document.querySelector('h1')?.innerText, cards: document.querySelectorAll('.card, .reply').length, h: document.documentElement.scrollHeight }) })),
  ...P.map(([n, path]) => ({ name: 'tr-' + n + '-P', phone: true, path, full: true, settle: 2600, data: () => ({ h1: document.querySelector('h1')?.innerText, wide: document.documentElement.scrollWidth }) })),
]
