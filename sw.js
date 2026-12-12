// Keep the old routes available offline alongside the default 4.0 game.
self.homepage = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "v3.html",
  "v3.webmanifest",
  "coast.mjs",
  "game.mjs",
  "sim.mjs",
  "scene.mjs",
  "sound.mjs",
  "style.css",
  "arcade.woff2",
  "icon.png",
  "small.png",
  "v2/",
  "v2/index.html",
];
importScripts("./v4/sw.js");
