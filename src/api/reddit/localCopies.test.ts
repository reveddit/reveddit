import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DOMParser } from 'linkedom'

// The extension's two transports (bridge.ts), its version gate and its
// refusals, against a page of plain objects: a fake window, document and
// chrome.runtime, and a content script that answers the relay.

const ORIGIN = 'https://www.reveddit.com'
const THREAD = '/v/test/comments/abc123/a_thread/'
const PROFILE = '/y/someone/'
// vite.config.js's EXTENSION_ID outside production
const DEV_ID = 'flebbibjihapbjipljlfkokfejgaipil'
const NO_RECEIVER =
  'Could not establish connection. Receiving end does not exist.'
const NONE = Symbol('no answer')
const MISSING = Symbol('nothing installed at the id')

type Answerer = (message: any) => any

const page = ({
  mark = null as string | null,
  stamp = null as string | null,
  chrome = null as Answerer | null,
  relay = null as Answerer | null,
  search = '',
  lastSeen = null as string | null,
} = {}) => {
  const listeners: Array<(e: any) => void> = []
  const store = new Map<string, string>()
  if (lastSeen) {
    // a version that ran here on an earlier visit, marking its pages
    store.set(
      'revedditExtensionLastSeen',
      JSON.stringify({ version: lastSeen, at: Date.now(), marked: true })
    )
  }
  const sent: any[] = []
  const posted: any[] = []
  const dispatchFrom = (source: any, data: any) =>
    listeners.forEach(fn => fn({ source, data }))
  const dispatch = (data: any) => dispatchFrom(win, data)
  const win: any = {
    location: { search, origin: ORIGIN, pathname: THREAD },
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
    },
    addEventListener: (type: string, fn: any) => {
      if (type === 'message') {
        listeners.push(fn)
      }
    },
    setInterval: (fn: any, ms: number) => globalThis.setInterval(fn, ms),
    clearInterval: (id: any) => globalThis.clearInterval(id),
    postMessage: (data: any, origin: string) => {
      posted.push({ data, origin })
      // The page hears its own request too
      dispatch(data)
      if (relay && data?.type === 'reveddit-copies-request') {
        const reply = relay(data.message)
        if (reply !== NONE) {
          setTimeout(() =>
            dispatch({ type: 'reveddit-copies-response', id: data.id, reply })
          )
        }
      }
    },
  }
  if (chrome) {
    const runtime: any = {
      lastError: undefined,
      sendMessage: (id: string, message: any, callback: any) => {
        sent.push({ id, message })
        const reply = chrome(message)
        if (reply === NONE) {
          return
        }
        setTimeout(() => {
          if (reply === MISSING) {
            runtime.lastError = { message: NO_RECEIVER }
            callback(undefined)
            runtime.lastError = undefined
          } else {
            callback(reply)
          }
        })
      },
    }
    win.chrome = { runtime }
  }
  const doc = {
    documentElement: {
      dataset: mark ? { revedditExtension: mark } : {},
    },
    readyState: 'complete',
    addEventListener: () => {},
  }
  return { win, doc, store, sent, posted, dispatch, dispatchFrom, stamp }
}

const load = async (options: Parameters<typeof page>[0] = {}) => {
  vi.resetModules()
  const p = page(options)
  vi.stubGlobal('window', p.win)
  vi.stubGlobal('document', p.doc)
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/146.0' })
  const status = await import('./extensionStatus')
  status.startExtensionCheck()
  if (p.stamp) {
    // The content script stamps the page as it starts relaying
    p.store.set('notifierExtensionVersion', p.stamp)
  }
  const copies = await import('./localCopies')
  return { ...p, copies }
}

// The vite config parses .ts as tsx, so no generic arrow here
async function settled<T>(promise: Promise<T>, ms = 300): Promise<T> {
  await vi.advanceTimersByTimeAsync(ms)
  return promise
}

const COPY = {
  id: 't1_abc',
  author: 'someone',
  html: '<p>kept words</p>',
  created: 1765000000000,
  score: 12,
  readAt: 1765100000000,
  removedAt: 1765200000000,
}

