import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A thread shows what Reddit has as soon as it is there. The check for bots
// takes seconds, and only the question for archived comments waits for it.

const { reddit, archive } = vi.hoisted(() => ({
  reddit: {
    // the answers to each question for the thread, in order
    threads: [] as (() => Promise<any>)[],
    asked: [] as any[],
    userPage: [] as any[],
    // what the subreddit's public log says of the post
    log: {} as Record<string, any>,
  },
  archive: {
    comments: {} as Record<string, any>,
    asked: [] as any[],
  },
}))

// utils pulls in the site's components; these cut that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('components/layout/DefaultLayout', () => ({
  pageTypes: { thread: 'thread' },
}))
vi.mock('api/common', async importOriginal => ({
  ...(await importOriginal<typeof import('api/common')>()),
  // no pauses between questions
  redditLimiter: { schedule: (ask: () => any) => ask() },
  pushshiftLimiter: { schedule: (ask: () => any) => ask() },
}))
vi.mock('api/reddit/auth', () => ({ getAuth: async () => {} }))
vi.mock('api/reddit', async () => ({
  kindsReverse: { t1: 'c', t3: 's' },
  EmptyUserPageResult: { items: [] },
  queryUserPage: async () => ({ user: 'someone', items: reddit.userPage }),
  getSubredditAbout: async () => ({}),
  getItems: async () => ({}),
  // for those with an API key
  getComments: async () => ({}),
  getModlogsComments: async () => ({}),
  getModlogsPosts: async () => reddit.log,
  getPostWithComments: (question: any) => {
    reddit.asked.push(question)
    return reddit.threads.shift()()
  },
}))
vi.mock('api/pushshift', () => ({
  PUSHSHIFT_MAX_COUNT_PER_QUERY: 100,
  commentsByThreadReturnValueDefaults: { comments: {}, last: undefined },
  getPost: async () => undefined,
  getCommentsByThread: async () => ({ comments: {}, last: undefined }),
}))
vi.mock('api/reveddit', () => ({
  agg_defaults_for_page: {},
  getModerators: async () => ({}),
  getUmodlogsThread: async () => ({ posts: {}, comments: {} }),
  getWaybackComments: async () => ({}),
  getArchivedCommentsByID: async () => ({}),
  submitMissingComments: async () => {},
  getCommentsByThread: async (question: any) => {
    archive.asked.push(question)
    return archive.comments
  },
}))

const ADDRESS = '/v/sub/comments/p1/a_title/'

const makePost = (extra = {}) => ({
  id: 'p1',
  name: 't3_p1',
  title: 'a title',
  author: 'poster',
  subreddit: 'sub',
  selftext: '',
  is_self: true,
  num_comments: 2,
  created_utc: 1765000000,
  permalink: '/r/sub/comments/p1/a_title/',
  ...extra,
})

const makeComment = (id: string, extra = {}) => ({
  id,
  name: 't1_' + id,
  author: 'someone',
  body: 'words of ' + id,
  score: 3,
  subreddit: 'sub',
  link_id: 't3_p1',
  parent_id: 't3_p1',
  created_utc: 1765000100,
  permalink: `/r/sub/comments/p1/a_title/${id}/`,
  ...extra,
})

const REMOVED = { author: '[deleted]', body: '[removed]' }

const answer = (comments: any[], post = makePost()) => ({
  post,
  comments: Object.fromEntries(comments.map(c => [c.id, c])),
  moreComments: {},
  moreCommentIDs: {},
  oldestComment: comments[0] || {},
})

const settle = () => new Promise(resolve => setTimeout(resolve, 5))

