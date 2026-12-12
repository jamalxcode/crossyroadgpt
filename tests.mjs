import assert from "node:assert/strict";
import { Run, train, lane, at } from "./sim.mjs";
import { performance } from "node:perf_hooks";
const step = (r, n = 22) => {
  while (n--) r.tick(1 / 120);
};
const go = (r, x = 0, y = 1) => {
  r.move(x, y);
  step(r);
};
for (let seed = 0; seed < 100; seed++) {
  const r = new Run(seed);
  for (let n = 0; n < 240; n++) {
    const l = r.row(n);
    assert.deepEqual(l, lane(seed, n));
    assert(l.blocks.every((b) => Math.abs(b.x) > 1 && b.x !== l.coin));
    for (const i of l.items)
      if (l.type === "road") {
        const dx = at(l, i, 1.001) - at(l, i, 1);
        assert(Math.abs(dx) < 0.005 || Math.abs(dx) > l.wrap - 0.005);
      } else
        assert(
          Math.abs(at(l, i, 1) - at(l, i, 1 + l.wrap / Math.abs(l.speed))) <
            1e-8,
        );
  }
}
let r = new Run(321);
r.move(0, 1);
r.move(1, 0);
step(r, 44);
assert.deepEqual([r.x, r.y, r.score], [1, 1, 1]);
go(r, 0, -1);
go(r);
assert.equal(r.score, 1);
r.row(1).blocks.push({ x: 2 });
go(r, 1, 0);
assert.equal(r.x, 1);
r.row(1).coin = 1;
step(r);
assert.equal(r.coins, 1);
for (let n of [2, 5, 8]) {
  r = new Run(42);
  r.y = n;
  const l = r.row(n);
  if (n === 8) {
    l.phase = 1;
    assert(train(l, 0).warning);
    step(r, 12);
    assert(!r.dead);
    step(r, 200);
  } else if (n === 2) {
    r.x = at(l, l.items[0], 0);
    step(r);
  } else {
    r.x = at(
      l,
      l.items.find((i) => Math.abs(at(l, i, 0)) < 4),
      0,
    );
    const old = r.x;
    step(r, 60);
    assert(!r.dead);
    assert(Math.abs(r.x - old - l.speed * 0.5) < 1e-6);
    l.items = [];
    step(r);
  }
  assert.equal(r.dead, { 2: "crash", 5: "splash", 8: "train" }[n]);
}
r = new Run(7);
r.y = 6;
r.x = 5.599 * Math.sign(r.row(6).speed);
step(r);
assert.equal(r.dead, "drift");
r = new Run(3);
r.dead = "crash";
go(r);
assert(!r.t);
console.log(
  "24,000 generated lanes, hop buffer, collision, drift, scoring and pickup checks passed",
);
const start = performance.now();
r = new Run(5);
for (let i = 0; i < 1e6; i++) {
  r.y = i % 10;
  r.dead = null;
  r.x = 0;
  r.tick(1 / 120);
}
console.log("1M hazard ticks in", Math.round(performance.now() - start), "ms");
r = new Run(9);
r.y = 13;
r.x = r.row(13).egg;
step(r, 1);
assert.equal(r.slow, 5);
const t = r.t;
step(r, 120);
assert(Math.abs(r.t - t - 0.52) < 1e-6);
step(r, 500);
assert.equal(r.slow, 0);
assert.equal(r.row(13).egg, null);
for (const seed of [1, 42, 20261212, 20261213]) {
  // Search departure times from safe grass. Simulate each jump and each landing.
  r = new Run(seed);
  let attempts = 0;
  while (r.score < 120) {
    let accepted = false;
    for (let attempt = 0; attempt < 360; attempt++) {
      const probe = new Run(seed);
      Object.assign(probe, {
        x: r.x,
        y: r.y,
        t: r.t,
        score: r.score,
        rides: r.rides,
        rails: r.rails,
      });
      do {
        go(probe);
      } while (!probe.dead && probe.row(probe.y).type !== "grass");
      attempts++;
      if (!probe.dead) {
        r = probe;
        accepted = true;
        break;
      }
      step(r, 6);
    }
    assert(accepted, "No center route found from " + r.score + " for " + seed);
  }
  assert(r.rails >= 10 && r.rides >= 10);
  console.log(
    "120 rows crossed with seed",
    seed,
    "in",
    attempts,
    "departure probes",
  );
}
