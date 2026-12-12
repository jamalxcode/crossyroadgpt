import { at, train, mod, cast, worlds } from "./sim.mjs";
function photo(src) {
  const i = new Image();
  i.src = src;
  return i;
}
const atlas = photo("atlas.webp"),
  surfaces = ["grass", "asphalt", "gravel"].map((k) =>
    photo("../art/" + k + "_diff.webp"),
  );
const c = document.querySelector("#lite").getContext("2d", { alpha: false }),
  f = document.querySelector("#fx").getContext("2d");
let W, H, X, Y, S, D;
export function resize() {
  W = innerWidth;
  H = innerHeight;
  const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(780000 / (W * H)));
  for (const ctx of [c, f]) {
    ctx.canvas.width = W * ratio;
    ctx.canvas.height = H * ratio;
    ctx.scale(ratio, ratio);
  }
}
resize();
addEventListener("resize", resize);
function sprite(ctx, i, x, y, w, h, dir = 1) {
  if (!atlas.naturalWidth) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.drawImage(
    atlas,
    (i % 4) * 256,
    (i >> 2) * 192,
    256,
    192,
    -w / 2,
    -h / 2,
    w,
    h,
  );
  ctx.restore();
}
function oval(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, 7);
  ctx.fill();
}
function hero(ctx, i, x, y, h, pose) {
  ctx.save();
  ctx.shadowColor = cast[i][3];
  ctx.shadowBlur = h * 0.1;
  ctx.filter = [
    "none",
    "grayscale(1) brightness(.65)",
    "hue-rotate(287deg)",
    "grayscale(.8)",
    "sepia(1) saturate(3)",
    "sepia(.5)",
    "hue-rotate(195deg)",
    "hue-rotate(75deg)",
    "hue-rotate(245deg)",
    "brightness(1.5)",
  ][i];
  sprite(ctx, pose, x, y - h * 0.5, h * 1.33, h);
  ctx.restore();
}
export async function portrait(i) {
  const el = document.querySelector("#portrait");
  await atlas.decode().catch(() => {});
  if (el?.isConnected) hero(el.getContext("2d"), i, 200, 280, 258, 12);
}
export function project(x, y, h = 0) {
  return [W * 0.5 + (x - X) * S, H * 0.72 - (y - Y) * D - h * S * 0.68];
}
export function draw(r, time, id, dt, top) {
  const n = Math.floor(r.y),
    t = r.t;
  S = Math.min(W / (top ? 11.9 : 7.55), H / (top ? 11 : 7.7));
  D = S * (top ? 0.94 : 0.79);
  const ease = r.age ? 1 - Math.exp(-dt * 16) : 1;
  X = (X || 0) * (1 - ease) + Math.max(-2.4, Math.min(2.4, r.x)) * ease;
  Y = (Y || 0) * (1 - ease) + r.y * ease;
  c.fillStyle = "#092d43";
  c.fillRect(0, 0, W, H);
  const far = n + Math.ceil((H * 0.72) / D) + 2,
    near = n - Math.ceil((H * 0.31) / D) - 1;
  for (let k = far; k >= near; k--) {
    const a = r.row(k),
      [x, y] = project(0, k),
      road = a.type === "road",
      rail = a.type === "rail",
      wet = a.type === "river";
    const tex =
      surfaces[road ? 1 : rail || [1, 3, 4, 5, 6].includes(a.zone) ? 2 : 0];
    c.fillStyle = wet ? "#087e9b" : road ? "#312739" : "#73994f";
    c.fillRect(0, y - D / 2, W, D + 1);
    if (!wet && tex.naturalWidth) {
      for (
        let i = -Math.ceil(W / S / 6) - 1;
        i <= Math.ceil(W / S / 6) + 1;
        i++
      )
        c.drawImage(
          tex,
          0,
          (mod(k, 3) * tex.height) / 3,
          tex.width,
          tex.height / 3,
          x + 3 * i * S,
          y - D / 2,
          S * 3 + 1,
          D + 1,
        );
    }
    c.fillStyle = road
      ? "#1315318f"
      : rail
        ? "#30212570"
        : wet
          ? "#0630434d"
          : a.type === "ice"
            ? "#a3f6ffda"
            : [
                "#5e8d3680",
                "#68487e88",
                "#294e2388",
                "#b8a79766",
                "#97674377",
                "#fa9b49aa",
                "#e2f9ffcf",
                "#17a28170",
              ][a.zone];
    c.fillRect(0, y - D / 2, W, D + 1);
    if (road || wet) {
      c.fillStyle = wet ? "#8ffaff77" : "#ffefd8cd";
      for (let i = -14; i <= 14; i++)
        c.fillRect(
          x + S * (i + (wet ? mod(t * a.speed, 1) : 0)),
          y + D * 0.44,
          S * 0.52,
          2,
        );
    }
    if (rail) {
      const tr = train(a, t);
      c.fillStyle = "#412e28";
      for (let i = -50; i < 50; i++)
        c.fillRect(x + i * S * 0.44, y - D * 0.44, S * 0.17, D * 0.88);
      c.fillStyle =
        (tr.warning || tr.active) && Math.sin(t * 19) > 0
          ? "#ff3428"
          : "#d4cebb";
      for (const d of [-1, 1]) c.fillRect(0, y + d * D * 0.25, W, 4);
    }
    c.fillStyle = "#00142e55";
    for (const sign of [-1, 1])
      c.fillRect(x + sign * 5.55 * S, y - D / 2, sign * W, D + 1);
  }
  for (let k = far; k >= near; k--) {
    const a = r.row(k),
      [x, y] = project(0, k),
      wet = a.type === "river";
    for (const b of a.blocks) {
      const h = [1.57, 0.64, 1.48, 0.65][b.kind] * S;
      oval(c, x + b.x * S, y, 0.39 * S, S * 0.18, "#0007");
      sprite(c, 6 + b.kind, x + b.x * S, y - h * 0.42, 1.33 * h, h);
    }
    if (a.type === "grass")
      for (const side of [-1, 1])
        sprite(
          c,
          k % 3 ? 6 : 8,
          x + side * S * 6.38,
          y - S * 0.85,
          2.7 * S,
          2 * S,
        );
    for (const i of a.items) {
      const px = x + at(a, i, t) * S,
        w = i.len * S;
      if (px < -w || px > W + w) continue;
      oval(c, px, y + D * 0.13, w * 0.54, S * 0.28, "#00101a88");
      if (!wet) {
        oval(c, px + a.dir * w * 0.54, y, S * 0.44, S * 0.21, "#ffbd475c");
        if (i.style === 4)
          oval(
            c,
            px,
            y - S * 0.34,
            S * 0.55,
            S * 0.42,
            Math.sin(t * 20) > 0 ? "#ff0033b0" : "#178cffba",
          );
      }
      if (wet && a.zone === 7 && i.big) {
        oval(c, px, y, w * 0.5, D * 0.43, "#fffde9");
        oval(c, px, y, w * 0.45, D * 0.31, "#04bfc6");
        c.fillStyle = "#ffa829";
        c.fillRect(
          px - w * 0.38 * a.dir - S * 0.14,
          y - D * 0.25,
          S * 0.28,
          D * 0.48,
        );
      } else
        sprite(
          c,
          wet ? 10 : i.big ? 5 : i.style,
          px,
          y - (wet ? 0 : S * 0.14),
          w,
          wet ? D * 1.06 : w * 0.75,
          a.dir,
        );
    }
    if (a.type === "rail") {
      const tr = train(a, t);
      if (tr.active)
        sprite(c, 11, x + tr.x * S, y - 0.25 * S, 8.08 * S, 6.06 * S, a.dir);
    }
    for (const key of ["coin", "egg"])
      if (a[key] != null) {
        const px = x + a[key] * S,
          py = y - S * (0.2 + 0.06 * Math.sin(5 * t + k));
        oval(
          c,
          px,
          py,
          0.19 * S,
          0.22 * S,
          key === "egg" ? "#3bffff" : "#ff9500",
        );
        oval(
          c,
          px,
          py - 0.03 * S,
          0.145 * S,
          0.175 * S,
          key === "egg" ? "white" : "#ffe845",
        );
        oval(c, px - 0.04 * S, py - 0.12 * S, 0.06 * S, 0.04 * S, "white");
      }
  }
  const [x, y] = project(r.x, r.y);
  oval(c, x, y, 0.39 * S, 0.16 * S, "#1c001bbb");
  hero(
    c,
    id,
    x,
    y + S * (0.09 - r.h * 0.78),
    S * (id === 9 ? 0.78 : 1),
    12 + mod(Math.round((r.face * 2) / Math.PI), 4),
  );
}
export function effects(r, p, guide, ghost, death) {
  const t = r.age,
    z = r.zone,
    [x, y] = p(r.x, r.y),
    s = Math.abs(p(r.x + 1, r.y)[0] - x);
  f.clearRect(0, 0, W, H);
  // Reflected runway lights, alternating with the boundary markers.
  if (z === 3 || z === 1 || z === 4)
    for (let k = Math.floor(r.y) - 2; k < r.y + 10; k++) {
      for (const side of [-1, 1]) {
        const [u, v] = p(side * 5.5, k, 0.1);
        oval(f, u, v, s * 0.13, s * 0.065, k % 2 ? "#ffc447" : "#07efff");
      }
    }
  const shade = f.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, worlds[z][3] + "66");
  shade.addColorStop(0.48, "#00000000");
  shade.addColorStop(1, "#0c12293a");
  f.fillStyle = shade;
  f.fillRect(0, 0, W, H);
  const dark =
    r.fx === "Blackout"
      ? 0.7
      : z === 1
        ? 0.31
        : 0.21 * (1 - Math.cos(t * 0.049));
  if (dark > 0.01) {
    const light = f.createRadialGradient(x, y, s, x, y, s * 5);
    light.addColorStop(0, "transparent");
    light.addColorStop(1, "rgba(3,5,43," + dark + ")");
    f.fillStyle = light;
    f.fillRect(0, 0, W, H);
  }
  if (ghost && Math.abs(ghost[2] - r.y) < 7) {
    const [a, b] = p(ghost[1], ghost[2]);
    f.globalAlpha = 0.35;
    sprite(f, 14, a, b - s * 0.43, s * 1.17, s * 0.87);
    f.globalAlpha = 1;
  }
  if (guide && !r.jump && !r.ended) {
    const j = r.target(0, 1),
      a = r.row(j.y),
      [u, v] = p(j.x, j.y, a.type === "river" ? 0.27 : 0.04);
    const clear =
      !j.blocked && r.safe(a, j.x, r.t + 0.167 * r.rate * (r.slow ? 0.52 : 1));
    f.strokeStyle = clear ? "#74ffde" : "#ff5343";
    f.lineWidth = 2.6;
    f.beginPath();
    f.ellipse(u, v, s * 0.35, s * 0.16, 0, 0.87 * Math.PI, 2.13 * Math.PI);
    f.stroke();
    if (!clear) {
      f.beginPath();
      for (const k of [-1, 1]) {
        f.moveTo(u - s * 0.1, v - k * s * 0.09);
        f.lineTo(u + s * 0.1, v + k * s * 0.09);
      }
      f.stroke();
    }
  }
  if ([1, 5, 6].includes(z)) {
    f.fillStyle = z === 5 ? "#ffda9e8c" : "#eeffffab";
    for (let i = 0; i < 95; i++)
      f.fillRect(
        mod(29 * i * i + t * (z === 5 ? 362 : -45), W),
        mod(i * 173 + t * (z === 1 ? 531 : 61), H),
        z === 5 ? 13 : 2,
        z === 1 ? 13 : 2,
      );
  }
  if (r.fx === "Flock frenzy" || z === 2 || z === 7) {
    f.strokeStyle = "#112534";
    f.lineWidth = 2;
    for (let i = 0; i < (r.fx ? 17 : 4); i++) {
      const u = mod(t * 102 - i * 26, W + 90),
        v = H * 0.27 + Math.sin(i * 4) * 27;
      f.beginPath();
      f.moveTo(u - 8, v);
      f.lineTo(u, v + Math.sin(t * 9 + i) * 5);
      f.lineTo(u + 8, v);
      f.stroke();
    }
  }
  if (r.fx === "UFO flyover" || r.fx === "Police pursuit" || z === 3) {
    const u = mod((t * (W + 220)) / 6, W + 220) - 110,
      v = H * 0.27 + Math.sin(t * 4) * 9;
    f.save();
    f.translate(u, v);
    if (r.fx === "UFO flyover") {
      f.fillStyle = "#7affdc38";
      f.beginPath();
      f.moveTo(0, 0);
      f.lineTo(65, H * 0.51);
      f.lineTo(-65, H * 0.51);
      f.fill();
      oval(f, 0, 0, 27, 11, "#62efd6");
      oval(f, 0, 4, 39, 6, "#412267");
    } else if (r.fx === "Police pursuit") {
      oval(f, 0, 0, 19, 10, "#182839");
      f.fillStyle = "#182839";
      f.fillRect(-39, -4, 39, 5);
      f.fillRect(-35, -13, 70, 2);
      oval(f, 12, 0, 5, 5, "#ff3445");
    } else {
      f.fillStyle = "#18293888";
      f.fill(
        new Path2D(
          "M54 0 L6 7 L-21 61 L-30 61 L-12 6 L-45 4 L-56 18 L-59 18 L-55 0 L-59 -18 L-56 -18 L-45 -4 L-12 -6 L-30 -61 L-21 -61 L6 -7Z",
        ),
      );
    }
    f.restore();
  }
  if (death) {
    for (let i = 0; i < 31; i++) {
      const a = i * 2.4,
        d = death * (60 + i * 8);
      f.save();
      f.translate(
        x + d * Math.cos(a),
        y - 43 + d * Math.sin(a) + 180 * death * death,
      );
      f.rotate(a + death * 7);
      oval(f, 0, 0, 3, 9, i % 4 ? "white" : "#ffb326");
      f.restore();
    }
  }
}
