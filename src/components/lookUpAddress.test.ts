import { describe, it, expect, vi } from 'vitest'

vi.mock('utils', () => ({ PATH_STR_SUB: '/v', PATH_STR_USER: '/y' }))

import { lookUpAddress } from './lookUpAddress'

const address = (typed: string, options = {}) =>
  lookUpAddress(typed, options).address

describe('where a look-up leads', () => {
  it('takes a name in any of the ways people write it', () => {
    for (const typed of [
      'Some_Name',
      'u/some_name',
      '/u/some_name',
      'user/some_name/',
      ' u/some_name ',
      'https://www.reddit.com/user/some_name/',
      'old.reddit.com/u/some_name',
      'https://www.reveddit.com/y/some_name/',
    ]) {
      expect(address(typed)).toBe('/y/some_name/')
      expect(address(typed, { loadsAll: true })).toBe('/y/some_name/?all=true')
    }
  })

  it('takes a bare name for what the box asks for', () => {
    expect(address('gardening', { bareNameIs: 'subreddit' })).toBe(
      '/v/gardening/?localSort=num_comments'
    )
  })

  it('takes a subreddit, and its other pages', () => {
    expect(address('r/gardening')).toBe('/v/gardening/?localSort=num_comments')
    expect(address('https://www.reddit.com/r/gardening')).toBe(
      '/v/gardening/?localSort=num_comments'
    )
    expect(address('r/gardening/comments')).toBe('/v/gardening/comments/')
    expect(address('r/gardening/history')).toBe('/v/gardening/history')
  })

  it('takes a link to a thread or a comment', () => {
    expect(
      address('https://www.reddit.com/r/gardening/comments/abc123/a_title/')
    ).toBe('/v/gardening/comments/abc123/a_title/')
    expect(
      address(
        'https://old.reddit.com/r/gardening/comments/abc123/_/def456/?context=3'
      )
    ).toBe('/v/gardening/comments/abc123/_/def456/?context=3')
    expect(address('https://redd.it/abc123')).toBe('/abc123')
    expect(address('https://www.reddit.com/comments/abc123/a_title/')).toBe(
      '/comments/abc123/a_title/'
    )
  })

  it("says why a link from Reddit's app can't be followed", () => {
    const { problem } = lookUpAddress(
      'https://www.reddit.com/r/gardening/s/aBcDeF123'
    )
    expect(problem).toMatch(/app/)
  })

  it('takes a link to another site, or a site', () => {
    expect(address('https://i.redd.it/picture.png')).toBe(
      '/info/?url=https%3A%2F%2Fi.redd.it%2Fpicture.png'
    )
    expect(address('https://example.com/an-article?id=1')).toBe(
      '/info/?url=https%3A%2F%2Fexample.com%2Fan-article%3Fid%3D1'
    )
    expect(address('example.com')).toBe('/domain/example.com/')
  })

  it("says so when it can't tell what is meant", () => {
    for (const typed of ['two words', '???', 'https://www.reddit.com/']) {
      expect(lookUpAddress(typed).problem).toBeTruthy()
    }
  })
})
