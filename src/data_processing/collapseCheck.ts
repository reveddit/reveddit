import { getPrettyTimeLength } from 'utils'

const DAY = 86400

// How far into a comment's life the extension's last look at it can be: one is
// right after it's posted, and one a day later
const CHECKED_WITHIN = 2 * DAY

export interface CollapseCheck {
  // in seconds, where the extension says
  utc?: number
  // Long enough ago to say so beside the label
  isOld: boolean
  // For beside the label
  text: string
  // For the label's help
  detail: string
}

// When the extension found one of a person's own comments collapsed. It never
// looks at that one again, so what the label says is from then. An extension
// before 0.0.6.7 doesn't say when, and a later one no longer knows for old finds.
export const getCollapseCheck = (
  item: Record<string, any>,
  now = Date.now() / 1000
): CollapseCheck | undefined => {
  const { reveddit_collapsed, reveddit_collapsed_utc: utc, created_utc } = item
  if (!reveddit_collapsed) {
    return undefined
  }
  if (!utc) {
    return {
      isOld: now - created_utc > CHECKED_WITHIN + DAY,
      text: 'checked in its first two days',
      detail: 'Checked in its first two days.',
    }
  }
  // In the words of the card's own time, which stands on the same line. The
  // clock it was found by can be a little ahead of this one: that's 0 seconds.
  const ago = getPrettyTimeLength(now - utc)
  const after = getPrettyTimeLength(utc - created_utc)
  return {
    utc,
    isOld: now - utc > DAY,
    text: `checked ${ago} ago`,
    detail: `Checked ${ago} ago, ${after} after you posted it.`,
  }
}
