import React, { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from 'components/ui/Icon'
import { Menu } from 'components/ui/Menu'

// The links of a post or a comment, in one row. As many as fit are in view,
// the others are under More.

export interface ItemLink {
  text: React.ReactNode
  href?: string
  // to Reddit, so in a window of its own
  isElsewhere?: boolean
  onClick?: (event: React.MouseEvent) => void
  disabled?: boolean
}

type SetNumShown = (numShown: number) => void

const rows = new Map<HTMLElement, { max: number; setNumShown: SetNumShown }>()
const waiting = new Set<HTMLElement>()

const widthOf = (element: Element) => element.getBoundingClientRect().width

const getNumFitting = (row: HTMLElement, max: number) => {
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0
  let room = row.clientWidth + 0.5
  let menuWidth = 0
  const widths: number[] = []
  for (const child of Array.from(row.children) as HTMLElement[]) {
    if (child.matches('[data-link]')) {
      widths.push(widthOf(child) + gap)
    } else if (child.matches('.menu')) {
      menuWidth = widthOf(child)
    } else {
      // the extension's link, which it adds at the end of the row
      room -= widthOf(child) + gap
    }
  }
  const total = widths.reduce((sum, width) => sum + width, 0)
  if (widths.length <= max && total - gap <= room) {
    return widths.length
  }
  room -= menuWidth
  let num = 0
  while (num < Math.min(widths.length, max) && widths[num] <= room) {
    room -= widths[num++]
  }
  return Math.max(Math.min(1, max), num)
}

const showLinks = (row: HTMLElement, numShown: number) => {
  const links = row.querySelectorAll<HTMLElement>(':scope > [data-link]')
  links.forEach((link, i) => (link.hidden = i >= numShown))
  const menu = row.querySelector<HTMLElement>(':scope > .menu')
  if (menu) {
    menu.hidden = numShown >= links.length
  }
}

// Reads all rows at once, then changes them at once. A long thread has
// hundreds, and going back and forth would lay out the page for each.
const fitAll = () => {
  const visible = Array.from(waiting).filter(row => row.clientWidth)
  waiting.clear()
  visible.forEach(row =>
    row
      .querySelectorAll<HTMLElement>(':scope > [data-link], :scope > .menu')
      .forEach(child => (child.hidden = false))
  )
  const found = visible.map(row => getNumFitting(row, rows.get(row)?.max))
  visible.forEach((row, i) => {
    showLinks(row, found[i])
    rows.get(row)?.setNumShown(found[i])
  })
}

// Runs before the browser draws
const fitSoon = (row: HTMLElement) => {
  if (!waiting.size) {
    queueMicrotask(fitAll)
  }
  waiting.add(row)
}

let widthObserver: ResizeObserver
let linkObserver: MutationObserver

const watch = (row: HTMLElement) => {
  if (!widthObserver) {
    widthObserver = new ResizeObserver(entries =>
      entries.forEach(({ target }) => fitSoon(target as HTMLElement))
    )
    linkObserver = new MutationObserver(records =>
      records.forEach(({ target }) => fitSoon(target as HTMLElement))
    )
    // other letters, other widths
    document.fonts?.ready.then(() =>
      rows.forEach((_, everyRow) => fitSoon(everyRow))
    )
  }
  widthObserver.observe(row)
  linkObserver.observe(row, { childList: true })
}

const LinkOrButton = ({
  link: { text, href, isElsewhere = false, onClick, disabled = false },
  ...rest
}: {
  link: ItemLink
  [key: string]: any
}) =>
  href ? (
    <a
      href={href}
      onClick={onClick}
      {...(isElsewhere && { target: '_blank', rel: 'noopener' })}
      {...rest}
    >
      {text}
    </a>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} {...rest}>
      {text}
    </button>
  )

export const ItemLinks = ({
  links,
  max = Infinity,
  className = '',
}: {
  links: ItemLink[]
  // in view, where the others matter less. With 0, all are under More.
  max?: number
  className?: string
}) => {
  const root = useRef<HTMLDivElement>(null)
  const [numShown, setNumShown] = useState(Math.min(links.length, max))
  const texts = links.map(({ text }) => String(text)).join('|')

  useLayoutEffect(() => {
    const row = root.current
    rows.set(row, { max, setNumShown })
    watch(row)
    return () => {
      widthObserver.unobserve(row)
      rows.delete(row)
    }
  }, [max])

  useLayoutEffect(() => fitSoon(root.current), [texts, max])

  return (
    <div className={`item-links ${className}`} ref={root}>
      {links.map((link, i) => (
        <LinkOrButton
          key={i}
          link={link}
          data-link=""
          className={i ? '' : 'first'}
          hidden={i >= numShown}
        />
      ))}
      <Menu
        hidden={numShown >= links.length}
        label={
          <>
            More <Icon name="down" small />
          </>
        }
      >
        {close =>
          links.slice(numShown).map((link, i) => (
            <LinkOrButton
              key={i}
              className="option"
              link={{
                ...link,
                onClick: event => {
                  close({ refocus: true })
                  link.onClick?.(event)
                },
              }}
            />
          ))
        }
      </Menu>
    </div>
  )
}

export default ItemLinks
