import type { Card, Variant } from '@/features/catalog'
import { isTicked } from './boxes'
import type { Row } from './rows'

/** What the user says of a row, by its place on the sheet. */
export interface Correction {
  /** Not a card: something else was taken for a box. */
  ignored?: boolean
  /** From this row on, so many cards further (or back): one is missing on the sheet. */
  shift?: number
}

export interface Line {
  /** Its place on the sheet. */
  index: number
  row: Row
  card: Card
  ticked: Variant[]
  /** To be looked at by the user: a pale tick, a box too many or missing. */
  doubtful: boolean
}

/** The cards in the order of the sheet, each with its versions in the order of its boxes. */
export function matchCards(
  rows: Row[],
  cards: Card[],
  corrections: Record<number, Correction> = {},
): Line[] {
  // Some sheets only have one box per card: nothing is missing there.
  const withSeconds = rows.some(({ length }) => length > 1)
  const lines: Line[] = []
  let next = 0
  rows.forEach((row, index) => {
    const { ignored = false, shift = 0 } = corrections[index] ?? {}
    if (ignored) return
    next = Math.max(0, next + shift)
    const card = cards[next++]
    if (!card) return
    const { variants } = card
    const missing = withSeconds && row.length < 2 && variants.includes('reverse')
    lines.push({
      index,
      row,
      card,
      ticked: variants.filter((_, i) => row[i] && isTicked(row[i])),
      doubtful: missing || row.length > variants.length || row.some(({ doubtful }) => doubtful),
    })
  })
  return lines
}
