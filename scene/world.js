import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DataTexture, Group, InstancedMesh, LOD, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RedFormat, RepeatWrapping, TubeGeometry, Vector3
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GAUGE, RAIL_DROP } from "./cart.js";
import { seeded } from "./kit.js";
import { texture } from "./exhibits.js";
import { SLOPE, floorAt, near, path, stations } from "./layout.js";
import { wornMaterial } from "./light.js";
import { glow } from "./textures.js";

const up = new Vector3(0, 1, 0);
const matrix = new Matrix4();
const rotation = new Quaternion();
const one = new Vector3(1, 1, 1);
const tilt = Math.atan(SLOPE);
const TILE = 16;

/**
 * Light spills off each stop onto the hall floor around it, and the floor right under a stop stays dark.
 * It never changes, so it is worked out once into a small picture of the hall from above.
 */
const HALL = { x: -56, z: -210, width: 112, length: 256 };
let pools;
function pooledLight() {
  const [across, down] = [112, 256];
  const data = new Uint8Array(across * down);
  const soft = (value) => { const v = Math.min(1, Math.max(0, value)); return v * v * (3 - 2 * v); };
  for (const { at, size } of Object.values(stations)) for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const x = Math.abs(HALL.x + (i + 0.5) / across * HALL.width - at[0]) - size[0] / 2;
    const z = Math.abs(HALL.z + (j + 0.5) / down * HALL.length - at[2]) - size[1] / 2;
    const away = Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0);
    const light = Math.exp(-Math.max(away - 1.5, 0) * 0.105) * soft((away + 2.6) / 4.2);
    data[j * across + i] = Math.max(data[j * across + i], Math.round(light * 255));
  }
  const map = new DataTexture(data, across, down, RedFormat);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
