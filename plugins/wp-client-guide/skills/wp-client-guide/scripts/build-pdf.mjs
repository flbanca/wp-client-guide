#!/usr/bin/env node
/**
 * Prints a guide HTML page to an A4 PDF with page numbers, using headless Chrome.
 * Usage: node build-pdf.mjs guide.html "Guide.pdf" ["Footer label"]
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { openBrowser } from "./lib/browser.mjs";

const [input, output, label = ""] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node build-pdf.mjs guide.html "Guide.pdf" ["Footer label"]');
  process.exit(1);
}

// The guide folder is served over http for the few seconds of the build, because Chrome refuses CSS masks
// (the icons) on file:// pages. The server is deliberately narrow: this machine only, files inside the guide
// folder only, guide file types only, and never hidden files (a `.guide-password` often sits right there).
const root = fs.realpathSync(path.dirname(path.resolve(input)));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff" };
const server = http.createServer((req, res) => {
  const deny = () => { res.writeHead(404); res.end(); };
  if (req.method !== "GET") return deny();
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return deny(); }
  if (rel.split("/").some((part) => part.startsWith("."))) return deny();
  const type = types[path.extname(rel).toLowerCase()];
  if (!type) return deny();
  let file;
  try { file = fs.realpathSync(path.join(root, rel)); } catch { return deny(); }
  if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) return deny();
  res.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const pageUrl = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(path.basename(input))}`;

const session = await openBrowser({ width: 1200, height: 900, scale: 1, stepTimeout: 120 });
let pdf;
let missing = [];
try {
  await session.goto(pageUrl, 300);
  // Wait for images and fonts.
  for (let i = 0; i < 80; i++) {
    const ready = await session.evaluate("document.readyState === 'complete' && [...document.images].every((i) => i.complete) && document.fonts.status === 'loaded'");
    if (ready) break;
    await session.sleep(250);
  }
  missing = await session.evaluate("[...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'))");
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const footer = `<div style="width:100%;font:8px Arial,sans-serif;color:#888;padding:0 16mm;display:flex;justify-content:space-between">
  <span>${esc(label)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
  pdf = await session.send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: footer,
  });
} finally {
  server.close();
  await session.close();
}
if (!pdf?.result?.data) {
  console.error(`PDF build failed: ${pdf?.error?.message || "no data from Chrome"}`);
  process.exit(1);
}
fs.writeFileSync(output, Buffer.from(pdf.result.data, "base64"));
console.log(`PDF: ${output} (${(fs.statSync(output).size / 1048576).toFixed(1)} MB)` + (missing.length ? `\nMissing images: ${missing.join(", ")}` : ""));
if (missing.length) process.exitCode = 2;
