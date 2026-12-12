import { Run, zones, train } from "./sim.mjs";
import { play, enable } from "./sound.mjs";
const $ = (id) => document.getElementById(id);
const art = {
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
const dialog = document.querySelector("dialog");
const { draw, birds, costs, reduce } = await import("./scene.mjs").catch(
  (e) => {
    $("panel").innerHTML =
      '<h2>3D unavailable</h2><p>Enable WebGL or play <a href="./v2/">Chicken Cross 2.0</a>.</p>';
    dialog.showModal();
    throw e;
  },
);
let data = {
  coins: 0,
  best: 0,
  owned: [0],
  chosen: 0,
  sound: true,
  badges: [],
  daily: 0,
};
try {
  Object.assign(data, JSON.parse(localStorage.getItem("cc3")));
} catch {}
let preview = data.chosen,
  run,
  mode = "home",
  daily = false,
  day,
  toastTimer,
  bell = "",
  clock = 0,
  down;
const today = () => new Date().toISOString().slice(0, 10);
const best = () => (daily && data.day === day ? data.daily : data.best);
function sync() {
  $("wallet").textContent = data.coins;
  $("record").textContent = best();
  $("name").innerHTML = data.owned.includes(preview)
    ? birds[preview]
    : icon("coin") + costs[preview];
  $("audio").innerHTML = icon(data.sound ? "sound" : "mute");
  $("audio").setAttribute(
    "aria-label",
    data.sound ? "Mute sound" : "Enable sound",
  );
  try {
    localStorage.setItem("cc3", JSON.stringify(data));
  } catch {}
}
function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 1900);
}
function panel(title, body, close = true) {
  $("close").hidden = !close;
  $("panel").innerHTML = "<h2>" + title + "</h2>" + body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const btn = (id, label, green = false) =>
  '<button class="wide ' +
  (green ? "green" : "") +
  '" id="' +
  id +
  '">' +
  label +
  "</button>";
const tasks = [
  ["Reach row 10", "score", 10],
  ["Ride 4 logs", "rides", 4],
  ["Collect 5 coins", "coins", 5],
  ["Cross 3 tracks", "rails", 3],
];
const awards = [
  ["Trailblazer", () => data.best >= 24, "Reach 24"],
  ["High Flyer", () => data.best >= 72, "Reach 72"],
  ["Collector", () => data.owned.length === 5, "Own all 5 birds"],
  ["Early Bird", () => daily && run?.score >= 10, "Daily 10"],
];
function progress() {
  return (
    "<h3>Run missions · +2 coins each</h3>" +
    tasks
      .map(
        ([label, key, target]) =>
          '<div class="row">' +
          label +
          "<small>" +
          Math.min(run?.[key] || 0, target) +
          " / " +
          target +
          "</small></div>",
      )
      .join("") +
    "<h3>Achievements</h3>" +
    awards
      .map(
        ([label, , req], i) =>
          '<div class="row">' +
          label +
          "<small>" +
          (data.badges.includes(i) ? "Earned" : req) +
          "</small></div>",
      )
      .join("")
  );
}
function badges() {
  awards.forEach(([label, check], i) => {
    if (!data.badges.includes(i) && check()) {
      data.badges.push(i);
      toast("Achievement • " + label);
      play("win");
    }
  });
}
function select(i) {
  if (!data.owned.includes(i)) {
    if (data.coins < costs[i]) {
      const shortage = "Collect " + (costs[i] - data.coins) + " more coins";
      if (dialog.open) $("panel").querySelector("p").textContent = shortage;
      else toast(shortage);
      return;
    }
    data.coins -= costs[i];
    data.owned.push(i);
    play("win");
  }
  preview = data.chosen = i;
  badges();
  sync();
  dialog.close();
}
function flock() {
  panel(
    "Characters",
    "<p>" +
      data.coins +
      " coins available</p>" +
      birds
        .map(
          (n, i) =>
            '<button class="row ' +
            (data.chosen === i ? "selected" : "") +
            '" id="bird' +
            i +
            '">' +
            n +
            "<small>" +
            (data.chosen === i
              ? "Selected"
              : data.owned.includes(i)
                ? "Select"
                : "Unlock · " + costs[i] + " coins") +
            "</small></button>",
        )
        .join(""),
  );
  birds.forEach((_, i) => ($("bird" + i).onclick = () => select(i)));
}
function ui() {
  const home = mode === "home";
  $("home").hidden = !home;
  $("hud").hidden = home;
  $("help").hidden = !home;
  $("camera").hidden = $("pause").hidden = home;
  $("toast").hidden = true;
  sync();
}
function home() {
  dialog.close();
  mode = "home";
  run = null;
  daily = false;
  preview = data.chosen;
  ui();
}
const touch = matchMedia("(pointer:coarse)").matches;
function start(d = false) {
  dialog.close();
  daily = d;
  day = today();
  if (data.day !== day) {
    data.day = day;
    data.daily = 0;
  }
  preview = data.chosen;
  bell = "";
  run = new Run(
    d ? Number(day.replaceAll("-", "")) : (Math.random() * 4294967296) >>> 0,
    event,
  );
  run.done = new Set();
  acc = 0;
  mode = "play";
  enable(data.sound);
  play("start");
  $("score").textContent = "0";
  $("zone").textContent = (daily ? "Daily • " : "") + zones[0];
  $("hint").textContent = touch
    ? "Tap to hop • Swipe to move"
    : "Arrow keys or WASD to hop";
  $("warning").textContent = "";
  ui();
}
function event(id) {
  if (run.dead) {
    mode = "over";
    play(id);
    $("toast").hidden = true;
    const reason = {
      crash: "Caught in traffic",
      splash: "Missed the log",
      drift: "Swept downstream",
      train: "Caught by the train",
    }[id];
    panel(
      reason,
      "<p>" +
        (daily ? "Daily run" : "Arcade") +
        " • Best " +
        best() +
        "</p><h2>" +
        run.score +
        " rows</h2><p>+" +
        (run.coins + run.done.size * 2) +
        " coins • " +
        run.done.size +
        " missions</p>" +
        btn("retry", "Try Again", true) +
        btn("exit", "Home"),
      false,
    );
    $("retry").onclick = () => start(daily);
    $("exit").onclick = home;
    return;
  }
  if (id === "egg") {
    play("win");
    toast("Slow motion • 5 seconds");
    return;
  }
  if (id !== "point") play(id);
  if (id === "coin") data.coins++;
  if (id === "point") {
    data.best = Math.max(data.best, run.score);
    if (daily) data.daily = Math.max(data.daily, run.score);
    $("score").textContent = run.score;
    const name = zones[run.row(run.y).zone];
    $("zone").textContent = (daily ? "Daily • " : "") + name;
    if (run.score % 24 === 0) toast(name);
    if (run.score >= 3) $("hint").textContent = "";
  }
  if (id === "coin" || id === "point") {
    tasks.forEach(([label, k, target], i) => {
      if (!run.done.has(i) && run[k] >= target) {
        run.done.add(i);
        data.coins += 2;
        toast(label + " • +2 coins");
        play("win");
      }
    });
    badges();
    sync();
  }
}
function pause() {
  if (mode !== "play") return;
  mode = "paused";
  down = null;
  panel(
    "Paused",
    btn("resume", "Resume", true) + btn("exit", "Home") + progress(),
    false,
  );
  $("resume").onclick = resume;
  $("exit").onclick = home;
}
function resume() {
  dialog.close();
  mode = "play";
  enable(data.sound);
}
$("pause").onclick = pause;
$("audio").onclick = () => {
  data.sound = !data.sound;
  enable(data.sound);
  sync();
  play("coin");
};
$("camera").onclick = () => {
  data.overhead = !data.overhead;
  sync();
};
$("start").onclick = () => start();
$("daily").onclick = () => start(true);
$("goals").onclick = () => panel("Missions", progress());
$("flock").onclick = flock;
$("name").onclick = () => select(preview);
for (const [key, step] of [
  ["prev", -1],
  ["next", 1],
])
  $(key).onclick = () => {
    preview = (preview + step + birds.length) % birds.length;
    if (data.owned.includes(preview)) data.chosen = preview;
    sync();
  };
$("help").onclick = () =>
  panel(
    "How to play",
    "<p>Tap to hop forward. Swipe in any direction to move one tile.</p><p>Use arrows or WASD. Space hops forward. P pauses, C changes camera and M toggles sound.</p><p>Each new row earns a point. Ride logs, dodge traffic and wait for red rail signals to clear. Blue eggs slow the world for five seconds.</p><p>Daily Run uses the same route all day, resetting at midnight UTC. Today’s best is " +
      (data.day === today() ? data.daily : 0) +
      ".</p>",
  );
$("close").onclick = () => dialog.close();
dialog.oncancel = (e) => {
  e.preventDefault();
  if (mode === "paused") resume();
  else if (mode === "over") home();
  else dialog.close();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("blur", pause);
const directions = {
  arrowup: [0, 1],
  w: [0, 1],
  " ": [0, 1],
  arrowdown: [0, -1],
  s: [0, -1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
};
window.onkeydown = (e) => {
  const key = e.key.toLowerCase();
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (dialog.open) {
    if (key === "p" && mode === "paused") resume();
    return;
  }
  if (key === "m") $("audio").click();
  if (mode === "play" && key === "c") $("camera").click();
  if (mode === "play" && ["p", "escape"].includes(key)) {
    e.preventDefault();
    pause();
    return;
  }
  if (mode === "home" && key === " " && e.target === document.body) {
    e.preventDefault();
    start();
    return;
  }
  if (mode === "play" && Object.hasOwn(directions, key)) {
    e.preventDefault();
    run.move(...directions[key]);
  }
};
const canvas = document.querySelector("canvas");
canvas.onpointerdown = (e) => {
  if (mode === "play" && e.isPrimary) {
    canvas.setPointerCapture(e.pointerId);
    down = e;
  }
};
canvas.onpointercancel = () => (down = null);
canvas.onpointerup = (e) => {
  if (!down || down.pointerId !== e.pointerId || mode !== "play") return;
  const dx = e.clientX - down.clientX,
    dy = e.clientY - down.clientY;
  down = null;
  if (Math.hypot(dx, dy) < 17) run.move(0, 1);
  else if (Math.abs(dx) > Math.abs(dy)) run.move(Math.sign(dx), 0);
  else run.move(0, -Math.sign(dy));
};
function signal() {
  let msg = "";
  for (let n = Math.round(run.y); n <= Math.round(run.y) + 2; n++) {
    const r = run.row(n);
    if (r.type !== "rail") continue;
    const tr = train(r, run.t);
    if (tr.warning || tr.active) {
      msg = r.dir > 0 ? "Train from left" : "Train from right";
      const stamp = n + "-" + Math.floor(run.t * 2);
      if (tr.warning && bell !== stamp) {
        play("bell");
        bell = stamp;
      }
    }
  }
  if (!msg && run.slow > 0) msg = "Slow motion • " + Math.ceil(run.slow) + "s";
  if ($("warning").textContent !== msg) $("warning").textContent = msg;
}
let last = 0,
  slow = 0,
  acc = 0,
  dirty = true;
addEventListener("resize", () => (dirty = true));
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "play") {
    acc += dt;
    while (acc >= 1 / 120 && mode === "play") {
      run.tick(1 / 120);
      acc -= 1 / 120;
    }
    signal();
  }
  if (mode === "home") clock += dt;
  if (dt > 0.045) slow += 2;
  if (dt > 0.026 && ++slow > 22) {
    reduce();
    slow = 0;
  } else if (dt < 0.023) slow = Math.max(0, slow - 1);
  if (mode === "play" || (mode === "home" && !dialog.open) || dirty) {
    draw(run, clock, preview, dt, data.overhead);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
document.body.classList.add("ready");
ui();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
