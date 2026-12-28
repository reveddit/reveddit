import { beforeEach, describe, expect, it, vi } from 'vitest'

// A subreddit's history: asked for once, ahead of its page where another page
// links to it, and shown without waiting for more than it needs

const given = vi.hoisted(() => ({
  about: async (): Promise<any> => ({}),
  history: async (_question): Promise<any> => ({ data: [] }),
  comments: async (): Promise<any> => ({}),
  key: '',
  asked: [] as any[],
}))

vi.mock('utils', () => ({ getCustomClientID: () => given.key }))
vi.mock('api/common', () => ({
  NO_BOT_CHECK: 'no bot check',
  revedditErrorHandler: e => {
    throw new Error(`Reveddit error: ${e}`)
  },
}))
vi.mock('api/reveddit', () => ({
  agg_defaults_for_page: { limit: 100, sort: 'top', type: 'comments' },
  getAggregations: async question => {
    given.asked.push(question)
    return given.history(question)
  },
}))
vi.mock('api/reddit', () => ({
  getSubredditAbout: () => given.about(),
  getComments: () => given.comments(),
}))

const row = (id: string, extra = {}) => ({
  id_of_max_pos_removed_item: id,
  link_id: 'p1',
  rate: 0.5,
  last_created_utc: 1600000000,
  ...extra,
})

const getToken = vi.fn(async () => 'token')

// The page's own state for an address without any choices
const makeStore = (choices = {}) => {
  const state: Record<string, any> = {
    content: 'comments',
    n: 100,
    sort: 'top',
    before: '',
    after: '',
    ...choices,
  }
  return {
    state,
    getState: () => state,
    setState: async values => void Object.assign(state, values),
    returnSuccess: async (values = {}) => [true, values],
  }
}

const load = async () => {
  vi.resetModules()
  const { askAhead, getRevdditAggregations } =
    await import('data_processing/aggregations')
  const open = async (subreddit: string, store = makeStore()) => {
    const [, values] = await getRevdditAggregations(
      subreddit,
      store,
      undefined,
      getToken
    )
    Object.assign(store.state, values)
    return store.state
  }
  return { askAhead, open }
}

const settle = () => new Promise(resolve => setTimeout(resolve))

beforeEach(() => {
  given.about = async () => ({})
  given.history = async () => ({ data: [row('c1')] })
  given.comments = async () => ({})
  given.key = ''
  given.asked = []
  getToken.mockReset().mockResolvedValue('token')
})

describe('the history asked for ahead', () => {
  it('is what the page shows, with no second bot check or question', async () => {
    const { askAhead, open } = await load()
    askAhead('News', getToken)
    askAhead('news', getToken)
    const { items } = await open('news')
    expect(items.map(({ id }) => id)).toEqual(['c1'])
    expect(getToken).toHaveBeenCalledTimes(1)
    expect(given.asked).toHaveLength(1)
  })

  it('is used while it is still on its way', async () => {
    const { askAhead, open } = await load()
    let answer
    given.history = () => new Promise(resolve => (answer = resolve))
    askAhead('news', getToken)
    const page = open('news')
    await settle()
    answer({ data: [row('c1')] })
    expect((await page).items).toHaveLength(1)
    expect(given.asked).toHaveLength(1)
  })

  it.each([
    ['another subreddit', 'pics', {}],
    ['posts', 'news', { content: 'posts' }],
    ['another order', 'news', { sort: 'new' }],
    ['another number of them', 'news', { n: 25 }],
    ['other dates', 'news', { before: 1500000000 }],
    ['the next page', 'news', { rate_less: 0.4 }],
  ])('is not used for %s', async (_what, subreddit, choices) => {
    const { askAhead, open } = await load()
    askAhead('news', getToken)
    await open(subreddit, makeStore(choices))
    expect(given.asked).toHaveLength(2)
  })

  it('leaves it to the page to ask again after a failure', async () => {
    const { askAhead, open } = await load()
    getToken.mockRejectedValueOnce(new Error('Turnstile not loaded'))
    given.history = async ({ turnstile_token }) =>
      turnstile_token ? { data: [row('c1')] } : { error: 'no token' }
    askAhead('news', getToken)
    await settle()
    expect((await open('news')).items).toHaveLength(1)
  })
})

describe('the history page', () => {
  it('does not wait for Reddit to ask, and shows no 18+ subreddit', async () => {
    const { open } = await load()
    let about
    given.about = () => new Promise(resolve => (about = resolve))
    const page = open('news')
    await settle()
    expect(given.asked).toHaveLength(1)
    about({ over18: true })
    const { over18, items } = await page
    expect(over18).toBe(true)
    expect(items).toBeUndefined()
  })

  it('hides an 18+ subreddit also when the server fails', async () => {
    const { open } = await load()
    given.about = async () => {
      await settle()
      return { over18: true }
    }
    given.history = async () => {
      throw new Error('Reveddit error: 503')
    }
    expect((await open('news')).over18).toBe(true)
  })

  it('says that the bot check is missing where that is why', async () => {
    const { open } = await load()
    given.history = async () => {
      throw new Error('Reveddit error: 403')
    }
    await expect(open('news')).rejects.toThrow('Reveddit error: 403')
    getToken.mockRejectedValue(new Error('Turnstile timed out'))
    await expect(open('news')).rejects.toThrow('no bot check')
  })

  it('takes a refusal for a failure', async () => {
    const { open } = await load()
    given.history = async () => ({ error: 'refused' })
    await expect(open('news')).rejects.toThrow('no history in the answer')
  })

  it("lists comments whose post isn't on record, then links to it", async () => {
    const { open } = await load()
    given.key = 'a key'
    given.history = async () => ({
      data: [
        row('c1'),
        row('c2', { link_id: null }),
        row('c3', { link_id: null }),
      ],
    })
    let comments
    given.comments = () => new Promise(resolve => (comments = resolve))
    const store = makeStore()
    await open('news', store)
    const links = () =>
      store.state.items.map(({ link_id, awaits_post }) => [
        link_id || '',
        awaits_post,
      ])
    expect(links()).toEqual([
      ['p1', false],
      ['', true],
      ['', true],
    ])
    comments({ c2: { link_id: 't3_p2' } })
    await settle()
    expect(links()).toEqual([
      ['p1', false],
      ['p2', false],
      ['', false],
    ])
  })
})
