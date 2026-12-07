const CACHE_NAME = 'trackmybus-v6'
const API_STATIC_CACHE = 'trackmybus-api-static-v1'
const APP_SHELL = ['/', '/index.html', '/manifest.json?v=2', '/icons/icon-192.png?v=2', '/icons/icon-512.png?v=2', '/logo-tmb.png']
const STATIC_API_PREFIXES = ['/api/rutas', '/api/paradas', '/api/horarios']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k => k !== CACHE_NAME && k !== API_STATIC_CACHE)
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)

  // Nunca interceptar websockets ni mutaciones
  if (url.protocol === 'ws:' || url.protocol === 'wss:' || event.request.method !== 'GET') return

  // Datos estaticos de la API (rutas, paradas, horarios): Network-first con respaldo offline
  if (STATIC_API_PREFIXES.some(prefix => url.pathname.startsWith(prefix))) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(API_STATIC_CACHE).then(cache => cache.put(event.request, clone))
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(event.request)
          if (cached) return cached
          return new Response(
            JSON.stringify({ error: 'Sin conexion y sin datos en cache para este recurso' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          )
        })
    )
    return
  }

  // Nunca cachear el resto del API (GPS en vivo, ETA, boletos, auth, pagos)
  if (url.pathname.startsWith('/api')) return

  // Network-first para navegacion HTML, guardando siempre en cache para respaldo offline
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const cloneDoc = response.clone()
            const cloneIndex = response.clone()
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, cloneDoc)
              cache.put('/index.html', cloneIndex)
            })
          }
          return response
        })
        .catch(async () => {
          return (
            (await caches.match(event.request)) ||
            (await caches.match('/index.html')) ||
            (await caches.match('/'))
          )
        })
    )
    return
  }

  // Cache-first para assets estaticos
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request).then(response => {
        if (response.ok) {
          const clone = response.clone()
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone))
        }
        return response
      })
    })
  )
})

self.addEventListener('push', event => {
  const data = event.data?.json() || {}
  event.waitUntil(
    self.registration.showNotification(data.titulo || 'Track My Bus', {
      body: data.cuerpo || '',
      icon: '/icons/icon-192.png',
      data: data.url || '/',
    })
  )
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil(clients.openWindow(event.notification.data))
})
