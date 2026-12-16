import { createHash, randomBytes } from 'node:crypto'
import { readSealed, seal, setCookie } from './cookies.js'

/**
 * Google sign-in, without any database: the long-lived Google token stays in
 * an encrypted cookie of the user's browser, and is only exchanged here for
 * one-hour tokens, with which the browser talks to Drive by itself.
 */
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
const SCOPES = ['openid', 'email', 'profile', DRIVE_SCOPE]
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

const ATTEMPT = 'pokelist_attempt'
const ATTEMPT_SECONDS = 10 * 60
const SESSION = 'pokelist_session'
/** Google drops a token unused for six months. */
const SESSION_SECONDS = 180 * 24 * 60 * 60

interface Attempt {
  state: string
  verifier: string
}

interface User {
  id: string
  email: string
}

interface Session {
  refreshToken: string
  user: User
}

interface GoogleTokens {
  access_token: string
  expires_in: number
  refresh_token?: string
  scope: string
  id_token?: string
}

const random = () => randomBytes(32).toString('base64url')

function setting(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const redirectUri = (origin: string) => `${origin}/api/auth/callback`

function redirect(location: string, ...cookies: string[]): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' })
  cookies.forEach((cookie) => headers.append('Set-Cookie', cookie))
  return new Response(null, { status: 302, headers })
}

function json(body: unknown, status: number, cookie?: string): Response {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (cookie) headers.append('Set-Cookie', cookie)
  return Response.json(body, { status, headers })
}

function askGoogle(params: Record<string, string>): Promise<Response> {
  return fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: setting('GOOGLE_CLIENT_ID'),
      client_secret: setting('GOOGLE_CLIENT_SECRET'),
      ...params,
    }),
  })
}

export function login(request: Request): Response {
  const { origin } = new URL(request.url)
  const attempt: Attempt = { state: random(), verifier: random() }
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: setting('GOOGLE_CLIENT_ID'),
    redirect_uri: redirectUri(origin),
    response_type: 'code',
    scope: SCOPES.join(' '),
    state: attempt.state,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    access_type: 'offline',
    // Google only gives a long-lived token along with a consent.
    prompt: 'consent select_account',
  }).toString()
  return redirect(
    url.toString(),
    setCookie(origin, ATTEMPT, seal(ATTEMPT, attempt), ATTEMPT_SECONDS),
  )
}

/** Back from Google: the app reads the outcome in `auth`. */
export async function callback(request: Request): Promise<Response> {
  const { origin, searchParams } = new URL(request.url)
  const end = (outcome: 'ok' | 'failed' | 'refused' | 'no-drive', ...cookies: string[]) =>
    redirect(`${origin}/?auth=${outcome}`, setCookie(origin, ATTEMPT, '', 0), ...cookies)

  const attempt = readSealed<Attempt>(request, ATTEMPT)
  if (!attempt || searchParams.get('state') !== attempt.state) return end('failed')
  if (searchParams.get('error') === 'access_denied') return end('refused')
  const code = searchParams.get('code')
  if (!code) return end('failed')

  const response = await askGoogle({
    grant_type: 'authorization_code',
    code,
    code_verifier: attempt.verifier,
    redirect_uri: redirectUri(origin),
  }).catch(() => null)
  if (!response?.ok) {
    // The reason only (invalid_client...): neither the code nor the tokens.
    const reason = (await response?.json().catch(() => null)) as { error?: string } | null
    console.error('Google sign-in failed:', response?.status, reason?.error)
    return end('failed')
  }
  const tokens = (await response.json()) as GoogleTokens
  // The user can untick it on Google's page.
  if (!tokens.scope.split(' ').includes(DRIVE_SCOPE)) return end('no-drive')
  if (!tokens.refresh_token || !tokens.id_token) return end('failed')

  const session: Session = { refreshToken: tokens.refresh_token, user: readUser(tokens.id_token) }
  return end('ok', setCookie(origin, SESSION, seal(SESSION, session), SESSION_SECONDS))
}

/** Received from Google itself over HTTPS: no need to check its signature. */
function readUser(idToken: string): User {
  const payload = Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8')
  const { sub, email } = JSON.parse(payload) as { sub: string; email: string }
  return { id: sub, email }
}

/** A one-hour token for the signed-in user; 401 when they have to sign in (again). */
export async function token(request: Request): Promise<Response> {
  const { origin } = new URL(request.url)
  const session = readSealed<Session>(request, SESSION)
  if (!session) return json({ error: 'signed-out' }, 401)

  const response = await askGoogle({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  }).catch(() => null)
  if (!response?.ok) {
    const reason = (await response?.json().catch(() => null)) as { error?: string } | null
    if (reason?.error === 'invalid_grant') {
      return json({ error: 'signed-out' }, 401, setCookie(origin, SESSION, '', 0))
    }
    console.error('Google token failed:', response?.status, reason?.error)
    return json({ error: 'google' }, 502)
  }
  const { access_token, expires_in } = (await response.json()) as GoogleTokens
  return json(
    { accessToken: access_token, expiresIn: expires_in, user: session.user },
    200,
    // Six more months from now.
    setCookie(origin, SESSION, seal(SESSION, session), SESSION_SECONDS),
  )
}

/** On this device only: revoking the token would sign out the others too. */
export function logout(request: Request): Response {
  const { origin } = new URL(request.url)
  return json({}, 200, setCookie(origin, SESSION, '', 0))
}
