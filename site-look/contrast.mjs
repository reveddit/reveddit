// node contrast.mjs path[,path] [ext]  -> text that is too faint on what is behind it, in both themes, laptop and phone
import { visitor, closeAll } from './harness.mjs'
const [paths, ext = 'running'] = process.argv.slice(2)
const look = () => {
  const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(srgb') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1] }
  const over = (a, b) => { const k = a[3]; return [0, 1, 2].map(i => a[i] * k + b[i] * (1 - k)).concat(1) }
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) }
  const bg = e => { const l = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none' && /gradient|url/.test(s.backgroundImage) && x !== document.documentElement) return null; const c = rgb(s.backgroundColor); if (c[3]) l.push(c); if (c[3] === 1) break } return l.reverse().reduce((a, c) => over(c, a), rgb(getComputedStyle(document.documentElement).backgroundColor)[3] ? rgb(getComputedStyle(document.documentElement).backgroundColor) : [255, 255, 255, 1]) }
  const fade = e => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o }
  const out = new Map(); let n = 0
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let t; (t = w.nextNode());) {
    const e = t.parentElement, text = t.data.trim(); if (!text || !e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('[aria-hidden=true]') || s.clipPath !== 'none' || (r.width < 3 && r.height < 3)) continue
    const b = bg(e); if (!b) continue; n++
    const c = rgb(s.color); c[3] *= fade(e); const f = over(c, b), a = lum(f), z = lum(b), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05)
    const px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700), dis = e.closest(':disabled, [aria-disabled=true]')
    if (k < (big ? 3 : 4.5) && !dis) { const key = `${k.toFixed(2)} ${e.tagName.toLowerCase()}.${String(e.className).slice(0, 30)} ${s.color} on ${b.slice(0, 3).map(Math.round)}`; if (!out.has(key)) out.set(key, text.slice(0, 40)) }
  }
  return { n, bad: [...out] }
}
const jobs = []
for (const p of paths.split(',')) for (const theme of ['dark', 'light']) for (const [w, h] of [[1200, 800], [390, 844]]) jobs.push([p, theme, w, h])
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift());) { const [p, theme, w, h] = j, x = await visitor({ ext, extVersion: '0.0.6.5', theme, size: { width: w, height: h } })
  try { await x.go(p, { settle: 1500 }); const r = await x.page.evaluate(look); console.log(p, theme, w, r.n + ' texts', r.bad.length ? '\n   ' + r.bad.map(([k, t]) => k + '  "' + t + '"').join('\n   ') : 'fine') } catch (e) { console.log(p, theme, w, 'FAILED', String(e).slice(0, 200)) } await x.close() } }))
await closeAll()
