import { createServer, request as httpRequest } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve("frontend/dist/frontend/browser");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) {
    const proxy = httpRequest(
      `http://127.0.0.1:8100${req.url}`,
      { headers: { accept: "application/json" } },
      (upstream) => {
        res.writeHead(upstream.statusCode, {
          "content-type": "application/json",
          "cache-control": "no-store",
        });
        upstream.pipe(res);
      },
    );
    proxy.on("error", () => {
      res.writeHead(502);
      res.end();
    });
    proxy.end();
    return;
  }
  try {
    let file = resolve(
      root,
      "." + decodeURIComponent(new URL(req.url, "http://localhost").pathname),
    );
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      if (!(await stat(file)).isFile()) file = resolve(root, "index.html");
    } catch {
      file = extname(file) ? file : resolve(root, "index.html");
    }
    let body = await readFile(file);
    if (extname(file) === ".js") {
      // Both baseline and result use the same local API, instead of the example production domain.
      body = Buffer.from(
        body.toString().replaceAll("https://TON-DOMAINE.com/api", "/api"),
      );
    }
    const headers = {
      "content-type": types[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    };
    if (
      /\.(html|js|css|svg)$/.test(file) &&
      req.headers["accept-encoding"]?.includes("gzip")
    ) {
      body = gzipSync(body);
      headers["content-encoding"] = "gzip";
    }
    res.writeHead(200, { ...headers, "content-length": body.length });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(8101, "127.0.0.1", () =>
  console.log("Performance fixture: http://127.0.0.1:8101"),
);
