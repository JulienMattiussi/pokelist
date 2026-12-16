import { normalizeNumber, type Card, type Variant } from '@/features/catalog'

interface QuickLine {
  card: Card
  variant: Variant
  copies: number
}

export interface QuickEntry {
  lines: QuickLine[]
  /** What matches no card of the set, or a version it is not printed in, as typed. */
  unknown: string[]
}

const SUFFIXES: Record<string, Variant> = { r: 'reverse', h: 'holo' }

/**
 * Card numbers of one set, as one would write them down: « 25 26r 31x2 40-45 ».
 * r: reverse, h: holo, x2: two copies, 40-45: every card in between.
 */
export function parseQuickEntry(text: string, cards: Card[]): QuickEntry {
  const byNumber = new Map<string, Card>()
  for (const card of cards) {
    const number = normalizeNumber(card.number)
    if (!byNumber.has(number)) byNumber.set(number, card)
  }
  const lines = new Map<string, QuickLine>()
  const unknown: string[] = []

  const tokens = text
    .replace(/\s*[x×*]\s*(?=\d)/gi, 'x')
    .replace(/(\d)\s+-\s+(?=\d)/g, '$1-')
    .split(/[\s,;]+/)
    .filter(Boolean)
  for (const token of tokens) {
    const { cards: numbered, variant, copies } = readToken(token, byNumber)
    const found = numbered.filter((card) => !variant || card.variants.includes(variant))
    if (found.length === 0 || copies === 0) {
      unknown.push(token)
      continue
    }
    for (const card of found) {
      const printed = variant ?? card.variants[0]!
      const key = `${card.id} ${printed}`
      const line = lines.get(key)
      if (line) line.copies += copies
      else lines.set(key, { card, variant: printed, copies })
    }
  }
  return { lines: [...lines.values()], unknown }
}

function readToken(
  token: string,
  byNumber: Map<string, Card>,
): { cards: Card[]; variant?: Variant; copies: number } {
  // As is first: some numbers look like our notation (a card numbered « R »).
  const exact = byNumber.get(normalizeNumber(token))
  if (exact) return { cards: [exact], copies: 1 }

  const parts = /^([^/]+?)(?:\/[a-z]*\d+)?([rh])?(?:x(\d{1,3}))?$/i.exec(token)
  if (!parts) return { cards: [], copies: 0 }
  const [, number = '', suffix = '', times = '1'] = parts
  return {
    cards: findCards(number, byNumber),
    variant: SUFFIXES[suffix.toLowerCase()],
    copies: Number(times),
  }
}

function findCards(number: string, byNumber: Map<string, Card>): Card[] {
  const range = /^(\d+)-(\d+)$/.exec(number)
  if (!range) {
    const card = byNumber.get(normalizeNumber(number))
    return card ? [card] : []
  }
  const [from, to] = [Number(range[1]), Number(range[2])]
  return [...byNumber]
    .filter(([key]) => /^\d+$/.test(key) && Number(key) >= from && Number(key) <= to)
    .map(([, card]) => card)
}
