// Offline reveddit.com: the scratch build of 687fdd8 under https://www.reveddit.com,
// with made-up answers for reddit.com and api.reveddit.com. Every other host is refused
// and logged, and the browser itself has no way out (dead proxy, no DNS).
import { createRequire } from 'module'
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'fs'
import { join, extname } from 'path'
import * as D from './data.mjs'

const require = createRequire(import.meta.url)
export const { chromium, webkit } = require('playwright')

export const ROOT = process.env.SITE_AUDIT_ROOT || decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '')
const DIST = join(ROOT, 'site/dist')
const ORIGIN = 'https://www.reveddit.com'
const EXT_ID = 'ickfhlplfbipnfahjbeongebnmojbnhm'
const STATIC_SAY = readFileSync(join(ROOT, 'site/src/data/what-people-say.json'), 'utf8')

export const UA = {
  chrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0',
  firefox: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:154.0) Gecko/20100101 Firefox/154.0',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36',
  androidfx: 'Mozilla/5.0 (Android 15; Mobile; rv:154.0) Gecko/154.0 Firefox/154.0',
}
const PHONE = new Set(['iphone', 'android', 'androidfx'])

// The site's own headers, from the built _headers file (the /* block)
const siteHeaders = () => {
  const out = {}
  let on = false
  for (const line of readFileSync(join(DIST, '_headers'), 'utf8').split('\n')) {
    if (!line.startsWith(' ')) on = line.trim() === '/*'
    else if (on) {
      const i = line.indexOf(':')
      out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim()
    }
  }
  return out
}
const HEADERS = siteHeaders()
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.ico': 'image/x-icon', '.txt': 'text/plain', '.webp': 'image/webp', '.mp4': 'video/mp4' }

