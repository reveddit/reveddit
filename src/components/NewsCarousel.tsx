import React, { useEffect, useState } from 'react'
import { media } from 'components/modals/Misc'
import { SocialLinks } from 'components/Misc'
import { Icon } from 'components/ui/Icon'

const ITEMS = [media.ofh, media.fe, media.yt, media.cw, media.csa]

export const NewsCarousel = () => {
  const [index, setIndex] = useState(0)
  const step = (by: number) =>
    setIndex(index => (index + by + ITEMS.length) % ITEMS.length)

  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === 'ArrowLeft') {
        step(-1)
      } else if (e.key === 'ArrowRight') {
        step(1)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const { title, content: Content } = ITEMS[index]
  return (
    <>
      <div className="news-steps">
        <button
          type="button"
          className="icon-button large back"
          aria-label="Previous"
          onClick={() => step(-1)}
        >
          <Icon name="down" />
        </button>
        <span>
          {index + 1} of {ITEMS.length}
        </span>
        <button
          type="button"
          className="icon-button large next"
          aria-label="Next"
          onClick={() => step(1)}
        >
          <Icon name="down" />
        </button>
      </div>
      <h3>{title}</h3>
      <Content topMessage={null} />
      <SocialLinks />
    </>
  )
}

export default NewsCarousel
