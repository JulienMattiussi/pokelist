/**
 * The versions a card is printed in. standard: as it usually comes,
 * holographic or not. reverse: shiny around the picture. holo: the
 * holographic one, when there is a plain one too.
 */
export const VARIANTS = ['standard', 'reverse', 'holo'] as const
export type Variant = (typeof VARIANTS)[number]

export interface Card {
  /** TCGdex id, e.g. sv03.5-025: what a collection refers to. */
  id: string
  setId: string
  /** As printed, e.g. 025 or TG12. */
  number: string
  name: string
  /** Base address of the pictures (see cardImage), absent when TCGdex has none. */
  image?: string
  /** Never empty. */
  variants: Variant[]
  /** Anything above common and uncommon: red on the checklists. */
  rare: boolean
}

export interface CardSet {
  id: string
  name: string
  logo?: string
  /** The number printed after the slash on the cards; `total` also counts the secret ones. */
  official: number
}

export interface Series {
  id: string
  name: string
  sets: CardSet[]
}

/** What is downloaded, and cached as is. */
export interface CatalogData {
  fetchedAt: number
  /** Most recent first, as their sets. */
  series: Series[]
  cards: Card[]
}
