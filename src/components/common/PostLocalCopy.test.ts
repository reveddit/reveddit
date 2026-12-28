import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, it, expect, vi } from 'vitest'
import { PageTypeProvider } from 'contexts/page'
import PostLocalCopy, { lacksWords } from './PostLocalCopy'

// these pull in the site's components; this cuts that short
vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('data_processing/comments', () => ({
  modlogSaysBotRemoved: () => false,
}))
vi.mock('state', () => ({
  removedFilter_types: {},
  localSort_types: {},
}))
// what the extension holds, and what the page asked about
const extension = vi.hoisted(() => ({ holds: '', asked: [] as string[] }))
vi.mock('api/reddit/bridge', () => ({ askExtension: vi.fn() }))
vi.mock('api/reddit/localCopies', async importOriginal => ({
  ...(await importOriginal<object>()),
  useHeldCopy: (id: string, removed: boolean) => {
    if (!removed) {
      return undefined
    }
    extension.asked.push(id)
    return extension.holds || undefined
  },
}))
vi.mock('components/comment/LocalCopy', () => ({
  default: ({ id, isTitleShown }) =>
    `button for ${id}${isTitleShown ? ', its title shown' : ''}`,
}))

const post = { name: 't3_a', title: 'A title', removed: true, selftext: '' }
const NOTICE =
  '[ Removed by Reddit on account of violating the [content policy](/help/contentpolicy). ]'

// Which removed posts the site asks the extension about: those whose text, or
// whose title, the removal took off this page
describe('a removed post that lacks its words', () => {
  it.each([
    ['its text gone', { selftext: '[removed]' }],
    ['its text gone, as old Reddit escapes it', { selftext: '\\[removed\\]' }],
    ['Reddit’s notice for its text', { selftext: NOTICE }],
    ['its text left out of a list', { selftext: '' }],
    ['no text given', { selftext: undefined }],
    [
      'a title Reddit wrote over, and its text',
      { title: '[ Removed by moderator ]', selftext: 'Archived text' },
    ],
    ['Reddit’s notice for its title', { title: NOTICE, selftext: 'Text' }],
    [
      'no title in its subreddit’s log',
      { title: 'A post without a title', selftext: 'Text' },
    ],
  ])('is one with %s', (_name, fields) => {
    expect(lacksWords({ ...post, ...fields })).toBe(true)
  })

  it.each([
    [
      'whose text shows, as its owner’s or an archived one does',
      { selftext: 'My words' },
    ],
    [
      'whose own words only start as Reddit’s do',
      { title: '[Removed] twice now', selftext: '[removed] by whom?' },
    ],
    ['its author deleted', { deleted: true, selftext: '[deleted]' }],
    ['that is up', { removed: false }],
    ['that is up, with nothing said of removal', { removed: undefined }],
  ])('is not one %s', (_name, fields) => {
    expect(lacksWords({ ...post, ...fields })).toBe(false)
  })
})

describe('its button', () => {
  const shown = (fields = {}, page = 'thread') =>
    renderToStaticMarkup(
      React.createElement(
        PageTypeProvider,
        { value: page },
        React.createElement(PostLocalCopy, { post: { ...post, ...fields } })
      )
    )
  const WIPED = { title: '[ Removed by moderator ]' }
  beforeEach(() => {
    extension.holds = 'words'
    extension.asked = []
  })

  it.each(['thread', 'user', 'subreddit_posts', 'subreddit_comments'])(
    'shows on a page the extension answers: %s',
    page => {
      expect(shown(WIPED, page)).toBe('button for t3_a')
      expect(extension.asked).toEqual(['t3_a'])
    }
  )

  it.each(['domain_posts', 'search', 'info', 'aggregations', ''])(
    'shows on no other, where nothing is asked: "%s"',
    page => {
      expect(shown(WIPED, page)).toBe('')
      expect(extension.asked).toEqual([])
    }
  )

  it('shows only where the extension holds a copy', () => {
    extension.holds = ''
    expect(shown(WIPED)).toBe('')
    expect(extension.asked).toEqual(['t3_a'])
  })

  it('says whether the page still shows the title', () => {
    expect(shown({ selftext: '[removed]' })).toBe(
      'button for t3_a, its title shown'
    )
  })

  // Its box would only say again what the page says
  it('shows for a copy with no text only where that tells something', () => {
    const permalink = '/r/a/comments/a/a_title/'
    const LINK = { permalink, url: 'https://www.example.com/story' }
    const TEXT = { permalink, url: 'https://www.reddit.com' + permalink }
    const titled = 'button for t3_a, its title shown'
    extension.holds = 'title'
    expect(shown({ ...WIPED, ...LINK })).toBe('button for t3_a')
    expect(shown(LINK)).toBe('')
    expect(shown({ permalink })).toBe('')
    extension.holds = 'link'
    expect(shown({ ...WIPED, ...LINK })).toBe('button for t3_a')
    expect(shown(LINK)).toBe('')
    // its subreddit's log gives a title and no link, and Reddit may put the
    // post's own address in the link's place
    expect(shown({ permalink })).toBe(titled)
    expect(shown(TEXT)).toBe(titled)
  })
})
