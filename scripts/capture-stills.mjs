// Renders the still images used before the scene loads and whenever it cannot run.
// Usage: npm run build && node scripts/capture-stills.mjs && npm run build
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const root = new URL("../", import.meta.url);
const site = new URL("dist/", root);
const types = { js: "text/javascript", glb: "model/gltf-binary", webp: "image/webp" };
const stills = new URL("assets/stills/", root);
await mkdir(stills, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
const shots = [
  ["hero", 0, 0.8], ["about", 1, 1], ["career", 3, 1], ["ui", 4, 1], ["network", 5.35, 2], ["api", 7, 1], ["queue", 9, 1], ["worker", 11, 1],
  ["clients", 13, 1], ["workshop", 14, 1], ["skills", 15, 1], ["team", 16, 1.3], ["music", 17, 1], ["contact", 18, 1]
];
const views = [["wide", 1600, 1000], ["tall", 780, 740]];
for (const [view, width, height] of views) {
  const page = await browser.newPage({ viewport: { width, height } });
  // The scene picks its framing from the canvas width in CSS pixels.
  const scale = view === "tall" ? 0.5 : 1;
  // The scene fetches its models, so the page needs an address. This one only exists inside this browser.
  await page.route("http://stills.test/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path) return route.fulfill({ contentType: "text/html", body: `<body style="margin:0"><canvas style="display:block;width:${width * scale}px;height:${height * scale}px"></canvas><script src="journey-scene.js"></script>` });
    const body = await readFile(new URL(path, site)).catch(() => undefined);
    return body ? route.fulfill({ body, contentType: types[path.split(".").pop()] }) : route.fulfill({ status: 404 });
  });
  await page.goto("http://stills.test/");
  await page.evaluate(async (ratio) => {
    window.scene = await window.JourneyScene.mount(document.querySelector("canvas"), { pixelRatio: ratio });
    await window.scene.complete;
  }, 1 / scale);
  for (const [name, progress, seconds] of shots) {
    const data = await page.evaluate(([at, time]) => {
      window.scene.settle(at, time);
      window.scene.settle(at, time);
      return document.querySelector("canvas").toDataURL("image/webp", 0.82);
    }, [progress, seconds]);
    await writeFile(new URL(`${name}-${view}.webp`, stills), Buffer.from(data.split(",")[1], "base64"));
  }
  await page.close();
}
await browser.close();
