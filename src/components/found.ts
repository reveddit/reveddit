import type { Listing } from 'data_processing/listing'

// What a headline says: how many there are, and how many were removed

export interface Nouns {
  one: string
  many: string
}

export const count = (num: number) => num.toLocaleString('en-US')

// All of them, or none. Two of them are "both" or "neither".
export const allOf = (total: number, many = '') =>
  [total === 2 ? 'Both' : `All ${count(total)}`, many].filter(Boolean).join(' ')

export const noneOf = (total: number, many = '') =>
  [`${total === 2 ? 'Neither' : 'None'} of the ${count(total)}`, many]
    .filter(Boolean)
    .join(' ')

export const noneMatch = (total: number, many = '') =>
  total === 1
    ? 'Nothing matches'
    : `${noneOf(total, many)} ${total === 2 ? 'matches' : 'match'}`

// "8 comments and 3 posts", without what there is none of
export const howMany = (...things: [number, Nouns][]) =>
  things
    .filter(([num]) => num)
    .map(([num, { one, many }]) => `${count(num)} ${num === 1 ? one : many}`)
    .join(' and ')

// "3 of 24 were removed"
export const getFound = (
  { numRemoved, numMatching }: Pick<Listing, 'numRemoved' | 'numMatching'>,
  numItems: number,
  nouns?: Nouns
) => {
  const many = nouns?.many
  if (!numMatching) {
    return noneMatch(numItems, many)
  }
  if (numMatching === 1) {
    const thing = nouns ? `This ${nouns.one}` : 'This'
    return numRemoved ? `${thing} was removed` : `${thing} wasn't removed`
  }
  if (!numRemoved) {
    const verb = numMatching === 2 ? 'was' : 'were'
    return `${noneOf(numMatching, many)} ${verb} removed`
  }
  if (numRemoved === numMatching) {
    return `${allOf(numMatching, many)} were removed`
  }
  const some = [`${count(numRemoved)} of ${count(numMatching)}`, many]
    .filter(Boolean)
    .join(' ')
  return `${some} ${numRemoved === 1 ? 'was' : 'were'} removed`
}
