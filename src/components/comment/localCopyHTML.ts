// A local copy's words (api/reddit/localCopies.ts) as React elements made of
// only what Reddit's markdown makes, never set as HTML. Ported from the
// extension's markdownNodes and setRedditHTML (real-time-extension
// src/src/dom-helpers.ts), with its keeping rules, and stricter on links. The
// words came from a Reddit page, which a script in that page can forge, and
// code running on this site can use the extension's bridge, which reads Reddit
// with the person's login.

import { createElement, Fragment, ReactNode } from 'react'

const HTML_NS = 'http://www.w3.org/1999/xhtml'
const MARKDOWN_TAGS = new Set(
  'a b blockquote br code del div em h1 h2 h3 h4 h5 h6 hr i li ol p pre s span strike strong sub sup table tbody td tfoot th thead tr u ul'.split(
    ' '
  )
)
// No class (the site's own styles), id, style or event handler comes along.
// Values are React's prop names.
const KEPT_ATTRIBUTES = new Map([
  ['align', 'align'],
  ['colspan', 'colSpan'],
  ['rowspan', 'rowSpan'],
  ['start', 'start'],
  ['title', 'title'],
])
// Code and controls, not words, so what's inside goes too
const DROPPED_TAGS = new Set(
  'embed head iframe math noscript object script select style svg template textarea title'.split(
    ' '
  )
)
// Whitespace between a table's rows and cells isn't text React may draw there
const TABLE_PARTS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr'])
// How a spoiler reads in Reddit's markdown, kept so it stays hidden here
export const SPOILER_CLASS = 'md-spoiler-text'

// http and https only. A relative link is Reddit's, as the words were.
export const webAddress = (value: string): string | null => {
  try {
    const url = new URL(value, 'https://www.reddit.com/')
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : null
  } catch {
    return null
  }
}

export const linkTo = (href: string) => ({
  href,
  target: '_blank',
  rel: 'noopener noreferrer',
})

// A picture, GIF or video stands as a labelled link, so showing a copy
// fetches nothing
const mediaLabel = (el: Element) =>
  el.localName === 'img'
    ? '[image]'
    : el.localName === 'shreddit-player' || el.localName === 'video'
      ? el.hasAttribute('gif')
        ? '[gif]'
        : '[video]'
      : undefined

const markdownElements = (parent: Node, inLink = false): ReactNode[] =>
  Array.from(parent.childNodes).flatMap((node): ReactNode[] => {
    if (node.nodeType === 3) {
      const text = node.textContent || ''
      const inTable = TABLE_PARTS.has((parent as Element).localName)
      return inTable && !text.trim() ? [] : [text]
    }
    if (node.nodeType !== 1) {
      return []
    }
    const el = node as Element
    if (el.namespaceURI !== HTML_NS || DROPPED_TAGS.has(el.localName)) {
      return []
    }
    const label = mediaLabel(el)
    if (label) {
      const src = webAddress(el.getAttribute('src') || '')
      return [inLink || !src ? label : createElement('a', linkTo(src), label)]
    }
    const isLink = el.localName === 'a'
    const children = markdownElements(el, inLink || isLink)
    const spoiler =
      el.localName === 'shreddit-spoiler' ||
      el.classList.contains(SPOILER_CLASS)
    if (!spoiler && !MARKDOWN_TAGS.has(el.localName)) {
      return children
    }
    const props: Record<string, string> = {}
    for (const { name, value } of Array.from(el.attributes)) {
      const prop = KEPT_ATTRIBUTES.get(name)
      if (prop) {
        props[prop] = value
      }
    }
    if (spoiler) {
      props.className = SPOILER_CLASS
    }
    const href = isLink && webAddress(el.getAttribute('href') || '')
    if (href) {
      Object.assign(props, linkTo(href))
    }
    const tag = MARKDOWN_TAGS.has(el.localName) ? el.localName : 'span'
    return [createElement(tag, props, ...children)]
  })

// The copy's HTML, parsed in a document of its own, one with no window, so
// nothing in it runs or loads, then rebuilt as React elements
export const localCopyWords = (html: string): ReactNode => {
  const parsed = new DOMParser().parseFromString(
    `<html><body>${html}`,
    'text/html'
  )
  return createElement(Fragment, null, ...markdownElements(parsed.body))
}
