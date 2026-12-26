import { describe, expect, it } from 'vitest'
import { describeRange, getChosenYear, getRange, getYears } from './dates'

const at = (...date: [number, number, number?]) =>
  Date.UTC(date[0], date[1] - 1, date[2] ?? 1) / 1000

describe('the dates of a history page', () => {
  it('names a year by its first and last second', () => {
    const { after, before } = getRange(2020)
    expect([after, before]).toEqual([at(2020, 1), at(2021, 1) - 1])
    expect(getChosenYear(after, before)).toBe(2020)
    expect(describeRange(after, before)).toBe('2020')
  })

  it('still names the year on its further pages, which end sooner', () => {
    expect(getChosenYear(getRange(2020).after, at(2020, 9, 16))).toBe(2020)
    expect(getChosenYear(getRange(2020).after, at(2021, 2))).toBe(0)
  })

  it('describes any other range by its days', () => {
    expect(describeRange()).toBe('Any date')
    expect(describeRange(undefined, at(2020, 4, 10))).toBe(
      'Before Apr 10, 2020'
    )
    expect(describeRange(at(2019, 1, 31), at(2020, 6, 30))).toBe(
      'Jan 31, 2019 to Jun 30, 2020'
    )
  })

  it('offers the years on record, newest first, up to the last one', () => {
    expect(getYears('posts', at(2020, 5), [])).toEqual([2020, 2019, 2018])
    expect(getYears('comments', at(2016, 5), [])).toEqual([
      2016, 2015, 2007, 2006, 2005,
    ])
    // a listed one counts even where no records are expected
    expect(getYears('posts', at(2018, 5), [at(2012, 3)])).toEqual([2018, 2012])
  })
})
