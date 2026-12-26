const f = () => { const wide = [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > 391).map(e => e.tagName + '.' + String(e.className.baseVal ?? e.className).slice(0, 40) + ' ' + Math.round(e.getBoundingClientRect().right)); return { inner: innerWidth + 'x' + innerHeight, vv: Math.round(visualViewport.width) + 'x' + Math.round(visualViewport.height) + ' @' + visualViewport.scale, client: document.documentElement.clientWidth, scrollW: document.documentElement.scrollWidth, wide: wide.slice(0, 14) } }
export default [
  { name: 'one-0-Pw', phone: true, path: '/?i=0#say', data: f },
  { name: 'one-7-Pw', phone: true, path: '/?i=7#say', data: f },
  { name: 'say-Pw', phone: true, path: '/#say', data: f },
  { name: 'home-Pw', phone: true, path: '/', data: f },
]
