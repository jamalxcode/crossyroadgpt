# Chicken Cross 3.1 • Sunset Keys

[Play the preview](https://chickengpt.sala.company/) or [launch classic 2.0](https://chickengpt.sala.company/v2/).

Hop across Sunset Keys, Amber Bay, Blue Harbor and Coral Point. Each new row scores one point. A new environment starts every 24 rows.

![Sunny on the title screen](docs/title.jpg)

## Run locally

From this directory run `python3 -m http.server 8000` and open [the game](http://localhost:8000/). ES modules require an HTTP server. No build, package install or account is needed to play.

[Version 2.0](v2/index.html) is the original standalone file from commit `e490dee`. Open [the classic game locally](http://localhost:8000/v2/) to play it. The two versions keep separate saves.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Forward | Up, W, Space or click the course | Tap |
| Move one tile | Arrows or WASD | Swipe in any direction |
| Pause | P or Escape | Pause button |
| Camera | C | Camera button |
| Sound | M | Speaker button |

You can queue one move while airborne. Wait on grass to time a gap. Cars change speed and trucks need extra room. Log rides carry you sideways, so hop off before you drift away. Watch for flashing lights and lowering gates at the railway. A blue egg slows hazards for five seconds. The center three grass tiles stay clear of solid obstacles.

![Gameplay with traffic, coins and moving logs](docs/play.jpg)

**Play** starts a random course. **Daily Run** uses the UTC date as a shared seed. Today's record resets at midnight UTC. Best score includes both modes. Missions reset per run and pay two bonus coins each. Pause to check progress. Spend coins under Characters to unlock Pepper, Bluebell, Goldie and Mint. The birds have identical movement and hitboxes.

## Runtime and privacy

- Three.js r160 renders a rigged hen, instanced glTF models, environment reflections, wet roads and animated light effects. The chase camera uses perspective. Switch to overhead for an orthographic view. On slow frames the renderer steps down resolution, lighting and geometry detail. WebGL is required for 3.1.
- Simulation advances at 120 fixed steps per simulated second with a 100 ms catch-up cap. Collisions apply while grounded, including on landing. The route uses a bounded row cache and seeded 12-row sections.
- Web Audio synthesizes everything locally. Browser sound begins after interaction. Local storage key `cc3` holds progress and preferences. Clearing site data removes saves. Storage failures leave the current session playable.
- No analytics, external fonts, third-party requests or sign-in. See [Three.js MIT terms](THREE-LICENSE.txt) and [art credits](ART.md).
- Serve the directory over HTTPS with JavaScript MIME types for .mjs and .js, including sw.js. Allow the first online visit to finish installing the service worker. Reload the same root URL offline. A browser can evict offline data. Bump the cache version in sw.js when changing cached files and close older tabs to activate updates.
- GitHub Pages publishes main from the repository root at chickengpt.sala.company. Keep CNAME intact. The separate chicken.sala.company site remains independent. Browser saves are scoped to each hostname. Progress on the previous github.io address does not migrate to the new domain.

## Verification

Run `node tests.mjs` for deterministic simulation tests. For browser tests use Python with Playwright installed, then run the following in this directory.

```sh
python -m playwright install chromium webkit
python browser_test.py
WEBKIT=1 python browser_test.py
```

The browser suite starts its own local server. Set CHROME to override the Chromium executable. See [test results and remaining physical device checks](TESTING.md) and [release notes](CHANGELOG.md).
