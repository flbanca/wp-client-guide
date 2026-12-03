/**
 * Shared headless-Chrome session for the guide scripts (capture, inventory, doctor).
 * Talks to Chrome over the DevTools protocol with Node's built-in WebSocket/fetch: no npm install.
 */
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

export function findChrome() {
  return CHROME_CANDIDATES.find((p) => fs.existsSync(p)) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Starts Chrome and returns a session:
 *   send(method, params)   raw DevTools call
 *   evaluate(expression)   runs JS in the page (awaits promises), returns the value
 *   goto(url, settleMs)    navigates and waits for the load event
 *   errors                 uncaught page errors seen so far
 *   close()
 */
export async function openBrowser({ width = 1440, height = 960, scale = 1.5, stepTimeout = 30 } = {}) {
  const chromePath = findChrome();
  if (!chromePath) throw new Error("Chrome not found: install Google Chrome or set CHROME_PATH");
  const port = 9300 + Math.floor(Math.random() * 600);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "wp-guide-chrome-"));
  const chrome = spawn(chromePath, [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank",
  ], { stdio: "ignore" });

  let targets;
  for (let i = 0; i < 80 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); }
  }
  if (!targets) throw new Error("Chrome did not start");
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));

  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  const errors = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") {
      errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    }
    // Demo edits are never saved: accept "leave page?" dialogs when moving on.
    if (m.method === "Page.javascriptDialogOpening") {
      ws.send(JSON.stringify({ id: ++seq, method: "Page.handleJavaScriptDialog", params: { accept: true } }));
    }
    for (const l of listeners) l(m);
  });

  const timeoutMs = stepTimeout * 1000;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`timeout ${method}`)); }, timeoutMs);
    pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const evaluate = async (expression) => {
    const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (m.error) throw new Error(m.error.message);
    if (m.result.exceptionDetails) {
      throw new Error(m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text);
    }
    return m.result.result.value;
  };

  const goto = async (url, settleMs = 800) => {
    const loaded = new Promise((resolve) => {
      const timer = setTimeout(() => { listeners.delete(l); resolve(); }, timeoutMs);
      const l = (m) => { if (m.method === "Page.loadEventFired") { clearTimeout(timer); listeners.delete(l); resolve(); } };
      listeners.add(l);
    });
    await send("Page.navigate", { url });
    await loaded;
    await sleep(settleMs);
  };

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });

  const close = async () => {
    try { ws.close(); } catch {}
    await new Promise((r) => { chrome.once("exit", r); chrome.kill(); setTimeout(r, 3000); });
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  };

  return { send, evaluate, goto, errors, close, sleep };
}

/** Reads the password from (in order) cfg.passwordFile, the env var cfg.passwordEnv / WP_GUIDE_PASSWORD. */
export function resolvePassword(cfg, baseDir = process.cwd()) {
  if (cfg.passwordFile) return fs.readFileSync(path.resolve(baseDir, cfg.passwordFile), "utf8").trim();
  const env = cfg.passwordEnv || "WP_GUIDE_PASSWORD";
  return process.env[env] || "";
}

/**
 * Logs into WordPress. Supported, in order of preference:
 *   cfg.cookieCommand   shell command printing "name=value; name2=value2" (e.g. WP-CLI on a local site)
 *   cfg.cookieFile      same content in a file
 *   cfg.user + password fills in wp-login.php (password from passwordFile or env, never from the config)
 * Throws with a readable reason if the admin isn't reachable afterwards.
 */
