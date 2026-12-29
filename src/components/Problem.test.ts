import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recordTransport } from 'api/reddit/status'
import { getTrouble } from './Problem'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('state', () => ({}))
vi.mock('contexts/modal', () => ({ default: {} }))
vi.mock('contexts/page', () => ({}))
vi.mock('api/reddit/bridge', () => ({ extensionSupportsBridge: () => true }))
vi.mock('api/reddit/extensionStatus', () => ({
  getShownExtensionStatus: () => 'running',
  getKnownExtensionVersion: () => '0.0.6.10',
}))
vi.mock('components/Example', () => ({}))
vi.mock('components/Headline', () => ({}))
vi.mock('components/LoadState', () => ({}))
vi.mock('components/TurnOnHelp', () => ({}))
vi.mock('components/WhyExtension', () => ({}))
vi.mock('components/ui/Links', () => ({ NewWindowLink: () => null }))
vi.mock('components/ui/Extensions', () => ({}))

// A page sends several requests, and the last to end isn't always its own
describe('what a page says of its request that failed', () => {
  beforeEach(() => recordTransport('bridge', 'refused (403)'))

  it('goes by how that one ended', () => {
    const problem = { isConnection: true, outcome: 'refused (busy)' }
    expect(getTrouble(problem).title).toMatch(/^The extension is checking/)
    expect(getTrouble({ ...problem, outcome: 'refused (404)' }).title).toBe(
      'Reddit refused this request'
    )
  })

  it('goes by the last one where it has no other', () => {
    for (const problem of [{ isConnection: true }, null, undefined]) {
      expect(getTrouble(problem).title).toBe('Reddit refused this request')
    }
  })
})
