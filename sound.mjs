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
function tone(f, end, d, v = 0.18, delay = 0, wave = "sine") {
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
  a.connect(master);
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
