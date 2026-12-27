// One's own page while Reddit has suspended the account (0.0.6.8), beside the box for a likely shadowban
const hidden = new Date(new Date().getFullYear(), 11, 27, 9).getTime()
const v = { extVersion: '0.0.6.8', ext: 'running', hidden }, laptop = { ...v, size: { width: 1120, height: 620 }, scale: 2 }
const path = '/y/sample_reader/'
export default [
  { name: 'suspended-dark-L', path, v: { ...laptop, suspended: true } },
  { name: 'suspended-light-L', path, v: { ...laptop, suspended: true, theme: 'light' } },
  { name: 'suspended-dark-P', path, v: { ...v, suspended: true }, phone: true },
  { name: 'shadowban-dark-L', path, v: laptop },
]
