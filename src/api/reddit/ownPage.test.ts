import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// How the site asks whose user page it shows (ownPage.ts): straight at the
// extension in Chrome and Edge, through its content script where nothing
// answers there, only from 0.0.6.6 on, and not for long.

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
    location: { search: '', origin: ORIGIN, pathname: '/y/someone/' },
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
      if (relay && data.type === 'reveddit-own-page-request') {
        const reply = relay(data)
        setTimeout(() =>
          listeners.forEach(fn =>
            fn({
              source: win,
              data: { type: 'reveddit-own-page-response', id: data.id, reply },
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
  const { getWhosePage } = await import('./ownPage')
  return { getWhosePage, sent, posted }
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

const SINCE = 1766480400000
const YES = { ok: true, own: 'yes', hiddenSince: SINCE }

describe('whose page it is', () => {
  it('is asked at EXTENSION_ID in Chrome and Edge', async () => {
    const page = await load({ chrome: () => YES })
    expect(await settled(page.getWhosePage('someone'))).toEqual({
      own: 'yes',
      hiddenSince: SINCE,
    })
    expect(page.sent).toEqual([
      { id: DEV_ID, message: { action: 'own-page', user: 'someone' } },
    ])
    expect(page.posted).toEqual([])
  })

  it.each([
    ['Firefox', null],
    ['a build with another ID', () => undefined],
  ])('is asked through the content script in %s', async (_, chrome) => {
    const page = await load({ chrome, relay: () => YES })
    expect(await settled(page.getWhosePage('someone'))).toEqual({
      own: 'yes',
      hiddenSince: SINCE,
    })
    expect(page.posted).toEqual([
      {
        data: {
          type: 'reveddit-own-page-request',
          id: expect.any(Number),
          user: 'someone',
        },
        origin: ORIGIN,
      },
    ])
  })

  it.each(['0.0.6.5', '0.0.6.4', '0.0.5.39'])(
    'isn’t asked of %s',
    async version => {
      const page = await load({ version, chrome: () => YES, relay: () => YES })
      expect(await settled(page.getWhosePage('someone'))).toEqual({
        own: 'unknown',
      })
      expect([page.sent, page.posted]).toEqual([[], []])
    }
  )

  it('isn’t waited for longer than 3 seconds', async () => {
    const page = await load({ chrome: () => NONE })
    let answer: any
    page.getWhosePage('someone').then(said => (answer = said))
    await vi.advanceTimersByTimeAsync(2900)
    expect(answer).toBeUndefined()
    await vi.advanceTimersByTimeAsync(200)
    expect(answer).toEqual({ own: 'unknown' })
  })

  it.each([
    [{ ok: true, own: 'no', hiddenSince: SINCE }, { own: 'no' }],
    [{ ok: true, own: 'yes', hiddenSince: 'today' }, { own: 'yes' }],
    [
      { ok: true, own: 'yes', hiddenSince: SINCE, suspended: true },
      { own: 'yes', hiddenSince: SINCE, suspended: true },
    ],
    [
      { ok: true, own: 'yes', hiddenSince: SINCE, suspended: 'yes' },
      { own: 'yes', hiddenSince: SINCE },
    ],
    [
      { ok: true, own: 'yes', hiddenSince: SINCE, unsure: true },
      { own: 'yes', hiddenSince: SINCE, unsure: true },
    ],
    [{ ok: true, own: 'yes', suspended: true, unsure: true }, { own: 'yes' }],
    [
      { ok: true, own: 'yes', unchecked: true },
      { own: 'yes', unchecked: true },
    ],
    [{ ok: true, own: 'yes', unchecked: 1 }, { own: 'yes' }],
    [{ ok: true, own: 'no', unchecked: true }, { own: 'no' }],
    [{ ok: true, own: 'unknown' }, { own: 'unknown' }],
    [{ ok: false, error: 'bad_request' }, { own: 'unknown' }],
  ])('reads %j as %j', async (reply, said) => {
    const page = await load({ chrome: () => reply })
    expect(await settled(page.getWhosePage('someone'))).toEqual(said)
  })
})
