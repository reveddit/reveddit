import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { parse, textSaysRemoved } from 'utils'

// Reddit sends a post's text with its < > & escaped
export const decodeEntities = (text: string) => {
  const area = document.createElement('textarea')
  area.innerHTML = text || ''
  return area.value
}

// Two lines of a post's text, then Show more, where there is more
export const PostText = ({ selftext }: { selftext: string }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isCut, setIsCut] = useState(false)
  const words = useRef<HTMLDivElement>(null)
  const html = useMemo(() => parse(decodeEntities(selftext)), [selftext])

  useLayoutEffect(() => {
    if (isOpen) return undefined
    const check = () => {
      const { scrollHeight, clientHeight } = words.current
      setIsCut(scrollHeight > clientHeight + 2)
    }
    const observer = new ResizeObserver(check)
    check()
    observer.observe(words.current)
    return () => observer.disconnect()
  }, [isOpen, html])

  return (
    <>
      <div
        className={`words-of-item ${isOpen ? '' : 'two-lines'}`}
        dir="auto"
        ref={words}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {(isOpen || isCut) && (
        <button
          type="button"
          className="link-button show-more"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}

export const hasText = post => post.selftext && !textSaysRemoved(post.selftext)

export default PostText
