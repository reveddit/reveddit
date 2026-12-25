const T = '/v/examplegarden/comments/1zz2s/my_first_tomatoes_any_advice/'
export default [T, '/v/examplelogs/comments/1znames/names/'].map((path, i) => ({ name: 'ids-' + i, path, shot: false, settle: 2600, data: () => [...document.querySelectorAll('[id^=t1_]')].map(e => e.id + ' ' + (e.querySelector('.byline')?.innerText || e.innerText).replace(/\s+/g, ' ').slice(0, 40)) }))
