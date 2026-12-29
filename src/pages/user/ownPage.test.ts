import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import User from './index'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('data_processing/user', () => ({}))
vi.mock('components/layout/DefaultLayout', () => ({}))
vi.mock('components/filters', () => ({}))
vi.mock('api/reddit/extensionStatus', () => ({
  useExtensionStatus: () => 'running',
}))
vi.mock('components/RevdditFetcher', () => ({ withFetch: Page => Page }))
vi.mock('./EmptyUser', () => ({
  EmptyUser: () => null,
  getAccountFacts: () => [],
}))
vi.mock('./EndOfList', () => ({ EndOfList: () => null }))
vi.mock('./HiddenAccount', () => ({}))
vi.mock('./SearchUnderRemoved', () => ({ useSearchUnderRemoved: () => ({}) }))
vi.mock('components/LoadState', () => ({}))
vi.mock('components/Problem', () => ({}))
vi.mock('components/ui/Links', () => ({
  CopyButton: () => null,
  NewWindowLink: () => null,
}))
vi.mock('components/ItemList', () => ({
  HarderLine: () => null,
  ItemList: () => null,
  SavedFiltersLine: () => null,
  ListHeadline: ({ found, visible, listing }) =>
    `[${found || (visible ? 'posts only' : `all ${listing.numMatching}`)}]`,
}))

// read as the modules load
vi.hoisted(() =>
  vi.stubGlobal('window', {
    localStorage: { getItem: () => null },
    location: { search: '', pathname: '/user/someone' },
  })
)

const item = (name: string, marks = {}) => ({ name, ...marks })
const UNSURE = { reveddit_unverified: true }

// The headline in [], and the lines below it
const draw = (items, whosePage) => {
  const state = { items, whosePage, removedFilter: 'all' }
  return renderToStaticMarkup(
    React.createElement(User as any, {
      match: { params: { user: 'someone' } },
      global: { getState: () => state, state },
      listing: {
        numMatching: items.length,
        numMatchingPosts: 0,
        numUnknownPosts: 0,
        shownItems: items,
      },
    })
  )
    .replace(/<[^>]*>/g, '')
    .replace(/&#x27;/g, "'")
}

describe("a page of one's own account", () => {
  const UNKNOWN = { own: 'unknown' }

  // As in a Firefox private window that is signed in to a second account, or that
  // shows an older part of the list
  it('says that nothing is known of its comments where the extension confirmed none', () => {
    expect(draw([item('t1_a', UNSURE), item('t1_b', UNSURE)], UNKNOWN)).toBe(
      "[2 comments]The extension hasn't checked these comments lately, so it can't tell which of them were removed."
    )
  })

  it('counts the removed ones where it confirmed one, or knows of a removal', () => {
    expect(draw([item('t1_a', UNSURE), item('t1_b')], UNKNOWN)).toBe('[all 2]')
    expect(
      draw([item('t1_a', UNSURE), item('t1_b', { removed: true })], UNKNOWN)
    ).toBe('[all 2]')
    expect(draw([item('t1_a', UNSURE)], { own: 'yes' })).toBe('[all 1]')
  })

  it("is not taken for someone else's, nor someone else's for it", () => {
    expect(draw([item('t1_a'), item('t1_b')], UNKNOWN)).toBe(
      "[2 comments]Reddit no longer shows which of someone else's comments were removed."
    )
  })
})
