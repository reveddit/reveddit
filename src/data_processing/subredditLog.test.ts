import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// What a subreddit's pages end with, by what Reddit answers for its log. Reddit
// is a fake: it answers by address, as a key gets it or as the extension passes
// it on.

type Answer = { status: number; data?: any }

const reddit = vi.hoisted(() => ({
  answer: (_url: URL): any => undefined,
  // the extension only says what a refusal's status was
  way: 'key' as 'key' | 'extension',
  asked: [] as string[],
}))

vi.mock('api/reddit/jsonp', () => ({
  redditFetch: async (address: string) => {
    const url = new URL(address)
    reddit.asked.push(url.pathname + (url.searchParams.get('type') || ''))
    const { status, data }: Answer = reddit.answer(url)
    if (!status) {
      throw new TypeError('Failed to fetch')
    }
    const ok = status === 200
    if (!ok && reddit.way === 'extension') {
      throw Object.assign(new Error(`refused (${status})`), { status })
    }
    // a refusal need not be JSON
    const json = async () =>
      data === undefined ? JSON.parse('<html>') : structuredClone(data)
    return { ok, status, json, headers: { get: () => null } }
  },
}))
vi.mock('api/reddit/auth', () => ({
  getAuth: async () => ({}),
  customKeyMintFailed: () => false,
}))
vi.mock('api/reddit/bridge', () => ({}))
vi.mock('api/reveddit', () => ({
  getModerators: async () => ({}),
  getUmodlogsPosts: async () => ({}),
  getUmodlogsComments: async () => ({}),
}))
vi.mock('api/pushshift', () => ({
  PUSHSHIFT_MAX_COUNT_PER_QUERY: 1000,
  getPostsBySubredditOrDomain: async () => [],
  getCommentsBySubreddit: async () => [],
}))
vi.mock('api/removeddit', () => ({}))
// utils and the labels pull in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))

const SUB = 'examplelogs'
const LOG = `/r/${SUB}/about/log/.json`

const listing = (children: any[]) => ({
  kind: 'Listing',
  data: { after: null, children: children.map(data => ({ data })) },
})

const about = { data: { display_name: SUB, over18: false, quarantine: false } }

const makeStore = () => {
  const state: Record<string, any> = { n: 1000, items: [], itemsLookup: {} }
  const setState = async (extra = {}) => Object.assign(state, extra)
  return {
    getState: () => state,
    setState,
    returnSuccess: async (extra = {}) => [true, extra],
  }
}

// Loads one of the two pages, as its component does
const open = async (kind: 'posts' | 'comments') => {
  const posts = await import('data_processing/subreddit_posts')
  const comments = await import('data_processing/comments')
  const global = makeStore()
  const load =
    kind === 'posts'
      ? posts.getRevdditPostsBySubreddit
      : comments.getRevdditCommentsBySubreddit
  const [isLoaded, loaded] = await load(SUB, global, Promise.resolve({}))
  return { isLoaded, loaded, items: global.getState().items }
}

beforeEach(() => {
  vi.resetModules()
  reddit.way = 'key'
  reddit.asked = []
  const kept = new Map([
    [
      'modlogs-subreddits',
      JSON.stringify({
        data: { [SUB]: { pml: true } },
        updated: Math.floor(Date.now() / 1000),
      }),
    ],
  ])
  vi.stubGlobal('window', {
    location: { pathname: `/v/${SUB}/`, search: '' },
    localStorage: {
      getItem: key => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
      removeItem: key => kept.delete(key),
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const PAGES = ['posts', 'comments'] as const
const WAYS = ['key', 'extension'] as const
const EACH = PAGES.flatMap(page => WAYS.map(way => [page, way] as const))

const answerForLog = (answer: Answer, forAbout: Answer) => {
  reddit.answer = ({ pathname }) =>
    /\/about\/(log|spam)\//.test(pathname) ? answer : forAbout
}
const HAS_ABOUT = { status: 200, data: about }

describe('a log that isn’t there', () => {
  it.each(EACH)('is what the %s page says, by %s', async (page, way) => {
    reddit.way = way
    answerForLog({ status: 404 }, HAS_ABOUT)
    const { isLoaded, loaded, items } = await open(page)
    expect({ isLoaded, loaded, items }).toEqual({
      isLoaded: true,
      loaded: { publicLog: 'gone' },
      items: [],
    })
    // the reads that every visit to a public log makes, and none to make sure
    expect(reddit.asked.sort()).toEqual(
      [
        `/r/${SUB}/about/.json`,
        `/r/${SUB}/about/spam/.json`,
        `${LOG}remove${page === 'posts' ? 'link' : 'comment'}`,
        `${LOG}spam${page === 'posts' ? 'link' : 'comment'}`,
      ].sort()
    )
  })

  // 0: no answer at all
  it.each(
    EACH.flatMap(([page, way]) =>
      [0, 401, 403, 429, 500, 503].map(status => [page, way, status] as const)
    )
  )(
    'isn’t what the %s page says when the %s gets a %i',
    async (page, way, status) => {
      reddit.way = way
      answerForLog({ status }, HAS_ABOUT)
      const error = await open(page).catch(e => e)
      expect(error.message).toMatch(/^Could not connect to Reddit/)
      expect(error).not.toHaveProperty('reason')
    }
  )

  // the log is asked for twice: for what was removed, and for what was removed
  // as spam
  const answerOnly = (kept: 'remove' | 'spam') => {
    reddit.answer = ({ pathname, searchParams }) =>
      !/\/about\/(log|spam)\//.test(pathname)
        ? HAS_ABOUT
        : (searchParams.get('type') || '').startsWith(kept)
          ? { status: 200, data: listing([]) }
          : { status: 404 }
  }

  it.each(EACH)(
    'is what the %s page says by the list of what was removed, by %s',
    async (page, way) => {
      reddit.way = way
      answerOnly('spam')
      expect((await open(page)).loaded.publicLog).toBe('gone')
      answerOnly('remove')
      expect((await open(page)).loaded.publicLog).not.toBe('gone')
    }
  )

  it.each(WAYS)('is no trouble for a thread, by %s', async way => {
    reddit.way = way
    answerForLog({ status: 404 }, HAS_ABOUT)
    const { getModlogsPosts, getModlogsComments } = await import('api/reddit')
    const thread = { subreddit: SUB, link_id: 'p1' }
    expect(await getModlogsPosts(thread)).toEqual({})
    expect(await getModlogsComments(thread)).toEqual({})
  })

  it.each(EACH)(
    'counts for less on the %s page than a subreddit nobody can open, by %s',
    async (page, way) => {
      reddit.way = way
      answerForLog({ status: 404 }, { status: 403, data: { error: 403 } })
      await expect(open(page)).rejects.toMatchObject({ reason: 'forbidden' })
    }
  )
})
