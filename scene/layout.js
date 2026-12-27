import { CatmullRomCurve3, Vector3 } from "three";

export const SLOPE = 0.149;
export const floorAt = (z) => -5.2 + z * SLOPE;

const place = (x, z, turn, size, surface = "board") => ({ at: [x, z * SLOPE, z], turn, size, surface });
// The line runs down one side of the hall, bends at the far end, and comes back up the other side.
// Everything on the way back is turned around, so it still faces the arriving cart.
export const stations = {
  start: place(-14, 0, 0, [5.4, 5.6], "boardGraphite"),
  about: place(-13, -13.5, 0, [11.8, 9.6], "boardGraphite"),
  career: place(-15, -37, 0, [15, 9.6], "boardGreen"),
  ui: place(-12, -61, 0, [12.4, 9.6], "boardBlue"),
  network: place(-16, -85, 0, [13.4, 9], "boardGreen"),
  api: place(-11, -109, 0, [11.5, 10], "boardPlum"),
  queue: place(-16, -133, 0, [13.5, 10.5]),
  worker: place(-12, -157, 0, [11, 10]),
  database: place(13, -157, Math.PI, [11.5, 10.5]),
  clients: place(15, -133, Math.PI, [14.6, 10], "boardBlue"),
  workshop: place(12, -109, Math.PI, [12.5, 10], "boardGraphite"),
  skills: place(15, -85, Math.PI, [12.5, 9.6], "boardPlum"),
  team: place(13, -61, Math.PI, [13.8, 11], "boardGreen"),
  music: place(15, -37, Math.PI, [13, 10.2], "boardBlue"),
  terminus: place(12, -13, Math.PI, [12, 9.4], "boardGraphite")
};
const bend = { at: [0, -174 * SLOPE, -174], turn: 0 };
const up = new Vector3(0, 1, 0);

/** Turn a direction from a stop's own axes into the hall's. */
export const facing = (name, x, y, z) => new Vector3(x, y, z).applyAxisAngle(up, stations[name].turn);
/** Turn a position beside a stop into a position in the hall. */
export function near(name, x, y, z) {
  const { at, turn } = stations[name] ?? bend;
  return new Vector3(x, y, z).applyAxisAngle(up, turn).add(new Vector3(...at));
}
export function settleAt(group, name) {
  const { at, turn } = stations[name];
  group.position.set(...at);
  group.rotation.y = turn;
  return group;
}

// The cart's route, in coordinates local to each stop. Named points are where it pauses.
const route = [
  ["start", 0, 0.95, 0.6, "start"], ["start", 0.2, 0.95, -2.5],
  ["about", 0.7, 1.15, 5.8], ["about", 0, 0.95, 3.6, "about"], ["about", -4.6, 0.95, 2], ["about", -5, 0.95, -4],
  ["career", -5.9, 1.2, 8.4], ["career", -4.9, 1, 5.7, "career"], ["career", -1.4, 1.4, 3.5], ["career", 2.6, 2.05, 3], ["career", 5.2, 2.4, 2.3, "careerNow"], ["career", 6.6, 2.2, -1], ["career", 6.2, 1.6, -4.8],
  ["ui", -0.7, 1.15, 5.8], ["ui", 0.6, 0.95, 3.7], ["ui", 4.5, 0.95, 2.4, "ui"], ["ui", 5.1, 0.95, -4.2],
  ["network", 5.2, 1.2, 6.2], ["network", 3.2, 0.95, 3.4, "lifi"], ["network", -0.2, 0.95, 4.2, "wifi"], ["network", -3.6, 0.95, 3.4], ["network", -5.8, 0.95, -0.4], ["network", -4.6, 0.95, -4.2],
  ["api", -1.4, 1.2, 6.4], ["api", 0, 0.95, 3.7, "gate"], ["api", 0, 0.95, 0], ["api", 0, 0.95, -3.4, "through"], ["api", -0.6, 0.95, -4.9],
  ["queue", 1.6, 1.7, 6.6], ["queue", 0, 1.6, 4.2], ["queue", 0, 1.6, 1.7, "waiting"], ["queue", 0, 1.6, -2.6, "slot"], ["queue", 0.4, 1.53, -5.6],
  ["worker", -1.6, 1.3, 6.4], ["worker", 0, 1.5, 3.6], ["worker", 0, 1.75, -0.4, "chamber"], ["worker", 0, 1.5, -3.8], ["worker", 0.6, 1.2, -5.6],
  ["bend", -8.5, 1.3, 3], ["bend", 0, 1.3, -2.6], ["bend", 8, 1.4, 2.6],
  ["database", 3.4, 1.7, 7.6], ["database", 2.9, 1.7, 4.2, "vault"], ["database", 0, 1.7, 3.4], ["database", -3.4, 1.65, 4], ["database", -7.2, 1.4, 1.4], ["database", -7.4, 1.2, -5],
  ["clients", -5.6, 1.3, 7.6], ["clients", -3.8, 0.95, 3.8], ["clients", 0, 0.95, 3.7], ["clients", 5.4, 0.95, 3.5, "clients"], ["clients", 8.6, 1.1, -1.2], ["clients", 8, 1.1, -6],
  ["workshop", 5.4, 1.25, 8.2], ["workshop", 3.5, 1, 4.9, "workshop"], ["workshop", 0, 0.95, 3.6], ["workshop", -4.6, 0.95, 2.9], ["workshop", -7.4, 1, -0.6], ["workshop", -7, 1, -6],
  ["skills", -4.2, 1.2, 7], ["skills", -2.6, 0.95, 3.9], ["skills", 0.6, 0.95, 3.6], ["skills", 4.6, 0.95, 3, "skills"], ["skills", 7.3, 1, -1], ["skills", 6.6, 1, -6],
  ["team", 5.4, 1.2, 8.4], ["team", 3.4, 0.97, 5.2, "team"], ["team", 0, 0.95, 4.6], ["team", -4.8, 0.95, 4.2], ["team", -8, 1, 0], ["team", -7.4, 1, -6.5],
  ["music", -5.6, 1.25, 7.6], ["music", -3, 1.18, 3.1], ["music", 0.2, 1.18, 0.4, "music"], ["music", 3.4, 1.18, -2.3], ["music", 5.8, 1.15, -4.8], ["music", 6.4, 1.1, -7.4],
  ["terminus", 3, 1.2, 7.4], ["terminus", 0.9, 0.95, 4.4], ["terminus", 0, 0.95, 1.9, "terminus"], ["terminus", 0, 0.95, 0.4]
];
export const path = new CatmullRomCurve3(route.map(([name, x, y, z]) => near(name, x, y, z)), false, "centripetal");
// Fine steps keep the sleepers evenly spaced where the line speeds up between points.
path.arcLengthDivisions = 1200;
export const pathTime = (label) => route.findIndex((point) => point[4] === label) / (route.length - 1);
