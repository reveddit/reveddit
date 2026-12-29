import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import NoThread from './NoThread'

const { store } = vi.hoisted(() => ({
  store: { state: {} as Record<string, any> },
}))
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('state', () => ({ useGlobalStore: () => store }))
vi.mock('react-router-dom', () => ({
  useParams: () => ({ threadID: 'abc123' }),
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: ({ reddit, children }) =>
    React.createElement('a', { href: reddit }, children),
}))
vi.mock('components/LoadState', () => ({
  EmptyBox: ({ title, children }) =>
    React.createElement('div', null, `${title}. `, children),
}))

const draw = (loadProblem?: Record<string, any>) => {
  store.state = { loadProblem }
  return renderToStaticMarkup(
    React.createElement(NoThread, { subreddit: 'sub' })
  ).replace(/<[^>]*>/g, '')
}

// Once Reddit closes an address, it can answer 404 there for everyone
describe('a thread that Reddit answers 404 for', () => {
  it('is said to be missing once its web page is', () => {
    const words = draw({ fromPages: true })
    expect(words).toMatch(/^Reddit shows no thread at this address\. /)
    expect(words).not.toMatch(/refusing/)
  })

  it('may only be refused where the page heard no more than that', () => {
    for (const problem of [{ fromPages: false }, {}, undefined]) {
      const words = draw(problem)
      expect(words).toMatch(/^Reddit answered &quot;not found&quot;\. /)
      expect(words).toMatch(/Reddit is refusing this site&#x27;s requests\.$/)
    }
  })
})
