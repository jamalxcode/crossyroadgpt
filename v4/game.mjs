import { Run, zones, train, worlds, cast, mod } from "./sim.mjs";
import { play, enable, track } from "./sound.mjs";
const $ = (id) => document.getElementById(id);
const art = {
  gear: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path stroke-width="3" d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  cup: '<path fill="#ff9d09" d="M6 5H1q0 9 8 9m9-9h5q0 9-8 9M11 14v5H7v3h10v-3h-4v-5"/><path fill="#ffce25" d="M5 2h14q0 14-7 14T5 2Z"/><path stroke="white" d="m9 5 .4 4"/>',
  coin: '<circle cx="12" cy="12" r="10.5" fill="#ffab10"/><circle cx="12" cy="12" r="7.6" fill="#ffda26" stroke="#ed8507"/><path d="M12 8v8" stroke="#d98100" stroke-width="3"/>',
  play: '<path fill="white" d="M5 4Q5 1 8 3l13 8q2 1 0 3L8 22q-3 1-3-2Z"/>',
  day: '<rect x="2" y="4" width="20" height="18" rx="4" fill="#fff"/><path fill="#ff5345" d="M2 10V7q0-3 3-3h14q3 0 3 3v3Z"/><path d="M7 2v4m10-4v4m-9 9 3 3 5-5"/>',
  star: '<path fill="#ffca1e" d="m12 1 3.4 7 7.6 1-5.6 5.5 1.4 7.6-6.8-3.6-6.8 3.6 1.4-7.6L1 9l7.6-1Z"/>',
  bird: '<path fill="#f34b31" d="M7 8Q3 2 9 3q3-5 5 1 6-3 4 5Z"/><path fill="white" d="M2 16a10 10 0 0 1 20 0q0 6-10 6T2 16Z"/><path d="M7 13v1m10-1v1"/><path fill="orange" d="m9 16 3-2 3 2-3 3Z"/>',
  left: '<path stroke-width="4" d="m15 5-7 7 7 7"/>',
  right: '<path stroke-width="4" d="m9 5 7 7-7 7"/>',
  sound:
    '<path fill="currentColor" d="M2 9h4l6-6v18l-6-6H2Z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path fill="currentColor" d="M2 9h4l6-6v18l-6-6H2Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  camera:
    '<rect x="1" y="5" width="14" height="14" rx="3"/><path d="m15 10 7-4v12l-7-4Z"/>',
  pause: '<path stroke-width="5" d="M7 5v14m10-14v14"/>',
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
  art[k] +
  "</svg>";
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
import * as fast from "./fast.mjs";
const data = {
  cash: 0,
  best: 0,
  rows: 0,
  near: 0,
  rides: 0,
  rails: 0,
  xp: {},
  records: {},
  unlocked: [0],
  id: 0,
  stage: 0,
  awards: [],
  sound: true,
  music: true,
  pad: false,
  guide: true,
  ghost: true,
  quality: "Auto",
  top: false,
};
let persistent = true;
try {
  Object.assign(data, JSON.parse(localStorage.cc4 || "{}"));
} catch {
  persistent = false;
}
const dialog = document.querySelector("dialog");
let run,
  mode = "classic",
  config,
  playing = false,
  paused = false,
  started = false,
  death = 0,
  ghost,
  index,
  scene,
  loading,
  slow = false,
  frames = [],
  lastTime,
  acc = 0,
  duel,
  notice = "",
  until = 0;
const modes = ["classic", "adventure", "chaos"];
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const set = (id, v) => {
  if ($(id).textContent !== String(v)) $(id).textContent = v;
};
function save() {
  try {
    localStorage.cc4 = JSON.stringify(data);
  } catch {
    persistent = false;
  }
  totals();
}
function totals() {
  set("best", data.best);
  set("cash", data.cash + (playing && !run.ended ? run.coins : 0));
  $("audio").innerHTML = icon(data.sound ? "sound" : "mute");
}
function popup(title, html, buttons = {}) {
  $("panel").innerHTML = "<h2>" + title + "</h2>" + html;
  for (const [k, fn] of Object.entries(buttons)) $(k).onclick = fn;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const btn = (id, title, cls = "primary", off = false) =>
  '<button class="' +
  cls +
  '" id="' +
  id +
  '" ' +
  (off ? "disabled" : "") +
  ">" +
  title +
  "</button>";
const row = (id, title, note, off = false) =>
  btn(id, title + "<small>" + note + "</small>", "row", off);
function close() {
  if (run?.ended) return home();
  dialog.close();
  paused = false;
  lastTime = performance.now();
}
$("close").onclick = close;
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
function home() {
  touch = null;
  playing = paused = false;
  run = null;
  duel = null;
  dialog.close();
  document.body.classList.remove("playing");
  $("hud").hidden = $("pause").hidden = $("camera").hidden = true;
  $("home").hidden = false;
  totals();
}
function prepare() {
  if (
    loading ||
    data.quality === "Performance" ||
    (slow && data.quality === "Auto")
  )
    return;
  if (data.quality === "Auto") {
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    const ext = probe.getExtension("WEBGL_debug_renderer_info");
    const software =
      ext &&
      /swiftshader|llvmpipe|software/i.test(
        probe.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      );
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    if (software) {
      slow = true;
      return;
    }
  }
  loading = true;
  if (!window.WebGL2RenderingContext) return;
  import("./scene.mjs")
    .then((m) => {
      scene = m;
      scene.quality(data.quality);
    })
    .catch((e) => console.warn("Using performance graphics", e));
}
$("world").onwebglcontextlost = () => {
  scene = null;
};
function settings() {
  let html = "",
    buttons = {};
  const opts = {
    quality: ["Graphics", ["Auto", "Performance", "Balanced", "Cinematic"]],
    music: ["Music"],
    pad: ["Direction buttons"],
    guide: ["Landing guide"],
    ghost: ["Best run ghost"],
  };
  for (const [key, [label, list]] of Object.entries(opts)) {
    html += row(
      key + "Opt",
      label,
      list ? data[key] : data[key] ? "On" : "Off",
    );
    buttons[key + "Opt"] = () => {
      data[key] = list
        ? list[(list.indexOf(data[key]) + 1) % list.length]
        : !data[key];
      if (key === "quality") {
        slow = false;
        frames = [];
        prepare();
        scene?.quality(data.quality);
      }
      save();
      settings();
    };
  }
  popup(
    "Settings",
    html +
      "<p>Tap to hop. Swipe or use arrow keys to move. C switches camera, P pauses and Space uses a power. Cyan predicts a safe landing. A red cross means danger.</p><p>" +
      (persistent
        ? "Progress saves on this device."
        : "Storage unavailable. Progress lasts this session.") +
      "</p>" +
      btn("done", "Done"),
    { ...buttons, done: close },
  );
}
$("settings").onclick = settings;
$("audio").onclick = () => {
  data.sound = !data.sound;
  enable(data.sound);
  play("coin");
  save();
};
function garage(i = data.id) {
  const [name, desc, cost, color] = cast[i],
    owned = data.unlocked.includes(i);
  popup(
    "Garage",
    '<div class="line">' +
      btn("prev", icon("left"), "") +
      '<strong style="color:' +
      color +
      '">' +
      name +
      " · " +
      (i + 1) +
      "/10</strong>" +
      btn("next", icon("right"), "") +
      '</div><canvas id="portrait" width="400" height="300"></canvas><p>' +
      desc +
      "</p><p>Level " +
      (1 + Math.floor((data.xp[i] || 0) / 50)) +
      " · " +
      data.cash +
      " coins</p>" +
      btn(
        "pick",
        owned
          ? data.id === i
            ? "Selected"
            : "Select"
          : "Unlock · " + cost + " coins",
        "primary",
        !owned && data.cash < cost,
      ),
    {
      prev: () => garage(mod(i - 1, 10)),
      next: () => garage((i + 1) % 10),
      pick: () => {
        if (!owned) {
          data.cash -= cost;
          data.unlocked.push(i);
          play("coin");
        }
        data.id = i;
        save();
        close();
      },
    },
  );
  fast.portrait(i);
}
$("garage").onclick = () => garage();
const missions = () => [
  ["First flight", data.rows, 10],
  ["Close calls", data.near, 3],
  ["Log rider", data.rides, 8],
  ["Express lane", data.rails, 5],
  ["High roller", data.best, 100],
  ["Island hopper", data.stage, 8],
];
$("goals").onclick = () =>
  popup(
    "Missions",
    "<p>Each achievement pays 5 coins.</p>" +
      missions()
        .map(
          ([name, val, n]) =>
            '<div class="row">' +
            name +
            "<small>" +
            (val >= n ? "Earned" : val + " / " + n) +
            "</small></div>",
        )
        .join("") +
      "<p>" +
      data.rows +
      " lifetime rows · " +
      data.unlocked.length +
      " chickens</p>",
  );
const tasks = [
  "Collect 3 coins",
  "Score 40 points",
  "Ride 4 logs",
  "Beat 3 trains",
  "Beat 3 trains",
  "Earn a near miss",
  "Collect 4 coins",
  "Ride 6 logs",
];
const star = (r) =>
  [
    r.coins >= 3,
    r.points >= 40,
    r.rides >= 4,
    r.rails >= 3,
    r.rails >= 3,
    r.near >= 1,
    r.coins >= 4,
    r.rides >= 6,
  ][r.stage];
function routes() {
  const buttons = {};
  let html =
    "<p>Reach row 24 to advance. Earn a medal for each optional objective.</p>";
  worlds.forEach(([name, desc], i) => {
    const key = "map" + i;
    html += row(
      key,
      i + 1 + ". " + name + "<br><small>" + tasks[i] + "</small>",
      i > data.stage
        ? "Locked"
        : data.records[key]?.star
          ? "Medal"
          : i < data.stage
            ? "Cleared"
            : "Play",
      i > data.stage,
    );
    buttons[key] = () => start({ seed: 18812 + 173 * i, stage: i, key });
  });
  popup("Adventure", html, buttons);
}
function challenges() {
  const day = Math.floor(Date.now() / 86400000),
    week = Math.floor((day + 3) / 7);
  const daily = () => start({ seed: day * 7919, key: "daily", id: 0 }),
    weekly = () =>
      start({ seed: week * 323, key: "weekly", chaos: true, id: 0 });
  const record = (key, seed) =>
    data.records[key]?.seed === seed ? data.records[key].points : 0;
  popup(
    "Challenges",
    row("daily", "Daily sprint", "Best " + record("daily", day * 7919)) +
      row("weekly", "Weekly chaos", "Best " + record("weekly", week * 323)) +
      row("pass", "Pass the phone", "2 players") +
      row("race", "Race your best", "Classic", !data.records.classic) +
      '<p>Daily and weekly routes change at midnight UTC. Both players use Sunny in a duel.</p><input id="code" placeholder="Course code" aria-label="Course code" maxlength="7">' +
      btn("join", "Play code"),
    {
      daily,
      weekly,
      pass: () => {
        duel = [];
        start({ seed: seed(), id: 0, key: "duel" });
      },
      race: () => start({ seed: data.records.classic.seed, key: "classic" }),
      join: () => {
        const v = $("code").value.trim();
        if (/^[a-z0-9]{1,7}$/i.test(v) && parseInt(v, 36) <= 4294967295)
          start({ seed: parseInt(v, 36), key: "code", id: 0 });
        else $("code").placeholder = "Use 1 to 7 letters or digits";
      },
    },
  );
}
$("more").onclick = challenges;
for (const name of modes)
  $(name).onclick = () => {
    mode = name;
    for (const key of modes) $(key).classList.toggle("active", mode === key);
    set(
      "call",
      mode === "classic"
        ? "Play"
        : mode === "adventure"
          ? "Choose route"
          : "Play chaos",
    );
  };
$("start").onclick = () =>
  mode === "adventure"
    ? routes()
    : start({ seed: seed(), chaos: mode === "chaos", key: mode });
function start(opt) {
  config = opt;
  dialog.close();
  enable(data.sound);
  play("start");
  run = new Run(opt.seed, signal, { id: data.id, ...opt });
  const rec = data.records[opt.key];
  ghost =
    data.ghost && rec?.seed === opt.seed && (!duel || duel.length === 0)
      ? rec.history
      : null;
  index = -1;
  death = acc = until = 0;
  playing = true;
  paused = started = false;
  lastTime = performance.now();
  $("home").hidden = true;
  $("hud").hidden = $("camera").hidden = $("pause").hidden = false;
  $("pad").hidden = !data.pad;
  $("power").hidden = !run.power;
  document.body.classList.add("playing");
  prepare();
  update();
  totals();
}
function praise(text) {
  notice = text;
  until = run.age + 1.15;
}
function signal(k) {
  if (k === "hop" && !run.hasHopped) {
    run.hasHopped = true;
    window.dispatchEvent(
      new CustomEvent("cc:start", {
        detail: {
          key: config.key,
          character: cast[run.id][0],
          stage: run.stage,
        },
      }),
    );
  }
  if (
    [
      "coin",
      "egg",
      "win",
      "start",
      "hop",
      "land",
      "bump",
      "crash",
      "splash",
      "train",
      "drift",
      "saved",
      "skill",
      "event",
      "clear",
    ].includes(k)
  )
    play(
      {
        egg: "coin",
        skill: "coin",
        event: "bell",
        clear: "win",
        saved: "start",
      }[k] || k,
    );
  if (k === "egg") praise("Slow motion");
  if (k === "skill") praise(run.bonus);
  if (k === "saved") praise("Second chance!");
  if (k === "bump") praise("Path blocked");
  if (k === "event") praise(run.fx);
  if (k === "point" || k === "coin") set("cash", data.cash + run.coins);
  if (run.ended) bank();
}
function bank() {
  const r = run,
    key = config.key,
    rec = data.records[key];
  r.record =
    !rec ||
    r.points > rec.points ||
    (["daily", "weekly", "code"].includes(key) && rec.seed !== r.seed);
  if (r.record)
    data.records[key] = {
      points: r.points,
      seed: r.seed,
      history: r.history,
      star: rec?.star,
    };
  if (r.won) {
    data.stage = Math.max(data.stage, r.stage + 1);
    if (star(r)) data.records[key].star = true;
  }
  if (duel) duel.push(r.points);
  data.best = Math.max(r.points, data.best);
  data.cash += r.coins;
  data.xp[r.id] = (data.xp[r.id] || 0) + r.score;
  data.rows += r.score;
  for (const k of ["near", "rides", "rails"]) data[k] += r[k];
  r.reward = [];
  for (const [name, val, n] of missions())
    if (val >= n && !data.awards.includes(name)) {
      data.cash += 5;
      r.reward.push(name);
      data.awards.push(name);
    }
  save();
  window.dispatchEvent(
    new CustomEvent("cc:finish", {
      detail: {
        dead: r.dead,
        won: r.won,
        stage: r.stage,
        score: r.score,
        points: r.points,
        reward: r.reward,
      },
    }),
  );
}
function result() {
  const r = run;
  let title = r.won
    ? r.stage === 7
      ? "Paradise found"
      : "Route clear"
    : {
        crash: "Road omelette",
        splash: "Wrong kind of duck",
        train: "Express delivery",
        drift: "Lost at sea",
      }[r.dead];
  if (duel)
    title =
      duel.length === 1
        ? "Player 1 finished"
        : duel[0] === duel[1]
          ? "Draw"
          : "Player " + (duel[0] > duel[1] ? 1 : 2) + " wins";
  const extra = duel
    ? "Scores · " + duel.join(" vs ")
    : r.won
      ? star(r)
        ? "Medal earned"
        : tasks[r.stage] + " for a medal"
      : r.record && r.points
        ? "New best on this mode"
        : "Best · " + data.records[config.key].points;
  popup(
    title,
    '<div class="big">' +
      r.points +
      "</div><p>" +
      extra +
      "</p><p>" +
      r.score +
      " rows · " +
      r.coins +
      " coins · " +
      r.near +
      " close calls</p>" +
      r.reward.map((a) => "<p>" + a + " +5 coins</p>").join("") +
      btn(
        "retry",
        duel
          ? duel.length === 1
            ? "Player 2"
            : "Rematch"
          : r.won
            ? "Routes"
            : "Retry",
      ) +
      '<div class="line">' +
      btn("menu", "Home", "") +
      (!duel && ["classic", "chaos"].includes(config.key)
        ? btn("fresh", "New run", "")
        : "") +
      "</div>" +
      (config.key === "classic" || config.key === "code"
        ? "<p>Course code · " + r.seed.toString(36).toUpperCase() + "</p>"
        : ""),
    {
      retry: () => {
        if (r.won) {
          home();
          routes();
          return;
        }
        if (duel?.length === 2) duel = [];
        start(config);
      },
      menu: home,
      ...(!duel && ["classic", "chaos"].includes(config.key)
        ? {
            fresh: () => {
              home();
              $("start").click();
            },
          }
        : {}),
    },
  );
}
function pause() {
  if (!playing || run.ended || paused) return;
  paused = true;
  popup(
    "Paused",
    "<p>" +
      zones[run.zone] +
      " · " +
      cast[run.id][0] +
      "</p><p>" +
      cast[run.id][1] +
      "</p><p>" +
      worlds[run.zone][1] +
      ". Tap to hop, swipe to steer.</p>" +
      btn("resume", "Resume") +
      btn("leave", "End run", "row"),
    { resume: close, leave: home },
  );
}
$("pause").onclick = pause;
$("camera").onclick = () => {
  data.top = !data.top;
  save();
};
const dirs = {
  a: [-1, 0],
  d: [1, 0],
  w: [0, 1],
  s: [0, -1],
  " ": [0, 1, true],
};
function step(key) {
  if (!playing || paused || run.ended || !dirs[key]) return;
  started = true;
  run.move(...dirs[key === " " && !run.power ? "w" : key]);
}
for (const b of document.querySelectorAll("[data-dir]"))
  b.onclick = () => step(b.dataset.dir);
$("power").onclick = () => step(" ");
addEventListener("keydown", (e) => {
  const key =
    { ArrowLeft: "a", ArrowUp: "w", ArrowRight: "d", ArrowDown: "s" }[e.key] ||
    e.key.toLowerCase();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (dialog.open) {
    if (paused && key === "p") close();
    if (run?.ended && (key === " " || key === "enter")) {
      e.preventDefault();
      $("retry").click();
    }
    return;
  }
  if (key === "m") $("audio").click();
  if (!playing) {
    if ((key === " " || key === "enter") && e.target === document.body) {
      e.preventDefault();
      $("start").click();
    }
    return;
  }
  if (key === "p" || key === "escape") pause();
  if (key === "c") $("camera").click();
  if (dirs[key]) {
    e.preventDefault();
    step(key);
  }
});
let touch;
addEventListener("pointerdown", (e) => {
  if (
    !playing ||
    dialog.open ||
    e.target.closest("button,header,dialog") ||
    !e.isPrimary
  )
    return;
  touch = [e.clientX, e.clientY, e.pointerId];
});
function swipe(e) {
  if (!touch || touch[2] !== e.pointerId) return;
  const x = e.clientX - touch[0],
    y = e.clientY - touch[1];
  if (Math.max(Math.abs(x), Math.abs(y)) >= 17) {
    touch = null;
    step(Math.abs(x) > Math.abs(y) ? (x > 0 ? "d" : "a") : y > 0 ? "s" : "w");
  } else if (e.type === "pointerup") {
    touch = null;
    step("w");
  }
}
addEventListener("pointermove", swipe);
addEventListener("pointerup", swipe);
addEventListener("pointercancel", () => (touch = null));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function update() {
  const r = run;
  set("score", r.points);
  set("combo", r.multi > 1 ? " ×" + r.multi : "");
  set(
    "where",
    zones[r.zone] +
      " · " +
      r.score +
      (r.stage >= 0 ? "/24" : "") +
      (r.slow ? " · Slow " + Math.ceil(r.slow) : ""),
  );
  set(
    "hint",
    !started
      ? (duel ? "Player " + (duel.length + 1) + " · " : "") +
          (matchMedia("(pointer:coarse)").matches
            ? "Tap to hop · Swipe to steer"
            : "Tap or use arrow keys")
      : r.stage >= 0 && !star(r)
        ? tasks[r.stage]
        : r.fx ||
          (!r.score
            ? "Tap to hop"
            : r.score === 1
              ? "Gold coins unlock chickens"
              : r.score === 3
                ? "Blue eggs slow time"
                : ""),
  );
  set("praise", r.age < until ? notice : "");
  if (r.power) {
    set("power", r.cool ? "Ready in " + r.cool : "Jump " + r.power);
    $("power").disabled = !!r.cool;
  }
  let warning = r.warning ? r.warning + " incoming" : "";
  for (let k = 0; k <= 3; k++) {
    const a = r.row(Math.round(r.y) + k);
    if (a.type === "rail" && train(a, r.t).warning) {
      warning = "Train approaching";
      if (started && r.age >= (r.bell || 0)) {
        play("bell");
        r.bell = r.age + 0.57;
      }
      break;
    }
  }
  if (!r.jump && r.zone === 2 && r.row(r.y).type === "river")
    warning = "Sinking · " + Math.max(0, r.sink - r.age).toFixed(1);
  if (r.slip) warning = "Ice! Steer sideways";
  set("alert", warning);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!playing || paused || dialog.open) return;
  if (
    !started &&
    now - lastTime < 64 &&
    (!scene || slow || data.quality === "Performance")
  )
    return;
  const elapsed = (now - lastTime) / 1000,
    dt = Math.max(0.001, Math.min(0.1, elapsed));
  lastTime = now;
  if (started && !run.ended) {
    acc += dt;
    while (acc >= 1 / 120 && !run.ended) {
      run.tick(1 / 120);
      acc -= 1 / 120;
    }
    track(run, data.music);
  }
  if (run.ended) {
    death += dt;
    run.t += dt * 0.14;
    if (death > 0.48) {
      result();
      return;
    }
  }
  let view =
    scene &&
    data.quality !== "Performance" &&
    !(slow && data.quality === "Auto")
      ? scene
      : fast;
  if (
    view === scene &&
    data.quality === "Auto" &&
    elapsed > 0 &&
    frames.length < 24
  ) {
    frames.push(elapsed);
    if (
      frames.length === 12 &&
      frames.slice(3).filter((x) => x > 0.036).length >= 6
    )
      scene.reduce();
    if (
      frames.length === 24 &&
      frames.slice(13).filter((x) => x > 0.041).length >= 7
    )
      slow = true;
  }
  try {
    view.draw(run, run.t, run.id, dt, data.top);
  } catch (e) {
    if (view === fast) throw e;
    console.warn(e);
    scene = null;
    return;
  }
  document.body.classList.toggle("light", view === fast);
  while (
    ghost &&
    index + 1 < ghost.length &&
    ghost[index + 1][0] <= run.age * 100
  )
    index++;
  fast.effects(
    run,
    view.project,
    data.guide,
    ghost?.[index],
    run.dead ? death : 0,
  );
  update();
}
totals();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register(new URL("./sw.js", location.href))
    .catch(() => {});
setTimeout(prepare, 350);
