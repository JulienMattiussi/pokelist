import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const TAG_LENGTH = 16

function key(): Buffer {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not set')
  return createHash('sha256').update(secret).digest()
}

/** The cookie's name is signed with it: one cannot be passed for another. */
export function seal(name: string, value: unknown): string {
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key(), iv)
  cipher.setAAD(Buffer.from(name))
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url')
}

/** Null when absent, altered, or sealed with another secret. */
export function readSealed<T>(request: Request, name: string): T | null {
  const prefix = `${name}=`
  const sealed = (request.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length)
  if (!sealed) return null
  const secret = key()
  try {
    const bytes = Buffer.from(sealed, 'base64url')
    const decipher = createDecipheriv(ALGORITHM, secret, bytes.subarray(0, IV_LENGTH))
    decipher.setAAD(Buffer.from(name))
    decipher.setAuthTag(bytes.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH))
    const data = decipher.update(bytes.subarray(IV_LENGTH + TAG_LENGTH))
    return JSON.parse(Buffer.concat([data, decipher.final()]).toString('utf8')) as T
  } catch {
    return null
  }
}

/** Out of reach of scripts; `seconds` to 0 removes it. */
export function setCookie(origin: string, name: string, value: string, seconds: number): string {
  const secure = origin.startsWith('https:') ? '; Secure' : ''
  return `${name}=${value}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`
}
