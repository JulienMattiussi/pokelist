import { useSyncExternalStore } from 'react'
import type { Variant } from '@/features/catalog'
import { readJson, removeKey, writeJson } from '@/lib/storage'
import {
  addCopies,
  fromFile,
  mergeCollections,
  toFile,
  type Collection,
  type Entry,
} from './collection'
import type { QuickEntry } from './quickEntry'

/** The cards entered without an account; each account has its own ones beside. */
const ANONYMOUS_KEY = 'pokelist.collection'
/** The account in use, to find its cards again before any network. */
const ACCOUNT_KEY = 'pokelist.account'

const keyOf = (accountId: string | null) =>
  accountId === null ? ANONYMOUS_KEY : `${ANONYMOUS_KEY}.${accountId}`

const storedAccount = readJson(ACCOUNT_KEY)
let accountId = typeof storedAccount === 'string' ? storedAccount : null

interface State extends Collection {
  /** The last change only lives in this tab: storage full or blocked. */
  unsaved: boolean
}

const readStored = (): Collection => fromFile(readJson(keyOf(accountId))) ?? { cards: {}, sets: {} }

let state: State = { ...readStored(), unsaved: false }
const listeners = new Set<() => void>()

function publish(next: State): void {
  state = next
  listeners.forEach((listener) => listener())
}

// Another tab changed the collection; a null key: everything was cleared.
window.addEventListener('storage', ({ key }) => {
  if (key === keyOf(accountId) || key === null) publish({ ...state, ...readStored() })
  // It signed in or out: everything here is about someone else.
  if (key === ACCOUNT_KEY) window.location.reload()
})

export function subscribeToCollection(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const currentCollection = (): Collection => state

export const currentAccountId = () => accountId

/** Shows the cards of an account, to which those entered without any are added. */
export function openAccount(id: string): void {
  if (id === accountId) return
  const anonymous = fromFile(readJson(ANONYMOUS_KEY))
  accountId = id
  const collection = anonymous ? mergeCollections(readStored(), anonymous) : readStored()
  const saved = writeJson(keyOf(id), toFile(collection)) && writeJson(ACCOUNT_KEY, id)
  // Never removed before they are safe elsewhere.
  if (saved && anonymous) removeKey(ANONYMOUS_KEY)
  publish({ ...collection, unsaved: !saved })
}

/** The cards of the account stay on the device, out of sight until it comes back. */
export function closeAccount(): void {
  accountId = null
  removeKey(ACCOUNT_KEY)
  publish({ ...readStored(), unsaved: false })
}

function change(update: (collection: Collection) => Collection): void {
  // Another tab may have written since: never overwrite what it saved.
  const next = update(mergeCollections(state, readStored()))
  publish({ ...next, unsaved: !writeJson(keyOf(accountId), toFile(next)) })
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

/** Adds copies of several cards at once; returns how to undo it. */
export function addToOwned(lines: QuickEntry['lines']): () => void {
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

export function mergeIn(other: Collection): void {
  change((collection) => mergeCollections(collection, other))
}

/** Merges a saved file in; false when it is not one of ours. */
export function importCollection(file: unknown): boolean {
  const imported = fromFile(file)
  if (imported) mergeIn(imported)
  return imported !== null
}

export function useCollection(): State {
  return useSyncExternalStore(subscribeToCollection, () => state)
}
