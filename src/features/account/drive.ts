import { fromFile, mergeCollections, toFile, type Collection } from '@/features/collection'

const FILES = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const NAME = 'pokelist.json'

export class DriveError extends Error {
  readonly status: number
  constructor(status: number) {
    super(`Drive: ${status}`)
    this.status = status
  }
}

/** A file of ours that this version cannot read: never to be overwritten. */
export class UnreadableFileError extends Error {}

async function call(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  })
  if (!response.ok) throw new DriveError(response.status)
  return response
}

export interface SavedCollection {
  fileId: string
  collection: Collection
}

/**
 * What the user's Drive holds, null when nothing yet. The scope (drive.file)
 * only shows the files this app created. Two devices may each have created one
 * on their first day: both are read, the oldest is kept up to date.
 */
export async function readDrive(token: string): Promise<SavedCollection | null> {
  const query = new URLSearchParams({
    q: `name = '${NAME}' and trashed = false`,
    orderBy: 'createdTime',
    fields: 'files(id)',
  })
  const { files } = (await (await call(token, `${FILES}?${query}`)).json()) as {
    files: { id: string }[]
  }
  const [first] = files
  if (!first) return null
  const collections = await Promise.all(
    files.map(async ({ id }) => {
      const response = await call(token, `${FILES}/${id}?alt=media`, { cache: 'no-store' })
      const collection = fromFile(await response.json().catch(() => null))
      if (!collection) throw new UnreadableFileError()
      return collection
    }),
  )
  return { fileId: first.id, collection: collections.reduce(mergeCollections) }
}

export async function writeDrive(
  token: string,
  fileId: string | null,
  collection: Collection,
): Promise<void> {
  const content = JSON.stringify(toFile(collection))
  if (fileId !== null) {
    await call(token, `${UPLOAD}/${fileId}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: content,
    })
    return
  }
  // Name and content at once: never an empty file, even if the network drops.
  const boundary = 'pokelist-part'
  const part = (body: string) =>
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n`
  await call(token, `${UPLOAD}?uploadType=multipart`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: `${part(JSON.stringify({ name: NAME }))}${part(content)}--${boundary}--`,
  })
}
