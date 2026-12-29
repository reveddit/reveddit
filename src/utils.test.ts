import { describe, expect, it, vi } from 'vitest'
import { getPrettyTimeLength, itemIsCollapsed } from './utils'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))

describe('how long something took', () => {
  it('counts one second as one, and nothing below zero', () => {
    expect(getPrettyTimeLength(1)).toBe('1 second')
    expect(getPrettyTimeLength(1.4)).toBe('1 second')
    expect(getPrettyTimeLength(2)).toBe('2 seconds')
    expect(getPrettyTimeLength(0)).toBe('0 seconds')
    expect(getPrettyTimeLength(-40)).toBe('0 seconds')
  })

  it('goes from one unit to the next', () => {
    expect(getPrettyTimeLength(59.6)).toBe('1 minute')
    expect(getPrettyTimeLength(3600)).toBe('1 hour')
    expect(getPrettyTimeLength(15 * 3600 + 120)).toBe('15 hours, 2 minutes')
  })
})

describe('a comment that others see folded', () => {
  const folded = { collapsed: true, score: 1 }

  it('is one with points, still up', () => {
    expect(itemIsCollapsed(folded)).toBe(true)
    for (const more of [{ score: 0 }, { removed: true }, { locked: true }]) {
      expect(itemIsCollapsed({ ...folded, ...more })).toBe(false)
    }
  })

  it('isn’t one pinned to its thread, as AutoModerator’s often is', () => {
    expect(itemIsCollapsed({ ...folded, stickied: true })).toBe(false)
  })
})
