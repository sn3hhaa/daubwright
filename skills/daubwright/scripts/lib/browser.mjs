// Headless Chrome over the DevTools protocol, plus a local static server. Node built-ins only.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif", ".mp4": "video/mp4" };

/** Chromium as Playwright keeps it: a `chromium` entry that is the program or its folder, or chromium-<version> folders, newest first. */
function playwrightChrome() {
  const cache = process.platform === "win32" ? process.env.LOCALAPPDATA : path.join(homedir(), process.platform === "darwin" ? "Library/Caches" : ".cache");
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, "/opt/pw-browsers", cache && path.join(cache, "ms-playwright")].filter((r) => r && path.isAbsolute(r));
  const programs = ["chrome", "chrome.exe", "Chromium.app/Contents/MacOS/Chromium", "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing", "headless_shell", "chrome-headless-shell", "headless_shell.exe", "chrome-headless-shell.exe", "chromium"];
  const list = (d) => { try { return readdirSync(d); } catch { return []; } }, isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };
  const rank = (n) => (n === "chromium" ? 1e9 : n.startsWith("chromium-") ? 1e6 : 0) + (parseInt(n.split("-")[1], 10) || 0);
  for (const root of roots) for (const name of list(root).filter((n) => /^chromium(-|_headless_shell|$)/.test(n)).sort((a, b) => rank(b) - rank(a))) {
    const entry = path.join(root, name);
    if (isFile(entry)) return entry;
    const hit = [entry, ...list(entry).map((d) => path.join(entry, d))].flatMap((d) => programs.map((p) => path.join(d, p))).find(isFile);
    if (hit) return hit;
  }
}

export function findChrome() {
  const asked = process.env.CHROME_PATH || process.env.CHROME;
  if (asked) { if (existsSync(asked)) return asked; throw new Error("CHROME_PATH points to a missing file: " + asked); }
  const names = process.platform === "win32" ? ["chrome.exe", "msedge.exe"] : ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "microsoft-edge"];
  const fixed = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    path.join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
    ...["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"].filter((k) => process.env[k]).flatMap((k) => [path.join(process.env[k], "Google/Chrome/Application/chrome.exe"), path.join(process.env[k], "Microsoft/Edge/Application/msedge.exe")]),
  ];
  const found = [...(process.env.PATH ?? "").split(path.delimiter).flatMap((d) => names.map((n) => path.join(d, n))), ...fixed].find((p) => existsSync(p)) ?? playwrightChrome();
  if (!found) throw new Error("No Chrome, Chromium or Edge found. Install one, or set CHROME_PATH to its executable.");
  return found;
}

/** How long a page may do nothing before it is taken to be stuck, in ms. */
const QUIET = 12000;
/** What a rendered stage exposes to scripts. */
export const HOOK = "window.__daubwright";

const ENGINE = path.join(path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url)))), "assets/engine");
/** The engine a piece imports as ./engine/: its own copy, or this skill's when the folder has none (the examples). */
export const engineFile = (root, file) => { const rel = path.relative(path.join(root, "engine"), file); return rel.startsWith("..") || path.isAbsolute(rel) || existsSync(path.join(root, "engine")) ? file : path.join(ENGINE, rel); };

/** Serve root on 127.0.0.1. Port 0 picks a free one. */
export function serve(root, port = 0) {
  const base = path.resolve(root);
  const server = createServer((req, res) => {
    let file;
    try { file = path.resolve(base, "." + decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch { res.writeHead(400).end(); return; }
    if (file !== base && !file.startsWith(base.endsWith(path.sep) ? base : base + path.sep)) { res.writeHead(403).end(); return; }
    file = engineFile(base, file);
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve({ url: "http://127.0.0.1:" + server.address().port, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }) }));
  });
}

