import * as T from "./three.js";
import { random, train, at } from "./sim.mjs";
const canvas = document.querySelector("canvas");
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const world = new T.Scene(),
  sun = new T.DirectionalLight(0xffeed4, 2.15);
world.add(new T.HemisphereLight(0xfffaff, 0xe3cbbf, 1.74), sun, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.012;
const titleCam = new T.PerspectiveCamera(38, 1, 0.1, 95),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const mat = new T.MeshPhongMaterial({
  shininess: 6,
  specular: 0x080708,
  flatShading: true,
});
const scratch = new T.Object3D(),
  transform = new T.Matrix4(),
  color = new T.Color(),
  root = new T.Object3D();
function batch(geo, count, shadow = true) {
  const m = new T.InstancedMesh(geo, mat, count);
  m.frustumCulled = false;
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  world.add(m);
  return m;
}
const cube = batch(new T.BoxGeometry(), 3800),
  orb = batch(new T.SphereGeometry(0.5, 12, 9), 240),
  rock = batch(new T.DodecahedronGeometry(0.54), 850),
  pole = batch(new T.CylinderGeometry(0.5, 0.5, 1, 10), 900),
  pine = batch(new T.ConeGeometry(0.5, 1, 8), 650),
  floor = batch(new T.BoxGeometry(), 1800, false);
const meshes = [cube, orb, rock, pole, pine, floor];
function origin(x = 0, y = 0, z = 0, s = 1, a = 0, tilt = 0) {
  root.position.set(x, y, z);
  root.scale.setScalar(s);
  root.rotation.set(0, a, tilt, "YXZ");
  root.updateMatrix();
}
function add(m, c, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
  scratch.position.set(x, y, z);
  scratch.scale.set(w, h, d);
  scratch.rotation.set(rx, ry, rz);
  scratch.updateMatrix();
  transform.multiplyMatrices(root.matrix, scratch.matrix);
  m.setMatrixAt(m.count, transform);
  m.setColorAt(m.count++, color.set(c));
}
const box = (...a) => add(cube, ...a),
  ball = (...a) => add(orb, ...a),
  chunk = (...a) => add(rock, ...a);
const white = 0xfff9e8,
  ink = 0x242135,
  gold = 0xffac12,
  red = 0xf22430;
export const birds = ["Sunny", "Pepper", "Bluebell", "Goldie", "Mint"];
export const costs = [0, 5, 12, 20, 32];
function bird(id, t, hop) {
  const body = [white, 0x39405b, 0x64c6ff, 0xffc025, 0x64ecbd][id],
    wing = [0xeee6cf, 0x636889, 0x3686ef, 0xff8b1a, 0x25bda4][id];
  const bob = 0.022 * Math.sin(t * 3.4);
  for (const s of [-1, 1]) {
    const x = s * 0.245;
    add(pole, 0xef7612, x, 0.21, 0, 0.106, 0.31, 0.106);
    ball(0xff8a0b, x, 0.083, 0.08, 0.32, 0.154, 0.34);
    for (let i = -1; i <= 1; i++)
      ball(0xff9012, x + i * 0.104, 0.07, 0.215, 0.118, 0.129, 0.24);
    ball(wing, s * 0.18, 0.86 + bob, -0.52, 0.28, 0.57, 0.32, 0, -0.83);
  }
  ball(body, 0, 0.785 + bob, 0, 1.29, 1.18, 1.29);
  ball(body, 0, 1.181 + bob, 0.155, 1.17, 1.096, 1.078);
  for (const s of [-1, 1]) {
    ball(
      wing,
      s * (0.59 + hop * 0.17),
      0.808 + bob,
      -0.06,
      0.289,
      0.57,
      0.78,
      s * (0.18 + hop),
      -0.38,
    );
    ball(
      body,
      s * 0.632,
      0.867 + bob,
      0.014,
      0.242,
      0.46,
      0.628,
      s * (0.18 + hop),
      -0.45,
    );
    const eye = Math.sin(t * 2.5) > 0.993 ? 0.018 : 0.221;
    ball(ink, s * 0.254, 1.29 + bob, 0.639, 0.144, eye, 0.104);
    if (eye > 0.1) ball(0xffffff, s * 0.254 + 0.017, 1.339 + bob, 0.685, 0.045);
    ball(
      0xff8c79,
      s * 0.36,
      1.126 + bob,
      0.568,
      0.157,
      0.089,
      0.088,
      0,
      0,
      s * 0.56,
    );
  }
  ball(red, 0, 0.927 + bob, 0.635, 0.196, 0.328, 0.173);
  ball(0xf57007, 0, 1.057 + bob, 0.738, 0.31, 0.138, 0.25);
  ball(gold, 0, 1.136 + bob, 0.755, 0.377, 0.174, 0.338);
  for (let j = -1; j <= 1; j++)
    ball(
      red,
      0,
      1.724 + bob - 0.067 * Math.abs(j),
      0.11 + j * 0.217,
      0.168,
      j ? 0.327 : 0.496,
      0.272,
      0,
      -0.25,
    );
  if (id === 1 || id === 4) {
    add(pole, ink, 0, 1.663 + bob, 0.11, 1.01, 0.078, 1.01);
    add(pole, ink, 0, 1.852 + bob, 0.11, 0.651, 0.37, 0.651);
    add(pole, gold, 0, 1.77 + bob, 0.11, 0.662, 0.081, 0.662);
  }
  if (id === 2 || id === 3) {
    add(pole, red, 0, 0.959 + bob, 0.064, 1.21, 0.14, 1.21);
    box(red, 0.39, 0.7 + bob, 0.505, 0.19, 0.47, 0.093, 0.23);
  }
}
const land = [
  [0x84d443, 0x92dc49, 0x298b51, 0x49b541],
  [0xe5ae40, 0xeeb950, 0xcd4925, 0xff8014],
  [0xc0e6ff, 0xe4f6ff, 0x267685, 0x60b7ae],
  [0xffbc67, 0xffcf7b, 0x148e68, 0x38b884],
];
function tree(x, z, s, k, zone = 0) {
  const p = land[zone],
    bark = 0x89422a;
  if (k === 3) {
    box(0xffc340, x, 0.35 * s, z, 0.96 * s, 0.7 * s, 0.83 * s);
    for (const a of [-1, 1])
      box(
        0xb77b2a,
        x + a * 0.29 * s,
        0.35 * s,
        z,
        0.093 * s,
        0.724 * s,
        0.85 * s,
      );
    return;
  }
  if (k === 1) {
    chunk(
      zone === 3 ? 0xc46c46 : 0x85909a,
      x,
      0.24 * s,
      z,
      0.86 * s,
      0.7 * s,
      0.78 * s,
    );
    chunk(
      0xbbc2bc,
      x + 0.28 * s,
      0.13 * s,
      z + 0.18 * s,
      0.39 * s,
      0.33 * s,
      0.42 * s,
    );
    return;
  }
  if (zone === 3) {
    add(pole, p[2], x, 0.7 * s, z, 0.32 * s, 1.47 * s, 0.32 * s);
    for (const a of [-1, 1]) {
      box(p[3], x + a * 0.23 * s, 0.58 * s, z, 0.37 * s, 0.19 * s, 0.2 * s);
      add(
        pole,
        p[3],
        x + a * 0.37 * s,
        0.71 * s,
        z,
        0.18 * s,
        0.43 * s,
        0.18 * s,
      );
    }
    return;
  }
  add(pole, bark, x, 0.46 * s, z, 0.238 * s, 0.95 * s, 0.238 * s);
  if (!k)
    for (let j = 0; j < 3; j++) {
      const w = (1.22 - 0.21 * j) * s;
      add(
        pine,
        j === 2 && zone === 2 ? white : p[j ? 3 : 2],
        x,
        (0.94 + 0.39 * j) * s,
        z,
        w,
        1.13 * s,
        w,
      );
    }
  else {
    chunk(p[2], x, 1.08 * s, z, 1.23 * s, 1.15 * s, 1.14 * s);
    chunk(p[3], x + 0.14 * s, 1.47 * s, z, 0.99 * s, 0.92 * s, 0.9 * s);
  }
}
function flowers(x, z, s, i) {
  const c = [white, 0xffce12, 0xff5062][i % 3];
  for (const a of [-1, 1])
    box(
      0x419e37,
      x + a * 0.049 * s,
      0.086 * s,
      z,
      0.054 * s,
      0.211 * s,
      0.042 * s,
      -a * 0.54,
    );
  if (i % 4 === 0) return;
  for (let j = 0; j < 5; j++)
    box(
      c,
      x + Math.sin(j * 1.257) * 0.057 * s,
      (0.25 + Math.cos(j * 1.257) * 0.057) * s,
      z,
      0.069 * s,
      0.069 * s,
      0.059 * s,
    );
  box(gold, x, 0.25 * s, z + 0.038 * s, 0.074 * s);
}
const paints = [0xff4932, 0x1ba1fb, 0xffbe10, 0x9b5ce6, 0x00c998];
function car(i, dir) {
  const c = paints[i.style],
    l = i.len;
  box(ink, 0, 0.185, 0, l * 0.95, 0.145, 0.68);
  box(c, 0, 0.336, 0, l, 0.29, 0.719);
  if (i.big) {
    box(white, -dir * 0.37, 0.653, 0, 1.47, 0.75, 0.78);
    box(c, -dir * 0.37, 0.56, 0, 1.49, 0.134, 0.79);
    box(c, dir * 0.733, 0.552, 0, 0.656, 0.567, 0.7);
    box(0x27435c, dir * 0.765, 0.67, 0, 0.62, 0.24, 0.708);
  } else {
    box(0x264866, -dir * 0.063, 0.561, 0, 0.867, 0.285, 0.64);
    box(c, -dir * 0.068, 0.715, 0, 0.843, 0.075, 0.645);
    box(c, -dir * 0.13, 0.587, 0, 0.066, 0.242, 0.656);
  }
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      add(
        pole,
        ink,
        a * l * 0.313,
        0.158,
        s * 0.342,
        0.326,
        0.109,
        0.326,
        0,
        Math.PI / 2,
      );
      add(
        pole,
        0xd9e7e3,
        a * l * 0.313,
        0.158,
        s * 0.403,
        0.169,
        0.024,
        0.169,
        0,
        Math.PI / 2,
      );
    }
    box(0xffffcc, (dir * l) / 2, 0.36, s * 0.218, 0.03, 0.121, 0.17);
    box(red, (-dir * l) / 2, 0.335, s * 0.228, 0.03, 0.105, 0.144);
  }
}
function trainModel(dir) {
  for (let k = -1; k <= 1; k++) {
    const x = k * 2.71,
      c = k === dir ? 0xff9911 : 0xeb4436;
    box(ink, x, 0.212, 0, 2.53, 0.27, 0.71);
    box(c, x, 0.656, 0, 2.636, 0.758, 0.845);
    box(white, x, 1.071, 0, 2.648, 0.114, 0.872);
    box(white, x, 0.48, 0, 2.64, 0.094, 0.86);
    for (let j = -2; j <= 2; j++)
      box(0x244466, x + 0.49 * j, 0.798, 0, 0.386, 0.275, 0.871);
    if (k === dir) {
      box(ink, x + dir * 1.32, 0.773, 0, 0.05, 0.28, 0.74);
      box(white, x + dir * 1.33, 0.485, 0, 0.058, 0.116, 0.58);
    }
  }
}
function street(z, water, t, width = 42) {
  add(
    floor,
    water ? 0x1fafe0 : 0x505668,
    0,
    water ? -0.24 : -0.132,
    z,
    width,
    0.25,
    1.01,
  );
  for (let x = -width / 2; x < width / 2; x += 1.55) {
    if (water)
      add(
        floor,
        0x7beaff,
        x + Math.sin(t + z + x) * 0.29,
        -0.108,
        z + 0.34 * Math.sin(x * 34 + z),
        0.26,
        0.013,
        0.048,
      );
    else add(floor, 0xfff3c6, x, 0.002, z + 0.477, 0.797, 0.012, 0.049);
  }
}
function log(i) {
  const l = i.len;
  add(pole, 0x9c4d21, 0, 0.004, 0, 0.534, l, 0.534, Math.PI / 2);
  for (const a of [-1, 1]) {
    add(pole, 0xffb859, (a * l) / 2, 0.007, 0, 0.487, 0.02, 0.487, Math.PI / 2);
    box(0x713e24, a * l * 0.35, 0.228, 0, 0.061, 0.063, 0.296);
  }
}
function meadow(t, id, small) {
  const rand = random(481);
  origin();
  add(floor, 0x91d934, 0, -0.145, 3, 55, 0.29, 11);
  for (let n = 3; n <= 4; n++) {
    street(-n, false, t, 55);
    for (let j = -3; j <= 3; j++) {
      const dir = n === 3 ? 1 : -1;
      origin(j * 6 + ((t * 1.08) % 6) * dir + (n === 3 ? 2 : -1), 0, -n, 1, 0);
      car({ style: (j + n + 2) % 5, len: 1.4 }, dir);
    }
    origin();
  }
  add(floor, 0x76c842, 0, -0.14, -12, 55, 0.27, 15);
  for (let i = 0; i < 84; i++) {
    const x = rand() * 43 - 21,
      z = -5.67 - rand() * 10;
    tree(x, z, 0.51 + rand() * 0.81, i % 3 ? 0 : 2);
  }
  for (let i = 0; i < 25; i++) {
    const x = rand() * 76 - 38;
    add(
      pine,
      i % 2 ? 0x68afbd : 0x65b0a6,
      x,
      0,
      -20 - rand() * 9,
      11,
      5 + rand() * 8,
      11,
    );
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 9 + Math.sin(t * 0.11) * 1.4;
    for (let k = -1; k <= 1; k++)
      ball(0xffffff, x + k * 1.28, 4 + (j % 2) * 0.72, -15, 3, k ? 1 : 2, 1.6);
  }
  for (let j = -14; j < 14; j++) {
    if (j >= -2 && j <= 1) continue;
    box(0xffe1a2, j, 0.391, -2, 0.144, 0.82, 0.168);
    for (let h of [0.26, 0.57])
      box(0xffedbd, j + 0.5, h, -2, 1.02, 0.136, 0.088);
  }
  for (let x of [-6, -4, 3.65, 5]) tree(x, -1.5, 1.32, 2);
  for (let j = 0; j < 215; j++) {
    const x = rand() * 14 - 8,
      z = rand() * 5 - 2.35;
    if (x * x + z * z < 1.17) continue;
    if (j % 3 === 0) flowers(x, z, 0.58 + rand() * 0.7, j / 3);
    else
      box(
        j % 2 ? 0x76bc30 : 0xb6e84e,
        x,
        0.006,
        z,
        0.076 + rand() * 0.21,
        0.013,
        0.061,
        -0.01,
        0,
        rand(),
      );
  }
  for (const x of [-2, 1.57, 2.1, -3.2]) {
    chunk(0x4eb331, x, 0.19, -1.24, 0.87, 0.77, 0.82);
    chunk(0x7dce2b, x + 0.31, 0.161, -1.03, 0.55, 0.52, 0.58);
  }
  origin(
    0,
    0,
    0,
    1,
    -0.23 + Math.sin(t * 0.81) * 0.105,
    Math.sin(t * 2) * 0.023,
  );
  bird(id, t, 0);
}
function course(run, id, t, length, overheadView) {
  const base = Math.floor(run.y);
  for (let n = base - Math.ceil(length * 0.53); n <= base + length; n++) {
    const r = run.row(n),
      z = -n,
      rand = random(n * 32143 + 4783),
      p = land[r.zone];
    origin();
    if (r.type === "grass") {
      add(floor, p[Math.abs(n) % 2], 0, -0.18, z, 48, 0.36, 1.005);
      for (const b of r.blocks) tree(b.x, z, 0.83, b.kind, r.zone);
      for (const side of [-1, 1])
        for (let j = 6; j <= 11; j++) {
          tree(j * side, z, 0.7 + rand() * 0.73, rand() < 0.5 ? 2 : 0, r.zone);
        }
      for (let j = -5; j <= 5; j++) {
        const x = j + rand() * 0.44 - 0.22;
        if (rand() < 0.25) flowers(x, z + 0.31, 0.78, Math.floor(rand() * 9));
        else
          add(floor, p[n % 2 ? 0 : 1], x, 0.01, z + 0.31, 0.19, 0.024, 0.133);
      }
    } else if (r.type === "rail") {
      add(floor, 0x887f78, 0, -0.161, z, 42, 0.31, 1.01);
      for (let x = -16; x <= 16; x += 0.46)
        add(floor, 0x543b39, x, 0.02, z, 0.21, 0.084, 0.91);
      for (const side of [-1, 1])
        box(0xc4cbd5, 0, 0.081, z + side * 0.236, 42, 0.077, 0.07);
      const tr = train(r, t);
      for (const x of [-3, 3, -6, 6]) {
        box(ink, x, 0.465, z + 0.395, 0.065, 0.87, 0.058);
        box(ink, x, 0.904, z + 0.395, 0.402, 0.262, 0.128);
        for (const a of [-1, 1])
          ball(
            (tr.warning || tr.active) && Math.sin(t * 19) * a > 0
              ? red
              : 0x752333,
            x + 0.092 * a,
            0.91,
            z + 0.476,
            0.138,
          );
      }
      for (const side of [-1, 1]) {
        const tilt = side * (tr.gate - 1) * 1.46;
        for (let k = 0; k < 6; k++) {
          const dist = (k + 0.5) * 0.31;
          box(
            k % 2 ? red : white,
            side * (6 - dist * Math.cos(tilt)),
            0.62 - side * dist * Math.sin(tilt),
            z + 0.47,
            0.32,
            0.09,
            0.09,
            tilt,
          );
        }
      }
      if (tr.warning)
        for (let j = -6; j <= 6; j++)
          box(0xff3924, j, 0.086, z, 0.52, 0.052, 0.105);
      if (tr.active) {
        origin(tr.x, 0.072, z);
        trainModel(r.dir);
      }
    } else {
      const water = r.type === "river";
      street(z, water, t);
      for (const i of r.items) {
        const x = at(r, i, t);
        if (
          Math.abs(x) >
          Math.min(
            12,
            cam.right + Math.abs(cam.position.x - (overheadView ? 0 : 3.6)) + 4,
          )
        )
          continue;
        origin(x, water ? 0.027 * Math.sin(4 * t + x) : 0, z);
        if (water) {
          log(i);
          for (const a of [-1, 1])
            add(
              floor,
              0x90ecff,
              -r.dir * (i.len * 0.47 + 0.16),
              -0.116,
              a * 0.23,
              0.32,
              0.042,
              0.088,
              0,
              0,
              -a * r.dir * 0.29,
            );
        } else car(i, r.dir);
      }
    }
    if (r.egg !== null) {
      origin(r.egg, 0.43 + 0.11 * Math.sin(t * 4), z, 1, t);
      ball(0x10cbff, 0, 0, 0, 0.45, 0.61, 0.45);
      add(pole, white, 0, -0.05, 0, 0.461, 0.079, 0.461);
      for (let k = 0; k < 3; k++)
        box(
          0xffef86,
          0.35 * Math.sin(k * 2),
          0.23 * Math.sin(t * 5 + k),
          0.35 * Math.cos(k * 2),
          0.084,
          0.084,
          0.084,
          t * 4,
        );
    }
    if (r.coin !== null) {
      origin(r.coin, 0.406 + 0.076 * Math.sin(t * 4 + n), z, 1, t * 2);
      add(pole, 0xff9a00, 0, 0, 0, 0.422, 0.099, 0.422, 0, Math.PI / 2);
      add(pole, 0xffe217, 0, 0, 0, 0.332, 0.122, 0.332, 0, Math.PI / 2);
      box(0xffb500, 0, 0, 0, 0.084, 0.219, 0.136);
    }
  }
  const j = run.jump;
  const heightAt = (n) => (run.row(n).type === "river" ? 0.26 : 0);
  const u = j ? j.time / 0.18 : 1;
  const height = j
    ? heightAt(j.b) * (1 - u) + heightAt(j.y) * u
    : heightAt(run.y);
  const turn = j
    ? Math.atan2(
        Math.sin(run.fromFace - run.face),
        Math.cos(run.fromFace - run.face),
      ) *
      (1 - u) ** 2
    : 0;
  const age = (t - run.landed) / 0.27;
  origin(run.x, height, -run.y);
  if (run.slow > 0)
    for (let i = 0; i < 8; i++) {
      const a = i * 0.7854 + t * 4;
      box(
        0x20edff,
        Math.sin(a) * 0.49,
        0.13 + run.h,
        Math.cos(a) * 0.49,
        0.115,
        0.071,
        0.115,
        a,
      );
    }
  if (age < 1)
    for (let k = 0; k < 7; k++) {
      const a = (k * 6.28) / 7;
      box(
        height ? 0x99efff : white,
        Math.cos(a) * (0.25 + 0.33 * age),
        0.08 + 0.14 * Math.sin(age * Math.PI),
        Math.sin(a) * (0.25 + 0.33 * age),
        0.079 * (1 - age),
        0.085 * (1 - age),
        0.075 * (1 - age),
        age * 4,
      );
    }
  origin(run.x, run.h + height, -run.y, 0.61, run.face + turn, -run.h * 0.22);
  bird(id, t, run.h);
}
let w,
  h,
  low = false,
  dpr = 1.6,
  focus = 0,
  lateral = 0,
  lastMenu;
