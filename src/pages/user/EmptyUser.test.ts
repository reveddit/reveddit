import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { EmptyUser, getAccountFacts } from './EmptyUser'

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('data_processing/user', () => ({}))
vi.mock('components/LookUp', () => ({ LookUp: () => null }))
vi.mock('components/Problem', () => ({ getTrouble: () => ({}) }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: ({ children }) => React.createElement('a', null, children),
}))
vi.mock('components/LoadState', () => ({
  EmptyBox: ({ title }) => React.createElement('div', null, title),
}))

const draw = (user_about: Record<string, any>) =>
  renderToStaticMarkup(
    React.createElement(EmptyUser, {
      user: 'someone',
      kind: '',
      global: { state: { user_about, items: [], sort: 'new', t: '' } },
    })
  ).replace(/<[^>]*>/g, '')

const created_utc = 1500000000

describe('an account without a post or comment to show', () => {
  it('most likely hides them where it has karma', () => {
    expect(draw({ created_utc, link_karma: 900, comment_karma: 20 })).toBe(
      'This history is most likely hidden'
    )
  })

  it('has none where it has no karma', () => {
    expect(draw({ created_utc, link_karma: 1, comment_karma: 0 })).toBe(
      'Nothing here yet'
    )
    // one of them is enough to go by
    expect(draw({ created_utc, link_karma: 900 })).toMatch(/hidden/)
  })

  // Reddit's web page of an account can leave its karma out
  it('is said to be neither where nobody told its karma', () => {
    expect(draw({ created_utc })).toBe('Nothing to show')
    expect(draw({})).toBe('Nothing to show')
  })
})

describe('the facts above a user page', () => {
  it('leave out a karma that nobody told', () => {
    const [age, ...others] = getAccountFacts({ created_utc })
    expect(age).toMatch(/ old$/)
    expect(others).toEqual([])
    expect(
      getAccountFacts({ created_utc, link_karma: 1000, comment_karma: 234 })
    ).toEqual([age, '1,234 karma'])
    expect(getAccountFacts({ created_utc, link_karma: 0 })).toEqual([
      age,
      '0 karma',
    ])
  })
})
