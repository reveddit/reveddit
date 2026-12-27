import { describe, expect, it, vi } from 'vitest'
import { getCollapseCheck } from './collapseCheck'

// utils pulls in the browser's markdown; this cuts that short
vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))

const HOUR = 3600
const DAY = 24 * HOUR
const POSTED = 1798000000

// The extension's fields (real-time-extension src/src/bridge.ts, addOwnView)
describe('when the extension found a comment collapsed', () => {
  const found = (after: number, ago: number) =>
    getCollapseCheck(
      {
        created_utc: POSTED,
        reveddit_collapsed: true,
        reveddit_collapsed_utc: POSTED + after,
      },
      POSTED + after + ago
    )

  it('is said beside the label once it was more than a day ago', () => {
    expect(found(60, 5 * DAY + 3 * HOUR)).toEqual({
      utc: POSTED + 60,
      isOld: true,
      text: 'checked 5 days, 3 hours ago',
      detail: 'Checked 5 days, 3 hours ago, 1 minute after you posted it.',
    })
    expect(found(60, DAY + 60)).toMatchObject({
      isOld: true,
      text: 'checked 1 day ago',
    })
    // not just "1 month ago" beside the comment's own "1 month, 4 weeks ago"
    expect(found(DAY + 300, 59 * DAY)).toMatchObject({
      isOld: true,
      text: 'checked 1 month, 4 weeks ago',
      detail: 'Checked 1 month, 4 weeks ago, 1 day after you posted it.',
    })
  })

  it('is only in the help until then', () => {
    expect(found(60, 3 * HOUR + 300)).toMatchObject({
      isOld: false,
      detail: 'Checked 3 hours, 5 minutes ago, 1 minute after you posted it.',
    })
    expect(found(60, DAY)).toMatchObject({ isOld: false })
    // found by a clock ahead of this one
    expect(found(60, -90)).toMatchObject({
      isOld: false,
      detail: 'Checked 0 seconds ago, 1 minute after you posted it.',
    })
  })

  // 0.0.6.6 doesn't say when, and no version does once the find is an old one.
  // It was in the first two days, so after three it's more than a day ago.
  it('is in its first two days where the extension doesn’t say', () => {
    const at = (age: number) =>
      getCollapseCheck(
        { created_utc: POSTED, reveddit_collapsed: true },
        POSTED + age
      )
    expect(at(3 * DAY + 1)).toEqual({
      isOld: true,
      text: 'checked in its first two days',
      detail: 'Checked in its first two days.',
    })
    expect(at(3 * DAY)).toMatchObject({ isOld: false })
  })

  it('is nothing for a comment its thread shows collapsed right now', () => {
    expect(
      getCollapseCheck({ created_utc: POSTED, collapsed: true })
    ).toBeUndefined()
  })
})
