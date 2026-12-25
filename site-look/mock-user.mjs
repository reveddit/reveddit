import { shoot, PICKED } from '../r3/lib.mjs'
const F = PICKED + '&hid=b&foot=b&line=a&par=a'
const L = { w: 1440, h: 900 }, P = { w: 390, h: 844, scale: 2 }
await shoot([
  { name: 'm-user-L', x: F + '&page=user', ...L },
  { name: 'm-user-P', x: F + '&page=user', ...P },
  { name: 'm-thread-L', x: F + '&page=thread', ...L, full: true },
  { name: 'm-thread-P', x: F + '&page=thread', ...P, full: true },
  { name: 'm-home-L', x: F + '&page=home', ...L, full: true },
  { name: 'm-home-P', x: F + '&page=home', ...P, full: true },
  { name: 'm-faq-L', x: F + '&page=faq', ...L },
  { name: 'm-faq-P', x: F + '&page=faq', ...P },
  { name: 'm-changed-L', x: F + '&page=changed', ...L, full: true },
  { name: 'm-history-L', x: F + '&page=history', ...L },
  { name: 'm-hidden-L', x: F + '&page=user&state=hidden', ...L },
  { name: 'm-nolog-L', x: F + '&page=user&state=nolog', ...L },
], process.argv[2])
process.exit(0)
