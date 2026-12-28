import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMParser } from 'linkedom'
import { LocalCopyBox } from './LocalCopy'
import type { LocalCopy } from '../../api/reddit/localCopies'

// A copy as its box shows it: whose copy it is beside the words, and of a post
// its title, its words and where its link went

vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))
vi.mock('components/common/Time', () => ({
  default: ({ prefix = '' }) => `${prefix}some time ago`,
}))

beforeEach(() => {
  vi.stubGlobal('DOMParser', DOMParser)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const LABEL =
  'Local copy, kept by your Reveddit Real-Time extension in this browser'
const comment: LocalCopy = {
  id: 't1_a',
  author: 'someone',
  html: '<p>kept words</p>',
  readAt: 1765100000000,
  removedAt: 1765200000000,
}
const post: LocalCopy = {
  ...comment,
  id: 't3_a',
  title: 'A kept title',
  link: 'https://www.example.com/story?a=1&b=2',
}
const shown = (copy: LocalCopy, isTitleShown = false) =>
  renderToStaticMarkup(
    React.createElement(LocalCopyBox, { copy, isTitleShown })
  )

describe('the box of a copy', () => {
  it('says whose copy it is, with a comment’s author and words', () => {
    const html = shown(comment)
    expect(html.split(LABEL)).toHaveLength(2)
    expect(html).toContain('someone')
    expect(html).toContain('<p>kept words</p>')
    expect(html).not.toContain('local-copy-title')
    expect(html).not.toContain('<a ')
  })

  it('shows a post’s title, words and link, which opens apart from this site', () => {
    const html = shown(post)
    expect(html).toContain(
      '<div class="local-copy-title" dir="auto">A kept title</div>'
    )
    expect(html).toContain('<p>kept words</p>')
    expect(html).toContain('>example.com</a>')
    expect(html).toContain('href="https://www.example.com/story?a=1&amp;b=2"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('says no title again that the page still shows', () => {
    const html = shown(post, true)
    expect(html).toContain('<p>kept words</p>')
    expect(html).toContain('someone')
    expect(html).toContain('>example.com</a>')
    expect(html).not.toContain('A kept title')
    const link = shown({ ...post, html: '' }, true)
    expect(link).toContain('>example.com</a>')
    expect(link).not.toContain('A kept title')
    // Never a box with nothing in it
    const title = { ...post, html: '', link: undefined }
    expect(shown(title, true)).toContain('A kept title')
  })

  it('leaves out the words of a post that had none', () => {
    const html = shown({ ...post, html: '' })
    expect(html).toContain('A kept title')
    expect(html).not.toContain('local-copy-words')
  })

  it.each(['javascript:alert(1)', 'data:text/html,x', 'http://'])(
    'shows no link to %s',
    link => {
      const html = shown({ ...post, link })
      expect(html).toContain('A kept title')
      expect(html).not.toContain('<a ')
    }
  )

  // Anyone who can write a post can write its title
  it('draws a title as text, never as HTML', () => {
    const html = shown({ ...post, title: '<img src=x onerror=alert(1)>' })
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('says whose copy it is again at the end of a long one', () => {
    const html = shown({ ...post, html: `<p>${'word '.repeat(300)}</p>` })
    expect(html.split(LABEL)).toHaveLength(3)
  })
})
