const version = "cc3-3.0.0";
const core = [
  "./",
  "index.html",
  "game.mjs",
  "sim.mjs",
  "scene.mjs",
  "sound.mjs",
  "three.js",
  "style.css",
  "arcade.woff2",
  "icon.png",
  "small.png",
  "manifest.webmanifest",
  "v2/",
  "v2/index.html",
];
const local = new Set(
  core.map((name) => new URL(name, self.registration.scope).href),
);
self.oninstall = (e) =>
  e.waitUntil(caches.open(version).then((cache) => cache.addAll(core)));
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("cc3-") && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  if (e.request.method === "GET" && local.has(e.request.url))
    e.respondWith(
      caches
        .open(version)
        .then((c) => c.match(e.request))
        .then((hit) => hit || fetch(e.request)),
    );
};
