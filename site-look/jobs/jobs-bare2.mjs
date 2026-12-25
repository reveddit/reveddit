const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/'
const say = () => ({ url: location.pathname + location.search + location.hash, h1: document.querySelector('h1')?.innerText, text: document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 700) })
export default [T + 'pthr2w/?context=3', T + 'pthr2w/', '/comments/1zz2s/my_first_tomatoes/pthr2w/', '/v/examplegarden/comments/9zzzz/x/', '/v/examplegarden/comments/1zz2s/x/9999/'].map((path, i) => ({ name: 'bb-' + i, path, shot: false, settle: 2600, data: say }))