// Opens a thread, with the check still running
const open = async ({ commentID = undefined, add_user = '' } = {}) => {
  const { getRevdditThreadItems } = await import('./thread')
  const state: Record<string, any> = { ps_after: '', localSort: 'score' }
  // what the comments on the page said, for each time it changed
  const views: Record<string, string>[] = []
  const jumps: any[] = []
  let endCheck: { resolve: (token: string) => void; reject: (e: Error) => void }
  const setState = async (values: Record<string, any>) => {
    Object.assign(state, values)
    if (values.items) {
      views.push(
        Object.fromEntries(
          values.items.map(({ id }) => [id, values.itemsLookup[id].body])
        )
      )
    }
  }
  const loaded = getRevdditThreadItems(
    'p1',
    commentID,
    undefined,
    add_user,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    'sub',
    {
      getState: () => state,
      setState,
      updateURLFromGivenState: () => {},
      returnSuccess: async values => [true, values],
      returnError: async values => [false, values],
    },
    Promise.resolve({}),
    () => new Promise((resolve, reject) => (endCheck = { resolve, reject })),
    options => jumps.push(options)
  )
  loaded.catch(() => {})
  await settle()
  return { state, views, jumps, loaded, endCheck }
}

beforeEach(() => {
  reddit.threads = []
  reddit.asked = []
  reddit.userPage = []
  reddit.log = {}
  archive.comments = {}
  archive.asked = []
  const location = { pathname: ADDRESS, search: '', hash: '' }
  vi.stubGlobal('window', {
    localStorage: { getItem: () => null, setItem: () => {} },
    location,
    history: {
      replaceState: (_state, _title, address: string) => {
        location.pathname = address
      },
    },
  })
  vi.stubGlobal('document', { title: '' })
})
afterEach(() => vi.unstubAllGlobals())

describe('a thread, while the check for bots runs', () => {
  it('shows what Reddit has, and then the archived words', async () => {
    reddit.threads = [
      async () => answer([makeComment('a'), makeComment('b', REMOVED)]),
    ]
    archive.comments = { b: makeComment('b', { body: 'archived words' }) }
    const { state, views, loaded, endCheck } = await open()

    expect(state.threadPost.title).toBe('a title')
    expect(views).toEqual([{ a: 'words of a', b: '[removed]' }])
    expect(archive.asked).toEqual([])

    endCheck.resolve('a-token')
    const [isLoaded, { items }] = await loaded
    expect(isLoaded).toBe(true)
    expect(views[1]).toEqual({ a: 'words of a', b: 'archived words' })
    expect(items.map(({ id }) => id).sort()).toEqual(['a', 'b'])
    // the token counts once
    expect(archive.asked).toHaveLength(1)
    expect(archive.asked[0]).toMatchObject({
      link_id: 'p1',
      num_comments: 2,
      turnstile_token: 'a-token',
    })
    expect(reddit.asked).toHaveLength(1)
  })

  it('does without a token when the check fails', async () => {
    reddit.threads = [async () => answer([makeComment('a', REMOVED)])]
    archive.comments = { a: makeComment('a', { body: 'archived words' }) }
    const { views, loaded, endCheck } = await open()
    endCheck.reject(new Error('Turnstile timed out'))
    await loaded
    expect(archive.asked).toHaveLength(1)
    expect(archive.asked[0].turnstile_token).toBeUndefined()
    expect(views.at(-1)).toEqual({ a: 'archived words' })
  })

  it('says at once that Reddit refused, without a question to the archive', async () => {
    reddit.threads = [
      () => Promise.reject(Object.assign(new Error(), { status: 404 })),
    ]
    const { loaded } = await open()
    await expect(loaded).rejects.toMatchObject({ reason: 'no_thread' })
    expect(archive.asked).toEqual([])
  })

  it('goes to a linked comment at once, and again for more to come', async () => {
    reddit.threads = [async () => answer([makeComment('b')])]
    const { state, jumps, loaded, endCheck } = await open({ commentID: 'b' })
    expect(state.initialFocusCommentID).toBe('b')
    expect(jumps).toEqual([{ isFirstView: true }])
    endCheck.resolve('a-token')
    await loaded
    expect(jumps).toHaveLength(2)
    expect(archive.asked).toHaveLength(1)
    expect(archive.asked[0]).toMatchObject({
      comment_id: 'b',
      root_comment_id: 'b',
      turnstile_token: 'a-token',
    })
  })

  it("shows a long thread's second answer before the archived comments", async () => {
    const post = makePost({ num_comments: 900 })
    reddit.threads = [
      async () => answer([makeComment('a')], post),
      async () => answer([makeComment('a'), makeComment('new')], post),
    ]
    const { views, loaded, endCheck } = await open()
    expect(views).toEqual([
      { a: 'words of a' },
      { a: 'words of a', new: 'words of new' },
    ])
    endCheck.resolve('a-token')
    await loaded
    expect(reddit.asked).toHaveLength(2)
  })

  it('keeps the comments that only their author’s page has', async () => {
    reddit.threads = [async () => answer([makeComment('a')])]
    reddit.userPage = [makeComment('mine')]
    const { views, loaded, endCheck } = await open({
      add_user: 'someone..c.new..',
    })
    expect(views[0]).toHaveProperty('mine', 'words of mine')
    endCheck.resolve('a-token')
    await loaded
    for (const view of views) {
      expect(view).toHaveProperty('mine', 'words of mine')
    }
  })
})

