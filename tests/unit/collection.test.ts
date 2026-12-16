import { describe, expect, it } from 'vitest'
import type { Card } from '@/features/catalog'
import {
  addCopies,
  countOwned,
  countVersions,
  fromFile,
  mergeCollections,
  missingVariants,
  toFile,
} from '@/features/collection/collection'

const card = (id: string, variants: Card['variants']): Card => ({
  id,
  setId: 'set',
  number: id,
  name: id,
  rare: false,
  variants,
})

describe('addCopies', () => {
  it('counts each version apart, never below zero', () => {
    const entry = addCopies(addCopies(undefined, 'standard', 1, 1), 'reverse', 2, 2)
    expect(entry.owned).toEqual({ standard: 1, reverse: 2 })
    expect(countOwned(entry)).toBe(3)
    expect(addCopies(entry, 'standard', -5, 3).owned).toEqual({ reverse: 2 })
  })
})

describe('versions', () => {
  const both = card('a', ['standard', 'reverse'])
  it('misses the reverse when only the normal one is owned', () => {
    expect(missingVariants(both, addCopies(undefined, 'standard', 2, 1))).toEqual(['reverse'])
  })
  it('counts boxes, not cards nor copies', () => {
    const cards = { a: addCopies(undefined, 'standard', 2, 1) }
    expect(countVersions([both, card('b', ['standard'])], { cards })).toEqual({
      owned: 1,
      total: 3,
    })
  })
})

describe('mergeCollections', () => {
  it('keeps the latest change of each card and set, removals included', () => {
    const one = addCopies(undefined, 'standard', 1, 1)
    const old = { cards: { a: one }, sets: { s: { followed: true, updatedAt: 5 } } }
    const recent = {
      cards: { a: addCopies(one, 'standard', -1, 2) },
      sets: { s: { followed: false, updatedAt: 4 } },
    }
    for (const merged of [mergeCollections(old, recent), mergeCollections(recent, old)]) {
      expect(countOwned(merged.cards.a)).toBe(0)
      expect(merged.sets.s?.followed).toBe(true)
    }
  })
})

describe('files', () => {
  it('reads back what it wrote', () => {
    const collection = {
      cards: { a: addCopies(undefined, 'holo', 2, 1) },
      sets: { s: { followed: true, updatedAt: 1 } },
    }
    expect(fromFile(JSON.parse(JSON.stringify(toFile(collection))))).toEqual(collection)
  })
  it('keeps the owned cards of the first version', () => {
    const cards = { a: { owned: { standard: 2 }, wanted: true, updatedAt: 1 } }
    expect(fromFile({ app: 'pokelist', version: 1, cards })).toEqual({
      cards: { a: { owned: { standard: 2 }, updatedAt: 1 } },
      sets: {},
    })
  })
  it('refuses another file, skips a broken entry', () => {
    for (const file of [null, [], {}, { app: 'pokelist', version: 3, cards: {} }]) {
      expect(fromFile(file)).toBeNull()
    }
    const cards = { a: 1, b: { owned: { standard: -1, holo: 'x' }, updatedAt: 1 } }
    expect(fromFile({ app: 'pokelist', version: 2, cards, sets: { s: {} } })).toEqual({
      cards: { b: { owned: {}, updatedAt: 1 } },
      sets: {},
    })
  })
})
