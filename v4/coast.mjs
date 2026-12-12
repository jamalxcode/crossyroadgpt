import { cast } from "./sim.mjs";
import * as T from "../three.js";
import { GLTFLoader } from "../loader.mjs";

const vehicles = [
  "red-sedan-car",
  "white-suv",
  "yellow-taxi-cab",
  "blue-pickup-truck",
  "black-and-white-police-car",
  "white-box-truck",
];
const scenery = ["palm", "fire_hydrant", "street_lamp_02", "shrub"];
const gltf = new GLTFLoader(),
  textures = new T.TextureLoader();
const object = new T.Object3D(),
  matrix = new T.Matrix4(),
  tint = new T.Color();
function pose(x, y, z, w, h, d, angle) {
  object.position.set(x, y, z);
  object.scale.set(w, h, d);
  object.rotation.set(0, angle, 0);
  object.updateMatrix();
  return object.matrix;
}
function gradient() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [i, a] of [
    [0, 1],
    [0.22, 0.6],
    [0.56, 0.15],
    [1, 0],
  ])
    g.addColorStop(i, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function photo(name, normal = false) {
  const tex = textures.load("../art/" + name + ".webp");
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  if (!normal) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export async function coastline(world) {
  const sky = photo("coast");
  sky.mapping = T.EquirectangularReflectionMapping;
  world.environment = sky;
  const batches = [],
    props = {};
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    sphere = new T.Sphere();
  function visible(x, y, z, r) {
    sphere.center.set(x, y, z);
    sphere.radius = r;
    return frustum.intersectsSphere(sphere);
  }
  function create(geo, mat, cap, cast = true) {
    const mesh = new T.InstancedMesh(geo, mat, cap);
    mesh.count = 0;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    world.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  function put(mesh, m, col = 0xffffff) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, m);
    mesh.setColorAt(mesh.count++, tint.set(col));
  }
  // Preserve the GLB node transform, including quantized-position decoding.
  async function load(key) {
    const { scene } = await gltf.loadAsync("../art/" + key + ".glb");
    const car = vehicles.includes(key);
    const parent = new T.Group();
    parent.add(scene);
    if (car) parent.rotation.y = Math.PI / 2;
    parent.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(parent),
      size = box.getSize(new T.Vector3()),
      center = box.getCenter(new T.Vector3());
    const norm = new T.Matrix4().makeTranslation(
      -center.x,
      -box.min.y,
      -center.z,
    );
    const parts = [];
    parent.traverse((o) => {
      if (!o.isMesh) return;
      const mat = o.material;
      if (car) {
        mat.roughness = 0.34;
        mat.metalness = 0.25;
        mat.envMapIntensity = 1.25;
      } else {
        mat.metalness = 0.03;
        mat.roughness = 0.84;
      }
      if (key === "palm" || key === "shrub") {
        mat.side = T.DoubleSide;
        mat.alphaTest = 0.43;
        mat.transparent = false;
      }
      const mesh = create(o.geometry, mat, car ? 70 : 120);
      parts.push({ mesh, transform: norm.clone().multiply(o.matrixWorld) });
    });
    props[key] = { size, parts };
  }
  function place(key, x, y, z, s, a = 0, col = 0xffffff) {
    const p = props[key];
    if (!p) return;
    const vehicle = vehicles.includes(key);
    const k = s / (vehicle || key === "freight" ? p.size.x : p.size.y);
    const base =
      key === "timber"
        ? pose(x, y, z, s / p.size.x, 1, 1, a)
        : pose(
            x,
            y,
            z,
            k,
            vehicle ? k * 1.08 : k,
            vehicle ? Math.min(0.78 / p.size.z, k * 1.09) : k,
            a,
          );
    for (const part of p.parts)
      put(part.mesh, matrix.multiplyMatrices(base, part.transform), col);
  }
  const halo = gradient();
  const plane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  const shade = create(
    plane,
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      color: 0x09021a,
      opacity: 0.95,
    }),
    170,
    false,
  );
  const glow = create(
    plane,
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
    360,
    false,
  );
  const flare = create(new T.PlaneGeometry(), glow.material, 280, false);
  const light = create(
    new T.SphereGeometry(0.5, 6, 4),
    new T.MeshBasicMaterial({ toneMapped: false }),
    320,
    false,
  );
  const pool = (x, z, w, d, c, y = 0.022) =>
    put(glow, pose(x, y, z, w, 1, d, 0), c);
  function shadow(x, z, w, d, y = 0.015) {
    put(shade, pose(x, y, z, w, 1, d, 0));
  }
  function lamp(x, y, z, c, s) {
    put(light, pose(x, y, z, s * 0.43, s * 0.21, s * 0.47, 0), c);
    put(flare, pose(x, y, z, s * 2.8, s * 2.8, 1, 0), c);
  }
  const strips = {};
  for (const name of ["asphalt", "grass", "gravel"]) {
    const geometry = new T.BoxGeometry(42, 0.23, 1.003);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 14, uv.getY(i) / 3);
    const wet = name === "asphalt";
    const surface = new T.MeshStandardMaterial({
      map: photo(name + "_diff"),
      normalMap: photo(name + "_nor", true),
      normalScale: new T.Vector2(0.52, 0.52),
      roughness: wet ? 0.35 : 0.94,
      metalness: wet ? 0.22 : 0,
      envMapIntensity: wet ? 1.6 : 0.26,
    });
    strips[name] = create(geometry, surface, 40, false);
  }
  function ground(name, z, c = 0xffffff) {
    put(strips[name], pose(0, -0.116, z, 1, 1, 1, 0), c);
  }
  const ocean = new T.MeshStandardMaterial({
    color: 0x007595,
    roughness: 0.19,
    metalness: 0.28,
    normalMap: photo("asphalt_nor", true),
    normalScale: new T.Vector2(0.54, 1.15),
    envMapIntensity: 1.75,
  });
  ocean.normalMap.repeat.set(8, 0.25);
  const river = create(new T.BoxGeometry(42, 0.25, 1.01), ocean, 24, false);
  function water(z, t) {
    ocean.normalMap.offset.set(t * 0.037, t * 0.061);
    put(river, pose(0, -0.24, z, 1, 1, 1, 0));
  }
  function car(i, dir, x, z, t) {
    if (!visible(x, 0.25, z, i.len * 0.55 + 0.3)) return;
    const key = vehicles[i.big ? 5 : i.style],
      l = i.len;
    place(key, x, 0, z, l, dir < 0 ? Math.PI : 0);
    shadow(x, z, l * 1.62, 1.16);
    const front = x + dir * l * 0.49,
      back = x - dir * l * 0.49;
    for (const a of [-1, 1]) {
      lamp(front, 0.165, z + a * 0.21, 0xffebbc, 0.115);
      lamp(back, 0.18, z + a * 0.21, 0xff182d, 0.089);
      pool(front + dir * 0.25, z + a * 0.21, 1.2, 0.41, 0x9f603a);
    }
    pool(back - dir * 0.085, z, 0.84, 0.73, 0x98202c);
    if (key === vehicles[4]) {
      const c = Math.sin(t * 16) > 0 ? 0xff1044 : 0x006bff;
      lamp(x, 0.49, z, c, 0.29);
      pool(x, z, 2.9, 2.25, c);
    }
  }
  function prop(kind, x, z, s, zone) {
    if (!visible(x, s * 0.5, z, s * 0.8)) return;
    const key = scenery[kind],
      col = [
        0xd7ffcb, 0xda92ff, 0x6de758, 0xb9d48b, 0xbfd199, 0xef9f55, 0xe6ffff,
        0x52ffaa,
      ][zone];
    place(
      key,
      x,
      0,
      z,
      s,
      x * 11 + z,
      kind === 0 || kind === 3 ? col : 0xffffff,
    );
    shadow(x, z, 1.35, 0.96);
    if (kind === 2) {
      const c = x > 0 ? 0x00d9ff : 0xff2969;
      lamp(x, s * 0.94, z, c, 0.32);
      pool(x, z, 3.5, 2.4, c);
    }
  }
  const rig = new T.Group();
  world.add(rig);
  const edge = new T.DirectionalLight(0xff4582, 3.3);
  edge.position.set(4, 3, -6);
  world.add(edge);
  const fill = new T.DirectionalLight(0x64dfff, 1.82);
  fill.position.set(4, 2, 1);
  world.add(fill);
  const hen = await gltf.loadAsync("../art/chicken.glb");
  const body = hen.scene;
  const holder = new T.Group();
  holder.add(body);
  rig.add(holder);
  const feathers = [];
  body.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material;
      m.alphaTest = 0.4;
      m.transparent = false;
      m.side = T.DoubleSide;
      m.roughness = 0.75;
      if (!/eye/i.test(m.name)) feathers.push(m);
    }
  });
  const mixer = new T.AnimationMixer(body);
  const action = (name) =>
    mixer.clipAction(hen.animations.find((a) => a.name === name)).play();
  const idle = action("Idle1"),
    walk = action("Walk");
  walk.weight = 0;
  mixer.update(0.01);
  body.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(body, true);
  const mid = bounds.getCenter(new T.Vector3());
  holder.position.set(-mid.x, -bounds.min.y, -mid.z);
  const unit = 1 / (bounds.max.y - bounds.min.y);
  let lastSkin = -1;
  function bird(id, x, y, z, face, height, hop, dt, menu) {
    if (lastSkin !== id) {
      for (const m of feathers) m.color.set(cast[id][3]);
      lastSkin = id;
    }
    rig.position.set(x, y, z);
    rig.scale.setScalar(height * unit * (id === 9 ? 0.8 : 1));
    rig.rotation.set(-hop * 0.18, face, hop * 0.13, "YXZ");
    walk.weight = hop ? 1 : 0;
    idle.weight = 1 - walk.weight;
    walk.timeScale = 2.6;
    mixer.update(dt);
    shadow(
      x,
      z,
      height * 1.32,
      height * 0.75,
      menu ? 0.01 : Math.max(0.02, y - hop + 0.02),
    );
    if (!menu)
      pool(x, z, 1.18, 1.18, 0xffad42, Math.max(0.021, y - hop + 0.021));
  }
  const lod = fetch("../art/lod.json")
    .then((r) => r.json())
    .catch(() => ({}));
  const ready = Promise.all(
    [...vehicles, ...scenery, "timber", "freight"].map(load),
  );
  return {
    ready,
    lite() {
      lod.then((lists) => {
        for (const [name, parts] of Object.entries(lists)) {
          for (const { mesh } of props[name]?.parts || []) {
            const geo = mesh.geometry;
            const candidate = parts.find(
              (part) => part?.count === geo.index.count,
            );
            if (
              candidate &&
              candidate.faces.every((i) => i < geo.attributes.position.count)
            ) {
              geo.setIndex(candidate.faces);
              geo.setDrawRange(0, candidate.faces.length);
            }
          }
        }
      });
      for (const m of batches) {
        const src = m.material;
        if (!src.isMeshStandardMaterial) continue;
        m.material = new T.MeshPhongMaterial({
          map: src.map,
          side: src.side,
          color: src.color,
          vertexColors: src.vertexColors,
          alphaTest: src.alphaTest,
          shininess: 12,
          specular: 0x171322,
        });
      }
    },
    train(x, z, dir) {
      place("freight", x, 0.12, z, 8.04, dir > 0 ? 0 : Math.PI);
      lamp(x + dir * 4.03, 0.62, z, 0xffffcf, 0.35);
      pool(x + dir * 4.25, z, 2.16, 0.85, 0xffaa53, 0.14);
    },
    log(x, y, z, len) {
      place("timber", x, y - 0.25, z, len);
    },
    view(camera) {
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        view.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    },
    prop,
    bird,
    car,
    ground,
    water,
    begin(menu) {
      for (const m of batches) m.count = 0;
      edge.intensity = menu ? 4.8 : 1.55;
      fill.intensity = menu ? 1.65 : 0.95;
    },
    finish() {
      for (const m of batches) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
