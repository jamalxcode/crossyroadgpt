// Gameplay events only. GoatCounter's async script owns page views and opt-out.
const endpoint = "https://salacompany.goatcounter.com/count";
const host = "chickengpt.sala.company";
const pending = [];
let draining = false;
function allowed() {
  try {
    return (
      location.hostname === host &&
      navigator.onLine !== false &&
      navigator.globalPrivacyControl !== true &&
      localStorage.getItem("skipgc") !== "t" &&
      window.top === window
    );
  } catch {
    return false;
  }
}
async function send(name) {
  if (!allowed()) return;
  try {
    const query = new URLSearchParams({
      p: host + "/event/" + name,
      t: name,
      e: "true",
      s: String(screen.width),
      rnd: Math.random().toString(36).slice(2, 10),
    });
    // Preserve count.js's WebDriver flag so automated checks can be filtered.
    if (navigator.webdriver) query.set("b", "153");
    const url = endpoint + "?" + query;
    // Wait for each event response before starting the next. Parallel beacons
    // can reach GoatCounter together even when the browser schedules them apart.
    if (typeof fetch === "function") {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        credentials: "omit",
        keepalive: true,
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout?.(15000),
      });
      return;
    }
    try {
      if (navigator.sendBeacon?.(url)) return;
    } catch {}
    const pixel = new Image();
    pixel.referrerPolicy = "no-referrer";
    pixel.src = url;
  } catch {
    /* Analytics must never interrupt a run. */
  }
}
// Spread bursts (e.g. death, score and multiple awards) across requests.
async function drain() {
  if (draining) return;
  draining = true;
  try {
    while (pending.length) {
      await send(pending.shift());
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
  } finally {
    draining = false;
  }
}
function hit(...names) {
  if (!allowed()) return;
  pending.push(...names);
  void drain();
}
function bucket(n) {
  const limits = [0, 10, 25, 50, 100, 150, 200];
  const i = limits.findIndex((bound) => n < bound);
  return i < 0 ? "200+" : limits[i - 1] + "-" + (limits[i] - 1);
}
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
function firstHop({ detail: { stage, key, character } }) {
  hit(
    "run-start",
    "mode/" + (stage >= 0 ? "adventure" : key),
    "character/" + slug(character),
  );
}
function finishRun({ detail: run }) {
  const cause = {
    crash: "car",
    splash: "drown",
    drift: "drift",
    train: "train",
  }[run.dead];
  hit(
    run.won ? "stage-clear/" + (run.stage + 1) : "death/" + cause,
    "run-rows/" + bucket(run.score),
    "score/" + bucket(run.points),
    ...run.reward.map((name) => "achievement/" + slug(name)),
  );
}
if (typeof window !== "undefined") {
  window.addEventListener("cc:start", firstHop);
  window.addEventListener("cc:finish", finishRun);
  window.addEventListener("offline", () => {
    pending.length = 0;
  });
  // Do not burst queued events on exit, or replay them from a restored tab.
  window.addEventListener("pagehide", () => {
    pending.length = 0;
  });
}
