import { describe, expect, it } from 'vitest'
import { allOf, getFound, noneMatch } from './found'

const COMMENTS = { one: 'comment', many: 'comments' }
const found = (numRemoved: number, numMatching: number, nouns = undefined) =>
  getFound({ numRemoved, numMatching }, 24, nouns)

describe('what a headline says', () => {
  it('counts the removed ones', () => {
    expect(found(3, 24)).toBe('3 of 24 were removed')
    expect(found(1, 24)).toBe('1 of 24 was removed')
    expect(found(1, 2, COMMENTS)).toBe('1 of 2 comments was removed')
    expect(found(1200, 15000)).toBe('1,200 of 15,000 were removed')
  })

  it('says all or none in words', () => {
    expect(found(5, 5)).toBe('All 5 were removed')
    expect(found(5, 5, COMMENTS)).toBe('All 5 comments were removed')
    expect(found(0, 5)).toBe('None of the 5 were removed')
    expect(found(0, 5, COMMENTS)).toBe('None of the 5 comments were removed')
  })

  it('says both or neither of two', () => {
    expect(found(2, 2)).toBe('Both were removed')
    expect(found(2, 2, COMMENTS)).toBe('Both comments were removed')
    expect(found(0, 2)).toBe('Neither of the 2 was removed')
    expect(found(0, 2, COMMENTS)).toBe('Neither of the 2 comments was removed')
    expect(allOf(2)).toBe('Both')
  })

  it('speaks of one as "this"', () => {
    expect(found(1, 1)).toBe('This was removed')
    expect(found(0, 1, COMMENTS)).toBe("This comment wasn't removed")
  })

  it('says when nothing matches', () => {
    expect(found(0, 0)).toBe('None of the 24 match')
    expect(noneMatch(1, 'posts')).toBe('Nothing matches')
    expect(noneMatch(2, 'removed posts')).toBe(
      'Neither of the 2 removed posts matches'
    )
  })
})
