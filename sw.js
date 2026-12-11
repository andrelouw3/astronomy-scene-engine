// Astronomical Scene Engine — service worker for the public site (0.78). build.py writes pages/sw.js from this file.
// Network first, cache as fallback: online, a visitor gets the newest page; offline, the last one they opened.
// It answers only requests for this site's own files and asks no other host for anything. No tracking.
const CACHE = "ase-0.79.0";
const PREFIX = "ase-";
const KEEP = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", e => {
  // the page was just opened, so "./" usually comes from the browser's own HTTP cache, not a second download
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(KEEP).catch(() => c.add("./"))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const scope = self.registration.scope, path = url.origin + url.pathname;
  const key = path === scope || path === scope + "index.html" ? scope : path;   // the page is kept once, whatever its query (?fbclid=…)
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(hit => hit || Response.error())));
});