const POST = {
  id: 't3_abc123',
  author: 'someone',
  title: 'A kept title',
  html: '<p>kept words</p>',
  link: 'https://example.com/story',
  readAt: 1765100000000,
  removedAt: 1765200000000,
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('transports', () => {
  it('asks at EXTENSION_ID in Chrome and Edge, and keeps only ids it asked', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => ({ ok: true, ids: ['t1_b', 't1_notasked'] }),
    })
    const answer = await settled(p.copies.localCopyIds(['t1_a', 't1_b']))
    expect(answer).toEqual({ ok: true, ids: ['t1_b'] })
    expect(p.sent).toEqual([
      {
        id: DEV_ID,
        message: { action: 'local-copies', ids: ['t1_a', 't1_b'] },
      },
    ])
    expect(p.posted).toEqual([])
  })

  it('goes to the relay when nothing answers at EXTENSION_ID, and stays there', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => MISSING,
      relay: message =>
        message.action === 'local-copy'
          ? { ok: true, copy: COPY }
          : { ok: true, ids: ['t1_abc'] },
    })
    expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
      ok: true,
      ids: ['t1_abc'],
    })
    expect(await settled(p.copies.localCopy('t1_abc'))).toEqual({
      ok: true,
      copy: COPY,
    })
    expect(p.sent).toHaveLength(1)
    expect(p.posted.map(({ data, origin }) => [data, origin])).toEqual([
      [
        {
          type: 'reveddit-copies-request',
          id: expect.any(Number),
          message: { action: 'local-copies', ids: ['t1_abc'] },
        },
        ORIGIN,
      ],
      [
        {
          type: 'reveddit-copies-request',
          id: expect.any(Number),
          message: { action: 'local-copy', id: 't1_abc' },
        },
        ORIGIN,
      ],
    ])
  })

  it('relays in Firefox once the content script has started', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      relay: () => ({ ok: true, ids: [] }),
    })
    expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
      ok: true,
      ids: [],
    })
    expect(p.posted).toHaveLength(1)
  })

  it('takes a response only from this window and of its own type', async () => {
    const p = await load({ mark: '0.0.6.2', stamp: '0.0.6.2' })
    const asking = p.copies.localCopy('t1_abc')
    await vi.advanceTimersByTimeAsync(300)
    const { id } = p.posted[0].data
    const response = { type: 'reveddit-copies-response', id }
    const forged = { ...response, reply: { ok: false, error: 'forged' } }
    p.dispatchFrom({}, forged)
    p.dispatch({ ...forged, type: 'reveddit-bridge-response' })
    await vi.advanceTimersByTimeAsync(0)
    p.dispatch({ ...response, reply: { ok: true, copy: COPY } })
    expect(await asking).toEqual({ ok: true, copy: COPY })
  })

  it('gives up after 10 seconds without an answer', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => NONE,
    })
    const asking = p.copies.localCopyIds(['t1_abc'])
    await vi.advanceTimersByTimeAsync(9000)
    let done = false
    asking.then(() => (done = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBe(false)
    expect(await settled(asking, 1100)).toEqual({
      ok: false,
      error: 'unavailable',
    })
  })
})

describe('version gate', () => {
  it.each(['0.0.6.1', '0.0.5.39', '0.0.6'])(
    'asks nothing of %s',
    async version => {
      const p = await load({
        mark: version,
        stamp: version,
        chrome: () => ({ ok: true, ids: ['t1_abc'] }),
        relay: () => ({ ok: true, ids: ['t1_abc'] }),
      })
      expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
        ok: false,
        error: 'unavailable',
      })
      expect(await settled(p.copies.localCopy('t1_abc'))).toEqual({
        ok: false,
        error: 'unavailable',
      })
      expect(p.sent).toEqual([])
      expect(p.posted).toEqual([])
    }
  )

  it.each(['0.0.6.2', '0.0.6.10', '0.0.7.0', '0.1'])(
    'asks %s',
    async version => {
      const p = await load({
        mark: version,
        stamp: version,
        chrome: () => ({ ok: true, ids: [] }),
      })
      await settled(p.copies.localCopyIds(['t1_abc']))
      expect(p.sent).toHaveLength(1)
    }
  )

  it('asks nothing of a version only seen here before', async () => {
    const p = await load({
      lastSeen: '0.0.6.2',
      chrome: message =>
        message.action === 'version' ? NONE : { ok: true, ids: ['t1_abc'] },
      relay: () => ({ ok: true, ids: ['t1_abc'] }),
    })
    expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
      ok: false,
      error: 'unavailable',
    })
    expect(p.sent.map(({ message }) => message.action)).toEqual(['version'])
    expect(p.posted).toEqual([])
  })

  it('asks nothing with no extension running', async () => {
    const p = await load({
      chrome: () => MISSING,
      relay: () => ({ ok: true, ids: [] }),
    })
    expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
      ok: false,
      error: 'unavailable',
    })
    // only the status check's own question
    expect(p.sent.map(({ message }) => message.action)).toEqual(['version'])
    expect(p.posted).toEqual([])
  })

  it('asks nothing while previewing a state (?extension_test=on)', async () => {
    const p = await load({
      search: '?extension_test=on',
      relay: () => ({ ok: true, ids: [] }),
    })
    await settled(p.copies.localCopyIds(['t1_abc']))
    expect(p.posted).toEqual([])
  })
})

