import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The extension turned off, on, or added while a page is open, against a
// window and a document of plain objects

const VERSION = 'notifierExtensionVersion'
const PRESENT = 'hasNotifierExtension'
const CHROME = 'Mozilla/5.0 Chrome/159.0.0.0 Safari/537.36'
const FIREFOX = 'Mozilla/5.0 Firefox/154.0'

const load = async ({
  mark = null as string | null,
  userAgent = FIREFOX,
  // what answers {action: 'version'} in a Chromium browser
  answers = null as (() => string | null) | null,
} = {}) => {
  vi.resetModules()
  const listeners: Record<string, Array<(e: any) => void>> = {}
  const addEventListener = (type: string, fn: any) =>
    (listeners[type] ??= []).push(fn)
  const store = new Map<string, string>()
  const runtime: any = {
    lastError: undefined,
    sendMessage: (_id: string, _message: any, callback: any) => {
      const version = answers()
      runtime.lastError = version ? undefined : { message: 'none' }
      callback(version ? { version } : undefined)
      runtime.lastError = undefined
    },
  }
  const doc: any = {
    documentElement: {
      dataset: mark
        ? { revedditExtension: mark, revedditExtensionStore: 'chrome' }
        : {},
    },
    readyState: 'complete',
    visibilityState: 'visible',
    addEventListener,
  }
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
    },
    addEventListener,
    setInterval: (fn: any, ms: number) => globalThis.setInterval(fn, ms),
    clearInterval: (id: any) => globalThis.clearInterval(id),
    ...(answers && { chrome: { runtime } }),
  })
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', { userAgent })
  const status = await import('./extensionStatus')
  status.startExtensionCheck()
  const happen = (type: string, event = {}) =>
    (listeners[type] || []).forEach(fn => fn(event))
  return { status, store, doc, happen }
}

const giveUp = () => vi.advanceTimersByTimeAsync(5000)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('turned off while the page is open', () => {
  it('leaves nothing behind that says it runs', async () => {
    const { status, store, doc, happen } = await load({ mark: '0.0.6.5' })
    store.set(PRESENT, 'true')
    store.set(VERSION, '0.0.6.5')
    await giveUp()
    expect(status.getExtensionStatus()).toBe('running')

    status.noteExtensionStopped()
    expect(status.getExtensionStatus()).toBe('not-running')
    expect(doc.documentElement.dataset).toEqual({})
    expect(store.has(VERSION) || store.has(PRESENT)).toBe(false)

    happen('focus')
    happen('visibilitychange')
    expect(status.getExtensionStatus()).toBe('not-running')
    // still known, for what the page says about it
    expect(status.getKnownExtensionVersion()).toBe('0.0.6.5')
  })

  it('runs again once Chrome gets an answer', async () => {
    let version: string | null = '0.0.6.5'
    const { status, happen } = await load({
      mark: version,
      userAgent: CHROME,
      answers: () => version,
    })
    version = null
    status.noteExtensionStopped()
    happen('focus')
    expect(status.getExtensionStatus()).toBe('not-running')
    version = '0.0.6.6'
    happen('focus')
    expect(status.getExtensionStatus()).toBe('running')
    expect(status.getRunningExtensionVersion()).toBe('0.0.6.6')
  })
})

describe('added or turned on while the page is open', () => {
  it('is seen by its new mark', async () => {
    const { status, doc, happen } = await load()
    await giveUp()
    expect(status.getExtensionStatus()).toBe('absent')
    expect(await status.extensionRelayReady()).toBe(false)
    doc.documentElement.dataset.revedditExtension = '0.0.6.5'
    happen('visibilitychange')
    expect(status.getExtensionStatus()).toBe('running')
    expect(await status.extensionRelayReady()).toBe(true)
  })

  it('is seen by the stamp another tab gets, once the version is there', async () => {
    const { status, store, happen } = await load()
    await giveUp()
    store.set(PRESENT, 'true')
    happen('storage', { key: PRESENT, newValue: 'true' })
    expect(status.getExtensionStatus()).toBe('absent')
    store.set(VERSION, '0.0.6.5')
    happen('storage', { key: VERSION, newValue: '0.0.6.5' })
    expect(status.getExtensionStatus()).toBe('running')
    expect(status.getRunningExtensionVersion()).toBe('0.0.6.5')
  })

  it('is not seen in a stamp that is taken away', async () => {
    const { status, happen } = await load()
    await giveUp()
    happen('storage', { key: VERSION, newValue: null })
    expect(status.getExtensionStatus()).toBe('absent')
  })
})
