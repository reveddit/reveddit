const say = () => ({ url: location.pathname + location.search, h1: document.querySelector('h1')?.innerText, menus: [...document.querySelectorAll('.menu-button')].map(b => b.innerText.trim()), first: [...document.querySelectorAll('.card')].slice(0, 6).map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 120)) })
export default [
  { name: 'lk-num', path: '/v/examplelogs/?localSort=num_comments', settle: 2400, data: say },
  { name: 'lk-new', path: '/v/examplelogs/', settle: 2400, data: say },
  { name: 'lk-com', path: '/v/examplelogs/comments/?removedby=collapsed,locked,automod-rem-mod-app,mod', settle: 2400, data: say },
  { name: 'lk-com-all', path: '/v/examplelogs/comments/', settle: 2400, data: say },
  { name: 'lk-key', path: '/v/examplelogs/?localSort=num_comments', settle: 2400, v: { apikey: true }, data: say },
]
