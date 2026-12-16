/** Our server and a Drive in memory, one per user, as the browser sees them. */
export class FakeGoogle {
  user = { id: 'ash', email: 'ash@example.com' }
  session = true
  online = true
  writes = 0
  /** By user, then by file id. */
  drives: Record<string, Map<string, string>> = {}

  get files(): Map<string, string> {
    return (this.drives[this.user.id] ??= new Map())
  }

  answer(url: string, method: string, body: string): Response {
    if (url.endsWith('/api/auth/logout')) {
      this.session = false
      return Response.json({})
    }
    if (url.endsWith('/api/auth/token')) {
      return this.session
        ? Response.json({ accessToken: 'token', expiresIn: 3600, user: this.user })
        : Response.json({}, { status: 401 })
    }
    const id = /\/files\/([^?]+)/.exec(url)?.[1]
    if (method === 'GET') {
      return id
        ? new Response(this.files.get(id))
        : Response.json({ files: [...this.files.keys()].map((key) => ({ id: key })) })
    }
    this.writes++
    // Multipart when created: the content is the second part.
    const content = id ? body : body.split('\r\n\r\n')[2]!.split('\r\n--')[0]!
    this.files.set(id ?? `file-${this.files.size + 1}`, content)
    return Response.json({})
  }

  fetch = (url: string, init: RequestInit = {}): Promise<Response> =>
    this.online
      ? Promise.resolve(this.answer(url, init.method ?? 'GET', String(init.body ?? '')))
      : Promise.reject(new TypeError('offline'))
}
