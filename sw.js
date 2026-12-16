// Offline support: keep the app shell and data cached, refresh in the background.
const CACHE = 'ti-repo-v364';
const SHELL = ['./', './index.html', './data.json', './icons.js', './manifest.webmanifest', './icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Network first for the page, data and scripts so updates show at once; cache is the offline fallback.
  const u=new URL(req.url),fresh=req.mode==='navigate'||/\.(html|json|js|webmanifest)$/.test(u.pathname)||u.pathname.endsWith('/');
  e.respondWith(caches.open(CACHE).then(async c => {
    if(fresh){try{const r=await fetch(req,{cache:'no-cache'});if(r.ok)c.put(req,r.clone());return r}catch(_){const hit=await c.match(req);if(hit)return hit;throw _}}
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
