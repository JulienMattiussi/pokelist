export const paths = {
  sets: '/',
  set: (id: string) => `/serie/${encodeURIComponent(id)}`,
  owned: '/possedees',
  wanted: '/recherchees',
  data: '/donnees',
}

/** The set shown by a path, null for any other screen. */
export function setIdFrom(path: string): string | null {
  const id = /^\/serie\/(.+)$/.exec(path)?.[1]
  try {
    return id === undefined ? null : decodeURIComponent(id)
  } catch {
    return null
  }
}
