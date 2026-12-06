// BodyStory service worker.
// Caches ONLY public, non-personal assets (static build files, fonts, icons and public education pages).
// Personal pages and every /api/ response are never cached.
const CACHE = "bodystory-public-v3";
const PUBLIC_PAGES = ["/", "/explore", "/explore/learn", "/explore/prepare", "/offline"];
const PRIVATE = [/^\/api\//, /^\/today/, /^\/story/, /^\/checkins/, /^\/profile/, /^\/s\//, /^\/read\//, /^\/notice/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PUBLIC_PAGES.map((p) => fetch(p, { credentials: "omit" }).then((r) => r.ok && c.put(p, r)))).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (PRIVATE.some((re) => re.test(url.pathname))) return; // network only, never cached
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
  if (isStatic) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
    return;
  }
  if (e.request.mode === "navigate" && PUBLIC_PAGES.includes(url.pathname)) {
    // Serve the live page, but only ever cache a signed-out copy fetched without cookies,
    // so the offline cache can never contain a name or any personal content.
    e.respondWith(fetch(e.request).then((res) => {
      fetch(url.pathname, { credentials: "omit" }).then((anon) => anon.ok && caches.open(CACHE).then((c) => c.put(url.pathname, anon))).catch(() => {});
      return res;
    }).catch(() => caches.match(url.pathname).then((r) => r || caches.match("/offline"))));
  }
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "/checkins";
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((list) => { for (const c of list) { if ("focus" in c) { c.navigate(target); return c.focus(); } } return self.clients.openWindow(target); }));
});
