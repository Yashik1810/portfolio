import {
  Color, Fog, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer
} from "three";
import { BACKGROUND, clamp, ease, mix } from "./kit.js";
import { AXLE, CART_RISE, CART_SCALE, DISK, createCart, useCart } from "./cart.js";
import { DOCK_SCALE, delivery, exhibits } from "./stands.js";
import { loadExhibit, loadParts, loadShapes, loadSkin, sendTo, shade, texture, turn } from "./exhibits.js";
import { createLighting } from "./light.js";
import { sortForPicking } from "./picking.js";
import { near, path, pathTime, stations } from "./layout.js";
import { createWorld, loadFloor } from "./world.js";

// Machines keep moving for a while after the last scroll, then the scene rests to save power.
const IDLE_AFTER = 20000;

// The places where the cart pauses, in order. Progress is counted in these: 0 is the first and 1 is the second.
const pauses = ["start", "about", "career", "careerNow", "ui", "lifi", "wifi", "gate", "through", "waiting", "slot", "chamber", "vault", "clients", "workshop", "skills", "team", "music", "terminus"];
const at = Object.fromEntries(pauses.map((name, index) => [name, index]));
const cartStops = pauses.map((name) => pathTime(name));
// The stretch of progress that each stop is on screen for.
const spans = {
  about: [at.about, at.about], career: [at.career, at.careerNow], ui: [at.ui, at.ui], network: [at.lifi, at.wifi], api: [at.gate, at.through], queue: [at.waiting, at.slot],
  worker: [at.chamber, at.chamber], database: [at.vault, at.vault], clients: [at.clients, at.clients], workshop: [at.workshop, at.workshop], skills: [at.skills, at.skills],
  team: [at.team, at.team], music: [at.music, at.music], terminus: [at.terminus, at.terminus]
};
// Whether the cart drives to another stop after each pause, or only moves along the same one.
const travels = pauses.map((_, index) => !Object.values(spans).some(([from, to]) => from <= index && to > index));
// Where the subject sits on a wide screen. The text takes the other side: -1 puts it on the left, 1 on the right, and 0 gives the
// scene the full width. The second number lifts the subject above text at the bottom, as a share of the height.
const frames = pauses.map((name) => ({ ui: [0, 0.13], chamber: [1, 0], vault: [1, 0], team: [0, 0.05] })[name] ?? [-1, 0]);
const distance = (progress, [from, to]) => Math.max(from - progress, progress - to, 0);

