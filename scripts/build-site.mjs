import { cp, mkdir, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const publicPaths = [
  "assets",
  "index.html",
  "storefront.html",
  "styles.css",
  "dropdown.js",
  "off-the-record.js",
  "portfolio.js",
  "stack-board.js",
  "startup.js",
  "storefront.js",
  "theme.js",
  "visitor.js"
];

await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all(publicPaths.map((path) =>
  cp(new URL(path, root), new URL(path, output), { recursive: true })
));
