// Serves dist/ and the two API routes locally. Run `npm run build` first, then refresh after each build.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import activity from "../server/off-the-record.mjs";
import chat from "../server/portfolio-chat.mjs";

const folder = fileURLToPath(new URL("../dist/", import.meta.url));
const port = Number(process.env.PORT) || 4173;
const routes = { "/api/off-the-record": activity, "/api/portfolio-chat": chat };
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf", ".txt": "text/plain"
};

createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  try {
    if (routes[url.pathname]) {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const result = await routes[url.pathname](new Request(url, { method: request.method, headers: request.headers, body }));
      response.writeHead(result.status, Object.fromEntries(result.headers));
      response.end(Buffer.from(await result.arrayBuffer()));
      return;
    }
    const file = normalize(join(folder, decodeURIComponent(url.pathname), url.pathname.endsWith("/") ? "index.html" : ""));
    if (!file.startsWith(folder.endsWith(sep) ? folder : folder + sep)) throw new Error("Outside the site folder");
    const data = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    response.end(data);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Preview at http://localhost:${port}/`));
