import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeJumpToLinked } from './jumpToLinked'

// A page goes to the comment its address names once, as soon as it is there.
// Then people read, and what comes in later doesn't take them back.

const page = vi.hoisted(() => ({
  // the comments on it
  has: [] as string[],
  jumps: [] as string[],
  // ends the movement of the last jump, with the page this far down
  arrive: (_scrollY: number) => {},
}))

vi.mock('utils', () => ({
  jumpToHash: (hash: string) => {
    if (!page.has.includes(hash)) {
      return undefined
    }
    page.jumps.push(hash)
    const onEnd: (() => void)[] = []
    const end = () => onEnd.splice(0).forEach(f => f())
    page.arrive = scrollY => {
      window.scrollY = scrollY
      end()
    }
    return { on: (_name: string, f: () => void) => onEnd.push(f), stop: end }
  },
}))

const LINKED = '#t1_linked'

const load = ({ hash = '', initialFocusCommentID = undefined } = {}) => {
  window.location.hash = hash
  return makeJumpToLinked({ getState: () => ({ initialFocusCommentID }) })
}

beforeEach(() => {
  page.has = [LINKED]
  page.jumps = []
  vi.stubGlobal('window', { location: { hash: '' }, scrollY: 0 })
})
afterEach(() => vi.unstubAllGlobals())

describe('the jump to what the address names', () => {
  it('goes there once, also for someone who is back at the top', () => {
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    page.arrive(800)
    window.scrollY = 0
    jumpToLinked()
    expect(page.jumps).toEqual([LINKED])
  })

  it('knows the comment from the address without a hash', () => {
    load({ initialFocusCommentID: 'linked' })({ isFirstView: true })
    expect(page.jumps).toEqual([LINKED])
  })

  it('goes to one that only came in later', () => {
    page.has = []
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    page.has = [LINKED]
    jumpToLinked()
    expect(page.jumps).toEqual([LINKED])
  })

  it('leaves someone who has scrolled where they are', () => {
    page.has = []
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    page.has = [LINKED]
    window.scrollY = 300
    jumpToLinked()
    expect(page.jumps).toEqual([])
  })

  it('aims again when more comes in on the way, as in a tab in the background', () => {
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    window.scrollY = 200
    jumpToLinked()
    expect(page.jumps).toEqual([LINKED, LINKED])
    page.arrive(800)
    jumpToLinked()
    expect(page.jumps).toEqual([LINKED, LINKED])
  })

  it('goes there later when the page was too short to move', () => {
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    page.arrive(0)
    jumpToLinked()
    expect(page.jumps).toEqual([LINKED, LINKED])
  })

  it('leaves someone alone who has gone on to another comment', () => {
    page.has = []
    const jumpToLinked = load({ hash: LINKED })
    jumpToLinked({ isFirstView: true })
    page.has = [LINKED, '#t1_other']
    window.location.hash = '#t1_other'
    jumpToLinked()
    expect(page.jumps).toEqual([])
  })

  it('does nothing on a page without a linked comment', () => {
    load()({ isFirstView: true })
    expect(page.jumps).toEqual([])
  })
})
