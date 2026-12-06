// Service worker Squat coach: precache di app, MediaPipe (JS + wasm) e modelli -> funziona offline.
// Dopo ogni modifica ai file cambia VERSION, altrimenti i telefoni restano sulla versione in cache.
const VERSION = "squat-v4";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./lib/vision_bundle.mjs",
  "./lib/wasm/vision_wasm_internal.js",
  "./lib/wasm/vision_wasm_internal.wasm",
  "./models/pose_landmarker_lite.task",
  "./models/pose_landmarker_full.task",
];
// Heavy (~30 MB) non è nel precache: viene salvato la prima volta che lo usi online.
const RUNTIME = /\/(models|lib|icons)\//;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const cur = await caches.open(VERSION);
    for (const k of await caches.keys()) {
      if (k === VERSION) continue;
      // conserva il modello heavy già scaricato con la versione precedente
      const prev = await caches.open(k);
      for (const req of await prev.keys())
        if (req.url.includes("pose_landmarker_heavy") && !(await cur.match(req))) await cur.put(req, await prev.match(req));
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (req.mode === "navigate") {
      const hit = await cache.match("./index.html");
      if (hit) return hit;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && RUNTIME.test(new URL(req.url).pathname)) cache.put(req, res.clone());
    return res;
  })());
});
