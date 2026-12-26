import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useIsMobile } from 'hooks/mobile'
import { leaveBoxes, useBackToClose } from 'hooks/useBackToClose'

const MARGIN = 8

type Close = (options?: { refocus?: boolean }) => void

// Help opened from a menu leads back to it
const isInDialog = (element: Element | null) =>
  Boolean(element?.closest?.('.scrim'))

const opensElsewhere = (e, link: HTMLAnchorElement) =>
  link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey

// A button with a box below it. A click outside, Escape, or moving on with Tab
// closes the box, and so does close(), which its content is given. On a phone,
// so does Back.
export const Menu = ({
  label,
  children,
  buttonClass = '',
  boxClass = '',
  hidden = false,
  ...buttonProps
}: {
  label: React.ReactNode
  children: React.ReactNode | ((close: Close) => React.ReactNode)
  buttonClass?: string
  boxClass?: string
  hidden?: boolean
  title?: string
  'aria-label'?: string
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [side, setSide] = useState('')
  const root = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()
  useBackToClose(isOpen && isMobile, () => setIsOpen(false))

  const close: Close = ({ refocus = false } = {}) => {
    setIsOpen(false)
    if (refocus) {
      button.current?.focus()
    }
  }

  useEffect(() => {
    if (!isOpen) return undefined
    const closeIfOutside = e => {
      if (!root.current?.contains(e.target) && !isInDialog(e.target)) {
        close()
      }
    }
    document.addEventListener('pointerdown', closeIfOutside)
    return () => document.removeEventListener('pointerdown', closeIfOutside)
  }, [isOpen])

  // Opens to the right and down, unless there is no room for it there
  useLayoutEffect(() => {
    if (!isOpen || getComputedStyle(box.current).position === 'fixed') {
      setSide('')
      return
    }
    const { width, height } = box.current.getBoundingClientRect()
    const at = button.current.getBoundingClientRect()
    const toLeft =
      at.left + width > document.documentElement.clientWidth - MARGIN &&
      at.right - width > MARGIN
    const upward =
      at.bottom + height > window.innerHeight - MARGIN &&
      at.top - height > MARGIN
    setSide(`${toLeft ? 'to-left' : ''} ${upward ? 'upward' : ''}`)
  }, [isOpen])

  const onKeyDown = e => {
    if (!isOpen) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      close({ refocus: true })
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (e.target.tagName === 'SELECT') return
      const options: HTMLElement[] = Array.from(
        box.current.querySelectorAll('.option:not(:disabled)')
      )
      if (!options.length) return
      e.preventDefault()
      const at = options.indexOf(document.activeElement as HTMLElement)
      const next = e.key === 'ArrowDown' ? at + 1 : at < 0 ? -1 : at - 1
      options.at(next % options.length)?.focus()
    }
  }

  const onBoxClickCapture = e => {
    const link = e.target.closest('a[href]')
    if (
      link &&
      !opensElsewhere(e, link) &&
      leaveBoxes(() => {
        link.click()
        close()
      })
    ) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // The header stays when a link leads to another page of the site
  const onBoxClick = e => {
    if (e.target.closest('a[href]')) {
      close()
    }
  }

  const onBlur = ({ relatedTarget }) => {
    if (
      relatedTarget &&
      !root.current.contains(relatedTarget) &&
      !isInDialog(relatedTarget)
    ) {
      close()
    }
  }

  return (
    <span
      className="menu"
      hidden={hidden}
      ref={root}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <button
        type="button"
        ref={button}
        className={buttonClass}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        {...buttonProps}
      >
        {label}
      </button>
      {isOpen && (
        <div
          ref={box}
          className={`popover ${boxClass} ${side}`}
          onClickCapture={onBoxClickCapture}
          onClick={onBoxClick}
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </span>
  )
}

export default Menu
