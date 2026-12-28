import { BackSide, BoxGeometry, Color, CubeCamera, DataTexture, DataUtils, DirectionalLight, EquirectangularReflectionMapping, HalfFloatType, Mesh, MeshStandardMaterial, NoBlending, PMREMGenerator, RGBAFormat, Scene, ShaderChunk, ShaderMaterial, Vector3 } from "three";
import { loadProbe, turn } from "./exhibits.js";
import { facing, stations } from "./layout.js";

// Three.js softens a shadow with five scattered samples, which leaves a dotted grain on pale shells. Sixteen fixed ones are smooth.
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, `shadow = 0.0;
				for (int i = 0; i < 16; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 16, 0.6) * radius, shadowCoord.z));
				shadow /= 16.0;`);

const TONES = { warm: new Color("#fff0dc"), cool: new Color("#8fc4e6") };

/**
 * Lights the moving things. Each stop has a probe: a tiny panorama traced where the cart rests there.
 * On the way between two stops, their reflections and lamp directions blend.
 */
export function createLighting(renderer, scene, stops) {
  const generator = new PMREMGenerator(renderer);
  const plain = new DataTexture(new Uint16Array(64 * 32 * 4).map((_, i) => DataUtils.toHalfFloat(i % 4 === 3 ? 1 : [0.03, 0.045, 0.055][i % 4] * (i < 64 * 16 * 4 ? 0.5 : 2.4))), 64, 32, RGBAFormat, HalfFloatType);
  plain.mapping = EquirectangularReflectionMapping;
  plain.needsUpdate = true;
  const wide = new DataTexture(new Uint16Array(256 * 128 * 4), 256, 128, RGBAFormat, HalfFloatType);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) for (let i = 0; i < 4; i++) wide.image.data[(y * 256 + x) * 4 + i] = plain.image.data[((y >> 2) * 64 + (x >> 2)) * 4 + i];
  wide.mapping = EquirectangularReflectionMapping;
  wide.needsUpdate = true;
  const fallback = generator.fromEquirectangular(wide).texture;
  // Between two stops, both reflections are mixed level by level into this one.
  const blended = generator.fromEquirectangular(wide);
  const levels = blended.texture.mipmaps.length;
  const mixer = new ShaderMaterial({
    uniforms: { a: { value: fallback }, b: { value: fallback }, amount: { value: 0 }, level: { value: 0 } },
    vertexShader: ShaderChunk.cube_vert,
    fragmentShader: "uniform samplerCube a; uniform samplerCube b; uniform float amount; uniform float level; varying vec3 vWorldDirection; void main() { vec3 way = normalize(vWorldDirection); gl_FragColor = mix(textureLod(a, way, level), textureLod(b, way, level), amount); }",
    side: BackSide, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false
  });
  const box = new Scene().add(new Mesh(new BoxGeometry(5, 5, 5), mixer));
  const six = new CubeCamera(1, 10, blended);
  // The scene always reads this one picture. Swapping pictures would make every material look its shader up again.
  scene.environment = blended.texture;

  const key = new DirectionalLight(TONES.warm, 4.2);
  const rim = new DirectionalLight(TONES.cool, 3.4);
  key.castShadow = true;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.045;
  key.shadow.radius = 5;
  // Only the cart and a few moving parts cast live shadows, so the map can stay small and sharp.
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 });
  scene.add(key, key.target, rim, rim.target);

  const probes = stops.map(() => fallback);
  let last = "";
  // Reflections are mixed a few levels per frame, because switching targets is slow on a phone.
  let [due, level] = [0, 0];
  const [from, to] = [new Vector3(), new Vector3()];
  return {
    key,
    async load(index, name) {
      const panorama = await loadProbe(name);
      await turn();
      const target = generator.fromEquirectangular(panorama);
      panorama.dispose();
      probes[index] = target.texture;
      last = "";
    },
    /** `place` counts the pauses, and `spot` is where the cart is. */
    update(place, spot, names, whole) {
      const low = Math.min(Math.floor(place), stops.length - 1);
      const high = Math.min(low + 1, stops.length - 1);
      const amount = Math.min(1, Math.max(0, (place - low - 0.2) / 0.6));
      // Small steps look the same and save work.
      const step = Math.round(amount * 24) / 24;
      const stamp = `${low}:${step}:${probes[low].id}:${probes[high].id}`;
      if (stamp !== last) {
        last = stamp;
        mixer.uniforms.a.value = probes[low];
        mixer.uniforms.b.value = probes[high];
        mixer.uniforms.amount.value = step;
        due = levels;
      }
      if (due) {
        for (let left = whole ? levels : 2; left-- && due; due--) {
          level = (level + 1) % levels;
          mixer.uniforms.level.value = level;
          six.activeMipmapLevel = level;
          blended.viewport.set(0, 0, blended.width >> level, blended.height >> level);
          six.update(renderer, box);
        }
        blended.viewport.set(0, 0, blended.width, blended.height);
      }
      const shine = (light, x, y, z) => {
        from.copy(facing(names[low], x, y, z));
        to.copy(facing(names[high], x, y, z));
        // Around the bend the lamps swing over the top instead of passing through the floor.
        light.position.lerpVectors(from, to, amount).setY(y + (stations[names[low]].turn === stations[names[high]].turn ? 0 : Math.sin(amount * Math.PI) * 8)).normalize().multiplyScalar(18).add(spot);
        light.target.position.copy(spot);
        light.target.updateMatrixWorld();
      };
      shine(key, -9, 13, 10);
      shine(rim, 9, 8, -9);
    }
  };
}

/** Painted or metal parts whose colour, wear and creases were baked, and whose light is live. */
export const wornMaterial = (map, orm, extra) => new MeshStandardMaterial({ map, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, aoMapIntensity: 1, ...extra });
