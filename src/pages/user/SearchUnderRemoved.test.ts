import { describe, expect, it, vi } from 'vitest'
import { getWhatCameOfIt } from './SearchUnderRemoved'

vi.mock('data_processing/removed_parents', () => ({}))
vi.mock('api/reddit/bridge', () => ({}))
vi.mock('api/reddit/status', () => ({}))

describe('what a search under removed comments says', () => {
  it('counts what it found among those it looked at', () => {
    expect(getWhatCameOfIt({ numChecked: 20, numShown: 18, numFound: 2 })).toBe(
      'Found 2 in the 20 newest replies.'
    )
    expect(getWhatCameOfIt({ numChecked: 1, numShown: 1, numFound: 0 })).toBe(
      'Found none in the newest reply.'
    )
  })

  it('doesn’t say that it found none where Reddit showed it nothing', () => {
    expect(getWhatCameOfIt({ numChecked: 5, numShown: 0, numFound: 0 })).toBe(
      "Reddit doesn't show the threads of the 5 newest replies."
    )
    expect(getWhatCameOfIt({ numChecked: 1, numShown: 0, numFound: 0 })).toBe(
      "Reddit doesn't show the thread of the newest reply."
    )
    expect(getWhatCameOfIt({ numChecked: 0, numShown: 0, numFound: 0 })).toBe(
      ''
    )
  })
})
