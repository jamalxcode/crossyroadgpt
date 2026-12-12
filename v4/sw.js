// The homepage imports this worker. Keep its cache separate from the /v4/ scope.
const root = !!self.homepage;
const prefix = root ? "cc-home-" : "cc4-";
const version = prefix + "4.0.3";
const core = [
  "./",
  "index.html",
  "app.webmanifest",
  "style.css",
  "icon.png",
  "small.png",
  "atlas.webp",
  "paradise.webp",
  "../three.js",
  "../loader.mjs",
  "../art/anton.woff2",
  "../art/asphalt_diff.webp",
  "../art/asphalt_nor.webp",
  "../art/barlow-condensed.woff2",
  "../art/black-and-white-police-car.glb",
  "../art/blue-pickup-truck.glb",
  "../art/chicken.glb",
  "../art/coast.webp",
  "../art/fire_hydrant.glb",
  "../art/freight.glb",
  "../art/grass_diff.webp",
  "../art/grass_nor.webp",
  "../art/gravel_diff.webp",
  "../art/gravel_nor.webp",
  "../art/lod.json",
  "../art/palm.glb",
  "../art/permanent-marker.woff2",
  "../art/red-sedan-car.glb",
  "../art/shrub.glb",
  "../art/street_lamp_02.glb",
  "../art/timber.glb",
  "../art/white-box-truck.glb",
  "../art/white-suv.glb",
  "../art/yellow-taxi-cab.glb",
  "coast.mjs",
  "counter.mjs",
  "fast.mjs",
  "game.mjs",
  "scene.mjs",
  "sim.mjs",
  "sound.mjs",
];
const base = new URL(root ? "v4/" : "./", self.registration.scope);
const local = new Set(core.map((name) => new URL(name, base).href));
if (root) {
  for (const path of self.homepage)
    local.add(new URL(path, self.registration.scope).href);
}
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache
          .addAll(
            [...local].map((url) => new Request(url, { cache: "reload" })),
          )
          .then(() => self.skipWaiting()),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (
          (key.startsWith(prefix) && key !== version) ||
          (root && key === "cc3-3.1.0")
        )
          await caches.delete(key);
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
