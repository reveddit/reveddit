const f = () => [...document.querySelectorAll('footer a')].map(a => a.innerText.trim() + ' ' + a.getAttribute('href')).join(' | ')
export default [['home', '/'], ['faq', '/about/faq/'], ['user', '/y/sample_reader/'], ['log', '/v/examplelogs/'], ['why', '/about/reddit-change/'], ['add', '/add-ons/']].map(([n, path]) => ({ name: 'foot-' + n, path, shot: false, settle: 1500, data: f }))
