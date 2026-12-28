import { CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, Group, InstancedMesh, LineCurve3, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, Vector3 } from "three";
import { CART_RISE, CART_SCALE, dataDisk, parkedCarts, useParked } from "./cart.js";
import { loadParts, loadShapes } from "./exhibits.js";
import { Kit, additive, clamp, ease, mix, overshoot } from "./kit.js";
import { near, settleAt, stations } from "./layout.js";
import { wornMaterial } from "./light.js";
import { glow, paint } from "./textures.js";
import { railMetal } from "./world.js";

const FLAT = Math.PI / 2;
const ICE = new Color("#a6eaff").multiplyScalar(1.7);
const LAMP = new Color("#ffe2a8").multiplyScalar(1.8);
const OFF = new Color("#10181d");
const matrix = new Matrix4();
const spot = new Vector3();
const turn = new Quaternion();
const size = new Vector3();
const up = new Vector3(0, 1, 0);
const put = (group, object, x, y, z) => {
  object.position.set(x, y, z);
  group.add(object);
  return object;
};
/** Puts a loaded exhibit at its stop. */
const stand = (name, { group: model }) => {
  const group = settleAt(new Group(), name);
  group.add(model);
  return group;
};
const mesh = (part) => (part.isMesh ? part : part.children[0]);

