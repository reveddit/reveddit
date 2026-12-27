import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from 'components/ui/Icon'
import TwoViews from './TwoViews'

// The explainer's source (HTML animation + render scripts) lives outside this
// repo; these are its web encode (~11 MB) and poster frame.
const VIDEO_SRC = '/media/reveddit-real-time.v4.mp4'
const POSTER_SRC = '/media/reveddit-real-time-poster.v3.jpg'
const ORIGIN = 'https://www.reveddit.com'

// VideoObject structured data for the home page only
const useVideoJsonLd = () => {
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: 'Reveddit Real-Time in 80 seconds',
      description:
        'What a secret removal on Reddit looks like to you and to everyone else, and how the Reveddit Real-Time extension tells you about it, keeps a history, marks your removed comments on Reddit, and keeps copies of what you read.',
      thumbnailUrl: ORIGIN + POSTER_SRC,
      uploadDate: '2026-12-26',
      duration: 'PT1M20S',
      contentUrl: ORIGIN + VIDEO_SRC,
    })
    document.head.appendChild(script)
    return () => script.remove()
  }, [])
}

// What the video shows as text, for whoever can't watch it
const TRANSCRIPT = (
  <ol>
    <li>
      You comment on Reddit. It looks normal to you. Everyone else sees "Comment
      removed by moderator". Moderators can remove your comments without telling
      you.
    </li>
    <li>
      It's gone from your public profile, too. You still see all six of your
      comments. Everyone else sees three.
    </li>
    <li>
      Who can see your comments? Reveddit Real-Time compares what you see with
      what everyone else sees, and tells you when something of yours is removed.
    </li>
    <li>
      Know when it happens: you get a notification, and a count on the icon.
    </li>
    <li>
      See what was removed, and what it said: History lists every change, newest
      first.
    </li>
    <li>
      See it on Reddit, too: your removed comments get a red edge, on your
      profile and in threads, on new and old Reddit.
    </li>
    <li>
      See other people's removed comments: it saves what you read, if you turn
      that on. The copies stay in your browser.
    </li>
    <li>
      Follow any post or comment: click the bell, and you get told if it's
      removed.
    </li>
    <li>
      Simple and private: no sign-up, as it uses your Reddit login. Your login
      stays in your browser. It's free, and its code is public.
    </li>
    <li>Moderation is fine. Secret moderation is the problem.</li>
    <li>Free for Chrome, Firefox and Edge, at reveddit.com.</li>
  </ol>
)

const sizeOf = (element: Element) => element.getBoundingClientRect()

// The video is taller than the picture (less tall on a phone). It grows out of
// it while the picture fades, and what stands below moves along. This takes the
// measures while the picture is there, and what it returns does the growing
const growFrom = (section: HTMLElement) => {
  const { height } = sizeOf(section)
  const picture = section.querySelector('.picture')
  const was = sizeOf(picture)
  return () => {
    const timing = { duration: 400, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }
    const [video, ...below] = section.querySelector('.film').children
    const is = sizeOf(video)
    const shape = {
      height: [`${was.height}px`, `${is.height}px`],
      // in a low window it's narrower, too
      width: [`${was.width}px`, `${is.width}px`],
      marginLeft: [`${(is.width - was.width) / 2}px`, '0px'],
    }
    section.animate(
      { height: [`${height}px`, `${sizeOf(section).height}px`] },
      timing
    )
    video.animate({ ...shape, objectFit: ['cover', 'cover'] }, timing)
    below.forEach(part => part.animate({ opacity: [0, 1] }, timing))
    const copy = picture.cloneNode(true) as Element
    video.before(copy)
    copy.animate({ ...shape, opacity: [1, 0] }, timing).onfinish = () =>
      copy.remove()
  }
}

// A picture with its button below. A click on either puts the video in the picture's place
export const Demo = () => {
  const [isOpen, setIsOpen] = useState(false)
  const section = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  useVideoJsonLd()

  const play = () => {
    const wasOnButton = document.activeElement === button.current
    const grow = growFrom(section.current)
    // it has to be there within the click, or the browser won't play it
    flushSync(() => setIsOpen(true))
    // blocked or not loaded: its own controls are there to try again
    video.current.play().catch(() => {})
    // the button is gone, so whoever was on it goes on at the video
    if (wasOnButton) video.current.focus({ preventScroll: true })
    const isStill = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    box.current.scrollIntoView({
      block: 'nearest',
      behavior: isStill ? 'auto' : 'smooth',
    })
    if (!isStill) grow()
  }

  return (
    <section className="demo" ref={section}>
      {!isOpen && (
        <>
          {/* for the mouse and for touch, the button is there for everyone */}
          <div className="picture" onClick={play}>
            <TwoViews>
              {/* a player that waits, so that it doesn't look like a mere picture */}
              <div className="bar">
                <Icon name="play" />
                <i />
                1:20
              </div>
            </TwoViews>
          </div>
          <button
            ref={button}
            type="button"
            className="btn"
            aria-label="Watch the demo, 1 minute 20"
            onClick={play}
          >
            <Icon name="play" small />
            Watch the demo
          </button>
        </>
      )}
      <div className="film" ref={box} hidden={!isOpen}>
        <video
          ref={video}
          controls
          playsInline
          preload="none"
          width="1920"
          height="1080"
          aria-label="Reveddit Real-Time in 80 seconds"
          aria-describedby="demo-note"
          // no poster: the picture is there before, and one would flash up in between
        >
          <source src={VIDEO_SRC} type="video/mp4" />
          <a href={VIDEO_SRC}>Download the video (MP4, 11 MB)</a>
        </video>
        <p className="note" id="demo-note">
          What a secret removal looks like from both sides, and what the
          extension does about it. No sound needed.
        </p>
        <div className="folds">
          <details>
            <summary>
              Read the on-screen text
              <Icon name="down" small />
            </summary>
            <div className="inside">{TRANSCRIPT}</div>
          </details>
        </div>
      </div>
    </section>
  )
}

export default Demo
