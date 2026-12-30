import React, {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { FullFooter } from 'components/Footer'
import { Icon } from 'components/ui/Icon'
import { CopyLinkIcon } from 'components/ui/Links'
import { ANSWERS, GROUPS } from './answers'
import {
  Hit,
  Passage,
  cleanText,
  findHits,
  markHits,
  readPassage,
} from './find'
import { getFirstOpen } from './firstOpen'

type Ids = ReadonlySet<string>

const ALL_IDS = GROUPS.flatMap(({ ids }) => ids)

// The answer an address names: /about/faq/#errors
const getNamedAnswer = (hash: string) => {
  const id = hash.slice(1).replace(/\\|%5C/gi, '')
  return Object.hasOwn(ANSWERS, id) ? id : ''
}

// The topic one names: /about/faq/#removals
const getNamedTopic = (hash: string) =>
  GROUPS.find(({ name }) => `#${name}` === hash)?.name

const isTouch = () => window.matchMedia('(pointer: coarse)').matches

// A hit closer than this to the end of the window counts as out of sight
const EDGE_PX = 24

const Fold = memo(
  ({
    id,
    isOpen,
    isHidden,
    setOpen,
  }: {
    id: string
    isOpen: boolean
    isHidden: boolean
    setOpen: (id: string, isOpen: boolean) => void
  }) => {
    const { question, content } = ANSWERS[id]
    return (
      <details
        id={id}
        open={isOpen}
        hidden={isHidden}
        // Someone clicked it, or the browser's own search opened it. It also runs
        // after this page opened it: a call that changes nothing stays in React's
        // queue, and React then forgets what the next link opens.
        onToggle={e => {
          const isOpenNow = e.currentTarget.open
          if (isOpenNow !== isOpen) {
            setOpen(id, isOpenNow)
          }
        }}
      >
        <summary>
          <h3>{question}</h3>
          <Icon name="down" />
        </summary>
        <div className="inside">
          {/* It leads to the question, so it stands on its line. Not inside the
              summary: that is a button already. */}
          <CopyLinkIcon
            path={`/about/faq/#${id}`}
            label="Copy a link to this answer"
          />
          <div className="words">{content}</div>
        </div>
      </details>
    )
  }
)

interface Search {
  // in each answer, in the order of ALL_IDS
  hits: Hit[][]
  // what was open before it
  openBefore: Ids
}

const Faq = () => {
  const { hash, key } = useLocation()
  const named = getNamedAnswer(hash)
  // the key stays the same when someone changes the # in the address by hand
  const place = key + hash
  const [seenPlace, setSeenPlace] = useState(place)
  const [openIds, setOpenIds] = useState<Ids>(
    () => new Set(getFirstOpen(hash, named))
  )
  const [text, setText] = useState('')
  const [search, setSearch] = useState<Search | null>(null)
  const [at, setAt] = useState(0)
  const bar = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const passages = useRef<Passage[]>([])
  const marks = useRef<HTMLElement[][]>([])
  const hasStepped = useRef(false)

  const setOpen = useCallback(
    (id: string, isOpen: boolean) =>
      setOpenIds(ids => {
        if (ids.has(id) === isOpen) {
          return ids
        }
        const next = new Set(ids)
        if (isOpen) {
          next.add(id)
        } else {
          next.delete(id)
        }
        return next
      }),
    []
  )

  const endSearch = () => {
    if (search) {
      setOpenIds(search.openBefore)
      setSearch(null)
    }
  }

  // A link to an answer was followed
  if (place !== seenPlace) {
    setSeenPlace(place)
    if (named) {
      if (search && !search.hits[ALL_IDS.indexOf(named)].length) {
        setText('')
        endSearch()
      }
      setOpen(named, true)
    }
  }
  useLayoutEffect(() => {
    if (named) {
      const answer = document.getElementById(named)
      const question = answer.querySelector('summary')
      answer.scrollIntoView()
      question.focus({ preventScroll: true })
      if (key === 'default') {
        // The page was opened here: Tab goes on from the question, but it
        // needs no ring
        question.blur()
      }
    }
  }, [key, named])
  // The browser goes to a topic by itself, but not while the page is opened: it
  // looks for the topic before anything is there
  const [firstTopic] = useState(() => getNamedTopic(hash))
  useLayoutEffect(() => {
    if (firstTopic) {
      document.getElementById(firstTopic).scrollIntoView()
    }
  }, [firstTopic])

  const hits = search?.hits
  useLayoutEffect(() => {
    if (!hits) {
      return undefined
    }
    const marked = hits.map((its, i) => markHits(passages.current[i], its))
    marks.current = marked.flatMap(({ marks }) => marks)
    return () => {
      marked.forEach(({ undo }) => undo())
      marks.current = []
    }
  }, [hits])
  useLayoutEffect(() => {
    const current = marks.current[at] || []
    current.forEach(mark => mark.classList.add('current'))
    return () => current.forEach(mark => mark.classList.remove('current'))
  }, [hits, at])

  // Between the search and the end of the window, or a phone's keyboard
  const getSight = () => {
    const { offsetTop, height } = window.visualViewport
    return {
      top: Math.max(bar.current.getBoundingClientRect().bottom, offsetTop),
      bottom: offsetTop + height,
    }
  }
  const isInSight = (mark: HTMLElement) => {
    const { top, bottom } = mark.getBoundingClientRect()
    const sight = getSight()
    return top >= sight.top && bottom <= sight.bottom - EDGE_PX
  }
  const showHit = (index: number) => {
    const [mark] = marks.current[index]
    if (!isInSight(mark)) {
      const { top, bottom } = mark.getBoundingClientRect()
      const sight = getSight()
      window.scrollBy(0, (top + bottom - sight.top - sight.bottom) / 2)
    }
  }
  const getHiddenHeight = () =>
    bar.current.getBoundingClientRect().bottom -
    list.current.getBoundingClientRect().top
  const goToStart = () => {
    window.scrollBy(0, -Math.max(0, getHiddenHeight()))
  }

  // The one someone went to before they end the search
  const getAnswerBeingRead = () => {
    if (!hasStepped.current && getHiddenHeight() <= 0) {
      return undefined
    }
    const [mark] = marks.current[at] || []
    if (mark && isInSight(mark)) {
      return mark.closest('details')
    }
    const { top, bottom } = getSight()
    return [
      ...list.current.querySelectorAll<HTMLElement>('details:not([hidden])'),
    ].find(answer => answer.getBoundingClientRect().bottom > (top + bottom) / 2)
  }

  // All questions again. The answer someone reads stays open, and where it is.
  const showAll = () => {
    const answer = getAnswerBeingRead()
    const top = answer?.getBoundingClientRect().top
    flushSync(() => {
      setText('')
      endSearch()
      if (answer) {
        setOpen(answer.id, true)
      }
    })
    if (answer) {
      window.scrollBy(0, answer.getBoundingClientRect().top - top)
    }
    return answer
  }

  const clear = () => {
    const answer = showAll()
    if (answer) {
      answer.querySelector('summary').focus({ preventScroll: true })
    } else if (!isTouch()) {
      input.current.focus()
    }
  }

  const lookFor = (text: string) => {
    hasStepped.current = false
    if (!cleanText(text)) {
      flushSync(() => {
        setText(text)
        endSearch()
      })
      goToStart()
      return
    }
    if (!passages.current.length) {
      passages.current = ALL_IDS.map(id =>
        readPassage(
          document.getElementById(id).querySelectorAll('summary, .words')
        )
      )
    }
    const hits = findHits(
      text,
      passages.current.map(({ text }) => text)
    )
    flushSync(() => {
      setText(text)
      setAt(0)
      setSearch({ hits, openBefore: search ? search.openBefore : openIds })
      setOpenIds(new Set(ALL_IDS.filter((_, i) => hits[i].length)))
    })
    goToStart()
    if (marks.current.length) {
      showHit(0)
    }
  }

  const idsOfHits = ALL_IDS.flatMap((id, i) => (hits?.[i] || []).map(() => id))
  const count = idsOfHits.length
  const numAnswers = new Set(idsOfHits).size

  const step = (by: number) => {
    const next = (at + by + count) % count
    hasStepped.current = true
    flushSync(() => {
      setAt(next)
      // as for a fold: no call that changes nothing
      if (!openIds.has(idsOfHits[next])) {
        setOpen(idsOfHits[next], true)
      }
    })
    showHit(next)
  }

  const handleKeyDown = e => {
    if (e.nativeEvent.isComposing) {
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (isTouch()) {
        // takes the keyboard away, to see what was found
        input.current.blur()
      } else if (count) {
        step(e.shiftKey ? -1 : 1)
      }
    } else if (e.key === 'Escape' && text) {
      e.preventDefault()
      showAll()
    }
  }

  const isInVain = Boolean(search) && !count
  const areAllOpen = openIds.size === ALL_IDS.length
  const groups = GROUPS.map(group => ({
    ...group,
    isHidden: Boolean(search) && !group.ids.some(id => idsOfHits.includes(id)),
  }))
  return (
    <div className="faq">
      <div className="side">
        <h1>F.A.Q.</h1>
        <nav aria-label="Topics">
          {groups.map(({ name, title, isHidden }) => (
            <a key={name} href={`#${name}`} hidden={isHidden}>
              {title}
            </a>
          ))}
        </nav>
      </div>
      <div className="questions">
        <div ref={bar} className={`bar ${search ? 'stays' : ''}`}>
          <label className="field">
            <Icon name="search" />
            <input
              ref={input}
              type="text"
              value={text}
              onChange={e => lookFor(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search questions and answers"
              aria-label="Search questions and answers"
              autoCapitalize="none"
              autoComplete="off"
              enterKeyHint="search"
            />
          </label>
          <div className="found">
            <span role="status" className={isInVain ? 'hide-element' : ''}>
              {isInVain && 'Nothing found'}
              {count > 0 && (
                <>
                  <b>
                    {at + 1} of {count}
                  </b>{' '}
                  in {numAnswers} answer{numAnswers !== 1 && 's'}
                </>
              )}
            </span>
            {count > 0 && (
              <>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="The match before"
                  title="The match before (Shift + Enter)"
                  onClick={() => step(-1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="The next match"
                  title="The next match (Enter)"
                  onClick={() => step(1)}
                >
                  <Icon name="down" />
                </button>
                <button
                  type="button"
                  className="btn small text"
                  onClick={clear}
                >
                  Clear
                </button>
              </>
            )}
          </div>
        </div>
        <div ref={list}>
          {groups.map(({ name, title, ids, isHidden }, i) => (
            <section key={name} id={name} hidden={isHidden}>
              <div className="heading">
                <h2>{title}</h2>
                {i === 0 && !search && (
                  <button
                    type="button"
                    className="btn small text"
                    onClick={() =>
                      setOpenIds(new Set(areAllOpen ? [] : ALL_IDS))
                    }
                  >
                    {areAllOpen ? 'Close all' : 'Open all'}
                  </button>
                )}
              </div>
              {ids.map(id => (
                <Fold
                  key={id}
                  id={id}
                  isOpen={openIds.has(id)}
                  isHidden={Boolean(search) && !idsOfHits.includes(id)}
                  setOpen={setOpen}
                />
              ))}
            </section>
          ))}
          {isInVain && (
            <div className="empty">
              <b>No answer has "{text.trim()}" in it</b>
              <button type="button" className="btn" onClick={clear}>
                Show all questions
              </button>
            </div>
          )}
        </div>
      </div>
      <FullFooter />
    </div>
  )
}

export default Faq