// Reddit's web pages, which the extension reads once Reddit refuses its data,
// don't say what a comment on its author's page replies to
describe('the title of a removed post', () => {
  const REMOVED_POST = {
    title: '[ Removed by moderator ]',
    selftext: '[removed]',
    is_robot_indexable: false,
    removed_by_category: 'moderator',
  }
  const titlesOf = async (extra = {}) => {
    reddit.threads = [
      async () => answer([], makePost({ ...REMOVED_POST, ...extra })),
    ]
    const { state, loaded, endCheck } = await open()
    endCheck.resolve('a-token')
    await loaded
    return { page: state.threadPost.title, tab: document.title }
  }

  it('comes from the log, for the page and its tab', async () => {
    reddit.log = { p1: { id: 'p1', target_title: 'Sun &amp; shade' } }
    expect(await titlesOf()).toEqual({
      page: 'Sun &amp; shade',
      tab: 'Sun & shade',
    })
  })

  it('stays as Reddit gives it without a log', async () => {
    const { title } = REMOVED_POST
    expect(await titlesOf()).toEqual({ page: title, tab: title })
  })

  it('stays as Reddit gives it when its author deleted the post', async () => {
    reddit.log = { p1: { id: 'p1', target_title: 'Sun &amp; shade' } }
    const { title } = REMOVED_POST
    const deleted = { author: '[deleted]', removed_by_category: 'deleted' }
    expect(await titlesOf(deleted)).toEqual({ page: title, tab: title })
  })
})

describe('comments of an author’s page that name no parent', () => {
  const unplaced = (id: string, extra = {}) => {
    const { parent_id: _, ...comment } = makeComment(id, extra)
    return comment
  }

  it('take their place from the thread, or stay out of it', async () => {
    reddit.threads = [
      async () =>
        answer([
          makeComment('a'),
          makeComment('b', {
            ...REMOVED,
            parent_id: 't1_a',
            edited: 1765000200,
          }),
        ]),
    ]
    reddit.userPage = [unplaced('b'), unplaced('elsewhere')]
    const { state, loaded, endCheck } = await open({
      add_user: 'someone..c.new..',
    })
    endCheck.resolve('a-token')
    await loaded
    expect(Object.keys(state.itemsLookup).sort()).toEqual(['a', 'b'])
    const { b } = state.itemsLookup
    expect(b).toMatchObject({ parent_id: 't1_a', body: 'words of b' })
    // which the page doesn't say either
    expect(b.edited).toBe(1765000200)
    expect(state.commentTree[0].replies.map(({ id }) => id)).toEqual(['b'])
  })
})

