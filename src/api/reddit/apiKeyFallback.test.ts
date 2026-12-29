import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// A visitor who entered their own Reddit API key in Settings, once Reddit
// stops accepting it (unregistered Data API apps start losing access on
// 2027-01-12). The refusal can show three ways:
// - the token request is refused. Reddit leaves CORS headers off that error,
//   so the page sees a rejected fetch, or it reads an answer with no token.
// - a token is issued, then oauth.reddit.com answers reads with a 401 or 403
//   the page can read.
// - a token is issued, then reads fail as network errors because the refusal
//   has no CORS headers: "Failed to fetch" (Chrome), "NetworkError when
//   attempting to fetch resource." (Firefox), "Load failed" (Safari).
// Every read must then get what a visitor without a key gets, from the public
// transports. After a refusal Reddit makes plain (the token request, a 401, or
// a 403 the key check confirms) the rest of the visit stays there. A network
// error can also be an offline moment, so it only rests the key: for a minute
// at first, doubling while the key keeps failing, up to ten, and ending when
// the key answers. Reddit is a fake: the token request and oauth.reddit.com
// answer window.fetch, JSONP on www.reddit.com answers through a fake frame,
// and the extension's bridge is a mock that fetches www.reddit.com.

// utils pulls in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('api/reveddit', () => ({
  getModerators: async () => ({}),
  getUmodlogsPosts: async () => ({}),
  getUmodlogsComments: async () => ({}),
  getMissingComments: async () => ({ comments: {} }),
}))

const bridge = vi.hoisted(() => ({
  // whether the extension is there
  supported: true,
  answer: (_url: string): any => undefined,
  // the status Reddit refuses a read with, which the extension passes on
  refusal: (_url: string): number => 403,
  // whether it says that Reddit's web page of the same thing is gone too
  gone: (_url: string): boolean => false,
  // whether its answer comes from Reddit's web page
  fromPages: (_url: string): boolean => false,
  urls: [] as string[],
  // what it says of whose user page this is (ownPage.ts)
  whose: null as any,
  // the reads that ask for the visitor's own list
  asOwner: [] as string[],
}))
vi.mock('./bridge', () => ({
  askExtension: async () => (bridge.supported ? bridge.whose : null),
  endBridgePause: () => {},
  bridgeFetch: async (url: string, { asOwner = false } = {}) => {
    bridge.urls.push(url)
    if (asOwner) {
      bridge.asOwner.push(url)
    }
    if (!bridge.supported) {
      throw new Error('bridge unavailable')
    }
    const data = bridge.answer(url)
    if (data === undefined) {
      const status = bridge.refusal(url)
      throw Object.assign(new Error(`bridge refused: ${status}`), {
        status,
        gone: bridge.gone(url),
        fromPages: bridge.fromPages(url),
        outcome: `refused (${status})`,
      })
    }
    return {
      ok: true,
      status: 200,
      json: async () => data,
      headers: { get: () => null },
      fromPages: bridge.fromPages(url),
    }
  },
  extensionSupportsBridge: () => bridge.supported,
}))

const KEY = 'a-personal-key'
const TOKEN = 'token-for-the-key'
const MINT = 'https://www.reddit.com/api/v1/access_token'
const OAUTH = 'https://oauth.reddit.com/'
const WWW = 'https://www.reddit.com/'
const KEY_CHECK = OAUTH + 'api/info?id=t3_1a2b3c'

const respond = (
  status: number,
  body: any,
  headers: Record<string, string> = {}
) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
  headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
})

const thing = (fullname: string, extra: Record<string, any> = {}) => {
  const [kind, id] = fullname.split('_')
  const common = {
    id,
    name: fullname,
    author: 'someone',
    author_fullname: 't2_a',
    subreddit: 'sub',
    created_utc: 1765000000,
  }
  return kind === 't1'
    ? {
        kind,
        data: {
          ...common,
          body: 'words',
          link_id: 't3_p1',
          parent_id: 't3_p1',
          permalink: `/r/sub/comments/p1/a_title/${id}/`,
          ...extra,
        },
      }
    : {
        kind,
        data: {
          ...common,
          title: 'a title',
          url: `https://example.com/${id}`,
          domain: 'example.com',
          num_comments: 1,
          stickied: false,
          permalink: `/r/sub/comments/${id}/a_title/`,
          ...extra,
        },
      }
}
const listing = (children: any[]) => ({
  kind: 'Listing',
  data: { after: null, children },
})

// Accounts Reddit stopped showing during a test: shadowbanned or deleted since
// the visitor last opened them, or answers that failed for a while. Reads of
// them fail.
const GONE = new Set<string>()

// What reddit serves for a read, on either host: undefined when it refuses
// (a suspended account's listing, a private subreddit)
const content = (url: string): any => {
  const u = new URL(url)
  const path = u.pathname.replace(/\.json$/, '').replace(/\/$/, '')
  const parts = path.split('/').filter(Boolean)
  if (path === '/api/info') {
    if (u.searchParams.get('url')) {
      return listing([thing('t3_pu')])
    }
    const ids = (u.searchParams.get('id') || '').split(',').filter(Boolean)
    return listing(ids.map(id => thing(id)))
  }
  if (path === '/search') {
    return listing([thing('t3_ps')])
  }
  if (path === '/api/user_data_by_account_ids') {
    return {
      t2_a: {
        name: 'someone',
        link_karma: 1,
        comment_karma: 2,
        created_utc: 1500000000,
      },
    }
  }
  if (path === '/api/username_available') {
    return false
  }
  if (
    parts[0] === 'comments' ||
    (parts[0] === 'r' && parts[2] === 'comments')
  ) {
    const id = parts[0] === 'comments' ? parts[1] : parts[3]
    return [listing([thing('t3_' + id)]), listing([thing('t1_c1')])]
  }
  if (parts[0] === 'user') {
    const [, user, what] = parts
    if (user.startsWith('suspended') || GONE.has(user)) {
      return undefined
    }
    if (what === 'about') {
      return { kind: 't2', data: { name: user } }
    }
    if (what === 'moderated_subreddits') {
      return { kind: 'ModeratedList', data: [{ sr: 'sub' }] }
    }
    return listing([thing('t1_c1')])
  }
  if (parts[0] === 'r') {
    const [, sub, what, more] = parts
    if (sub === 'private') {
      return undefined
    }
    if (what === 'about' && more === 'log') {
      return listing([
        {
          kind: 'modaction',
          data: {
            action: 'removecomment',
            mod: 'amod',
            target_fullname: 't1_c2',
            target_permalink: '/r/sub/comments/p1/a_title/c2/',
            created_utc: 1765000100,
          },
        },
      ])
    }
    if (what === 'about' && more === 'spam') {
      return listing([])
    }
    if (what === 'about') {
      return {
        kind: 't5',
        data: { display_name: sub, over18: false, quarantine: false },
      }
    }
    if (what === 'hot') {
      return listing([thing('t3_p1', { stickied: true }), thing('t3_p2')])
    }
    return listing([thing('t3_p1'), thing('t3_p2')])
  }
  return undefined
}

// Reddit's JSONP support can't serve these (script error every time)
const NOT_JSONP =
  /moderated_subreddits|about\/(log|spam)|user_data_by_account_ids|username_available/

// oauth.reddit.com with a working key: the same content, with its own answers
// for what it refuses
const oauthAnswer = (url: string) => {
  const ratelimit = {
    'x-ratelimit-reset': '300',
    'x-ratelimit-remaining': '90',
    'x-ratelimit-used': '10',
  }
  if (url === OAUTH) {
    return respond(200, listing([thing('t3_p1')]), ratelimit)
  }
  const path = new URL(url).pathname
  if (path.startsWith('/user/suspended')) {
    return respond(403, { message: 'Forbidden', error: 403 })
  }
  if (GONE.has(path.split('/')[2])) {
    return respond(404, { message: 'Not Found', error: 404 })
  }
  if (path.startsWith('/user/ratelimited/')) {
    return respond(
      429,
      { message: 'Too Many Requests', error: 429 },
      { ...ratelimit, 'x-ratelimit-remaining': '0' }
    )
  }
  if (path.startsWith('/r/private/')) {
    return respond(403, { reason: 'private', message: 'Forbidden', error: 403 })
  }
  return respond(200, content(url))
}

type Refusal = {
  // how the token request is refused
  mint?: 'network error' | 'no token'
  // how oauth.reddit.com refuses reads: a status the page can read, or what
  // fetch rejects with
  reads?: number | Error
  // headers on a readable refusal
  headers?: Record<string, string>
}

