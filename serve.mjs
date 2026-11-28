// Minimal static server for the lab: no dependencies, localhost only.
// Usage: node serve.mjs [port]   (default 3004)
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 3004);
const host = "127.0.0.1";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".pdf": "application/pdf",
  ".png": "image/png",
};

function send(response, status, message) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(message);
}

createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
  } catch {
    return send(response, 400, "Bad request");
  }
  if (pathname === "/") pathname = "/specimen.html";

  // Stay inside the lab folder and never serve dotfiles such as .git.
  const filePath = normalize(join(root, pathname));
  const relative = filePath.slice(root.length);
  if (!filePath.startsWith(root) || relative.split(sep).some((part) => part.startsWith("."))) {
    return send(response, 404, "Not found");
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return send(response, 404, "Not found");
    response.writeHead(200, {
      "Content-Type": types[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": info.size,
      "Cache-Control": "no-cache",
    });
    createReadStream(filePath).pipe(response);
  } catch {
    send(response, 404, "Not found");
  }
}).listen(port, host, () => {
  console.log(`Type lab: http://${host}:${port}`);
});