describe('more of a long thread, for whoever asks', () => {
  const post = makePost({ num_comments: 278 })
  const gives = (comments: any[], numLeftOut: number) => async () => ({
    ...answer(comments, post),
    numLeftOut,
  })
  const getIDs = ({ items }) => items.map(({ id }) => id).sort()

  // Opens a thread and lets it load, as its page does
  const openLoaded = async (options = {}) => {
    const opened = await open(options)
    opened.endCheck.resolve('a-token')
    const [, values] = await opened.loaded
    const { state } = opened
    Object.assign(state, values)
    const { loadMoreComments } = await import('./thread')
    const global = {
      getState: () => state,
      setState: async values => Object.assign(state, values),
    }
    return { state, askForMore: () => loadMoreComments(global) }
  }

  it('comes with one request, among the comments that are here', async () => {
    reddit.threads = [
      gives([makeComment('a'), makeComment('b', REMOVED)], 88),
      gives(
        [
          makeComment('a'),
          makeComment('reply', { parent_id: 't1_a' }),
          makeComment('b', REMOVED),
          makeComment('c', REMOVED),
          makeComment('mod', { author: 'mod', distinguished: 'moderator' }),
        ],
        0
      ),
    ]
    archive.comments = { b: makeComment('b', { body: 'archived words' }) }
    const { state, askForMore } = await openLoaded()
    expect(getIDs(state as any)).toEqual(['a', 'b'])
    expect(state.numLeftOut).toBe(88)
    expect(reddit.asked).toHaveLength(1)

    await askForMore()
    expect(reddit.asked).toHaveLength(2)
    expect(reddit.asked[1]).toEqual({
      threadID: 'p1',
      subreddit: 'sub',
      limit: 500,
      sort: 'top',
    })
    expect(archive.asked).toHaveLength(1)
    expect(getIDs(state as any)).toEqual(['a', 'b', 'c', 'mod', 'reply'])
    expect(state.itemsLookup.b.body).toBe('archived words')
    expect(state.itemsLookup.c.removed).toBe(true)
    expect(state.moderators.sub).toEqual({ mod: true })
    const [a] = state.commentTree.filter(({ id }) => id === 'a')
    expect(a.replies.map(({ id }) => id)).toEqual(['reply'])
    expect(state.numLeftOut).toBe(0)
  })

  it('is asked for in another order each time', async () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    reddit.threads = ids.map(id => gives([makeComment(id)], 88))
    const { state, askForMore } = await openLoaded()
    while (state.sortsForMore.length) {
      await askForMore()
    }
    expect(reddit.asked.slice(1).map(({ sort }) => sort)).toEqual([
      'top',
      'new',
      'old',
      'controversial',
    ])
    expect(getIDs(state as any)).toEqual(ids)
  })

  // The extension reads a thread's web page once Reddit refuses its data. A page
  // gives the same comments again for the same order.
  it.each([
    ['', 278, ['top'], ['new', 'old', 'controversial']],
    [
      ', or for more of it at first',
      900,
      ['top', 'new'],
      ['old', 'controversial'],
    ],
  ])(
    'is not asked for again in an order that a web page was%s',
    async (_, num_comments, atFirst, later) => {
      const ofPage = (id: string) => async () => ({
        ...answer([makeComment(id)], makePost({ num_comments })),
        numLeftOut: 88,
        fromPages: true,
      })
      reddit.threads = ['a', 'b', 'c', 'd'].map(ofPage)
      const { state, askForMore } = await openLoaded()
      expect(reddit.asked.map(({ sort }) => sort)).toEqual(atFirst)
      while (state.sortsForMore.length) {
        await askForMore()
      }
      expect(reddit.asked.map(({ sort }) => sort)).toEqual([
        ...atFirst,
        ...later,
      ])
    }
  )

  // That page had only the comment and what is around it
  it('is asked for in the first order too after a page of one comment', async () => {
    window.location.pathname = ADDRESS + 'a/'
    reddit.threads = [
      async () => ({
        ...answer([makeComment('a')]),
        numLeftOut: 88,
        fromPages: true,
      }),
    ]
    const { state } = await openLoaded({ commentID: 'a' })
    expect(state.sortsForMore).toEqual(['top', 'new', 'old', 'controversial'])
  })

  it('is asked for in the next order at once when all of it is here', async () => {
    reddit.threads = [
      gives([makeComment('a')], 88),
      gives([makeComment('a')], 88),
      gives([makeComment('a'), makeComment('b')], 88),
    ]
    const { state, askForMore } = await openLoaded()
    await askForMore()
    expect(reddit.asked.slice(1).map(({ sort }) => sort)).toEqual([
      'top',
      'new',
    ])
    expect(getIDs(state as any)).toEqual(['a', 'b'])
    expect(state.sortsForMore).toEqual(['old', 'controversial'])
  })

  it('can be asked for again after Reddit gave no answer', async () => {
    reddit.threads = [
      gives([makeComment('a')], 88),
      () => Promise.reject(new Error('busy')),
      gives([makeComment('b')], 0),
    ]
    const { state, askForMore } = await openLoaded()
    await expect(askForMore()).rejects.toThrow('busy')
    expect(getIDs(state as any)).toEqual(['a'])
    await askForMore()
    expect(reddit.asked.map(({ sort }) => sort)).toEqual(['top', 'top', 'top'])
    expect(getIDs(state as any)).toEqual(['a', 'b'])
  })

  it('tells of a comment that only its author’s page had', async () => {
    reddit.threads = [
      gives([makeComment('a')], 88),
      gives([makeComment('a'), makeComment('mine')], 0),
    ]
    reddit.userPage = [makeComment('mine')]
    const { state, askForMore } = await openLoaded({
      add_user: 'someone..c.new..',
    })
    expect(state.itemsLookup.mine.is_unconfirmed).toBe(true)
    await askForMore()
    expect(state.itemsLookup.mine.is_unconfirmed).toBeUndefined()
    expect(state.itemsLookup.mine.also_in_add_user).toBe(true)
    expect(getIDs(state as any)).toEqual(['a', 'mine'])
  })

  it('is all of it after a link to a comment that is gone', async () => {
    window.location.pathname = ADDRESS + 'gone/'
    reddit.threads = [gives([], 0)]
    const { state } = await openLoaded({ commentID: 'gone' })
    expect(state.initialFocusCommentID).toBeUndefined()
    expect(state.numLeftOut).toBe(278)
  })
})

