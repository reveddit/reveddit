import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FIRST_IDS, getFirstOpen } from './firstOpen'

vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))

const MINUTE = 60 * 1000

describe('getFirstOpen', () => {
  let stored: Record<string, string>
  beforeEach(() => {
    stored = {}
    vi.useFakeTimers()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored[key] ?? null,
        setItem: (key: string, value: string) => {
          stored[key] = value
        },
      },
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens the first answers on a first visit, also after a reload', () => {
    expect(getFirstOpen('', '')).toEqual(FIRST_IDS)
    vi.advanceTimersByTime(59 * MINUTE)
    expect(getFirstOpen('', '')).toEqual(FIRST_IDS)
  })

  it('opens none on a later visit', () => {
    getFirstOpen('', '')
    vi.advanceTimersByTime(60 * MINUTE)
    expect(getFirstOpen('', '')).toEqual([])
    vi.advanceTimersByTime(MINUTE)
    expect(getFirstOpen('', '')).toEqual([])
  })

  it('opens only the answer a link names, and none for a topic', () => {
    expect(getFirstOpen('#errors', 'errors')).toEqual(['errors'])
    expect(getFirstOpen('#removals', '')).toEqual([])
  })

  it('keeps the first answers open when someone went to a topic and reloads', () => {
    getFirstOpen('', '')
    vi.advanceTimersByTime(5 * MINUTE)
    expect(getFirstOpen('#removals', '')).toEqual(FIRST_IDS)
    expect(getFirstOpen('#errors', 'errors')).toEqual(['errors'])
    vi.advanceTimersByTime(60 * MINUTE)
    expect(getFirstOpen('#removals', '')).toEqual([])
  })

  it("doesn't take a visit by such a link for the first one", () => {
    getFirstOpen('#errors', 'errors')
    getFirstOpen('#removals', '')
    vi.advanceTimersByTime(120 * MINUTE)
    expect(getFirstOpen('', '')).toEqual(FIRST_IDS)
  })

  it('opens the first answers where nothing can be stored', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('blocked')
      },
    })
    expect(getFirstOpen('', '')).toEqual(FIRST_IDS)
    expect(getFirstOpen('#removals', '')).toEqual([])
  })
})
