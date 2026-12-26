const g = (id, slug) => `/v/examplegarden/comments/${id}/${slug}/`
export default [
  { name: 'tap-names', phone: true, path: '/v/examplelogs/comments/1znames/names/', full: true, settle: 2400 },
  { name: 'tap-gone', phone: true, path: g('1zgone', 'removed_post'), full: true, settle: 2400, data: () => [document.title, document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 300)] },
  { name: 'tap-all', phone: true, path: g('1zall', 'all_removed'), full: true, settle: 2400, data: () => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200) },
  { name: 'tap-own', phone: true, path: '/y/sample_reader/?removal_status=all', full: false, settle: 2400 },
  { name: 'tap-link', path: g('1zlink', 'a_link'), full: false, settle: 2400, data: () => document.title },
  { name: 'tap-404', path: '/nothing-here/', full: false, settle: 1800, data: () => document.title },
  { name: 'tap-miss', path: g('9zzzz', 'x'), full: false, settle: 1800, data: () => document.title },
  { name: 'tap-ext', path: '/', full: false, settle: 1500, act: async p => { await p.getByRole('button', { name: 'Extension on' }).click(); await p.waitForTimeout(300) } },
  { name: 'tap-ext-P', phone: true, path: '/y/sample_reader/', full: true, settle: 1500, act: async p => { await p.getByText('Reveddit Real-Time is running').first().click(); await p.waitForTimeout(300) } },
]
