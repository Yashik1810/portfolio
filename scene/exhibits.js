import { BufferAttribute, Color, DataUtils, DepthTexture, EquirectangularReflectionMapping, Group, ClampToEdgeWrapping, HalfFloatType, LOD, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, DataTexture, Matrix4, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, Texture, Vector2, Vector4 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const FOLDER = "assets/scene/";
const models = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const RAW = { premultiplyAlpha: "none", colorSpaceConversion: "none" };

let renderer;
let breathe;
let line = Promise.resolve();
/** Sets the graphics card that pictures go to, and the pause to take before each piece of work. */
export function sendTo(card, pause) {
  renderer = card;
  breathe = pause;
  line = Promise.resolve();
}
/** Waits in one line with every other piece of work, so that a frame never carries two. */
export const turn = () => (line = line.then(breathe));

async function grab(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} answered ${response.status}.`);
  return response;
}

/** The build adds a compressed copy of each model. A browser that cannot unpack it takes the plain one. */
async function model(name) {
  let file;
  try {
    const unpacker = new DecompressionStream("gzip");
    const { body } = await grab(`${FOLDER}${name}.glbz`);
    file = await new Response(body.pipeThrough(unpacker)).arrayBuffer();
  } catch {
    file = await (await grab(`${FOLDER}${name}.glb`)).arrayBuffer();
  }
  await turn();
  return models.parseAsync(file, "");
}

// The full pictures of a stop come and go with the visitor, so their files stay at hand.
const kept = new Map();
async function picture(path) {
  const image = kept.get(path) ?? await (await grab(path)).blob();
  if (path.startsWith(FOLDER) && !path.endsWith(".s.webp")) kept.set(path, image);
  return createImageBitmap(image, RAW);
}

/**
 * Fetches a picture and hands it to the graphics card in strips. A large picture sent in one go
 * holds the page up for two frames or more, and a strip takes well under a millisecond.
 */
export async function texture(name, sharpness = 4, colour = true, wrap = ClampToEdgeWrapping) {
  const image = await picture(name.includes("/") ? name : `${FOLDER}${name}.webp`);
  const { width, height } = image;
  const map = new Texture({ width, height });
  map.flipY = false;
  if (colour) map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = wrap;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = sharpness;
  // This only sets the space aside.
  map.source.dataReady = false;
  map.needsUpdate = true;
  renderer.initTexture(map);
  map.generateMipmaps = false;
  const rows = Math.max(1, Math.floor(2 ** 19 / width));
  const at = new Vector2();
  for (let y = 0; y < height; y += rows) {
    const strip = new Texture(await createImageBitmap(image, 0, y, width, Math.min(rows, height - y), RAW));
    await turn();
    map.generateMipmaps = y + rows >= height;
    renderer.copyTextureToTexture(strip, map, null, at.set(0, y));
    strip.image.close();
  }
  image.close();
  return map;
}

/**
 * Light that was traced ahead of time. `map` holds the room's light and `lit` holds the exhibit's own lamps,
 * both folded into 0 to 1 as c / (1 + c) so that bright areas keep their detail.
 */
const blank = new DepthTexture(1, 1);
blank.compareFunction = LessEqualCompare;
blank.needsUpdate = true;
// The cart's live shadow, which falls across the baked light.
export const shade = { shadeMap: { value: blank }, shadeMatrix: { value: new Matrix4() }, shadeOn: { value: 0 } };

function bakedMaterial({ map, lit, users }, levels) {
  const material = new MeshBasicMaterial({ map, dithering: true });
  users.push(material);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shade, levels, lit && { litMap: lit });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 shadeMatrix;\nvarying vec4 shadeAt;\nvarying float along;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 inHall = modelMatrix * vec4(transformed, 1.0);\nshadeAt = shadeMatrix * inHall;\nalong = inHall.x;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec4 shadeAt;
        uniform highp sampler2DShadow shadeMap;
        uniform float shadeOn;
        float shadow() {
          vec3 at = shadeAt.xyz / shadeAt.w;
          if (shadeOn < 0.5 || any(lessThan(at.xy, vec2(0.0))) || any(greaterThan(at.xyz, vec3(1.0)))) return 1.0;
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
          float sum = 0.0;
          for (int i = 0; i < 12; i++) {
            float a = turn + float(i) * 2.399963;
            sum += texture(shadeMap, vec3(at.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 12.0) * 0.009, at.z - 0.0016));
          }
          return sum / 12.0;
        }
        uniform float house;
        uniform float lamps;
        uniform vec3 tint;
        uniform vec4 zone;
        varying float along;
        ${lit ? "uniform sampler2D litMap;" : ""}
        vec3 unfold(vec3 v) { return v / (1.0 - min(v, vec3(0.985))); }`)
      .replace("#include <map_fragment>", `diffuseColor.rgb = unfold(texture2D(map, vMapUv).rgb) * house;
        ${lit ? "diffuseColor.rgb += unfold(texture2D(litMap, vMapUv).rgb) * tint * (lamps * mix(zone.z, zone.w, smoothstep(zone.x - zone.y, zone.x + zone.y, along)));" : ""}
        diffuseColor.rgb *= mix(0.42, 1.0, shadow());`);
  };
  material.customProgramCacheKey = () => (lit ? "baked-lit" : "baked");
  return material;
}

/** `lamps` is how far the exhibit's lights are up, and `tint` colours them. `zone` splits them at a line across the hall: where it is, how soft, and the share on either side. */
const newLevels = () => ({ house: { value: 1 }, lamps: { value: 1 }, tint: { value: new Color("#ffffff") }, zone: { value: new Vector4(0, 1, 1, 1) } });