/** Camera marks. Whole numbers rest at a stop, and fractions carry the camera around the machines. */
function shotList(tall) {
  const back = tall ? 1.2 : 1;
  const shot = (when, name, [ex, ey, ez], [lx, ly, lz], fov = 35) => {
    // Any further back is inside the stop before, so a wider lens does the rest.
    const away = Math.min(ez * back, 18.6);
    const lens = Math.atan(Math.tan((tall ? fov + 1 : fov) * Math.PI / 360) * ez * back / away) * 360 / Math.PI;
    return { at: at[when], eye: near(name, ex * (tall ? 0.8 : 1), ey * (tall ? 1.12 : 1), away), look: near(name, lx, ly, lz), fov: lens };
  };
  // Leave by the side that the cart leaves by, so the stop does not come between them.
  const around = (when, name, side, next) => {
    const clear = side * (stations[name].size[0] / 2 + 4.4);
    return [
      { at: at[when] + 0.3, eye: near(name, clear, 6, 11), look: near(name, side * 1.6, 1.4, -5), fov: 38 },
      { at: at[when] + 0.62, eye: near(name, clear, 3.6, -3), look: near(next, 0, 2, 0), fov: 39 }
    ];
  };
  return [
    shot("start", "start", [-5, 8.2, 12.6], [1.4, 0.2, -9], 37),
    shot("about", "about", [-5, 5.2, 16], [0.1, 3, -0.6], 35),
    ...around("about", "about", -1, "career"),
    shot("career", "career", [-4.4, 8.2, 15.4], [-0.6, 2.2, 0], 38),
    shot("careerNow", "career", [4.6, 6.7, 15.8], [2.6, 3, 0], 41),
    ...around("careerNow", "career", 1, "ui"),
    shot("ui", "ui", [-4.9, 5.7, 19.8], [0.1, 3.5, 0], 35),
    ...around("ui", "ui", 1, "network"),
    shot("lifi", "network", [5.4, 4.6, 17], [0.3, 2.9, 0], 36),
    shot("wifi", "network", [-3.4, 5, 17], [-0.3, 2.9, 0], 36),
    ...around("wifi", "network", -1, "api"),
    shot("gate", "api", [-5.4, 4.4, 17], [0.2, 3.3, 0], 35),
    shot("through", "api", [-2, 6.2, 16.4], [0.2, 2.9, -1], 35),
    ...around("through", "api", 1, "queue"),
    shot("waiting", "queue", [4.6, 9.2, 15.6], [0.4, 1.4, -0.6], 37),
    shot("slot", "queue", [2.6, 8.6, 16.2], [0.3, 1.6, -1], 37),
    ...around("slot", "queue", 1, "worker"),
    tall ? shot("chamber", "worker", [4.6, 4.8, 17], [0, 3.6, -0.6], 36) : shot("chamber", "worker", [-3.4, 3.6, 13.4], [0, 2.9, -0.6], 34),
    // Swing round the far end of the hall and face the other way.
    { at: at.chamber + 0.26, eye: near("worker", 9.6, 7, 11), look: near("worker", 3, 1.6, -9), fov: 39 },
    { at: at.chamber + 0.52, eye: near("bend", -1.5, 9.5, 14), look: near("bend", 5, 0, -5), fov: 42 },
    { at: at.chamber + 0.77, eye: near("bend", -0.5, 9.5, 0), look: near("bend", 11, 3, 8), fov: 40 },
    shot("vault", "database", [4.6, 6.6, 16.4], [-0.2, 2.5, 0], 35),
    ...around("vault", "database", -1, "clients"),
    shot("clients", "clients", [-4, 6.2, 18.6], [-0.3, 3.6, -0.8], 43),
    ...around("clients", "clients", 1, "workshop"),
    shot("workshop", "workshop", [-1.6, 6.4, 17], [0.2, 3.4, -0.6], 37),
    ...around("workshop", "workshop", -1, "skills"),
    shot("skills", "skills", [-4.6, 9.6, 16.8], [0.3, 2.5, -0.6], 37),
    ...around("skills", "skills", 1, "team"),
    shot("team", "team", [-2.6, 8.4, 18.6], [0.4, 2.4, -0.8], 38),
    ...around("team", "team", -1, "music"),
    shot("music", "music", [-3, 10.4, 16.4], [0.3, 2.1, -0.6], 37),
    ...around("music", "music", 1, "terminus"),
    // On a wide screen the view sits a little to the right, so the clock clears the map.
    shot("terminus", "terminus", [4, 4.8, 16.4], [tall ? 0 : 0.8, 3.5, -0.6], 36)
  ];
}

/** Lets the browser paint and respond between heavy steps. */
const pause = () => new Promise((resolve) => setTimeout(resolve));
/** The same, but no more than once a frame. A page in a hidden tab has no frames, so a timer moves it on. */
const nextFrame = () => new Promise((resolve) => {
  const late = setTimeout(resolve, 60);
  requestAnimationFrame(() => { clearTimeout(late); resolve(); });
});