export async function login(session, cfg, baseDir = process.cwd()) {
  const base = cfg.baseUrl.replace(/\/+$/, "");
  let raw = "";
  if (cfg.cookieCommand) raw = execSync(cfg.cookieCommand, { cwd: baseDir, encoding: "utf8" }).trim();
  else if (cfg.cookieFile) raw = fs.readFileSync(path.resolve(baseDir, cfg.cookieFile), "utf8").trim();

  if (raw) {
    for (const c of raw.split(/;\s*/)) {
      const i = c.indexOf("=");
      if (i > 0) await session.send("Network.setCookie", { name: c.slice(0, i), value: c.slice(i + 1), url: base });
    }
  } else if (cfg.user) {
    const password = resolvePassword(cfg, baseDir);
    if (!password) throw new Error("no password: set passwordFile, or the env var WP_GUIDE_PASSWORD");
    await session.goto(`${base}/wp-login.php`, 500);
    const filled = await session.evaluate(`(() => {
      const u = document.getElementById('user_login'), p = document.getElementById('user_pass'), f = document.getElementById('loginform');
      if (!u || !p || !f) return 'no-form';
      u.value = ${JSON.stringify(cfg.user)}; p.value = ${JSON.stringify(password)};
      const r = document.getElementById('rememberme'); if (r) r.checked = true;
      if (document.querySelector('[name="g-recaptcha-response"], .cf-turnstile, #jetpack_protect_answer')) return 'captcha';
      f.submit();
      return 'ok';
    })()`);
    if (filled === "no-form") throw new Error("wp-login.php has no standard login form (custom login URL or security plugin?)");
    if (filled === "captcha") throw new Error("the login form has a captcha: use cookieCommand/cookieFile instead");
    await session.sleep(2500);
    // Still on the login page with an error box: report WordPress's own message (wrong password, unknown user…).
    const loginError = await session.evaluate(`(document.getElementById('login_error') || {}).textContent || ''`);
    if (loginError.trim()) throw new Error(`login refused by WordPress: ${loginError.replace(/\s+/g, " ").trim().slice(0, 200)}`);
  } else {
    throw new Error("no login method: set cookieCommand, cookieFile, or user (+ password)");
  }

  await session.goto(`${base}/wp-admin/`, 500);
  const state = await session.evaluate(`({
    url: location.href,
    admin: !!document.getElementById('adminmenu'),
    error: (document.getElementById('login_error') || {}).textContent || '',
    twoFactor: !!document.querySelector('#two-factor-form, .two-factor, input[name="authcode"], input[name="two-factor-code"]')
  })`);
  if (state.twoFactor) throw new Error("two-factor authentication requested: use an account without 2FA for the capture, or cookies");
  if (!state.admin) {
    const why = state.error.trim() || `landed on ${state.url}`;
    throw new Error(`login failed: ${why.replace(/\s+/g, " ").slice(0, 200)}`);
  }
}

/** Helper object H injected into pages (see references/shots.md). */
export const HELPERS = `
(() => {
  if (window.H) return;
  const canvasFrame = () => document.querySelector('iframe[name="editor-canvas"]');
  const canvasDoc = () => { const f = canvasFrame(); return f && f.contentDocument ? f.contentDocument : document; };
  const H = {
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    t: (sel) => document.querySelector(sel),
    c: (sel) => canvasDoc().querySelector(sel),
    all: (sel, inCanvas) => [...(inCanvas ? canvasDoc() : document).querySelectorAll(sel)],
    text: (sel, text, inCanvas) => H.all(sel, inCanvas).find((e) => (e.textContent || '').includes(text)) || null,
    label: (text) => {
      const lab = [...document.querySelectorAll('label')].find((l) => (l.textContent || '').includes(text));
      if (!lab) return null;
      const ctrl = lab.htmlFor ? document.getElementById(lab.htmlFor) : lab.querySelector('input,select,textarea');
      return ctrl || lab;
    },
    rect: (el, pad = 6) => {
      const r = el.getBoundingClientRect();
      let ox = 0, oy = 0;
      if (el.ownerDocument !== document) { const f = canvasFrame().getBoundingClientRect(); ox = f.left; oy = f.top; }
      return { x: r.left + ox - pad, y: r.top + oy - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
    },
    blocks: () => {
      const walk = (blocks) => blocks.flatMap((b) => [b, ...walk(b.innerBlocks || [])]);
      return walk(wp.data.select('core/block-editor').getBlocks());
    },
    select: async (name, index = 0) => {
      const block = H.blocks().filter((b) => b.name === name)[index];
      if (!block) throw new Error('Block not found: ' + name);
      wp.data.dispatch('core/block-editor').selectBlock(block.clientId);
      for (const fn of [
        () => wp.data.dispatch('core/editor').openGeneralSidebar('edit-post/block'),
        () => wp.data.dispatch('core/edit-post').openGeneralSidebar('edit-post/block'),
        () => wp.data.dispatch('core/edit-site').openGeneralSidebar('edit-site/block-inspector'),
        () => wp.data.dispatch('core/interface').enableComplementaryArea('core', 'edit-post/block'),
      ]) { try { fn(); } catch (e) {} }
      await H.wait(700);
      return block;
    },
  };
  window.H = H;
})();
`;

/** Waits for the block editor canvas and dismisses welcome guides. */
export const READY_EDITOR = `
(async () => {
  for (let i = 0; i < 80; i++) {
    const f = document.querySelector('iframe[name="editor-canvas"]');
    const d = f && f.contentDocument;
    if (d && d.querySelector('.is-root-container') && window.wp && wp.data) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  try {
    const p = wp.data.dispatch('core/preferences');
    for (const scope of ['core/edit-post', 'core/edit-site', 'core']) {
      p.set(scope, 'welcomeGuide', false);
      p.set(scope, 'welcomeGuideTemplate', false);
      p.set(scope, 'welcomeGuidePage', false);
    }
  } catch (e) {}
  document.querySelectorAll('.components-modal__screen-overlay').forEach((m) => {
    const b = m.querySelector('button[aria-label]'); if (b) b.click();
  });
  return true;
})()
`;
