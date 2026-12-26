import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// How a thread asks for the words of the visitor's own removed comments
// (ownWords.ts): straight at the extension in Chrome and Edge, through its
// content script where nothing answers there, and only from 0.0.6.6 on.

const DEV_ID = 'flebbibjihapbjipljlfkokfejgaipil'
const NO_RECEIVER =
  'Could not establish connection. Receiving end does not exist.'
const ORIGIN = 'https://www.reveddit.com'
const NONE = Symbol('no answer')

const load = async ({ version = '0.0.6.6', chrome = null, relay = null }) => {
  vi.resetModules()
  const listeners: Array<(e: any) => void> = []
  const store = new Map([['notifierExtensionVersion', version]])
  const sent: any[] = []
  const posted: any[] = []
  const win: any = {
    location: {
      search: '',
      origin: ORIGIN,
      pathname: '/v/pics/comments/abc123/a_title/',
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
    postMessage: (data: any, origin: string) => {
      posted.push({ data, origin })
      if (relay && data.type === 'reveddit-own-words-request') {
        const reply = relay(data)
        setTimeout(() =>
          listeners.forEach(fn =>
            fn({
              source: win,
              data: { type: 'reveddit-own-words-response', id: data.id, reply },
            })
          )
        )
      }
    },
  }
  if (chrome) {
    const runtime: any = {
      sendMessage: (id: string, message: any, callback: any) => {
        const reply = chrome(message)
        sent.push({ id, message })
        if (reply === NONE) return
        setTimeout(() => {
          runtime.lastError = reply ? undefined : { message: NO_RECEIVER }
          callback(reply)
          runtime.lastError = undefined
        })
      },
    }
    win.chrome = { runtime }
  }
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', {
    documentElement: { dataset: { revedditExtension: version } },
    readyState: 'complete',
    addEventListener: () => {},
  })
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/146.0' })
  const status = await import('./extensionStatus')
  status.startExtensionCheck()
  store.set('notifierExtensionVersion', version)
  const { getOwnWords } = await import('./ownWords')
  return { getOwnWords, sent, posted }
}

async function settled<T>(promise: Promise<T>, ms = 300): Promise<T> {
  await vi.advanceTimersByTimeAsync(ms)
  return promise
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const WORDS = {
  ok: true,
  author: 'me',
  words: {
    t1_a: { body: 'Mine' },
    t3_abc123: { title: 'A title', selftext: '' },
  },
}
const FOUND = {
  t1_a: { author: 'me', body: 'Mine' },
  t3_abc123: { author: 'me', title: 'A title', selftext: '' },
}
const NAMES = ['t3_abc123', 't1_a', 't1_b', 't1_a']

describe('one’s own words in a thread', () => {
  it('are asked for at EXTENSION_ID in Chrome and Edge', async () => {
    const page = await load({ chrome: () => WORDS })
    expect(await settled(page.getOwnWords(NAMES))).toEqual(FOUND)
    const ids = ['t3_abc123', 't1_a', 't1_b']
    expect(page.sent.at(-1)).toEqual({
      id: DEV_ID,
      message: { action: 'own-words', ids },
    })
  })

  it('and through the content script where nothing answers there', async () => {
    const page = await load({ relay: () => WORDS })
    expect(await settled(page.getOwnWords(NAMES))).toEqual(FOUND)
    expect(page.posted.at(-1).data).toMatchObject({
      type: 'reveddit-own-words-request',
      ids: ['t3_abc123', 't1_a', 't1_b'],
    })
  })

  it('are not asked for with an older extension, or about nothing', async () => {
    const old = await load({ version: '0.0.6.5', chrome: () => WORDS })
    expect(await settled(old.getOwnWords(NAMES))).toEqual({})
    const page = await load({ chrome: () => WORDS })
    expect(await settled(page.getOwnWords(['t5_x', 'a b']))).toEqual({})
    for (const { sent } of [old, page]) {
      expect(sent.filter(s => s.message.action === 'own-words')).toEqual([])
    }
  })

  it('go in asks of up to 500, and one that fails leaves the others', async () => {
    const page = await load({
      chrome: ({ action, ids }) =>
        action !== 'own-words'
          ? WORDS
          : ids.includes('t1_0')
            ? { ok: false, error: 'bad_request' }
            : { ok: true, author: 'me', words: { [ids[0]]: { body: 'Mine' } } },
    })
    const names = Array.from({ length: 1001 }, (_, i) => `t1_${i}`)
    expect(await settled(page.getOwnWords(names))).toEqual({
      t1_500: { author: 'me', body: 'Mine' },
      t1_1000: { author: 'me', body: 'Mine' },
    })
  })

  it.each([
    [{ ok: false, error: 'forbidden' }],
    [{ ok: true, words: { t1_a: { body: 'No author' } } }],
    [
      {
        ok: true,
        author: 'me',
        words: { t1_a: { body: 5 }, t1_z: { body: 'x' } },
      },
    ],
    [{ ok: true, author: 'me' }],
    [{ ok: true, author: 'me', words: { t3_abc123: { title: 'Only that' } } }],
  ])('leave the page as it is after an answer like %j', async answer => {
    const page = await load({ chrome: () => answer })
    expect(await settled(page.getOwnWords(NAMES))).toEqual({})
  })
})
