// The simulation owns every timing decision. Renderers consume the same lane positions.
export const worlds = [
  ["Sunset Keys", "Cruise the beach boulevard", "..C..CC.L.T.", "#ffa04c"],
  ["Neon City", "Dodge fast cabs in the rain", "..CC.T.CCC..", "#fa45ac"],
  [
    "Everglades",
    "Leave sinking logs before they submerge",
    "..LL.C.LL.L.",
    "#91ef91",
  ],
  ["Skyport", "Watch the runway signals", "..T.CC.T.CC.", "#80caff"],
  [
    "Port Aurora",
    "Beat the freight trains and trucks",
    "..CT.C.T.CC.",
    "#ef784e",
  ],
  [
    "Red Canyon",
    "Read the traffic through blowing sand",
    "..CC.CCC.T..",
    "#ffcc63",
  ],
  [
    "Glacier Pass",
    "Brake on ice by moving sideways",
    "..IC.L.IC.T.",
    "#bcefff",
  ],
  [
    "Paradise Island",
    "Ride the tide between speedboats",
    "..LL.CL.LL..",
    "#22e3db",
  ],
];
export const zones = worlds.map((w) => w[0]);
export const cast = [
  ["Sunny", "The original. Start with a bonus coin.", 0, "#ffffff"],
  ["Ninja", "Power jumps two rows. Recharges every 8 rows.", 6, "#55446f"],
  ["Disco", "Every pickup pays double.", 12, "#ff71e5"],
  ["Robo", "Absorbs one vehicle or train collision.", 16, "#83dafe"],
  ["Goldie", "Pulls in coins up to two tiles away.", 21, "#ffca29"],
  ["Captain", "Survives one fall into water.", 25, "#a17552"],
  ["Comet", "Power flies three rows. Recharges every 12 rows.", 32, "#5fa2ff"],
  ["Zombie", "One extra life on any course.", 40, "#8cdb61"],
  ["Boss", "Earns an extra coin every five rows.", 45, "#b391bf"],
  ["Pip", "Smaller hitbox and easier log landings.", 55, "#ffeb76"],
];
export const events = [
  "Rush hour",
  "Police pursuit",
  "Gold rush",
  "Blackout",
  "Flock frenzy",
  "Flash flood",
  "UFO flyover",
];
export const mod = (a, b) => ((a % b) + b) % b;
export function random(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function lane(seed, n, stage = -1, chaos = false) {
  const rand = random(seed ^ Math.imul(n + 13, 0x9e3779b1));
  rand();
  rand();
  const zone = stage >= 0 ? stage : Math.max(0, Math.floor(n / 24)) % 8;
  const level = Math.min(
    1,
    Math.max(0, (n + Math.max(stage, 0) * 10 - 5) / 100) + (chaos ? 0.28 : 0),
  );
  const slot = mod(n, 12);
  let code = worlds[zone][2][slot];
  if (n <= 0) code = n === -2 || n === -3 ? "C" : ".";
  else if (n <= 5) code = n === 3 ? "C" : ".";
  else if (n >= 12 && slot === 1 && rand() < 0.48)
    code = rand() < 0.5 ? "C" : "L";
  else if (n > 100 && slot === 9 && code === "." && rand() < 0.6) code = "C";
  const type = { C: "road", L: "river", T: "rail", I: "ice" }[code] || "grass";
  const dir = (n + (seed >>> 3)) % 2 ? 1 : -1;
  const speed =
    dir *
    (type === "river"
      ? 0.81 + rand() * 0.36 + level * 0.55
      : 1.22 + rand() * 0.54 + level * 1.92 + (zone === 1 ? 0.55 : 0));
  const r = {
    type,
    zone,
    n,
    dir,
    speed,
    items: [],
    blocks: [],
    phase: rand() * 6,
    period: 7.6 - level * 2,
    coin: null,
    egg: null,
  };
  if (type === "grass") {
    for (let x = -5; x <= 5; x++)
      if (Math.abs(x) > 1 && rand() < 0.205)
        r.blocks.push({ x, kind: Math.floor(rand() * 4) });
  }
  if (type === "road" || type === "river") {
    const river = type === "river",
      gap = n === 3 ? 6.9 : river ? 5.1 : 6.6 - level * 1.42;
    const phase = n === 3 ? -dir * 3.5 : rand() * gap;
    r.wrap = 6 * gap;
    for (let i = 0; i < 6; i++) {
      const big = n > 5 && rand() < (zone === 4 ? 0.68 : 0.24);
      r.items.push({
        offset: i * gap + phase + (n === 3 ? 0 : rand() * 0.32),
        len: river ? 3.94 - level * 0.76 : big ? 2.28 : 1.42,
        style: zone === 1 && i % 2 ? 2 : Math.floor(rand() * 4),
        big,
      });
    }
  }
  if (n === 1) r.coin = 0;
  else if (n > 0 && slot === 4 && type === "grass")
    r.egg = rand() < 0.5 ? -1 : 1;
  else if (n > 2 && type !== "river" && rand() < 0.62) {
    const x = ~~(rand() * 7) - 3;
    r.coin = r.blocks.some((b) => b.x === x) ? 0 : x;
  }
  return r;
}
export function at(r, i, t) {
  const clock = r.n === 3 ? Math.max(0, t - 2.1) : t;
  const drift =
    r.type === "road" && r.n !== 3 ? 0.33 * Math.sin(t * 1.4 + r.phase) : 0;
  return (
    mod(i.offset + r.speed * clock + drift + r.wrap / 2, r.wrap) - r.wrap / 2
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
export function clearance(r, x, t) {
  if (r.type === "road")
    return Math.min(
      ...r.items.map((i) => Math.abs(x - at(r, i, t)) - i.len / 2),
    );
  if (r.type === "rail") {
    const a = train(r, t);
    return a.active ? Math.abs(x - a.x) - 4.04 : 99;
  }
  if (r.type === "river")
    return Math.max(
      ...r.items.map((i) => i.len / 2 - Math.abs(x - at(r, i, t))),
    );
  return 99;
}
export class Run {
  constructor(seed, emit = () => {}, opt = {}) {
    const { stage = -1, id = 0, chaos = false } = opt;
    Object.assign(this, {
      seed: seed >>> 0,
      emit,
      stage,
      id,
      chaos,
      x: 0,
      y: 0,
      h: 0,
      t: 0,
      age: 0,
      score: 0,
      points: 0,
      coins: 0,
      slow: 0,
      chain: 0,
      multi: 1,
      near: 0,
      rides: 0,
      rails: 0,
      face: Math.PI,
      rows: new Map(),
      last: -10,
      checkpoint: [0, 0],
      save: [3, 5, 7].includes(id),
      cool: 0,
      grace: 0,
      sink: 0,
      slip: 0,
      fx: "",
      warning: "",
      eventNo: 0,
      rate: 1,
      history: [],
      nextEvent: chaos ? 6 : 33 + (seed % 22),
    });
  }
  row(n) {
    if (!this.rows.has(n))
      this.rows.set(n, lane(this.seed, n, this.stage, this.chaos));
    return this.rows.get(n);
  }
  get zone() {
    return this.row(Math.round(this.y)).zone;
  }
  get power() {
    return this.id === 1 ? 2 : this.id === 6 ? 3 : 0;
  }
  get ended() {
    return !!(this.dead || this.won);
  }
  safe(r, x, t) {
    return (
      clearance(r, x, t) >
      (r.type === "river"
        ? this.id === 9
          ? -0.03
          : 0.028
        : this.id === 9
          ? 0.08
          : 0.17)
    );
  }
  target(dx, dy, special = false) {
    const y = this.y + dy * (special ? this.power : 1),
      x = Math.round(this.x) + dx;
    return {
      x,
      y,
      blocked:
        Math.abs(x) > 5 ||
        y < Math.max(0, this.score - 4) ||
        this.row(y).blocks.some((b) => b.x === x),
    };
  }
  move(dx, dy, special = false) {
    if (this.ended || (special && (!this.power || this.cool > 0))) return;
    if (this.jump) {
      this.next = [dx, dy, special];
      return;
    }
    const { x, y, blocked } = this.target(dx, dy, special);
    if (blocked) {
      this.emit("bump");
      return;
    }
    if (special) this.cool = this.id === 1 ? 8 : 12;
    this.slip = 0;
    this.fromFace = this.face;
    this.face = Math.atan2(dx, -dy);
    this.jump = {
      a: this.x,
      b: this.y,
      x,
      y,
      time: 0,
      dur: special ? 0.32 : 0.16,
      special,
    };
    this.emit("hop");
  }
  lose(reason) {
    const wet = ["drift", "splash"].includes(reason);
    if (
      this.save &&
      (this.id === 7 || (this.id === 3 && !wet) || (this.id === 5 && wet))
    ) {
      this.save = false;
      this.grace = this.age + 0.65;
      [this.x, this.y] = this.checkpoint;
      this.next = null;
      this.slip = 0;
      this.multi = 1;
      this.chain = 0;
      this.last = -10;
      this.sink = 0;
      this.emit("saved");
      return true;
    }
    this.dead = reason;
    this.emit(reason);
    return true;
  }
  pickup(r) {
    if (r.egg !== null && Math.abs(this.x - r.egg) < 0.42) {
      r.egg = null;
      this.slow = 5;
      this.emit("egg");
    }
    if (
      r.coin !== null &&
      Math.abs(this.x - r.coin) < (this.id === 4 ? 2.45 : 0.45)
    ) {
      r.coin = null;
      this.coins += this.id === 2 ? 2 : 1;
      this.emit("coin");
    }
  }
  check(dt) {
    const r = this.row(this.y);
    if (r.type === "river") {
      this.x += r.speed * dt;
      if (Math.abs(this.x) > 5.55) return this.lose("drift");
      if (
        !this.safe(r, this.x, this.t) ||
        (r.zone === 2 && this.age > this.sink)
      )
        return this.lose("splash");
    }
    if (
      (r.type === "road" || r.type === "rail") &&
      !this.safe(r, this.x, this.t)
    )
      return this.lose(r.type === "rail" ? "train" : "crash");
    this.pickup(r);
  }
  reward(j) {
    const r = this.row(this.y);
    if (r.type === "grass") this.checkpoint = [this.x, this.y];
    if (this.y <= this.score) return;
    this.cool = Math.max(0, this.cool - (this.y - this.score));
    this.score = this.y;
    this.chain = this.age - this.last < 0.68 ? this.chain + 1 : 1;
    this.last = this.age;
    this.multi = this.chain >= 10 ? 3 : this.chain >= 5 ? 2 : 1;
    let extra = 0,
      label = "";
    const d = clearance(r, this.x, this.t);
    if (r.type === "road" && d < 0.53) {
      const gaps = r.items.map((i) => at(r, i, this.t) - this.x);
      const close =
        gaps.some((v) => v < 0 && v > -4.75) &&
        gaps.some((v) => v > 0 && v < 4.75);
      extra = close ? 10 : 5;
      label = close ? "Thread the gap" : "Near miss";
      this.near++;
    }
    if (r.type === "rail") {
      this.rails++;
      if (d < 2.3) {
        extra = 15;
        label = "Last second";
        this.near++;
      }
    }
    if (r.type === "river") {
      this.rides++;
      if (this.row(this.y - 1).type !== "river") this.perfect = true;
      this.perfect &&= d > 0.56;
    }
    if (
      this.row(j.b).type === "river" &&
      r.type === "grass" &&
      this.perfect &&
      !j.special
    ) {
      extra = 20;
      label = "Perfect crossing";
      this.perfect = false;
    }
    if (this.id === 8 && this.y % 5 === 0) this.coins++;
    if (this.id === 0 && this.y === 1) this.coins++;
    this.points += (1 + extra) * this.multi;
    if (!label && [5, 10].includes(this.chain)) label = this.multi + "× streak";
    if (label) {
      this.bonus = label + (extra ? " +" + extra * this.multi : "");
      this.emit("skill");
    }
    for (const n of this.rows.keys())
      if (n < this.score - 28) this.rows.delete(n);
    this.emit("point");
    if (this.stage >= 0 && this.y >= 24) {
      this.won = true;
      this.emit("clear");
    }
  }
  schedule() {
    const delta = this.nextEvent - this.age;
    const key = events[((this.seed % 7) + this.eventNo * 3) % 7];
    this.warning = delta > 0 && delta <= 2.5 ? key : "";
    if (delta <= 0) {
      this.fx = key;
      this.until = this.age + (this.chaos ? 6 : 10);
      this.eventNo++;
      this.nextEvent =
        this.age +
        (this.chaos ? 11 : 30 + ((this.seed + this.eventNo * 13) % 30));
      // Change only upcoming rows, never the surface under a player or an airborne destination.
      for (let n = this.score + 4; n <= this.score + 11; n++) {
        const r = this.row(n);
        if (this.stage >= 0 && n >= 24) break;
        if (key === "Gold rush" && r.type !== "river") {
          r.coin = 0;
          r.egg = null;
        }
        if (key === "Police pursuit" && r.type === "road")
          r.items.forEach((i, k) => {
            i.style = k % 2 ? 4 : 0;
            i.big = false;
            i.len = 1.42;
          });
        if (key === "Flash flood" && n === this.score + 5) {
          const flood = lane(this.seed, 7, 2, false);
          Object.assign(r, flood, {
            n,
            zone: r.zone,
            type: "river",
            coin: null,
            egg: null,
            blocks: [],
          });
        }
      }
      this.emit("event");
    }
    if (this.age >= this.until) this.fx = "";
  }
  tick(dt) {
    if (this.ended) return;
    this.age += dt;
    this.schedule();
    const fast = this.fx === "Rush hour" || this.fx === "Police pursuit";
    this.rate += ((fast ? 1.32 : 1) - this.rate) * dt * 3;
    const elapsed = dt * (this.slow > 0 ? 0.52 : 1) * this.rate;
    this.slow = Math.max(0, this.slow - dt);
    this.t += elapsed;
    if (this.age - this.last > 0.68) this.multi = 1;
    const j = this.jump;
    if (!j) {
      if (this.slip && this.age > this.slip) {
        this.slip = 0;
        this.move(0, 1);
        return;
      }
      this.check(elapsed);
      return;
    }
    j.time += dt;
    const u = Math.min(1, j.time / j.dur);
    this.x = j.a + (j.x - j.a) * u;
    this.y = j.b + (j.y - j.b) * u;
    this.h = (j.special ? 1.3 : 0.65) * Math.sin(Math.PI * u);
    if (u < 1) return;
    this.x = j.x;
    this.y = j.y;
    this.h = 0;
    this.jump = null;
    this.sink = this.age + 1.65;
    if (this.check(0)) return;
    if (this.row(this.y).type === "ice" && j.y > j.b)
      this.slip = this.age + 0.47;
    this.history.push([Math.round(this.age * 100), this.x, this.y]);
    if (this.history.length > 2400) this.history.shift();
    this.landed = this.t;
    this.emit("land");
    this.reward(j);
    if (this.next && !this.ended) {
      const v = this.next;
      this.next = null;
      this.move(...v);
    }
  }
}
