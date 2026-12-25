const A = [['why', '/about/reddit-change/'], ['login', '/about/reddit-login/'], ['addons', '/add-ons/'], ['contact', '/about/contact/'], ['donate', '/about/donate/'], ['privacy', '/about/extension-privacy/'], ['update', '/update-help/'], ['direct', '/add-ons/direct/'], ['faq', '/about/faq/'], ['nf', '/no/such/page/'], ['home', '/']]
export default [
  ...A.map(([n, path]) => ({ name: 'ab-' + n, path, full: true, v: { ext: 'none' }, data: () => ({ title: document.title, h: document.documentElement.scrollHeight }) })),
  ...A.map(([n, path]) => ({ name: 'ab-' + n + '-P', phone: true, path, full: true, v: { ext: 'none', theme: 'light' }, data: () => ({ h: document.documentElement.scrollHeight }) })),
]
