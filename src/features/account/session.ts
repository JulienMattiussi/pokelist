interface User {
  id: string
  email: string
}

/** Nobody is signed in, or Google ended the session. */
export class SignedOutError extends Error {}

interface Access {
  accessToken: string
  user: User
  expiresAt: number
}

let access: Access | null = null

/** A token for the Google APIs, from our server (server/auth.ts). Kept in memory only. */
export async function getAccess(): Promise<Access> {
  if (access && Date.now() < access.expiresAt) return access
  access = null
  const response = await fetch('/api/auth/token', { method: 'POST' })
  if (response.status === 401) throw new SignedOutError()
  if (!response.ok) throw new Error(`Token: ${response.status}`)
  const { expiresIn, ...rest } = (await response.json()) as Omit<Access, 'expiresAt'> & {
    expiresIn: number
  }
  // A minute early: never to expire on the way.
  access = { ...rest, expiresAt: Date.now() + (expiresIn - 60) * 1000 }
  return access
}

/** Google refused it before its time. */
export function forgetAccess(): void {
  access = null
}

export async function endSession(): Promise<void> {
  access = null
  const response = await fetch('/api/auth/logout', { method: 'POST' })
  if (!response.ok) throw new Error(`Logout: ${response.status}`)
}
