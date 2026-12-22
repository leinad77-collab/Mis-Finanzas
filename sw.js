// Service worker: guarda una copia de la app para que abra sin internet.
// Cada vez que publiques una versión nueva, sube este número (v1 → v2 → v3...).
const VERSION = 'mis-finanzas-v8'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (evento) => {
  // Borra las copias de versiones anteriores de esta app (no las de Mi Entreno, que comparte dominio).
  evento.waitUntil(
    caches.keys()
      .then((claves) => claves.filter((c) => c.startsWith('mis-finanzas-') && c !== VERSION))
      .then((viejas) => Promise.all(viejas.map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request
  if (pedido.method !== 'GET' || !pedido.url.startsWith(self.location.origin)) return

  // La página principal: primero internet (para recibir actualizaciones), si no hay, la copia guardada.
  if (pedido.mode === 'navigate') {
    evento.respondWith(
      fetch(pedido)
        .then((respuesta) => {
          const copia = respuesta.clone()
          caches.open(VERSION).then((cache) => cache.put(pedido, copia))
          return respuesta
        })
        .catch(() => caches.match(pedido).then((r) => r || caches.match(self.registration.scope))),
    )
    return
  }

  // Lo demás (código, estilos, íconos): primero la copia guardada, si no está, internet.
  evento.respondWith(
    caches.match(pedido).then(
      (guardada) =>
        guardada ||
        fetch(pedido).then((respuesta) => {
          if (respuesta.ok) {
            const copia = respuesta.clone()
            caches.open(VERSION).then((cache) => cache.put(pedido, copia))
          }
          return respuesta
        }),
    ),
  )
})
