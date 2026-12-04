/**
 * Shared headless-Chrome session for the guide scripts (capture, inventory, doctor).
 * Talks to Chrome over the DevTools protocol with Node's built-in WebSocket/fetch: no npm install.
 */
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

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

// Chrome starts with a throw-away profile and with its own background traffic switched off
// (updates, sync, telemetry), so the only network activity is the site being captured.
const CHROME_FLAGS = [
  "--headless=new", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
  "--disable-extensions", "--disable-sync", "--disable-background-networking", "--disable-component-update",
  "--disable-default-apps", "--disable-domain-reliability", "--no-pings", "--metrics-recording-only",
  "--disable-features=Translate,OptimizationHints,MediaRouter,AutofillServerCommunication",
  "--password-store=basic", "--use-mock-keychain",
];

/**
 * Starts Chrome and returns a session:
 *   send(method, params)   raw DevTools call
 *   evaluate(expression)   runs JS in the page (awaits promises), returns the value
 *   goto(url, settleMs)    navigates and waits for the load event
 *   errors                 uncaught page errors seen so far
 *   close()
 *
 * Chrome is driven through a private pipe (--remote-debugging-pipe), not a TCP debugging port:
 * a port on 127.0.0.1 would let any other process or user on the machine take over a browser
 * that is logged into the client's WordPress.
 */
