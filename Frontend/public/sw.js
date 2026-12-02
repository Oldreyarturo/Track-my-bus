const CACHE_NAME = 'trackmybus-v3'
const API_STATIC_CACHE = 'trackmybus-api-static-v1'
const STATIC_API_PREFIXES = ['/api/rutas', '/api/paradas', '/api/horarios']

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME && k !== API_STATIC_CACHE)
          .map(k => caches.delete(k))
      )
    )
  )
  self.clients.claim()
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
        .catch(() => caches.match(event.request))
    )
    return
  }

  // Nunca cachear el resto del API (GPS en vivo, ETA, boletos, auth, pagos)
  if (url.pathname.startsWith('/api')) return

  // Network first para HTML (siempre la version mas reciente)
  if (event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html'))
    )
    return
  }

  // Cache first para assets estaticos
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
