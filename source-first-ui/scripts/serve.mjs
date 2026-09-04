#!/usr/bin/env node
// serve.mjs - serve a directory over http so the contact sheet can be opened.
//
// The browser pane refuses file:// URLs, so a sheet on disk cannot be looked
// at directly. This is the smallest possible static server that closes that
// gap. No dependencies, no config.
//
//   serve.mjs <dir> [--port 4321]
//
// Run it in the background, then navigate the browser pane to
// http://localhost:<port>/<file>.html and screenshot.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, resolve, extname, normalize } from "node:path";

const argv = process.argv.slice(2);
const dirArg = argv.find((a) => !a.startsWith("--")) || ".";
const portFlag = argv.indexOf("--port");
const port = portFlag !== -1 ? Number(argv[portFlag + 1]) : 4321;
const root = resolve(dirArg);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    // Strip any traversal before joining, so the server cannot be walked out
    // of its root directory.
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\.]+)/, "");
    let target = join(root, rel || "index.html");
    if (!resolve(target).startsWith(root)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    const info = await stat(target).catch(() => null);
    if (info && info.isDirectory()) target = join(target, "index.html");
    const body = await readFile(target);
    res.writeHead(200, { "content-type": TYPES[extname(target)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("not found");
  }
}).listen(port, () => {
  console.log(`serving ${root} on http://localhost:${port}`);
});