export async function openBrowser({ width = 1440, height = 960, scale = 1.5, stepTimeout = 30 } = {}) {
  const chromePath = findChrome();
  if (!chromePath) throw new Error("Chrome not found: install Google Chrome or set CHROME_PATH");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "wp-guide-chrome-"));
  const chrome = spawn(chromePath, [
    ...CHROME_FLAGS, "--remote-debugging-pipe", `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "about:blank",
  ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const toChrome = chrome.stdio[3];
  const fromChrome = chrome.stdio[4];

  let seq = 0;
  let sessionId;
  const pending = new Map();
  const listeners = new Set();
  const errors = [];
  const write = (msg) => toChrome.write(JSON.stringify(msg) + "\0");
  const onMessage = (m) => {
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") {
      errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    }
    // Demo edits are never saved: accept "leave page?" dialogs when moving on.
    if (m.method === "Page.javascriptDialogOpening") {
      write({ id: ++seq, sessionId, method: "Page.handleJavaScriptDialog", params: { accept: true } });
    }
    for (const l of listeners) l(m);
  };
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  fromChrome.on("data", (chunk) => {
    buffer += decoder.write(chunk);
    let end;
    while ((end = buffer.indexOf("\0")) !== -1) {
      const raw = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      try { onMessage(JSON.parse(raw)); } catch { /* ignore malformed frames */ }
    }
  });
  const exited = new Promise((r) => chrome.once("exit", r));
  toChrome.on("error", () => {});

  const timeoutMs = stepTimeout * 1000;
  const send = (method, params = {}, { browserLevel = false } = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`timeout ${method}`)); }, timeoutMs);
    pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
    write(browserLevel ? { id, method, params } : { id, sessionId, method, params });
  });

  const close = async () => {
    try { toChrome.end(); } catch {}
    chrome.kill();
    await Promise.race([exited, sleep(3000)]);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  };

  // Attach to the page that Chrome opened.
  try {
    let page;
    for (let i = 0; i < 40 && !page; i++) {
      const t = await send("Target.getTargets", {}, { browserLevel: true });
      page = (t.result?.targetInfos || []).find((x) => x.type === "page");
      if (!page) await sleep(250);
    }
    if (!page) throw new Error("no page target");
    const attached = await send("Target.attachToTarget", { targetId: page.targetId, flatten: true }, { browserLevel: true });
    sessionId = attached.result.sessionId;
  } catch (err) {
    await close();
    throw new Error(`Chrome did not start (${err.message}). Path: ${chromePath}`);
  }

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

  return { send, evaluate, goto, errors, close, sleep };
}

/** True for addresses that never leave this machine or a private network. */
export function isLocalUrl(url) {
  const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || /\.(local|test|localhost|internal|lan)$/.test(host)
    || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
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
    if (base.startsWith("http://") && !isLocalUrl(base) && !cfg.allowInsecureHttp) {
      throw new Error("this site is on http://, so the password would cross the network unencrypted: use its https:// address or a local copy (or set allowInsecureHttp: true in the config if you accept the risk)");
    }
    const password = resolvePassword(cfg, baseDir);
    if (!password) throw new Error("no password: set passwordFile, or the env var WP_GUIDE_PASSWORD");
    await session.goto(`${base}/wp-login.php`, 500);
    // The password is typed only into a login form served by the site itself, posting back to the site.
    // (A redirect to another host, e.g. an SSO page or a hijacked site, must not receive it.)
    const filled = await session.evaluate(`(() => {
      const origin = ${JSON.stringify(new URL(base).origin)};
      if (location.origin !== origin) return 'redirected:' + location.origin;
      const u = document.getElementById('user_login'), p = document.getElementById('user_pass'), f = document.getElementById('loginform');
      if (!u || !p || !f) return 'no-form';
      if (new URL(f.action, location.href).origin !== origin) return 'redirected:' + new URL(f.action, location.href).origin;
      if (document.querySelector('[name="g-recaptcha-response"], .cf-turnstile, #jetpack_protect_answer')) return 'captcha';
      u.value = ${JSON.stringify(cfg.user)}; p.value = ${JSON.stringify(password)};
      f.submit();
      return 'ok';
    })()`);
    if (filled.startsWith("redirected:")) throw new Error(`the login page is on another address (${filled.slice(11)}), not on ${new URL(base).origin}: password not sent. Check baseUrl (http vs https, www) or use cookies.`);
    if (filled === "no-form") throw new Error("wp-login.php has no standard login form (custom login URL or security plugin?)");
    if (filled === "captcha") throw new Error("the login form has a captcha: use cookieCommand/cookieFile instead");
    await session.sleep(2500);
    // Still on the login page with an error box: report WordPress's own message (wrong password, unknown user…).
    const loginError = await session.evaluate(`(document.getElementById('login_error') || {}).textContent || ''`);
    if (loginError.trim()) throw new Error(`login refused by WordPress: ${loginError.replace(/\s+/g, " ").trim().slice(0, 200)}`);
  } else {
    throw new Error("no login method: set cookieCommand, cookieFile, or user (+ password)");
  }
  session.loggedInWithPassword = !raw;
  session.baseUrl = base;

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
  // The page being edited lives in an iframe: the block editor canvas, or the Elementor preview.
  const canvasFrame = () => document.querySelector('iframe[name="editor-canvas"], #elementor-preview-iframe');
  const canvasDoc = () => { const f = canvasFrame(); return f && f.contentDocument ? f.contentDocument : document; };
  const H = {
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    t: (sel) => document.querySelector(sel),
    c: (sel) => canvasDoc().querySelector(sel),
    all: (sel, inCanvas) => [...(inCanvas ? canvasDoc() : document).querySelectorAll(sel)],
    text: (sel, text, inCanvas) => H.all(sel, inCanvas).find((e) => (e.textContent || '').includes(text)) || null,
    // Visible button (or button-like link) whose text starts with one of the given labels.
    // Editors often keep hidden duplicates of their buttons, so visibility matters.
    button: (...labels) => [...document.querySelectorAll('button, [role=button], a.button, a.page-title-action, input[type=submit], input[type=button]')]
      .find((b) => { const r = b.getBoundingClientRect(); const t = (b.textContent || b.value || '').trim(); return r.width > 0 && r.height > 0 && labels.some((l) => t.startsWith(l)); }) || null,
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
  // A brand-new account (every temporary one) gets the "Welcome to the editor" tour on its first visit.
  // Turning the preference off doesn't always unmount it in time, so close whatever guide is on screen.
  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const guide = document.querySelector('.components-guide, .edit-post-welcome-guide, .edit-site-welcome-guide, .components-modal__screen-overlay');
    if (!guide) { if (i >= 3) break; continue; }
    const close = guide.querySelector('.components-modal__header button, button[aria-label="Close"], button[aria-label="Chiudi"]') || guide.querySelector('button[aria-label]');
    if (close) close.click();
    else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
  }
  return true;
})()
`;

/**
 * Ends the WordPress session opened with username/password, so no valid login is left behind
 * once the temporary browser profile is deleted. Best effort: failures are ignored.
 */
export async function logout(session) {
  if (!session.loggedInWithPassword) return;
  try {
    await session.goto(`${session.baseUrl}/wp-admin/profile.php`, 300);
    const url = await session.evaluate(`(document.querySelector('#wp-admin-bar-logout a') || {}).href || ''`);
    if (url && new URL(url).origin === new URL(session.baseUrl).origin) await session.goto(url, 300);
  } catch { /* the account is temporary and will be deleted anyway */ }
}

/**
 * Run on every admin page before touching it: stops WordPress from autosaving the unsaved demo
 * edits made for a screenshot (an autosave would later greet the client with "a newer version exists").
 */
export const NO_AUTOSAVE = `
(() => {
  try { window.wp && wp.autosave && wp.autosave.server && wp.autosave.server.suspend(); } catch (e) {}
  try { window.wp && wp.autosave && wp.autosave.local && wp.autosave.local.suspend(); } catch (e) {}
  try {
    const ed = wp.data.dispatch('core/editor');
    ed.updateEditorSettings({ autosaveInterval: 86400, localAutosaveInterval: 86400 });
    if (ed.lockPostAutosaving) ed.lockPostAutosaving('wp-client-guide');
  } catch (e) {}
  try { if (window.elementor && elementor.saver) elementor.saver.doAutoSave = function () {}; } catch (e) {}
  return true;
})()
`;

/** Waits for the Elementor builder (panel + preview) to finish loading. */
export const READY_ELEMENTOR = `
(async () => {
  for (let i = 0; i < 200; i++) {
    const f = document.getElementById('elementor-preview-iframe');
    if (window.elementor && elementor.elements && f && f.contentDocument && f.contentDocument.querySelector('.elementor')
      && !document.querySelector('#elementor-loading[style*="display: block"], body.elementor-editor-loading')) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  try { elementor.saver.doAutoSave = function () {}; } catch (e) {}
  document.querySelectorAll('.dialog-widget .dialog-close-button, .e-notice-bar__close, #e-announcements-root button[aria-label]').forEach((b) => { try { b.click(); } catch (e) {} });
  return !!window.elementor;
})()
`;
