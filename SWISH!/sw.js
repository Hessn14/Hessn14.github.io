/* Swish! — service worker : mode hors connexion.
 * - Page (index.html) : réseau d'abord (les mises à jour arrivent tout de suite), copie locale si pas de réseau.
 * - Données ESPN : réseau d'abord, dernière réponse enregistrée si pas de réseau.
 * - Logos, photos, polices : copie locale d'abord (rapide), rafraîchie en arrière-plan.
 * Ne supprime que les anciens caches de Swish! (pas ceux d'une autre app sur le même site).
 * Ce fichier change rarement : seule index.html est à remplacer chaque semaine.
 */
const VERSION = 'swish-sw-1'
const PAGE = `${VERSION}-page`
const DATA = `${VERSION}-data`
const MEDIA = `${VERSION}-media`
const PRECACHE = ['./', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png']
const LIMITS = { [DATA]: 120, [MEDIA]: 250 }

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(PAGE)
      .then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('swish-sw-') && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const isApi = (url) => url.pathname.startsWith('/api/espn-') || /(^|\.)espn\.com$/.test(url.hostname)
const isMedia = (url, req) =>
  req.destination === 'image' || req.destination === 'font' || /espncdn\.com$|fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)

async function trim(name) {
  const c = await caches.open(name)
  const keys = await c.keys()
  const extra = keys.length - (LIMITS[name] ?? 200)
  for (let i = 0; i < extra; i++) await c.delete(keys[i])
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (r) => (clearTimeout(t), resolve(r)),
      (err) => (clearTimeout(t), reject(err)),
    )
  })
}

async function networkFirst(req, name, { key = req, timeout = 0 } = {}) {
  const c = await caches.open(name)
  const net = fetch(req).then((res) => {
    if (res.ok) c.put(key, res.clone()).then(() => trim(name))
    return res
  })
  try {
    return await (timeout ? withTimeout(net, timeout) : net)
  } catch (err) {
    const hit = await c.match(key, { ignoreSearch: name === PAGE })
    if (hit) return hit
    // Réseau lent mais présent : on attend quand même la réponse.
    if (timeout) return net
    throw err
  }
}

async function cacheFirst(req, event) {
  const c = await caches.open(MEDIA)
  const hit = await c.match(req)
  const net = fetch(req)
    .then((res) => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone()).then(() => trim(MEDIA))
      return res
    })
    .catch(() => hit)
  if (hit) {
    event.waitUntil(net)
    return hit
  }
  return net
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (!/^https?:$/.test(url.protocol)) return

  if (req.mode === 'navigate') {
    // Une seule copie de la page, quelle que soit l'adresse (#onglet, ?v=…).
    event.respondWith(networkFirst(req, PAGE, { key: './', timeout: 5000 }))
    return
  }
  // Vérification de mise à jour : toujours le réseau, jamais le cache.
  if (url.origin === location.origin && url.searchParams.has('v')) return
  if (isApi(url)) {
    event.respondWith(networkFirst(req, DATA))
    return
  }
  if (isMedia(url, req)) {
    event.respondWith(cacheFirst(req, event))
    return
  }
  if (url.origin === location.origin && PRECACHE.some((p) => url.pathname.endsWith(p.slice(1)) && p !== './')) {
    event.respondWith(networkFirst(req, PAGE))
  }
})
