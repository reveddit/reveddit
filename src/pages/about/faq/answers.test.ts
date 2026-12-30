import { describe, expect, it, vi } from 'vitest'
import problemSource from 'components/Problem.tsx?raw'
import answersSource from './answers.tsx?raw'
import { FIRST_IDS } from './firstOpen'

vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))

const oneLine = (source: string) => source.replace(/\s+/g, ' ')

describe('the answer on errors', () => {
  it('explains headlines that a page can show', () => {
    const answers = oneLine(answersSource)
    const problems = oneLine(problemSource)
    const errors = answers.slice(
      answers.indexOf(' errors: {'),
      answers.indexOf(' limits: {')
    )
    const headlines = [...errors.matchAll(/<b>([^<]*)\.<\/b>/g)].map(m => m[1])
    expect(headlines.length).toBeGreaterThan(5)
    expect(headlines.filter(one => !problems.includes(one))).toEqual([])
  })
})

describe('the topics', () => {
  const [before, groups] = answersSource.split('export const GROUPS = ')
  const answers = before.split('export const ANSWERS')[1]
  // 'removal-reason' or a constant, as the source has them
  const names = [...answers.matchAll(/^ {2}'?\[?([\w-]+)\]?'?: /gm)].map(
    m => m[1]
  )
  const topics = [...groups.matchAll(/ids: \[([^\]]*)\]/g)].map(m =>
    m[1].match(/[\w-]+/g)
  )

  it('have each answer once', () => {
    expect(names.length).toBeGreaterThan(15)
    expect(topics.flat().sort()).toEqual([...names].sort())
  })

  it('start with the answers that are open on a first visit', () => {
    expect(topics[0].slice(0, FIRST_IDS.length)).toEqual(FIRST_IDS)
  })
})
