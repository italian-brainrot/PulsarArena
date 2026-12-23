import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { watch } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const port = Number(process.env.PORT || 8080);
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

await build();
console.log("Initial build complete.");

let rebuildTimer;
watch(
  path.join(root, "src"),
  { recursive: true },
  () => {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => {
      build()
        .then(() => console.log("Rebuilt PulsarArena.html"))
        .catch((error) => {
          console.error("Build failed:", error.message);
        });
    }, 80);
  },
  (error) => {
    if (error) console.error("Source watcher failed:", error);
  },
);

const server = createServer(async (request, response) => {
  try {
    const url = new URL(
      request.url,
      `http://${request.headers.host || "localhost"}`,
    );
    const requested = url.pathname === "/" ? "/PulsarArena.html" : url.pathname;
    const filename = path.resolve(root, "." + requested);
    const relative = path.relative(root, filename);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }
    const body = await readFile(filename);
    response.writeHead(200, {
      "Content-Type":
        contentTypes[path.extname(filename)] || "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`PulsarArena dev server: http://localhost:${port}`);
});
