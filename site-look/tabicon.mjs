// does the browser get the icons, and as pictures?
import { visitor, closeAll } from './harness.mjs'
const x = await visitor({ ext: 'none', theme: 'dark', size: { width: 900, height: 500 } }); await x.go('/', { settle: 800 })
console.log(await x.page.evaluate(async () => { const out = []; for (const l of document.querySelectorAll('link[rel*=icon]')) { const r = await fetch(l.href), b = await r.blob(), i = await createImageBitmap(b).catch(e => ({ width: 'NOT A PICTURE' })); out.push([l.rel, l.getAttribute('href'), l.sizes.value, r.status, i.width].join(' ')) } return out.join('\n') })); await closeAll()
