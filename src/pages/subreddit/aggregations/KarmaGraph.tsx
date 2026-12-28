import React, { useMemo, useRef, useState } from 'react'
import { replaceAmpGTLT } from 'utils'
import { toDay } from './dates'
import { formatRate } from './HistoryCard'
import { KARMA_TITLE, KarmaHelp } from './KarmaHelp'

// How much of the karma was removed, as a line: one point for each item on the
// page, the oldest first and all equally far apart, with the lowest share at the
// bottom and the highest at the top. Pointing at it puts a red mark on the
// nearest point, and the words above say which item that is. A click leads to
// the item, and the list itself has all the numbers.

// Of the drawing. The page stretches it to the room there is.
const WIDTH = 1000
const HEIGHT = 100

const NONE = -1

const round = (number: number) => Number(number.toFixed(2))

const toX = (at: number, count: number) => round((at / (count - 1)) * WIDTH)

// Flat if they are all the same
export const getPath = (rates: number[]) => {
  const lowest = Math.min(...rates)
  const span = Math.max(...rates) - lowest
  if (!span) {
    return `M0,${HEIGHT / 2}H${WIDTH}`
  }
  const toY = (rate: number) => round((1 - (rate - lowest) / span) * HEIGHT)
  return (
    'M' +
    rates.map((rate, at) => `${toX(at, rates.length)},${toY(rate)}`).join('L')
  )
}

const goToItem = (id: string) => {
  window.location.hash = id
}

const KEYS = {
  ArrowLeft: at => at - 1,
  ArrowRight: at => at + 1,
  Home: () => 0,
  End: () => Infinity,
}

export const KarmaGraph = ({ items, shownItems, isPosts, newest }) => {
  const pointer = useRef('')
  const [chosenAt, setChosenAt] = useState(NONE)
  const points = useMemo(
    () => [...items].sort((a, b) => a.last_created_utc - b.last_created_utc),
    [items]
  )
  const path = useMemo(() => getPath(points.map(({ rate }) => rate)), [points])
  // The line stays the same while the list is searched for words. The mark only
  // stops at what is listed, as a click can't lead to anything else.
  const stops = useMemo(() => {
    const listed = new Set(shownItems)
    return [...points.keys()].filter(at => listed.has(points[at]))
  }, [points, shownItems])
  const chosen = stops.includes(chosenAt) ? points[chosenAt] : undefined

  const choose = event => {
    pointer.current = event.pointerType
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const pointedAt = ((event.clientX - left) / width) * (points.length - 1)
    const distance = (at: number) => Math.abs(at - pointedAt)
    setChosenAt(
      stops.reduce((nearest, at) =>
        distance(at) < distance(nearest) ? at : nearest
      )
    )
  }

  const onKeyDown = event => {
    if (event.key === 'Enter' && chosen) {
      goToItem(chosen.id)
    } else if (KEYS[event.key]) {
      event.preventDefault()
      const to = KEYS[event.key](stops.indexOf(chosenAt))
      setChosenAt(stops[Math.max(0, Math.min(to, stops.length - 1))])
    }
  }

  return (
    <section className="karma-graph" aria-label="Karma graph">
      <h2>
        {KARMA_TITLE} <KarmaHelp isPosts={isPosts} newest={newest} />
      </h2>
      <p className="readout">
        {chosen ? (
          <>
            <b>{formatRate(chosen.rate)}</b> around{' '}
            {toDay(chosen.last_created_utc)}:{' '}
            <a href={`#${chosen.id}`}>
              {replaceAmpGTLT(
                (!isPosts && chosen.body) || chosen.title || ''
              ) || 'See it below'}
            </a>
          </>
        ) : (
          `The ${isPosts ? 'posts' : 'comments'} on this page, oldest to newest. Point at the line, or tap it.`
        )}
      </p>
      <div
        className="plot"
        role="slider"
        tabIndex={0}
        aria-label="Points by date"
        aria-valuemin={1}
        aria-valuemax={stops.length}
        aria-valuenow={chosen ? stops.indexOf(chosenAt) + 1 : 1}
        aria-valuetext={
          chosen
            ? `${formatRate(chosen.rate)} around ${toDay(chosen.last_created_utc)}`
            : 'None chosen'
        }
        onPointerDown={choose}
        onPointerMove={choose}
        // a tap only chooses, and the words above lead to the item
        onClick={() => {
          if (chosen && pointer.current === 'mouse') {
            goToItem(chosen.id)
          }
        }}
        onKeyDown={onKeyDown}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={path} />
          {chosen && (
            <path
              className="mark"
              d={`M${toX(chosenAt, points.length)},0V${HEIGHT}`}
            />
          )}
        </svg>
      </div>
    </section>
  )
}

export default KarmaGraph
