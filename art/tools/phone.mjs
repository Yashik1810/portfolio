// phone.mjs <stop>... : assets/scene/<stop>.glb -> <stop>.s.glb, the same model with fewer triangles for small screens
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, dequantize, prune, quantize, reorder, simplifyPrimitive, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { statSync } from "node:fs";

const folder = new URL("../../assets/scene/", import.meta.url).pathname;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const triangles = (part) => part.getIndices().getCount() / 3;

for (const name of process.argv.slice(2)) {
  const doc = await io.read(`${folder}${name}.glb`);
  await doc.transform(dequantize());
  let [before, after] = [0, 0];
  for (const mesh of doc.getRoot().listMeshes()) {
    const parts = mesh.listPrimitives();
    const { far } = mesh.getExtras();
    // The list for far away is made again below, over the new points.
    if (far) for (const part of parts.splice(far)) { mesh.removePrimitive(part); part.dispose(); }
    // Parts that share points get their own, so that each can lose some.
    for (const part of parts) for (const kind of part.listSemantics()) if (part.getAttribute(kind).listParents().length > 2) part.setAttribute(kind, part.getAttribute(kind).clone());
    for (const part of parts) {
      const count = triangles(part);
      before += count;
      if (count > 300) simplifyPrimitive(part, { simplifier: MeshoptSimplifier, ratio: 0.42, error: far ? 0.0012 : 0.003 });
      after += triangles(part);
    }
  }
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), weld(), dedup({ propertyTypes: ["Accessor"] }), reorder({ encoder: MeshoptEncoder, target: "size" }));
  for (const mesh of doc.getRoot().listMeshes()) {
    if (!mesh.getExtras().far) continue;
    for (const part of mesh.listPrimitives()) {
      const lighter = doc.createPrimitive().setMaterial(part.getMaterial()).setMode(part.getMode());
      for (const kind of part.listSemantics()) lighter.setAttribute(kind, part.getAttribute(kind));
      const all = new Uint32Array(part.getIndices().getArray());
      const [kept] = MeshoptSimplifier.simplify(all, new Float32Array(part.getAttribute("POSITION").getArray()), 3, Math.floor(all.length * 0.45 / 3) * 3, 0.03, ["Prune", "ErrorAbsolute"]);
      mesh.addPrimitive(lighter.setIndices(doc.createAccessor().setType("SCALAR").setArray(kept)));
    }
  }
  await doc.transform(quantize({ quantizePosition: 14, quantizeTexcoord: 12, quantizeNormal: 8 }), prune({ keepAttributes: true, keepLeaves: true }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(`${folder}${name}.s.glb`, doc);
  const size = (file) => Math.round(statSync(`${folder}${file}.glb`).size / 1024);
  console.log(`${name}: ${before} -> ${after} triangles, ${size(name)} -> ${size(`${name}.s`)} KB`);
}
