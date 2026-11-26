import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("frontend/dist/frontend/browser");
const prefix = "/Omar-Idriss-D-veloppeur-Full-Stac/";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
};
createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (!pathname.startsWith(prefix)) {
    response.writeHead(404);
    response.end();
    return;
  }
  let file = resolve(root, pathname.slice(prefix.length) || "index.html");
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403);
    response.end();
    return;
  }
  try {
    if (!(await stat(file)).isFile()) file = resolve(root, "index.html");
  } catch {
    if (extname(file)) {
      response.writeHead(404);
      response.end();
      return;
    }
    file = resolve(root, "index.html");
  }
  try {
    let body = await readFile(file);
    if (extname(file) === ".html")
      body = Buffer.from(
        body.toString().replace('<base href="/"', `<base href="${prefix}"`),
      );
    response.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
}).listen(18181, "127.0.0.1", () =>
  console.log(
    "Isolated subdirectory deployment check on http://127.0.0.1:18181" + prefix,
  ),
);
