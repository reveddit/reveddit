import { describe, expect, it, vi } from 'vitest'
import { getPath } from './KarmaGraph'

// these pull in the site's components, and only the drawing is looked at here
vi.mock('utils', () => ({}))
vi.mock('./HistoryCard', () => ({}))
vi.mock('./KarmaHelp', () => ({}))

describe('the line of how much of the karma was removed', () => {
  it('goes from the lowest share at the bottom to the highest at the top', () => {
    expect(getPath([0.42, 0.84, 0.63])).toBe('M0,100L500,0L1000,50')
  })

  it('puts the points equally far apart', () => {
    expect(getPath([0, 1, 0, 1, 0]).match(/[\d.]+(?=,)/g)).toEqual([
      '0',
      '250',
      '500',
      '750',
      '1000',
    ])
  })

  it('is flat where they are all the same', () => {
    expect(getPath([0.5, 0.5, 0.5])).toBe('M0,50H1000')
  })
})
