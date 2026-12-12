import { coastline } from "./coast.mjs";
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
  sun = new T.DirectionalLight(0xffcb96, 2.8);
world.add(new T.HemisphereLight(0xffe1cc, 0x695188, 1.32), sun, sun.target);
sun.castShadow = true;
const city = await coastline(world);
await city.ready;
const chase = new T.PerspectiveCamera(50, 1, 0.1, 77);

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
  pole = batch(new T.CylinderGeometry(0.5, 0.5, 1, 10), 900),
  floor = batch(new T.BoxGeometry(), 1800, false);
const meshes = [cube, orb, pole, floor];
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
  ball = (...a) => add(orb, ...a);
const white = 0xfff9e8,
  ink = 0x242135,
  gold = 0xffac12,
  red = 0xf22430;
export const birds = ["Sunny", "Pepper", "Bluebell", "Goldie", "Mint"];
export const costs = [0, 5, 12, 20, 32];
function street(z, water, t) {
  if (water) city.water(z, t);
  else {
    city.ground("asphalt", z);
    for (let x = -14; x <= 14; x += 1.6)
      add(floor, 0xffe5a4, x, 0.002, z + 0.482, 0.8, 0.009, 0.033);
  }
}
function course(run, id, t, length, overheadView, dt) {
  const base = Math.floor(run.y);
  for (
    let n = base - (overheadView ? Math.ceil(length * 0.53) : 5);
    n <= base + length;
    n++
  ) {
    const r = run.row(n),
      z = -n,
      rand = random(n * 32143 + 4783);
    origin();
    if (r.type === "grass") {
      const tones = [0x93bc8a, 0xffb26a, 0xd4e2ff, 0xc99468];
      city.ground("grass", z, tones[r.zone]);
      const heights = [1.82, 0.57, 1.48, 0.68];
      for (const b of r.blocks)
        city.prop(b.kind, b.x, z, heights[b.kind], r.zone);
      for (const side of [-1, 1]) {
        if (!low || n <= base + 5) city.prop(3, side * 6, z, 0.64, r.zone);
        if (n % 3 === 0) city.prop(2, side * 6.48, z, 2.2, r.zone);
        else
          city.prop(0, side * (6.6 + rand()), z, 2.65 + rand() * 1.5, r.zone);
        if (!low && !overheadView && n > base + 2)
          city.prop(0, side * 9, z, 4 + rand() * 2, r.zone);
      }
    } else if (r.type === "rail") {
      city.ground("gravel", z);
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
        city.train(tr.x, z, r.dir);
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
          city.log(x, 0.027 * Math.sin(4 * t + x), z, i.len);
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
        } else city.car(i, r.dir, x, z, t);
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
  city.bird(
    id,
    run.x,
    run.h + height,
    -run.y,
    run.face + turn,
    0.94,
    run.h,
    dt,
    false,
  );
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
    renderer.shadowMap.enabled = false;
    city.lite();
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
  const camera = menu ? titleCam : overhead ? cam : chase;
  city.begin(menu);
  if (lastMenu !== menu) {
    world.fog = menu ? null : new T.FogExp2(0xe48c89, 0.037);
    const radius = menu ? 6 : 12;
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
    });
    sun.shadow.camera.updateProjectionMatrix();
    document.body.classList.toggle("course", !menu);
    lastMenu = menu;
  }
  let cx = 0,
    cz = 0;
  if (menu) {
    const dist = small
      ? Math.max(9.1, 3.8 / aspect)
      : Math.max(5.35, 6 / aspect);
    camera.position.set(0, 0.93 + dist * 0.105, dist);
    camera.lookAt(0, 0.93, 0);
    camera.aspect = aspect;
    camera.setViewOffset(
      w,
      h,
      small ? 0 : -w * 0.207,
      small ? -h * 0.008 : -h * 0.022,
      w,
      h,
    );
    city.bird(id, 0, 0, 0, -0.97 + 0.16 * Math.sin(t * 0.65), 2, 0, dt, true);
  } else {
    world.fog.density = overhead ? 0.008 : 0.043;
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
    if (!overhead) {
      const distance = Math.min(11.4, Math.max(6.4, 7.6 / aspect));
      const offset = distance * 0.255;
      cx = lateral;
      cz = -focus;
      chase.aspect = aspect;
      chase.position.set(
        cx + distance * 0.12,
        distance * 0.665,
        cz + distance * 0.72,
      );
      chase.lookAt(cx - 0.12 * offset, 0, cz - offset);
    }
    city.view(camera);
    course(
      run,
      id,
      run.t,
      overhead ? Math.ceil(span * 0.72 + 4) : 18,
      overhead,
      dt,
    );
  }
  sun.target.position.set(cx, 0, cz);
  sun.position.set(cx - 8, menu ? 5 : 8, cz + (menu ? 4 : -7));
  city.finish();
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
