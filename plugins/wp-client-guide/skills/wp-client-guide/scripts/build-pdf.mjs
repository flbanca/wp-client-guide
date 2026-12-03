#!/usr/bin/env node
/**
 * Prints a guide HTML page to an A4 PDF with page numbers, using headless Chrome.
 * Usage: node build-pdf.mjs guide.html "Guida.pdf" ["Footer label"]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";

const [input, output, label = ""] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node build-pdf.mjs guide.html "Guida.pdf" ["Footer label"]');
  process.exit(1);
}
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9800 + Math.floor(Math.random() * 150);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "guide-pdf-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); }
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { pending.set(++seq, r); ws.send(JSON.stringify({ id: seq, method, params })); });

// Serve the guide folder over http: Chrome refuses CSS masks (the icons) from file:// pages.
const root = path.dirname(path.resolve(input));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff" };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const pageUrl = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(path.basename(input))}`;

await send("Page.enable");
await send("Page.navigate", { url: pageUrl });
// Wait for images and web fonts.
for (let i = 0; i < 60; i++) {
  const r = await send("Runtime.evaluate", {
    expression: "document.readyState === 'complete' && [...document.images].every((i) => i.complete) && document.fonts.status === 'loaded'",
    returnByValue: true,
  });
  if (r.result?.result?.value) break;
  await sleep(250);
}
const missing = await send("Runtime.evaluate", {
  expression: "[...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'))",
  returnByValue: true,
});
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const footer = `<div style="width:100%;font:8px Arial,sans-serif;color:#888;padding:0 16mm;display:flex;justify-content:space-between">
  <span>${esc(label)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
const pdf = await send("Page.printToPDF", {
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate: footer,
});
fs.writeFileSync(output, Buffer.from(pdf.result.data, "base64"));
ws.close();
server.close();
await new Promise((r) => { chrome.once("exit", r); chrome.kill(); setTimeout(r, 3000); });
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
const bad = missing.result?.result?.value || [];
console.log(`PDF: ${output} (${(fs.statSync(output).size / 1048576).toFixed(1)} MB)` + (bad.length ? `\nMissing images: ${bad.join(", ")}` : ""));
