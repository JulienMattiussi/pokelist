// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { callback, login, logout, token } from '../../server/auth'

const ORIGIN = 'https://pokelist.test'
const DRIVE = 'https://www.googleapis.com/auth/drive.file'
const idToken = `x.${Buffer.from(JSON.stringify({ sub: '42', email: 'ash@example.com' })).toString('base64url')}.x`
const granted = {
  access_token: 'short',
  expires_in: 3600,
  refresh_token: 'long',
  scope: `openid ${DRIVE}`,
  id_token: idToken,
}

const google = vi.fn<(url: string, init: { body: URLSearchParams }) => Promise<Response>>()
const answer = (body: unknown, status = 200) =>
  google.mockImplementationOnce(() => Promise.resolve(Response.json(body, { status })))
const call = (path: string, cookie = '') =>
  new Request(`${ORIGIN}/api/auth/${path}`, { headers: { cookie } })
/** The cookies a browser would send back. */
const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .filter((cookie) => !cookie.includes('Max-Age=0'))
    .map((cookie) => cookie.split(';')[0])
    .join('; ')

async function signIn() {
  const start = login(call('login'))
  const state = new URL(start.headers.get('location')!).searchParams.get('state')
  return callback(call(`callback?code=abc&state=${state}`, cookiesOf(start)))
}

beforeEach(() => {
  google.mockReset()
  vi.stubGlobal('fetch', google)
  vi.stubEnv('GOOGLE_CLIENT_ID', 'id')
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'secret')
  vi.stubEnv('SESSION_SECRET', 'session')
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('signing in', () => {
  it('opens a session, out of reach of scripts and unreadable', async () => {
    answer(granted)
    const response = await signIn()
    expect(response.headers.get('location')).toBe(`${ORIGIN}/?auth=ok`)
    const cookie = response.headers.getSetCookie().find((one) => one.includes('session='))!
    expect(cookie).toMatch(/HttpOnly; SameSite=Lax; .*Secure/)
    expect(cookie).not.toContain('long')
    expect(google.mock.calls[0]![1].body.get('code_verifier')).toBeTruthy()
  })

  it('refuses a return that was not asked from this browser', async () => {
    const start = login(call('login'))
    const forged = await callback(call('callback?code=abc&state=other', cookiesOf(start)))
    const alone = await callback(call('callback?code=abc&state=other'))
    for (const response of [forged, alone]) {
      expect(response.headers.get('location')).toBe(`${ORIGIN}/?auth=failed`)
    }
    expect(google).not.toHaveBeenCalled()
  })

  it('tells when the access to Drive was unticked', async () => {
    answer({ ...granted, scope: 'openid' })
    const response = await signIn()
    expect(response.headers.get('location')).toBe(`${ORIGIN}/?auth=no-drive`)
    expect(cookiesOf(response)).toBe('')
  })
})

describe('token', () => {
  it('gives a short token, never the long one', async () => {
    answer(granted)
    const cookie = cookiesOf(await signIn())
    answer({ access_token: 'fresh', expires_in: 3600 })
    const response = await token(call('token', cookie))
    expect(await response.json()).toEqual({
      accessToken: 'fresh',
      expiresIn: 3600,
      user: { id: '42', email: 'ash@example.com' },
    })
    expect(google.mock.calls[1]![1].body.get('refresh_token')).toBe('long')
  })

  it('ends the session Google ended, but not for a failure', async () => {
    answer(granted)
    const cookie = cookiesOf(await signIn())
    answer({ error: 'internal' }, 500)
    const failure = await token(call('token', cookie))
    expect(failure.status).toBe(502)
    expect(failure.headers.getSetCookie()).toEqual([])
    answer({ error: 'invalid_grant' }, 400)
    const ended = await token(call('token', cookie))
    expect(ended.status).toBe(401)
    expect(ended.headers.getSetCookie()[0]).toContain('Max-Age=0')
  })

  it('refuses without a session, or with an altered or foreign one', async () => {
    answer(granted)
    const cookie = cookiesOf(await signIn())
    expect((await token(call('token'))).status).toBe(401)
    expect((await token(call('token', `${cookie.slice(0, -4)}AAAA`))).status).toBe(401)
    vi.stubEnv('SESSION_SECRET', 'another')
    expect((await token(call('token', cookie))).status).toBe(401)
  })
})

it('forgets the session when signing out', () => {
  expect(logout(call('logout')).headers.getSetCookie()[0]).toContain('Max-Age=0')
})
