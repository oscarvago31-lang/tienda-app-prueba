// Service worker: hace la tienda instalable y que abra aunque falle el internet.
// Cuando cambies archivos de la tienda, sube el número de versión.
const VERSION = 'tienda-v2';
const BASE = ['/', '/index.html', '/admin.html', '/css/colores.css', '/css/styles.css', '/js/common.js', '/js/config.js',
  '/js/tienda.js', '/js/admin.js', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const guardar = (req, res) => { if (res && res.ok) caches.open(VERSION).then(c => c.put(req, res.clone())); return res; };
const redPrimero = req => fetch(req).then(r => guardar(req, r)).catch(() => caches.match(req));
const cachePrimero = req => caches.match(req).then(c => c || fetch(req).then(r => guardar(req, r)));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Sesión de administrador: nunca de la caché
  if (url.pathname.startsWith('/auth/')) return;

  // Fotos de productos: se guardan para verlas rápido
  if (url.pathname.includes('/storage/v1/object/public/')) { e.respondWith(cachePrimero(req)); return; }

  // Productos y datos de la tienda: siempre lo más nuevo, y si no hay internet lo último guardado
  if (url.pathname.startsWith('/rest/v1/')) { e.respondWith(redPrimero(req)); return; }

  // Páginas, estilos y código de la tienda
  if (url.origin === location.origin) { e.respondWith(redPrimero(req)); return; }

  // Librería de Supabase y tipografías
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname.endsWith('gstatic.com') || url.hostname === 'fonts.googleapis.com') {
    e.respondWith(cachePrimero(req));
  }
});
