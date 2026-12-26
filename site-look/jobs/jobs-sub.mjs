const P = [
  ['log', '/v/examplelogs/'], ['logc', '/v/examplelogs/comments/'], ['nolog', '/v/examplegarden/'], ['hist', '/v/examplegarden/history/'], ['histp', '/v/examplegarden/history/?content=posts'],
  ['private', '/v/privatetest/'], ['banned', '/v/bannedtest/'], ['quar', '/v/quarantinedtest/'], ['nosuch', '/v/nosuchsubtest/'],
  ['all', '/v/all/'], ['allc', '/v/all/comments/'], ['missing', '/v/examplegarden/missing-comments/'], ['domain', '/domain/example.com/'],
  ['info', '/info?id=t1_pzzrs,t3_1zz2s'], ['info1', '/info?id=t1_pzzrs'], ['url', '/info?url=https://example.com/a-page'], ['search', '/search?q=tomatoes'], ['disc', '/v/examplegarden/duplicates/1zz2s/my_first_tomatoes/'],
]
const say = () => ({ title: document.title, h1: document.querySelector('h1')?.innerText, text: document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 420), wide: document.documentElement.scrollWidth })
export default [
  ...P.map(([n, path]) => ({ name: 'sb-' + n, path, full: false, settle: 2400, data: say })),
  ...P.map(([n, path]) => ({ name: 'sb-' + n + '-P', phone: true, path, full: false, settle: 2400, data: () => ({ wide: document.documentElement.scrollWidth }) })),
]