const load = async ({
  key = KEY as string | null,
  refusal = {} as Refusal,
  // whether the extension is there, and whether reddit serves JSONP
  extension = true,
  jsonp = true,
  // how long JSONP takes to answer a URL; the page gives up after 20 s
  jsonpDelay = (_url: string): number => 0,
  // what the browser keeps in localStorage: an earlier load's, to open the
  // site again in the same browser
  store = new Map<string, string>(),
} = {}) => {
  vi.resetModules()
  if (key) {
    store.set('REVEDDIT_USER_CUSTOM_CLIENT_ID', JSON.stringify(key))
  }
  // the subreddits with public moderator logs, as api.reveddit.com listed
  // them a moment ago
  store.set(
    'modlogs-subreddits',
    JSON.stringify({
      data: { sub: { pml: true } },
      updated: Math.floor(Date.now() / 1000),
    })
  )
  const sent = {
    mint: 0,
    oauth: [] as string[],
    oauthWithoutToken: [] as string[],
    jsonp: [] as string[],
  }
  bridge.urls = []
  bridge.supported = extension
  bridge.answer = url => content(url)
  // 404 for an account that's gone, as Reddit answers it
  bridge.refusal = url =>
    GONE.has(url.split('/user/')[1]?.split('/')[0]) ? 404 : 403
  bridge.gone = () => false
  bridge.fromPages = () => false
  bridge.whose = null
  bridge.asOwner = []
  // which oauth.reddit.com requests fail as network errors: offline, or an
  // answer without CORS headers
  const net = { fails: (_url: string) => false }
  const listeners: Array<(e: any) => void> = []
  const dispatch = (source: any, data: any) =>
    listeners.forEach(fn => fn({ source, data }))
  const frame: any = {
    postMessage: (msg: any) => {
      sent.jsonp.push(msg.url)
      const data =
        !jsonp || NOT_JSONP.test(msg.url) ? undefined : content(msg.url)
      setTimeout(
        () =>
          dispatch(
            frame,
            data === undefined
              ? {
                  type: 'jsonp-response',
                  id: msg.id,
                  ok: false,
                  error: 'script error',
                }
              : { type: 'jsonp-response', id: msg.id, ok: true, data }
          ),
        jsonpDelay(msg.url)
      )
    },
  }
  const fetch = vi.fn(async (url: string, init: any = {}) => {
    if (url === MINT) {
      sent.mint++
      if (refusal.mint === 'network error') {
        throw new TypeError('Failed to fetch')
      }
      if (refusal.mint === 'no token') {
        return respond(401, { message: 'Unauthorized', error: 401 })
      }
      return respond(200, {
        access_token: TOKEN,
        token_type: 'bearer',
        expires_in: 86400,
        scope: '*',
      })
    }
    if (url.startsWith(OAUTH)) {
      sent.oauth.push(url)
      if (init.headers?.Authorization !== `bearer ${TOKEN}`) {
        sent.oauthWithoutToken.push(url)
        throw new TypeError('Failed to fetch')
      }
      if (/fast|slow/.test(url)) {
        // reads on their way together: the slow one comes back after the
        // fast one has been dealt with
        const ms = url.includes('slow') ? 1000 : 100
        await new Promise(resolve => setTimeout(resolve, ms))
      }
      if (net.fails(url) || refusal.reads instanceof Error) {
        throw refusal.reads instanceof Error
          ? refusal.reads
          : new TypeError('Failed to fetch')
      }
      if (refusal.reads) {
        return respond(
          refusal.reads,
          {
            message: {
              401: 'Unauthorized',
              403: 'Forbidden',
              429: 'Too Many Requests',
            }[refusal.reads],
            error: refusal.reads,
          },
          refusal.headers
        )
      }
      return oauthAnswer(url)
    }
    throw new TypeError('Failed to fetch')
  })
  const win: any = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, String(v)),
      removeItem: (k: string) => store.delete(k),
    },
    location: {
      search: '',
      hash: '',
      origin: 'https://www.reveddit.com',
      pathname: '/y/someone/comments/',
    },
    history: { replaceState: () => {} },
    navigator: { userAgent: 'Mozilla/5.0 Firefox/146.0' },
    addEventListener: (type: string, fn: any) => {
      if (type === 'message') {
        listeners.push(fn)
      }
    },
    btoa: (s: string) => globalThis.btoa(s),
    fetch,
  }
  vi.stubGlobal('window', win)
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('navigator', win.navigator)
  vi.stubGlobal('document', {
    createElement: () => ({
      setAttribute: () => {},
      style: {},
      srcdoc: '',
      contentWindow: frame,
    }),
    body: {
      appendChild: () =>
        setTimeout(() => dispatch(frame, { type: 'jsonp-ready' })),
    },
    documentElement: { dataset: {} },
    readyState: 'complete',
  })
  const reddit = await import('./index')
  const status = await import('./status')
  return { reddit, status, sent, win, net, store }
}

// Runs the page's timers until the read settles. The vite config parses .ts
// as tsx, so no generic arrow here
async function run<T>(promise: Promise<T>): Promise<T> {
  let done = false
  promise.then(
    () => (done = true),
    () => (done = true)
  )
  for (let i = 0; i < 200 && !done; i++) {
    await vi.advanceTimersByTimeAsync(200)
  }
  return promise
}

// A read's outcome, kept comparable: what it returned, or the error it threw
const outcome = (promise: Promise<any>) =>
  run(promise).then(
    value => ({ value }),
    e => ({ threw: String(e?.message ?? JSON.stringify(e)) })
  )

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  GONE.clear()
})

type Reddit = Awaited<ReturnType<typeof load>>['reddit']

// Every read that can go to oauth.reddit.com
const READS: Array<[string, (reddit: Reddit) => Promise<any>]> = [
  [
    'user page (queryUserPage)',
    r => r.queryUserPage({ user: 'someone', kind: 'comments', sort: 'new' }),
  ],
  ['api/info by id (getItems)', r => r.getItems({ ids: ['t1_c1', 't3_p1'] })],
  ['posts by id (getPosts)', r => r.getPosts({ ids: ['p1', 'p2'] })],
  [
    'posts by URL (getPostsForURLs)',
    r => r.getPostsForURLs(['https://example.com/pu']),
  ],
  [
    'thread (getPostWithComments)',
    r => r.getPostWithComments({ threadID: 'p1' }),
  ],
  ['subreddit about (getSubredditAbout)', r => r.getSubredditAbout('sub')],
  [
    'subreddit listing (querySubredditPage)',
    r => r.querySubredditPage({ subreddit: 'sub', sort: 'new' }),
  ],
  ['search (querySearch)', r => r.querySearch({ urls: ['example.com/a'] })],
  ['author info (getAuthorInfoByName)', r => r.getAuthorInfoByName(['t2_a'])],
  [
    'moderator log, comments (getModlogsComments)',
    r => r.getModlogsComments({ subreddit: 'sub' }),
  ],
  [
    'moderator log, posts (getModlogsPosts)',
    r => r.getModlogsPosts({ subreddit: 'sub', link_id: 'p1' }),
  ],
  ['sticky post (getSticky)', r => r.getSticky('sub', 1)],
  [
    'random commenter (selectRandomCommenter)',
    r => r.selectRandomCommenter({ subreddit: 'sub', id: 'p1' }, 'new', {}),
  ],
  ['username check (usernameAvailable)', r => r.usernameAvailable('someone')],
]

const WAYS: Array<[string, Refusal]> = [
  ['the token request fails as a network error', { mint: 'network error' }],
  ['the token request answers without a token', { mint: 'no token' }],
  ['reads answer 403', { reads: 403 }],
  ['reads answer 404', { reads: 404 }],
  ['reads answer 401', { reads: 401 }],
  [
    'reads fail with "Failed to fetch" (Chrome)',
    { reads: new TypeError('Failed to fetch') },
  ],
  [
    'reads fail with "NetworkError" (Firefox)',
    { reads: new TypeError('NetworkError when attempting to fetch resource.') },
  ],
  [
    'reads fail with "Load failed" (Safari)',
    { reads: new TypeError('Load failed') },
  ],
]

