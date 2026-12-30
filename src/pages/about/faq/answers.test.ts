import { describe, expect, it } from 'vitest'
import problemSource from 'components/Problem.tsx?raw'
import answersSource from './answers.tsx?raw'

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
