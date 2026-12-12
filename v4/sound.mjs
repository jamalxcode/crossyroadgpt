let ctx, master, noise;
export function enable(on) {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    master.gain.value = on ? 0.46 : 0;
    if (on && ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {}
}
function tone(f, end, d, v = 0.18, delay = 0, wave = "sine", pan = 0) {
  if (!master || !master.gain.value) return;
  const t = ctx.currentTime + delay,
    a = ctx.createGain(),
    s = wave === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
  let pitch = s.frequency;
  if (wave === "noise") {
    s.buffer = noise;
    const filter = ctx.createBiquadFilter();
    pitch = filter.frequency;
    s.connect(filter).connect(a);
  } else {
    s.type = wave;
    s.connect(a);
  }
  pitch.setValueAtTime(f, t);
  pitch.exponentialRampToValueAtTime(end, t + d);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(v, t + 0.006);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    a.connect(p).connect(master);
  } else a.connect(master);
  s.start(t);
  s.stop(t + d);
}
export function play(id) {
  switch (id) {
    case "hop":
      tone(350, 850, 0.115, 0.23);
      tone(165, 90, 0.09, 0.12);
      break;
    case "land":
      tone(460, 100, 0.08, 0.16, 0, "noise");
      break;
    case "coin":
    case "win":
    case "start":
      (id === "win"
        ? [523, 659, 784, 1046, 1568]
        : id === "coin"
          ? [988, 1480]
          : [392, 523, 784]
      ).forEach((f, i) => {
        tone(f, f, 0.35, 0.18, i * 0.075, "triangle");
        tone(f * 2, f * 2, 0.14, 0.045, i * 0.075);
      });
      break;
    case "bell":
      tone(740, 740, 0.52);
      tone(1110, 1110, 0.44, 0.08);
      break;
    case "splash":
    case "drift":
      tone(3900, 180, 0.65, 0.55, 0, "noise");
      for (let i = 0; i < 6; i++)
        tone(160 + i * 45, 560 + i * 80, 0.13, 0.16, 0.04 * i);
      break;
    case "crash":
    case "train":
      tone(2400, 50, 0.55, 0.65, 0, "noise");
      tone(160, 36, 0.45, 0.55);
      tone(390, 65, 0.56, 0.2, 0.1, "triangle");
      break;
    default:
      tone(210, 95, 0.13);
  }
}
import { at } from "./sim.mjs";
export function track(r, music) {
  const beat = Math.floor(r.age * (r.chaos ? 4 : 3.4));
  if (beat === r.beat) return;
  r.beat = beat;
  if (music) {
    const bass = [110, 98, 82.41, 130.81, 98, 123.47, 146.83, 164.81][r.zone];
    const n =
      bass *
      2 **
        ([0, 7, 12, 15, 10, 7, 3, 7, 5, 12, 17, 19, 10, 7, 3, 2][beat % 16] /
          12);
    tone(n * 2, n * 2, 0.49, 0.049, 0, "triangle", 0.4 * Math.sin(beat));
    if (!(beat % 2)) tone(n, n, 0.62, 0.08);
    if (!(beat % 4)) tone(134, 42, 0.22, 0.11);
    else tone(6900, 1000, 0.085, 0.04, 0, "noise");
  }
  if (r.fx === "Police pursuit")
    tone(beat % 2 ? 530 : 850, beat % 2 ? 850 : 530, 0.32, 0.046);
  const a = r.row(Math.round(r.y) + 1);
  if (a.type === "road")
    for (const i of a.items) {
      const x = at(a, i, r.t) - r.x;
      if (Math.abs(x) < 3)
        tone(
          x * a.dir < 0 ? 226 : 134,
          96,
          0.47,
          0.17 / (1 + Math.abs(x)),
          0,
          "noise",
          x * 0.42,
        );
    }
  if (beat % 3 === 0 && (a.type === "river" || r.zone === 1))
    tone(2750, 680, 0.98, 0.052, 0, "noise");
}