describe('the address, once the archived comments are there', () => {
  it('loses a comment that is not in the thread', async () => {
    window.location.pathname = ADDRESS + 'gone/'
    reddit.threads = [async () => answer([])]
    const { loaded, endCheck } = await open({ commentID: 'gone' })
    endCheck.resolve('a-token')
    await loaded
    expect(window.location.pathname).toBe(ADDRESS)
  })

  it('stays that of someone who has gone on meanwhile', async () => {
    reddit.threads = [async () => answer([makeComment('a')])]
    const { loaded, endCheck } = await open()
    window.location.pathname = ADDRESS + 'a/'
    endCheck.resolve('a-token')
    await loaded
    expect(window.location.pathname).toBe(ADDRESS + 'a/')
  })

  // The archive says who wrote a removed comment, and its author's page has
  // other words for it by now. The address keeps where those came from.
  const openEdited = () => {
    window.location.pathname = ADDRESS + 'b/'
    reddit.threads = [async () => answer([makeComment('b', REMOVED)])]
    archive.comments = { b: makeComment('b', { body: 'archived words' }) }
    reddit.userPage = [makeComment('b', { body: 'edited words' })]
    return open({ commentID: 'b' })
  }

  it('gets the author whose page had other words', async () => {
    const { loaded, endCheck } = await openEdited()
    endCheck.resolve('a-token')
    const [, { itemsLookup }] = await loaded
    expect(itemsLookup.b.body).toBe('edited words')
    expect(window.location.pathname).toMatch(/\/b\/\?add_user=someone\b/)
    expect(document.title).toBe('a title')
  })

  it('and the title stay those of another page someone went to', async () => {
    const { loaded, endCheck } = await openEdited()
    window.location.pathname = '/about/faq/'
    document.title = 'Frequently asked questions'
    endCheck.resolve('a-token')
    const [, { itemsLookup }] = await loaded
    expect(itemsLookup.b.body).toBe('edited words')
    expect(window.location.pathname).toBe('/about/faq/')
    expect(document.title).toBe('Frequently asked questions')
  })
})
