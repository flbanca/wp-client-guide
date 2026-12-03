#!/usr/bin/env node
/**
 * Annotated screenshots of a WordPress admin for client guides.
 *
 * Usage: node capture.mjs <shots.mjs> [--only id1,id2]
 *
 * The config module exports default (full reference: references/shots.md):
 * {
 *   baseUrl: "https://staging.example.com",
 *   // login, one of:
 *   user: "guide-editor", passwordFile: ".guide-password",   // or env WP_GUIDE_PASSWORD
 *   cookieCommand: "wp eval '…'",                             // local sites with WP-CLI
 *   cookieFile: "cookie.txt",
 *   outDir: "img",
 *   viewport: { width: 1440, height: 960, scale: 1.5 },
 *   color: "#d72a9a",          // highlight colour printed by theme.mjs
 *   hideCss: "…",              // CSS injected on every shot (e.g. admin notices)
 *   shots: [{ id, url, editor, wait, prepare, scrollTo, scrollBlock, highlights, highlightPad, clip, pad, hideCss }]
 * }
 * Highlights are element expressions evaluated in the page with the helper object H; they are
 * numbered 1, 2, 3… in order (null skips a number).
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { HELPERS, NO_AUTOSAVE, READY_EDITOR, READY_ELEMENTOR, login, logout, openBrowser } from "./lib/browser.mjs";

const args = process.argv.slice(2);
if (!args[0]) {
  console.error("Usage: node capture.mjs <shots.mjs> [--only id1,id2]");
  process.exit(1);
}
const configPath = path.resolve(args[0]);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const config = (await import(pathToFileURL(configPath).href)).default;
const baseDir = path.dirname(configPath);
const outDir = path.resolve(baseDir, config.outDir || "img");
fs.mkdirSync(outDir, { recursive: true });

const vp = Object.assign({ width: 1440, height: 960, scale: 1.5 }, config.viewport || {});
const color = config.color || "#d72a9a";

// The config is a JavaScript module: it runs with your user's permissions, like any script.
// Only run shot lists you (or Claude, in front of you) wrote for this site.
const session = await openBrowser({ ...vp, stepTimeout: config.stepTimeout || 30 });
const { send, evaluate, goto, sleep } = session;
try {
  await login(session, config, baseDir);
} catch (err) {
  console.log(`LOGIN ERROR ${err.message}`);
  await session.close();
  process.exit(1);
}

const overlay = (rects) => `
(() => {
  const root = document.createElement('div');
  root.id = '__guide_overlay';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  ${JSON.stringify(rects)}.forEach((r) => {
    if (!r) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const top = Math.max(4, r.y), left = Math.max(4, r.x);
    r = { n: r.n, x: left, y: top, w: Math.min(vw - 4, r.x + r.w) - left, h: Math.min(vh - 4, r.y + r.h) - top };
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;border:4px solid ${color};border-radius:10px;box-shadow:0 0 0 3px rgba(255,255,255,.85),0 6px 18px rgba(0,0,0,.25)';
    const badge = document.createElement('div');
    badge.textContent = r.n;
    const bx = Math.max(4, r.x - 16), by = Math.max(4, r.y - 16);
    badge.style.cssText = 'position:absolute;left:' + bx + 'px;top:' + by + 'px;width:32px;height:32px;border-radius:50%;background:${color};color:#fff;font:700 17px/32px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 3px #fff';
    root.appendChild(box);
    root.appendChild(badge);
  });
  document.body.appendChild(root);
})()
`;

const report = [];
for (const shot of config.shots) {
  if (only && !only.includes(shot.id)) continue;
  const problems = [];
  try {
    // A blank page between shots avoids editors blocking each other (unsaved state, open dialogs).
    await goto("about:blank", 100);
    await goto(new URL(shot.url, config.baseUrl).href, shot.wait || 1500);
    const landed = await evaluate("location.href");
    if (/wp-login\.php/.test(landed)) throw new Error("not logged in (redirected to wp-login.php)");
    if (shot.editor === "elementor") await evaluate(READY_ELEMENTOR);
    else if (shot.editor) await evaluate(READY_EDITOR);
    await evaluate(HELPERS);
    await evaluate(NO_AUTOSAVE);
    const hideCss = [config.hideCss, shot.hideCss].filter(Boolean).join("\n");
    if (hideCss) {
      await evaluate(`(() => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(hideCss)}; document.head.appendChild(st); })()`);
    }
    if (shot.prepare) await evaluate(`(async () => { ${shot.prepare} })()`);
    if (shot.scrollTo) {
      const ok = await evaluate(`(async () => { const el = ${shot.scrollTo}; if (!el) return false; el.scrollIntoView({ block: '${shot.scrollBlock || "center"}' }); await H.wait(700); return true; })()`);
      if (!ok) problems.push("scrollTo not found");
    }
    await sleep(shot.settle || 600);
    const rects = [];
    for (const [i, expr] of (shot.highlights || []).entries()) {
      if (!expr) continue;
      const r = await evaluate(`(() => { const el = ${expr}; return el ? Object.assign(H.rect(el, ${shot.highlightPad ?? 6}), { n: ${i + 1} }) : null; })()`);
      if (!r || r.w <= 12 || r.h <= 12) problems.push(`highlight ${i + 1} not found or invisible: ${expr}`);
      else if (r.y + r.h < 0 || r.y > vp.height || r.x > vp.width) problems.push(`highlight ${i + 1} outside the viewport`);
      rects.push(r);
    }
    await evaluate(overlay(rects));
    let clip;
    if (shot.clip) {
      const c = await evaluate(`(() => { const el = ${shot.clip}; return el ? Object.assign(H.rect(el, ${shot.pad ?? 24}), { sx: scrollX, sy: scrollY }) : null; })()`);
      if (!c) problems.push("clip not found");
      else {
        // The clip is in page coordinates: viewport rect + current scroll.
        const x = Math.max(0, c.x), y = Math.max(0, c.y);
        const width = Math.min(vp.width, c.x + c.w) - x, height = Math.min(vp.height, c.y + c.h) - y;
        clip = { x: x + c.sx, y: y + c.sy, width, height, scale: 1 };
      }
    }
    const shotRes = await send("Page.captureScreenshot", { format: "jpeg", quality: 82, ...(clip ? { clip } : {}) });
    const file = path.join(outDir, `${shot.id}.jpg`);
    fs.writeFileSync(file, Buffer.from(shotRes.result.data, "base64"));
    report.push({ id: shot.id, file, problems });
  } catch (err) {
    report.push({ id: shot.id, error: String(err.message || err).slice(0, 400), problems });
  }
}

await logout(session);
await session.close();
for (const r of report) {
  const status = r.error ? `ERROR ${r.error}` : r.problems.length ? `WARN ${r.problems.join(" | ")}` : "ok";
  console.log(`${r.id}: ${status}`);
}
if (session.errors.length) console.log("Page JS errors:\n  " + [...new Set(session.errors)].slice(0, 8).join("\n  "));
process.exit(report.some((r) => r.error) ? 1 : 0);
