// Dependency-free loopback server for the prebuilt static distribution.
import { createServer } from "node:http";
import { createReadStream, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { extname, join } from "node:path";
const root = fileURLToPath(new URL("./out/", import.meta.url));
const paths = new Set(
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(root.length)
        .replaceAll("\\", "/"),
    ),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ttf": "font/ttf",
};
const port = Number(process.env.PORT || 3101);
createServer((req, res) => {
  let path;
  try {
    path = decodeURIComponent(req.url.split("?")[0].slice(1)) || "index.html";
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (!paths.has(path)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    mime[extname(path)] || "application/octet-stream",
  );
  res.setHeader("Cache-Control", "no-cache");
  createReadStream(join(root, path))
    .on("error", () => res.destroy())
    .pipe(res);
}).listen(port, "127.0.0.1", () =>
  console.log("CodeTrace running at http://127.0.0.1:" + port),
);
