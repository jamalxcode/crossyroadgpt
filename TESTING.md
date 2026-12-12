# Chicken Cross 3.1 verification

The 12 December 2026 rerun passed in headless Chromium with SwiftShader and Linux WebKit. Both ran the nine menu sizes, scene and input checks, purchases and reloads described below. Offline checks used a stopped server. The origin check accepts same-origin blob URLs for textures decoded from local GLBs. The save check reads the stored character label before CSS capitalization.

For this release we added an 18-frame warm-up before the short 11-interval measurement at 760×820. WebKit averaged 35.3 ms per frame. Chromium with software rendering was very slow at 456 ms per frame, even with adaptive quality. These measurements include neither physical phone testing nor a hardware GPU benchmark. A hardware-accelerated WebGL browser is recommended. The six low-detail vehicle meshes use about 1,890 triangles each, down from 9,000. The camera toggle switches between perspective and overhead views.

The Node suite passed again with 24,000 lane checks and four 120-row routes. The physical checks listed below remain open.

# Chicken Cross 3.0 verification

Tested on 12 December 2026 in a Linux environment.

## Automated checks

- Node 24 passed 24,000 deterministic lane comparisons, grass clearance and pickup placement, moving lane continuity, hop buffering, backtracking, coin collection, log drift, drowning, road and railway collisions, slow motion and recovery.
- Four simulation runs reached row 120 on seeds 1, 42, 20261212 and 20261213. The test probes departure times from safe grass and chains forward hops across each hazard group. This exercises all four environments and the return to the first. These samples do not prove every possible route is easy.
- One million synthetic hazard ticks took about 0.13 seconds in one Node run. This excludes graphics, UI and audio.
- Headless Chromium with SwiftShader and Linux WebKit passed the browser suite. Each engine checked menu button bounds and hit targets at 320×568, 344×882, 360×800, 390×844, 667×375, 844×390, 768×850, 850×768 and 1280×800 CSS pixels. A running game also resized to 760×820.
- The suite exercises touch forward movement, pointer drag, keyboard input, camera and sound controls, pause, resume, blur, a traffic death, retry, character purchase with fixture coins, storage persistence, both game modes, and rendering at eight row positions. It checks for uncaught page errors and cross-origin page requests.
- After service worker readiness, the test shuts down the HTTP server and reopens 3.0, reloads a saved character, starts a run and opens the archived game. Both engines passed. WebKit's simulated offline switch returned an internal navigation error in an earlier test, so the final suite removes the server itself.
- A short sample of 11 frame intervals during play at 760×820 averaged 62.1 ms in Chromium and 22.8 ms in WebKit. These are headless measurements with adaptive quality. Chromium was visibly below a 60 fps target. They cannot predict hardware frame rates.

## Device checks still needed

Use physical iPhone Safari and Samsung Internet or Chrome on a Fold. Check the cover and inner screens, fold and unfold during play, rotate in both directions, test the notch and home indicator, and verify audio after interruptions. Check home-screen launch in airplane mode after one online load. Measure frame pacing, heat and battery during a sustained session. Emulated viewports cannot validate those behaviors. Audio cues were exercised programmatically without a listening test.
