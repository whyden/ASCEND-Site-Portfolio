import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/mark3d.mjs", ["../src/lib/mark3d.mjs", "text/javascript"]],
  ["/ascend.obj", ["ascend.obj", "text/plain"]],
  ["/wordmark.svg", ["../public/brand/ascend-wordmark-white.svg", "image/svg+xml"]],
]);

createServer(async (request, response) => {
  const asset = assets.get(request.url.split("?")[0]);
  if (!asset) return response.writeHead(404).end();
  try {
    const data = await readFile(new URL(asset[0], import.meta.url));
    response.writeHead(200, { "Content-Type": asset[1], "Cache-Control": "no-store" });
    response.end(data);
  } catch {
    response.writeHead(500).end();
  }
}).listen(4173, "127.0.0.1", () => console.log("http://localhost:4173/"));
