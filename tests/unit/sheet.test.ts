import { describe, expect, it } from 'vitest'
import type { Card, Variant } from '@/features/catalog'
import { findBoxes, isTicked } from '@/features/sheet/boxes'
import { matchCards } from '@/features/sheet/match'
import { findRows, pairInOrder } from '@/features/sheet/rows'
import { drawSheet, type DrawnRow } from '../support/drawnSheet'

const card = (number: number, ...variants: Variant[]): Card => ({
  id: `set-${number}`,
  setId: 'set',
  number: String(number),
  name: `Card ${number}`,
  variants: variants.length > 0 ? variants : ['standard', 'reverse'],
  rare: false,
})
const cards = (count: number) => Array.from({ length: count }, (_, i) => card(i + 1))

const column = (x: number, top: number, boxes: boolean[][]): DrawnRow[] =>
  boxes.map((row, i) => ({ x, y: top + i * 60, boxes: row }))
const read = (rows: DrawnRow[]) => findRows(findBoxes(drawSheet(rows)))
const seen = (rows: DrawnRow[]) => read(rows).map((row) => row.map(isTicked))

const FIRST = [[true, false], [false, true], [false], [true, true], [false, false], [true]]
const SECOND = [[false, false], [true], [false, true], [false, false], [true, false]]
const SECRET = [[true], [false], [false]]

describe('reading a sheet', () => {
  it('reads the columns one after the other, then those below', () => {
    const rows = [
      ...column(100, 120, FIRST),
      ...column(400, 135, SECOND),
      ...column(100, 620, SECRET),
      ...column(400, 620, SECRET),
    ]
    expect(seen(rows)).toEqual([...FIRST, ...SECOND, ...SECRET, ...SECRET])
  })

  it('follows a column that steps aside halfway', () => {
    const rows = [
      ...column(100, 120, FIRST),
      ...column(400, 120, FIRST.slice(0, 3)),
      ...column(430, 300, FIRST.slice(3)),
    ]
    expect(seen(rows)).toEqual([...FIRST, ...FIRST])
  })

  it('leaves out the frame of the title', () => {
    expect(seen([{ x: 300, y: 10, boxes: [true] }, ...column(100, 160, FIRST)])).toEqual(FIRST)
  })

  it('finds nothing on a blank page', () => {
    expect(read([])).toEqual([])
  })
})

describe('pairInOrder', () => {
  it('keeps the order when the second column drifts', () => {
    expect(pairInOrder([0, 40, 80, 120], [18, 57, 95])).toEqual([0, 1, 2])
    expect(pairInOrder([0, 40, 80, 120], [1, 79])).toEqual([0, 2])
  })
})

describe('matchCards', () => {
  const rows = read(column(100, 120, FIRST))
  const summary = (...args: Parameters<typeof matchCards>) =>
    matchCards(...args).map(({ card: { number }, ticked }) =>
      `${number} ${ticked.join('+')}`.trim(),
    )

  it('gives each row its card, and each box its version', () => {
    expect(summary(rows, cards(6))).toEqual([
      '1 standard',
      '2 reverse',
      '3',
      '4 standard+reverse',
      '5',
      '6 standard',
    ])
  })

  it('doubts a row whose boxes are not those of the card', () => {
    const known = [card(1, 'standard'), card(2), card(3), card(4), card(5), card(6, 'standard')]
    const doubtful = matchCards(rows, known).filter((line) => line.doubtful)
    expect(doubtful.map((line) => line.card.number)).toEqual(['1', '3'])
  })

  it('follows the corrections: a card missing on the sheet, a row to ignore', () => {
    expect(summary(rows, cards(7), { 1: { shift: 1 }, 4: { ignored: true } })).toEqual([
      '1 standard',
      '3 reverse',
      '4',
      '5 standard+reverse',
      '6 standard',
    ])
  })
})
