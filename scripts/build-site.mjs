import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { buildQuickView } from "./build-quick.mjs";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const publicPaths = [
  "assets",
  "index.html",
  "storefront.html",
  "styles.css",
  "sections.css",
  "content.js",
  "journey.css",
  "journey.js",
  "quick.css",
  "dropdown.js",
  "off-the-record.js",
  "portfolio.js",
  "stack-board.js",
  "storefront.js",
  "visitor.js"
];

await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all([
  ...publicPaths.map((path) => cp(new URL(path, root), new URL(path, output), { recursive: true })),
  buildQuickView(root, output),
  build({
    entryPoints: [fileURLToPath(new URL("scene/entry.js", root))],
    outfile: fileURLToPath(new URL("journey-scene.js", output)),
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2022"
  })
]);

// Hosts rarely compress models, so each also ships as a compressed copy that the page unpacks. The plain file stays for older browsers.
const scene = new URL("assets/scene/", output);
await Promise.all((await readdir(scene)).filter((name) => name.endsWith(".glb")).map(async (name) => {
  await writeFile(new URL(`${name}z`, scene), gzipSync(await readFile(new URL(name, scene)), { level: 9 }));
}));
