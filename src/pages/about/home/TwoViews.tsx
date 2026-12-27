import React, { useEffect, useRef, useState } from 'react'
import useMediaQuery from 'hooks/useMediaQuery'

const COMMENT = {
  author: 'plum_lantern',
  words: 'Here is the source, page 4 of the report.',
}
// what Reddit shows everyone else in its place
const REMOVED = { author: '[deleted]', words: 'Comment removed by moderator' }

const SIGNS = '!<>-_/[]{}=+*^?#%&$@~|01'
// On the way from one text to the other, at 0 to 1: letters turn into signs here
// and there, then the signs into the new letters from left to right
const between = (from: string, to: string, at: number) =>
  (at < 0.5 ? from : to).replace(/\S/g, (letter, i: number) =>
    (at < 0.5 ? (i * 0.618) % 1 >= at * 2 : i < (at * 2 - 1) * to.length)
      ? letter
      : SIGNS[Math.floor(Math.random() * SIGNS.length)]
  )

const WAIT = 2000
const CHANGE = 1250

// 0 while the element is as it was. It goes up to 1 once, a while after it came into view
const useChange = (element: React.RefObject<HTMLElement>) => {
  const [at, setAt] = useState(0)
  useEffect(() => {
    let timer: number
    const observer = new IntersectionObserver(
      entries => {
        if (entries.at(-1).intersectionRatio < 0.9) return
        observer.disconnect()
        const start = Date.now() + WAIT
        timer = window.setInterval(() => {
          const now = Math.min((Date.now() - start) / CHANGE, 1)
          if (now >= 0) setAt(now)
          if (now === 1) clearInterval(timer)
        }, 50)
      },
      { threshold: 0.9 }
    )
    observer.observe(element.current)
    return () => {
      observer.disconnect()
      clearInterval(timer)
    }
  }, [element])
  return at
}

const Drawing = ({ d }: { d: string }) => (
  <svg className="icon" viewBox="0 0 24 24">
    <path d={d} />
  </svg>
)

const Comment = ({ author, words }: typeof COMMENT) => (
  <>
    <div className="head">
      <i className="face" />
      <b>{author}</b>
      <span>•</span>
      <span>just now</span>
    </div>
    {/* as tall as the comment, whatever is there instead */}
    <p className="said" data-place={COMMENT.words}>
      <span>{words}</span>
    </p>
    <div className="foot">
      <span>
        <Drawing d="M12 3.5 4.5 12h4.6v8.5h5.8V12h4.6z" />1
        <Drawing d="M12 20.5 4.5 12h4.6V3.5h5.8V12h4.6z" />
      </span>
      <span>
        <Drawing d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z" />
        Reply
      </span>
      <span>
        <Drawing d="M13.5 5.5 20 11.5l-6.5 6v-3.6c-4.6 0-7.4 1.2-9.5 4.1.6-5.2 3.4-8.5 9.5-9.2z" />
        Share
      </span>
      <span>•••</span>
    </div>
  </>
)

// spread evenly, though it doesn't look it
const DOTS = Array.from({ length: 34 }, (_, i) => (
  <circle
    key={i}
    cx={`${(i * 75.49 + 3) % 100}%`}
    cy={`${(i * 56.98 + 5) % 100}%`}
    r={0.5 + ((i * 0.38) % 1) * 0.7}
    opacity={0.14 + ((i * 0.62) % 1) * 0.3}
  />
))

// One comment, as whoever wrote it sees it and as everyone else does, like the
// video's first scene: they start the same, then the second one turns into what
// Reddit shows others. What is put in it goes along its lower edge
export const TwoViews = ({ children }: { children?: React.ReactNode }) => {
  const second = useRef<HTMLDivElement>(null)
  const change = useChange(second)
  const at = useMediaQuery('(prefers-reduced-motion: reduce)') ? 1 : change
  const isChanging = at > 0 && at < 1
  return (
    <div
      className="two-views"
      role="img"
      aria-label="You see your comment as usual. Everyone else sees that a moderator removed it."
    >
      <svg className="dots">{DOTS}</svg>
      <div className="sides">
        <div>
          <p className="caption">What you see</p>
          <div className="example">
            <Comment {...COMMENT} />
          </div>
        </div>
        <div
          className={`others ${isChanging ? 'changing' : ''} ${at >= 0.5 ? 'gone' : ''}`}
        >
          <p className="caption">What everyone else sees</p>
          <div className="example" ref={second}>
            <Comment
              author={between(COMMENT.author, REMOVED.author, at)}
              words={between(COMMENT.words, REMOVED.words, at)}
            />
          </div>
        </div>
      </div>
      {children}
    </div>
  )
}

export default TwoViews
