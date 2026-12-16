import { VARIANTS, type Card, type Variant } from '@/features/catalog'

/**
 * Entries and choices are merged one by one, latest `updatedAt` (milliseconds)
 * wins: an emptied one is kept, so that a removal wins over an older copy too.
 */
interface Dated {
  updatedAt: number
}

/** What is owned of a card: copies of each version. */
export interface Entry extends Dated {
  owned: Partial<Record<Variant, number>>
}

/** Every missing version of a followed set is wanted; the other sets are ignored. */
interface SetChoice extends Dated {
  followed: boolean
}

export interface Collection {
  /** By card id. */
  cards: Record<string, Entry>
  /** By set id. */
  sets: Record<string, SetChoice>
}

const MAX_COPIES = 999

export function countOwned(entry: Entry | undefined): number {
  return VARIANTS.reduce((sum, variant) => sum + (entry?.owned[variant] ?? 0), 0)
}

export function addCopies(
  entry: Entry | undefined,
  variant: Variant,
  delta: number,
  now: number,
): Entry {
  const copies = Math.min(MAX_COPIES, Math.max(0, (entry?.owned[variant] ?? 0) + delta))
  const owned = { ...entry?.owned, [variant]: copies }
  if (copies === 0) delete owned[variant]
  return { owned, updatedAt: now }
}

export function missingVariants(card: Card, entry: Entry | undefined): Variant[] {
  return card.variants.filter((variant) => !entry?.owned[variant])
}

/** In versions, as the boxes of a checklist. */
export function countVersions(
  cards: Card[],
  { cards: entries }: Pick<Collection, 'cards'>,
): { owned: number; total: number } {
  const total = cards.reduce((sum, card) => sum + card.variants.length, 0)
  const missing = cards.reduce(
    (sum, card) => sum + missingVariants(card, entries[card.id]).length,
    0,
  )
  return { owned: total - missing, total }
}

function mergeLatest<T extends Dated>(a: Record<string, T>, b: Record<string, T>) {
  const merged = { ...a }
  for (const [id, value] of Object.entries(b)) {
    const current = merged[id]
    if (!current || value.updatedAt > current.updatedAt) merged[id] = value
  }
  return merged
}

export function mergeCollections(a: Collection, b: Collection): Collection {
  return { cards: mergeLatest(a.cards, b.cards), sets: mergeLatest(a.sets, b.sets) }
}

function isSame<T extends Dated>(a: Record<string, T>, b: Record<string, T>): boolean {
  const ids = Object.keys(a)
  return (
    ids.length === Object.keys(b).length && ids.every((id) => a[id]!.updatedAt === b[id]?.updatedAt)
  )
}

/** By their dates: nothing changes without a new one. */
export function isSameCollection(a: Collection, b: Collection): boolean {
  return isSame(a.cards, b.cards) && isSame(a.sets, b.sets)
}

interface CollectionFile extends Collection {
  app: 'pokelist'
  version: 2
}

export function toFile({ cards, sets }: Collection): CollectionFile {
  return { app: 'pokelist', version: 2, cards, sets }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readEntry(value: Record<string, unknown>, updatedAt: number): Entry | null {
  if (!isRecord(value.owned)) return null
  const owned: Entry['owned'] = {}
  for (const variant of VARIANTS) {
    const copies = value.owned[variant]
    if (Number.isInteger(copies) && (copies as number) > 0) {
      owned[variant] = Math.min(MAX_COPIES, copies as number)
    }
  }
  return { owned, updatedAt }
}

function readSetChoice(value: Record<string, unknown>, updatedAt: number): SetChoice | null {
  return typeof value.followed === 'boolean' ? { followed: value.followed, updatedAt } : null
}

/** The unreadable values are skipped. */
function readAll<T>(
  values: unknown,
  read: (value: Record<string, unknown>, updatedAt: number) => T | null,
): Record<string, T> {
  const result: Record<string, T> = {}
  for (const [id, value] of Object.entries(isRecord(values) ? values : {})) {
    const known =
      isRecord(value) && typeof value.updatedAt === 'number' ? read(value, value.updatedAt) : null
    if (known) result[id] = known
  }
  return result
}

/**
 * Null when it is not a file of ours. Version 1 had no sets, and marked single
 * cards as wanted, which no longer exists: only its owned cards are kept.
 */
export function fromFile(file: unknown): Collection | null {
  if (!isRecord(file) || file.app !== 'pokelist' || !isRecord(file.cards)) return null
  if (file.version !== 1 && file.version !== 2) return null
  return { cards: readAll(file.cards, readEntry), sets: readAll(file.sets, readSetChoice) }
}
