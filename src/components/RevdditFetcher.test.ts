import { describe, expect, it, vi } from 'vitest'
import { getLoadProblem } from './RevdditFetcher'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/layout/DefaultLayout', () => ({}))
vi.mock('components/filters', () => ({}))
// read as the modules load
vi.hoisted(() =>
  vi.stubGlobal('window', {
    localStorage: { getItem: () => null },
    location: { search: '' },
  })
)

describe('why Reddit refused a page', () => {
  const refusal = (reason?: string) => ({
    ...(reason && { reason }),
    message: 'Forbidden',
    error: 403,
  })
  // as the extension passes Reddit's answer on, and as a key gets it
  const byExtension = data => ({ message: 'refused', status: 403, data })
  const byKey = data => data

  it.each([
    ['the extension', byExtension],
    ['a key', byKey],
  ])('is the reason Reddit gives, by %s', (_, wrap) => {
    expect(getLoadProblem(wrap(refusal('private')))).toMatchObject({
      ...{ reason: 'private', isConnection: false },
    })
    // for Premium members only
    expect(getLoadProblem(wrap(refusal('gold_only')))).toMatchObject({
      ...{ reason: 'forbidden', isConnection: false },
    })
  })

  it('is not known where Reddit gives none', () => {
    const problem = getLoadProblem(byExtension(null))
    expect(problem).toMatchObject({ isConnection: true })
    expect(problem).not.toHaveProperty('reason')
  })
})