// What a visitor without a key gets for each read
const baselines = new Map<string, any>()
const baseline = async (name: string, read: (r: Reddit) => Promise<any>) => {
  if (!baselines.has(name)) {
    const page = await load({ key: null })
    const result = await outcome(read(page.reddit))
    expect(page.sent.mint).toBe(0)
    expect(page.sent.oauth).toEqual([])
    vi.clearAllTimers()
    baselines.set(name, result)
  }
  return baselines.get(name)
}

describe('a visitor without a key', () => {
  it.each(READS)('%s comes from the public transports', async (name, read) => {
    const result = await baseline(name, read)
    expect(result).toHaveProperty('value')
    expect(result.value ?? null).not.toBeNull()
  })
})

// Reddit's JSONP can't serve these, so they go straight to the extension's
// bridge. A JSONP attempt for one fails, and every read for the next 10
// minutes would then lead with the bridge (jsonpRecentlyBlocked).
describe("what JSONP can't serve", () => {
  const MORE_READS: typeof READS = [
    ["an account's about (getUserAbout)", r => r.getUserAbout('someone')],
    [
      'moderated subreddits (getModeratedSubreddits)',
      r => r.getModeratedSubreddits('someone'),
    ],
    // not its moderated subreddits, though the path ends the same way
    [
      'the overview of u/moderated_subreddits (queryUserPage)',
      r => r.queryUserPage({ user: 'moderated_subreddits', kind: '' }),
    ],
  ]
  const BRIDGE_FIRST: Record<string, string[]> = {
    'author info (getAuthorInfoByName)': ['/api/user_data_by_account_ids.json'],
    'moderator log, comments (getModlogsComments)': [
      '/r/sub/about/spam/.json',
      '/r/sub/about/log/.json',
    ],
    'moderator log, posts (getModlogsPosts)': [
      '/r/sub/about/spam/.json',
      '/r/sub/about/log/.json',
    ],
    'random commenter (selectRandomCommenter)': [
      '/api/user_data_by_account_ids.json',
    ],
    'username check (usernameAvailable)': ['/api/username_available.json'],
    'moderated subreddits (getModeratedSubreddits)': [
      '/user/someone/moderated_subreddits/.json',
    ],
  }

  it.each([...READS, ...MORE_READS])(
    '%s tries JSONP first unless JSONP cannot serve it',
    async (name, read) => {
      const page = await load({ key: null })
      await outcome(read(page.reddit))
      const bridgeFirst = bridge.urls.filter(
        url => !page.sent.jsonp.includes(url)
      )
      expect([
        ...new Set(bridgeFirst.map(url => new URL(url).pathname)),
      ]).toEqual(BRIDGE_FIRST[name] ?? [])
    }
  )

  it('leaves JSONP untried, so the next read still tries it first', async () => {
    const page = await load({ key: null })
    await run(page.reddit.getModeratedSubreddits('someone'))
    await run(page.reddit.getModlogsComments({ subreddit: 'sub' }))
    expect(page.sent.jsonp).toEqual([])
    expect(page.status.getTransportStatus('jsonp')).toBe('untried')
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.jsonp).toEqual([WWW + 'api/info.json?id=t1_c1&raw_json=1'])
    expect(bridge.urls.filter(url => url.includes('api/info'))).toEqual([])
  })

  // The extension refuses a read when Reddit answers it with an error, when
  // it stays busy, or when its monitoring budget is spent
  it.each([
    ['the extension refuses them', true],
    ['the extension is missing', false],
  ])(
    'leaves JSONP untried when %s, so the next read still tries it first',
    async (_why, extension) => {
      const page = await load({ key: null, extension })
      bridge.answer = url => (NOT_JSONP.test(url) ? undefined : content(url))
      await outcome(page.reddit.getModeratedSubreddits('someone'))
      await outcome(page.reddit.getModlogsComments({ subreddit: 'sub' }))
      await outcome(page.reddit.getAuthorInfoByName(['t2_a']))
      await outcome(page.reddit.usernameAvailable('someone'))
      expect(bridge.urls.length).toBeGreaterThan(0)
      expect(page.sent.jsonp).toEqual([])
      expect(page.status.getTransportStatus('jsonp')).toBe('untried')
      await run(page.reddit.getItems({ ids: ['t1_c1'] }))
      expect(page.sent.jsonp).toEqual([
        WWW + 'api/info.json?id=t1_c1&raw_json=1',
      ])
      expect(bridge.urls.filter(url => url.includes('api/info'))).toEqual([])
    }
  )
})

describe('a key Reddit still accepts', () => {
  it('reads oauth.reddit.com, not the public transports', async () => {
    const page = await load()
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c1'] })))
    ).toEqual(['t1_c1'])
    expect(page.sent.oauth).toEqual([OAUTH + 'api/info?id=t1_c1&raw_json=1'])
    expect(page.sent.oauthWithoutToken).toEqual([])
    expect(page.sent.jsonp).toEqual([])
    expect(bridge.urls).toEqual([])
    expect(page.status.getTransportStatus('apikey')).toBe('ok')
  })

  it("keeps a suspended account's 403 as the read's answer, and keeps the key", async () => {
    const page = await load()
    expect(
      await run(
        page.reddit.queryUserPage({ user: 'suspended', kind: 'comments' })
      )
    ).toEqual({ items: [], after: null, message: 'Forbidden', error: 403 })
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth.at(-1)).toBe(OAUTH + 'api/info?id=t1_c1&raw_json=1')
    expect(page.sent.jsonp).toEqual([])
  })

  it("keeps a private subreddit's 403 as the read's answer, and keeps the key", async () => {
    const page = await load()
    expect(await run(page.reddit.getSubredditAbout('private'))).toEqual({
      reason: 'private',
      message: 'Forbidden',
      error: 403,
    })
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth.at(-1)).toBe(OAUTH + 'api/info?id=t1_c1&raw_json=1')
    expect(page.sent.jsonp).toEqual([])
  })

  it('takes a 429 as a rate limit, as before: no key check, and the key stays', async () => {
    const page = await load()
    expect(
      await run(
        page.reddit.queryUserPage({ user: 'ratelimited', kind: 'comments' })
      )
    ).toEqual({
      items: [],
      after: null,
      message: 'Too Many Requests',
      error: 429,
    })
    expect(page.sent.oauth).not.toContain(KEY_CHECK)
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth.at(-1)).toBe(OAUTH + 'api/info?id=t1_c1&raw_json=1')
    expect(page.sent.jsonp).toEqual([])
  })

  it('reads the rate limit headers from oauth.reddit.com', async () => {
    const page = await load()
    expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual({
      reset: 300,
      remaining: 90,
      used: 10,
    })
  })
})

describe.each(WAYS)('when %s', (_way, refusal) => {
  it.each(READS)(
    '%s gets what a visitor without a key gets, and the next read skips oauth.reddit.com',
    async (name, read) => {
      const expected = await baseline(name, read)
      const page = await load({ refusal })
      expect(await outcome(read(page.reddit))).toEqual(expected)
      expect(page.sent.oauthWithoutToken).toEqual([])
      // the next read goes straight to the public transports
      const oauthBefore = page.sent.oauth.length
      const mintsBefore = page.sent.mint
      expect(
        Object.keys(await run(page.reddit.getItems({ ids: ['t1_c9'] })))
      ).toEqual(['t1_c9'])
      expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
      expect(page.sent.mint).toBe(mintsBefore)
    }
  )

  it('leaves the rate limiter a fixed budget, without asking oauth.reddit.com, after a refused read', async () => {
    const page = await load({ refusal })
    await outcome(page.reddit.getItems({ ids: ['t1_c1'] }))
    const oauthBefore = page.sent.oauth.length
    expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual({
      reset: 600,
      used: 0,
      remaining: 100,
    })
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
  })
})

