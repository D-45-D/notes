import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const port = Number(process.env.PORT) || 8788;
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const filePath = path.resolve(distDir, relative);

    if (filePath !== distDir && !filePath.startsWith(`${distDir}${path.sep}`)) {
      response.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
      response.end("Bad request");
      return;
    }

    let target = filePath;
    try {
      target = (await stat(target)).isDirectory() ? path.join(target, "index.html") : target;
    } catch {
      target = path.join(distDir, "404.html");
    }

    const info = await stat(target);
    const notFound = target === path.join(distDir, "404.html");
    response.writeHead(notFound ? 404 : 200, {
      "content-type": types[path.extname(target)] ?? "application/octet-stream",
      "content-length": info.size,
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    createReadStream(target).pipe(response);
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 404, {
      "content-type": "text/plain; charset=utf-8",
    });
    response.end(error instanceof URIError ? "Bad request" : "Not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Preview: http://127.0.0.1:${port}`);
});
