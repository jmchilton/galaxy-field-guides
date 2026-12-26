#!/usr/bin/env node
/**
 * node scripts/serve.mjs <folder> <port>: serves a built site to this machine, for browser tests and literal readers.
 * `astro preview` allows one server for each checkout, so a test would have to wait until a reader has finished.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [folder, port] = process.argv.slice(2);
const root = path.resolve(folder);
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.xml': 'application/xml',
};
const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();

http
  .createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    let file = path.join(root, decodeURIComponent(pathname));
    if (pathname.endsWith('/')) file = path.join(file, 'index.html');
    const found = file.startsWith(root + path.sep) && isFile(file);
    if (!found) file = path.join(root, '404.html');
    response.writeHead(found ? 200 : 404, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    });
    if (isFile(file)) fs.createReadStream(file).pipe(response);
    else response.end();
  })
  .listen(Number(port), 'localhost');
