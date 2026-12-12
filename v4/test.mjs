import { Run, events, at, lane, train, cast } from "./sim.mjs";
import assert from "node:assert/strict";
function advance(r, n) {
  for (let i = 0; i < n; i++) r.tick(1 / 120);
}
function hop(r, dx = 0, dy = 1, special = false) {
  r.move(dx, dy, special);
  advance(r, special ? 39 : 20);
}
for (let id = 0; id < cast.length; id++) {
  for (let seed = 0; seed < 100; seed++) {
    const r = new Run(seed, () => {}, { id });
    for (let i = 0; i < 5; i++) hop(r);
    assert.equal(r.score, 5);
    assert.equal(r.multi, 2);
    assert(r.coins >= 1);
    assert.deepEqual(lane(seed, 6), lane(seed, 6));
  }
}
const queued = new Run(12);
queued.move(0, 1);
queued.move(0, 1);
advance(queued, 40);
assert.equal(queued.score, 2);
hop(queued, 0, -1);
hop(queued);
assert.equal(queued.points, 2);
for (const id of [1, 6]) {
  const r = new Run(8, () => {}, { id });
  hop(r, 0, 1, true);
  assert.equal(r.y, r.power);
  assert(r.cool > 0);
  r.move(0, 1, true);
  assert(!r.jump);
}
for (const id of [3, 5, 7]) {
  const r = new Run(7, () => {}, { id }),
    cause = id === 5 ? "splash" : "crash";
  r.lose(cause);
  assert(!r.dead);
  r.lose(cause);
  assert.equal(r.dead, cause);
}
for (let seed = 0; seed < 7; seed++) {
  const r = new Run(seed, () => {}, { chaos: true });
  advance(r, 480);
  assert.equal(r.warning, events[seed]);
  advance(r, 245);
  assert.equal(r.fx, events[seed]);
}
const ice = new Run(15, () => {}, { stage: 6 });
ice.y = 13;
hop(ice);
advance(ice, 80);
assert.equal(ice.y, 15);
const swamp = new Run(16, () => {}, { stage: 2 });
swamp.y = 7;
const log = swamp.row(7);
swamp.x = log.items
  .map((i) => at(log, i, 0))
  .sort((x, y) => Math.abs(x) - Math.abs(y))[0];
swamp.sink = 1.65;
advance(swamp, 205);
assert.equal(swamp.dead, "splash");
const rail = lane(0, 10);
assert(train(rail, 1 - rail.phase).warning);
assert(train(rail, 2 - rail.phase).active);
// Search a timed sequence of legal moves. Only tick and move can advance the player.
function copy(r) {
  const { emit, ...state } = r;
  return Object.assign(Object.create(Run.prototype), structuredClone(state), {
    emit,
  });
}
function solve(r, budget) {
  if (r.won) return r;
  if (--budget.n < 0) return;
  for (let wait = 0; wait < 460; wait += 12) {
    const v = copy(r);
    advance(v, wait);
    if (v.ended || v.jump || v.y !== r.y) break;
    hop(v);
    if (!v.dead && v.y > r.y) {
      const result = solve(v, budget);
      if (result) return result;
    }
  }
}
for (let stage = 0; stage < 8; stage++) {
  const r = new Run(18812 + 173 * stage, () => {}, { stage });
  const finish = solve(r, { n: 600 });
  assert(finish?.won, "stage " + stage);
  console.log(
    "Stage",
    stage + 1,
    "cleared in",
    finish.age.toFixed(1),
    "seconds",
  );
}
console.log("Simulation checks passed");
