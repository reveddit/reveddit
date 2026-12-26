const U = '/y/sample_reader/'
export default [
  { name: 'd-none-L', path: U, v: { ext: 'none' }, settle: 2500, full: true },
  { name: 'd-none-P', path: U, phone: true, v: { ext: 'none' }, settle: 2500, full: true },
  { name: 'd-off-L', path: U, v: { ext: 'not-running' }, settle: 3500, full: true },
  { name: 'd-refused', path: U, v: { bridge: 'rate_limited' }, settle: 2500 },
  { name: 'd-loading', path: U, v: { slow: 6000 }, settle: 700 },
]