describe('a refused key', () => {
  it('is asked for a token once', async () => {
    const page = await load({ refusal: { mint: 'network error' } })
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    await run(page.reddit.getPostWithComments({ threadID: 'p1' }))
    expect(page.sent.mint).toBe(1)
    expect(page.sent.oauth).toEqual([])
  })

  it("checks once that the key still works after a suspended account's 403", async () => {
    const page = await load()
    await run(
      page.reddit.queryUserPage({ user: 'suspended', kind: 'comments' })
    )
    expect(page.sent.oauth).toEqual([
      OAUTH + 'user/suspended/comments.json?limit=100',
      KEY_CHECK,
    ])
  })

  // Reddit can refuse a key with a 404 too, which reads like a missing account
  it("checks it after a 404 too, and keeps the key's own answer where it works", async () => {
    GONE.add('missing')
    const page = await load({ extension: false, jsonp: false })
    expect(
      await run(
        page.reddit.queryUserPage({ user: 'missing', kind: 'comments' })
      )
    ).toEqual({ items: [], after: null, error: 404, message: 'Not Found' })
    expect(page.sent.oauth).toEqual([
      OAUTH + 'user/missing/comments.json?limit=100',
      KEY_CHECK,
    ])
    expect(page.status.getKeyTrouble()).toBe('')
  })

  it('costs one read and one key check when reads answer 403', async () => {
    const page = await load({ refusal: { reads: 403 } })
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth).toEqual([
      OAUTH + 'api/info?id=t1_c1&raw_json=1',
      KEY_CHECK,
    ])
  })

  it('shares one key check among refusals that arrive together', async () => {
    const page = await load({ refusal: { reads: 403 } })
    await run(page.reddit.getModlogsComments({ subreddit: 'sub' }))
    expect(page.sent.oauth.filter(u => u === KEY_CHECK)).toHaveLength(1)
    expect(page.sent.oauth.filter(u => u !== KEY_CHECK)).toHaveLength(3)
  })

  it('sends no second key check for a 403 that comes back after the key was found refused', async () => {
    const page = await load({ refusal: { reads: 403 } })
    const [fast, slow] = await run(
      Promise.all([
        page.reddit.getItems({ ids: ['t1_fast'] }),
        page.reddit.getItems({ ids: ['t1_slow'] }),
      ])
    )
    expect(Object.keys(fast)).toEqual(['t1_fast'])
    expect(Object.keys(slow)).toEqual(['t1_slow'])
    expect(page.sent.oauth).toEqual([
      OAUTH + 'api/info?id=t1_fast&raw_json=1',
      OAUTH + 'api/info?id=t1_slow&raw_json=1',
      KEY_CHECK,
    ])
  })

  it('costs one read and no key check when reads answer 401', async () => {
    const page = await load({ refusal: { reads: 401 } })
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth).toEqual([OAUTH + 'api/info?id=t1_c1&raw_json=1'])
  })

  it.each([
    [{ mint: 'network error' }, 'token mint failed (unreadable or network)'],
    [{ mint: 'no token' }, 'token mint failed (Unauthorized)'],
    [{ reads: 403 }, 'refused (403)'],
    [{ reads: 404 }, 'refused (404)'],
    [{ reads: 401 }, 'refused (401)'],
    [{ reads: new TypeError('Failed to fetch') }, 'network error'],
  ] as Array<[Refusal, string]>)(
    'leaves the connect-error line a reason (%o)',
    async (refusal, apikey) => {
      const page = await load({ refusal })
      await outcome(page.reddit.getItems({ ids: ['t1_c1'] }))
      expect(page.status.getTransportStatus('apikey')).toBe(apikey)
    }
  )

  // A burst of reads (a large thread's api/info chunks) can use up the rate
  // limiter's budget before the first refusal comes back
  it.each([401, 403])(
    "doesn't wait out the rate limit headers of a %s",
    async status => {
      const page = await load({
        refusal: {
          reads: status,
          headers: {
            'x-ratelimit-reset': '600',
            'x-ratelimit-remaining': '0',
            'x-ratelimit-used': '100',
          },
        },
      })
      expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual({
        reset: 600,
        used: 0,
        remaining: 100,
      })
    }
  )

  it('still waits out the rate limit headers of a 429', async () => {
    const page = await load({
      refusal: {
        reads: 429,
        headers: {
          'x-ratelimit-reset': '200',
          'x-ratelimit-remaining': '0',
          'x-ratelimit-used': '100',
        },
      },
    })
    expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual({
      reset: 200,
      remaining: 0,
      used: 100,
    })
  })
})

// The real user page code (data_processing/user.ts), opened on an account's
// comments. state() is what the page shows.
const openUserPage = async (
  user = 'someone',
  kind = 'comments',
  address = {}
) => {
  const { getRevdditUserItems } = await import('data_processing/user')
  let state: any = {
    sort: 'new',
    before: '',
    after: '',
    t: '',
    limit: 100,
    all: false,
    items: [],
    userCommentsByPost: {},
    num_pages: 0,
    userNext: null,
    ...address,
  }
  const update = async (s: any = {}) => {
    state = { ...state, ...s }
    return state
  }
  const global = {
    getState: () => state,
    setState: update,
    setError: (s: any = {}) => update({ ...s, error: true }),
    setSuccess: update,
    returnSuccess: update,
    setLoading: update,
  }
  return {
    done: getRevdditUserItems(user, kind, global),
    state: () => state,
    global,
  }
}

describe("what a key holder's user page says", () => {
  const userPage = async (refusal: Refusal, user = 'someone') => {
    const page = await load({ refusal })
    const opened = await openUserPage(user)
    await run(opened.done)
    return { state: opened.state(), page }
  }

  it.each(WAYS)(
    "lists the account's comments when %s",
    async (_way, refusal) => {
      const { state } = await userPage(refusal)
      expect(state.userIssueDescription).toBeUndefined()
      expect(state.items.map(item => item.name)).toEqual(['t1_c1'])
    }
  )

  it('still says a suspended account is suspended while Reddit accepts the key', async () => {
    const { state } = await userPage({}, 'suspended')
    expect(state.userIssueDescription).toBe('suspended')
  })
})

// Since 0.0.6.6 the extension says whether a user page is the visitor's own
// (ownPage.ts). A key reads that list as others get it, so only the extension
// shows what was removed from it.
describe('one’s own user page, with a key and the extension', () => {
  const OWN = WWW + 'user/me/comments.json?sort=new&limit=100'
  const keyReads = page =>
    page.sent.oauth.filter(url => url.includes('/user/me/comments'))
  // a list of two pages, the first of them seen by its owner
  const twoPages = (url: string) =>
    url.includes('/user/me/comments')
      ? url.includes('after=')
        ? listing([thing('t1_c2', { author: 'me' })])
        : {
            kind: 'Listing',
            data: {
              after: 't1_c1',
              children: [
                thing('t1_c1', { author: '[deleted]', body: '[removed]' }),
              ],
            },
          }
      : content(url)
  const open = async (whose: any, answer = twoPages) => {
    const page = await load()
    bridge.whose = whose
    bridge.answer = answer
    const opened = await openUserPage('me')
    await run(opened.done)
    const more = async () => {
      const { loadMoreUserItems } = await import('data_processing/user')
      await run(loadMoreUserItems('me', 'comments', opened.global))
    }
    return { ...opened, page, more }
  }

  it('is read through the extension, page after page, and never with the key', async () => {
    const { page, state, more } = await open({ ok: true, own: 'yes' })
    expect(bridge.asOwner).toEqual([OWN])
    expect(state()).toMatchObject({
      whosePage: { own: 'yes' },
      readAsOwner: true,
    })
    expect(state().items[0]).toMatchObject({ removed: true, author: 'me' })
    await more()
    expect(bridge.asOwner).toEqual([OWN, OWN + '&after=t1_c1'])
    expect(state().items.map(item => item.name)).toEqual(['t1_c1', 't1_c2'])
    expect(state().readAsOwner).toBe(true)
    expect(keyReads(page)).toEqual([])
    expect(page.sent.jsonp.filter(url => url.includes('/comments'))).toEqual([])
  })

  it('is read with the key when the extension refuses, and so are its next pages', async () => {
    const opened = await open({ ok: true, own: 'yes' }, url =>
      url.includes('/user/me/comments') ? undefined : content(url)
    )
    const { page, state, more, global } = opened
    expect(bridge.asOwner).toEqual([OWN])
    expect(keyReads(page)).toHaveLength(1)
    expect(state().readAsOwner).toBe(false)
    expect(state().items).toHaveLength(1)
    // the extension answers again by now, which would mix the two
    bridge.answer = twoPages
    await global.setState({ userNext: 't1_c1' })
    await more()
    expect(bridge.asOwner).toEqual([OWN])
    expect(keyReads(page)).toHaveLength(2)
  })

  it('says its next page didn’t load rather than go on with the key', async () => {
    const { page, state, more } = await open({ ok: true, own: 'yes' })
    bridge.answer = () => undefined
    await more()
    expect(keyReads(page)).toEqual([])
    expect(state()).toMatchObject({
      error: true,
      loadProblem: { isConnection: true },
    })
    expect(state().items).toHaveLength(1)
    // and goes on where it was once the extension answers
    bridge.answer = twoPages
    await more()
    expect(state().items.map(item => item.name)).toEqual(['t1_c1', 't1_c2'])
  })

  it('that others can’t see comes from the extension or not at all', async () => {
    const whose = { ok: true, own: 'yes', hiddenSince: 1766480400000 }
    const shown = await open(whose)
    expect(shown.state().whosePage.hiddenSince).toBe(1766480400000)
    expect(shown.state().items).toHaveLength(1)
    const { page, state } = await open(whose, () => undefined)
    expect(keyReads(page)).toEqual([])
    expect(state().loadProblem).toMatchObject({ isConnection: true })
    // no check whether the account is gone: that it is hidden is known
    expect(bridge.urls.join()).not.toContain('/user/reddit/')
  })

  it.each([
    ['someone else’s', { ok: true, own: 'no' }, 'no'],
    ['nobody known', { ok: true, own: 'unknown' }, 'unknown'],
    ['no answer', null, 'unknown'],
    ['a refusal', { ok: false, error: 'forbidden' }, 'unknown'],
    ['an answer of another kind', { ok: true, own: true }, 'unknown'],
  ])('with %s, the key reads the page as before', async (_, whose, own) => {
    const { page, state } = await open(whose)
    expect(bridge.asOwner).toEqual([])
    expect(keyReads(page)).toHaveLength(1)
    expect(state()).toMatchObject({ whosePage: { own }, readAsOwner: false })
  })
})

