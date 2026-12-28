import { AdditiveBlending, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion, Sphere, Sprite, SpriteMaterial, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Kit, SIGNAL, materials } from "./kit.js";
import { turn as rest } from "./exhibits.js";
import { wornMaterial } from "./light.js";
import { CARRY, ELBOW, IN_HAND, PALM, REST, createRobot, diskLights, faceLights, sleepingEyes } from "./robot.js";
import { glow } from "./textures.js";

// The cart is modelled at a gauge of 0.5 and enlarged to fit the track.
const HALF_GAUGE = 0.5;
export const CART_SCALE = 1.22;
export const GAUGE = HALF_GAUGE * CART_SCALE;
export const RAIL_DROP = 0.72;
const WHEEL = 0.28;
// Keeps the wheels on the rails after enlarging.
export const CART_RISE = (RAIL_DROP - 0.055) * (CART_SCALE - 1);
/** How far each pair of wheels is from the middle of the cart. */
export const AXLE = 0.58 * CART_SCALE;
const ROBOT = 0.76;
const STAND = 0.601;
/** Size of a data disk once a machine takes it. */
export const DISK = 0.7;

// The modelled parts, set once they have loaded.
let full;
let light;
let plain;
let parked;
export function useCart({ map, orm }, simple, detailed = simple) {
  full = { skin: wornMaterial(map, orm), ...listed(detailed) };
  light = listed(simple);
  plain = parked = undefined;
}
const listed = (shapes) => Object.fromEntries(Object.entries(shapes).map(([name, part]) => [name, { geometry: (part.isMesh ? part : part.children[0]).geometry, at: part.position }]));
/** A phone draws the carts that wait in line with even fewer triangles. Their wheels stay the same, because spokes need them. */
export function useParked(shapes) {
  plain = { ...light, ...listed(shapes) };
  parked = undefined;
}

/** Lamps on the shuttle: a running light, two headlights, side strips, and the ring under the robot. */
function cartLights(kit) {
  kit.box("cool", [0.9, 0.018, 0.012], [0, 0.045, 1.127], [-0.62, 0, 0], 0).box("cool", [0.9, 0.016, 0.012], [0, 0.035, -1.094], [0.42, 0, 0], 0);
  for (const side of [-1, 1]) kit.box("cool", [0.01, 0.014, 1.7], [side * 0.745, 0.038, 0.02], undefined, 0).rod("lamp", 0.056, 0.02, [side * 0.42, -0.165, 1.2], [Math.PI / 2 + 0.24, 0, 0], 24);
  kit.add("cool", new TorusGeometry(0.445, 0.008, 6, 64), [0, 0.088, 0], [Math.PI / 2, 0, 0]);
}

/** A loose data disk, for the jobs that machines turn away. */
export function dataDisk(glow) {
  const kit = new Kit();
  diskLights(kit, glow);
  const group = kit.build();
  const body = new Mesh(full.disk.geometry, full.skin);
  body.castShadow = true;
  group.add(body);
  return group;
}

