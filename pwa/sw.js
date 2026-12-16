/*
 * Service worker: opens the app without network. VERSION and FILES are filled
 * in by the build (plugin.ts).
 *
 * The page itself is asked from the network first: reopening the app is enough
 * to get the latest version. The catalogue (IndexedDB) and the cards
 * (localStorage) are not handled here, and the sign-in is never kept.
 */
const VERSION = '__VERSION__'
const FILES = __FILES__

const APP = `pokelist-app-${VERSION}`
const PICTURES = 'pokelist-pictures'
/** About 16 KB each in a grid. */
const MAX_PICTURES = 1500
/** On a weak network, the kept version is shown rather than a blank screen. */
const PATIENCE = 3000
/** Some hosts answer `Vary: Origin`: a kept file would not be found again by its own page. */
const ANY_ORIGIN = { ignoreVary: true }

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('pokelist-app-') && name !== APP)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin === 'https://assets.tcgdex.net') {
    event.respondWith(picture(event))
    return
  }
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') event.respondWith(page(request))
  else event.respondWith(file(request))
})

async function page(request) {
  const cache = await caches.open(APP)
  const kept =
    (await cache.match(request, { ...ANY_ORIGIN, ignoreSearch: true })) ??
    (await cache.match('index.html', ANY_ORIGIN))
  if (!kept) return fetch(request)
  let timer
  const tooLong = new Promise((resolve) => {
    timer = setTimeout(() => resolve(kept), PATIENCE)
  })
  const answer = await Promise.race([fetch(request).catch(() => kept), tooLong])
  clearTimeout(timer)
  return answer
}

/** Their names change with their content: the kept one is always right. The others are asked first. */
async function file(request) {
  const kept = await (await caches.open(APP)).match(request, ANY_ORIGIN)
  if (kept && new URL(request.url).pathname.includes('/assets/')) return kept
  return fetch(request).catch((error) => {
    if (kept) return kept
    throw error
  })
}

async function picture(event) {
  const { url } = event.request
  const cache = await caches.open(PICTURES)
  const kept = await cache.match(url, ANY_ORIGIN)
  if (kept) return kept
  // With CORS: otherwise the browser counts several MB for each picture.
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' })
  if (response.ok) event.waitUntil(keep(cache, url, response.clone()))
  return response
}

/** The oldest ones make room; a full disk only means that it is not kept. */
async function keep(cache, url, response) {
  try {
    await cache.put(url, response)
    const kept = await cache.keys()
    await Promise.all(
      kept.slice(0, Math.max(0, kept.length - MAX_PICTURES)).map((old) => cache.delete(old)),
    )
  } catch {
    // Asked again next time.
  }
}
