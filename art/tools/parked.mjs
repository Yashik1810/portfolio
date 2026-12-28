// parked.mjs : assets/scene/cart-lo.glb -> cart-min.glb, the carts that wait in line on a phone, with a third of the triangles.
// Needs gltfpack on the PATH. The wheels are left out, because their spokes need the triangles of cart-lo.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dequantize, prune, quantize, reorder, transformMesh } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const folder = fileURLToPath(new URL("../../assets/scene/", import.meta.url));
const spare = mkdtempSync(join(tmpdir(), "parked-"));
const rough = join(spare, "rough.glb");
execFileSync("gltfpack", ["-i", `${folder}cart-lo.glb`, "-o", rough, "-kn", "-ke", "-km", "-kv", "-vtf", "-cc", "-si", "0.35", "-sa"]);

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(rough);
await doc.transform(dequantize());
// The site expects one mesh on each named part, and gltfpack puts it one level down.
for (const part of doc.getRoot().listScenes()[0].listChildren()) {
  const [child] = part.listChildren();
  const mesh = child.getMesh();
  transformMesh(mesh, child.getMatrix());
  part.setMesh(mesh);
  child.dispose();
  if (part.getName().startsWith("wheels")) part.dispose();
}
await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ quantizePosition: 14, quantizeTexcoord: 12, quantizeNormal: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(`${folder}cart-min.glb`, doc);
rmSync(spare, { recursive: true });
