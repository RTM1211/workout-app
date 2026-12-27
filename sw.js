/* Keeps a copy of the app on this device, so it opens with no signal. Only the app itself: never your log, your key or anything from GitHub's servers. */
const COPY = "workout-app-10", EXTRAS = ["background.jpg", "icon-180.png", "icon-512.png", "app.webmanifest"];
self.addEventListener("install", ev => {
  /* The page has to be there. The photo and icon are nice to have, so a missing one never stops the app from opening. */
  const get = (c, what) => c.add(new Request(what, {cache:"reload"}));
  ev.waitUntil(caches.open(COPY).then(async c => { await get(c, "./"); await Promise.all(EXTRAS.map(x => get(c, x).catch(() => {}))); }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", ev => { ev.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith("workout-app-") && k !== COPY).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", ev => {
  const url = new URL(ev.request.url), extra = EXTRAS.find(x => url.href === new URL(x, self.registration.scope).href);
  if (extra && ev.request.method === "GET") return ev.respondWith(caches.open(COPY).then(c => c.match(extra)).then(kept => kept || fetch(ev.request)));
  if (ev.request.mode !== "navigate") return;
  /* Opens the saved copy right away and gets the newest one for next time */
  const newest = fetch("./", {cache:"no-cache"}).then(async res => { if (res.ok && !res.redirected) await (await caches.open(COPY)).put("./", res.clone()); return res; });
  ev.waitUntil(newest.catch(() => {}));
  ev.respondWith(caches.open(COPY).then(c => c.match("./")).then(kept => kept || newest));
});
