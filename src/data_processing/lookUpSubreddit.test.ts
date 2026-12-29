import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A subreddit's page says that there is no public log as soon as this site
// knows, and what Reddit says about the subreddit after that still counts

const given = vi.hoisted(() => ({
  about: async (): Promise<any> => ({}),
  // what this site's server has, or a function that fails
  logs: async (): Promise<any> => ({}),
  numListsAsked: 0,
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
vi.mock('api/reddit/jsonp', () => ({ redditFetch: async () => ({}) }))
vi.mock('api/pushshift', () => ({}))
vi.mock('data_processing/subreddit_posts', () => ({}))
vi.mock('api/reddit', () => ({ getSubredditAbout: () => given.about() }))
vi.mock('api/reveddit', () => ({ getModerators: async () => ({}) }))

const LISTS = 'modlogs-subreddits'
const LOGS = { open: { pml: true }, old: { ml: true } }

let kept: Map<string, string>

const keep = (data, ageSeconds: number) =>
  kept.set(
    LISTS,
    JSON.stringify({
      data,
      updated: Math.floor(Date.now() / 1000) - ageSeconds,
    })
  )

// What the page is told, in order
const makeStore = () => {
  const said: string[] = []
  return {
    said,
    setState: async ({ publicLog, ...rest }: Record<string, any>) => {
      said.push(publicLog || `over18: ${rest.over18}`)
    },
  }
}

const load = async () => {
  vi.resetModules()
  return (await import('data_processing/comments')).lookUpSubreddit
}

const settle = () => new Promise(resolve => setTimeout(resolve))

beforeEach(() => {
  kept = new Map()
  given.about = async () => ({ over18: false })
  given.logs = async () => LOGS
  given.numListsAsked = 0
  vi.stubGlobal('window', {
    localStorage: {
      getItem: key => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
      removeItem: key => kept.delete(key),
    },
  })
  vi.stubGlobal('REVEDDIT_FLASK_HOST_SHORT', 'https://api.test/short/')
  vi.stubGlobal('fetch', async () => {
    given.numListsAsked += 1
    const data = await given.logs()
    return { json: async () => data }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('whether the log of a subreddit is public', () => {
  it.each([
    ['closed', 'none'],
    ['Old', 'elsewhere'],
    ['Open', 'read'],
  ])('is said of r/%s before Reddit answers: %s', async (name, kind) => {
    const lookUpSubreddit = await load()
    let about
    given.about = () => new Promise(resolve => (about = resolve))
    const store = makeStore()
    const found = lookUpSubreddit(name, store)
    await settle()
    expect(store.said).toEqual([kind])
    about({ over18: true })
    expect((await found).publicLog).toBe(kind)
    expect(store.said).toEqual([kind, 'over18: true'])
  })

  it('is said at once by the list this browser has, even an old one', async () => {
    const lookUpSubreddit = await load()
    keep(LOGS, 90 * 86400)
    const store = makeStore()
    const found = lookUpSubreddit('closed', store)
    expect(store.said).toEqual(['none'])
    await found
    expect(given.numListsAsked).toBe(1)
  })

  it('is right in the end when that list was out of date', async () => {
    const lookUpSubreddit = await load()
    keep({ old: { ml: true } }, 90 * 86400)
    const store = makeStore()
    expect((await lookUpSubreddit('open', store)).publicLog).toBe('read')
    expect(store.said.filter(said => !/over18/.test(said))).toEqual([
      'none',
      'read',
    ])
  })

  it('takes a list from the last ten minutes for the answer', async () => {
    const lookUpSubreddit = await load()
    keep(LOGS, 60)
    expect((await lookUpSubreddit('open', makeStore())).publicLog).toBe('read')
    expect(given.numListsAsked).toBe(0)
  })
})

describe('when something fails', () => {
  const failList = () => {
    given.logs = async () => {
      throw new Error('502')
    }
  }

  it("gives Reddit's reason, list or no list", async () => {
    const lookUpSubreddit = await load()
    given.about = async () => ({ reason: 'private', error: 403 })
    const private_ = { reason: 'private' }
    await expect(lookUpSubreddit('a', makeStore())).rejects.toMatchObject(
      private_
    )
    failList()
    kept.clear()
    await expect(lookUpSubreddit('a', makeStore())).rejects.toMatchObject(
      private_
    )
  })

  it('says that a subreddit without a public log is quarantined', async () => {
    const lookUpSubreddit = await load()
    const answer = { reason: 'quarantined', error: 403 }
    given.about = () => Promise.reject(answer)
    await expect(lookUpSubreddit('a', makeStore())).rejects.toMatchObject({
      reason: 'quarantined',
    })
  })

  it('says that the list is missing when Reddit gives no reason', async () => {
    const lookUpSubreddit = await load()
    failList()
    const store = makeStore()
    await expect(lookUpSubreddit('a', store)).rejects.toThrow(
      "Reveddit error: the list of public moderators' logs didn't load"
    )
    expect(store.said).toEqual(['over18: false'])
  })

  it('goes on with an old list when a new one fails', async () => {
    const lookUpSubreddit = await load()
    keep(LOGS, 86400)
    failList()
    expect((await lookUpSubreddit('open', makeStore())).publicLog).toBe('read')
  })
})