// ---- made-up Reddit -------------------------------------------------------
// Answers a Reddit path as {status, data}. own: read through the visitor's own login (the bridge)
const NAMES = {
  gone: 'gone_account_test', // listing and about 404, name taken
  never: 'never_made_test', // name free
  suspended: 'suspended_test',
  empty: 'quiet_account_test', // exists, no items
}
export { NAMES }
const reddit = (url, own) => {
  const u = new URL(url)
  const p = u.pathname.replace(/\/?\.json$/, '').replace(/\/$/, '')
  const q = u.searchParams
  let m
  if (p === '/api/info') {
    const ids = (q.get('id') || '').split(',').filter(Boolean)
    const items = ids.filter(full => !full.includes('zzzzz')).map((full, i) => {
      if (full === 't3_1a2b3c') return D.post(0, { id: '1a2b3c', name: 't3_1a2b3c' })
      if (full === 't3_' + D.THREAD) return D.threadPost()
      const id = full.slice(3)
      const tc = D.threadComments().find(c => c.id === id)
      if (tc) return tc
      if (id.startsWith('pmlp')) return D.post(+id.slice(4), { id, name: full, title: 'A made-up removed post ' + (+id.slice(4) + 1), subreddit: 'examplelogs', permalink: '/r/examplelogs/comments/' + id + '/a_made_up_post/', removed_by_category: 'moderator', is_robot_indexable: false, author: 'allotment_test' })
      if (id.startsWith('pmlc')) return D.comment(+id.slice(4), { id, name: full, subreddit: 'examplelogs', author: '[deleted]', body: '[removed]', body_html: '&lt;div class="md"&gt;&lt;p&gt;[removed]&lt;/p&gt;&lt;/div&gt;', link_id: 't3_pmlp' + id.slice(4), permalink: '/r/examplelogs/comments/pmlp' + id.slice(4) + '/a_made_up_post/' + id + '/' })
      return full.startsWith('t1_') ? D.comment(i, { id, name: full, author: 'potting_shed_test' }) : D.post(i, { id, name: full })
    })
    return { status: 200, data: D.listing('any', items) }
  }
  if (p === '/api/username_available') return { status: 200, data: q.get('user') === NAMES.never }
  if (p === '/api/user_data_by_account_ids') return { status: 200, data: {} }
  if (p === '/api/morechildren') return { status: 200, data: { json: { data: { things: [] } } } }
  if ((m = p.match(/^\/user\/([^/]+)\/moderated_subreddits$/))) return { status: 200, data: { kind: 'ModeratedList', data: [] } }
  if ((m = p.match(/^\/user\/([^/]+)\/about$/))) {
    if ([NAMES.gone, NAMES.never].includes(m[1])) return { status: 404, data: { message: 'Not Found', error: 404 } }
    if (m[1] === NAMES.suspended) return { status: 200, data: { kind: 't2', data: { name: m[1], is_suspended: true } } }
    return { status: 200, data: D.userAbout(m[1]) }
  }
  if ((m = p.match(/^\/user\/([^/]+)(?:\/([^/]+))?$/))) {
    if ([NAMES.gone, NAMES.never].includes(m[1])) return { status: 404, data: { message: 'Not Found', error: 404 } }
    if (m[1] === NAMES.suspended) return { status: 403, data: { message: 'Forbidden', error: 403 } }
    if (m[1] === NAMES.empty) return { status: 200, data: D.listing('any', []) }
    if (m[1] === 'long_history_test') {
      const n = +(q.get('after') || 't1_page0').slice(-1)
      const items = D.userItems(m[1], false).map(i => ({ ...i, id: i.id + 'p' + n, name: i.name + 'p' + n, created_utc: i.created_utc - n * 6 * 86400 }))
      return { status: 200, data: D.listing('any', items, n < 2 ? 't1_page' + (n + 1) : null) }
    }
    let items = D.userItems(m[1], own && m[1] === D.ME)
    if (m[2] === 'comments') items = items.filter(i => i.name.startsWith('t1_'))
    if (m[2] === 'submitted') items = items.filter(i => i.name.startsWith('t3_'))
    if (m[2] === 'gilded') items = []
    return { status: 200, data: D.listing('any', items) }
  }
  if ((m = p.match(/\/duplicates\/([^/]+)/))) return { status: 200, data: [D.listing('t3', [D.threadPost()]), D.listing('t3', D.subPosts('allotments').slice(0, 3))] }
  // the random lookup reads a thread of r/all
  if (/^\/r\/all\/comments\//.test(p)) return { status: 200, data: [D.listing('t3', [D.threadPost()]), D.listing('t1', D.threadComments())] }
  if ((m = p.match(/\/comments\/([^/]+)/))) {
    if (m[1] !== D.THREAD) {
      // one reply in its thread, with the comment it replies to: every third of those was removed
      const id = q.get('comment')
      const n = id ? parseInt(id.slice(3), 36) - 1000 : -1
      if (n < 0 || n % 10 === 4) return { status: 404, data: { message: 'Not Found', error: 404 } }
      const reply = D.comment(n), parent = D.comment(n + 4000, { id: reply.parent_id.slice(3), name: reply.parent_id, parent_id: reply.link_id, author: n % 3 ? 'compost_test' : '[deleted]', body: n % 3 ? 'A made-up question.' : '[removed]' })
      return { status: 200, data: [D.listing('t3', [D.post(n % 5)]), D.listing('t1', [parent, reply])] }
    }
    let cs = D.threadComments()
    const want = q.get('comment')
    if (want) cs = cs.filter(c => c.id === want)
    return { status: 200, data: [D.listing('t3', [D.threadPost()]), D.listing('t1', cs)] }
  }
  if ((m = p.match(/^\/r\/([^/]+)\/about$/))) {
    if (m[1] === 'privatetest') return { status: 403, data: { reason: 'private', message: 'Forbidden', error: 403 } }
    if (m[1] === 'bannedtest') return { status: 404, data: { reason: 'banned', message: 'Not Found', error: 404 } }
    if (m[1] === 'quarantinedtest') return { status: 403, data: { reason: 'quarantined', message: 'Forbidden', error: 403, quarantine_message: 'x' } }
    if (m[1] === 'nosuchsubtest') return { status: 404, data: { message: 'Not Found', error: 404 } }
    return { status: 200, data: D.subAbout(m[1]) }
  }
  if ((m = p.match(/^\/r\/([^/]+)\/about\/(log|spam)$/))) {
    // a community that publishes its log through u/publicmodlogs
    if (m[1] !== 'examplelogs' || m[2] === 'spam' || !/^remove/.test(q.get('type') || '')) return { status: 200, data: D.listing('any', []) }
    const link = q.get('type') === 'removelink'
    const acts = Array.from({ length: 6 }, (_, i) => {
      const id = (link ? 'pmlp' : 'pmlc') + i, post = link ? id : 'pmlp' + i
      return { kind: 'modaction', data: { id: 'ModAction_zz' + (link ? 'p' : 'c') + i, action: q.get('type'), mod: i % 2 ? 'AutoModerator' : 'example_mod', mod_id36: 'zz' + i, details: i % 2 ? 'made-up rule' : 'remove', description: null, created_utc: D.nowUtc - (i + 1) * 9 * 3600, subreddit: 'examplelogs', sr_id36: '9zzzy', subreddit_name_prefixed: 'r/examplelogs', target_author: 'allotment_test', target_title: link ? 'A made-up removed post ' + (i + 1) : null, target_body: link ? '' : 'A made-up removed comment ' + (i + 1), target_fullname: (link ? 't3_' : 't1_') + id, target_permalink: '/r/examplelogs/comments/' + post + '/a_made_up_post/' + (link ? '' : id + '/') } }
    })
    return { status: 200, data: { kind: 'Listing', data: { after: null, before: null, dist: acts.length, modhash: '', children: acts } } }
  }
  if ((m = p.match(/^\/r\/([^/]+)\/(new|hot|top|controversial)$/))) {
    if (['privatetest'].includes(m[1])) return { status: 403, data: { reason: 'private', message: 'Forbidden', error: 403 } }
    if (['bannedtest', 'nosuchsubtest'].includes(m[1])) return { status: 404, data: { reason: 'banned', message: 'Not Found', error: 404 } }
    return { status: 200, data: D.listing('t3', D.subPosts(m[1])) }
  }
  if ((m = p.match(/^\/r\/([^/]+)\/comments$/))) return { status: 200, data: D.listing('t1', D.threadComments()) }
  if (p === '/search') return { status: 200, data: D.listing('t3', []) }
  return { status: 404, data: { message: 'Not Found', error: 404 } }
}

// ---- made-up api.reveddit.com ---------------------------------------------
const apiAnswer = u => {
  const p = u.pathname.replace(/^\/(short|long)/, '')
  const now = D.nowUtc
  if (p.startsWith('/archive-times')) return { comment: 1781600000, submission: 1781600000, updated: 1781600000, last_checked: now - 60, beta_comment: 1781600000, created_utc_of_most_recent_overwrite: 1700000000 }
  if (p.startsWith('/modlogs-subreddits')) return { examplelogs: { pml: true } }
  if (p.startsWith('/moderators')) return { data: { children: [{ name: 'garden_mod_test' }, { name: 'AutoModerator' }] } }
  if (p.startsWith('/thread-comments')) return D.archivedThread()
  if (p.startsWith('/comments-by-id')) return {}
  if (p.startsWith('/wayback-proxy')) return { data: {}, error: '' }
  if (p.startsWith('/aggregations')) return D.aggregations(u.searchParams.get('subreddit'), u.searchParams.get('type'))
  if (p.startsWith('/what-people-say')) return JSON.parse(STATIC_SAY)
  if (p.startsWith('/missing-comments/get')) return { comments: {}, meta: {} }
  if (p.startsWith('/missing-comments/post')) return {}
  return null
}

const TURNSTILE_OK = `window.turnstile={render:function(el,o){setTimeout(function(){o.callback('made-up-token')},250);return 'w1'},execute:function(){},reset:function(){},remove:function(){}};`
const TURNSTILE_STUCK = `window.turnstile={render:function(){return 'w1'},execute:function(){},reset:function(){},remove:function(){}};`

const fontCache = new Map()
const font = url => {
  if (!fontCache.has(url)) fontCache.set(url, fetch(url, { headers: { 'user-agent': UA.chrome } }).then(async r => ({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'text/css', 'access-control-allow-origin': '*' }, body: Buffer.from(await r.arrayBuffer()) })).catch(() => null))
  return fontCache.get(url)
}
const BLOCK_PAGE = `<!doctype html><html><head><title>Blocked</title></head><body>You've been blocked by network security.</body></html>`

