import { useSyncExternalStore } from 'react'
import {
  closeAccount,
  currentAccountId,
  currentCollection,
  isSameCollection,
  mergeCollections,
  mergeIn,
  openAccount,
  subscribeToCollection,
} from '@/features/collection'
import { DriveError, readDrive, UnreadableFileError, writeDrive } from './drive'
import { endSession, forgetAccess, getAccess, SignedOutError } from './session'

/**
 * signed-out: no account. expired: an account, whose session ended: its cards
 * stay here until the user signs in again. waiting: the network or Google do
 * not answer, tried again later. unreadable: see UnreadableFileError.
 */
type SyncStatus = 'signed-out' | 'syncing' | 'synced' | 'waiting' | 'expired' | 'unreadable'

interface AccountState {
  status: SyncStatus
  /** Known after the first exchange with our server. */
  email: string | null
}

/** Several taps in a row make a single exchange. */
const DELAY = 2000
const RETRY_DELAY = 60_000

let state: AccountState = {
  status: currentAccountId() === null ? 'signed-out' : 'syncing',
  email: null,
}
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null

function publish(next: Partial<AccountState>): void {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

function schedule(delay: number): void {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), delay)
}

/** Drive and this device end up with the latest change of each card, wherever it was made. */
async function exchange(): Promise<void> {
  const { accessToken, user } = await getAccess()
  openAccount(user.id)
  publish({ email: user.email })
  const saved = await readDrive(accessToken)
  // Signed out meanwhile: these cards are not for who is here now.
  if (currentAccountId() !== user.id) return
  if (
    saved &&
    !isSameCollection(mergeCollections(currentCollection(), saved.collection), currentCollection())
  ) {
    mergeIn(saved.collection)
  }
  const collection = currentCollection()
  if (!saved || !isSameCollection(collection, saved.collection)) {
    await writeDrive(accessToken, saved?.fileId ?? null, collection)
  }
}

async function attempt(): Promise<void> {
  publish({ status: 'syncing' })
  const before = currentCollection()
  try {
    await exchange().catch(async (error: unknown) => {
      if (!(error instanceof DriveError) || error.status !== 401) throw error
      forgetAccess()
      await exchange()
    })
    publish({ status: currentAccountId() === null ? 'signed-out' : 'synced' })
  } catch (error) {
    if (error instanceof SignedOutError) {
      publish({ status: currentAccountId() === null ? 'signed-out' : 'expired' })
    } else if (error instanceof UnreadableFileError) {
      publish({ status: 'unreadable' })
    } else {
      publish({ status: 'waiting' })
      schedule(RETRY_DELAY)
      return
    }
  }
  // A card ticked while the exchange was on its way.
  if (state.status === 'synced' && currentCollection() !== before) schedule(DELAY)
}

/** One at a time: whoever asks meanwhile gets the one under way. */
export function syncNow(): Promise<void> {
  clearTimeout(timer)
  running ??= attempt().finally(() => {
    running = null
  })
  return running
}

/** Once, when the page starts. `justSignedIn`: back from Google. */
export function startSync(justSignedIn: boolean): void {
  subscribeToCollection(() => {
    if (currentAccountId() !== null && !running && state.status !== 'expired') schedule(DELAY)
  })
  const refresh = () => {
    if (currentAccountId() !== null && document.visibilityState === 'visible') void syncNow()
  }
  window.addEventListener('online', refresh)
  document.addEventListener('visibilitychange', refresh)
  if (justSignedIn || currentAccountId() !== null) void syncNow()
}

/** The last changes are sent first; false when the server could not be told. */
export async function signOut(): Promise<boolean> {
  await syncNow()
  try {
    await endSession()
  } catch {
    return false
  }
  clearTimeout(timer)
  closeAccount()
  publish({ status: 'signed-out', email: null })
  return true
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}
