import { describe, expect, it } from 'vitest'
import { getKeyTrouble } from './status'

describe('what went wrong with an API key', () => {
  it('blames the key only when Reddit refused it', () => {
    for (const outcome of [
      'token mint failed (Unauthorized)',
      'token mint failed (unreadable or network)',
      'HTTP 401',
      'HTTP 403',
    ]) {
      expect(getKeyTrouble(outcome)).toBe('refused')
    }
    expect(getKeyTrouble('HTTP 429')).toBe('too_many')
    for (const outcome of ['HTTP 500', 'HTTP 503', 'network error']) {
      expect(getKeyTrouble(outcome)).toBe('no_answer')
    }
  })

  it('has nothing to say otherwise', () => {
    for (const outcome of ['untried', 'ok', 'HTTP 404']) {
      expect(getKeyTrouble(outcome)).toBe('')
    }
  })
})