// ---- in the page: the extension's side ------------------------------------
const initScript = ({ v, EXT_ID }) => {
  if (window.top !== window) return
  try {
    if (v.theme) localStorage.setItem('reveddit-theme', v.theme)
    if (v.apikey) localStorage.setItem('REVEDDIT_USER_CUSTOM_CLIENT_ID', JSON.stringify('made-up-key'))
    for (const [k, val] of Object.entries(v.storage || {})) if (localStorage.getItem('__seeded_' + k) === null) { localStorage.setItem(k, val); localStorage.setItem('__seeded_' + k, '1') }
  } catch { return }
  const chromium = ['chrome', 'edge', 'android'].includes(v.browser)
  if (chromium && !window.chrome) Object.defineProperty(window, 'chrome', { value: {}, writable: true, configurable: true })
  if (!chromium && window.chrome) { try { Object.defineProperty(window, 'chrome', { value: undefined, writable: true, configurable: true }) } catch {} }
  const version = v.extVersion || '0.0.6.4'
  const answer = async url => {
    if (v.bridge === 'silent') return new Promise(() => {})
    const refusals = ['not_logged_in', 'rate_limited', 'budget_exhausted', 'unsupported_context', 'login_unconfirmed', 'busy']
    if (refusals.includes(v.bridge)) return { ok: false, status: 0, error: v.bridge, ...(v.bridge === 'busy' ? { retryAfterMs: 1500 } : {}) }
    const r = await fetch('/__made_up_bridge__?u=' + encodeURIComponent(url))
    return r.json()
  }
  if (v.ext === 'running') {
    if (!v.noMark) {
      const mark = () => {
        const el = document.documentElement
        if (!el) return false
        el.dataset.revedditExtension = version
        el.dataset.revedditExtensionStore = v.browser === 'edge' ? 'edge' : ['firefox', 'androidfx'].includes(v.browser) ? 'firefox' : 'chrome'
        return true
      }
      if (!mark()) new MutationObserver((_, o) => { if (mark()) o.disconnect() }).observe(document, { childList: true })
    }
    const stamp = () => { localStorage.setItem('hasNotifierExtension', 'true'); localStorage.setItem('notifierExtensionVersion', version) }
    if (chromium && v.browser !== 'edge') {
      window.chrome.runtime = {
        lastError: undefined,
        sendMessage: (id, msg, cb) => {
          if (id !== EXT_ID) return
          if (msg.action === 'version') return setTimeout(() => cb({ version }), 5)
          if (msg.action === 'bridge-fetch') return answer(msg.url).then(cb)
          if (msg.action === 'local-copies') return setTimeout(() => cb({ ok: true, ids: [] }), 5)
          setTimeout(() => cb(undefined), 5)
        },
      }
    } else {
      window.addEventListener('message', e => {
        const d = e.data
        if (e.source !== window || !d) return
        if (d.type === 'reveddit-bridge-request') answer(d.url).then(r => window.postMessage({ type: 'reveddit-bridge-response', id: d.id, ...r }, location.origin))
        if (d.type === 'reveddit-copies-request') window.postMessage({ type: 'reveddit-copies-response', id: d.id, reply: { ok: true, ids: [] } }, location.origin)
      })
    }
    if (document.readyState === 'complete') setTimeout(stamp, 50)
    else window.addEventListener('DOMContentLoaded', () => setTimeout(stamp, 120))
  }
  if (v.ext === 'not-running') {
    if (localStorage.getItem('revedditExtensionLastSeen') === null)
      localStorage.setItem('revedditExtensionLastSeen', JSON.stringify({ version, at: Date.now() - 3 * 864e5, marked: true }))
  }
}

