// Orbit Pinball with no internet connection: the browser keeps one copy of the game files.
// The number is the same as `?v=` in the page. With a new number, the browser gets all files again and removes the old copy.
const VERSION = 3;
const CACHE = `orbit-pinball-${VERSION}`;
const PAGE = "/pinball/";
const SCRIPTS = ["game.js", "table.js", "levels.js", "view.js", "display.js", "sound.js", "music.js", "vendor/three.js", "pinball.css"].map((file) => `${PAGE}${file}?v=${VERSION}`);
const OTHERS = ["", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "vendor/chakra-petch-latin-600-normal.woff2", "vendor/chakra-petch-latin-700-normal.woff2", "vendor/chakra-petch-latin-700-italic.woff2"].map((file) => PAGE + file);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // The browser may have an old copy of a file that has no version number.
      await cache.addAll([...SCRIPTS, ...OTHERS.map((url) => new Request(url, { cache: "reload" }))]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("orbit-pinball-") && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

/** The newest page, or the copy when the server does not answer in three seconds. */
async function page(request) {
  const copy = await caches.match(PAGE, { cacheName: CACHE });
  const fresh = fetch(request);
  if (!copy) return fresh;
  const late = new Promise((done) => setTimeout(done, 3000, copy));
  return Promise.race([fresh.then((answer) => (answer.status < 500 ? answer : copy), () => copy), late]);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(PAGE)) return;
  if (request.mode === "navigate") {
    if (url.pathname === PAGE) event.respondWith(page(request));
    return;
  }
  event.respondWith(caches.match(request, { cacheName: CACHE }).then((copy) => copy ?? fetch(request)));
});