// 0.0.6.2 to 0.0.6.8 refuse an ask that names a post, whole
describe('version gate for posts', () => {
  it.each(['0.0.6.2', '0.0.6.8'])(
    'asks %s for comments alone',
    async version => {
      const p = await load({
        mark: version,
        stamp: version,
        chrome: message => ({ ok: true, ids: message.ids }),
      })
      const unavailable = { ok: false, error: 'unavailable' }
      expect(await settled(p.copies.localCopyIds(['t3_abc123']))).toEqual(
        unavailable
      )
      expect(await settled(p.copies.localCopy('t3_abc123'))).toEqual(
        unavailable
      )
      expect(
        await settled(p.copies.localCopyIds(['t1_abc', 't3_abc123']))
      ).toEqual(unavailable)
      expect(p.sent).toEqual([])
      p.copies.noteRemoved('t3_abc123')
      p.copies.noteRemoved('t1_abc')
      await vi.advanceTimersByTimeAsync(300)
      expect(p.sent.map(({ message }) => message.ids)).toEqual([['t1_abc']])
      expect(p.copies.heldCopy('t1_abc')).toBe('words')
      expect(p.copies.heldCopy('t3_abc123')).toBeUndefined()
    }
  )

  it.each(['0.0.6.9', '0.0.7.0'])('asks %s for both', async version => {
    const p = await load({
      mark: version,
      stamp: version,
      chrome: message =>
        message.action === 'local-copy'
          ? { ok: true, copy: POST }
          : { ok: true, ids: message.ids },
    })
    p.copies.noteRemoved('t3_abc123')
    p.copies.noteRemoved('t1_abc')
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids)).toEqual([
      ['t1_abc'],
      ['t3_abc123'],
    ])
    expect(p.copies.heldCopy('t1_abc')).toBe('words')
    expect(p.copies.heldCopy('t3_abc123')).toBe('words')
    expect(await settled(p.copies.localCopy('t3_abc123'))).toEqual({
      ok: true,
      copy: POST,
    })
  })

  it('learns which posts were kept with no text, and which of those have a link', async () => {
    let more: any = {
      linkOnly: ['t3_b', 't3_other'],
      titleOnly: ['t3_c', 't3_other'],
    }
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: message => ({ ok: true, ids: message.ids, ...more }),
    })
    const ids = ['t3_a', 't3_b', 't3_c']
    expect(await settled(p.copies.localCopyIds(ids))).toEqual({
      ok: true,
      ids,
      linkOnly: ['t3_b'],
      titleOnly: ['t3_c'],
    })
    ids.forEach(id => p.copies.noteRemoved(id))
    await vi.advanceTimersByTimeAsync(300)
    expect(ids.map(id => p.copies.heldCopy(id))).toEqual([
      'words',
      'link',
      'title',
    ])
    more = { linkOnly: 't3_b', titleOnly: { t3_c: true } }
    expect(await settled(p.copies.localCopyIds(ids))).toEqual({ ok: true, ids })
  })
})

