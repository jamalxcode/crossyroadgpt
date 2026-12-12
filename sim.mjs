export const zones = [
  "Clover Hills",
  "Maple Valley",
  "Frost Peak",
  "Cactus Creek",
];
export const mod = (a, b) => ((a % b) + b) % b;
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function lane(seed, n) {
  const rand = random((seed ^ Math.imul(n, 2654435761)) >>> 0);
  rand();
  rand();
  const level = Math.min(1, Math.max(0, n / 115)),
    zone = Math.max(0, Math.floor(n / 24)) % 4;
  const slot = mod(n, 12);
  // Every twelve rows form a district with safe landings between hazard groups.
  const layouts = [
    "..CC.LL.T.CC",
    "..LL.CC.T.L.",
    "..CC.T.LL.C.",
    "..T.CC.L.CC.",
    "..CC.LL.CCT.",
    "..CL.T.CC.L.",
  ];
  const block = Math.floor(n / 12);
  const pick = random(seed ^ Math.imul(block, 0x27d4eb2d));
  pick();
  const layout =
    block < 1 ? layouts[0] : layouts[Math.floor(pick() * (block >= 4 ? 6 : 4))];
  const type =
    n <= 1
      ? "grass"
      : { ".": "grass", C: "road", L: "river", T: "rail" }[layout[slot]];
  const river = type === "river",
    dir = (n + ((seed >>> 2) & 1)) % 2 ? 1 : -1;
  const speed =
    dir *
    (river
      ? 0.78 + rand() * 0.45 + level * 0.58
      : 1.25 + rand() * 0.9 + level * 1.85);
  const items = [],
    blocks = [];
  let gap = river ? 5 : 6 - level,
    wrap = gap * 6,
    phase = rand() * wrap;
  if (type === "road" || river)
    for (let k = 0; k < 6; k++) {
      const big = rand() < 0.31;
      items.push({
        offset: k * gap + phase + rand() * 0.48,
        len: river ? 3.62 - level * 0.76 + rand() * 0.39 : big ? 2.28 : 1.4,
        style: Math.floor(rand() * 5),
        big,
      });
    }
  if (type === "grass")
    for (let x = -5; x <= 5; x++) {
      if ((n > 0 || Math.abs(x) > 2) && Math.abs(x) > 1 && rand() < 0.24)
        blocks.push({ x, kind: Math.floor(rand() * 4) });
    }
  const egg = n > 0 && n % 12 === 1 ? (rand() < 0.5 ? -1 : 1) : null;
  const coin =
    egg === null && n > 0 && type !== "river" && rand() < 0.56
      ? Math.floor(rand() * 7) - 3
      : null;
  return {
    n,
    type,
    egg,
    zone,
    dir,
    speed,
    items,
    blocks,
    wrap,
    phase,
    period: 7.4 - level * 2,
    coin: blocks.some((b) => b.x === coin) ? 0 : coin,
  };
}
export function at(r, i, t) {
  return (
    mod(
      i.offset +
        r.speed * t +
        (r.type === "road" ? 0.36 * Math.sin(t * 1.4 + r.phase) : 0) +
        r.wrap / 2,
      r.wrap,
    ) -
    r.wrap / 2
  );
}
export function train(r, t) {
  const q = mod(t + r.phase, r.period);
  return {
    gate: Math.min(1, q / 0.9, Math.max(0, (4.7 - q) / 0.75)),
    warning: q < 1.65,
    active: q >= 1.65 && q < 3.95,
    x: r.dir * ((q - 1.65) * 13 - 14),
  };
}
export class Run {
  constructor(seed, emit = () => {}) {
    Object.assign(this, {
      seed,
      emit,
      x: 0,
      y: 0,
      h: 0,
      t: 0,
      score: 0,
      slow: 0,
      coins: 0,
      rides: 0,
      rails: 0,
      face: Math.PI,
      rows: new Map(),
    });
  }
  row(n) {
    if (!this.rows.has(n)) this.rows.set(n, lane(this.seed, n));
    return this.rows.get(n);
  }
  move(dx, dy) {
    if (this.dead) return;
    if (this.jump) {
      this.next = [dx, dy];
      return;
    }
    const y = this.y + dy,
      x = Math.round(this.x) + dx;
    if (
      Math.abs(x) > 5 ||
      y < Math.max(0, this.score - 4) ||
      this.row(y).blocks.some((b) => b.x === x)
    ) {
      this.emit("bump");
      return;
    }
    this.fromFace = this.face;
    this.face = Math.atan2(dx, -dy);
    this.jump = { x, y, a: this.x, b: this.y, time: 0 };
    this.emit("hop");
  }
  lose(reason) {
    this.dead = reason;
    this.emit(reason);
  }
  check(dt) {
    const r = this.row(this.y);
    if (r.type === "river") {
      this.x += r.speed * dt;
      if (Math.abs(this.x) > 5.6) return this.lose("drift");
      if (
        !r.items.some(
          (i) => Math.abs(this.x - at(r, i, this.t)) < i.len / 2 - 0.055,
        )
      )
        return this.lose("splash");
    }
    if (
      r.type === "road" &&
      r.items.some(
        (i) => Math.abs(this.x - at(r, i, this.t)) < i.len / 2 + 0.19,
      )
    )
      return this.lose("crash");
    if (r.type === "rail") {
      const tr = train(r, this.t);
      if (tr.active && Math.abs(tr.x - this.x) < 4.25)
        return this.lose("train");
    }
    if (r.egg !== null && Math.abs(this.x - r.egg) < 0.45) {
      r.egg = null;
      this.slow = 5;
      this.emit("egg");
    }
    if (r.coin !== null && Math.abs(r.coin - this.x) < 0.45) {
      r.coin = null;
      this.coins++;
      this.emit("coin");
    }
  }
  tick(dt) {
    if (this.dead) return;
    const elapsed = this.slow > 0 ? dt * 0.52 : dt;
    this.slow = Math.max(0, this.slow - dt);
    this.t += elapsed;
    const j = this.jump;
    if (!j) return this.check(elapsed);
    j.time += dt;
    const p = Math.min(1, j.time / 0.18);
    this.x = j.a + (j.x - j.a) * p;
    this.y = j.b + (j.y - j.b) * p;
    this.h = 0.72 * Math.sin(p * Math.PI);
    if (p < 1) return;
    this.jump = null;
    this.h = 0;
    this.x = j.x;
    this.y = j.y;
    this.check(0);
    if (this.dead) return;
    if (this.y > this.score) {
      this.score = this.y;
      const r = this.row(this.y);
      if (r.type === "river") this.rides++;
      if (r.type === "rail") this.rails++;
      this.rows.delete(this.y - 26);
      this.emit("point");
    }
    this.landed = this.t;
    this.emit("land");
    if (this.next) {
      const v = this.next;
      this.next = null;
      this.move(...v);
    }
  }
}
