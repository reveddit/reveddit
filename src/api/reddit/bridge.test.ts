import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// What the site asks the extension's bridge for (bridge.ts), and what it takes
// from the answer: straight at the extension in Chrome and Edge, through its
// content script where nothing answers there.

const NO_RECEIVER =
  'Could not establish connection. Receiving end does not exist.'
const ORIGIN = 'https://www.reveddit.com'
const THREAD = 'https://www.reddit.com/comments/abc123.json?limit=100'

const load = async (transport: 'chrome' | 'relay', answers: any[]) => {
  vi.resetModules()
  const listeners: Array<(e: any) => void> = []
  const store = new Map([['notifierExtensionVersion', '0.0.6.10']])
  const asked: any[] = []
  const answer = ({ url, own, subreddit }: any) => {
    asked.push({ url, own, subreddit })
    return answers.shift()
  }
  const runtime: any = {
    sendMessage: (_id: string, message: any, callback: any) => {
      const reply =
        transport === 'relay'
          ? undefined
          : message.action === 'version'
            ? { version: '0.0.6.10' }
            : answer(message)
      setTimeout(() => {
        runtime.lastError = reply ? undefined : { message: NO_RECEIVER }
        callback(reply)
        runtime.lastError = undefined
      })
    },
  }
  const win: any = {
    chrome: { runtime },
    location: {
      search: '',
      origin: ORIGIN,
      pathname: '/v/sub/comments/abc123',
    },
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
    },
    addEventListener: (type: string, fn: any) =>
      type === 'message' && listeners.push(fn),
    setInterval: (fn: any, ms: number) => globalThis.setInterval(fn, ms),
    clearInterval: (id: any) => globalThis.clearInterval(id),
    postMessage: (data: any) => {
      if (data.type === 'reveddit-bridge-request') {
        const reply = {
          type: 'reveddit-bridge-response',
          id: data.id,
          ...answer(data),
        }
        setTimeout(() =>
          listeners.forEach(fn => fn({ source: win, data: reply }))
        )
      }
    },
  }
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', {
    documentElement: { dataset: { revedditExtension: '0.0.6.10' } },
    readyState: 'complete',
    addEventListener: () => {},
  })
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/154.0' })
  const status = await import('./extensionStatus')
  status.startExtensionCheck()
  store.set('notifierExtensionVersion', '0.0.6.10')
  const { bridgeFetch } = await import('./bridge')
  const { getTransportStatus } = await import('./status')
  return { bridgeFetch, asked, getTransportStatus }
}

const run = async (promise: Promise<any>) => {
  const settled = promise.then(
    value => ({ value, error: undefined }),
    error => ({ error, value: undefined })
  )
  await vi.advanceTimersByTimeAsync(5000)
  return settled
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe.each(['chrome', 'relay'] as const)(
  'through %s, the bridge',
  transport => {
    it('hears which community a thread is in, also when it is asked again', async () => {
      const { bridgeFetch, asked } = await load(transport, [
        { ok: false, status: 0, error: 'busy', retryAfterMs: 1000 },
        { ok: true, status: 200, data: ['thread'] },
      ])
      const { value } = await run(bridgeFetch(THREAD, { subreddit: 'sub' }))
      expect(await value.json()).toEqual(['thread'])
      expect(asked).toEqual([
        { url: THREAD, own: undefined, subreddit: 'sub' },
        { url: THREAD, own: undefined, subreddit: 'sub' },
      ])
    })

    it('is asked for no community where the page knows none', async () => {
      const { bridgeFetch, asked } = await load(transport, [
        { ok: true, status: 200, data: [] },
      ])
      await run(bridgeFetch(THREAD))
      expect(asked).toEqual([
        { url: THREAD, own: undefined, subreddit: undefined },
      ])
    })

    it('says whether the answer comes from web pages, which show less', async () => {
      const { bridgeFetch } = await load(transport, [
        { ok: true, status: 200, data: [], from: 'pages' },
        { ok: true, status: 200, data: [] },
      ])
      const pages = await run(bridgeFetch(THREAD))
      const json = await run(bridgeFetch(THREAD))
      expect([pages, json].map(({ value }) => value.fromPages)).toEqual([
        true,
        false,
      ])
    })

    it('says whether the web page is gone as well', async () => {
      const { bridgeFetch, getTransportStatus } = await load(transport, [
        { ok: false, status: 404, data: null, gone: true },
        { ok: false, status: 404, data: null },
      ])
      const both = await run(bridgeFetch(THREAD))
      const jsonAlone = await run(bridgeFetch(THREAD))
      expect(both.error).toMatchObject({ status: 404, gone: true })
      expect(jsonAlone.error).toMatchObject({ status: 404, gone: false })
      expect(getTransportStatus('bridge')).toBe('refused (404)')
    })

    it('says of a refusal whether it is that of the web page', async () => {
      const { bridgeFetch } = await load(transport, [
        { ok: false, status: 404, data: null, from: 'pages' },
        { ok: false, status: 404, data: null },
      ])
      const page = await run(bridgeFetch(THREAD))
      const data = await run(bridgeFetch(THREAD))
      expect([page, data].map(({ error }) => error.fromPages)).toEqual([
        true,
        false,
      ])
    })

    it('says of each request how it ended', async () => {
      const { bridgeFetch, getTransportStatus } = await load(transport, [
        { ok: false, status: 0, error: 'budget_exhausted' },
        { ok: false, status: 403, data: null },
      ])
      const spent = await run(bridgeFetch(THREAD))
      const refused = await run(bridgeFetch(THREAD))
      expect(spent.error.outcome).toBe('refused (budget_exhausted)')
      expect(refused.error.outcome).toBe('refused (403)')
      expect(getTransportStatus('bridge')).toBe('refused (403)')
    })
  }
)