// Once Reddit refuses its data, the extension reads its web pages. They have
// comments and posts apart, so where a list of both goes on is in the
// extension's own words, which Reddit doesn't know: it would start over.
describe('a list that the extension reads from web pages', () => {
  const PLACE = 'both~c1_t6h8zk~p1_t6h8zj'
  const lists = (urls: string[]) =>
    urls
      .map(url => url.split('/user/someone/')[1])
      .filter(list => /^(comments|submitted|)\.json/.test(list))
  const inParts = (url: string) =>
    url.includes('after=')
      ? listing([thing('t1_c2')])
      : {
          kind: 'Listing',
          data: { after: PLACE, children: [thing('t1_c1'), thing('t3_p1')] },
        }
  const answer = (url: string) =>
    new URL(url).pathname === '/user/someone/.json'
      ? inParts(url)
      : content(url)

  it.each([
    ['', null, true],
    [', which JSONP wouldn’t give', null, false],
    [', or a key', KEY, true],
  ])(
    'goes on where the extension says, asking nobody else%s',
    async (_, key, jsonp) => {
      const page = await load({ key, jsonp, refusal: { reads: 403 } })
      bridge.answer = answer
      const opened = await openUserPage('someone', '')
      await run(opened.done)
      await opened.global.setState({ userNext: PLACE })
      page.sent.oauth.length = page.sent.jsonp.length = bridge.urls.length = 0
      const { loadMoreUserItems } = await import('data_processing/user')
      await run(loadMoreUserItems('someone', '', opened.global))
      expect(lists(bridge.urls)).toEqual([
        `.json?sort=new&limit=100&after=${PLACE}`,
      ])
      expect([...page.sent.jsonp, ...page.sent.oauth]).toEqual([])
      expect(opened.state().items.at(-1).name).toBe('t1_c2')
    }
  )

  it('says its next page didn’t load where the extension can’t go on', async () => {
    const page = await load({ key: null })
    const opened = await openUserPage('someone', '', { userNext: PLACE })
    await run(opened.done)
    await opened.global.setState({ userNext: PLACE })
    bridge.answer = () => undefined
    page.sent.jsonp.length = 0
    const { loadMoreUserItems } = await import('data_processing/user')
    await run(loadMoreUserItems('someone', '', opened.global))
    expect(page.sent.jsonp).toEqual([])
    expect(opened.state()).toMatchObject({
      error: true,
      loadProblem: { isConnection: true },
    })
  })

  // A link to one item names the one beside it, which a page finds only among
  // those of its own kind
  it.each([
    ['a comment', { show: 't1_c2', after: 't1_c1' }, 'comments', 'after=t1_c1'],
    ['a post', { show: 't3_p2', before: 't3_p3' }, 'submitted', 'before=t3_p3'],
    ['one after the other kind', { show: 't1_c2', after: 't3_p1' }, '', ''],
    ['several', { show: 't1_c2,t1_c3', after: 't1_c1' }, '', ''],
    ['none', { after: 't1_c1' }, '', ''],
    ['no such place', { show: 't1_c2', after: 123 }, '', 'after=123'],
  ])('has %s where its link says', async (_, address, list, place) => {
    await load({ key: null, jsonp: false })
    const opened = await openUserPage('someone', '', { limit: 1, ...address })
    await run(opened.done)
    const [asked] = lists(bridge.urls)
    expect(asked.split('.json')[0]).toBe(list)
    expect(asked).toContain(place)
  })
})

const SECOND = 1000
const MINUTE = 60 * SECOND
const FIRST_REST = MINUTE
const LONGEST_REST = 10 * MINUTE
const FIXED_BUDGET = { reset: 600, used: 0, remaining: 100 }

// Moves the page's clock to `ms` after `start`
const at = async (start: number, ms: number) => {
  const wait = start + ms - Date.now()
  if (wait > 0) {
    await vi.advanceTimersByTimeAsync(wait)
  }
}

// A read's outcome, for reads run together inside one run()
const settle = (promise: Promise<any>) =>
  promise.then(
    value => ({ value }),
    e => ({ threw: String(e?.message ?? e) })
  )

describe('a network error rests the key, which comes back by itself', () => {
  it('reads over the public transports while the key rests, then over the key again', async () => {
    const page = await load()
    const start = Date.now()
    page.net.fails = () => true
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c1'] })))
    ).toEqual(['t1_c1'])
    expect(page.status.getTransportStatus('apikey')).toBe('network error')
    // the network is back, but the key rests
    page.net.fails = () => false
    const oauthBefore = page.sent.oauth.length
    await at(start, 30 * SECOND)
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c2'] })))
    ).toEqual(['t1_c2'])
    expect(await run(page.reddit.getSticky('sub', 1))).toBe(
      '/r/sub/comments/p1/a_title/'
    )
    expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual(FIXED_BUDGET)
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
    // a minute after the network error, the key is tried again, and works
    await at(start, FIRST_REST + 5 * SECOND)
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c3'] })))
    ).toEqual(['t1_c3'])
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([
      OAUTH + 'api/info?id=t1_c3&raw_json=1',
    ])
    expect(page.status.getTransportStatus('apikey')).toBe('ok')
    expect(page.sent.mint).toBe(1)
  })

  it('grows the rest while reads keep failing at the network level, up to 10 minutes', async () => {
    const page = await load()
    const start = Date.now()
    page.net.fails = () => true
    // reads 5 s before and 5 s after each rest should end. The rests last 1,
    // 2, 4, 8, 10 and 10 minutes, each from the failed read that started it
    const seconds = [0, 55, 65, 180, 190, 425, 435, 910, 920, 1515, 1525]
    const attempts: number[] = []
    for (const t of [...seconds, 2120, 2130]) {
      await at(start, t * SECOND)
      const before = page.sent.oauth.length
      expect(
        Object.keys(await run(page.reddit.getItems({ ids: ['t1_c1'] })))
      ).toEqual(['t1_c1'])
      attempts.push(page.sent.oauth.length - before)
    }
    expect(attempts).toEqual([1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1])
    expect(page.sent.mint).toBe(1)
  })

  it('starts the rest short again once the key answers', async () => {
    const page = await load()
    const start = Date.now()
    const attempts: number[] = []
    const readAt = async (t: number) => {
      await at(start, t * SECOND)
      const before = page.sent.oauth.length
      await run(page.reddit.getItems({ ids: ['t1_c1'] }))
      attempts.push(page.sent.oauth.length - before)
    }
    // two network errors in a row: a 1-minute rest, then a 2-minute one
    page.net.fails = () => true
    await readAt(0)
    await readAt(65)
    // the key answers after the second rest
    page.net.fails = () => false
    await readAt(190)
    expect(page.status.getTransportStatus('apikey')).toBe('ok')
    // the next network error rests the key for a minute, not 4
    page.net.fails = () => true
    await readAt(200)
    page.net.fails = () => false
    await readAt(255)
    await readAt(265)
    expect(attempts).toEqual([1, 1, 1, 1, 0, 1])
  })

  it('keeps a 403 that comes back while the key rests, after checking the key', async () => {
    const page = await load()
    page.net.fails = url => url.includes('blip')
    // the user page read is on its way when the other read fails
    const [user, items] = await run(
      Promise.all([
        page.reddit.queryUserPage({ user: 'suspended_slow', kind: 'comments' }),
        page.reddit.getItems({ ids: ['t1_fastblip'] }),
      ])
    )
    expect(Object.keys(items)).toEqual(['t1_fastblip'])
    expect(user).toEqual({
      items: [],
      after: null,
      message: 'Forbidden',
      error: 403,
    })
    expect(page.sent.oauth.filter(u => u === KEY_CHECK)).toHaveLength(1)
    // the 403 was an answer from the key, so the rest is over
    await run(page.reddit.getItems({ ids: ['t1_c1'] }))
    expect(page.sent.oauth.at(-1)).toBe(OAUTH + 'api/info?id=t1_c1&raw_json=1')
  })

  it.each([
    ['a 401', { reads: 401 }],
    ['a 403 the key check confirms', { reads: 403 }],
  ] as Array<[string, Refusal]>)(
    'still ends the key for the visit on %s',
    async (_name, refusal) => {
      const page = await load({ refusal })
      await run(page.reddit.getItems({ ids: ['t1_c1'] }))
      const oauthBefore = page.sent.oauth.length
      await vi.advanceTimersByTimeAsync(6 * LONGEST_REST)
      expect(
        Object.keys(await run(page.reddit.getItems({ ids: ['t1_c2'] })))
      ).toEqual(['t1_c2'])
      expect(await run(page.reddit.getSticky('sub', 1))).toBe(
        '/r/sub/comments/p1/a_title/'
      )
      expect(await run(page.reddit.fetchRatelimitHeaders())).toEqual(
        FIXED_BUDGET
      )
      expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
      expect(page.sent.mint).toBe(1)
    }
  )
})

