import { describe, expect, it, vi } from 'vitest'
import {
  LogEntry,
  getEntriesOfKind,
  getItemsFromLog,
} from 'data_processing/public_log'
import { getReason, modlogSaysBotRemoved } from 'data_processing/comments'
import {
  AUTOMOD_REMOVED,
  MOD_OR_AUTOMOD_REMOVED,
  USER_REMOVED,
} from 'components/common/RemovedBy'

// the labels pull in the site's components, and those the whole site; these cut
// that short
vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('api/reddit', () => ({}))
vi.mock('api/reveddit', () => ({}))
vi.mock('api/pushshift', () => ({}))
vi.mock('api/removeddit', () => ({}))
vi.mock('api/common', () => ({}))
vi.mock('data_processing/posts', () => ({}))

const HOUR = 3600
const now = 1766660000

const post: LogEntry = {
  id: 'p1',
  link_id: 't3_p1',
  action: 'removelink',
  mod: 'example_mod',
  details: 'remove',
  created_utc: now - 5 * HOUR,
  subreddit: 'examplelogs',
  target_fullname: 't3_p1',
  target_author: 'sample_reader',
  target_title: 'A made-up post',
  target_permalink: '/r/examplelogs/comments/p1/a_madeup_post/',
}

const comment: LogEntry = {
  ...post,
  id: 'c1',
  action: 'removecomment',
  target_fullname: 't1_c1',
  target_title: undefined,
  target_body: 'made-up words',
  target_permalink: '/r/examplelogs/comments/p1/a_madeup_post/c1/',
}

// the list of spam has posts as Reddit gives them, without an action
const spam: LogEntry = {
  id: 's1',
  link_id: 't3_s1',
  name: 't3_s1',
  created_utc: now - 2 * HOUR,
  subreddit: 'examplelogs',
  author: 'other_reader',
  title: 'Another made-up post',
  selftext: 'its text',
  url: 'https://example.com/a',
  domain: 'example.com',
  score: 1,
  num_comments: 4,
  target_permalink: '/r/examplelogs/comments/s1/another/',
}

describe('getEntriesOfKind', () => {
  it('leaves out the posts that come along where comments were asked for', () => {
    const log = { c1: comment, s1: spam, p1: post }
    expect(Object.keys(getEntriesOfKind(log, 't1'))).toEqual(['c1'])
    expect(Object.keys(getEntriesOfKind(log, 't3'))).toEqual(['s1', 'p1'])
  })
})

describe('getItemsFromLog', () => {
  it('makes a card of what the log says about a post', () => {
    const [item] = getItemsFromLog([post]) as any[]
    expect(item).toMatchObject({
      name: 't3_p1',
      title: 'A made-up post',
      author: 'sample_reader',
      permalink: '/r/examplelogs/comments/p1/a_madeup_post/',
      removed: true,
      removedby: MOD_OR_AUTOMOD_REMOVED,
      modlog: { mod: 'example_mod', details: 'remove' },
    })
    // neither is in the log
    expect(item).not.toHaveProperty('score')
    expect(item).not.toHaveProperty('num_comments')
  })

  it("gives a comment its words, and its post's title from the address", () => {
    const [item] = getItemsFromLog([comment]) as any[]
    expect(item).toMatchObject({
      name: 't1_c1',
      body: 'made-up words',
      link_title: 'a madeup post',
      link_permalink: '/r/examplelogs/comments/p1/a_madeup_post/',
    })
  })

  it('says of a time from the log that it is when it was removed', () => {
    const [fromSpam, fromLog] = getItemsFromLog([post, spam]) as any[]
    expect(fromLog).toMatchObject({
      created_utc: now - 5 * HOUR,
      prefix: 'removed ',
    })
    expect(fromSpam.created_utc).toBe(now - 2 * HOUR)
    expect(fromSpam).not.toHaveProperty('prefix')
  })

  it('goes by the name in the log, not by that time, to tell a bot', () => {
    const items = getItemsFromLog([
      post,
      { ...post, id: 'p2', target_fullname: 't3_p2', mod: 'AutoModerator' },
    ]) as any[]
    expect(items.map(item => item.removedby)).toEqual([
      MOD_OR_AUTOMOD_REMOVED,
      AUTOMOD_REMOVED,
    ])
    expect(items.map(item => modlogSaysBotRemoved(item.modlog, item))).toEqual([
      false,
      true,
    ])
  })

  it("tells a deleted post and a moderator's removal in the list of spam", () => {
    const of = removed_by_category =>
      (getItemsFromLog([{ ...spam, removed_by_category }]) as any[])[0]
    expect(of('deleted')).toMatchObject({
      deleted: true,
      removedby: USER_REMOVED,
    })
    expect(of('deleted').removed).toBeUndefined()
    expect(of('moderator').removedby).toBe(MOD_OR_AUTOMOD_REMOVED)
    expect(of('reddit').removedby).toBe(AUTOMOD_REMOVED)
  })

  it('leaves out posts marked 18+, and has a name for those without', () => {
    expect(getItemsFromLog([{ ...spam, over_18: true }])).toEqual([])
    const [item] = getItemsFromLog([
      { ...comment, target_author: undefined },
    ]) as any[]
    expect(item.author).toBe('[deleted]')
  })
})

describe('why Reddit does not show a subreddit', () => {
  it('goes by the reason, where Reddit or this site has it', () => {
    expect(getReason({ reason: 'private', error: 403 }, {})).toBe('private')
    expect(getReason({ reason: 'banned', error: 404 }, {})).toBe('banned')
    expect(getReason({ error: 404 }, { reason: 'banned' })).toBe('banned')
  })

  it("doesn't pick one where only a status arrives, as through the extension", () => {
    expect(getReason({ error: 403 }, {})).toBe('forbidden')
    expect(getReason({ error: 404 }, {})).toBe('no_subreddit')
  })

  it('says nothing about a subreddit that shows, or a read that failed', () => {
    expect(getReason({ display_name: 'gardening', over18: false }, {})).toBe('')
    expect(getReason({}, {})).toBe('')
    expect(getReason({ error: 429 }, {})).toBe('')
  })
})