/** Turns a flat panel into a display. Its picture shines on its own, and `level` dims it. */
function display(part, picture) {
  const panel = mesh(part);
  if (picture) {
    picture.flipY = false;
    picture.needsUpdate = true;
  }
  const material = (panel.material = new MeshBasicMaterial({ map: picture ?? null, color: "#fff" }));
  return { material, level(value) { material.color.setScalar(value); }, show(map) { material.map = map; } };
}
/** A display that is drawn while the visitor watches. */
function drawn(part, width, height, draw) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d");
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 4;
  const screen = display(part, picture);
  let last = "";
  return {
    ...screen,
    /** Redraws only when `stamp` changes. */
    draw(stamp, ...values) {
      if (stamp === last) return;
      last = stamp;
      draw(context, width, height, ...values);
      picture.needsUpdate = true;
    }
  };
}
/** The front of a lamp: a ribbed lens with a shaded rim and a glint. */
let lensMap;
const lensPicture = () => (lensMap ??= paint(128, 128, (ctx, side) => {
  const shade = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (const [at, tone] of [[0, "#ffffff"], [0.55, "#e6ebee"], [0.82, "#8d979c"], [1, "#3c4448"]]) shade.addColorStop(at, tone);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, side, side);
  ctx.lineWidth = 2;
  for (let r = 12; r < 60; r += 8) {
    ctx.strokeStyle = "rgba(20,32,40,0.28)";
    ctx.beginPath();
    ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(44, 40, 13, 6, -0.7, 0, Math.PI * 2);
  ctx.fill();
}, { repeat: false }));
/** Small round lamps with a soft bloom. Each one is set from 0 to 1. */
function lamps(group, points, radius, tone = ICE, rotation = FLAT) {
  const face = new CylinderGeometry(radius, radius, 0.035, 24);
  return points.map(([x, y, z]) => {
    const lens = put(group, new Mesh(face, new MeshBasicMaterial({ map: lensPicture() })), x, y, z);
    lens.rotation.x = rotation;
    const bloom = put(group, new Mesh(new PlaneGeometry(1, 1), additive(tone, glow, 0)), x, y, z + 0.05);
    bloom.scale.setScalar(radius * 7);
    return (level) => {
      lens.material.color.lerpColors(OFF, tone, clamp(level));
      bloom.material.opacity = clamp(level) * 0.4;
      bloom.visible = level > 0.02;
    };
  });
}
/** Real glass: it only adds reflections, so it stays cheap. It is clear when faced and thickens toward its outline. */
const glass = () => {
  const material = new MeshPhysicalMaterial({ color: "#bfe3ea", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, specularIntensity: 1, envMapIntensity: 1.6, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `diffuseColor.a = mix(diffuseColor.a, 0.62, pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "glass";
  return material;
};
const live = (name) => (name.startsWith("rail") ? railMetal() : glass());

// The turning and travelling objects share one file.
let pieces;
const sharedPieces = (lite) => (pieces ??= loadParts("pieces", lite).then(({ parts, map, orm }) => ({ parts, skin: wornMaterial(map, orm) })));
const piece = ({ parts, skin }, name) => {
  const copy = new Mesh(mesh(parts[name]).geometry, skin);
  copy.castShadow = true;
  return copy;
};

/** An open light cone. */
const cone = (top, bottom, height, tone) => {
  const fade = paint(4, 128, (ctx, width, tall) => {
    const fill = ctx.createLinearGradient(0, 0, 0, tall);
    for (const [at, shade] of [[0, "#d0d0d0"], [0.5, "#484848"], [1, "#000"]]) fill.addColorStop(at, shade);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, tall);
  }, { repeat: false });
  const beam = additive(tone, fade, 0);
  // Real haze is thickest through the middle, so the beam has no hard outline.
  beam.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSide;\nvarying vec3 vSight;").replace("#include <project_vertex>", "#include <project_vertex>\nvSide = normalMatrix * normal;\nvSight = -mvPosition.xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSide;\nvarying vec3 vSight;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= 1.35 * pow(abs(dot(normalize(vSide), normalize(vSight))), 1.7);");
  };
  beam.customProgramCacheKey = () => "beam";
  return new Mesh(new CylinderGeometry(top, bottom, height, 48, 1, true), beam);
};

export const exhibits = {
  start: { build: (loaded) => ({ group: stand("start", loaded), update() {} }) },

  /** A desk with a laptop that wakes and a lamp that comes on. */
  about: {
    pictures: ["screen-code"],
    build(loaded, [code]) {
      const { parts, levels } = loaded;
      const group = stand("about", loaded);
      const screen = display(parts.code, code);
      return {
        group,
        update(here, lamp) {
          levels.lamps.value = lamp;
          screen.level(ease((here - 0.45) / 0.4) * 0.95);
        }
      };
    }
  },

  /** Work and study: an architect's model whose buildings rise and light up as the cart climbs. */
  career: {
    own: /^house/,
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("career", loaded);
      const heights = [4.1, 2.75, 3.6, 3.1, 5.1];
      const houses = heights.map((roof, i) => ({ part: parts[`house${i}`], base: 0.4 + i * 0.5, roof, own: parts[`house${i}`].userData.levels }));
      const waves = [0, 1, 2].map(() => {
        const wave = put(group, new Mesh(new TorusGeometry(0.4, 0.014, 6, 48), additive("#8fe6fb", null, 0)), -0.6, 4.4, -1.45);
        wave.rotation.x = FLAT;
        return wave;
      });
      const beam = put(group, cone(0.12, 0.42, 0.85, "#ffe3a6"), -0.6, 3.95, -1.45);
      const shown = [1, 1, 1, 1, 1];
      levels.zone.value.set(0, 1.4, 1, 0);
      return {
        group,
        chosen: -1,
        /** A point just above each roof, for the names on the page. */
        tops: houses.map(({ base, roof }, i) => near("career", -5.1 + i * 2.25, base + roof, -1.35)),
        /** `along` runs from 0 (the first building) to 1 (all five). */
        update(here, along, time) {
          const reach = here * (1 + along * 4.6);
          levels.zone.value.x = stations.career.at[0] - 7.2 + reach * 2.4;
          houses.forEach(({ part, base, own }, i) => {
            shown[i] = mix(shown[i], this.chosen < 0 ? 1 : this.chosen === i ? 1.5 : 0.2, 0.14);
            const power = clamp((reach - i) * 1.15);
            part.position.y = base - (1 - overshoot(power)) * 1.5;
            // The lights stutter on, the way tubes do.
            const flicker = power > 0.55 && power < 0.8 ? 0.35 + 0.65 * Math.abs(Math.sin(power * 60)) : 1;
            own.lamps.value = ease((power - 0.5) / 0.4) * flicker * shown[i];
          });
          const lab = houses[2].own.lamps.value;
          beam.material.opacity = lab * 0.4;
          waves.forEach((wave, i) => {
            const phase = (time * 0.4 + i / 3) % 1;
            wave.scale.setScalar(0.5 + phase * 1.6);
            wave.material.opacity = lab * Math.sin(phase * Math.PI) * 0.7;
          });
        }
      };
    }
  },

  /** Visual Site Builder: a gantry lowers lit panels into a page, and a light bar publishes it. */
  ui: {
    pictures: ["screen-shopnav", "screen-lamp", "screen-shophead", "screen-shopcopy", "screen-shopbtn"],
    build(loaded, pictures) {
      const { parts, levels } = loaded;
      const group = stand("ui", loaded);
      const [cx, cy, face, rail] = [-0.6, 3.55, -1.02, 0.55];
      const slots = [[0, 1.98, 6.2, 0.56], [1.62, -0.34, 2.95, 3.6], [-1.62, 0.85, 2.95, 1.2], [-1.62, -0.42, 2.95, 0.96], [-2.2, -1.62, 1.8, 0.72]];
      const hung = [[0, 1.02, 1.95], [0.35, 0.7, 1.75], [-0.35, 1.05, 1.3], [-0.6, 0.5, 1.75], [-0.4, 0.1, 2.15]];
      const cable = new CylinderGeometry(0.018, 0.018, 1, 6).translate(0, 0.5, 0);
      const steel = new MeshBasicMaterial({ color: "#3b444a" });
      const blocks = slots.map(([x, y, w, h], i) => {
        const spread = Math.min(w * 0.36, 1.1);
        return {
          block: parts[`block${i}`], page: parts[`page${i}`], hook: parts[`hook${i}`], trolley: parts[`trolley${i}`], screen: display(parts[`page${i}`], pictures[i]),
          ropes: [-spread, spread].map((offset) => ({ offset, rope: put(group, new Mesh(cable, steel), 0, 0, 0) })), x: cx + x, y: cy + y, h
        };
      });
      const curtain = put(group, new Mesh(new PlaneGeometry(7, 0.9), additive("#8fe6fb", glow, 0)), cx, 0, face + 0.3);
      return {
        group,
        /** `together` lowers the panels into the page. `published` runs the light bar down it. */
        update(together, published, time) {
          const line = mix(cy + 2.9, cy - 2.75, ease(published));
          blocks.forEach(({ block, page, hook, trolley, screen, ropes, x, y, h }, i) => {
            const amount = clamp((together - i * 0.13) / 0.48);
            const down = ease(amount / 0.72);
            const back = ease((amount - 0.66) / 0.24);
            const sway = (1 - amount) * Math.sin(time * 1.1 + i * 1.9);
            const [dx, dy, dz] = hung[i];
            block.position.set(x + dx * (1 - down) + sway * 0.05, y + dy * (1 - down), mix(face + dz, face + 0.1, back));
            block.rotation.set(sway * 0.025, sway * 0.05, sway * 0.012);
            page.position.copy(block.position);
            page.rotation.copy(block.rotation);
            // Once a panel is seated, its hook lets go and winds back up.
            const release = ease((amount - 0.88) / 0.12);
            const grip = mix(block.position.y + h / 2 + 0.4, 6.55, release);
            const reach = mix(block.position.z, rail, release);
            hook.position.set(block.position.x, grip, reach);
            trolley.position.set(block.position.x, 6.98, reach);
            for (const { offset, rope } of ropes) {
              rope.position.set(block.position.x + offset, grip, reach);
              rope.scale.y = Math.max(0.01, 6.9 - grip);
            }
            const passed = ease((y + h / 2 - line) / (h + 0.2));
            screen.level(0.2 + passed * (0.82 + (i === 4 ? Math.sin(time * 3) * 0.12 : 0)));
          });
          parts.bar.position.y = line;
          curtain.position.y = line + 0.1;
          curtain.material.opacity = Math.sin(clamp(published) * Math.PI) * 0.4;
          levels.lamps.value = 0.35 + ease((published - 0.3) / 0.6) * 0.75;
        }
      };
    }
  },

  /** A ceiling lamp and a router take turns carrying the connection. The oscilloscope shows both signals. */
  network: {
    live,
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("network", loaded);
      const scope = drawn(parts.scope, 384, 272, (ctx, width, height, carrier, time) => {
        ctx.fillStyle = "#04110f";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#123b38";
        ctx.lineWidth = 1;
        for (let at = 0; at <= width; at += 32) for (const line of [[at, 0, at, height], [0, at, width, at]]) { ctx.beginPath(); ctx.moveTo(line[0], line[1]); ctx.lineTo(line[2], line[3]); ctx.stroke(); }
        // One signal falls as the other rises.
        for (const [middle, level, tone, pitch] of [[82, 1 - carrier, "#ffd98a", 0.16], [190, carrier, "#7fe3ff", 0.09]]) {
          ctx.strokeStyle = tone;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 3) {
            const wave = pitch > 0.1 ? Math.sign(Math.sin(x * pitch + time * 5)) * 0.8 : Math.sin(x * pitch - time * 6) * (0.7 + 0.3 * Math.sin(x * 0.02));
            ctx.lineTo(x, middle - wave * (3 + 40 * level));
          }
          ctx.stroke();
        }
      });
      const phone = drawn(parts.phone, 128, 260, (ctx, width, height, carrier) => {
        const wifi = carrier > 0.5;
        ctx.fillStyle = "#0b2029";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = ctx.fillStyle = wifi ? "#8fe6ff" : "#ffdf9a";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        if (wifi) for (const radius of [14, 30, 46]) { ctx.beginPath(); ctx.arc(64, 112, radius, -Math.PI * 0.75, -Math.PI * 0.25); ctx.stroke(); }
        else {
          ctx.beginPath();
          ctx.arc(64, 84, 20, 0, 6.3);
          ctx.fill();
          for (let ray = 0; ray < 8; ray++) { const a = ray * Math.PI / 4; ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * 32, 84 + Math.sin(a) * 32); ctx.lineTo(64 + Math.cos(a) * 44, 84 + Math.sin(a) * 44); ctx.stroke(); }
        }
        for (let bar = 0; bar < 4; bar++) ctx.fillRect(28 + bar * 20, 210 - bar * 14, 12, 14 + bar * 14);
      });
      const beam = put(group, cone(1.1, 2.2, 3.05, "#ffe9b8"), 2.75, 3.56, -1.4);
      const waves = [0, 1, 2, 3].map(() => {
        const ring = put(group, new Mesh(new TorusGeometry(1, 0.026, 8, 80), additive("#7fdcf5", null, 0)), -2.35, 4.3, -2.6);
        ring.rotation.x = 1.25;
        return ring;
      });
      const leds = lamps(group, [0, 1, 2, 3, 4].map((i) => [-3.1 + i * 0.2, 2.34, -0.83]), 0.035);
      levels.zone.value.set(stations.network.at[0] + 0.35, 1.3, 1, 1);
      return {
        group,
        /** `carrier` runs from 0 (LiFi) to 1 (WiFi). */
        update(carrier, present, time) {
          const lifi = mix(0.12, 1, 1 - ease(carrier * 1.25));
          const wifi = mix(0.08, 1.25, ease((carrier - 0.2) / 0.8));
          Object.assign(levels.zone.value, { z: wifi, w: lifi });
          beam.material.opacity = lifi * mix(0.1, 0.2, present);
          leds.forEach((led, i) => led(wifi * (i / 5 <= wifi ? 0.8 + Math.sin(time * 9 + i * 2) * 0.2 : 0.1)));
          waves.forEach((ring, i) => {
            const phase = (time * 0.22 + i / waves.length) % 1;
            ring.scale.setScalar(0.5 + phase * 2.6);
            ring.material.opacity = wifi * 0.55 * Math.sin(phase * Math.PI);
          });
          if (present) scope.draw(Math.floor(time * 20), carrier, time);
          phone.draw(carrier > 0.5);
        }
      };
    }
  },

  /** A gateway checks the job, then its doors slide apart. */
  api: {
    live,
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("api", loaded);
      const doors = [parts["door-l"], parts["door-r"]];
      // Four lamps stand for the four workflows: create, edit, publish, and look up.
      const four = lamps(group, [-1.65, -0.55, 0.55, 1.65].map((x) => [x, 6.2, 1.1]), 0.24);
      const reader = drawn(parts.reader, 138, 102, (ctx, width, height, state) => {
        ctx.fillStyle = ["#0b2c38", "#0f3a2c", "#3a1218"][state];
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = ["#8fdcf5", "#8df0c0", "#ff9a9a"][state];
        ctx.lineWidth = 9;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.beginPath();
        for (const [x, y, lift] of [[[44, 51, 1], [94, 51]], [[44, 53, 1], [62, 70], [96, 32]], [[50, 32, 1], [88, 70], [88, 32, 1], [50, 70]]][state]) lift ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        ctx.stroke();
      });
      const scan = put(group, new Mesh(new PlaneGeometry(3.7, 0.9), additive("#7fdcf5", glow, 0)), 0, 0.3, 2.4);
      scan.rotation.x = -FLAT;
      const line = put(group, new Mesh(new PlaneGeometry(3.7, 0.05), additive("#c8f5ff", null, 0)), 0, 1, 1.6);
      const copy = put(group, dataDisk("frost"), 0, 0, 0);
      copy.visible = false;
      return {
        group,
        /** `open` slides the doors. `refusal` runs from 0 to 1 while a duplicate is turned away. */
        update(open, refusal, present, time) {
          const refusing = refusal > 0 && refusal < 1;
          const gap = ease(open) * 1.86 * (refusing ? 1 - Math.sin(clamp(refusal * 1.15) * Math.PI) ** 0.4 : 1);
          doors.forEach((door, i) => { door.position.x = (i ? 1 : -1) * (0.98 + gap); });
          const checked = clamp(open * 5);
          four.forEach((lamp, i) => lamp(refusing ? (Math.sin(refusal * 40) > 0 ? 1 : 0.05) : 0.06 + clamp(checked * 4 - i)));
          reader.draw(refusing ? 2 : checked > 0.9 ? 1 : 0, refusing ? 2 : checked > 0.9 ? 1 : 0);
          const visible = present * (1 - ease(open)) + (refusing ? 0.8 : 0);
          line.position.y = 0.4 + (Math.sin(time * 1.7) * 0.5 + 0.5) * 3.4;
          scan.material.opacity = visible * 0.4;
          line.material.opacity = visible * 0.9;
          levels.lamps.value = 0.4 + 0.6 * present;
          copy.visible = refusing;
          if (!refusing) return;
          const inward = refusal < 0.42 ? ease(refusal / 0.42) : 1 - ease((refusal - 0.42) / 0.58);
          copy.position.set(mix(-3.4, -1.25, inward), mix(0.75, 1.9, inward) + Math.sin(inward * Math.PI) * 0.5, mix(6.6, 1.2, inward));
          copy.rotation.y = refusal > 0.42 ? (refusal - 0.42) * 3 : 0;
          copy.scale.setScalar(0.9 * clamp(refusal * 10) * clamp((1 - refusal) * 8));
        }
      };
    }
  },

  /**
   * Two bays run jobs, and a third holds the one that finished. The visitor's cart waits at the head of the line,
   * two more roll up behind it, and the next in line moves in once the visitor has left.
   */
  queue: {
    live,
    rails: true,
    extra: async (lite) => lite && useParked(await loadShapes("cart-min")),
    async build(loaded) {
      const group = stand("queue", loaded);
      const wall = -40 - stations.queue.at[0];
      const curve = (points) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
      const siding = curve([[wall - 1, 1.6, 1.7], [-14, 1.6, 1.7], [-6, 1.6, 1.7], [-2.7, 1.6, 1.7], [-0.8, 1.6, 0.9], [0, 1.6, -0.8], [0, 1.6, -2.6]]);
      const finish = curve([[0, 1.6, -2.6], [0.15, 1.575, -4], [0.32, 1.48, -5.06], [0.9, 1.29, -5.95], [1.75, 1.19, -6.4], [2.9, 1.34, -5.85], [3.4, 1.53, -4.5], [3.4, 1.6, -2.6]]);
      const bay = new LineCurve3(new Vector3(-3.4, 1.6, -3.6), new Vector3(-3.4, 1.6, -1.6));
      const waiting = await parkedCarts("unlit", 2);
      const working = await parkedCarts("frost", 3);
      group.add(waiting.group, working.group);
      /** Put a cart on a line at `way`, from 0 to 1, with its robot looking out at the visitor. */
      const park = (carts, index, line, way, shown = true) => {
        const ahead = line.getTangentAt(way);
        const heading = Math.atan2(ahead.x, ahead.z);
        line.getPointAt(way, spot).y += CART_RISE;
        carts.place(index, matrix.compose(spot, turn.setFromAxisAngle(up, heading), size.setScalar(shown ? CART_SCALE : 0)), 0.3 - heading);
      };
      const length = siding.getLength();
      const [first, second] = [6.05, 8.95].map((back) => 1 - back / length);
      const bays = lamps(group, [-3.4, 0].map((x) => [x, 4.34, -0.95]), 0.17);
      const tick = put(group, new Mesh(new PlaneGeometry(1.1, 1.1), new MeshBasicMaterial({ map: paint(128, 128, (ctx, side) => {
        ctx.fillStyle = "#10302a";
        ctx.fillRect(0, 0, side, side);
        ctx.strokeStyle = "#8df0c0";
        ctx.lineWidth = 15;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(32, 66);
        ctx.lineTo(55, 90);
        ctx.lineTo(98, 40);
        ctx.stroke();
      }, { color: true }) })), 3.4, 4.95, -0.915);
      return {
        group,
        /** `when` is 0 while the visitor's job waits, 1 once it holds the middle bay, and more as it drives on. */
        update(when) {
          const behind = (1 - ease((when + 0.55) / 0.45)) * 14 / length;
          const next = ease((when - 1.07) / 0.33);
          park(waiting, 0, siding, first - behind, !next);
          park(waiting, 1, siding, mix(second - behind, first, next));
          park(working, 0, bay, 0.5);
          park(working, 1, finish, ease(when / 0.62));
          park(working, 2, siding, mix(first, 1, next), next > 0);
          const free = clamp((when - 0.15) * 4) * (1 - clamp((when - 0.75) * 4));
          bays[0](1);
          bays[1](mix(1, 0.05, free));
          tick.material.color.setScalar(0.14 + ease((when - 0.5) / 0.15) * 1.1);
        }
      };
    }
  },

  /** A glass bell seals over the job while it runs. */
  worker: {
    live,
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("worker", loaded);
      const rings = [0, 1, 2].map((i) => put(group, new Mesh(new TorusGeometry(1.7, 0.03, 8, 80), additive("#8fe6fb", null, 0)), 0, 1.4 + i * 0.75, -0.4));
      const words = ["$ run job", "lease held", "fetch inputs", "step 1 done", "step 2 done", "step 3 running", "stream logs"];
      const log = drawn(parts.log, 440, 280, (ctx, width, height, lines) => {
        ctx.fillStyle = "#061219";
        ctx.fillRect(0, 0, width, height);
        ctx.font = "600 18px ui-monospace, Menlo, monospace";
        words.slice(0, lines).forEach((word, i) => {
          ctx.fillStyle = !i ? "#e8eef0" : i < 5 ? "#8fd6b0" : "#7cd4ee";
          ctx.fillText(word, 24, 40 + i * 34);
          if (i) ctx.fillRect(350, 28 + i * 34, i < 5 ? 56 : 30, 10);
        });
      });
      return {
        group,
        /** `sealed` lowers the bell and `work` drives the run. */
        update(sealed, work, time) {
          parts.bell.position.y = parts.glass.position.y = mix(4.05, 0.745, ease(sealed));
          rings.forEach((ring, i) => {
            ring.rotation.set(FLAT + Math.sin(time * 1.3 + i * 2) * 0.14 * work, Math.cos(time * 1.1 + i * 2) * 0.14 * work, 0);
            ring.material.opacity = work * (0.4 + Math.sin(time * 4 + i * 2) * 0.25);
          });
          levels.lamps.value = 0.3 + work * (0.8 + Math.sin(time * 3) * 0.08);
          const lines = work ? 1 + Math.min(6, Math.floor((time * 1.6) % 11)) : 1;
          log.draw(lines, lines);
        }
      };
    }
  },

  /** A storage array takes the job into one drawer, records it, and hands the disk back. */
  database: {
    live,
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("database", loaded);
      const shutters = [parts["shutter-l"], parts["shutter-r"]];
      const seal = put(group, new Kit().rod("signal", 0.17, 0.08, [0, 0, 0], [FLAT, 0, 0], 28).build(), 0, 2.55, 2.24);
      const lights = lamps(group, [-1, 1].flatMap((side) => [0, 1, 2, 3, 4].map((i) => [side * 3.95, 0.85 + i * 0.28, 2.185])), 0.085);
      const late = put(group, dataDisk("frost"), 0, 0, 0);
      late.visible = false;
      return {
        group,
        /** `locked` draws the job in and shuts it away, and `returned` hands the disk back. `bounce` runs while a late result is refused. */
        update(locked, returned, bounce, time) {
          const open = ease((returned - 0.1) / 0.16) - ease((returned - 0.68) / 0.2);
          const slide = ease(locked / 0.55) * (1 - open);
          const shut = ease((locked - 0.5) / 0.28) * (1 - open);
          const spin = ease((locked - 0.74) / 0.26);
          parts.tray.position.z = mix(0.75, 0.1, slide);
          shutters.forEach((plate, i) => plate.position.set((i ? 1 : -1) * mix(1.5, 0.5, shut), 2.55, mix(1.78, 1.76, shut)));
          parts.wheel.position.z = mix(1.6, 2.02, shut);
          parts.wheel.visible = shut > 0.6;
          parts.wheel.scale.setScalar(clamp((shut - 0.6) * 2.5, 0.01, 1));
          parts.wheel.rotation.z = -spin * Math.PI * 0.75;
          seal.visible = spin > 0.9 && shut > 0.95;
          lights.forEach((lamp, i) => lamp(0.08 + clamp(locked * 5 - (i % 5)) * (0.8 + Math.sin(time * 3 + i) * 0.15)));
          levels.lamps.value = 0.35 + locked * 0.75;
          late.visible = bounce > 0 && bounce < 1;
          if (!late.visible) return;
          const hit = 0.4;
          if (bounce < hit) {
            const inward = (bounce / hit) ** 2;
            late.position.set(mix(5.5, 0.3, inward), mix(4.6, 2.55, inward), mix(8, 2.9, inward));
            late.rotation.set(0, 0, 0);
          } else {
            const away = (bounce - hit) / (1 - hit);
            late.position.set(0.3 + away * 6.5, 2.55 + Math.sin(away * Math.PI * 0.9) * 2.1 - away * 1.6, 2.9 + away * 5);
            late.rotation.set(away * 2.4, away * 1.7, -away * 2);
          }
          late.scale.setScalar(clamp(bounce * 9) * clamp((1 - bounce) * 6));
        }
      };
    }
  },

  /** Client work: a photo studio with one client's object on the turntable, and that client's diagram on the monitor. */
  clients: {
    pictures: ["credit-cards", "industrial", "hospital", "payments", "regional", "retail"].map((name) => `assets/scene/client-${name}.webp`),
    extra: sharedPieces,
    build(loaded, pictures, shared) {
      const { parts, levels } = loaded;
      const group = stand("clients", loaded);
      const table = put(group, new Group(), 0.5, 0.645, -1.95);
      const shade = put(group, new Mesh(new PlaneGeometry(5.6, 4.8).rotateX(-FLAT), new MeshBasicMaterial({ color: "#000", alphaMap: glow, transparent: true, opacity: 0.55, depthWrite: false })), 0.5, 0.655, -1.95);
      const objects = pictures.map((_, i) => table.add(piece(shared, `piece${i}`)).children[i]);
      const monitor = display(parts.shot, pictures[0]);
      // The studio lights take the colour each client has in the list.
      const washes = ["#7fd4ea", "#b5cfe0", "#97e0bb", "#dfa6e6", "#f1dcae", "#9db9f5"].map((tone) => new Color(tone));
      const tint = levels.tint.value.copy(washes[0]);
      const flash = put(group, new Mesh(new PlaneGeometry(9, 8), additive("#ffffff", glow, 0)), 0.5, 4, 1.2);
      let last = 0;
      let since = 0;
      let wanted = 0;
      let grown = 1;
      let shot = 1;
      return {
        group,
        chosen: -1,
        /** Which platform is on the turntable. */
        shown: 0,
        update(here, time) {
          const delta = clamp(time - last, 0, 0.1);
          last = time;
          if (!here) [wanted, this.shown, grown, since] = [0, 0, 1, time];
          if (this.chosen >= 0) [wanted, since] = [this.chosen, time];
          else if (here < 1) since = time;
          else if (time - since > 5) [wanted, since] = [(this.shown + 1) % objects.length, time];
          if (wanted !== this.shown) {
            grown = Math.max(0, grown - delta / 0.3);
            if (!grown) this.shown = wanted;
          } else {
            const before = grown;
            grown = Math.min(1, grown + delta / 0.6);
            // The camera takes the picture once the object has settled.
            if (before < 1 && grown === 1) shot = 0;
          }
          shot = Math.min(1, shot + delta / 0.55);
          const open = ease((here - 0.25) / 0.6);
          const present = Math.min(grown, open);
          objects.forEach((object, i) => {
            object.visible = i === this.shown && present > 0.01;
            if (!object.visible) return;
            object.scale.setScalar(Math.max(0.01, overshoot(present)) * 1.06);
            object.position.y = (1 - present) * 0.5;
          });
          table.rotation.y = 0.1 + Math.sin(time * 0.45) * 0.38 + (1 - overshoot(present)) * 1.6;
          shade.material.opacity = present * 0.55;
          tint.lerp(washes[wanted], delta ? 1 - Math.exp(-delta * 5) : 1);
          const pop = shot < 1 ? (1 - shot) ** 2 : 0;
          levels.lamps.value = 0.08 + open * 0.82 + pop * 0.9;
          flash.material.opacity = pop * 0.18;
          monitor.show(pictures[this.shown]);
          monitor.level(open * (0.25 + grown * 0.7));
        }
      };
    }
  },

  /** Side projects on a workbench, with the workspace tools on the shelf behind them. */
  workshop: {
    pictures: ["screen-panel"],
    live,
    build(loaded, [panelPicture]) {
      const { parts, levels } = loaded;
      const group = stand("workshop", loaded);
      const T = 2.45;
      const Y = 4.45;
      const things = [[-3.35, T, -0.95], [-0.75, T, -1.4], [1.75, T, -1.2], [3.95, T, -1.4], [-3.5, Y, -2.4], [-1.15, Y, -2.4], [1.2, Y, -2.4], [3.55, Y, -2.35], [-3.05, T, -2.4]];
      const riders = [[], ["trace"], [], ["status", "ticket"], [], ["settings"], [], ["scope"], []];
      const homes = Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, part.position.clone()]));
      const trace = drawn(parts.trace, 324, 200, (ctx, width, height, shift) => {
        ctx.fillStyle = "#07161a";
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#143236";
        for (let x = 0; x < width; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
        ctx.strokeStyle = "#8df0c0";
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 2) {
          const t = (((x + shift) % 130) + 130) % 130 / 130;
          const beat = t > 0.4 && t < 0.44 ? -0.1 : t < 0.48 && t >= 0.44 ? 0.36 : t < 0.53 && t >= 0.48 ? -0.16 : t > 0.65 && t < 0.78 ? Math.sin((t - 0.65) / 0.13 * Math.PI) * 0.08 : 0;
          ctx.lineTo(x, height * (0.56 - beat));
        }
        ctx.stroke();
      });
      const status = drawn(parts.status, 160, 42, (ctx, width, height, dots) => {
        ctx.fillStyle = "#0b2c38";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#8fdcf5";
        for (let i = 0; i < 7; i++) { ctx.globalAlpha = i < dots ? 1 : 0.2; ctx.fillRect(12 + i * 20, 14, 14, 14); }
        ctx.globalAlpha = 1;
      });
      display(parts.settings, panelPicture).level(0.9);
      const sweep = drawn(parts.scope, 160, 160, (ctx, side, _, angle) => {
        ctx.fillStyle = "#06231f";
        ctx.fillRect(0, 0, side, side);
        const fan = ctx.createConicGradient(angle, side / 2, side / 2);
        fan.addColorStop(0, "#8df0c000");
        fan.addColorStop(0.22, "#8df0c0");
        fan.addColorStop(0.221, "#8df0c000");
        ctx.fillStyle = fan;
        ctx.fillRect(0, 0, side, side);
        ctx.strokeStyle = "#2f7a68";
        ctx.lineWidth = 2;
        for (const radius of [22, 48, 74]) { ctx.beginPath(); ctx.arc(side / 2, side / 2, radius, 0, 6.3); ctx.stroke(); }
      });
      const pool = put(group, new Mesh(new CircleGeometry(1.3, 40), additive("#9fe6f7", glow, 0)), 0, 0, 0);
      pool.rotation.x = -FLAT;
      const lifts = things.map(() => 0);
      return {
        group,
        chosen: -1,
        update(here, time, delta) {
          things.forEach((_, i) => {
            lifts[i] = mix(lifts[i], Number(this.chosen === i), delta ? 1 - Math.exp(-delta * 9) : 1);
            const rise = lifts[i] * (0.3 + Math.sin(time * 2.4) * 0.03);
            for (const name of [`thing${i}`, ...riders[i]]) if (parts[name]) parts[name].position.y = homes[name].y + rise;
          });
          const top = lifts.indexOf(Math.max(...lifts));
          const [x, y, z] = things[top];
          pool.position.set(x, y + 0.02, z + 0.15);
          pool.material.opacity = lifts[top] * 0.9;
          if (here) {
            trace.draw(Math.floor(time * 24), Math.floor(time * 24) * 2.4);
            sweep.draw(Math.floor(time * 20), time * 1.8);
          }
          trace.level(0.3 + here * 0.7);
          sweep.level(0.3 + here * 0.7);
          levels.lamps.value = 0.3 + here * 0.75;
          const out = ease((here - 0.2) / 0.8);
          status.draw(Math.round(out * 7), Math.round(out * 7));
          parts.ticket.position.z = homes.ticket.z - (1 - out) * 0.7;
          parts.ticket.position.y += (1 - out) * 0.28;
          parts.ticket.visible = out > 0.02;
        }
      };
    }
  },

  /** Skills: a tool cabinet with one drawer for each group, and one machined block for each tool. */
  skills: {
    build(loaded) {
      const { parts, levels } = loaded;
      const group = stand("skills", loaded);
      return {
        group,
        update(here) {
          for (let i = 0; i < 6; i++) parts[`drawer${i}`].position.z = -1.7 + overshoot(clamp(here * 2.2 - (i % 3) * 0.28 - (i > 2 ? 0 : 0.4))) * (i > 2 ? 1.95 : 0.9);
          levels.lamps.value = 0.25 + here * 0.8;
        }
      };
    }
  },

  /** Leadership: a small festival crew in front of its stage. */
  team: {
    pictures: ["screen-wall"],
    build(loaded, [wall]) {
      const { parts, levels } = loaded;
      const group = stand("team", loaded);
      const screen = display(parts.wall, wall);
      const people = Object.entries(parts).filter(([name]) => name.startsWith("person")).map(([, part], i) => ({ part, phase: i * 2.39, home: part.position.clone() }));
      const beams = [-4, -2, 0, 2, 4].map((x, i) => {
        const pivot = put(group, new Group(), x, 6.35, -2.8);
        const beam = cone(0.14, 1.15, 6.2, i % 2 ? "#ffe3a6" : "#8fdcf5");
        beam.position.y = -3.1;
        pivot.add(beam);
        return pivot;
      });
      return {
        group,
        update(here, time) {
          beams.forEach((beam, i) => {
            beam.rotation.set(-0.42 + Math.sin(time * 0.9 + i) * 0.14, 0, Math.cos(time * 0.7 + i * 1.9) * 0.26);
            beam.children[0].material.opacity = here * 0.16;
          });
          screen.level(0.12 + here * (0.95 + Math.sin(time * 2) * 0.05));
          levels.lamps.value = 0.15 + here * (1.5 + Math.sin(time * 1.3) * 0.1);
          // People shift their weight and bounce a little with the music.
          for (const { part, phase, home } of people) {
            part.rotation.z = Math.sin(time * 1.5 + phase) * 0.018 * here;
            part.position.y = home.y + Math.max(0, Math.sin(time * 4.2 + phase)) * 0.028 * here;
          }
        }
      };
    }
  },

  /** Off the Record: the line crosses a record as wide as a railway turntable, beside a wall of weight stacks. */
  music: {
    extra: sharedPieces,
    build(loaded, _, shared) {
      const { parts, levels, surfaces } = loaded;
      const group = stand("music", loaded);
      const [cx, cz, middle] = [0.2, 0.4, -2];
      const COLUMNS = 7;
      const column = (i) => -5.3 + i * 1.1;
      const record = put(group, piece(shared, "record"), cx, 0.17, cz);
      record.castShadow = false;
      record.receiveShadow = true;
      // Light fans out across the grooves and stays put while the record turns.
      const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
      const ctx = canvas.getContext("2d");
      const fan = ctx.createConicGradient(0.6, 128, 128);
      for (let i = 0; i <= 24; i++) fan.addColorStop(i / 24, `rgba(170,214,232,${[0.01, 0.03, 0.32, 0.03, 0.01, 0.07][i % 12 % 6] * (i % 12 < 6 ? 1 : 0.55)})`);
      ctx.fillStyle = fan;
      ctx.beginPath();
      ctx.arc(128, 128, 127, 0, Math.PI * 2);
      ctx.arc(128, 128, 48, 0, Math.PI * 2, true);
      ctx.fill();
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      const sheen = put(group, new Mesh(new CircleGeometry(3.8, 72), additive("#ffffff", map, 0.4)), cx, 0.24, cz);
      sheen.rotation.x = -FLAT;
      parts.arm.rotation.order = "YXZ";
      // The plates of a stack are copies of one baked plate.
      const plate = mesh(parts.plate);
      parts.plate.visible = false;
      const stacks = new InstancedMesh(plate.geometry, loaded.baked(levels), COLUMNS * 8);
      stacks.frustumCulled = false;
      group.add(stacks);
      const cables = new InstancedMesh(new CylinderGeometry(0.02, 0.02, 1, 8).translate(0, 0.5, 0), new MeshBasicMaterial({ color: "#5c666c" }), COLUMNS);
      cables.frustumCulled = false;
      group.add(cables);
      return {
        group,
        chosen: -1,
        /** `lift` runs from 0 to 1 over one set of three. */
        update(here, lift, time) {
          record.rotation.y = -time * 1.5 * Number(here > 0.02);
          sheen.material.opacity = 0.2 + here * 0.35;
          parts.arm.rotation.y = mix(-2.94, -2.16 - Math.sin(time * 0.12) * 0.04, ease(here / 0.7));
          parts.arm.rotation.x = mix(-0.02, 0.25, ease((here - 0.62) / 0.38)) + Math.sin(time * 6) * 0.003 * here;
          for (let i = 0; i < COLUMNS; i++) {
            const beat = 0.46 + Math.sin(time * 2.7 + i * 0.85) * 0.24 + Math.sin(time * 6.1 + i * 2.2) * 0.16 + Math.sin(time * 1.3 - i * 1.4) * 0.12;
            const rise = clamp(beat, 0.05, 1) * here * 1.6;
            for (let j = 0; j < 8; j++) stacks.setMatrixAt(i * 8 + j, matrix.makeTranslation(column(i), 0.52 + j * 0.2 + (j > 2 ? rise : 0), -4.25));
            const from = 0.52 + 7 * 0.2 + rise;
            cables.setMatrixAt(i, matrix.compose(spot.set(column(i), from, -4.25), turn.identity(), size.set(1, Math.max(0.01, 4.25 - from), 1)));
          }
          stacks.instanceMatrix.needsUpdate = cables.instanceMatrix.needsUpdate = true;
          const rep = (1 - Math.cos(clamp((lift - 0.08) / 0.84) * Math.PI * 6)) / 2;
          parts.weights.position.y = 5.35 + rep * 0.95;
          levels.lamps.value = 0.2 + here * (1.35 + Math.sin(time * 5.4) * 0.08);
        }
      };
    }
  },

  /** Contact: letters leave by pneumatic tube, and the robot's data disk plugs into the dock above the arch. */
  terminus: {
    live,
    pictures: ["screen-mail"],
    extra: sharedPieces,
    build(loaded, [mail], shared) {
      const { parts, levels } = loaded;
      const group = stand("terminus", loaded);
      const desk = display(parts.mail, mail);
      const lanes = [-3.7, 3.7].map((x) => new CatmullRomCurve3([[x, 1.7, 0.75], [x, 3.4, 0.75], [x * 0.98, 4.5, 0.2], [x * 0.86, 5.3, -1.4], [x * 0.78, 5.6, -3.2], [x * 0.74, 5.7, -4.3]].map((point) => new Vector3(...point))));
      const PER_LANE = 4;
      const letters = new InstancedMesh(mesh(shared.parts.capsule).geometry, shared.skin, PER_LANE * 2);
      letters.frustumCulled = false;
      group.add(letters);
      const halo = put(group, new Mesh(new TorusGeometry(1.25, 0.03, 6, 48), additive("#bfeefd", null, 0)), 0, 2.4, 1.9);
      halo.rotation.x = FLAT;
      const pins = put(group, new Mesh(new TorusGeometry(1.34, 0.022, 6, 72), additive("#8fe6fb", null, 0)), 0, 7.1, -1.86);
      const tangent = new Vector3();
      return {
        group,
        chosen: -1,
        /** `sent` follows the cargo up the tube. */
        update(here, sent, time) {
          const open = ease(here / 0.5);
          levels.lamps.value = 0.25 + open * 0.7 + ease((sent - 0.8) / 0.2) * 0.25;
          desk.level(0.15 + open * 0.85);
          pins.material.opacity = ease((sent - 0.9) / 0.1) * (0.8 + Math.sin(time * 3) * 0.2);
          const now = new Date();
          parts.hour.rotation.z = -(now.getHours() % 12 + now.getMinutes() / 60) * Math.PI / 6;
          parts.minute.rotation.z = -(now.getMinutes() + now.getSeconds() / 60) * Math.PI / 30;
          lanes.forEach((lane, l) => {
            for (let i = 0; i < PER_LANE; i++) {
              const along = (time * 0.17 + i / PER_LANE + l * 0.12) % 1;
              lane.getPointAt(along, spot);
              turn.setFromUnitVectors(up, lane.getTangentAt(along, tangent));
              matrix.compose(spot, turn, size.setScalar(Math.max(0.001, ease((here - 0.2) / 0.3) * ease(along * 12) * ease((1 - along) * 12))));
              letters.setMatrixAt(l * PER_LANE + i, matrix);
            }
          });
          letters.instanceMatrix.needsUpdate = true;
          const pull = (time * 0.9) % 1;
          halo.position.y = mix(2.2, 3.6, pull);
          halo.scale.setScalar(mix(1, 0.74, pull));
          halo.material.opacity = Math.sin(pull * Math.PI) * 0.5 * open * (1 - ease(sent * 3));
        }
      };
    }
  }
};

// The data disk's last trip: out of the robot's hand, up the glass tube, and into the dock on top of the arch.
const DOCK = [0, 7.1, -1.95];
export const DOCK_SCALE = 1.62;
export const delivery = new CatmullRomCurve3([[0, 2.6, 2.3], [0, 3.95, 1.9], [0, 4.6, 1.9], [0, 5.3, 1.9], [0, 6.4, 1.5], [0, 7, 0], [DOCK[0], DOCK[1], DOCK[2] + 0.14]].map((point) => near("terminus", ...point)));