export function resize() {
  w = innerWidth;
  h = innerHeight;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, dpr, Math.sqrt(2300000 / (w * h))),
  );
  renderer.setSize(w, h, false);
}
// Lower fill rate and shadow work only after sustained missed frames.
export function reduce() {
  if (low) return;
  if (Math.min(devicePixelRatio, dpr) > 1.05) dpr = 1;
  else if (dpr > 1) dpr = 0.82;
  else {
    low = true;
    dpr = 0.67;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    renderer.shadowMap.type = T.BasicShadowMap;
    mat.needsUpdate = true;
  }
  resize();
}
resize();
addEventListener("resize", resize);
export function draw(run, t, id, dt, overhead) {
  for (const m of meshes) m.count = 0;
  const menu = !run,
    aspect = w / h,
    small = aspect < 0.93;
  const camera = menu ? titleCam : cam;
  if (lastMenu !== menu) {
    world.fog = menu ? new T.FogExp2(0xbbefff, 0.054) : null;
    const radius = menu ? 6 : 12;
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
    });
    sun.shadow.camera.updateProjectionMatrix();
    lastMenu = menu;
  }
  let cx = 0,
    cz = 0;
  if (menu) {
    const dist = small
      ? Math.max(8.55, 3.86 / aspect)
      : Math.max(5.42, 6 / aspect);
    camera.position.set(0.317 * dist, 0.91 + dist * 0.212, 0.93 * dist);
    camera.lookAt(0, 0.91, 0);
    camera.aspect = aspect;
    camera.setViewOffset(
      w,
      h,
      small ? 0 : -w * 0.199,
      small ? -h * 0.002 : -h * 0.006,
      w,
      h,
    );
    meadow(t, id, small);
  } else {
    const span = Math.max(8.4, Math.min(16, 12 / aspect)),
      width = span * aspect;
    const angle = overhead ? 0.001 : 0.225;
    const targetX = run.x * Math.min(1, Math.max(0, (15 - width) / 7));
    if (!run.t) {
      focus = 0;
      lateral = 0;
    }
    const factor = 1 - Math.exp(-dt * 10);
    focus += (run.y - focus) * factor;
    lateral += (targetX - lateral) * factor;
    cz = -focus - span * 0.2;
    cx = lateral - (overhead ? 0 : span * 0.06);
    Object.assign(cam, {
      left: -width / 2,
      right: width / 2,
      top: span / 2,
      bottom: -span / 2,
    });
    cam.position.set(
      cx + angle * 16,
      overhead ? 22 : 16,
      cz + (overhead ? 6 : 12),
    );
    cam.lookAt(cx, 0, cz);
    course(
      run,
      id,
      run.t,
      Math.ceil(span * 0.74 + Math.min(3, width * 0.12) + 3),
      overhead,
    );
  }
  sun.target.position.set(cx, 0, cz);
  sun.position.set(cx - 6, 12, cz + 6);
  camera.updateProjectionMatrix();
  for (const m of meshes) {
    if (m.count > m.instanceMatrix.count) throw Error("Scene capacity");
    m.instanceMatrix.clearUpdateRanges();
    if (m.count) m.instanceMatrix.addUpdateRange(0, m.count * 16);
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) {
      m.instanceColor.clearUpdateRanges();
      if (m.count) m.instanceColor.addUpdateRange(0, m.count * 3);
      m.instanceColor.needsUpdate = true;
    }
  }
  renderer.render(world, camera);
}
