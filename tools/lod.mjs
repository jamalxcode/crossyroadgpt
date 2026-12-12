// Build with Node and meshoptimizer 1.3.0. The browser only needs the index lists.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { MeshoptSimplifier as opt } from "meshoptimizer";
await opt.ready;
const output = {};
for (const file of readdirSync("art").sort()) {
  if (
    !file.endsWith(".glb") ||
    ["chicken.glb", "timber.glb", "palm.glb", "freight.glb"].includes(file)
  )
    continue;
  const raw = readFileSync("art/" + file);
  const end = 20 + raw.readUInt32LE(12);
  const json = JSON.parse(raw.subarray(20, end));
  function read(index, components) {
    const a = json.accessors[index],
      b = json.bufferViews[a.bufferView];
    if (a.componentType !== 5123) throw Error("Expected unsigned short");
    const start = end + 8 + (b.byteOffset || 0) + (a.byteOffset || 0);
    const arr = [];
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < components; k++)
        arr.push(
          raw.readUInt16LE(
            start + i * (b.byteStride || components * 2) + 2 * k,
          ),
        );
    return arr;
  }
  output[file.slice(0, -4)] = json.meshes.flatMap((mesh) =>
    mesh.primitives.map((p) => {
      const indices = new Uint32Array(read(p.indices, 1));
      const positions = new Float32Array(read(p.attributes.POSITION, 3));
      const target = Math.max(96, Math.floor((indices.length * 0.21) / 3) * 3);
      const [result] = opt.simplify(indices, positions, 3, target, 0.08, [
        "Permissive",
        "Prune",
      ]);
      console.log(file, indices.length / 3, result.length / 3);
      return result.length > 0 && result.length < indices.length * 0.85
        ? { count: indices.length, faces: [...result] }
        : null;
    }),
  );
}
writeFileSync("art/lod.json", JSON.stringify(output));
