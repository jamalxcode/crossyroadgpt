# Changelog

## 4.0.5 · 12 December 2026

- Use the official asynchronous GoatCounter script for hostname-prefixed page views. Limit the local module to paced gameplay events to avoid duplicate page views.

## 4.0.4 · 12 December 2026

- Serialize gameplay events and pace delivery to reduce rate limiting on short runs.

## 4.0.3 · 12 December 2026

- Replaced the external tracking script with a local, optional GoatCounter module for version 4. Added hostname-prefixed gameplay events, grouped results, opt-out checks and offline tests.

## 4.0.2 · 12 December 2026

- Include the hostname in GoatCounter page paths so the shared Sala dashboard distinguishes the game from other homepages. Refresh cached game pages on upgrade.

## 4.0.1 · Coastal Chaos · 2026-12-12

- Promoted version 4 to the homepage and added GoatCounter page views. Existing /v4/ saves and bookmarks still work.
- Preserved Sunset Keys at /v3.html and version 2 at /v2/. See the [gameplay changes](v4/CHANGELOG.md).

## 3.1.0 • Sunset Keys • 2026-12-12

- Set up the independent GitHub Pages preview on chickengpt.sala.company with enforced HTTPS.
- Added an original tropical sunset backdrop and typography, a moving 3D hen with idle and walking animation, and a perspective chase camera with overhead toggle.
- Swapped geometric traffic for six textured vehicle models, with pools of headlight and taillight glow and pulsing patrol lights. Added photo-based surfaces and moving water normals.
- Built palm trees, a diesel freight train and river logs in Blender. Added roadside lamps, hydrants and shrubs.
- Added view culling, adaptive geometry detail and complete offline asset caching. The 3.0 game rules, save key, coin prices and UTC seeds remain intact.

## 3.0.0 • 2026-12-12

- Rebuilt the game with real WebGL depth, instanced 3D geometry, dynamic shadows, two cameras and animated birds.
- Added six course patterns, variable-speed lanes, long trucks, drifting logs, flashers, railway bells and moving gates. Traffic gets faster, log landings tighten and train intervals shrink.
- Added seasonal landscapes, tree and rock obstacles, hay bales, cacti, collectible slow-motion eggs and landing particles.
- Added four unlockable birds alongside Sunny, four repeatable missions and four persistent achievements.
- Added synthesized arcade cues, camera and sound preferences, a responsive title screen, adaptive rendering and offline caching.
- Retained arcade and UTC daily modes, touch and keyboard controls and a separate playable copy of 2.0.
- Added simulation and browser regression tests, licensing information, setup instructions and screenshots.

## 2.0

Original single-file Canvas game, unchanged at v2/index.html. Git blob `11b70baaa85cd7d40e4a1c1386390d3226d915fe`.