/** Parked carts that share one set of geometry. `place` puts one on the line and turns its robot by `turn`. */
export async function parkedCarts(glow, count) {
  const group = new Group();
  const shapes = plain ?? light;
  const moved = (geometry, matrix) => geometry.clone().applyMatrix4(matrix);
  const at = (name) => new Matrix4().makeTranslation(shapes[name].at);
  const turn = (x, y, z) => new Matrix4().makeRotationFromEuler(new Euler(x, y, z));
  const chassis = parked ??= mergeGeometries(["body", "wheels-front", "wheels-back"].map((name) => moved(shapes[name].geometry, at(name))));
  await rest();
  const seat = new Matrix4().compose(new Vector3(0, STAND, 0), new Quaternion(), new Vector3().setScalar(ROBOT));
  const doze = glow === "unlit" ? 0.2 : -0.1;
  const figure = [shapes.torso.geometry.clone(), moved(shapes.head.geometry, at("head").multiply(turn(doze, 0, 0)))];
  for (const [side, name] of [[-1, "l"], [1, "r"]]) {
    const [swing, out, bend] = side < 0 ? CARRY : REST;
    const shoulder = at(`upper-${name}`).multiply(turn(swing, 0, side * out));
    figure.push(moved(shapes[`upper-${name}`].geometry, shoulder));
    figure.push(moved(shapes[`fore-${name}`].geometry, shoulder.clone().multiply(new Matrix4().makeTranslation(0, ELBOW * ROBOT, 0)).multiply(turn(bend, 0, 0))));
  }
  figure.push(moved(shapes.disk.geometry, seat.clone().multiply(new Matrix4().makeTranslation(...PALM)).multiply(turn(-0.2, 0, 0)).scale(new Vector3().setScalar(IN_HAND))));
  await rest();
  const lamps = new Kit();
  cartLights(lamps);
  const face = new Kit();
  faceLights(face, glow);
  const eyes = new Kit();
  sleepingEyes(eyes, glow);
  face.include(eyes, [0, 0.2, 0], [doze, 0, 0]);
  const disk = new Kit();
  diskLights(disk, glow);
  face.include(new Kit().merge(disk, IN_HAND, 0), PALM, [-0.2, 0, 0]);
  const add = (geometry, material, solid) => {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.castShadow = solid;
    // They never leave their stop, so one sphere around it tells whether any is in view.
    mesh.boundingSphere = new Sphere(new Vector3(0, 1.5, 0), 13);
    group.add(mesh);
    return mesh;
  };
  const lit = (kit) => [...kit.bins.keys()].map((family) => add(kit.geometry(family), materials[family], false));
  const carts = [add(chassis, full.skin, true), ...lit(lamps)];
  const robots = [add(mergeGeometries(figure), full.skin, true), ...lit(new Kit().merge(face, ROBOT, STAND))];
  const swivel = new Matrix4();
  const set = (meshes, index, matrix) => {
    for (const mesh of meshes) {
      mesh.setMatrixAt(index, matrix);
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  return {
    group,
    place(index, matrix, turned) {
      set(carts, index, matrix);
      set(robots, index, swivel.makeRotationY(turned).premultiply(matrix));
    }
  };
}

/** Shapes that only throw a shadow. A plain model throws the same one as a detailed model. */
const unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function castFrom(mesh, name) {
  mesh.receiveShadow = true;
  // A phone already draws the plain model, so it casts the shadow itself.
  if (mesh.geometry === light[name].geometry) {
    mesh.castShadow = true;
    return;
  }
  const caster = new Mesh(light[name].geometry, unseen);
  caster.castShadow = true;
  caster.raycast = () => {};
  mesh.add(caster);
}

/** The visitor's cart. Its wheels turn with the distance travelled, and a robot rides on top with a data disk in its hand. */
export function createCart(simple) {
  const parts = simple ? { ...light, skin: full.skin } : full;
  const group = new Group();
  const rig = new Group();
  rig.scale.setScalar(CART_SCALE);
  rig.position.y = CART_RISE;
  group.add(rig);
  const body = new Group();
  const solid = (name) => {
    const mesh = new Mesh(parts[name].geometry, full.skin);
    mesh.position.copy(parts[name].at);
    castFrom(mesh, name);
    body.add(mesh);
    return mesh;
  };
  solid("body");
  const wheels = ["wheels-front", "wheels-back"].map(solid);
  const lamps = new Kit();
  cartLights(lamps);
  body.add(lamps.build());
  rig.add(body);
  const robot = createRobot((name) => {
    const mesh = new Mesh(parts[name].geometry, full.skin);
    mesh.scale.setScalar(1 / ROBOT);
    // The torso has no joint of its own, so its shape is still measured from the cart.
    if (name === "torso") mesh.position.y = -STAND / ROBOT;
    castFrom(mesh, name);
    return mesh;
  });
  robot.group.scale.setScalar(ROBOT);
  const stand = new Group();
  stand.position.y = STAND;
  stand.add(robot.group);
  body.add(stand);
  // A soft patch of shade where the cart hides the floor from the room.
  const patch = new Mesh(new PlaneGeometry(2.7, 3.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#000", alphaMap: glow, transparent: true, opacity: 0.9, depthWrite: false }));
  patch.position.y = -RAIL_DROP + 0.06;
  patch.renderOrder = 1;
  body.add(patch);
  const cargo = new Group();
  const disk = dataDisk("ember");
  cargo.add(disk);
  const palm = new Vector3();
  const halo = new Sprite(new SpriteMaterial({ map: glow, color: SIGNAL, blending: AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0.4, fog: false }));
  halo.scale.setScalar(2.2);
  const shine = new PointLight(SIGNAL, 2, 5, 1.6);
  rig.add(cargo, halo, shine);
  return {
    group,
    body,
    cargo,
    roll(distance) {
      const turn = distance / (WHEEL * CART_SCALE);
      for (const wheel of wheels) wheel.rotation.x = turn;
    },
    robot,
    /** Where the robot's open hand is, measured from the cart. */
    hand() {
      stand.updateMatrix();
      robot.group.updateMatrix();
      body.updateMatrix();
      return palm.set(...robot.palm).applyMatrix4(robot.group.matrix).applyMatrix4(stand.matrix).applyMatrix4(body.matrix);
    },
    handSize: IN_HAND * ROBOT,
    /** The disk turns as it floats. `held` steadies it while a machine moves it. */
    float(time, held) {
      disk.rotation.set(-0.2 * (1 - held), 0, time * 0.7);
      disk.position.y = Math.sin(time * 1.7) * 0.05 * (1 - held);
    },
    glow(amount, strength = 1) {
      halo.position.copy(cargo.position);
      shine.position.copy(cargo.position);
      halo.material.opacity = (0.13 + amount * 0.06) * strength * Number(cargo.visible);
      shine.intensity = cargo.visible ? 0.9 + amount * 0.25 : 0;
    }
  };
}