let browsers = {}
export const getBrowser = (engine = 'chromium') => {
  if (engine === 'bfcache') return (browsers[engine] ||= chromium.launch({ headless: true, channel: 'chromium', proxy: { server: 'http://127.0.0.1:9' }, ignoreDefaultArgs: ['--disable-back-forward-cache'], args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking'] }))
  // The promise is kept, not the browser, so visitors opened together share one
  if (!browsers[engine]) {
    const opts = { headless: true, proxy: { server: 'http://127.0.0.1:9' } }
    browsers[engine] = engine === 'webkit' ? webkit.launch(opts) : chromium.launch({ ...opts, args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking'] })
  }
  return browsers[engine]
}
export const closeAll = async () => { for (const b of Object.values(browsers)) await (await b).close(); browsers = {} }

// v: {browser, ext, jsonp, bridge, apikey, theme, size, scheme, turnstile, api, storage, extVersion}
// a new window's first request has no frame yet
const frameOf = req => { try { return req.frame() } catch { return null } }

export const visitor = async (v, engine) => {
  v = { browser: 'chrome', ext: 'none', jsonp: 'blocked', bridge: 'ok', turnstile: 'ok', api: 'ok', ...v }
  const phone = PHONE.has(v.browser)
  const size = v.size || (phone ? { width: 390, height: 844 } : { width: 1280, height: 800 })
  const b = await getBrowser(engine || (['safari', 'iphone'].includes(v.browser) ? 'webkit' : 'chromium'))
  const ctx = await b.newContext({
    userAgent: UA[v.browser], viewport: size, deviceScaleFactor: v.scale || 1, serviceWorkers: 'block',
    colorScheme: v.scheme || 'dark', ...(phone ? { hasTouch: true, isMobile: b.browserType().name() === 'chromium' || undefined } : {}),
    locale: 'en-US', timezoneId: 'America/New_York',
  })
  const log = { refused: [], reddit: [], api: [], pageLoads: [], console: [], errors: [], popups: [] }
  await ctx.addInitScript(initScript, { v, EXT_ID })
  await ctx.route('**/*', async route => {
    const req = route.request()
    const u = new URL(req.url())
    if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
    if (u.origin === ORIGIN) {
      if (u.pathname === '/__made_up_bridge__') {
        const target = u.searchParams.get('u')
        log.reddit.push('bridge ' + target)
        if (v.slow && /\/user\/[^/]+\/(\.json|overview|$)|\/user\/[^/]+\.json/.test(target)) await new Promise(r => setTimeout(r, v.slow))
        if (v.bridge === 'blocked') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, status: 403, data: null }) })
        const r = reddit(target, true)
        // The bridge passes Reddit's JSON on for any answer; it says ok only for 2xx
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r.status === 200 ? { ok: true, status: 200, data: r.data } : { ok: false, status: r.status, data: r.data?.reason === 'private' ? r.data : null }) })
      }
      if (req.isNavigationRequest() && (!frameOf(req) || frameOf(req) === frameOf(req).page().mainFrame())) log.pageLoads.push(u.pathname + u.search + u.hash)
      let file = join(DIST, decodeURIComponent(u.pathname))
      if (!existsSync(file) || statSync(file).isDirectory()) {
        if (/^\/(x-files\/|service-worker\.js|workbox-)/.test(u.pathname)) return route.fulfill({ status: 404, headers: HEADERS, contentType: 'text/html', body: readFileSync(join(DIST, '404.html')) })
        file = join(DIST, 'index.html')
      }
      return route.fulfill({ status: 200, headers: { ...HEADERS, 'content-type': TYPES[extname(file)] || 'application/octet-stream' }, body: readFileSync(file) })
    }
    if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
      const f = await font(req.url())
      return f ? route.fulfill(f) : route.abort()
    }
    if (u.host === 'www.reddit.com') {
      const cb = u.searchParams.get('jsonp')
      if (u.pathname === '/api/v1/access_token') {
        log.reddit.push('key mint')
        const cors = { 'access-control-allow-origin': ORIGIN, 'access-control-allow-headers': '*' }
        if (v.apikey === 'refused') return route.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"message":"Unauthorized","error":401}' })
        return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ access_token: 'made-up', token_type: 'bearer', device_id: 'x', expires_in: 86400, scope: '*' }) })
      }
      if (cb) {
        log.reddit.push('jsonp ' + u.pathname + ' -> ' + v.jsonp)
        if (v.jsonp === 'hang') return // never answered: the site's 20 s timeout
        if (v.jsonp === 'blocked') return route.fulfill({ status: 403, contentType: 'text/html', body: BLOCK_PAGE })
        if (v.slowJsonp && !/about/.test(u.pathname)) await new Promise(r => setTimeout(r, v.slowJsonp))
        const r = reddit(req.url(), false)
        if (r.status !== 200) return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.data) })
        return route.fulfill({ status: 200, contentType: 'text/javascript', body: `/**/${cb}(${JSON.stringify(r.data)})` })
      }
      log.reddit.push('page ' + u.pathname)
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>reddit (stub)</title>reddit stub' })
    }
    if (u.host === 'oauth.reddit.com') {
      log.reddit.push('oauth ' + u.pathname)
      const cors = { 'access-control-allow-origin': ORIGIN, 'access-control-allow-headers': '*', 'access-control-expose-headers': 'x-ratelimit-remaining,x-ratelimit-used,x-ratelimit-reset', 'x-ratelimit-remaining': '95', 'x-ratelimit-used': '5', 'x-ratelimit-reset': '500' }
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { ...cors, 'access-control-allow-methods': '*' } })
      const r = reddit(req.url(), false)
      return route.fulfill({ status: r.status, headers: cors, contentType: 'application/json', body: JSON.stringify(r.data) })
    }
    if (u.host === 'api.reveddit.com') {
      log.api.push(u.pathname + u.search)
      if (v.api === 'down') return route.abort()
      const a = apiAnswer(u)
      return route.fulfill({ status: a === null ? 404 : 200, headers: { 'access-control-allow-origin': ORIGIN }, contentType: 'application/json', body: JSON.stringify(a) })
    }
    if (u.host === 'challenges.cloudflare.com' && v.turnstile !== 'blocked')
      return route.fulfill({ status: 200, contentType: 'text/javascript', body: v.turnstile === 'stuck' ? TURNSTILE_STUCK : TURNSTILE_OK })
    log.refused.push(u.host + u.pathname)
    if (req.isNavigationRequest()) return route.fulfill({ status: 200, contentType: 'text/html', body: `<title>stub ${u.host}</title>stub for ${u.host}` })
    return route.abort()
  })
  const page = await ctx.newPage()
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) log.console.push(m.type() + ': ' + m.text().slice(0, 300)) })
  page.on('pageerror', e => log.errors.push(String(e).slice(0, 300)))
  ctx.on('page', p => { if (p !== page) log.popups.push(p.url()) })
  const go = async (path, { settle = 1500, wait } = {}) => {
    await page.goto(ORIGIN + path, { waitUntil: 'load' })
    if (wait) await page.waitForFunction(wait, null, { timeout: 45000 }).catch(() => log.errors.push('wait timed out: ' + wait))
    await page.waitForTimeout(settle)
  }
  return { page, ctx, log, v, go, close: () => ctx.close() }
}

export const text = page => page.evaluate(() => document.body.innerText)
export const save = (name, body) => { const f = join(ROOT, 'out', name); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, body); return f }
