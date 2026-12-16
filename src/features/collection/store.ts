import { useSyncExternalStore } from 'react'
import type { Variant } from '@/features/catalog'
import { readJson, writeJson } from '@/lib/storage'
import {
  addCopies,
  fromFile,
  mergeCollections,
  toFile,
  type Collection,
  type Entry,
} from './collection'
import type { QuickEntry } from './quickEntry'

const KEY = 'pokelist.collection'

interface State extends Collection {
  /** The last change only lives in this tab: storage full or blocked. */
  unsaved: boolean
}

const readStored = (): Collection => fromFile(readJson(KEY)) ?? { cards: {}, sets: {} }

let state: State = { ...readStored(), unsaved: false }
const listeners = new Set<() => void>()

function publish(next: State): void {
  state = next
  listeners.forEach((listener) => listener())
}

// Another tab changed the collection; a null key: everything was cleared.
window.addEventListener('storage', ({ key }) => {
  if (key === KEY || key === null) publish({ ...state, ...readStored() })
})

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function change(update: (collection: Collection) => Collection): void {
  // Another tab may have written since: never overwrite what it saved.
  const next = update(mergeCollections(state, readStored()))
  publish({ ...next, unsaved: !writeJson(KEY, toFile(next)) })
}

const changeCards = (update: (cards: Collection['cards']) => Collection['cards']) =>
  change(({ cards, sets }) => ({ cards: update(cards), sets }))

export function changeCopies(id: string, variant: Variant, delta: number): void {
  changeCards((cards) => ({ ...cards, [id]: addCopies(cards[id], variant, delta, Date.now()) }))
}

export function followSet(id: string, followed: boolean): void {
  change(({ cards, sets }) => ({
    cards,
    sets: { ...sets, [id]: { followed, updatedAt: Date.now() } },
  }))
}

/** Adds the typed cards; returns how to undo it. */
export function applyQuickEntry({ lines }: QuickEntry): () => void {
  const before = new Map<string, Entry | undefined>()
  changeCards((cards) => {
    const next = { ...cards }
    for (const { card, variant, copies } of lines) {
      if (!before.has(card.id)) before.set(card.id, cards[card.id])
      next[card.id] = addCopies(next[card.id], variant, copies, Date.now())
    }
    return next
  })
  return () =>
    changeCards((cards) => {
      const restored = { ...cards }
      for (const [id, entry] of before) {
        restored[id] = { owned: entry?.owned ?? {}, updatedAt: Date.now() }
      }
      return restored
    })
}

/** Merges a saved file in; false when it is not one of ours. */
export function importCollection(file: unknown): boolean {
  const imported = fromFile(file)
  if (!imported) return false
  change((collection) => mergeCollections(collection, imported))
  return true
}

export function useCollection(): State {
  return useSyncExternalStore(subscribe, () => state)
}
