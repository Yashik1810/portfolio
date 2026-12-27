import {
  AdditiveBlending, BoxGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export { seeded } from "./random.js";
export const BACKGROUND = "#101a22";
export const SIGNAL = "#ff5a2e";

const light = (color, emissive, emissiveIntensity) => new MeshStandardMaterial({ color, roughness: 0.5, emissive, emissiveIntensity });

/** Glowing chips and light rings. Faces turned to the eye are hottest, and edges are deeper in colour. */
const lit = (color, emissive, emissiveIntensity, heart) => {
  const material = new MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness: 0.7, envMapIntensity: 0.25 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.heart = { value: new Color(heart) };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 heart;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float facing = abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance = totalEmissiveRadiance * mix(0.12, 1.1, facing * facing) + heart * pow(facing, 7.0);`);
  };
  return material;
};

// Everything solid comes baked from Blender. What the scene adds itself is light.
export const materials = {
  ember: lit("#3d0d02", "#ff4a0a", 1.05, "#4a1a02"),
  frost: lit("#123442", "#4fc0e4", 0.85, "#123a48"),
  unlit: lit("#2a3940", "#000000", 0, "#000000"),
  lamp: light("#fff4d6", "#ffe9b0", 1.3),
  cool: light("#8fd6ea", "#6fcbe6", 1.15),
  signal: new MeshStandardMaterial({ color: "#5c1604", roughness: 0.5, emissive: "#ff4210", emissiveIntensity: 0.92, envMapIntensity: 0.2 })
};
/** A sheet of light that brightens whatever is behind it. */
export const additive = (color, map, opacity) => new MeshBasicMaterial({ color, map, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });

const matrix = new Matrix4();
const turn = new Quaternion();

/** Collects small glowing parts and merges them into one mesh per material. */
export class Kit {
  constructor() { this.bins = new Map(); }
  add(material, geometry, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    turn.setFromEuler(new Euler(...rotation));
    part.applyMatrix4(matrix.compose(new Vector3(...position), turn, new Vector3(...scale)));
    if (!this.bins.has(material)) this.bins.set(material, []);
    this.bins.get(material).push(part);
    return this;
  }
  box(material, size, position, rotation) { return this.add(material, new BoxGeometry(...size), position, rotation); }
  rod(material, radius, height, position, rotation, sides = radius < 0.2 ? 12 : 24, top = radius) {
    return this.add(material, new CylinderGeometry(top, radius, height, sides), position, rotation);
  }
  /** Takes in another kit's parts, moved and turned as one piece. */
  include(kit, position, rotation) {
    turn.setFromEuler(new Euler(...rotation));
    matrix.compose(new Vector3(...position), turn, new Vector3(1, 1, 1));
    for (const [family, parts] of kit.bins) {
      if (!this.bins.has(family)) this.bins.set(family, []);
      for (const part of parts) this.bins.get(family).push(part.applyMatrix4(matrix));
    }
    return this;
  }
  /** Takes in another kit's parts, resized and raised. */
  merge(kit, scale, lift) {
    for (const [family, parts] of kit.bins) {
      if (!this.bins.has(family)) this.bins.set(family, []);
      for (const part of parts) this.bins.get(family).push(part.scale(scale, scale, scale).translate(0, lift, 0));
    }
    return this;
  }
  geometry(material) { return mergeGeometries(this.bins.get(material)); }
  build() {
    const group = new Group();
    for (const [name, parts] of this.bins) group.add(new Mesh(mergeGeometries(parts), materials[name]));
    return group;
  }
}

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, amount) => a + (b - a) * amount;
export const ease = (value) => { const v = clamp(value); return v * v * (3 - 2 * v); };
export const overshoot = (value) => { const v = clamp(value) - 1; return 1 + 2.1 * v * v * v + 1.1 * v * v; };
