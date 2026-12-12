# Chicken Cross 4.0 · Coastal Chaos

[Play Coastal Chaos](https://chickengpt.sala.company/) · [3.1](https://chickengpt.sala.company/v3.html) · [2.0](https://chickengpt.sala.company/v2/)

## Getting across

Tap the course to hop or swipe in any direction. On desktop, use the arrows or WASD. C switches camera, P pauses and M mutes. Space uses a power jump for Ninja and Comet, and hops forward for the rest. Enable direction buttons in Settings for one-handed play.

The cyan arc estimates whether a forward hop would land safely. A red cross means wait or move sideways. Traffic keeps moving once you land. Follow the warning lights, ride long logs and move quickly off swamp logs. Steer sideways on ice to cancel an automatic hop. Blue eggs slow hazards for five seconds.

Each new row earns a point. Five quick advances earn a double multiplier and ten earn triple. Leave less than 0.68 seconds between new rows to keep the chain alive. A near miss adds 5, threading traffic adds 10, a close train crossing adds 15 and landing near the center of every log on a river can earn 20 on the far bank. Multipliers apply to bonuses too.

## Pick a run

- Classic plays endlessly. A new district begins every 24 rows. Retry keeps the seed, and New run changes it. Share the course code from the result screen. Enter it in Challenges to play the same layout as Sunny.
- Adventure unlocks one 24-row route at a time. Finish each route for access to the next one. Complete the secondary goal on the same run for a medal.
- Chaos brings the first event after six seconds and cycles every eleven seconds. Classic events start later. Changes to upcoming lanes can outlast the announcement.
- Challenges includes a daily course, weekly Chaos, a personal Classic ghost and two players taking turns on the same device. Rotations use UTC and the device clock. Ghosts follow recorded landings and appear when replaying a saved seed. Scores stay local.

Runs bank automatically on defeat or route completion. Ending a run from Pause discards it. Spend coins in Garage. Each chicken gains a level every 50 rows, while its ability stays fixed.

## Run and test

Serve the repository root with `python3 -m http.server 8000` and open [the local preview](http://localhost:8000/v4/). Shared models, Three.js, fonts and the model loader live one directory above this folder. See the [project notes](../README.md) and [repository credits](../ART.md) for asset provenance. The title image is original generated artwork. Performance mode uses pre-rendered views of the 3D assets. Cinematic and Balanced request WebGL 2. Auto checks the renderer and samples frame times before reducing graphics. Missing WebGL or a scene loading failure falls back to canvas.

Run `node v4/test.mjs` with Node 18 or later. Browser tests require Python Playwright with Chromium and WebKit installed. From the repository root run the following commands separately.

```sh
python3 v4/browser_test.py
python3 v4/browser_test.py webkit
python3 v4/browser_test.py 3d
```

Set CHROME to a Chromium executable to use an existing installation. The first two tests use Performance mode and stop the HTTP server before reloading offline. The third checks Cinematic rendering. Frame samples include browser and host overhead. Check actual phones for thermal throttling, audio unlock, safe areas, folding and high refresh behavior before promoting the preview.

The separate service worker caches 40 resources on the first complete visit. Reload the exact /v4/ path for offline play. Bump the cc4 cache version when changing its assets. Saves use localStorage.cc4. Browser data clearing can remove both saves and cached files. The homepage and /v4/ use the same save. Both load GoatCounter asynchronously for page views. Scores and controls stay local. The tracker is excluded from the offline cache.
