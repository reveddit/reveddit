import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// What a subreddit's pages end with, by what Reddit answers for its log, and the
// titles they show. Reddit is a fake: it answers by address, as a key gets it or
// as the extension passes it on.

type Answer = { status: number; data?: any }

const reddit = vi.hoisted(() => ({
  answer: (_url: URL): any => undefined,
  // the extension says what a refusal's status was, and from 0.0.6.10 on what
  // reason Reddit gives for it, if any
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
      throw Object.assign(new Error(`refused (${status})`), {
        status,
        ...(data?.reason && { data }),
      })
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
  getMissingComments: async () => ({ comments: {}, meta: {} }),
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
const now = 1766660000

const listing = (children: any[]) => ({
  kind: 'Listing',
  data: { after: null, children: children.map(data => ({ data })) },
})

const about = { data: { display_name: SUB, over18: false, quarantine: false } }

// An action in the log
const removal = (name: string, extra = {}) => ({
  action: name.startsWith('t3') ? 'removelink' : 'removecomment',
  mod: 'example_mod',
  details: 'remove',
  created_utc: now,
  subreddit: SUB,
  target_fullname: name,
  target_author: 'sample_reader',
  target_permalink: `/r/${SUB}/comments/${name.startsWith('t3') ? name.slice(3) + '/a_title/' : 'p1/what_grows_in_shade/' + name.slice(3) + '/'}`,
  ...extra,
})

const BY_MODERATOR = '[ Removed by moderator ]'

// A removed post, as Reddit answers a key
const post = (id: string, extra = {}) => ({
  id,
  name: 't3_' + id,
  title: BY_MODERATOR,
  selftext: '[removed]',
  author: 'sample_reader',
  subreddit: SUB,
  created_utc: now - 3600,
  num_comments: 2,
  score: 1,
  permalink: `/r/${SUB}/comments/${id}/a_title/`,
  is_robot_indexable: false,
  removed_by_category: 'moderator',
  ...extra,
})

const comment = (id: string, extra = {}) => ({
  id,
  name: 't1_' + id,
  link_id: 't3_p1',
  parent_id: 't3_p1',
  author: '[deleted]',
  body: '[removed]',
  subreddit: SUB,
  created_utc: now - 3600,
  score: 1,
  permalink: `/r/${SUB}/comments/p1/what_grows_in_shade/${id}/`,
  ...extra,
})

const makeStore = () => {
  const state: Record<string, any> = { n: 1000, items: [], itemsLookup: {} }
  const setState = async (extra = {}) => Object.assign(state, extra)
  return {
    getState: () => state,
    setState,
    returnSuccess: async (extra = {}) => [true, extra],
  }
}

// Loads one of a subreddit's pages, as its component does
const open = async (kind: 'posts' | 'comments' | 'missing comments') => {
  const posts = await import('data_processing/subreddit_posts')
  const comments = await import('data_processing/comments')
  const missing = await import('data_processing/missing_comments')
  const global = makeStore()
  const load = {
    posts: posts.getRevdditPostsBySubreddit,
    comments: comments.getRevdditCommentsBySubreddit,
    'missing comments': missing.getRevdditMissingComments,
  }[kind]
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

// By the log, then as Reddit answers a key: api/info has posts and comments
const givesKey = (log: any[], items: any[], forAbout: Answer = HAS_ABOUT) => {
  reddit.answer = ({ pathname, searchParams }) => {
    if (pathname.startsWith('/api/info')) {
      const names = (searchParams.get('id') || '').split(',')
      return {
        status: 200,
        data: listing(items.filter(({ name }) => names.includes(name))),
      }
    }
    if (/\/about\/log\//.test(pathname)) {
      const isRemoval = searchParams.get('type').startsWith('remove')
      return { status: 200, data: listing(isRemoval ? log : []) }
    }
    return /\/about\/spam\//.test(pathname) ? { status: 403 } : forAbout
  }
}

describe('a subreddit that Reddit refuses, with a reason', () => {
  const REASONS = ['private', 'quarantined'] as const
  const EACH_REASON = PAGES.flatMap(page =>
    REASONS.map(reason => [page, reason] as const)
  )
  const refusal = (reason: string) => ({
    status: 403,
    data: { reason, message: 'Forbidden', error: 403 },
  })
  const ABOUT = `/r/${SUB}/about/.json`

  it.each(EACH_REASON)(
    'shows its public log on the %s page, by the extension: %s',
    async (page, reason) => {
      reddit.way = 'extension'
      const name = page === 'posts' ? 't3_p1' : 't1_c1'
      givesKey([removal(name)], [], refusal(reason))
      expect((await open(page)).items).toMatchObject([{ id: name.slice(3) }])
      // no more than when the extension gave only the status
      const asked = reddit.asked
      reddit.asked = []
      vi.resetModules()
      givesKey([removal(name)], [], { status: 403 })
      expect((await open(page)).items).toMatchObject([{ id: name.slice(3) }])
      expect(asked).toEqual(reddit.asked)
    }
  )

  it.each(EACH_REASON)(
    'says that on the %s page, by the extension, where its log is refused too: %s',
    async (page, reason) => {
      reddit.way = 'extension'
      answerForLog({ status: 403 }, refusal(reason))
      await expect(open(page)).rejects.toMatchObject({ reason })
    }
  )

  it.each(EACH_REASON)(
    'says that on the %s page, by a key, and asks for nothing more: %s',
    async (page, reason) => {
      givesKey([removal('t3_p1'), removal('t1_c1')], [], refusal(reason))
      await expect(open(page)).rejects.toMatchObject({ reason })
      expect(reddit.asked).toEqual([ABOUT])
    }
  )

  // that page shows nothing of the log
  it.each(WAYS.flatMap(way => REASONS.map(reason => [way, reason] as const)))(
    'says that on the page of missing comments, by %s, and asks for nothing more: %s',
    async (way, reason) => {
      reddit.way = way
      givesKey([removal('t1_c1')], [], refusal(reason))
      await expect(open('missing comments')).rejects.toMatchObject({ reason })
      expect(reddit.asked).toEqual([ABOUT])
    }
  )
})

describe('the title of a removed post', () => {
  const titleOf = async (inLog: string | undefined, extra = {}) => {
    givesKey([removal('t3_p1', { target_title: inLog })], [post('p1', extra)])
    const { items } = await open('posts')
    expect(items).toHaveLength(1)
    return items[0].title
  }

  it('comes from the log where Reddit wrote over it', async () => {
    expect(await titleOf('What grows in shade?')).toBe('What grows in shade?')
  })

  it('comes from it too where Reddit no longer says who wrote the post', async () => {
    expect(await titleOf('What grows?', { author: '[deleted]' })).toBe(
      'What grows?'
    )
  })

  it.each([
    ['the log has none', undefined, {}],
    ['the log has the same', BY_MODERATOR, {}],
    ['the log has another notice', '[ Removed by Reddit ]', {}],
    ['the log says its author deleted it', '[deleted by user]', {}],
    [
      'its author deleted it',
      'What grows in shade?',
      { author: '[deleted]', removed_by_category: 'deleted' },
    ],
  ])('stays as Reddit gives it when %s', async (_why, inLog, extra) => {
    expect(await titleOf(inLog, extra)).toBe(BY_MODERATOR)
  })

  it.each([
    ['is a title', 'What grows in deep shade?'],
    // where a moderator removed it as well
    ['says its author deleted it', '[deleted by user]'],
  ])('stays as Reddit gives it when that %s', async (_why, title) => {
    const extra = { title, author: '[deleted]' }
    expect(await titleOf('What grows in shade?', extra)).toBe(title)
  })
})

describe('the title of the post under which a comment was removed', () => {
  const titleFor = async (
    inPost: Record<string, any>,
    inComment: Record<string, any> = {}
  ) => {
    givesKey(
      [removal('t1_c1', { target_body: 'made-up words' })],
      [post('p1', inPost), comment('c1', inComment)]
    )
    const { items } = await open('comments')
    expect(items).toHaveLength(1)
    expect(items[0].body).toBe('made-up words')
    return items[0].link_title
  }

  it('comes from the comment’s address where Reddit wrote over it', async () => {
    expect(await titleFor({})).toBe('what grows in shade')
  })

  const at = (words: string) => ({
    permalink: `/r/${SUB}/comments/p1/${words}/c1/`,
  })

  it.each([
    ['removed_my_wisdom_teeth_today', 'removed my wisdom teeth today'],
    ['removed_by_reddit_for_no_reason', 'removed by reddit for no reason'],
    ['deleted_scenes_of_a_film', 'deleted scenes of a film'],
  ])('comes from an address that says %s', async (words, title) => {
    expect(await titleFor({}, at(words))).toBe(title)
  })

  it.each([
    'removed',
    'removed_by_moderator',
    'removed_by_reddit',
    'removed_by_reddit_in_response_to_a_copyright',
    'removed_by_reddit_on_account_of_violating_the',
    'deleted',
    'deleted_by_user',
    // a title without letters
    '_',
  ])('stays as Reddit gives it when the address says %s', async words => {
    expect(await titleFor({}, at(words))).toBe(BY_MODERATOR)
  })

  it.each([
    ['is a title', { title: 'What grows in shade?' }],
    [
      'only looks like Reddit’s words',
      {
        title: '[Removed scenes]',
        is_robot_indexable: true,
        removed_by_category: null,
      },
    ],
    [
      'is of a post its author deleted',
      {
        title: BY_MODERATOR,
        author: '[deleted]',
        removed_by_category: 'deleted',
      },
    ],
    ['says its author deleted the post', { title: '[deleted by user]' }],
  ])('stays as Reddit gives it when that %s', async (_why, inPost) => {
    expect(await titleFor(inPost)).toBe(inPost.title)
  })
})
