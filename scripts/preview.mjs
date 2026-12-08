// Shows the built site (the "out" folder) on this computer, the way a static hosting serves it.
// Usage: npm run preview
// If the build was made for a sub-folder, pass it too: node scripts/preview.mjs /ASCEND-Site-Portfolio
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const OUT = path.resolve("out");
const BASE = process.argv[2] ?? "";
const PORT = 3001;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

const isFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile();
const send = (req, res, code, file) => {
  const type = TYPES[path.extname(file)] ?? "application/octet-stream";
  const size = fs.statSync(file).size;
  const range = code === 200 ? req.headers.range : undefined;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < size) {
        res.writeHead(206, {
          "Content-Type": type,
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": end - start + 1,
          "Cache-Control": "no-cache",
        });
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      return res.end();
    }
  }
  res.writeHead(code, {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Content-Length": size,
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(file).pipe(res);
};
const notFound = (req, res) => send(req, res, 404, path.join(OUT, "404.html"));

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);

    if (BASE && pathname === "/") {
      res.writeHead(302, { Location: `${BASE}/` });
      return res.end();
    }
    if (BASE && pathname !== BASE && !pathname.startsWith(`${BASE}/`)) return notFound(req, res);

    const target = path.join(OUT, pathname.slice(BASE.length));
    if (!target.startsWith(OUT)) return notFound(req, res);
    if (isFile(target)) return send(req, res, 200, target);
    if (isFile(path.join(target, "index.html"))) {
      if (!pathname.endsWith("/")) {
        res.writeHead(301, { Location: `${pathname}/${url.search}` });
        return res.end();
      }
      return send(req, res, 200, path.join(target, "index.html"));
    }
    return notFound(req, res);
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}/`));
