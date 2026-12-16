import { describe, expect, it } from 'vitest'
import type { Card } from '@/features/catalog'
import { layOut, shortNumber } from '@/features/print/layout'

const makeCards = (count: number, variants: Card['variants']): Card[] =>
  Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(3, '0')
    return { id: `s-${number}`, setId: 's', number, name: number, rare: false, variants }
  })
const set = (official: number) => ({ id: 's', name: 'S', official })

describe('layOut', () => {
  it('puts the secret cards apart', () => {
    const { blocks } = layOut(set(64), makeCards(99, ['standard', 'reverse']))
    expect(blocks.map(({ cards }) => cards.length)).toEqual([64, 35])
    expect(blocks[0]!.slots).toBe(2)
  })
  it('makes a single block when the size of the set is unknown', () => {
    expect(layOut(set(0), makeCards(20, ['standard'])).blocks).toHaveLength(1)
  })
  it('keeps roomy boxes for a small set, and shrinks them for a big one', () => {
    expect(layOut(set(64), makeCards(64, ['standard'])).rowHeight).toBe(8)
    const { rowHeight } = layOut(set(217), makeCards(295, ['standard', 'reverse', 'holo']))
    expect(rowHeight).toBeGreaterThanOrEqual(5)
    expect(rowHeight).toBeLessThan(8)
  })
})

it('shortens the plain numbers only', () => {
  const [card] = makeCards(1, ['standard'])
  expect(shortNumber(card!)).toBe('1')
  expect(shortNumber({ ...card!, number: 'TG01' })).toBe('TG01')
})
