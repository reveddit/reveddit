import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from 'components/ui/Icon'

// The explainer's source (HTML animation + render scripts) lives outside this
// repo; these are its web encode (~10 MB) and poster frame.
const VIDEO_SRC = '/media/reveddit-real-time.mp4'
const POSTER_SRC = '/media/reveddit-real-time-poster.jpg'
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
        'What a secret removal on Reddit looks like to you versus everyone else, and how the Reveddit Real-Time extension alerts you, keeps a history, and flags removed comments and posts on Reddit.',
      thumbnailUrl: ORIGIN + POSTER_SRC,
      uploadDate: '2026-09-25',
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
      You comment on Reddit. It looks fine to you. Everyone else sees "Comment
      removed by moderator." No notification. No warning. No way to tell.
    </li>
    <li>
      It happens quietly. Moderators and automatic filters remove comments and
      posts without telling the author, and they vanish from your public
      profile, too. You'd never know unless you logged out and checked.
    </li>
    <li>
      Reveddit Real-Time gets you notified when your Reddit content is secretly
      removed. Free for Chrome, Firefox and Edge.
    </li>
    <li>
      Alerts: a desktop notification and a toolbar badge when your comment or
      post is removed, locked, or reapproved.
    </li>
    <li>
      History: what was removed, locked, or reapproved, and how long it took,
      with your original text, kept in your browser.
    </li>
    <li>
      On your profile: removed items are flagged. They look normal to you, but
      no one else can see them.
    </li>
    <li>
      In threads: your removed comments get a red edge, and removed posts get a
      note saying the subreddit can't see them.
    </li>
    <li>
      Watch anything: subscribe to any post or comment from the toolbar or by
      right-clicking a link to it, and get the same alerts.
    </li>
    <li>
      Simple and private: it starts watching your account automatically, uses
      your Reddit login with no sign-up, keeps your history in your browser, and
      is free and open source.
    </li>
    <li>Moderation is fine. Secret moderation is the problem.</li>
  </ol>
)

// A click puts the video in place of its button
export const Demo = () => {
  const [isOpen, setIsOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  useVideoJsonLd()

  const play = () => {
    // it has to be there within the click, or the browser won't play it
    flushSync(() => setIsOpen(true))
    // blocked or not loaded: its own controls are there to try again
    video.current.play().catch(() => {})
    video.current.focus({ preventScroll: true })
    box.current.scrollIntoView({ block: 'center' })
  }

  return (
    <section className="demo">
      {!isOpen && (
        <button
          type="button"
          className="btn"
          aria-label="Watch the demo, 1 minute 20"
          onClick={play}
        >
          <Icon name="play" small />
          Watch the demo, 1:20
        </button>
      )}
      <div ref={box} hidden={!isOpen}>
        <video
          ref={video}
          controls
          playsInline
          preload="none"
          width="1920"
          height="1080"
          poster={POSTER_SRC}
          aria-label="Reveddit Real-Time in 80 seconds"
          aria-describedby="demo-note"
          // back to the picture it starts with
          onEnded={() => video.current.load()}
        >
          <source src={VIDEO_SRC} type="video/mp4" />
          <a href={VIDEO_SRC}>Download the video (MP4, 10 MB)</a>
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
