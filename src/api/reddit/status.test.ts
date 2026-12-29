import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getKeyTrouble,
  getTechnicalDetails,
  getWhatFailed,
  recordTransport,
} from './status'

vi.mock('./extensionStatus', () => ({
  getShownExtensionStatus: () => 'running',
  getKnownExtensionVersion: () => '0.0.6.10',
}))

describe('what went wrong with an API key', () => {
  it('blames the key only when Reddit refused it', () => {
    for (const outcome of [
      'token mint failed (Unauthorized)',
      'token mint failed (unreadable or network)',
      'refused (401)',
      'refused (403)',
      'refused (404)',
    ]) {
      expect(getKeyTrouble(outcome)).toBe('refused')
    }
    expect(getKeyTrouble('HTTP 429')).toBe('too_many')
    for (const outcome of ['HTTP 500', 'HTTP 503', 'network error']) {
      expect(getKeyTrouble(outcome)).toBe('no_answer')
    }
  })

  it('has nothing to say otherwise', () => {
    for (const outcome of ['untried', 'ok', 'HTTP 403', 'HTTP 404']) {
      expect(getKeyTrouble(outcome)).toBe('')
    }
  })
})

describe('what a page says of a request that failed', () => {
  beforeEach(() => {
    recordTransport('bridge', 'untried')
    recordTransport('apikey', 'untried')
  })

  it('tells a refusal from no answer, over the extension', () => {
    for (const [outcome, words] of [
      ['refused (403)', /^Reddit refused the request\. $/],
      ['refused (404)', /^Reddit refused/],
      ['refused (no_pages)', /^Reddit refused/],
      ['refused (budget_exhausted)', /Wait a few minutes/],
      ['refused (busy)', /^Reddit didn't answer\. $/],
      ['no response', /^Reddit didn't answer/],
    ] as const) {
      recordTransport('bridge', outcome)
      expect(getWhatFailed()).toMatch(words)
    }
  })

  it('tells them apart with a key too, by what failed last', () => {
    recordTransport('apikey', 'HTTP 403')
    expect(getWhatFailed()).toMatch(/^Reddit refused/)
    recordTransport('bridge', 'ok')
    expect(getWhatFailed()).toMatch(/^Reddit refused/)
    // the extension asks in place of a key that Reddit refused
    recordTransport('apikey', 'refused (403)')
    recordTransport('bridge', 'no response')
    expect(getWhatFailed()).toMatch(/^Reddit didn't answer/)
  })

  it('names how that request ended, not the last one', () => {
    recordTransport('bridge', 'refused (403)')
    const problem = { hasApiKey: false, outcome: 'no response' }
    expect(getTechnicalDetails(problem)).toContain('Its request: no response.')
    expect(getTechnicalDetails({ hasApiKey: false })).toContain(
      'Its request: refused (403).'
    )
  })
})