/** Reads a small light probe, taken where the cart rests, back into real brightness. */
export async function loadProbe(name) {
  const image = await createImageBitmap(await (await grab(`${FOLDER}${name}.webp`)).blob(), RAW);
  const { width, height } = image;
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const out = new Uint16Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const from = (y * width + x) * 4;
    const to = ((height - 1 - y) * width + x) * 4;
    for (let i = 0; i < 3; i++) {
      const s = data[from + i] / 255;
      const v = Math.min(0.985, s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
      out[to + i] = DataUtils.toHalfFloat(v / (1 - v));
    }
    out[to + 3] = DataUtils.toHalfFloat(1);
  }
  const probe = new DataTexture(out, width, height, undefined, HalfFloatType);
  probe.mapping = EquirectangularReflectionMapping;
  probe.minFilter = probe.magFilter = LinearFilter;
  probe.needsUpdate = true;
  return probe;
}

/** A compact list of numbers as ordinary ones. */
export function plain({ array, count, itemSize, normalized, data, offset = 0 }) {
  const from = data?.array ?? array;
  const stride = data?.stride ?? itemSize;
  const most = { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 }[from.constructor.name];
  const scale = normalized && most ? 1 / most : 1;
  const to = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) for (let k = 0; k < itemSize; k++) to[i * itemSize + k] = Math.max(-1, from[i * stride + offset + k] * scale) || 0;
  return to;
}

/** Undoes the file's compact number format, and puts a part back on the point it turns around. */
export function unpack(part) {
  part.updateMatrixWorld(true);
  const pivot = part.userData.pivot ?? [0, 0, 0];
  part.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { geometry } = mesh;
    for (const name in geometry.attributes) geometry.setAttribute(name, new BufferAttribute(plain(geometry.attributes[name]), geometry.attributes[name].itemSize));
    geometry.applyMatrix4(mesh.matrixWorld).translate(-pivot[0], -pivot[1], -pivot[2]);
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
  });
  part.position.fromArray(pivot);
  return part;
}

/**
 * Fetches one finished exhibit. `parts` holds the pieces that move, by name.
 * A `draft` comes with half-size pictures. `sharpen` swaps in the full ones, and `soften` lets them go again.
 */
export async function loadExhibit(name, { lite, draft, sharpness = 4, board = true, lit = true, rails = false, own, live = () => new MeshStandardMaterial() }) {
  // The room, the board under it, and what the exhibit's own lamps add to each.
  const sheets = [name, board && `${name}-board`, lit && `${name}-lit`, board && lit && `${name}-board-lit`];
  const collect = (size) => Promise.all(sheets.map((sheet) => sheet && texture(sheet + size, sharpness)));
  const [file, drafts] = await Promise.all([model(lite ? `${name}.s` : name), collect(lite || draft ? ".s" : "")]);
  const levels = newLevels();
  const looks = [0, 1].map((i) => ({ map: drafts[i], lit: drafts[i + 2] && { value: drafts[i + 2] }, users: [] }));
  const wear = (maps) => looks.forEach((look, i) => {
    if (maps[i]) for (const material of look.users) material.map = maps[i];
    if (look.lit && maps[i + 2]) look.lit.value = maps[i + 2];
  });
  const baked = (own) => bakedMaterial(looks[0], own);
  const surfaces = { baked: baked(levels), board: board && bakedMaterial(looks[1], levels) };
  const group = new Group();
  const parts = {};
  for (const child of [...file.scene.children]) {
    // The site lays its own rails along the whole line. Only side lines come with the exhibit.
    if (child.name.startsWith("rail") && !rails) continue;
    parts[child.name] = child.userData.pivot ? unpack(child) : child;
    child.traverse((mesh) => { if (mesh.isMesh) mesh.material = surfaces[mesh.material.name] || live(child.name); });
    // Seen from another stop, half the triangles look the same. The loader leaves the note about them on each mesh.
    const far = child.name === "set" && child.children[0]?.userData.far;
    if (far) {
      const whole = child.clone(false);
      const plain = child.clone(false);
      [...child.children].forEach((mesh, i) => (i < far ? whole : plain).add(mesh));
      group.add(new LOD().addLevel(whole, 0).addLevel(plain, lite ? 30 : 42));
    } else group.add(child);
    if (own?.test(child.name)) {
      // This part has lamps of its own, so it gets its own switch.
      const mesh = child.isMesh ? child : child.children[0];
      mesh.material = baked((child.userData.levels = newLevels()));
    }
  }
  let full;
  return {
    group, parts, levels, baked,
    async sharpen() {
      // A phone has less memory, so there only the things on the board get their full picture.
      full = lite ? [await texture(name, sharpness)] : await collect("");
      wear(full);
    },
    soften() {
      wear(drafts);
      for (const map of full) if (map) map.dispose();
    }
  };
}

/** Fetches the pictures of parts that move through changing light: their colour, and how shiny and creased they are. */
export async function loadSkin(name, lite) {
  const size = lite ? ".s" : "";
  const [map, orm] = await Promise.all([texture(name + size), texture(`${name}-orm${size}`, 2, false)]);
  return { map, orm };
}
/** Fetches a model as separate parts, by name. */
export async function loadShapes(name) {
  const { scene } = await model(name);
  return Object.fromEntries([...scene.children].map((child) => [child.name, unpack(child)]));
}
export async function loadParts(name, lite) {
  const [parts, skin] = await Promise.all([loadShapes(lite && name === "pieces" ? `${name}.s` : name), loadSkin(name, lite)]);
  return { parts, ...skin };
}
