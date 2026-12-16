import type { Card, CardSet } from '@/features/catalog'

/** Inside the margins of an A4 sheet, under the title and above the legend, in millimetres. */
const WIDTH = 190
const HEIGHT = 236
const ROW = { best: 8, smallest: 5 }
const BOX_SLOT = 7
const COLUMN_GAP = 4

export interface Block {
  cards: Card[]
  columns: number
  /** Boxes kept for each card, so that a version is always at the same place. */
  slots: number
}

interface Sheet {
  /** The numbered cards of the set, then the secret ones. */
  blocks: Block[]
  rowHeight: number
  numberWidth: number
}

/** 1 rather than 001, as one writes it; the others (TG01) as printed. */
export const shortNumber = ({ number }: Card) =>
  /^\d+$/.test(number) ? String(Number(number)) : number

/** The fewest columns that fit on one page with roomy boxes, or smaller boxes in full width. */
export function layOut(set: CardSet, cards: Card[]): Sheet {
  const isSecret = ({ number }: Card) => set.official > 0 && Number(number) > set.official
  const numberWidth = 3 + 2.6 * Math.max(...cards.map((card) => shortNumber(card).length))
  const groups = [cards.filter((card) => !isSecret(card)), cards.filter(isSecret)]
    .filter((group) => group.length > 0)
    .map((group) => {
      const slots = group.some(({ variants }) => variants.includes('holo'))
        ? 3
        : group.some(({ variants }) => variants.includes('reverse'))
          ? 2
          : 1
      const most = Math.floor((WIDTH + COLUMN_GAP) / (numberWidth + slots * BOX_SLOT + COLUMN_GAP))
      return { cards: group, slots, most }
    })

  const widest = Math.max(...groups.map(({ most }) => most))
  for (let wanted = 3; ; wanted++) {
    const blocks = groups.map(({ most, ...group }) => ({
      ...group,
      columns: Math.min(wanted, most),
    }))
    const rows = blocks.reduce(
      (sum, block) => sum + Math.ceil(block.cards.length / block.columns),
      0,
    )
    if (rows * ROW.best <= HEIGHT || wanted >= widest) {
      const rowHeight = Math.min(ROW.best, Math.max(ROW.smallest, HEIGHT / rows))
      return { blocks, rowHeight, numberWidth }
    }
  }
}
