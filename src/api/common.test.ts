import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// The copies of reads the site keeps in localStorage (fetchWithCache): an
// account's about for a day, its moderated subreddits for half an hour. A
// browser keeps the newest 30. When it refuses to save one because
// localStorage is full, the page still gets the read. A site gets about 5 MB
// of localStorage, and once that is full, every save there fails, the site's
// settings included.

// utils pulls in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('api/reveddit', () => ({
  getUmodlogsPosts: async () => ({}),
  getUmodlogsComments: async () => ({}),
}))
vi.mock('api/reddit', () => ({
  getModlogsPosts: async () => ({}),
  getModlogsComments: async () => ({}),
  fetchRatelimitHeaders: async () => ({}),
}))

const reddit = vi.hoisted(() => ({
  // what Reddit serves for a URL: undefined when the read fails
  answer: (url: string): any => ({ url }),
  urls: [] as string[],
}))
vi.mock('api/reddit/jsonp', () => ({
  redditFetch: async (url: string) => {
    reddit.urls.push(url)
    const data = reddit.answer(url)
    if (data === undefined) {
      throw new Error('Could not connect to Reddit: jsonp script error')
    }
    return { ok: true, status: 200, json: async () => data }
  },
}))

const CACHE = 'FETCH_CACHE'
const DAY = 24 * 60 * 60
const about = (name: string | number) =>
  `https://www.reddit.com/user/user${name}/about/.json`

// localStorage with room for `quota` characters of keys and values, as
// browsers count it
const storage = (quota: number) => {
  const items = new Map<string, string>()
  const used = () =>
    [...items].reduce((sum, [k, v]) => sum + k.length + v.length, 0)
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => {
      v = String(v)
      const old = items.get(k)
      const room =
        quota - used() + (old === undefined ? 0 : k.length + old.length)
      if (k.length + v.length > room) {
        throw new DOMException(
          'The quota has been exceeded.',
          'QuotaExceededError'
        )
      }
      items.set(k, v)
    },
    removeItem: (k: string) => {
      items.delete(k)
    },
  }
}

const load = async ({
  quota = Infinity,
  items = {} as Record<string, string>,
} = {}) => {
  vi.resetModules()
  const store = storage(quota)
  for (const [k, v] of Object.entries(items)) {
    store.setItem(k, v)
  }
  vi.stubGlobal('window', { localStorage: store })
  const { fetchWithCache } = await import('api/common')
  return { fetchWithCache, store }
}

const kept = (store: ReturnType<typeof storage>) =>
  Object.keys(JSON.parse(store.getItem(CACHE) || '{}'))

// copies of the abouts of user0 to user<count - 1>, saved `ago` seconds ago,
// the last one newest
const savedCopies = (count: number, ago: number) => {
  const now = Math.floor(Date.now() / 1000)
  return JSON.stringify(
    Object.fromEntries(
      Array.from({ length: count }, (_, i) => [
        about(i),
        { data: { url: about(i) }, updated: now - ago - count + i },
      ])
    )
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  reddit.answer = url => ({ url })
  reddit.urls = []
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the copies of reads kept in localStorage', () => {
  it('keeps a copy for its age, then reads again', async () => {
    const { fetchWithCache } = await load()
    expect(await fetchWithCache(about(1), {}, DAY)).toEqual({ url: about(1) })
    vi.setSystemTime(Date.now() + (DAY - 60) * 1000)
    expect(await fetchWithCache(about(1), {}, DAY)).toEqual({ url: about(1) })
    expect(reddit.urls).toEqual([about(1)])
    vi.setSystemTime(Date.now() + 120 * 1000)
    await fetchWithCache(about(1), {}, DAY)
    expect(reddit.urls).toEqual([about(1), about(1)])
  })

  it('hands back the kept copy when a read fails', async () => {
    const { fetchWithCache } = await load({
      items: { [CACHE]: savedCopies(1, 2 * DAY) },
    })
    reddit.answer = () => undefined
    expect(await fetchWithCache(about(0), {}, DAY)).toEqual({ url: about(0) })
    expect(reddit.urls).toEqual([about(0)])
  })

  it('tells the caller when Reddit answered, not when a kept copy stood in', async () => {
    const { fetchWithCache } = await load({
      items: { [CACHE]: savedCopies(1, 2 * DAY) },
    })
    const answered = vi.fn()
    await fetchWithCache(about(1), {}, DAY, answered)
    expect(answered).toHaveBeenCalledTimes(1)
    // the copy it just kept
    await fetchWithCache(about(1), {}, DAY, answered)
    // a failed read, with a copy from two days ago standing in
    reddit.answer = () => undefined
    expect(await fetchWithCache(about(0), {}, DAY, answered)).toEqual({
      url: about(0),
    })
    expect(reddit.urls).toEqual([about(1), about(0)])
    expect(answered).toHaveBeenCalledTimes(1)
  })

  it('keeps the newest 30', async () => {
    const { fetchWithCache, store } = await load()
    for (let i = 0; i < 40; i++) {
      await fetchWithCache(about(i), {}, DAY)
      vi.setSystemTime(Date.now() + 1000)
    }
    expect(kept(store).sort()).toEqual(
      Array.from({ length: 30 }, (_, i) => about(i + 10)).sort()
    )
  })

  it('keeps both of two reads that come back together', async () => {
    const { fetchWithCache, store } = await load()
    await Promise.all([
      fetchWithCache(about('a'), {}, DAY),
      fetchWithCache(about('b'), {}, DAY),
    ])
    expect(kept(store).sort()).toEqual([about('a'), about('b')])
  })

  it('trims the copies earlier versions kept without a limit, at its next save', async () => {
    const { fetchWithCache, store } = await load({
      items: { [CACHE]: savedCopies(500, DAY) },
    })
    await fetchWithCache(about('new'), {}, DAY)
    // this read, and the 29 newest before it
    expect(kept(store).sort()).toEqual(
      [
        about('new'),
        ...Array.from({ length: 29 }, (_, i) => about(471 + i)),
      ].sort()
    )
  })

  it('frees the room those copies took once localStorage is full', async () => {
    const copies = savedCopies(500, DAY)
    const { fetchWithCache, store } = await load({
      quota: CACHE.length + copies.length,
      items: { [CACHE]: copies },
    })
    expect(() => store.setItem('hasVisitedSite', 'true')).toThrow()
    expect(await fetchWithCache(about('new'), {}, DAY)).toEqual({
      url: about('new'),
    })
    expect(kept(store)).toHaveLength(30)
    store.setItem('hasVisitedSite', 'true')
    expect(store.getItem('hasVisitedSite')).toBe('true')
  })

  it('still gives the page its read when the browser refuses to save it', async () => {
    // other data fills localStorage
    const { fetchWithCache, store } = await load({
      quota: 1000,
      items: { other: 'x'.repeat(995) },
    })
    expect(await fetchWithCache(about(1), {}, DAY)).toEqual({ url: about(1) })
    expect(store.getItem(CACHE)).toBeNull()
  })
})