describe('refusals and checks', () => {
  it.each(['off', 'unsupported_context', 'forbidden', 'bad_request'])(
    'passes on %s',
    async error => {
      const p = await load({
        mark: '0.0.6.2',
        stamp: '0.0.6.2',
        chrome: () => ({ ok: false, error }),
      })
      expect(await settled(p.copies.localCopyIds(['t1_abc']))).toEqual({
        ok: false,
        error,
      })
      expect(await settled(p.copies.localCopy('t1_abc'))).toEqual({
        ok: false,
        error,
      })
    }
  )

  it('passes on not_found for a copy', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => ({ ok: false, error: 'not_found' }),
    })
    expect(await settled(p.copies.localCopy('t1_abc'))).toEqual({
      ok: false,
      error: 'not_found',
    })
  })

  it.each([
    ['another id', { ...COPY, id: 't1_other' }],
    ['no words', { ...COPY, html: '' }],
    ['no read time', { ...COPY, readAt: undefined }],
    ['a score that is no number', { ...COPY, score: '12' }],
  ])('takes no copy with %s', async (_name, copy) => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => ({ ok: true, copy }),
    })
    expect(await settled(p.copies.localCopy('t1_abc'))).toEqual({
      ok: false,
      error: 'unavailable',
    })
  })

  // Reddit writes over the title of a post it removed, so one with no text has
  // that to show
  it.each([
    ['with a title, text and a link', POST, true],
    ['with no text', { ...POST, html: '' }, true],
    ['with no link', { ...POST, link: undefined }, true],
    ['with no title', { ...POST, title: undefined }, false],
    ['with an empty title', { ...POST, title: '' }, false],
    ['with a link that is no text', { ...POST, link: 7 }, false],
    ['of another post', { ...POST, id: 't3_other' }, false],
  ])('judges a post’s copy %s', async (_name, copy, taken) => {
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: () => ({ ok: true, copy }),
    })
    expect(await settled(p.copies.localCopy('t3_abc123'))).toEqual(
      taken ? { ok: true, copy } : { ok: false, error: 'unavailable' }
    )
  })

  it('sends only comment and post ids, and no more than 500', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => ({ ok: true, ids: [] }),
    })
    await settled(
      p.copies.localCopyIds([
        't1_ok',
        't5_subreddit',
        'T1_UPPER',
        't1_' + 'a'.repeat(14),
        't1_ok',
      ])
    )
    expect(p.sent.map(({ message }) => message.ids)).toEqual([['t1_ok']])
    const many = Array.from({ length: 501 }, (_, i) => `t1_${i.toString(36)}`)
    expect(await settled(p.copies.localCopyIds(many))).toEqual({
      ok: false,
      error: 'bad_request',
    })
    expect(await settled(p.copies.localCopy('t5_subreddit'))).toEqual({
      ok: false,
      error: 'bad_request',
    })
    expect(p.sent).toHaveLength(1)
  })
})

describe('asking for the comments and posts a page shows', () => {
  const note = (p: any, ids: string[], path?: string) =>
    ids.forEach(id => p.copies.noteRemoved(id, path))
  const held = (p: any, ids: string[], path?: string) =>
    ids.filter(id => p.copies.heldCopy(id, path))

  it('asks once per comment, in batches of at most 500', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: message => ({ ok: true, ids: message.ids.slice(0, 1) }),
    })
    const ids = Array.from({ length: 1200 }, (_, i) => `t1_${i.toString(36)}`)
    note(p, ids)
    note(p, ids)
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids.length)).toEqual([
      500, 500, 200,
    ])
    expect(held(p, ids)).toEqual([ids[0], ids[500], ids[1000]])
    note(p, [ids[3]])
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent).toHaveLength(3)
  })

  it('asks for posts apart from comments, each in batches of at most 500', async () => {
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: message => ({ ok: true, ids: message.ids.slice(0, 1) }),
    })
    const both = Array.from({ length: 1100 }, (_, i) =>
      i % 2 ? `t1_${i.toString(36)}` : `t3_${i.toString(36)}`
    )
    note(p, both)
    await vi.advanceTimersByTimeAsync(300)
    expect(
      p.sent.map(({ message }) => [message.ids.length, message.ids[0]])
    ).toEqual([
      [500, both[1]],
      [50, both[1001]],
      [500, both[0]],
      [50, both[1000]],
    ])
    expect(held(p, both)).toEqual([both[0], both[1], both[1000], both[1001]])
  })

  it('asks for no post of a page left while its comments were asked for', async () => {
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: message => {
        p.win.location.pathname = PROFILE
        return { ok: true, ids: message.ids }
      },
    })
    note(p, ['t3_abc123', 't1_a'], THREAD)
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids)).toEqual([['t1_a']])
    p.win.location.pathname = THREAD
    note(p, ['t3_abc123', 't1_a'], THREAD)
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids)).toEqual([
      ['t1_a'],
      ['t3_abc123'],
    ])
  })

  // The extension answers for the address its sender shows
  it('asks afresh at each address, and never for a page already left', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: message => ({ ok: true, ids: message.ids }),
    })
    note(p, ['t1_a', 't1_b'])
    // the site moves on before the ask goes
    p.win.location.pathname = PROFILE
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent).toEqual([])
    note(p, ['t1_a'])
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids)).toEqual([['t1_a']])
    expect(held(p, ['t1_a', 't1_b'], PROFILE)).toEqual(['t1_a'])
    expect(held(p, ['t1_a', 't1_b'], THREAD)).toEqual([])
    // back on the thread, its comments are asked about again
    p.win.location.pathname = THREAD
    note(p, ['t1_a', 't1_b'], THREAD)
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent.map(({ message }) => message.ids)).toEqual([
      ['t1_a'],
      ['t1_a', 't1_b'],
    ])
    expect(held(p, ['t1_a', 't1_b'], THREAD)).toEqual(['t1_a', 't1_b'])
  })

  // Context, Permalink and Parent change the address, not the thread
  it('takes a thread for one page, whichever comment its address names', async () => {
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: message => ({ ok: true, ids: message.ids }),
    })
    note(p, ['t3_abc123'], THREAD)
    // on to one of its comments before the ask goes
    const comment = THREAD.replace('abc123', 'ABC123') + 'xyz/'
    p.win.location.pathname = comment
    await vi.advanceTimersByTimeAsync(300)
    expect(held(p, ['t3_abc123'], THREAD)).toEqual(['t3_abc123'])
    expect(held(p, ['t3_abc123'], comment)).toEqual(['t3_abc123'])
    note(p, ['t3_abc123'], comment)
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent).toHaveLength(1)
    for (const other of ['/v/test/comments/', '/v/test/comments/abc1234/x/']) {
      expect(held(p, ['t3_abc123'], other), other).toEqual([])
    }
  })

  // The extension answers for the page shown when the ask reaches it
  it('asks again about what it asked as the page was left', async () => {
    let shown = THREAD
    const p = await load({
      mark: '0.0.6.9',
      stamp: '0.0.6.9',
      chrome: message => {
        // the visitor goes on before the ask gets there
        p.win.location.pathname = shown
        return { ok: true, ids: shown === THREAD ? message.ids : [] }
      },
    })
    shown = '/about/faq/'
    note(p, ['t1_a'], THREAD)
    await vi.advanceTimersByTimeAsync(300)
    expect(held(p, ['t1_a'], THREAD)).toEqual([])
    // and comes back
    shown = p.win.location.pathname = THREAD
    note(p, ['t1_a'], THREAD)
    await vi.advanceTimersByTimeAsync(300)
    expect(held(p, ['t1_a'], THREAD)).toEqual(['t1_a'])
    expect(p.sent).toHaveLength(2)
  })

  it('asks again about comments whose ask went unanswered, when they show again', async () => {
    let reply: any = NONE
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => reply,
    })
    note(p, ['t1_a'])
    await vi.advanceTimersByTimeAsync(10500)
    expect(p.sent).toHaveLength(1)
    expect(held(p, ['t1_a'])).toEqual([])
    reply = { ok: true, ids: ['t1_a'] }
    note(p, ['t1_a'])
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent).toHaveLength(2)
    expect(held(p, ['t1_a'])).toEqual(['t1_a'])
  })

  // How the extension answers a private window, a container tab or keeping
  // copies switched off, so the page can't tell those from nothing kept
  it('shows nothing for an empty answer', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: () => ({ ok: true, ids: [] }),
    })
    note(p, ['t1_a'])
    await vi.advanceTimersByTimeAsync(300)
    expect(p.sent).toHaveLength(1)
    expect(held(p, ['t1_a'])).toEqual([])
  })
})

