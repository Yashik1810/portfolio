import { CapsuleGeometry, Group, SphereGeometry, TorusGeometry } from "three";
import { Kit, clamp, mix } from "./kit.js";

const NECK = 0.2;
export const SHOULDER = [0.47, 0.02, 0];
export const ELBOW = -0.31;
// Arms are posed by shoulder swing, shoulder lift, and elbow bend.
export const REST = [-0.42, -0.04, -0.62];
export const CARRY = [-0.3, 0.16, -1.32];
/** Where the data disk floats, over the open hand. */
export const PALM = [-0.6, 0.06, 0.47];
/** The disk is this much of its full size while the robot holds it. */
export const IN_HAND = 0.36;
// The face glass, measured from the neck.
const EYES = [0, 0.41, 0.424];

/** What lights up on the body: the chest meter, and a strip on the back. */
export function faceLights(kit, glow) {
  for (const [i, tall] of [0.07, 0.12, 0.09, 0.15].entries()) for (let step = 0; step * 0.03 < tall; step++) kit.box(glow, [0.06, 0.02, 0.006], [-0.12 + i * 0.08, -0.215 + step * 0.03, 0.323], undefined, 0);
  kit.box("cool", [0.34, 0.018, 0.012], [0, 0.03, -0.472], undefined, 0);
}
const headLights = (kit, glow) => kit.add(glow, new SphereGeometry(0.052, 20, 14), [0.2, 1.045, -0.05]).box("cool", [0.12, 0.012, 0.006], [0.3, 0.2, 0.413], undefined, 0);
const eyeParts = (kit, glow) => { for (const x of [-1, 1]) kit.add(glow, new CapsuleGeometry(0.078, 0.09, 8, 24), [x * 0.21, 0, 0], [0, 0, 0], [1, 1, 0.12]); };
const smileParts = (kit, glow) => { for (const x of [-1, 1]) kit.add(glow, new TorusGeometry(0.095, 0.03, 8, 24, Math.PI), [x * 0.21, -0.05, 0], [0, 0, 0], [1, 1, 0.4]); };

/** The eyes of a robot that waits: shut while it queues, open while it works. */
export function sleepingEyes(kit, glow) {
  headLights(kit, glow);
  const eyes = new Kit();
  if (glow === "unlit") for (const x of [-1, 1]) eyes.box(glow, [0.17, 0.035, 0.02], [x * 0.21, -0.03, 0], undefined, 0);
  else eyeParts(eyes, glow);
  kit.include(eyes, EYES, [0, 0, 0]);
}

/** The light inside a data disk, seen through its glass. The disk is 1.4 across. */
export function diskLights(kit, glow) {
  for (const side of [-1, 1]) {
    const z = side * 0.04;
    kit.add(glow, new TorusGeometry(0.52, 0.018, 6, 64), [0, 0, z]);
    for (let i = 0; i < 3; i++) kit.add(glow, new TorusGeometry(0.4, 0.034, 6, 24, 1.55), [0, 0, z], [0, 0, i * Math.PI * 2 / 3]);
    for (let i = 0; i < 4; i++) kit.add("cool", new TorusGeometry(0.225, 0.009, 5, 14, 0.9), [0, 0, z], [0, 0, 0.3 + i * Math.PI / 2]);
    kit.rod(glow, 0.05, 0.01, [0, 0, side * 0.064], [Math.PI / 2, 0, 0], 24);
  }
}

const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** The guide who rides the visitor's cart. `solid` returns a modelled part by name. */
export function createRobot(solid) {
  const group = new Group();
  const part = (parent, position, name, draw) => {
    const holder = new Group();
    holder.position.set(...position);
    if (name) holder.add(solid(name));
    if (draw) {
      const kit = new Kit();
      draw(kit, "ember");
      holder.add(kit.build());
    }
    parent.add(holder);
    return holder;
  };
  part(group, [0, 0, 0], "torso", faceLights);
  const head = part(group, [0, NECK, 0], "head", headLights);
  const eyes = part(head, EYES, null, eyeParts);
  const smile = part(head, EYES, null, smileParts);
  const arms = [[-1, "l"], [1, "r"]].map(([side, name]) => {
    const shoulder = part(group, [side * SHOULDER[0], SHOULDER[1], SHOULDER[2]], `upper-${name}`);
    return { side, shoulder, elbow: part(shoulder, [0, ELBOW, 0], `fore-${name}`) };
  });
  let body = 0;
  let turn = 0;
  let nod = 0;
  let hello = 0;
  let rested = 60;
  let offer = 1;
  return {
    group,
    palm: PALM,
    /**
     * `ahead`, `visitor`, and `sight` are directions as [yaw, pitch]. The robot faces ahead on the move.
     * At a stop it looks the place over, then turns to the visitor and glances back now and then.
     */
    update({ delta, time, pace, ahead, visitor, sight, base, greet, holding }) {
      const moving = Math.abs(pace) > 0.5;
      rested = delta ? (moving ? 0 : rested + delta) : 60;
      const cycle = rested % 8;
      const curious = !greet && delta && !moving && (rested < 1.7 || (rested > 8 && cycle < 1.5));
      const facing = moving ? ahead : visitor;
      const aim = moving ? ahead : curious ? sight : visitor;
      const follow = (rate) => delta ? 1 - Math.exp(-delta * rate) : 1;
      body += wrap(facing[0] + (moving ? 0 : clamp(wrap(sight[0] - visitor[0]), -0.5, 0.5) * 0.5) - body) * follow(moving ? 3.4 : 4.4);
      turn += (clamp(wrap(aim[0] - body), -1.25, 1.25) - turn) * follow(6);
      nod += (clamp(aim[1], -0.55, 0.45) * (moving ? 0.3 : 0.8) - nod) * follow(6);
      const wave = greet && !moving && (rested > 30 || !delta || rested % 7 < 3.4) ? 1 : 0;
      hello += (wave - hello) * follow(7);
      offer += (Number(holding) - offer) * follow(6);
      group.rotation.set(0, body - base, 0);
      group.rotation.x = clamp(pace * 0.012, -0.12, 0.12) * Math.cos(body - ahead[0]);
      group.position.y = Math.abs(Math.sin(time * 9)) * 0.012 * Math.min(1, Math.abs(pace) / 3);
      head.rotation.set(-nod, turn, Math.sin(time * 0.9) * 0.035 + hello * 0.12, "YXZ");
      const blink = Math.abs(((time + 0.6) % 3.7) - 0.09) < 0.09 ? 0.12 : 1;
      eyes.scale.y = blink;
      eyes.position.x = EYES[0] + clamp(turn * 0.05, -0.05, 0.05);
      smile.visible = hello > 0.5;
      eyes.visible = !smile.visible;
      for (const { side, shoulder, elbow } of arms) {
        const raised = side > 0 ? hello : 0;
        const [swing, out, bend] = REST.map((value, i) => side < 0 ? mix(value, CARRY[i], offer) : value);
        shoulder.rotation.set(mix(swing + Math.sin(time * 1.6 + side) * 0.03, -0.1, raised), 0, side * mix(out, 2.3, raised));
        elbow.rotation.set(mix(bend, 0, raised), 0, side * raised * (0.35 + Math.sin(time * 8.5) * 0.42));
      }
    }
  };
}