export async function openPage(url, { width = 1280, height = 900, timeout = 120000, scale = 1, rough = false, args: more = [] } = {}) {
  if (typeof WebSocket === "undefined") throw new Error("Node 22 or newer is required (this is " + process.version + ")");
  const profile = mkdtempSync(path.join(tmpdir(), "daubwright-"));
  const args = ["--headless=new", "--enable-unsafe-swiftshader", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--force-color-profile=srgb", "--force-device-scale-factor=1", "--window-size=" + width + "," + height];
  if (process.env.DAUBWRIGHT_NO_SANDBOX === "1" || process.getuid?.() === 0) args.push("--no-sandbox");
  const chrome = spawn(findChrome(), [...args, ...more, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  let log = "", ws;
  const close = async () => {
    try { ws?.close(); } catch {}
    if (chrome.exitCode === null) { const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill(); await Promise.race([gone, new Promise((r) => setTimeout(r, 3000))]); if (chrome.exitCode === null) chrome.kill("SIGKILL"); }
    // Chrome's helpers can still write here after it exits; a leftover temporary folder must not hide the real result.
    for (let i = 0; i < 20; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  };
  try {
    const endpoint = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Chrome did not start in 30 s.\n" + log.slice(-1500))), 30000);
      chrome.stderr.on("data", (d) => { log += d; const m = log.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
      chrome.once("error", (e) => { clearTimeout(timer); reject(e); });
      chrome.once("exit", (code) => { clearTimeout(timer); reject(new Error("Chrome exited with code " + code + ". In a container without a sandbox, set DAUBWRIGHT_NO_SANDBOX=1.\n" + log.slice(-1500))); });
    });
    ws = new WebSocket(endpoint);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("cannot reach Chrome DevTools")); });
    let id = 0, session;
    const waiting = new Map(), errors = [], warnings = [], loading = new Set();
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (w) m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result); }
      else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
      else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "warning") warnings.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
      else if (m.method === "Network.requestWillBeSent") loading.add(m.params.requestId);
      else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") loading.delete(m.params.requestId);
      else if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !m.params.response.url.endsWith("/favicon.ico")) errors.push(m.params.response.status + " " + m.params.response.url);
    };
    ws.onclose = () => { for (const w of waiting.values()) w.reject(new Error("Chrome closed")); waiting.clear(); };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const n = ++id, timer = setTimeout(() => { waiting.delete(n); reject(new Error(method + " timed out after " + timeout / 1000 + " s. The page may still have been painting: raise --timeout, or draft with --scale 0.5")); }, timeout);
      waiting.set(n, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
      ws.send(JSON.stringify({ id: n, method, params, ...(session ? { sessionId: session } : {}) }));
    });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    session = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
    await Promise.all([send("Runtime.enable"), send("Network.enable"), send("Page.enable")]);
    const evaluate = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    await send("Page.addScriptToEvaluateOnNewDocument", { source: "globalThis.__daubwrightCapture = " + JSON.stringify({ scale, rough }) + ";" });
    await send("Page.navigate", { url });
    const until = Date.now() + timeout;
    let info, quiet = Date.now(), marks = -1;
    while (true) {
      const asked = Date.now(), page = await evaluate("({ marks: globalThis.__daubwrightMarks ?? 0, loaded: document.readyState === 'complete' })");
      // A page that is painting makes marks, or is too busy to answer. One that does neither for a while will never be ready.
      if (!page.loaded || loading.size || page.marks !== marks || Date.now() - asked > 1000) { quiet = Date.now(); marks = page.marks; }
      info = await evaluate("(() => { const h = " + HOOK + "; return h && { ready: h.ready, error: h.error, kind: h.kind, width: h.width, height: h.height, frames: h.frames, fps: h.fps, joins: h.joins, cast: Boolean(h.film) }; })()");
      if (info?.error) throw new Error("page failed: " + info.error);
      if (info?.ready) break;
      if (errors.length) throw new Error("page failed: " + errors.join("\n"));
      if (Date.now() - quiet > QUIET) throw new Error(marks ? "the page stopped painting but never said it was ready. End main.js with one of film({ ... }), stage.render(), stage.loop({ ... }).play(), stage.pages([...]) or stage.world({ ... }), and check that no await before it is still waiting." : "the page loaded but nothing was painted with the engine. In main.js, import createStage from \"./engine/index.js\", paint, and end with film({ ... }), stage.render(), stage.loop({ ... }).play(), stage.pages([...]) or stage.world({ ... }). A page that draws in some other way cannot be saved with this script.");
      if (Date.now() > until) throw new Error("page was not ready after " + timeout + " ms. It must call film, or stage.render, loop, world or pages. For a long painting job raise --timeout.");
      await new Promise((r) => setTimeout(r, 60));
    }
    const png = async () => Buffer.from((await evaluate("" + HOOK + ".canvas.toDataURL('image/png')")).split(",")[1], "base64");
    return { info, errors, warnings, evaluate, send, png, close };
  } catch (error) { await close(); throw error; }
}
