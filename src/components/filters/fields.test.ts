import { describe, expect, it, vi } from 'vitest'
import { toNumber } from './fields'

vi.mock('state', () => ({ useGlobalStore: () => ({}) }))
vi.mock('contexts/page', () => ({ usePageType: () => 'user' }))

describe('what is typed into a number field', () => {
  it('takes numbers the way people write them', () => {
    expect(toNumber('12')).toBe('12')
    expect(toNumber('-4')).toBe('-4')
    expect(toNumber('0')).toBe('0')
    expect(toNumber('1,000')).toBe('1000')
    expect(toNumber(' 1 000 ')).toBe('1000')
    expect(toNumber('1k')).toBe('1000')
    expect(toNumber('1.5 K')).toBe('1500')
    expect(toNumber('2m')).toBe('2000000')
  })

  it('rounds to the side that keeps what was meant', () => {
    expect(toNumber('2.5')).toBe('3')
    expect(toNumber('2.5', Math.floor)).toBe('2')
  })

  it('has nothing for what is no number', () => {
    for (const text of ['', ' ', 'many', '5 points', '1k5', '-', '1..5']) {
      expect(toNumber(text)).toBe('')
    }
  })
})
