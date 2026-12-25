const open = name => async p => { await p.getByRole('button', { name }).first().click(); await p.waitForTimeout(400) }
const text = p => p.evaluate(() => (document.querySelector('[role=dialog], .menu-panel, .panel, dialog[open]') || document.querySelector('.menu'))?.innerText.replace(/\n+/g, ' | ').slice(0, 900))
export default [
  { name: 'mo-log-more', path: '/v/examplelogs/', settle: 2200, act: async p => { await open(/^More/)(p); return text(p) } },
  { name: 'mo-log-new', path: '/v/examplelogs/', settle: 2200, act: async p => { await open(/^Sort by/)(p); return text(p) } },
  { name: 'mo-log-posts', path: '/v/examplelogs/', settle: 2200, act: async p => { await open(/^Kind/)(p); return text(p) } },
  { name: 'mo-logc-kind', path: '/v/examplelogs/comments/', settle: 2200, act: async p => { await open(/^Kind/)(p); return text(p) } },
  { name: 'mo-log-hap', path: '/v/examplelogs/', settle: 2200, act: async p => { await open(/^What happened/)(p); return text(p) } },
  { name: 'mo-log-sheet', phone: true, path: '/v/examplelogs/', settle: 2200, act: async p => { await open(/Filters/)(p); return text(p) } },
  { name: 'mo-hist-graph', path: '/v/examplegarden/history/', settle: 2200, act: async p => { await open(/Karma graph/)(p); return p.evaluate(() => document.querySelector('.karma-graph, .graph')?.innerText.replace(/\n+/g, ' | ').slice(0, 500)) } },
  { name: 'mo-hist-date', path: '/v/examplegarden/history/', settle: 2200, act: async p => { await open(/^Dates/)(p); return text(p) } },
  { name: 'mo-hist-help', path: '/v/examplegarden/history/', settle: 2200, act: async p => { await p.locator('.karma button').first().click(); await p.waitForTimeout(400); return text(p) } },
  { name: 'mo-hist-graph-P', phone: true, path: '/v/examplegarden/history/', settle: 2200, act: async p => { await open(/Karma graph/)(p) } },
]
