#!/usr/bin/env node
/**
 * Pre-flight check: can this machine produce a guide for this site?
 *
 * Usage:
 *   node doctor.mjs --url https://staging.example.com [--user guide-editor] [--password-file .guide-password]
 *   node doctor.mjs --config shots.mjs        (reads baseUrl and login settings from the shots config)
 * Password: --password-file, or the env var WP_GUIDE_PASSWORD. Never pass it on the command line.
 *
 * Prints a checklist (✓ / ✗ / –) with a hint for each problem. Exit code 1 if something blocking fails.
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { findChrome, isLocalUrl, login, logout, openBrowser } from "./lib/browser.mjs";

const argv = process.argv.slice(2);
const flag = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
let cfg = {};
let baseDir = process.cwd();
if (flag("--config")) {
  const p = path.resolve(flag("--config"));
  cfg = { ...(await import(pathToFileURL(p).href)).default };
  baseDir = path.dirname(p);
}
if (flag("--url")) cfg.baseUrl = flag("--url");
if (flag("--user")) cfg.user = flag("--user");
if (flag("--password-file")) cfg.passwordFile = flag("--password-file");
if (!cfg.baseUrl) {
  console.error("Usage: node doctor.mjs --url https://site [--user name] [--password-file file]  |  --config shots.mjs");
  process.exit(1);
}
const base = cfg.baseUrl.replace(/\/+$/, "");

const results = [];
const check = (ok, label, hint = "", blocking = true) => results.push({ ok, label, hint, blocking });

// 1. Tools on this machine
const nodeMajor = Number(process.versions.node.split(".")[0]);
check(nodeMajor >= 22 && typeof WebSocket === "function", `Node ${process.versions.node}`,
  "Node 22 or newer is needed (built-in WebSocket): https://nodejs.org");
const chrome = findChrome();
check(!!chrome, chrome ? `Chrome: ${chrome}` : "Chrome", "Install Google Chrome, or set CHROME_PATH to a Chromium-based browser");
let hasSwift = false;
try { execSync("command -v swift", { stdio: "ignore" }); hasSwift = true; } catch {}
let hasPdftoppm = false;
try { execSync("command -v pdftoppm", { stdio: "ignore" }); hasPdftoppm = true; } catch {}
check(hasSwift || hasPdftoppm, hasSwift ? "Page previews: swift (macOS)" : hasPdftoppm ? "Page previews: pdftoppm" : "Page previews",
  "Optional: on macOS swift is built in; elsewhere install poppler (pdftoppm). Without it, check the PDF by opening it.", false);
let hasWpCli = false;
try { execSync("wp --version", { stdio: "ignore", timeout: 60000 }); hasWpCli = true; } catch {}
check(hasWpCli, hasWpCli ? "WP-CLI available" : "WP-CLI", "Optional: only for local sites (cookie login, language packs). Username/password login works without it.", false);

// 2. The site
let restRoot = null;
let siteUp = false;
try {
  const res = await fetch(`${base}/wp-login.php`, { redirect: "follow" });
  const html = await res.text();
  const isWp = /id="loginform"|wp-login\.php|wp-submit/.test(html);
  siteUp = res.ok;
  check(res.ok && isWp, `Site reachable: ${base} (HTTP ${res.status})`,
    isWp ? "" : "wp-login.php doesn't look like WordPress: custom login URL (security plugin) or wrong address?");
} catch (err) {
  check(false, `Site reachable: ${base}`, `Can't connect (${err.cause?.code || err.message}). Is the local site running / the URL right?`);
}
if (siteUp) try {
  const res = await fetch(`${base}/wp-json/`);
  if (res.ok) restRoot = await res.json();
  check(!!restRoot, restRoot ? `WordPress REST API: "${restRoot.name}"` : "WordPress REST API",
    "The REST API is blocked (security plugin?). The inventory will be less complete.", false);
} catch {
  check(false, "WordPress REST API", "Not reachable: the inventory will be less complete.", false);
}
if (restRoot) {
  const ns = restRoot.namespaces || [];
  const known = { "wc/v3": "WooCommerce", "yoast/v1": "Yoast SEO", "elementor/v1": "Elementor", "acf/v3": "ACF", "contact-form-7/v1": "Contact Form 7", "wpml/v1": "WPML", "jetpack/v4": "Jetpack" };
  const plugins = Object.entries(known).filter(([n]) => ns.includes(n)).map(([, label]) => label);
  if (plugins.length) check(true, `Plugins detected: ${plugins.join(", ")}`, "", false);
}

if (siteUp && base.startsWith("http://") && !isLocalUrl(base)) {
  check(false, "Encrypted connection", "This site is on http://, not https://: a password or login cookie would travel over the network unencrypted. Use the https address or a local copy.", false);
}

// 3. Login
const canLogin = cfg.cookieCommand || cfg.cookieFile || cfg.user;
if (!canLogin) {
  check(false, "Login", "Pass --user and a password (--password-file or WP_GUIDE_PASSWORD), ideally a temporary account with the client's role.");
} else if (!siteUp) {
  check(false, "Login", "Skipped: the site isn't reachable.", false);
} else if (chrome && nodeMajor >= 22) {
  const session = await openBrowser({ width: 1280, height: 800, scale: 1 });
  try {
    await login(session, cfg, baseDir);
    const me = await session.evaluate(`(async () => {
      const nonce = await (await fetch('/wp-admin/admin-ajax.php?action=rest-nonce')).text();
      const r = await fetch('/wp-json/wp/v2/users/me?context=edit', { headers: { 'X-WP-Nonce': nonce } });
      return r.ok ? r.json() : null;
    })()`);
    const role = me?.roles?.join(", ") || "unknown";
    check(true, `Login ok as "${me?.username || cfg.user || "(cookie)"}" — role: ${role}, admin language: ${me?.locale || "?"}`);
    if (me && !me.roles?.includes("administrator")) {
      check(true, "Non-admin account: screenshots show exactly what this role sees", "", false);
    }
  } catch (err) {
    check(false, "Login", err.message);
  } finally {
    await logout(session);
    await session.close();
  }
}

let blockingFail = false;
for (const r of results) {
  const mark = r.ok ? "✓" : r.blocking ? "✗" : "–";
  if (!r.ok && r.blocking) blockingFail = true;
  console.log(`${mark} ${r.label}${!r.ok && r.hint ? `\n    → ${r.hint}` : ""}`);
}
console.log(blockingFail ? "\nNot ready: fix the ✗ items above." : "\nReady.");
process.exit(blockingFail ? 1 : 0);
