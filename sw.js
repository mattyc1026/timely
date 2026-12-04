const V = 'timely-v3';
const SHELL = ['./', 'index.html', 'style.css?v=3', 'app.js?v=3', 'logo.png', 'favicon.png', 'apple-touch-icon.png', 'manifest.webmanifest'];
const FB = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => 'https://www.gstatic.com/firebasejs/10.12.2/' + f);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all([
    c.addAll(SHELL),
    ...FB.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})),
  ])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Serve from cache instantly, refresh the cache in the background (fast on spotty service, works offline)
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const isFb = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
  if (!isFb && u.origin !== location.origin) return;
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key);
    const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    if (hit) { if (!isFb) e.waitUntil(net); return hit; }
    return net;
  }));
});
