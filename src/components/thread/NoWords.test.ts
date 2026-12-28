import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A removed comment says what became of its words. While the thread loads,
// the site's own archive may still have them.

const { store } = vi.hoisted(() => ({
  store: { state: {} as Record<string, any> },
}))

vi.mock('state', async importOriginal => ({
  ...(await importOriginal<typeof import('state')>()),
  useGlobalStore: () => store,
}))
vi.mock('hooks/useTurnstile', () => ({ useTurnstile: () => ({}) }))
vi.mock('contexts/page', () => ({ usePageType: () => 'thread' }))
// these pull in the site's components
vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('components/layout/DefaultLayout', () => ({
  pageTypes: { thread: 'thread' },
}))

const removed = (extra = {}) => ({
  id: 'a',
  link_id: 't3_p',
  created_utc: 1765000000,
  author: '[deleted]',
  body: '[removed]',
  removed: true,
  ...extra,
})

const draw = async (comment, state, search = {}) => {
  store.state = state
  const { default: NoWords } = await import('./NoWords')
  const { useCopySearch } = await import('data_processing/RestoreComment')
  const Line = () =>
    React.createElement(NoWords, {
      author: comment.author,
      ...useCopySearch(comment),
      ...search,
    })
  return renderToStaticMarkup(React.createElement(Line))
}

beforeEach(() => {
  vi.stubGlobal('window', {
    localStorage: { getItem: () => null, setItem: () => {} },
    location: { pathname: '/', search: '', hash: '' },
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('a comment without words', () => {
  it('says that they are looked for while the thread loads', async () => {
    expect(await draw(removed(), { loading: true })).toBe(
      '<span class="no-words" data-later="Its words and author are not public">' +
        'Looking for its words and author</span>'
    )
  })

  it('says that they are not public once it has loaded', async () => {
    expect(await draw(removed(), { loading: false })).toBe(
      '<span class="no-words" role="status">' +
        'Its words and author are not public</span>'
    )
  })

  it('says so at once when its author is known, as from a public log', async () => {
    for (const loading of [true, false]) {
      expect(await draw(removed({ author: 'someone' }), { loading })).toBe(
        '<span class="no-words" role="status">Its words are not public</span>'
      )
    }
  })

  it('says how a search for a copy goes', async () => {
    const line = await draw(
      removed(),
      { loading: false },
      { status: 'Looking in the Internet Archive', isSearching: true }
    )
    expect(line).toContain('class="spinner small"')
    expect(line).toContain('Looking in the Internet Archive')
    expect(line).not.toContain('public')
  })
})
