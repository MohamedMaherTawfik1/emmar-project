// Service worker: lets the platform open without internet (e.g. during a round in a basement).
// Data itself works offline through Firestore's own offline storage; this only keeps the app shell available.
// Vite build: /assets/* files carry a content hash in their name, so they never change and are cached first.
const CACHE = 'eq-shell-v7';
const SHELL = ['/', '/index.html', '/firebase-config.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/favicon.webp'];
self.addEventListener('install', e => {
  e.waitUntil((async () => { const c = await caches.open(CACHE); await c.addAll(SHELL).catch(() => {}); self.skipWaiting(); })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); await self.clients.claim(); })());
});
const isLib = u => /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|cdn\.sheetjs\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//.test(u);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  // Never cache API responses: they are scoped to the authenticated user.
  if (new URL(r.url).pathname.startsWith('/api/')) return;
  const u = new URL(r.url);
  // pages: newest from the network, the saved copy when offline
  if (r.mode === 'navigate'){
    e.respondWith((async () => { try { const n = await fetch(r); const c = await caches.open(CACHE); c.put('/index.html', n.clone()); return n; }
      catch { return (await caches.match('/index.html')) || (await caches.match('/')) || Response.error(); } })());
    return;
  }
  // hashed build files, versioned libraries and fonts: cache first
  if ((u.origin === location.origin && u.pathname.startsWith('/assets/')) || isLib(r.url)){
    e.respondWith((async () => { const hit = await caches.match(r); if (hit) return hit;
      try { const n = await fetch(r); if (n.ok || n.type === 'opaque'){ const c = await caches.open(CACHE); c.put(r, n.clone()); } return n; } catch { return Response.error(); } })());
    return;
  }
  // other own static files (icons, config): saved copy, refreshed in the background. Dev-server paths are left alone.
  if (u.origin === location.origin && !/^\/(@|src\/|node_modules\/|__\/)/.test(u.pathname)){
    e.respondWith((async () => { const c = await caches.open(CACHE), hit = await c.match(r);
      const net = fetch(r).then(n => { if (n.ok) c.put(r, n.clone()); return n; }).catch(() => null);
      return hit || (await net) || Response.error(); })());
  }
  // everything else (Firebase APIs, message service) goes straight to the network
});