describe("keeping the copy out of the site's data", () => {
  it('sends nothing and stores nothing while asking and revealing', async () => {
    const p = await load({
      mark: '0.0.6.2',
      stamp: '0.0.6.2',
      chrome: message =>
        message.action === 'local-copy'
          ? { ok: true, copy: COPY }
          : { ok: true, ids: ['t1_abc'] },
    })
    await vi.advanceTimersByTimeAsync(300)
    const fetch = vi.fn()
    const sendBeacon = vi.fn()
    const xhr = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('XMLHttpRequest', xhr)
    vi.stubGlobal('navigator', { userAgent: 'Firefox/146.0', sendBeacon })
    vi.stubGlobal('DOMParser', DOMParser)
    p.win.history = { pushState: vi.fn(), replaceState: vi.fn() }
    const stored = new Map(p.store)
    const setItem = vi.spyOn(p.win.localStorage, 'setItem')
    const removeItem = vi.spyOn(p.win.localStorage, 'removeItem')

    p.copies.noteRemoved('t1_abc')
    await vi.advanceTimersByTimeAsync(300)
    expect(p.copies.heldCopy('t1_abc')).toBe('words')
    const answer = await settled(p.copies.localCopy('t1_abc'))
    expect(answer).toEqual({ ok: true, copy: COPY })
    const { localCopyWords } =
      await import('../../components/comment/localCopyHTML')
    localCopyWords(COPY.html)

    expect(fetch).not.toHaveBeenCalled()
    expect(xhr).not.toHaveBeenCalled()
    expect(sendBeacon).not.toHaveBeenCalled()
    expect(p.win.history.pushState).not.toHaveBeenCalled()
    expect(p.win.history.replaceState).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
    expect(removeItem).not.toHaveBeenCalled()
    expect(p.store).toEqual(stored)
    expect(p.win.location.pathname).toBe(THREAD)
  })
})