describe('a key holder with no public route (no extension, JSONP refused)', () => {
  const noPublicRoute = { extension: false, jsonp: false }
  const couldNotConnect = { threw: expect.stringMatching(/^Could not connect/) }

  it('reads over the key while it works', async () => {
    const page = await load(noPublicRoute)
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c1'] })))
    ).toEqual(['t1_c1'])
    expect(page.sent.jsonp).toEqual([])
    expect(bridge.urls).toEqual([])
  })

  it('loses reads for at most a minute after a lone network error', async () => {
    const page = await load(noPublicRoute)
    const start = Date.now()
    page.net.fails = () => true
    expect(
      await outcome(page.reddit.getItems({ ids: ['t1_c1'] }))
    ).toMatchObject(couldNotConnect)
    // the network is back; the key rests, and the public routes fail
    page.net.fails = () => false
    const oauthBefore = page.sent.oauth.length
    await at(start, 30 * SECOND)
    expect(
      await outcome(page.reddit.getItems({ ids: ['t1_c2'] }))
    ).toMatchObject(couldNotConnect)
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
    // after the first rest, the key reads again without a reload
    await at(start, FIRST_REST + 5 * SECOND)
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c3'] })))
    ).toEqual(['t1_c3'])
    expect(
      await run(page.reddit.getPostWithComments({ threadID: 'p1' }))
    ).toHaveProperty('post')
  })

  it('loses reads for at most a minute after a read that hides its errors fails', async () => {
    const page = await load(noPublicRoute)
    const start = Date.now()
    page.net.fails = () => true
    // the sticky read shows nothing wrong when it fails
    expect(await run(page.reddit.getSticky('sub', 1))).toBe('')
    page.net.fails = () => false
    await at(start, 30 * SECOND)
    expect(
      await outcome(page.reddit.getPostWithComments({ threadID: 'p1' }))
    ).toHaveProperty('threw')
    await at(start, FIRST_REST + 5 * SECOND)
    expect(
      await run(page.reddit.getPostWithComments({ threadID: 'p1' }))
    ).toHaveProperty('post')
  })

  it('reads at once again when a key read in flight answers during the rest', async () => {
    const page = await load(noPublicRoute)
    page.net.fails = url => url.includes('blip')
    // the slow read is on its way when the other read fails
    const [slow, blip] = await run(
      Promise.all([
        settle(page.reddit.getItems({ ids: ['t1_slow'] })),
        settle(page.reddit.getItems({ ids: ['t1_fastblip'] })),
      ])
    )
    expect(blip).toMatchObject(couldNotConnect)
    expect(Object.keys((slow as any).value)).toEqual(['t1_slow'])
    // its answer ended the rest
    const oauthBefore = page.sent.oauth.length
    expect(
      Object.keys(await run(page.reddit.getItems({ ids: ['t1_c1'] })))
    ).toEqual(['t1_c1'])
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([
      OAUTH + 'api/info?id=t1_c1&raw_json=1',
    ])
  })

  it('sends nothing more to oauth.reddit.com once a 401 ends the key', async () => {
    const page = await load({ ...noPublicRoute, refusal: { reads: 401 } })
    expect(
      await outcome(page.reddit.getItems({ ids: ['t1_c1'] }))
    ).toMatchObject(couldNotConnect)
    const oauthBefore = page.sent.oauth.length
    await vi.advanceTimersByTimeAsync(6 * LONGEST_REST)
    expect(
      await outcome(page.reddit.getItems({ ids: ['t1_c2'] }))
    ).toMatchObject(couldNotConnect)
    expect(page.sent.oauth.slice(oauthBefore)).toEqual([])
    expect(page.status.getTransportStatus('apikey')).toBe('refused (401)')
  })
})

