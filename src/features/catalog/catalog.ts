import { fold } from '@/lib/text'
import type { Card, CardSet, CatalogData, Series } from './types'

/** The catalogue, ready to be looked up. */
export interface Catalog {
  series: Series[]
  setsById: Map<string, CardSet>
  cardsById: Map<string, Card>
  /** In the order of the binder. */
  cardsBySet: Map<string, Card[]>
  searchable: { card: Card; name: string }[]
}

const byNumber = new Intl.Collator('fr', { numeric: true })

export function indexCatalog({ series, cards }: CatalogData): Catalog {
  const cardsBySet = new Map<string, Card[]>()
  for (const card of cards) {
    const siblings = cardsBySet.get(card.setId)
    if (siblings) siblings.push(card)
    else cardsBySet.set(card.setId, [card])
  }
  for (const siblings of cardsBySet.values()) {
    siblings.sort((a, b) => byNumber.compare(a.number, b.number))
  }
  const sets = series.flatMap((one) => one.sets)
  return {
    series,
    setsById: new Map(sets.map((set) => [set.id, set])),
    cardsById: new Map(cards.map((card) => [card.id, card])),
    cardsBySet,
    // Most recent sets first, as everywhere.
    searchable: sets.flatMap((set) =>
      (cardsBySet.get(set.id) ?? []).map((card) => ({ card, name: fold(card.name) })),
    ),
  }
}

/** 025 and 25, tg01 and TG1 are the same number. */
export function normalizeNumber(number: string): string {
  return number.toUpperCase().replace(/(^|\D)0+(?=\d)/g, '$1')
}