export async function mount(canvas, { onPick, onHover, onEvent, onShow, onTags, onProgress, onLost, onFlight, pixelRatio, from = 0 } = {}) {
  // Reports how much of the scene is built, from 0 to 1.
  let built = 0;
  const next = () => {
    onProgress?.(Math.min(0.9, ++built / 14));
    return pause();
  };
  // While the loading screen is up, the work runs as fast as it can.
  let opened = false;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Reading each shader's log makes the browser compile them one at a time while the page waits.
  renderer.debug.checkShaderErrors = false;

  const scene = new Scene();
  scene.background = new Color(BACKGROUND);
  const lite = canvas.clientWidth <= 860;
  // Phones see less far, and whatever the haze hides is not drawn.
  const sight = lite ? 114 : 205;
  scene.fog = new Fog(BACKGROUND, lite ? 43 : 46, sight);
  const homes = pauses.map((pause) => Object.entries(spans).find(([, [from, to]]) => at[pause] >= from && at[pause] <= to)?.[0] ?? "start");
  const lighting = createLighting(renderer, scene, pauses);
  const { key } = lighting;

  sendTo(renderer, () => (opened && !pixelRatio ? nextFrame() : pause()));
  // A large screen first gets every stop with small pictures, and the full ones only near the visitor. Still images need them all.
  const draft = !lite && !pixelRatio;
  // A phone does so only for the stop in front of the visitor, unless it is short of memory or saving data.
  const refine = draft || (!pixelRatio && !navigator.connection?.saveData && !(navigator.deviceMemory < 4));
  const [arrive, leave] = lite ? [0.35, 0.8] : [1.1, 1.7];
  /** Fetches everything one exhibit is made of. */
  const collect = (name) => {
    const { build, pictures = [], extra, ...options } = exhibits[name];
    return Promise.all([loadExhibit(name, { lite, draft, ...options }), extra?.(lite), ...pictures.map((picture) => texture(picture))]);
  };
  const reach = (name, place) => distance(place, spans[name] ?? [0, 0]);
  // The first view needs its own exhibits. They travel together with the hall and the cart.
  const first = Object.keys(exhibits).filter((name) => reach(name, from) < 1.1).map((name) => [name, collect(name)]);
  const counted = (job) => job.then(async (value) => { await next(); return value; });
  // A failed exhibit is reported where it is placed.
  for (const [, job] of first) counted(job).catch(() => {});

  const [hall, floor, ...cartFiles] = await Promise.all([
    counted(loadParts("hall", lite)), counted(loadFloor(lite)), counted(loadSkin("cart", lite)), counted(loadShapes("cart-lo")), !lite && counted(loadShapes("cart"))
  ]);
  useCart(cartFiles[0], cartFiles[1], cartFiles[2] || undefined);
  await next();
  const world = await createWorld(lite, next, hall, floor);
  const parts = { cart: createCart(lite) };
  const targets = [[parts.cart.group, "cart"]];
  scene.add(world, parts.cart.group);
  sortForPicking(parts.cart.group, turn);
  await next();
  const models = {};
  /** Brings in one finished exhibit, with its own light. */
  async function bring(name, job = collect(name)) {
    const [loaded, shared, ...shown] = await job;
    await turn();
    const stand = await exhibits[name].build(loaded, shown, shared);
    // Its shaders are ready before it is first drawn, so nothing waits for them.
    if (opened) await renderer.compileAsync(stand.group, camera, scene);
    await turn();
    models[name] = loaded;
    parts[name] = stand;
    scene.add(stand.group);
    sortForPicking(stand.group, turn);
    targets.push([stand.group, name]);
    homes.forEach((home, i) => { if (home === name) lighting.load(i, `${name}-probe${pauses.slice(0, i).filter((_, k) => homes[k] === name).length}`); });
    if (running) wake();
    sharpenNear();
  }

  const sharp = new Set();
  let sharpening = false;
  /** Gives the stops beside the visitor their full pictures, and takes them back from the stops left behind. */
  async function sharpenNear() {
    if (!refine || !opened || sharpening) return;
    sharpening = true;
    const failed = new Set();
    for (;;) {
      for (const name of sharp) if (reach(name, goal) > leave) {
        models[name].soften();
        sharp.delete(name);
      }
      const [name] = Object.keys(models).filter((name) => !sharp.has(name) && !failed.has(name) && reach(name, goal) < arrive).sort((a, b) => reach(a, goal) - reach(b, goal));
      if (!name) break;
      // Without its full pictures, a stop keeps the small ones.
      await models[name].sharpen().then(() => sharp.add(name), () => failed.add(name));
      if (running) wake();
    }
    sharpening = false;
  }
  const { cart } = parts;

  const lengths = path.getLengths(1200);
  const travelled = (time) => {
    const index = clamp(time) * 1200;
    const low = Math.floor(index);
    return mix(lengths[low], lengths[Math.min(1200, low + 1)], index - low);
  };

  const [origin, outset] = [path.getPoint(0), path.getTangent(0)];
  /** The point this far along the line. Behind its start, the line runs on straight. */
  function along(far, target) {
    if (far < 0) return target.copy(origin).addScaledVector(outset, far);
    let [low, high] = [0, 1200];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (lengths[middle] > far) high = middle;
      else low = middle;
    }
    return path.getPoint(clamp((low + (far - lengths[low]) / (lengths[high] - lengths[low])) / 1200), target);
  }

  const up = new Vector3(0, 1, 0);
  // The database and the last stop both face back along the hall.
  const drawerYaw = stations.database.turn;
  const [drawerFront, drawerBack] = [near("database", 0, 2.72, 3.1), near("database", 0, 2.72, 0.7)];
  const trail = new Vector3();
  const heading = new Vector3();
  const chamber = path.getPoint(pathTime("chamber"));
  /** Turns a place in the hall into one measured from the cart. */
  const fromCart = (point) => {
    point.sub(cart.group.position).y -= CART_RISE;
    return point.divideScalar(CART_SCALE);
  };
  const aboard = new Vector3();
  const bearing = (from, to) => [Math.atan2(to.x - from.x, to.z - from.z), Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z))];
  const camera = new PerspectiveCamera(34, 1, 0.5, lite ? sight : 260);
  const eye = new Vector3();
  const look = new Vector3();
  const pointer = new Vector2();
  const parallax = new Vector2();
  const raycaster = new Raycaster();
  let tall = false;
  let side = 0;
  let rise = 0;
  // Sharp enough for a dense screen, at about half the work of its full resolution.
  // A phone's stage is small, so more sharpness costs it little. Its work is in the shapes.
  let maxRatio = lite ? 2.5 : 1.5;
  const minRatio = lite ? 1.5 : 0.8;
  let ratio = 1;
  let goal = 0;
  let progress = 0;
  let together = 0;
  let carrier = 0;
  let swapped = false;
  let doors = 0;
  let sealed = 0;
  let work = 0;
  let locked = 0;
  let returned = 0;
  let refusal = 0;
  let bounce = 0;
  let restart = 0;
  let attempt = 1;
  let lateShown = false;
  let shots = shotList(lite);
  let running = false;
  // Where the camera left from, while it crosses the hall to a far stop.
  let flight;
  let frame = 0;
  let last = 0;
  let time = 0;
  let awakeUntil = 0;
  // Frame times are averaged over a short stretch, to find the resolution this device can hold.
  let sampled = 0;
  let summed = 0;
  let tried;
  let steady = false;
  let restless = 0;

  // How far each place has woken up, from 0 to 1, and how many seconds that takes.
  const awake = { about: 0, career: 0, ui: 0, clients: 0, workshop: 0, skills: 0, team: 0, music: 0, terminus: 0 };
  const waking = { about: 1.7, career: 1.1, ui: 1.5, clients: 2.2, workshop: 1.8, skills: 2, team: 1.2, music: 1.8, terminus: 1.8 };
  // How far the cargo has travelled up the terminal tube.
  let sent = 0;
  let lastCovered = 0;
  // Pointing at the cart makes the robot wave back.
  let waved = false;
  let shown = -1;
  let lift = 0;
  const wanted = (name) => Number(distance(progress, spans[name]) < 0.4 && (name !== "ui" || together > 0.99));
  const wantSent = () => Number(progress > at.terminus - 0.06);

  function between(values, position) {
    const low = Math.min(values.length - 2, Math.floor(position));
    return [values[low], values[low + 1], position - low];
  }

  const slope = (list, index, name, axis) => {
    if (Number.isInteger(list[index].at)) return 0;
    const [before, after] = [list[index - 1], list[index + 1]];
    return (after[name][axis] - before[name][axis]) / (after.at - before.at);
  };
  function glide(target, list, next, t, name) {
    const [from, to] = [list[next - 1], list[next]];
    const span = to.at - from.at;
    const t2 = t * t;
    const t3 = t2 * t;
    for (const axis of ["x", "y", "z"]) {
      target[axis] = (2 * t3 - 3 * t2 + 1) * from[name][axis] + (t3 - 2 * t2 + t) * span * slope(list, next - 1, name, axis)
        + (3 * t2 - 2 * t3) * to[name][axis] + (t3 - t2) * span * slope(list, next, name, axis);
    }
  }

  const head = new Vector3();
  /** Turns the camera just enough to keep the robot in shot, clear of the text on a wide screen. */
  function follow() {
    camera.updateMatrixWorld();
    head.copy(cart.group.position).y += 1.7;
    head.applyMatrix4(camera.matrixWorldInverse);
    const high = Math.tan(camera.fov * Math.PI / 360);
    const edge = (share) => Math.atan((2 * (share + side * 0.215) - 1) * high * camera.aspect);
    const past = (angle) => angle > 0 ? angle * angle / (angle + 0.03) : 0;
    const across = Math.atan2(head.x, -head.z);
    const above = Math.atan2(head.y, Math.hypot(head.x, head.z));
    camera.rotateOnWorldAxis(up, past(edge(0.16 + Math.max(0, -side) * 0.28) - across) - past(across - edge(0.84 - Math.max(0, side) * 0.4)));
    camera.rotateX(past(above - Math.atan(high * 0.7)) - past(Math.atan(-high * 0.62) - above));
  }

  /** Puts the camera where it belongs at one point of the journey. */
  function aim(place) {
    const list = shots;
    const next = Math.max(1, list.findIndex((shot) => shot.at >= place));
    const [from, to] = [list[next - 1], list[next]];
    const amount = clamp((place - from.at) / (to.at - from.at));
    // Hermite curves rest at each stop and keep moving through the waypoints between them.
    glide(eye, list, next, amount, "eye");
    glide(look, list, next, amount, "look");
    camera.position.copy(eye);
    camera.position.x += parallax.x * 0.75;
    camera.position.y += parallax.y * 0.45;
    camera.fov = mix(from.fov, to.fov, amount);
    camera.lookAt(look);
  }
  /** Moves the whole picture aside to make room for the text. */
  function compose(place, share = 1) {
    if (tall) side = rise = 0;
    else {
      const [from, to, way] = between(frames, clamp(place, 0, at.terminus));
      const turned = ease((way - 0.15) / 0.7);
      side = mix(flight?.side ?? 0, mix(from[0], to[0], turned), share);
      rise = mix(flight?.rise ?? 0, mix(from[1], to[1], turned), share);
    }
    const { clientWidth: width, clientHeight: height } = canvas;
    camera.setViewOffset(width, height, side * 0.215 * width, rise * height, width, height);
  }
  const landing = new Quaternion();
  /** Someone who skips ahead flies over the hall, and lands at the new stop as it wakes up. */
  function fly() {
    const way = ease(flight.way);
    const { eye: start, turn, fov, height } = flight;
    const over = (axis, lift = 0) => (1 - way) ** 2 * start[axis] + 2 * way * (1 - way) * ((start[axis] + camera.position[axis]) / 2 + lift) + way * way * camera.position[axis];
    landing.copy(camera.quaternion);
    camera.position.set(over("x"), over("y", height), over("z"));
    camera.quaternion.copy(turn).slerp(landing, way);
    camera.rotateX(-Math.sin(way * Math.PI) * 0.3);
    camera.fov = mix(fov, camera.fov, way) + Math.sin(way * Math.PI) * 7;
  }

  function place(delta) {
    parallax.lerp(pointer, 1 - Math.exp(-delta * 4));
    aim(flight ? goal : progress);
    if (flight) fly();
    compose(flight ? goal : progress, flight ? ease(flight.way) : 1);

    const [start, end, way] = between(cartStops, clamp(progress, 0, at.terminus));
    // Between stops the cart runs a little ahead, so the camera follows it.
    const spot = mix(start, end, ease(travels[Math.floor(Math.min(progress, at.terminus - 0.001))] ? way * 1.18 : way));
    const covered = travelled(spot);
    // Both pairs of wheels stay on the rails, and the cart sits between them, as a real wagon does in a bend.
    along(covered + AXLE, heading);
    along(covered - AXLE, cart.group.position);
    heading.sub(cart.group.position);
    cart.group.position.addScaledVector(heading, 0.5);
    heading.normalize();
    cart.body.rotation.set(Math.asin(clamp(-heading.y, -1, 1)), Math.atan2(heading.x, heading.z), 0, "YXZ");
    cart.roll(covered);
    if (flight) landing.copy(camera.quaternion);
    follow();
    if (flight) camera.quaternion.slerpQuaternions(landing, camera.quaternion.clone(), ease((flight.way - 0.55) / 0.45));
    // At the database, the disk goes into the drawer. Once it is recorded, the drawer hands it back.
    const lifted = ease(locked / 0.3) * (1 - ease((returned - 0.56) / 0.3));
    const slide = ease((locked - 0.28) / 0.28) * (1 - ease((returned - 0.26) / 0.3));
    // The robot's eyes are a little under two units above the rails.
    aboard.copy(cart.group.position).y += 1.8;
    const visitor = bearing(aboard, camera.position);
    const pace = delta && !flight ? (covered - lastCovered) / delta : 0;
    lastCovered = covered;
    const base = cart.body.rotation.y;
    cart.robot.update({
      delta, time, pace, base, visitor, ahead: [base, 0], sight: bearing(aboard, look),
      greet: waved || goal < 0.25 || sent === 1, holding: lifted < 0.5 && !sent
    });
    // The disk leaves the robot's hand, grows, and squares up to the drawer or the dock.
    const held = Math.max(lifted, ease(sent * 5));
    cart.cargo.position.copy(cart.hand());
    if (lifted) {
      cart.cargo.position.lerp(fromCart(trail.lerpVectors(drawerFront, drawerBack, slide)), lifted);
    }
    cart.cargo.rotation.y = visitor[0] + Math.atan2(Math.sin(drawerYaw - visitor[0]), Math.cos(drawerYaw - visitor[0])) * held;
    cart.cargo.scale.setScalar(mix(cart.handSize, DISK, lifted));
    cart.cargo.visible = locked < 0.8 || returned > 0.2;
    if (sent) {
      // The tube starts at the cargo's own resting place, so the trip has no jump.
      const trip = ease(sent);
      cart.cargo.position.lerp(fromCart(delivery.getPointAt(trip, trail)), Math.min(1, sent * 12));
      cart.cargo.rotation.y += ease(sent / 0.62) * Math.PI * 2;
      cart.cargo.scale.setScalar(mix(mix(cart.handSize, DISK, ease(sent * 4)), DISK * DOCK_SCALE, ease((sent - 0.55) / 0.4)));
    }
    cart.float(time, held);

    lighting.update(progress, cart.group.position, homes, !delta);
  }

  /** Lowers the resolution a little at a time until frames arrive steadily. */
  function tune(gap) {
    // Long gaps are a tab waking up or an exhibit arriving, not a slow graphics card.
    if (steady || pixelRatio || waiting.size || gap > 120) return;
    summed += gap;
    if (++sampled < 40) return;
    const average = summed / sampled;
    sampled = summed = 0;
    if (tried && average > tried.average * 0.94) {
      // Fewer pixels did not help, so something else sets the pace, such as a battery saver. Keep the sharper picture.
      maxRatio = tried.ratio;
      steady = true;
    } else if (average > 18.5 && ratio > minRatio) {
      tried = { average, ratio };
      maxRatio = Math.max(minRatio, ratio * 0.82);
    } else {
      tried = undefined;
      return;
    }
    resize();
  }

  function step(now) {
    // At rest only the robot and a few lamps move, and half the frames are enough for that.
    if (last && now > restless && now - last < 30) {
      frame = requestAnimationFrame(step);
      return;
    }
    frame = 0;
    const delta = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (last && now < restless) tune(now - last);
    last = now;
    time += delta;
    const follow = 1 - Math.exp(-delta * 7);
    // A jump to a far stop becomes a flight. Everything on the ground changes place halfway, while the camera is high.
    if (Math.abs(goal - progress) > 1.35 && (!flight || flight.way > 0.5)) {
      flight = { way: 0, from: progress, side, rise, eye: camera.position.clone(), turn: camera.quaternion.clone(), fov: camera.fov, height: Math.min(26, 9 + camera.position.distanceTo(cart.group.position) * 0.1 + Math.abs(goal - progress) * 1.6), seconds: Math.min(2.4, 1.5 + Math.abs(goal - progress) * 0.07) };
      onFlight?.(true);
    }
    if (flight) {
      const before = flight.way;
      flight.way += delta / flight.seconds;
      if (before < 0.5) progress = flight.way < 0.5 ? flight.from : goal;
      if (before < 0.5 && flight.way >= 0.5) onFlight?.(false);
      if (flight.way >= 1) flight = undefined;
    }
    if (!flight || flight.way >= 0.5) progress = Math.abs(goal - progress) < 0.0004 ? goal : mix(progress, goal, follow);
    const wantTogether = progress > at.ui - 0.2 ? 1 : 0;
    together = clamp(together + Math.sign(wantTogether - together) * Math.min(delta / 2.6, Math.abs(wantTogether - together)));
    const natural = handover(progress);
    const wantCarrier = swapped ? 1 - Math.round(natural) : natural;
    carrier = mix(carrier, wantCarrier, 1 - Math.exp(-delta * 5));
    const toward = (value, target, seconds) => value + Math.sign(target - value) * Math.min(delta / seconds, Math.abs(target - value));
    // They are never behind the cart, however fast it comes.
    const opened = ease((progress - at.gate - 0.05) / 0.3);
    doors = Math.max(opened, mix(doors, opened, 1 - Math.exp(-delta * 9)));
    if (refusal) refusal = Math.min(1, refusal + delta / 2.4) % 1;
    const adrift = cart.group.position.distanceTo(chamber);
    const inside = adrift < 0.3;
    if (restart) restart = Math.max(0, restart - delta / 1.5);
    // The bell only covers a cart that stands still, and lifts with it when it leaves.
    sealed = Math.min(toward(sealed, inside && restart < 0.35 ? 1 : 0, 1), 1 - clamp((adrift - 0.3) / 0.3));
    work = toward(work, sealed > 0.97 ? 1 : 0, 0.5);
    const store = progress > at.vault - 0.06 ? 1 : 0;
    locked = toward(locked, store, store ? 2.1 : 0.7);
    // The disk is on its way back sooner when the visitor moves on.
    if (!locked) returned = 0;
    else if (locked >= 1 || returned) returned = Math.min(1, returned + delta / (store && progress < at.vault + 0.06 ? 3 : 0.9));
    if (returned >= 1 && locked >= 1 && attempt === 2 && !lateShown) {
      lateShown = true;
      bounce = 0.001;
      onEvent?.("late");
    }
    if (bounce) bounce = Math.min(1, bounce + delta / 2.3) % 1;
    for (const name in awake) awake[name] = toward(awake[name], wanted(name), waking[name]);
    sent = toward(sent, awake.terminus > 0.6 || !wantSent() ? wantSent() : 0, wantSent() ? 3.4 : 0.8);
    lift = awake.music > 0.9 ? Math.min(1, lift + delta / 7) : 0;
    draw(delta);
    const settled = !flight && progress === goal && Object.keys(awake).every((name) => awake[name] === wanted(name)) && (!awake.music || lift === 1) && sent === wantSent() && Math.abs(wantTogether - together) < 0.001 && Math.abs(wantCarrier - carrier) < 0.004
      && !refusal && !bounce && !restart && locked === store && returned === store && sealed === (inside ? 1 : 0);
    if (!settled) {
      awakeUntil = Math.max(awakeUntil, now + 900);
      restless = now + 1500;
    }
    if (running && now < awakeUntil) frame = requestAnimationFrame(step);
    else last = 0;
  }

  function draw(delta = 0) {
    place(delta);
    const { ui, network, api, queue, worker, database } = parts;
    for (const [name, { at: [x, y, z] }] of Object.entries(stations)) if (parts[name]) parts[name].group.visible = Math.hypot(camera.position.x - x, camera.position.z - z) < sight + (lite ? -4 : 6);
    const close = (name, reach) => 1 - clamp(distance(progress, spans[name]) / reach);
    ui?.update(together, awake.ui, time);
    network?.update(carrier, close("network", 0.8), time);
    api?.update(doors, refusal, close("api", 0.8), time);
    queue?.update(progress - at.waiting);
    worker?.update(sealed, work, time);
    database?.update(locked, returned, bounce, time);
    parts.about?.update(awake.about, ease((awake.about - 0.15) / 0.3));
    parts.career?.update(ease(awake.career), ease(progress - at.career), time);
    for (const name of ["clients", "workshop", "skills", "team"]) parts[name]?.update(awake[name], time, delta);
    const showing = awake.clients > 0.6 ? parts.clients?.shown ?? -1 : -1;
    if (showing !== shown) onShow?.("clients", shown = showing);
    parts.music?.update(awake.music, lift, time);
    parts.terminus?.update(awake.terminus, sent, time);
    // The halo ignores depth, so it fades while the cart passes behind things.
    cart.glow(0.5 + Math.sin(time * 1.9) * 0.5, 1 - clamp(Math.abs(progress - Math.round(progress)) * 5));
    tag();
    renderer.shadowMap.needsUpdate = true;
    shade.shadeMatrix.value = key.shadow.matrix;
    if (!key.shadow.map) {
      // The first pass makes the shadow map that the baked surfaces read.
      shade.shadeOn.value = 0;
    } else {
      shade.shadeMap.value = key.shadow.map.depthTexture;
      shade.shadeOn.value = 1;
    }
    renderer.render(scene, camera);
  }

  /** Tells the page where each career building stands on screen, so it can name them. */
  let tagged = false;
  function tag() {
    const strength = 1 - ease((distance(progress, spans.career) - 0.1) / 0.16);
    if (!onTags || !parts.career || (!strength && !tagged)) return;
    tagged = strength > 0;
    const near = Math.round(clamp(progress - at.career) * 4);
    onTags(parts.career.tops.map((top) => {
      head.copy(top).project(camera);
      return [(head.x + 1) / 2 * canvas.clientWidth, (1 - head.y) / 2 * canvas.clientHeight];
    }), strength, parts.career.chosen >= 0 ? parts.career.chosen : near);
  }

  const handover = (value) => ease((value - at.lifi - 0.15) / 0.7);

  function wake(duration = IDLE_AFTER) {
    awakeUntil = performance.now() + duration;
    restless = performance.now() + 1500;
    if (running && !frame) frame = requestAnimationFrame(step);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    tall = width <= 860;
    shots = shotList(tall);
    ratio = pixelRatio ?? Math.min(devicePixelRatio || 1, maxRatio);
    const shadow = tall ? 512 : 1024;
    if (key.shadow.mapSize.x !== shadow) {
      key.shadow.mapSize.set(shadow, shadow);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    compose(progress);
    if (running) draw();
    wake();
  }

  function pick(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const y = 1 - ((event.clientY - bounds.top) / bounds.height) * 2;
    raycaster.setFromCamera(new Vector2(x, y), camera);
    const hits = targets.flatMap(([object, name]) => raycaster.intersectObject(object, true)
      .filter((hit) => hit.object.isMesh && !hit.object.material.transparent).slice(0, 1).map(({ distance }) => ({ distance, name })));
    return hits.sort((a, b) => a.distance - b.distance)[0]?.name;
  }

  let lastHover = 0;
  function move(event) {
    if (event.pointerType !== "mouse" || !running) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, 1 - ((event.clientY - bounds.top) / bounds.height) * 2);
    wake();
    if (event.timeStamp - lastHover > 90) {
      lastHover = event.timeStamp;
      const name = event.target === canvas ? pick(event) : undefined;
      waved = name === "cart";
      onHover?.(name);
    }
  }
  function click(event) {
    const name = pick(event);
    if (name) onPick?.(name);
  }
  function lost(event) {
    event.preventDefault();
    running = false;
    cancelAnimationFrame(frame);
    onLost?.();
  }
  window.addEventListener("pointermove", move, { passive: true });
  canvas.addEventListener("click", click);
  canvas.addEventListener("webglcontextlost", lost);
  new ResizeObserver(resize).observe(canvas);
  resize();
  // The other exhibits arrive while the visitor looks around, nearest first.
  const waiting = new Set(Object.keys(exhibits));
  const fetchNext = (name, job) => {
    waiting.delete(name);
    return bring(name, job).catch((error) => { console.warn(`The ${name} exhibit did not load.`, error); });
  };
  await Promise.all(first.map(([name, job]) => fetchNext(name, job)));
  onProgress?.(0.92);
  await renderer.compileAsync(scene, camera);
  onProgress?.(0.97);
  // Shadow shaders are only built when something first casts one, so draw every kind once before the page shows.
  const culled = [];
  scene.traverse((part) => {
    if (part.isInstancedMesh && part.castShadow && part.frustumCulled) culled.push(part);
  });
  for (const part of culled) part.frustumCulled = false;
  draw();
  for (const part of culled) part.frustumCulled = true;

  goal = from;
  opened = true;
  sharpenNear();
  const rest = (async () => {
    const worker = async () => { while (waiting.size) await fetchNext([...waiting].sort((a, b) => reach(a, goal) - reach(b, goal))[0]); };
    await Promise.all([worker(), worker()]);
  })();

  return {
    /** Settles once every exhibit has arrived. */
    complete: rest,
    setProgress(value) {
      if (Math.abs(value - goal) < 0.0005) return;
      goal = value;
      sharpenNear();
      if (distance(value, spans.network) > 0.4) swapped = false;
      if (value < 0.5) attempt = 1;
      wake();
    },
    /** Jump without easing, for the first frame and for still images. */
    settle(value, seconds = 0) {
      // On a phone the stage only gets its size once the scene is live.
      resize();
      goal = progress = value;
      sharpenNear();
      if (flight) onFlight?.(false);
      flight = undefined;
      together = value > at.ui - 0.2 ? 1 : 0;
      carrier = handover(value);
      doors = ease((value - at.gate - 0.05) / 0.3);
      sealed = work = Math.abs(value - at.chamber) < 0.05 ? 1 : 0;
      locked = returned = value > at.vault - 0.06 ? 1 : 0;
      for (const name in awake) awake[name] = wanted(name);
      lift = 0.21 * awake.music;
      sent = wantSent();
      time = seconds;
      draw();
    },
    /** Whether the machine at a stop can run its interaction now. */
    ready(name) {
      if (flight) return false;
      if (name === "worker") return !restart && sealed === 1 && Math.abs(progress - at.chamber) < 0.12;
      if (name === "database") return returned >= 1 && !bounce && Math.abs(progress - at.vault) < 0.12;
      return true;
    },
    /** Runs a stop's interaction. Returns whether its control now reads as switched on. */
    act(name) {
      wake();
      if (name === "network") return (swapped = !swapped);
      if (name === "api" && !refusal && distance(progress, spans.api) < 0.4) {
        refusal = 0.001;
        onEvent?.("refused");
      }
      if (name === "worker" && !restart && Math.abs(progress - at.chamber) < 0.22) {
        attempt = 2;
        lateShown = false;
        restart = 1;
        onEvent?.("retry");
      }
      if (name === "database" && returned >= 1 && !bounce) {
        bounce = 0.001;
        onEvent?.("late");
      }
      // The other places play their motion again.
      if (name in awake) awake[name] = lift = 0;
      if (name === "terminus") sent = 0;
      return false;
    },
    /** Pick out one item at a stop, or none with -1. */
    point(name, index) {
      if (parts[name]) parts[name].chosen = index;
      wake();
    },
    setRunning(value) {
      if (running === value) return;
      running = value;
      if (value) wake();
      else {
        cancelAnimationFrame(frame);
        frame = last = 0;
      }
    },
    get attempt() { return attempt; },
    get stats() { return { ...renderer.info.render, ratio, awake: Boolean(frame) }; }
  };
}
