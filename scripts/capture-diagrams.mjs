// Turns the client diagrams on the page into the pictures that the turntable's monitor shows.
// Usage: npm run build && node scripts/capture-diagrams.mjs && npm run build
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const markup = await read("index.html");
const font = (await readFile(new URL("assets/fonts/archivo.woff2", root))).toString("base64");
const styles = (await read("styles.css")) + (await read("sections.css")).replaceAll(/url\("assets\/[^)]*\)/g, "none");
const marker = markup.match(/<svg class="sr-only"[^]*?<\/svg>/)[0];
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
for (const [, client, diagram] of markup.matchAll(/<article class="client client-([\w-]+)">\s*(<svg class="diagram"[^]*?<\/svg>)/g)) {
  await page.setContent(`<style>${styles} @font-face { font-family: Archivo; src: url(data:font/woff2;base64,${font}); font-weight: 100 900; } body { overflow: hidden; } .diagram { width: 100vw; height: 100vh; border-radius: 0; }</style>${marker}${diagram}`);
  await page.evaluate(() => document.fonts.ready);
  const png = (await page.screenshot()).toString("base64");
  const webp = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toDataURL("image/webp", 0.86).split(",")[1];
  }, png);
  await writeFile(new URL(`assets/scene/client-${client}.webp`, root), Buffer.from(webp, "base64"));
}
await browser.close();
