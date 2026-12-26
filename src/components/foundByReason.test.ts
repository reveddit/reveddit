import { describe, expect, it, vi } from 'vitest'
import { getFoundByReason } from './foundByReason'
import {
  ANTI_EVIL_REMOVED,
  AUTOMOD_REMOVED,
  LOCKED,
  MOD_OR_AUTOMOD_REMOVED,
  STILL_UP,
  UNKNOWN_REMOVED,
} from 'components/common/RemovedBy'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('data_processing/comments', () => ({
  modlogSaysBotRemoved: () => false,
}))
vi.mock('state', () => ({
  removedFilter_types: {
    all: 'all',
    removed: 'removed',
    not_removed: 'not_removed',
  },
  localSort_types: { date: 'date', score: 'score' },
}))

const POSTS = { one: 'post', many: 'posts' }

const say = (
  reasons: string[],
  numShown: number,
  numMatching: number,
  { visible = undefined, ...gs }: Record<string, any> = {}
) =>
  getFoundByReason(
    {
      removedFilter: 'removed',
      removedByFilter: Object.fromEntries(reasons.map(r => [r, true])),
      exclude_action: false,
      ...gs,
    },
    { shownItems: Array(numShown).fill({}), numMatching } as any,
    visible
  )

describe('the headline of a list by reason', () => {
  it('leaves the usual list to the usual words', () => {
    expect(say([], 3, 24)).toBe('')
    expect(say([], 24, 24, { removedFilter: 'all' })).toBe('')
    expect(say([LOCKED], 0, 0)).toBe('')
  })

  it('names the one reason', () => {
    expect(say([LOCKED], 2, 24)).toBe('2 of 24 are locked')
    expect(say([LOCKED], 1, 24)).toBe('1 of 24 is locked')
    expect(say([LOCKED], 0, 24)).toBe('None of the 24 are locked')
    expect(say([LOCKED], 1, 1)).toBe('This is locked')
    expect(say([ANTI_EVIL_REMOVED], 2, 2)).toBe('Both were removed by Reddit')
  })

  it('names what is still up', () => {
    expect(say([], 1200, 1500, { removedFilter: 'not_removed' })).toBe(
      '1,200 of 1,500 are still up'
    )
    expect(say([STILL_UP], 21, 24)).toBe('21 of 24 are still up')
  })

  it('takes a mod, a bot and either of them for one choice', () => {
    const anyone = [UNKNOWN_REMOVED, AUTOMOD_REMOVED, MOD_OR_AUTOMOD_REMOVED]
    expect(say(anyone, 3, 24)).toBe('3 of 24 were removed by a mod or a bot')
    expect(say([AUTOMOD_REMOVED], 3, 24)).toBe(
      '3 of 24 were removed automatically'
    )
  })

  it('only counts where several are chosen, or some are hidden', () => {
    expect(say([LOCKED, ANTI_EVIL_REMOVED], 3, 24)).toBe('3 of 24 match')
    expect(say([LOCKED], 22, 24, { exclude_action: true })).toBe(
      '22 of 24 match'
    )
  })

  it("counts someone else's removals among their posts alone", () => {
    const visible = { total: 4, nouns: POSTS }
    expect(say([UNKNOWN_REMOVED], 1, 24, { visible })).toBe(
      '1 of 4 posts was removed by a mod or a bot'
    )
    // a lock can be seen on comments too
    expect(say([LOCKED], 1, 24, { visible })).toBe('1 of 24 is locked')
  })
})
