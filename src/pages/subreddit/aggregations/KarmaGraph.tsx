import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { replaceAmpGTLT } from 'utils'
import { getStart, getYear, toDay } from './dates'
import { formatRate } from './HistoryCard'
import { KarmaHelp } from './KarmaHelp'

// How much of the karma was removed: a bar for each item that is listed, at the
// end of the period it stands for. A click on a bar leads to its item, and the
// list itself has all the numbers.

const HEIGHT = 132
const LEFT = 44
const RIGHT = 4
const TOP = 8
const BOTTOM = 26

const YEAR_LABEL_WIDTH = 48

// The first one that every bar fits under is the top of the graph
const TOPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1]

const useWidth = (ref: React.RefObject<HTMLElement>) => {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const measure = () => setWidth(ref.current.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return width
}

const goToItem = (id: string) => {
  window.location.hash = id
}

interface Bar {
  id: string
  rate: number
  time: number
  words: string
}

const getBars = (items, isPosts): Bar[] =>
  items
    .map(({ id, rate, last_created_utc, body, title }) => ({
      id,
      rate,
      time: last_created_utc,
      words: replaceAmpGTLT((!isPosts && body) || title || ''),
    }))
    .sort((a, b) => a.time - b.time)

// What stands under the graph: the years, or its first and last day where it
// spans less than two of them
const getDates = (first: number, last: number, width: number) => {
  const years = getYear(last) - getYear(first)
  if (years < 2) {
    return [first, last].map((time, i) => ({
      time,
      text: toDay(time),
      anchor: i ? 'end' : 'start',
    }))
  }
  const step = Math.ceil((years * YEAR_LABEL_WIDTH) / width)
  return Array.from({ length: Math.floor((years - 1) / step) + 1 }, (_, i) => {
    const year = getYear(last) - i * step
    return { time: getStart(year), text: String(year), anchor: 'middle' }
  })
}

// Round at the top, straight where it stands
const getBarPath = (x: number, y: number, width: number, bottom: number) => {
  const left = x - width / 2
  const r = Math.min(4, width / 2, bottom - y)
  return `M${left},${bottom}V${y + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${bottom}z`
}

const KEYS = {
  ArrowLeft: at => at - 1,
  ArrowRight: at => at + 1,
  Home: () => 0,
  End: () => Infinity,
}

export const KarmaGraph = ({ items, isPosts, newest }) => {
  const plot = useRef<HTMLDivElement>(null)
  const pointer = useRef('')
  const width = useWidth(plot)
  const [chosenID, setChosenID] = useState('')
  const bars = useMemo(() => getBars(items, isPosts), [items, isPosts])
  const chosen = bars.find(({ id }) => id === chosenID)

  const first = bars[0].time
  const last = bars.at(-1).time
  const barWidth = Math.max(2, Math.min(8, width / bars.length / 2))
  const plotWidth = Math.max(0, width - LEFT - RIGHT - barWidth)
  const top = TOPS.find(top => bars.every(({ rate }) => rate <= top)) || 1
  const toX = (time: number) =>
    LEFT +
    barWidth / 2 +
    (last > first ? (time - first) / (last - first) : 0.5) * plotWidth
  const toY = (rate: number) => TOP + (1 - rate / top) * HEIGHT
  const bottom = toY(0)

  const choose = event => {
    pointer.current = event.pointerType
    const x = event.clientX - plot.current.getBoundingClientRect().left
    const distance = ({ time }: Bar) => Math.abs(toX(time) - x)
    const nearest = bars.reduce((best, bar) =>
      distance(bar) < distance(best) ? bar : best
    )
    setChosenID(nearest.id)
  }

  const onKeyDown = event => {
    if (event.key === 'Enter' && chosen) {
      goToItem(chosen.id)
    } else if (KEYS[event.key]) {
      event.preventDefault()
      const at = KEYS[event.key](chosen ? bars.indexOf(chosen) : -1)
      setChosenID(bars[Math.max(0, Math.min(at, bars.length - 1))].id)
    }
  }

  return (
    <section className="karma-graph" aria-label="Karma graph">
      <h2>
        How much of the karma was removed <KarmaHelp newest={newest} />
      </h2>
      <p className="readout">
        {chosen ? (
          <>
            <b>{formatRate(chosen.rate)}</b> around {toDay(chosen.time)}:{' '}
            <a href={`#${chosen.id}`}>{chosen.words || 'See it below'}</a>
          </>
        ) : (
          `One bar for each ${isPosts ? 'post' : 'comment'} listed below. Point at one, or tap it.`
        )}
      </p>
      <div
        className="plot"
        ref={plot}
        role="slider"
        tabIndex={0}
        aria-label="Bars by date"
        aria-valuemin={1}
        aria-valuemax={bars.length}
        aria-valuenow={chosen ? bars.indexOf(chosen) + 1 : 1}
        aria-valuetext={
          chosen
            ? `${formatRate(chosen.rate)} around ${toDay(chosen.time)}`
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
        {width > 0 && (
          <svg width={width} height={TOP + HEIGHT + BOTTOM} aria-hidden="true">
            {[0, top / 2, top].map(rate => (
              <React.Fragment key={rate}>
                <line
                  x1={LEFT}
                  x2={width - RIGHT}
                  y1={toY(rate)}
                  y2={toY(rate)}
                />
                <text x={LEFT - 8} y={toY(rate) + 4} textAnchor="end">
                  {Number((rate * 100).toFixed(2))}%
                </text>
              </React.Fragment>
            ))}
            {getDates(first, last, plotWidth).map(({ time, text, anchor }) => (
              <text
                key={text}
                x={Math.min(
                  toX(time),
                  anchor === 'middle' ? width - 16 : width
                )}
                y={bottom + 18}
                textAnchor={anchor as 'start'}
              >
                {text}
              </text>
            ))}
            {[...bars.filter(bar => bar !== chosen), chosen]
              .filter(Boolean)
              .map(bar => (
                <path
                  key={bar.id}
                  className={bar === chosen ? 'chosen' : ''}
                  d={getBarPath(
                    toX(bar.time),
                    Math.min(toY(bar.rate), bottom - 1),
                    bar === chosen ? barWidth + 2 : barWidth,
                    bottom
                  )}
                />
              ))}
          </svg>
        )}
      </div>
    </section>
  )
}

export default KarmaGraph
