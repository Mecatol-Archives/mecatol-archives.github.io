// Keeps the site quick and usable offline.
// SITE changes with every update of the site, PICS only when a card picture changes.
const SITE = 'ma-__VERSION__', PICS = 'ma-pics-__PICS__';
const SHELL = ['/', '/app.__VERSION__.css', '/app.__VERSION__.js', '/head.__VERSION__.js', '/data.json', '/manifest.webmanifest', '/icon-192.png', '/img/logo.webp', '/img/mecatol.webp', '/img/stars.webp', '/img/starsw.webp',
  '/fonts/slider-ti4.woff2', '/fonts/ss3-400.woff2', '/fonts/ss3-400i.woff2', '/fonts/ss3-600.woff2', '/fonts/ss3-700.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SITE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SITE && k !== PICS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Pages: the copy saved since the last update if there is one (it is refreshed in the background), otherwise the network.
// Without a connection, or if it takes too long, the start page is sent: its script draws the view the address stands for from data.json.
async function page(e) {
  const req = e.request, c = await caches.open(SITE), key = new URL(req.url).pathname, hit = await c.match(key);
  const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  if (req.mode !== 'navigate') return net;
  const start = () => c.match('/').then(r => r || net);
  return Promise.race([net, new Promise(r => setTimeout(r, 6000)).then(start)]).catch(start);
}
// Everything else: the saved copy first.
async function file(req, name) {
  const c = await caches.open(name), hit = await c.match(req, {ignoreSearch: true});
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname === '/sw.js') return;
  e.respondWith(req.mode === 'navigate' || /(\/|\.html)$/.test(u.pathname) ? page(e) : file(req, u.pathname.startsWith('/p/') ? PICS : SITE));
});
