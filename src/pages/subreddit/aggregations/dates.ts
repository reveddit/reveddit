// The dates a history page can be limited to. All in UTC, as in its address:
// ?after=1577836800&before=1609459199 is the year 2020.

export const getYear = (seconds: number) =>
  new Date(seconds * 1000).getUTCFullYear()

export const getStart = (year: number) => Date.UTC(year, 0) / 1000

export const getRange = (year: number) => ({
  after: getStart(year),
  before: getStart(year + 1) - 1,
})

export const toDay = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

// The years this site has records from, besides those of the listed ones
const RECORDS = {
  comments: [
    [2005, 2007],
    [2015, Infinity],
  ],
  posts: [[2018, Infinity]],
}

// The newest first
export const getYears = (
  type: 'comments' | 'posts',
  // the end of the records for this subreddit, where that is known
  newest: number,
  times: number[]
) => {
  const years = new Set(times.map(getYear))
  const lastYear = newest ? getYear(newest) : Math.max(...years)
  for (const [from, to] of RECORDS[type]) {
    for (let year = from; year <= Math.min(to, lastYear); year++) {
      years.add(year)
    }
  }
  return [...years].sort((a, b) => b - a)
}

// The year a range lies in. Its further pages end sooner than the year does.
export const getChosenYear = (after?: number, before?: number) => {
  if (!after || !before) {
    return 0
  }
  const year = getYear(after)
  const range = getRange(year)
  return after === range.after && before <= range.before ? year : 0
}

export const describeRange = (after?: number, before?: number) => {
  const year = getChosenYear(after, before)
  if (year) {
    return String(year)
  }
  if (after && before) {
    return `${toDay(after)} to ${toDay(before)}`
  }
  if (before) {
    return `Before ${toDay(before)}`
  }
  return after ? `Since ${toDay(after)}` : 'Any date'
}