// When a user page's listing fails, queryUserPage asks whether the account is
// gone: its about fails too, while a control read works. Only a failure of
// the public transports gets there (redditFetch sends a read to them when the
// key is refused, resting, or fails on the network), so the check reads over
// them too, for key holders as for visitors without a key. A key that answers
// says nothing about them. The key's rest can end during the check: a key
// read on its way answers, or the minute runs out.
describe('the check whether an account is gone', () => {
  const listing = (user: string) => WWW + `user/${user}/comments.json?limit=100`
  const about = (user: string) => WWW + `user/${user}/about/.json`
  // the same list of an account that is always there
  const CONTROL = WWW + 'user/reddit/comments.json?limit=1'
  const isControl = (url: string) => url.includes('/user/reddit/')
  const NOT_FOUND = {
    items: [],
    after: null,
    error: 404,
    message: 'Not Found',
  }
  // Reddit closed its user pages' JSON, the way it closed its RSS feeds
  const closeLists = () => {
    bridge.answer = url => (url.includes('/user/') ? undefined : content(url))
    bridge.refusal = () => 404
  }

  it("takes Reddit's 404 for it once Reddit serves another account's list", async () => {
    const page = await load({ key: null, jsonp: false })
    bridge.answer = url => (isControl(url) ? content(url) : undefined)
    GONE.add('gone')
    expect(
      await run(page.reddit.queryUserPage({ user: 'gone', kind: 'comments' }))
    ).toEqual(NOT_FOUND)
    expect(bridge.urls).toEqual([listing('gone'), about('gone'), CONTROL])
  })

  it('takes the 404 of its web page for it too, without that list', async () => {
    const page = await load({ key: null, jsonp: false })
    closeLists()
    bridge.gone = url => url === listing('gone')
    expect(
      await run(page.reddit.queryUserPage({ user: 'gone', kind: 'comments' }))
    ).toEqual(NOT_FOUND)
    expect(bridge.urls).toEqual([listing('gone'), about('gone')])
  })

  // Its list and that list's web page can both answer 404 while the account is
  // fine, once Reddit closes both
  it('leaves the error when only its list is gone, on its web page too', async () => {
    const page = await load({ key: null, jsonp: false })
    closeLists()
    bridge.answer = url => (url.includes('/about/') ? content(url) : undefined)
    bridge.gone = url => url.includes('comments.json')
    const opened = await openUserPage()
    await run(opened.done)
    expect(opened.state().loadProblem).toMatchObject({ isConnection: true })
    expect(
      await run(page.reddit.queryUserPage({ user: 'other', kind: 'comments' }))
    ).toBeInstanceOf(Error)
  })

  // The extension answers from a web page where Reddit refuses the data. Reddit
  // can close either of them with a 404 for everyone.
  describe.each([
    ['its data', false],
    ['its web page', true],
  ])('by the 404 of %s', (_what, fromPages) => {
    // How Reddit gives others their lists: undefined where it doesn't
    const load404 = async (others?: boolean) => {
      const page = await load({ key: null, jsonp: false })
      GONE.add('gone')
      bridge.answer = url =>
        others === undefined && url.includes('comments.json')
          ? undefined
          : content(url)
      bridge.refusal = () => 404
      bridge.fromPages = url =>
        isControl(url) || url === listing('fine') ? others : fromPages
      const ask = (user: string) =>
        run(page.reddit.queryUserPage({ user, kind: 'comments' }))
      return ask
    }

    it('takes a list that came the same way for the proof', async () => {
      const ask = await load404(fromPages)
      expect(await ask('gone')).toEqual(NOT_FOUND)
    })

    it('takes no list that came the other way for it', async () => {
      const ask = await load404(!fromPages)
      expect((await ask('fine')).items).toHaveLength(1)
      expect(await ask('gone')).toBeInstanceOf(Error)
      // that is its answer, so it isn't asked for again
      expect(await ask('gone')).toBeInstanceOf(Error)
      expect(bridge.urls.filter(isControl)).toHaveLength(1)
    })

    it('has no proof where nobody gets a list', async () => {
      const ask = await load404()
      expect(await ask('gone')).toBeInstanceOf(Error)
    })
  })

  it('asks for the other list again after no answer came', async () => {
    const page = await load({ key: null, jsonp: false })
    GONE.add('gone')
    const ask = () =>
      run(page.reddit.queryUserPage({ user: 'gone', kind: 'comments' }))
    bridge.answer = url => (isControl(url) ? undefined : content(url))
    bridge.refusal = url => (isControl(url) ? 0 : 404)
    expect(await ask()).toBeInstanceOf(Error)
    bridge.answer = content
    expect(await ask()).toEqual(NOT_FOUND)
    expect(bridge.urls.filter(isControl)).toHaveLength(2)
  })

  // A thread's page reads the lists of authors, and doesn't show if one is gone
  it('checks nothing for who only wants the list', async () => {
    const page = await load({ key: null, jsonp: false })
    GONE.add('gone')
    const question = { user: 'gone', kind: 'comments', saysIfGone: false }
    expect(await run(page.reddit.queryUserPage(question))).toBeInstanceOf(Error)
    expect(bridge.urls).toEqual([listing('gone')])
  })

  it('leaves the error when Reddit answers 404 for every list', async () => {
    const page = await load({ key: null, jsonp: false })
    closeLists()
    const opened = await openUserPage()
    await run(opened.done)
    expect(opened.state().loadProblem).toMatchObject({ isConnection: true })
    expect(bridge.urls.filter(isControl)).toHaveLength(1)
    // nobody's name is looked up for it
    expect(bridge.urls.join()).not.toContain('username_available')
    expect(page.sent.oauth).toEqual([])
  })

  it('asks for the other list once a page, however many accounts fail', async () => {
    const page = await load({ key: null, jsonp: false })
    closeLists()
    const ask = (user: string) =>
      page.reddit.queryUserPage({ user, kind: 'comments' })
    const answers = await run(Promise.all(['a', 'b', 'c'].map(ask)))
    answers.push(await run(ask('d')))
    answers.forEach(answer => expect(answer).toBeInstanceOf(Error))
    expect(bridge.urls.filter(isControl)).toHaveLength(1)
  })

  // A link to one item names the ones beside it, of its own kind. Beside a gilded
  // one stand others than in the list of comments.
  it.each([
    ['comments', [undefined, 't1_a'], ['t1_b', undefined]],
    ['gilded', [undefined, undefined], [undefined, undefined]],
  ])('knows what stands beside one of its %s', async (kind, prev, next) => {
    await load({ key: null, jsonp: false })
    const things = ['t1_a', 't1_b'].map(name => thing(name))
    bridge.answer = url =>
      url.includes(`/${kind}.json`)
        ? { kind: 'Listing', data: { after: null, children: things } }
        : content(url)
    const opened = await openUserPage('someone', kind)
    await run(opened.done)
    const { items } = opened.state()
    expect(items.map(({ name }) => name)).toEqual(['t1_a', 't1_b'])
    expect(items.map(({ prevOfKind }) => prevOfKind)).toEqual(prev)
    expect(items.map(({ nextOfKind }) => nextOfKind)).toEqual(next)
  })

  it('checks each kind of list by itself', async () => {
    const page = await load({ key: null, jsonp: false })
    GONE.add('gone')
    // Reddit closed one of them for everyone
    const isClosed = (url: string) => url.includes('/gilded.json')
    bridge.answer = url => (isClosed(url) ? undefined : content(url))
    bridge.refusal = () => 404
    const ask = (user: string, kind: string) =>
      run(page.reddit.queryUserPage({ user, kind }))
    expect(await ask('gone', 'comments')).toEqual(NOT_FOUND)
    expect(await ask('gone', 'gilded')).toBeInstanceOf(Error)
  })

  // A 403 is also what a blocked visitor gets, and JSONP hides the answer
  it.each([
    ['refuses it another way', { key: null, jsonp: false }, 403],
    ['says nothing, without the extension', { key: null, extension: false }, 0],
  ])('leaves the error when Reddit %s', async (_how, visitor, status) => {
    const page = await load(visitor)
    bridge.refusal = () => status
    GONE.add('gone')
    expect(
      await run(page.reddit.queryUserPage({ user: 'gone', kind: 'comments' }))
    ).toBeInstanceOf(Error)
    // and asks for nothing more
    const reads = new Set([...page.sent.jsonp, ...bridge.urls])
    expect([...reads]).toEqual([listing('gone')])
  })

  it('leaves the error when Reddit still serves the account’s about', async () => {
    const page = await load({ key: null, jsonp: false })
    bridge.answer = url =>
      url === listing('someone') ? undefined : content(url)
    bridge.refusal = () => 404
    expect(
      await run(
        page.reddit.queryUserPage({ user: 'someone', kind: 'comments' })
      )
    ).toBeInstanceOf(Error)
    expect(bridge.urls).toEqual([listing('someone'), about('someone')])
  })

  it('never says it of one’s own account, which loads for its owner', async () => {
    await load({ key: null, jsonp: false })
    bridge.whose = { ok: true, own: 'yes' }
    GONE.add('me')
    const opened = await openUserPage('me')
    await run(opened.done)
    expect(opened.state().loadProblem).toMatchObject({ isConnection: true })
    // the page's own reads, and no check
    expect(bridge.urls.filter(url => url === about('me'))).toHaveLength(1)
    expect(bridge.urls.filter(isControl)).toEqual([])
  })

  it('calls an account suspended when its own page says so and its list is refused', async () => {
    await load({ key: null, jsonp: false })
    bridge.answer = url => {
      if (!url.includes('/user/halted/')) return content(url)
      return url.includes('/about/')
        ? { kind: 't2', data: { name: 'halted', is_suspended: true } }
        : undefined
    }
    const opened = await openUserPage('halted')
    await run(opened.done)
    expect(opened.state().loadProblem).toMatchObject({
      isConnection: false,
      reason: 'suspended',
    })
    expect(bridge.urls.filter(isControl)).toEqual([])
  })

  // What the page says of an account that is gone
  it.each([
    ['nobody has', true, 'nobody'],
    ['someone took', false, 'gone'],
    // no answer: it may never have been there
    ['Reddit doesn’t tell about', undefined, 'not_shown'],
  ])('tells a name that %s', async (_which, isAvailable, reason) => {
    await load({ key: null, jsonp: false })
    GONE.add('gone')
    bridge.answer = url =>
      url.includes('username_available') ? isAvailable : content(url)
    const opened = await openUserPage('gone')
    await run(opened.done)
    expect(opened.state().loadProblem).toMatchObject({
      isConnection: false,
      reason,
    })
  })

  it('asks once for the about of an account that the page asked for too', async () => {
    await load({ key: null, jsonp: false })
    GONE.add('gone')
    const opened = await openUserPage('gone')
    await run(opened.done)
    expect(opened.state().loadProblem.reason).toBe('gone')
    expect(bridge.urls.filter(url => url === about('gone'))).toHaveLength(1)
    expect(bridge.urls.filter(isControl)).toHaveLength(1)
  })

  it("takes no answer to a key for the public transports' answer", async () => {
    // the key lists one account, and then Reddit refuses it
    const refusal: Refusal = {}
    const page = await load({ refusal, jsonp: false })
    const ask = (user: string) =>
      run(page.reddit.queryUserPage({ user, kind: 'comments' }))
    expect((await ask('someone')).items).toHaveLength(1)
    refusal.reads = 401
    closeLists()
    expect(await ask('another')).toBeInstanceOf(Error)
    expect(bridge.urls).toContain(CONTROL)
  })

  // A browser that opened an account's page keeps its about for a day
  // (getUserAbout), and hands that copy back while reads of it fail. The
  // account can be shadowbanned or deleted in the meantime. The check must
  // then see what a browser that never opened the page sees.
  describe('of an account seen healthy on an earlier visit', () => {
    const HOUR = 60 * MINUTE
    const VISITORS: Array<[string, Parameters<typeof load>[0]]> = [
      ['without a key', { key: null }],
      ['whose key Reddit refuses', { refusal: { reads: 403 } }],
      [
        'whose key rests after a network error',
        { refusal: { reads: new TypeError('Failed to fetch') } },
      ],
    ]
    const LATER: Array<[string, number]> = [
      ['an hour', HOUR],
      // past the day the copy is kept for
      ['a day and an hour', 25 * HOUR],
    ]

    // Opens u/flipper while it's healthy, then again `ms` later in the same
    // browser, opened as `again` says
    const visitTwice = async ({
      first = {} as Parameters<typeof load>[0],
      again = first,
      ms = HOUR,
      gone = true,
    }) => {
      const page = await load(first)
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().items.map(item => item.name)).toEqual(['t1_c1'])
      if (gone) {
        GONE.add('flipper')
      }
      vi.setSystemTime(Date.now() + ms)
      const later = await load({ ...again, store: page.store })
      const reopened = await openUserPage('flipper')
      await run(reopened.done)
      return { state: reopened.state(), later }
    }

    it.each(
      VISITORS.flatMap(([who, options]) =>
        LATER.map(([when, ms]) => [who, when, options, ms] as const)
      )
    )(
      'reports it gone to a visitor %s, %s later',
      async (_who, _when, first, ms) => {
        const { state } = await visitTwice({ first, ms })
        expect(state.userIssueDescription).toBe('deleted_shadowbanned')
      }
    )

    it('still leaves the error when Reddit is out of reach', async () => {
      const { state } = await visitTwice({
        first: { key: null },
        again: { key: null, extension: false, jsonp: false },
        gone: false,
      })
      expect(state.userIssueDescription).toBe('transport_failed')
    })
  })

  // Reads that fail minutes after Reddit served the account to this page, its
  // listing or its about, are failed reads: the page leaves the error and
  // checks nothing. Past 10 minutes it checks again.
  describe('of an account Reddit served to this page minutes ago', () => {
    // The page asks for an account's comments, by default u/flipper's next
    // page: what it gets, and the reads it sends for them
    const ask = async (
      page: Awaited<ReturnType<typeof load>>,
      { user = 'flipper' as any, after = 't1_c1' } = {}
    ) => {
      const sent = page.sent.jsonp.length
      const asked = bridge.urls.length
      const result: any = await run(
        page.reddit.queryUserPage({ user, kind: 'comments', after })
      )
      return {
        result,
        reads: [...page.sent.jsonp.slice(sent), ...bridge.urls.slice(asked)],
      }
    }

    // A browser that opened u/flipper an hour ago keeps its about, so the page
    // doesn't read it when it opens the account again
    const returning = async (again: Parameters<typeof load>[0] = {}) => {
      const earlier = await load({ key: null })
      const opened = await openUserPage('flipper')
      await run(opened.done)
      vi.setSystemTime(Date.now() + 60 * MINUTE)
      return load({ key: null, ...again, store: earlier.store })
    }

    it('leaves the error, with no check, when its next page fails minutes after its listing', async () => {
      const page = await returning()
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().items.map(item => item.name)).toEqual(['t1_c1'])
      expect(page.sent.jsonp).not.toContain(about('flipper'))
      // reads of u/flipper fail from here on
      GONE.add('flipper')
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page)
      expect(result).toBeInstanceOf(Error)
      expect(reads).not.toContain(about('flipper'))
      expect(reads).not.toContain(CONTROL)
    })

    it('leaves the error, with no check, when its listing fails after the page read its about', async () => {
      const page = await load({ key: null, jsonp: false })
      bridge.answer = url =>
        url.includes('/user/flipper/comments.json') ? undefined : content(url)
      bridge.refusal = () => 404
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().userIssueDescription).toBe('transport_failed')
      expect(bridge.urls.filter(url => url === about('flipper'))).toHaveLength(
        1
      )
      expect(page.sent.jsonp).not.toContain(CONTROL)
      expect(bridge.urls).not.toContain(CONTROL)
    })

    it("doesn't check again minutes after a check read its about", async () => {
      const page = await returning({ jsonp: false })
      bridge.answer = url =>
        url.includes('/user/flipper/comments.json') ? undefined : content(url)
      bridge.refusal = () => 404
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().userIssueDescription).toBe('transport_failed')
      expect(bridge.urls).toContain(about('flipper'))
      GONE.add('flipper')
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page, { after: '' })
      expect(result).toBeInstanceOf(Error)
      expect(reads).not.toContain(about('flipper'))
      expect(reads).not.toContain(CONTROL)
    })

    it.each([
      ['all digits, which thread pages pass as a number', 12345, '12345'],
      ['spelled in another case', 'Flipper', 'flipper'],
    ])('remembers an account whose name is %s', async (_how, first, later) => {
      const page = await load({ key: null })
      const listed = await ask(page, { user: first, after: '' })
      expect(listed.result.items.map(item => item.name)).toEqual(['t1_c1'])
      GONE.add(later)
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page, { user: later })
      expect(result).toBeInstanceOf(Error)
      expect(reads).not.toContain(about(later))
      expect(reads).not.toContain(CONTROL)
    })

    it('counts the minutes from the last time Reddit served it', async () => {
      const page = await load({ key: null })
      const opened = await openUserPage('flipper')
      await run(opened.done)
      // its next page, 8 minutes later
      await vi.advanceTimersByTimeAsync(8 * MINUTE)
      const next = await ask(page)
      expect(next.result.items.map(item => item.name)).toEqual(['t1_c1'])
      GONE.add('flipper')
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page)
      expect(result).toBeInstanceOf(Error)
      expect(reads).not.toContain(CONTROL)
    })

    it('checks again once 10 minutes have passed', async () => {
      const page = await load({ key: null })
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().items.map(item => item.name)).toEqual(['t1_c1'])
      GONE.add('flipper')
      await vi.advanceTimersByTimeAsync(11 * MINUTE)
      const { result, reads } = await ask(page)
      expect(result).toEqual(NOT_FOUND)
      expect(reads).toContain(about('flipper'))
    })

    it('still reports an account gone when asked again minutes later', async () => {
      const page = await load({ key: null })
      GONE.add('flipper')
      expect((await ask(page, { after: '' })).result).toEqual(NOT_FOUND)
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page, { after: '' })
      expect(result).toEqual(NOT_FOUND)
      // the other account's list, minutes ago, still counts
      expect(reads).not.toContain(CONTROL)
    })

    it('remembers each account apart, and takes any list for the other account’s', async () => {
      const page = await load({ key: null })
      const opened = await openUserPage('flipper')
      await run(opened.done)
      expect(opened.state().items.map(item => item.name)).toEqual(['t1_c1'])
      GONE.add('another')
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      const { result, reads } = await ask(page, { user: 'another', after: '' })
      expect(result).toEqual(NOT_FOUND)
      expect(reads).not.toContain(CONTROL)
    })
  })

  it('finishes checks that run inside the queue of reads, however many run together', async () => {
    // thread pages and Search all open accounts inside redditLimiter's jobs.
    // As many as it runs at once, every one of them gone
    const page = await load({ key: null })
    const { redditLimiter } = await import('api/common')
    const users = Array.from({ length: 30 }, (_, i) => `gone${i}`)
    users.forEach(user => GONE.add(user))
    const results: any[] = []
    users.forEach(user =>
      redditLimiter
        .schedule(() => page.reddit.queryUserPage({ user, kind: 'comments' }))
        .then(result => results.push(result))
    )
    await vi.advanceTimersByTimeAsync(2 * MINUTE)
    expect(results).toEqual(users.map(() => NOT_FOUND))
    // outside the queue, and one for all of them
    expect(bridge.urls.filter(isControl)).toHaveLength(1)
  })
})
