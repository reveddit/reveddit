import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recordTransport } from 'api/reddit/status'
import IncompleteNote from './IncompleteNote'

// Reddit counts more comments than a thread's page has. The page says so, and
// asks for more of them when someone wants that.

const { store } = vi.hoisted(() => ({
  store: { state: {} as Record<string, any> },
}))

vi.mock('state', () => ({ useGlobalStore: () => store }))
vi.mock('data_processing/thread', () => ({ loadMoreComments: () => {} }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: ({ reddit, children }) =>
    React.createElement('a', { href: reddit }, children),
}))

const SORTS = ['top', 'new', 'old', 'controversial']

const draw = (
  state = {},
  { isLoading = false, ...more }: Record<string, boolean> = {}
) => {
  store.state = {
    items: Array(68).fill({}),
    threadPost: { num_comments: 278, permalink: '/r/sub/comments/p1/' },
    numLeftOut: 88,
    sortsForMore: SORTS,
    ...state,
  }
  const html = renderToStaticMarkup(
    React.createElement(IncompleteNote, {
      isLoading,
      more: { isAsking: false, hasFailed: false, ask: async () => {}, ...more },
    })
  )
  // nobody knows from this what became of the others
  expect(html).not.toMatch(/removed|deleted/)
  const [, button] = html.match(/<button[^>]*>(.*?)<\/button>/) || []
  return {
    words: html.replace(/<button.*<\/button>/, '').replace(/<[^>]*>/g, ''),
    button: button?.replace(/<[^>]*>/g, ''),
    isDisabled: /<button[^>]* disabled/.test(html),
    link: /<a href="([^"]*)"/.exec(html)?.[1],
  }
}

beforeEach(() => recordTransport('bridge', 'ok'))

describe('a thread that Reddit counts more comments in', () => {
  it('can be asked for more', () => {
    expect(draw()).toEqual({
      words: 'This page has only 68 of the 278 comments so far. ',
      button: 'Ask Reddit for more',
      isDisabled: false,
    })
  })

  it('has the same line while it loads, before anyone can ask', () => {
    expect(draw({}, { isLoading: true })).toEqual({
      words: 'This page has only 68 of the 278 comments so far. ',
      button: 'Ask Reddit for more',
      isDisabled: true,
    })
    // more may come by itself
    expect(draw({ numLeftOut: 0 }, { isLoading: true }).words).toMatch(/so far/)
  })

  it('says that it is asking', () => {
    expect(draw({}, { isAsking: true }).button).toBe('Asking Reddit')
  })

  it('has all that it can get once Reddit left nothing out', () => {
    expect(draw({ numLeftOut: 0, sortsForMore: SORTS.slice(1) })).toEqual({
      words: 'This page could load only 68 of the 278 comments. ',
      isDisabled: false,
    })
  })

  it('leads to Reddit for what is left after every way to ask', () => {
    expect(
      draw({
        items: Array(1227).fill({}),
        threadPost: { num_comments: 2766, permalink: '/r/sub/comments/p1/' },
        numLeftOut: 2358,
        sortsForMore: [],
      })
    ).toEqual({
      words:
        'This page could load only 1,227 of the 2,766 comments. See the others on Reddit',
      isDisabled: false,
      link: '/r/sub/comments/p1/',
    })
  })

  it('can be asked again when Reddit did not answer', () => {
    expect(draw({}, { hasFailed: true })).toMatchObject({
      words:
        'This page has only 68 of the 278 comments so far. Reddit didn&#x27;t answer. ',
      button: 'Try again',
    })
    recordTransport('bridge', 'refused (budget_exhausted)')
    expect(draw({}, { hasFailed: true }).words).toMatch(
      /That is as much as Reddit answers for now\. Wait a few minutes\. $/
    )
  })
})

describe('no line about how much is here', () => {
  it('when it is all there, or more than Reddit counts', () => {
    for (const num_comments of [68, 60, undefined]) {
      expect(draw({ threadPost: { num_comments } }).words).toBe('')
    }
  })

  it('on the page of one comment, unless some around it are missing', () => {
    const linked = { initialFocusCommentID: 'c1' }
    expect(draw(linked).words).toBe('')
    expect(draw({ ...linked, numCommentsNotLoaded: 3 })).toMatchObject({
      words:
        'This page could load only some of the comments. See the others on Reddit',
      button: undefined,
    })
  })
})