function pooled(material, base = 0.3) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pools = { value: (pools ??= pooledLight()) };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 hallAt;").replace("#include <project_vertex>", `#include <project_vertex>
      vec4 inHall = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        inHall = instanceMatrix * inHall;
      #endif
      hallAt = ((modelMatrix * inHall).xz - vec2(${HALL.x.toFixed(1)}, ${HALL.z.toFixed(1)})) / vec2(${HALL.width.toFixed(1)}, ${HALL.length.toFixed(1)});`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 hallAt;
      uniform sampler2D pools;`).replace("#include <opaque_fragment>", `outgoingLight *= ${base.toFixed(2)} + texture2D(pools, hallAt).r * 0.95;
      // Bright reflections roll off softly, so the glossy floor never outshines a stop.
      outgoingLight /= 1.0 + 1.6 * max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `pooled-${base}`;
  return material;
}

/** The rail's real cross-section: a foot, a web, and a rounded head that carries the wheels. */
const RAIL = [[-0.075, 0], [0.075, 0], [0.075, 0.02], [0.018, 0.035], [0.018, 0.085], [0.042, 0.095], [0.042, 0.125], [0.03, 0.134], [-0.03, 0.134], [-0.042, 0.125], [-0.042, 0.095], [-0.018, 0.085], [-0.018, 0.035], [-0.075, 0.02]];
export function railGeometry(line, side, steps) {
  const positions = [];
  const normals = [];
  const point = new Vector3();
  const rows = [];
  for (let i = 0; i <= steps; i++) {
    const at = line.getPointAt(i / steps);
    const ahead = line.getTangentAt(i / steps);
    const across = ahead.clone().cross(up).normalize();
    rows.push({ at: at.addScaledVector(across, side).addScaledVector(up, -RAIL_DROP - 0.077), across, top: across.clone().cross(ahead) });
  }
  const put = ({ at, across, top }, [u, v]) => point.copy(at).addScaledVector(across, u).addScaledVector(top, v).toArray();
  const face = ({ across, top }, [nu, nv]) => across.clone().multiplyScalar(nu).addScaledVector(top, nv).toArray();
  for (let i = 0; i < steps; i++) for (let k = 0; k < RAIL.length; k++) {
    const [a, b] = [RAIL[k], RAIL[(k + 1) % RAIL.length]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const normal = [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
    const [p, q] = [rows[i], rows[i + 1]];
    for (const [row, corner] of [[p, a], [q, b], [p, b], [p, a], [q, a], [q, b]]) {
      positions.push(...put(row, corner));
      normals.push(...face(row, normal));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  return geometry;
}

export const railMetal = () => new MeshStandardMaterial({ color: "#b4b8ba", metalness: 1, roughness: 0.26 });
const inside = (point, spare) => Object.values(stations).some(({ at, size }) => Math.abs(point.x - at[0]) < size[0] / 2 + spare && Math.abs(point.z - at[2]) < size[1] / 2 + spare);

/** The line between the stops. Each stop brings its own sleepers, because they were lit with it. */
function tracks(parts, material, lite) {
  const group = new Group();
  // Rails are cut into lengths, so that only the ones in view are drawn.
  const pieces = 24;
  for (let i = 0; i < pieces; i++) {
    const stretch = { getPointAt: (t) => path.getPointAt((i + t) / pieces), getTangentAt: (t) => path.getTangentAt((i + t) / pieces) };
    // Both rails are one shape, so they take one draw.
    group.add(new Mesh(mergeGeometries([-GAUGE, GAUGE].map((side) => railGeometry(stretch, side, lite ? 30 : 48))), (group.userData.metal ??= railMetal())));
  }
  // The line begins a little behind the cart, at the buffer stop.
  const [first, ahead] = [path.getPointAt(0), path.getTangentAt(0)];
  const siding = { getPointAt: (t) => first.clone().addScaledVector(ahead, (t - 1) * 1.9), getTangentAt: () => ahead.clone() };
  for (const side of [-GAUGE, GAUGE]) group.add(new Mesh(railGeometry(siding, side, 2), group.userData.metal));
  const ties = [];
  const posts = [];
  // The same spacing as the sleepers that come with each stop, so that the two sets meet without a gap or a pair.
  const count = 801;
  for (let i = 0; i < count; i++) {
    const at = i / (count - 1);
    const point = path.getPointAt(at);
    if (inside(point, 0)) continue;
    const ahead = path.getTangentAt(at);
    ties.push([point, ahead]);
    if (i % 4) continue;
    const across = ahead.clone().cross(up).normalize();
    for (const side of [-0.55, 0.55]) posts.push([point.clone().addScaledVector(across, side), point.y - RAIL_DROP - 0.23 - floorAt(point.z)]);
  }
  // Sleepers come in stretches too.
  const stretch = 60;
  const sleepers = [];
  for (let i = 0; i < ties.length; i += stretch) sleepers.push(new InstancedMesh(parts.sleeper.geometry, material, Math.min(stretch, ties.length - i)));
  ties.forEach(([point, ahead], i) => {
    rotation.setFromUnitVectors(new Vector3(0, 0, 1), ahead);
    const across = new Vector3().crossVectors(up, ahead).normalize();
    rotation.setFromRotationMatrix(matrix.makeBasis(across, new Vector3().crossVectors(ahead, across), ahead));
    sleepers[Math.floor(i / stretch)].setMatrixAt(i % stretch, matrix.compose(point.clone().setY(point.y - RAIL_DROP - 0.099), rotation, one));
  });
  const legs = [];
  for (let i = 0; i < posts.length; i += stretch) legs.push(new InstancedMesh(parts.post.geometry, material, Math.min(stretch, posts.length - i)));
  posts.forEach(([point, height], i) => legs[Math.floor(i / stretch)].setMatrixAt(i % stretch, matrix.compose(new Vector3(point.x, floorAt(point.z), point.z), rotation.identity(), new Vector3(1, height, 1))));
  for (const mesh of [...sleepers, ...legs]) mesh.computeBoundingSphere();
  group.add(...sleepers, ...legs);
  return group;
}

/** Instances that switch to a simpler model at each of the `reaches`. `place` fills in one matrix. */
function crowd(shapes, material, count, reaches, place, sight) {
  const group = new LOD();
  shapes.forEach((part, i) => {
    const mesh = new InstancedMesh(part.geometry, material, count);
    for (let k = 0; k < count; k++) mesh.setMatrixAt(k, place(k));
    mesh.computeBoundingSphere();
    // The distance is measured from the middle of the group.
    if (!i) group.position.copy(mesh.boundingSphere.center);
    mesh.position.copy(group.position).negate();
    group.addLevel(mesh, reaches[i]);
  });
  if (sight) group.addLevel(new Group(), sight);
  return group;
}

/** The hall floor is one enormous circuit board, with real parts standing on it. */
function ground(parts, material, { map, orm }, lite) {
  const group = new Group();
  const [width, length] = [112, 256];
  for (const image of [map, orm]) image.repeat.set(width / TILE, length / TILE);
  const floor = new Mesh(new PlaneGeometry(width, length, 1, 1), pooled(new MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }), 0.22));
  floor.rotation.x = -Math.PI / 2 - tilt;
  floor.position.set(0, floorAt(-82), -82);
  group.add(floor);

  const random = seeded(52);
  const lean = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -tilt);
  const kinds = ["processor", "sink", "caps", "memory", "fan", "coils"];
  const weights = [0.2, 0.16, 0.24, 0.16, 0.12, 0.12];
  const bands = new Map();
  const small = [];
  const dark = [];
  for (let gz = 7; gz >= -37; gz--) for (let gx = -8; gx <= 8; gx++) {
    const x = gx * 5.2 + (random() - 0.5) * 0.9;
    const z = gz * 5.2 + (random() - 0.5) * 0.9;
    const choice = random();
    const spin = Math.floor(random() * 4) * Math.PI / 2;
    const scale = 0.86 + random() * 0.32;
    if (inside({ x, z }, 2.3) || (lite && (Math.abs(x) > 31 || (gx + gz) % 3 === 0))) continue;
    let index = 0;
    for (let sum = weights[0]; choice > sum && index < kinds.length - 1; sum += weights[index]) index++;
    const key = `${Math.floor((-z + 20) / 30)}:${kinds[index]}`;
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push([x, z, spin, scale]);
    dark.push([x, z, 5.4 * scale]);
    for (let i = 0; i < (lite ? 1 : 3); i++) small.push([x + 2.6 + (random() - 0.5) * 0.7, z + (i - 1) * 1.3, random() > 0.5]);
  }
  const stand = (x, z, spin, scale) => matrix.compose(new Vector3(x, floorAt(z), z), lean.clone().multiply(rotation.setFromAxisAngle(up, spin)), one.clone().multiplyScalar(scale));
  for (const [key, places] of bands) {
    const kind = key.split(":")[1];
    group.add(crowd([parts[kind], parts[`${kind}far`], parts[`${kind}min`]], material, places.length, lite ? [0, 22, 60] : [0, 34, 80], (i) => stand(...places[i]), lite && 140));
  }
  const strips = new Map();
  for (const place of small) {
    const key = Math.floor(place[1] / 30);
    strips.set(key, [...(strips.get(key) ?? []), place]);
  }
  for (const strip of strips.values()) {
    group.add(crowd([parts.small, parts.smallfar], material, strip.length, lite ? [0, 18] : [0, 30], (i) => stand(strip[i][0], strip[i][1], strip[i][2] ? Math.PI / 2 : 0, 1.7), lite ? 80 : 130));
  }
  // Soft contact shadows, so that the parts sit on the board instead of floating over it.
  const shadow = new MeshBasicMaterial({ color: "#000", alphaMap: glow, transparent: true, opacity: 0.85, depthWrite: false, fog: true });
  const under = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadow, dark.length);
  under.frustumCulled = false;
  dark.forEach(([x, z, wide], i) => under.setMatrixAt(i, matrix.compose(new Vector3(x, floorAt(z) + 0.03, z), lean, new Vector3(wide * 1.25, 1, wide * 1.25))));
  group.add(under);
  return group;
}

/** Server racks close in the hall on three sides. */
function walls(parts, { map, orm }, lite) {
  const group = new Group();
  const lit = wornMaterial(map, orm, { color: "#a8c6d4" });
  lit.onBeforeCompile = (shader) => {
    // The status lights were baked nearly white, so the brightest texels glow.
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vec3(0.35, 0.95, 1.25) * smoothstep(0.62, 0.8, diffuseColor.g) * 2.2;");
  };
  lit.customProgramCacheKey = () => "rack";
  const places = [];
  for (let i = 0; i < 31; i++) {
    const z = 30 - i * 7.6;
    places.push([-43 - (i % 3) * 0.9, z, Math.PI / 2], [43 + (i % 3) * 0.9, z, -Math.PI / 2]);
  }
  for (let i = -6; i <= 6; i++) places.push([i * 7.6, -199 - (Math.abs(i) % 2) * 1.2, 0], [i * 7.6, 37 + (Math.abs(i) % 2) * 1.2, Math.PI]);
  // Racks stand in short rows, so that only the rows in view are drawn, and the far ones use a simpler model.
  const rows = new Map();
  for (const place of places) {
    const key = `${Math.sign(Math.round(place[0] / 30))}:${Math.floor(place[1] / 34)}:${place[2]}`;
    rows.set(key, [...(rows.get(key) ?? []), place]);
  }
  for (const row of rows.values()) {
    group.add(crowd([parts.rack, parts.rackfar, parts.rackmin], lit, row.length * 3, lite ? [0, 22, 60] : [0, 40, 85], (i) => {
      const [x, z, angle] = row[Math.floor(i / 3)];
      return matrix.compose(new Vector3(x, floorAt(z) - 1 + (i % 3) * 14, z), rotation.setFromAxisAngle(up, angle), one);
    }, lite && 150));
  }
  // Light bars hang overhead between the rows.
  const spots = [];
  for (let i = 0; i < 10; i++) for (const x of [-27, -9, 9, 27]) spots.push([x, floorAt(8 - i * 21) + 33.6, 8 - i * 21]);
  const bars = new InstancedMesh(new BoxGeometry(9, 0.12, 0.5), new MeshBasicMaterial({ color: new Color("#dcefff").multiplyScalar(1.6) }), spots.length);
  bars.frustumCulled = false;
  spots.forEach((spot, i) => bars.setMatrixAt(i, matrix.makeTranslation(...spot)));
  group.add(bars);
  const roof = new Mesh(new PlaneGeometry(112, 256), new MeshBasicMaterial({ color: "#060b0f" }));
  roof.rotation.x = Math.PI / 2 - tilt;
  roof.position.set(0, floorAt(-82) + 40, -82);
  group.add(roof);
  return group;
}

/** Cables join the parts of Agenoria: queue to worker, and worker to database across the hall. */
function cables() {
  const group = new Group();
  const runs = [
    [["queue", 2.6, -0.3, -4.8], ["queue", 2.6, -1.3, -6.4], ["worker", -1.4, -1.6, 9.4], ["worker", -2.4, -1, 6], ["worker", -2.4, -0.3, 4.6]],
    [["worker", 5, -0.3, -1], ["worker", 6.6, -1.3, -1], ["bend", 0, -2.4, 16], ["database", 6.8, -1.3, 1], ["database", 5.2, -0.3, 1]]
  ];
  const tones = ["#0d0f11", "#24333d", "#9aa3a6", "#0d0f11"].map((color) => new MeshStandardMaterial({ color, roughness: 0.62 }));
  for (const [index, run] of runs.entries()) for (let strand = 0; strand < 4; strand++) {
    const shift = index ? [0, -strand * 0.12, strand * 0.26] : [strand * 0.26, -strand * 0.12, 0];
    const curve = new CatmullRomCurve3(run.map(([name, x, y, z]) => near(name, x, y, z).add(new Vector3(...shift))));
    group.add(new Mesh(new TubeGeometry(curve, 48, 0.11, 9), tones[strand]));
  }
  return group;
}

export async function loadFloor(lite) {
  const size = lite ? ".s" : "";
  const [map, orm] = await Promise.all([texture(`floor${size}`, 8, true, RepeatWrapping), texture(`floor-orm${size}`, 4, false, RepeatWrapping)]);
  return { map, orm };
}

export async function createWorld(lite, pause, hall, floor) {
  const group = new Group();
  const shapes = Object.fromEntries(Object.entries(hall.parts).map(([name, part]) => [name, part.isMesh ? part : part.children[0]]));
  const material = pooled(wornMaterial(hall.map, hall.orm, { color: "#b9c4ca" }));
  group.add(cables(), tracks(shapes, material, lite));
  await pause();
  group.add(ground(shapes, material, floor, lite));
  await pause();
  group.add(walls(shapes, hall, lite));
  return group;
}
