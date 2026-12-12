const version = "cc4-4.0.0";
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
  "fast.mjs",
  "game.mjs",
  "scene.mjs",
  "sim.mjs",
  "sound.mjs",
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
        if (key.startsWith("cc4-") && key !== version) await caches.delete(key);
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
