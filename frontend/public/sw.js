const CACHE = 'pidecerca-v3'
const BASE = ['/', '/manifest.webmanifest', '/icono-192.png', '/icono-512.png']

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

self.addEventListener('push', (evento) => {
  let datos = {}
  try {
    datos = evento.data ? evento.data.json() : {}
  } catch {
    datos = {}
  }
  const url = datos.url || '/'
  evento.waitUntil(
    self.registration.showNotification(datos.titulo || 'PideCerca', {
      body: datos.cuerpo || '',
      icon: '/icono-192.png',
      badge: '/icono-192.png',
      tag: url,
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url }
    })
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const url = (evento.notification.data && evento.notification.data.url) || '/'
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      const ventana = ventanas[0]
      if (!ventana) return self.clients.openWindow(url)
      return ventana.focus().then((enfocada) => (enfocada && enfocada.navigate ? enfocada.navigate(url) : enfocada))
    })
  )
})

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request
  if (peticion.method !== 'GET' || new URL(peticion.url).origin !== self.location.origin) return
  evento.respondWith(
    fetch(peticion)
      .then((respuesta) => {
        const copia = respuesta.clone()
        caches.open(CACHE).then((c) => c.put(peticion, copia))
        return respuesta
      })
      .catch(() => caches.match(peticion).then((r) => r || caches.match('/')))
  )
})
