import { Box3, Matrix4, Mesh, Ray, Vector3 } from "three";
import { plain } from "./exhibits.js";

const RUN = 96 * 3;
const back = new Matrix4();
const local = new Ray();
const hit = new Vector3();

/** Boxes around each short run of triangles. Neighbours in the file are neighbours in space, so the boxes stay small. */
async function boxes({ index: { array: index }, attributes: { position } }, pause) {
  const points = plain(position);
  const list = [];
  for (let start = 0; start < index.length; start += RUN) {
    // About a millisecond of work at a time.
    if (start % (RUN * 200) === 0) await pause();
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let i = start; i < Math.min(index.length, start + RUN); i++) for (let k = 0; k < 3; k++) {
      const value = points[index[i] * 3 + k];
      if (value < low[k]) low[k] = value;
      if (value > high[k]) high[k] = value;
    }
    list.push(new Box3(new Vector3(...low), new Vector3(...high)));
  }
  return list;
}

function raycast(raycaster, hits) {
  const { geometry } = this;
  const { runs } = geometry.userData;
  if (!runs) return;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  local.copy(raycaster.ray).applyMatrix4(back.copy(this.matrixWorld).invert());
  if (!local.intersectsSphere(geometry.boundingSphere)) return;
  const { start, count } = geometry.drawRange;
  runs.forEach((box, i) => {
    if (!local.intersectBox(box, hit)) return;
    geometry.setDrawRange(i * RUN, RUN);
    Mesh.prototype.raycast.call(this, raycaster, hits);
  });
  geometry.setDrawRange(start, count);
}

/** Pointing at a detailed model then tests a few hundred triangles instead of all of them. */
export async function sortForPicking(group, pause) {
  const meshes = [];
  group.traverse((mesh) => {
    if (mesh.isMesh && !mesh.isInstancedMesh && mesh.geometry.index?.count > RUN * 4) meshes.push(mesh);
  });
  for (const mesh of meshes) mesh.raycast = raycast;
  for (const { geometry } of meshes) geometry.userData.runs ??= await boxes(geometry, pause);
}
