import { beforeEach, expect, it, vi } from 'vitest'
import { FakeGoogle } from '../support/google'

let google: FakeGoogle

beforeEach(() => {
  localStorage.clear()
  google = new FakeGoogle()
  vi.stubGlobal('fetch', vi.fn(google.fetch))
})

/** A page just opened: the modules start anew, with what the browser kept. */
async function openPage() {
  vi.resetModules()
  const account = await import('@/features/account/sync')
  const collection = await import('@/features/collection')
  const owned = () =>
    Object.entries(collection.currentCollection().cards)
      .filter(([, entry]) => collection.countOwned(entry) > 0)
      .map(([id]) => id)
      .sort()
  return { ...account, ...collection, owned }
}

/** Another device: the same Drive, an empty browser. */
async function openOtherDevice() {
  localStorage.clear()
  return openPage()
}

it('sends the cards entered before signing in, and finds them on another device', async () => {
  const computer = await openPage()
  computer.changeCopies('a', 'standard', 1)
  await computer.syncNow()
  expect(google.files.size).toBe(1)

  const phone = await openOtherDevice()
  expect(phone.owned()).toEqual([])
  await phone.syncNow()
  expect(phone.owned()).toEqual(['a'])
})

it('keeps the changes of both devices, removals included', async () => {
  const first = await openPage()
  first.changeCopies('a', 'standard', 1)
  first.changeCopies('b', 'standard', 1)
  await first.syncNow()
  const kept = { ...localStorage } as Record<string, string>

  const phone = await openOtherDevice()
  await phone.syncNow()
  await new Promise((resolve) => setTimeout(resolve, 5))
  phone.changeCopies('a', 'standard', -1)
  phone.changeCopies('c', 'standard', 1)
  await phone.syncNow()

  localStorage.clear()
  Object.entries(kept).forEach(([key, value]) => localStorage.setItem(key, value))
  const computer = await openPage()
  computer.changeCopies('d', 'standard', 1)
  await computer.syncNow()
  expect(computer.owned()).toEqual(['b', 'c', 'd'])
})

it('writes nothing when nothing changed', async () => {
  const page = await openPage()
  page.changeCopies('a', 'standard', 1)
  await page.syncNow()
  await page.syncNow()
  expect(google.writes).toBe(1)
})

it('never mixes two accounts on the same device', async () => {
  const page = await openPage()
  page.changeCopies('a', 'standard', 1)
  await page.syncNow()
  expect(await page.signOut()).toBe(true)
  expect(page.owned()).toEqual([])

  google.user = { id: 'misty', email: 'misty@example.com' }
  google.session = true
  const other = await openPage()
  other.changeCopies('m', 'standard', 1)
  await other.syncNow()
  expect(other.owned()).toEqual(['m'])
  expect([...google.files.values()].join()).not.toContain('"a"')
})

it('keeps the cards offline, then when the session has ended', async () => {
  const page = await openPage()
  page.changeCopies('a', 'standard', 1)
  await page.syncNow()
  google.online = false
  const offline = await openPage()
  offline.changeCopies('b', 'standard', 1)
  await offline.syncNow()
  expect(offline.owned()).toEqual(['a', 'b'])

  google.online = true
  google.session = false
  const expired = await openPage()
  await expired.syncNow()
  expect(expired.owned()).toEqual(['a', 'b'])
  google.session = true
  await expired.syncNow()
  expect([...google.files.values()].join()).toContain('"b"')
})

it('does not overwrite a file it cannot read', async () => {
  google.files.set('file-1', '{"app":"pokelist","version":99,"cards":{}}')
  const page = await openPage()
  page.changeCopies('a', 'standard', 1)
  await page.syncNow()
  expect(google.writes).toBe(0)
  expect(page.owned()).toEqual(['a'])
})

it('gathers the files two devices created at the same time', async () => {
  const file = (id: string) =>
    JSON.stringify({
      app: 'pokelist',
      version: 2,
      cards: { [id]: { owned: { standard: 1 }, updatedAt: 1 } },
      sets: {},
    })
  google.files.set('file-1', file('a')).set('file-2', file('b'))
  const page = await openPage()
  await page.syncNow()
  expect(page.owned()).toEqual(['a', 'b'])
})
