import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { extname, join, resolve } from 'node:path';
import { createApiHandler } from '../netlify/functions/api.mjs';
import { hashPasswordPbkdf2 } from '../server/src/auth/admin-session.js';

const ROOT_DIR = resolve(import.meta.dirname, '..');
const DIST_DIR = resolve(ROOT_DIR, 'dist');

const QA_ADMIN_EMAIL = 'qa-admin@carnivorastucuman.local';
const QA_ADMIN_NAME = 'QA Responsive Verifier';
const QA_ADMIN_PASSWORD = 'QA-Responsive-Pass-2026!';
const QA_ADMIN_SECRET = 'qa-only-admin-session-secret-min-32-chars-2026';
const QA_USER_SECRET = 'qa-only-user-session-secret-min-32-chars-2026';

const PUBLIC_PAGES = [
  'index.html',
  'catalogo.html',
  'vivero.html',
  'cuidados.html',
  'contacto.html',
  'venus-atrapamoscas.html',
  'drosera.html',
  'sarracenia.html',
  'nepenthes.html',
  'pinguicula.html',
  'juegos.html',
  'privacidad.html',
  'terminos.html',
  'devoluciones.html',
];

const VIEWPORTS = [
  { label: '320px', width: 320, height: 640, deviceScaleFactor: 2, mobile: true },
  { label: '360px', width: 360, height: 780, deviceScaleFactor: 2, mobile: true },
  { label: '390px', width: 390, height: 844, deviceScaleFactor: 3, mobile: true },
  { label: '768px', width: 768, height: 1024, deviceScaleFactor: 2, mobile: true },
  { label: '1024px', width: 1024, height: 768, deviceScaleFactor: 1, mobile: false },
  { label: '1280px', width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
  { label: '1440px', width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webm': 'video/webm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function logStep(label) {
  console.log(`\n[QA] ${label}`);
}

function createFakeStore(initialEntries = {}) {
  const data = new Map();
  let etagCounter = 0;
  const tick = () => new Promise((resolvePromise) => setImmediate(resolvePromise));

  for (const [key, value] of Object.entries(initialEntries)) {
    etagCounter += 1;
    data.set(key, {
      value: structuredClone(value),
      etag: `etag-${etagCounter}`,
      metadata: {},
    });
  }

  return {
    data,
    async get(key) {
      await tick();
      return data.has(key) ? structuredClone(data.get(key).value) : null;
    },
    async getWithMetadata(key) {
      await tick();
      if (!data.has(key)) return null;
      const entry = data.get(key);
      return {
        data: structuredClone(entry.value),
        etag: entry.etag,
        metadata: entry.metadata || {},
      };
    },
    async setJSON(key, value, options = {}) {
      await tick();
      const existing = data.get(key);
      if (options.onlyIfNew && existing) return { modified: false };
      if (options.onlyIfMatch && existing?.etag !== options.onlyIfMatch) return { modified: false };
      etagCounter += 1;
      const etag = `etag-${etagCounter}`;
      data.set(key, {
        value: structuredClone(value),
        etag,
        metadata: options.metadata || {},
      });
      return { modified: true, etag };
    },
    async set(key, value, options = {}) {
      await tick();
      etagCounter += 1;
      data.set(key, {
        value,
        etag: `etag-${etagCounter}`,
        metadata: options.metadata || {},
      });
      return { modified: true };
    },
    async delete(key) {
      await tick();
      data.delete(key);
    },
  };
}

function readNodeRequestBody(req) {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolvePromise(chunks.length > 0 ? Buffer.concat(chunks) : undefined));
    req.on('error', rejectPromise);
  });
}

function resolveDistFile(pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname || '/');
  } catch {
    return null;
  }

  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const candidates = [
    resolve(DIST_DIR, relativePath),
    resolve(DIST_DIR, `${relativePath}.html`),
    resolve(DIST_DIR, relativePath, 'index.html'),
  ];

  for (const candidate of candidates) {
    if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + (process.platform === 'win32' ? '\\' : '/'))) {
      continue;
    }
    if (existsSync(candidate)) {
      const stats = statSync(candidate);
      if (stats.isFile()) return candidate;
    }
  }
  return null;
}

async function startLocalDistServer() {
  if (!existsSync(join(DIST_DIR, 'index.html'))) {
    throw new Error(`Built dist/ not found at ${DIST_DIR}. Run "npm run build" before running verify-responsive-qa.mjs.`);
  }

  const qaEnv = {
    ADMIN_EMAIL: QA_ADMIN_EMAIL,
    ADMIN_EMAILS: QA_ADMIN_EMAIL,
    ADMIN_NAME: QA_ADMIN_NAME,
    ADMIN_PASSWORD: QA_ADMIN_PASSWORD,
    ADMIN_PASSWORD_HASH: hashPasswordPbkdf2(QA_ADMIN_PASSWORD),
    ADMIN_SESSION_SECRET: QA_ADMIN_SECRET,
    USER_SESSION_SECRET: QA_USER_SECRET,
  };

  const siteStore = createFakeStore({
    visits: { count: 142, daily: {}, recentVisitors: {} },
  });
  const mediaStore = createFakeStore();

  const apiHandler = createApiHandler({
    getSiteStore: () => siteStore,
    getMediaStore: () => mediaStore,
    env: (name) => qaEnv[name] ?? '',
    rateLimits: {
      ordersMax: 200,
      visitsMax: 1000,
      assistantMax: 100,
      scoresMax: 200,
      customerAuthMax: 100,
      loginMax: 100,
    },
  });

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '127.0.0.1';
      const fullUrl = new URL(req.url || '/', `http://${host}`);

      if (fullUrl.pathname.startsWith('/api/')) {
        const method = (req.method || 'GET').toUpperCase();
        const hasBody = method !== 'GET' && method !== 'HEAD';
        const rawBody = hasBody ? await readNodeRequestBody(req) : undefined;
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (value === undefined) continue;
          if (Array.isArray(value)) {
            for (const item of value) headers.append(key, item);
          } else {
            headers.set(key, value);
          }
        }
        const webRequest = new Request(fullUrl.toString(), {
          method,
          headers,
          body: rawBody,
        });
        const webResponse = await apiHandler(webRequest);
        res.statusCode = webResponse.status;

        const setCookies = typeof webResponse.headers.getSetCookie === 'function'
          ? webResponse.headers.getSetCookie()
          : [];
        webResponse.headers.forEach((value, key) => {
          if (key.toLowerCase() === 'set-cookie') return;
          res.setHeader(key, value);
        });
        if (setCookies.length > 0) {
          res.setHeader('Set-Cookie', setCookies);
        }
        const bodyBuffer = Buffer.from(await webResponse.arrayBuffer());
        res.end(method === 'HEAD' ? undefined : bodyBuffer);
        return;
      }

      const method = (req.method || 'GET').toUpperCase();
      if (method !== 'GET' && method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end('Method Not Allowed');
        return;
      }

      const filePath = resolveDistFile(fullUrl.pathname);
      if (!filePath) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(`Not Found: ${fullUrl.pathname}`);
        return;
      }

      const ext = extname(filePath).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.end(method === 'HEAD' ? undefined : readFileSync(filePath));
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Internal Error: ${error?.message || error}`);
    }
  });

  await new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => resolvePromise());
  });

  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;
  return { server, origin, siteStore, mediaStore };
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`Could not locate Chrome/Edge executable. Checked: ${candidates.join(', ')}`);
}

async function pollHttpOk(url, validateJson = null, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        if (!validateJson) return res;
        const json = await res.json();
        if (validateJson(json)) return json;
        lastErr = new Error(`Validation failed for ${url}`);
      } else {
        lastErr = new Error(`HTTP ${res.status} from ${url}`);
      }
    } catch (err) {
      lastErr = err;
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}: ${lastErr?.message || lastErr}`);
}

async function terminateProcess(proc, name) {
  if (!proc || proc.exitCode !== null || proc.signalCode !== null || proc.killed) return;
  try {
    proc.kill('SIGTERM');
  } catch {
    // ignore
  }
  const exited = await Promise.race([
    new Promise((resolvePromise) => proc.once('exit', () => resolvePromise(true))),
    sleep(1500).then(() => false),
  ]);
  if (!exited && proc.pid && proc.exitCode === null && proc.signalCode === null) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/T', '/F', '/PID', String(proc.pid)], { stdio: 'ignore' });
    } else {
      try {
        proc.kill('SIGKILL');
      } catch {
        // ignore
      }
    }
    await Promise.race([
      new Promise((resolvePromise) => proc.once('exit', () => resolvePromise(true))),
      sleep(1000).then(() => false),
    ]);
  }
  if (proc.exitCode === null && proc.signalCode === null) {
    console.warn(`[QA] Warning: ${name} PID ${proc.pid} did not confirm exit`);
  }
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new globalThis.WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.closed = false;

    this.readyPromise = new Promise((resolvePromise, rejectPromise) => {
      this.ws.addEventListener('open', () => resolvePromise(), { once: true });
      this.ws.addEventListener('error', (evt) => {
        rejectPromise(new Error(`CDP WebSocket error: ${evt?.message || 'unknown'}`));
      }, { once: true });
    });

    this.ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (typeof msg.id === 'number') {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} error: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) {
          for (const handler of handlers) {
            handler(msg.params);
          }
        }
      }
    });

    this.ws.addEventListener('close', () => {
      this.closed = true;
      for (const entry of this.pending.values()) {
        entry.reject(new Error(`CDP connection closed while waiting for ${entry.method}`));
      }
      this.pending.clear();
    });
  }

  async connect() {
    await this.readyPromise;
  }

  on(method, handler) {
    if (!this.listeners.has(method)) {
      this.listeners.set(method, new Set());
    }
    this.listeners.get(method).add(handler);
  }

  send(method, params = {}, timeoutMs = 15000) {
    if (this.closed) {
      return Promise.reject(new Error(`Cannot send ${method}: CDP closed`));
    }
    const id = this.nextId++;
    return new Promise((resolvePromise, rejectPromise) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rejectPromise(new Error(`CDP timeout (${timeoutMs}ms) on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        method,
        resolve: (res) => {
          clearTimeout(timer);
          resolvePromise(res);
        },
        reject: (err) => {
          clearTimeout(timer);
          rejectPromise(err);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJS(expression, timeoutMs = 15000) {
    const res = await this.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise: true,
        returnByValue: true,
      },
      timeoutMs,
    );
    if (res.exceptionDetails) {
      const text =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Unknown JS evaluation error';
      throw new Error(`Page JS exception: ${text}`);
    }
    return res.result?.value;
  }

  async waitFor(fnExpr, timeoutMs = 15000, description = 'condition') {
    const deadline = Date.now() + timeoutMs;
    let lastVal = null;
    while (Date.now() < deadline) {
      lastVal = await this.evalJS(`(() => { return (${fnExpr}); })()`);
      if (lastVal) return lastVal;
      await sleep(50);
    }
    throw new Error(`Timed out (${timeoutMs}ms) waiting for ${description} (last=${JSON.stringify(lastVal)})`);
  }

  async waitAnimationFrames(count = 2) {
    await this.evalJS(`Promise.race([
      new Promise((resolve) => {
        let remaining = ${Math.max(1, count)};
        function step() {
          remaining -= 1;
          if (remaining <= 0) resolve(true);
          else requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }),
      new Promise((resolve) => setTimeout(() => resolve(true), 120)),
    ])`);
  }

  async setViewport(vp) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: vp.deviceScaleFactor,
      mobile: vp.mobile,
    });
    await this.waitAnimationFrames(2);
  }

  async navigateAndReady(url, { isAdmin = false } = {}) {
    await this.send('Page.navigate', { url }, 45000);
    await this.waitFor(
      `document.readyState === 'complete'`,
      30000,
      `document.readyState complete for ${url}`,
    );
    await this.waitFor(
      `(() => {
        const root = document.getElementById('root');
        if (root && root.children.length === 0) return false;
        return true;
      })()`,
      15000,
      `React root mount for ${url}`,
    );
    if (isAdmin) {
      await this.waitFor(
        `!document.body.innerText.includes('Comprobando sesión') && !document.body.innerText.includes('Cargando panel')`,
        15000,
        'Admin view load completion',
      );
    } else {
      await this.waitFor(
        `(() => {
          const counter = document.querySelector('[data-visit-counter]');
          if (!counter) return true;
          return Boolean(counter.dataset.visitState);
        })()`,
        2500,
        `visit counter initialization for ${url}`,
      ).catch(() => {});
    }
    await this.evalJS(`document.fonts ? Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(true), 1500))]) : true`).catch(() => {});
    await this.waitAnimationFrames(2);
  }

  async clickSelector(selector, timeoutMs = 10000) {
    const box = await this.waitFor(
      `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        if ('disabled' in el && el.disabled) return null;
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`,
      timeoutMs,
      `clickable selector ${selector}`,
    );
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: box.x,
      y: box.y,
      button: 'left',
      clickCount: 1,
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: box.x,
      y: box.y,
      button: 'left',
      clickCount: 1,
    });
    await this.waitAnimationFrames(2);
  }

  async clickButtonByText(rootSelector, textSubstring, timeoutMs = 10000) {
    const box = await this.waitFor(
      `(() => {
        const root = document.querySelector(${JSON.stringify(rootSelector)});
        if (!root) return null;
        const btns = Array.from(root.querySelectorAll('button, a'));
        const el = btns.find((b) => !b.disabled && (b.textContent || '').includes(${JSON.stringify(textSubstring)}));
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`,
      timeoutMs,
      `button/link "${textSubstring}" inside ${rootSelector}`,
    );
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: box.x,
      y: box.y,
      button: 'left',
      clickCount: 1,
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: box.x,
      y: box.y,
      button: 'left',
      clickCount: 1,
    });
    await this.waitAnimationFrames(2);
  }

  async pressKey(key, code, windowsVirtualKeyCode, holdMs = 30) {
    await this.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
    });
    if (holdMs > 0) await sleep(holdMs);
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
    });
    await this.waitAnimationFrames(2);
  }

  async setInputValue(selector, value) {
    const updated = await this.evalJS(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(el, ${JSON.stringify(value)});
      } else {
        el.value = ${JSON.stringify(value)};
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.equal(updated, true, `Failed to set input value for ${selector}`);
    await this.waitAnimationFrames(2);
  }

  async setSelectValue(selector, value) {
    const updated = await this.evalJS(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const descriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(el, ${JSON.stringify(value)});
      } else {
        el.value = ${JSON.stringify(value)};
      }
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.equal(updated, true, `Failed to set select value for ${selector}`);
    await this.waitAnimationFrames(2);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function launchHeadlessBrowser(browserExe, userDataDir) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,800',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];
  const proc = spawn(browserExe, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  let stderrBuf = '';
  const debugPort = await new Promise((resolvePromise, rejectPromise) => {
    const timer = setTimeout(() => {
      rejectPromise(new Error(`Timed out waiting for DevTools port from ${browserExe}. stderr:\n${stderrBuf}`));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (match) {
        clearTimeout(timer);
        resolvePromise(Number(match[1]));
      }
    });
    proc.once('exit', (code) => {
      clearTimeout(timer);
      rejectPromise(new Error(`Browser exited early with code ${code}. stderr:\n${stderrBuf}`));
    });
  });

  const targets = await pollHttpOk(
    `http://127.0.0.1:${debugPort}/json/list`,
    (arr) => Array.isArray(arr) && arr.some((t) => t.type === 'page' && t.webSocketDebuggerUrl),
    10000,
  );
  const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  return { proc, debugPort, wsUrl: pageTarget.webSocketDebuggerUrl };
}

async function inspectViewportLayout(
  cdp,
  { checkBottomFloatingOverlap = true, checkMobileQuickNav = false, checkHeroLead = false } = {},
) {
  await cdp.evalJS(`window.scrollTo({ top: 0, left: 0, behavior: 'instant' })`);
  await cdp.waitAnimationFrames(1);

  const overflowReport = await cdp.evalJS(`(() => {
    const innerWidth = window.innerWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body ? document.body.scrollWidth : 0;

    function isInsideBoundedClipAncestor(el) {
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const ps = getComputedStyle(parent);
        if (ps.overflowX === 'hidden' || ps.overflowX === 'clip' || ps.overflowX === 'auto' || ps.overflowX === 'scroll') {
          const pr = parent.getBoundingClientRect();
          if (pr.right <= innerWidth + 1 && pr.left >= -1) {
            return true;
          }
        }
        parent = parent.parentElement;
      }
      return false;
    }

    function isElementVisible(el) {
      const tag = el.tagName;
      if (['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT', 'TEMPLATE'].includes(tag)) return false;
      if (el.closest('svg') && tag !== 'SVG') return false;
      if (el.hasAttribute('hidden')) return false;
      if (el.closest('dialog:not([open])')) return false;
      if (el.classList.contains('visually-hidden') || el.classList.contains('skip-link')) return false;

      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      if (style.position === 'fixed' && style.pointerEvents === 'none' && el.textContent.trim() === '') return false;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0.5 || rect.height <= 0.5) return false;
      return true;
    }

    const overflowing = [];
    const selector = 'a, button, input, select, textarea, summary, [role="button"], [role="tab"], h1, h2, h3, h4, p, li, img, article, section, footer, header, main, nav, label, strong, span, figure, table, dl';
    for (const el of document.querySelectorAll(selector)) {
      if (!isElementVisible(el)) continue;
      if (isInsideBoundedClipAncestor(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.right > innerWidth + 1 || rect.left < -1) {
        overflowing.push({
          tag: el.tagName,
          cls: typeof el.className === 'string' ? el.className.trim().slice(0, 80) : '',
          text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 48),
          left: Math.round(rect.left * 10) / 10,
          right: Math.round(rect.right * 10) / 10,
          width: Math.round(rect.width * 10) / 10,
        });
        if (overflowing.length >= 10) break;
      }
    }

    return {
      innerWidth,
      scrollWidth,
      bodyScrollWidth,
      hasHorizontalOverflow: scrollWidth > innerWidth,
      overflowing,
    };
  })()`);

  let mobileQuickNavReport = {
    checked: false,
    visible: false,
    innerOverflow: false,
    innerScrollWidth: 0,
    innerClientWidth: 0,
    clippedPills: [],
  };
  if (checkMobileQuickNav) {
    mobileQuickNavReport = await cdp.evalJS(`(() => {
      const nav = document.querySelector('.mobile-quick-nav');
      if (!nav) {
        return {
          checked: true,
          visible: false,
          innerOverflow: false,
          innerScrollWidth: 0,
          innerClientWidth: 0,
          clippedPills: [],
        };
      }
      const st = getComputedStyle(nav);
      const nr = nav.getBoundingClientRect();
      if (
        st.display === 'none' ||
        st.visibility === 'hidden' ||
        Number(st.opacity) === 0 ||
        nr.width <= 0.5 ||
        nr.height <= 0.5
      ) {
        return {
          checked: true,
          visible: false,
          innerOverflow: false,
          innerScrollWidth: 0,
          innerClientWidth: 0,
          clippedPills: [],
        };
      }

      const innerWidth = window.innerWidth;
      const inner = nav.querySelector('.mobile-quick-nav__inner');
      const innerScrollWidth = inner ? inner.scrollWidth : 0;
      const innerClientWidth = inner ? inner.clientWidth : 0;
      const innerOverflow = inner ? innerScrollWidth > innerClientWidth + 1 : false;

      const clippedPills = [];
      for (const pill of nav.querySelectorAll('.mobile-quick-nav__pill')) {
        const ps = getComputedStyle(pill);
        const r = pill.getBoundingClientRect();
        if (
          ps.display === 'none' ||
          ps.visibility === 'hidden' ||
          Number(ps.opacity) === 0 ||
          r.width <= 0.5 ||
          r.height <= 0.5
        ) {
          continue;
        }
        if (r.left < -1 || r.right > innerWidth + 1) {
          clippedPills.push({
            text: (pill.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40),
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            innerWidth,
          });
        }
      }

      return {
        checked: true,
        visible: true,
        innerOverflow,
        innerScrollWidth,
        innerClientWidth,
        clippedPills,
      };
    })()`);
  }

  let heroLeadReport = { checked: false, missing: false, scrollHeight: 0, clientHeight: 0, truncated: false };
  if (checkHeroLead) {
    heroLeadReport = await cdp.evalJS(`(() => {
      const el = document.querySelector('.hero__lead');
      if (!el) return { checked: true, missing: true, scrollHeight: 0, clientHeight: 0, truncated: true };
      const scrollHeight = el.scrollHeight;
      const clientHeight = el.clientHeight;
      return {
        checked: true,
        missing: false,
        scrollHeight,
        clientHeight,
        truncated: scrollHeight > clientHeight + 2,
        text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 80),
      };
    })()`);
  }

  let bottomOverlapReport = { checked: false, overlaps: [] };
  if (checkBottomFloatingOverlap) {
    await cdp.evalJS(`window.scrollTo({ top: document.documentElement.scrollHeight, left: 0, behavior: 'instant' })`);
    await cdp.waitAnimationFrames(2);

    bottomOverlapReport = await cdp.evalJS(`(() => {
      function visibleRect(el) {
        if (!el) return null;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return null;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      }

      function intersects(a, b) {
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return ox > 2 && oy > 2 ? { ox: Math.round(ox), oy: Math.round(oy) } : null;
      }

      const floatingSelectors = ['.floating-whatsapp', '.floating-cart-bar'];
      const floatingBars = [];
      for (const sel of floatingSelectors) {
        for (const el of document.querySelectorAll(sel)) {
          const r = visibleRect(el);
          if (r) {
            floatingBars.push({ selector: sel, rect: r });
          }
        }
      }

      if (floatingBars.length === 0) {
        return { checked: true, floatingCount: 0, overlaps: [] };
      }

      const targets = [];
      for (const el of document.querySelectorAll('.visit-counter, .site-footer a, .site-footer button')) {
        const r = visibleRect(el);
        if (!r) continue;
        targets.push({
          desc: el.classList.contains('visit-counter')
            ? '.visit-counter'
            : ((el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40) || el.tagName),
          rect: r,
        });
      }

      const overlaps = [];
      for (const fb of floatingBars) {
        for (const target of targets) {
          const hit = intersects(fb.rect, target.rect);
          if (hit) {
            overlaps.push({
              floating: fb.selector,
              target: target.desc,
              overlapPx: hit,
              floatingRect: fb.rect,
              targetRect: target.rect,
            });
          }
        }
      }

      return { checked: true, floatingCount: floatingBars.length, overlaps };
    })()`);
  }

  return { overflowReport, mobileQuickNavReport, heroLeadReport, bottomOverlapReport };
}

async function assertFloatingCartBarIntegrity(cdp, contextLabel) {
  const report = await cdp.evalJS(`(() => {
    const bar = document.querySelector('.floating-cart-bar');
    if (!bar) return { visible: false, issues: [] };
    const barStyle = getComputedStyle(bar);
    const barRect = bar.getBoundingClientRect();
    if (
      barStyle.display === 'none' ||
      barStyle.visibility === 'hidden' ||
      Number(barStyle.opacity) === 0 ||
      barRect.width <= 0.5 ||
      barRect.height <= 0.5
    ) {
      return { visible: false, issues: [] };
    }

    const round = (n) => Math.round(n * 10) / 10;
    const rectObj = (r) => r ? {
      left: round(r.left),
      top: round(r.top),
      right: round(r.right),
      bottom: round(r.bottom),
      width: round(r.width),
      height: round(r.height),
    } : null;
    const isVisibleEl = (el) => {
      if (!el) return false;
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return (
        st.display !== 'none' &&
        st.visibility !== 'hidden' &&
        Number(st.opacity) > 0 &&
        r.width > 0.5 &&
        r.height > 0.5
      );
    };

    const info = bar.querySelector('.floating-cart-bar__info');
    const actions = bar.querySelector('.floating-cart-bar__actions');
    const edit = bar.querySelector('.floating-cart-bar__edit');
    const cta = bar.querySelector('.floating-cart-bar__cta');
    const count = bar.querySelector('.floating-cart-bar__count');
    const total = bar.querySelector('.floating-cart-bar__total');

    const issues = [];
    if (!info || !actions) {
      issues.push(\`Missing required elements (info=\${Boolean(info)}, actions=\${Boolean(actions)})\`);
      return { visible: true, issues };
    }

    const infoRect = info.getBoundingClientRect();
    const actionsRect = actions.getBoundingClientRect();
    const editRect = isVisibleEl(edit) ? edit.getBoundingClientRect() : null;
    const ctaRect = isVisibleEl(cta) ? cta.getBoundingClientRect() : null;
    const innerWidth = window.innerWidth;
    const isStackedGrid = innerWidth <= 359 && ctaRect && infoRect.bottom <= ctaRect.top + 1;

    if (isStackedGrid) {
      if (infoRect.bottom > ctaRect.top) {
        issues.push(\`Stacked layout: info bottom (\${round(infoRect.bottom)}) > cta top (\${round(ctaRect.top)})\`);
      }
      if (editRect && infoRect.right > editRect.left - 2) {
        issues.push(\`Stacked layout: info right (\${round(infoRect.right)}) > edit left - 2 (\${round(editRect.left - 2)})\`);
      }
    } else {
      if (infoRect.right > actionsRect.left - 2) {
        issues.push(\`info right (\${round(infoRect.right)}) > actions left - 2 (\${round(actionsRect.left - 2)})\`);
      }
      if (editRect && infoRect.right > editRect.left - 2) {
        issues.push(\`info right (\${round(infoRect.right)}) > edit left - 2 (\${round(editRect.left - 2)})\`);
      }
      if (ctaRect && infoRect.right > ctaRect.left - 2) {
        issues.push(\`info right (\${round(infoRect.right)}) > cta left - 2 (\${round(ctaRect.left - 2)})\`);
      }
    }

    const infoClientWidth = info.clientWidth;
    const textChecks = [];
    for (const [label, el] of [['.floating-cart-bar__count', count], ['.floating-cart-bar__total', total]]) {
      if (!isVisibleEl(el)) continue;
      const sw = el.scrollWidth;
      const r = el.getBoundingClientRect();
      textChecks.push({ label, text: (el.textContent || '').trim(), scrollWidth: sw, infoClientWidth, rect: rectObj(r) });
      if (sw > infoClientWidth + 2) {
        issues.push(\`\${label} overflows .floating-cart-bar__info (scrollWidth=\${sw} > clientWidth+2=\${infoClientWidth + 2})\`);
      }
    }

    return {
      visible: true,
      innerWidth,
      isStackedGrid: Boolean(isStackedGrid),
      issues,
      rects: {
        bar: rectObj(barRect),
        info: rectObj(infoRect),
        actions: rectObj(actionsRect),
        edit: rectObj(editRect),
        cta: rectObj(ctaRect),
      },
      textChecks,
    };
  })()`);

  if (!report.visible) return;
  assert.equal(
    report.issues.length,
    0,
    `.floating-cart-bar internal collision/overflow at ${contextLabel}: ${report.issues.join('; ')} | details=${JSON.stringify({ rects: report.rects, textChecks: report.textChecks })}`,
  );
}

function formatMatrix(title, rowLabels, colLabels, resultsMap) {
  const colWidth = 8;
  const labelWidth = Math.max(24, ...rowLabels.map((r) => r.length + 2));
  const lines = [];
  lines.push(`\n=== ${title} ===`);
  lines.push(
    'Route / View'.padEnd(labelWidth) +
      colLabels.map((c) => c.padStart(colWidth)).join(''),
  );
  lines.push('-'.repeat(labelWidth + colLabels.length * colWidth));
  for (const row of rowLabels) {
    const cells = colLabels.map((col) => {
      const status = resultsMap.get(`${row}|${col}`) || 'SKIP';
      return status.padStart(colWidth);
    });
    lines.push(row.padEnd(labelWidth) + cells.join(''));
  }
  return lines.join('\n');
}

async function closeExtraTargets(debugPort, mainWsUrl) {
  try {
    const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`, { cache: 'no-store' });
    if (!res.ok) return;
    const targets = await res.json();
    for (const target of targets) {
      if (target.type === 'page' && target.webSocketDebuggerUrl !== mainWsUrl && target.id) {
        await fetch(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}

async function runInteractiveFlows({ cdp, origin, debugPort, mainWsUrl, siteStore, flowResults, assertZeroErrors }) {
  const flowViewports = [
    VIEWPORTS.find((v) => v.width === 360),
    VIEWPORTS.find((v) => v.width === 1280),
  ];

  for (const vp of flowViewports) {
    const prefix = `[${vp.label}]`;

    // 1. Mobile hamburger nav drawer (on 360px: both React Home and static Cuidados)
    if (vp.mobile) {
      logStep(`Flow ${prefix}: Mobile hamburger nav drawer`);
      try {
        for (const navRoute of ['index.html', 'cuidados.html']) {
          const url = `${origin}/${navRoute === 'index.html' ? '' : navRoute}`;
          await cdp.setViewport(vp);
          await cdp.navigateAndReady(url);
          await cdp.clickSelector('.nav-toggle');
          const openState = await cdp.evalJS(`(() => {
            const btn = document.querySelector('.nav-toggle');
            const nav = document.getElementById('main-nav-menu');
            const links = Array.from(nav ? nav.querySelectorAll('a') : []);
            return {
              expanded: btn?.getAttribute('aria-expanded'),
              hasOpenClass: Boolean(nav?.classList.contains('is-open')),
              visibleLinks: links.filter((a) => a.getBoundingClientRect().height > 0).length,
              overflowX: document.documentElement.scrollWidth > window.innerWidth,
            };
          })()`);
          assert.equal(openState.expanded, 'true', `${navRoute} nav-toggle aria-expanded should be true`);
          assert.equal(openState.hasOpenClass, true, `${navRoute} #main-nav-menu should have .is-open`);
          assert.ok(openState.visibleLinks >= 5, `${navRoute} mobile drawer should show nav links`);
          assert.equal(openState.overflowX, false, `${navRoute} open nav drawer must not overflow`);

          await cdp.pressKey('Escape', 'Escape', 27);
          const closedState = await cdp.evalJS(`(() => {
            const btn = document.querySelector('.nav-toggle');
            const nav = document.getElementById('main-nav-menu');
            return {
              expanded: btn?.getAttribute('aria-expanded'),
              hasOpenClass: Boolean(nav?.classList.contains('is-open')),
            };
          })()`);
          assert.equal(closedState.expanded, 'false', `${navRoute} Escape should close nav-toggle`);
          assert.equal(closedState.hasOpenClass, false, `${navRoute} Escape should remove .is-open`);
        }
        assertZeroErrors(`mobile-nav ${vp.label}`);
        flowResults.push({ name: `${prefix} Mobile Hamburger Nav (React + Static)`, status: 'PASS' });
      } catch (error) {
        flowResults.push({ name: `${prefix} Mobile Hamburger Nav (React + Static)`, status: 'FAIL', error: error.message });
      }
    }

    // 2. Catalog filtering, sort, Solo disponibles, search + clear
    logStep(`Flow ${prefix}: Catalog filters, sort, Solo disponibles & search`);
    try {
      await cdp.setViewport(vp);
      await cdp.navigateAndReady(`${origin}/catalogo.html`);
      await cdp.evalJS(`window.localStorage.removeItem('carnivoras-tucuman-cart-v3')`);
      await cdp.navigateAndReady(`${origin}/catalogo.html`);

      await cdp.waitFor(
        `document.querySelectorAll('.product-grid .product-card').length > 0`,
        10000,
        'catalog product cards',
      );
      const initialCount = await cdp.evalJS(`document.querySelectorAll('.product-grid .product-card').length`);
      assert.ok(initialCount >= 4, `Expected >= 4 catalog products, got ${initialCount}`);

      // Category chip filter (pick 2nd chip, e.g. Combos or Venus)
      await cdp.clickSelector('.filter-list .filter-chip:nth-of-type(2)');
      const catState = await cdp.evalJS(`({
        pressed: document.querySelector('.filter-list .filter-chip:nth-of-type(2)')?.getAttribute('aria-pressed'),
        count: document.querySelectorAll('.product-grid .product-card').length,
      })`);
      assert.equal(catState.pressed, 'true', 'Selected category chip must have aria-pressed="true"');
      assert.ok(catState.count > 0 && catState.count <= initialCount, 'Filtered category count must be valid');

      // Reset to all
      await cdp.clickSelector('.filter-list .filter-chip:nth-of-type(1)');
      await cdp.waitFor(
        `document.querySelectorAll('.product-grid .product-card').length === ${initialCount}`,
        5000,
        'reset category filter to all',
      );

      // Sort select
      const hasSortSelect = await cdp.evalJS(`Boolean(document.querySelector('.catalog-sort-select'))`);
      assert.equal(hasSortSelect, true, 'Expected .catalog-sort-select on Catalog page');
      const sortOptions = await cdp.evalJS(`Array.from(document.querySelector('.catalog-sort-select').options).map(o => o.value)`);
      assert.ok(sortOptions.length >= 3, 'Expected multiple sort options in .catalog-sort-select');
      const priceAscValue = sortOptions.find((v) => v.includes('asc'))
        || sortOptions.find((v) => v.includes('price'))
        || sortOptions[1];
      await cdp.setSelectValue('.catalog-sort-select', priceAscValue);
      const sortedCheck = await cdp.evalJS(`(() => {
        const prices = Array.from(document.querySelectorAll('.product-grid .product-card__price'))
          .map((el) => Number((el.textContent || '').replace(/[^0-9]/g, '')));
        return {
          prices,
          isAscending: prices.length > 0 && prices.every((p, i) => i === 0 || prices[i - 1] <= p),
        };
      })()`);
      assert.equal(
        sortedCheck.isAscending,
        true,
        `Expected "${priceAscValue}" sort to order prices ascending, got ${JSON.stringify(sortedCheck.prices)}`,
      );
      await cdp.setSelectValue('.catalog-sort-select', sortOptions[0]);

      // "Solo disponibles" toggle
      const hasAvailabilityToggle = await cdp.evalJS(`Boolean(document.querySelector('.catalog-availability-toggle'))`);
      assert.equal(hasAvailabilityToggle, true, 'Expected .catalog-availability-toggle on Catalog page');
      await cdp.clickSelector('.catalog-availability-toggle');
      const availState = await cdp.evalJS(`({
        pressed: document.querySelector('.catalog-availability-toggle')?.getAttribute('aria-pressed'),
        unavailableCount: document.querySelectorAll('.product-grid .product-card.is-unavailable').length,
        total: document.querySelectorAll('.product-grid .product-card').length,
      })`);
      assert.equal(availState.pressed, 'true', '"Solo disponibles" toggle must set aria-pressed="true"');
      assert.equal(availState.unavailableCount, 0, '"Solo disponibles" must hide .is-unavailable cards');
      assert.ok(availState.total > 0, '"Solo disponibles" must leave available cards visible');
      await cdp.clickSelector('.catalog-availability-toggle');

      // Search + clear
      await cdp.setInputValue('.search-field input[type="search"]', 'Venus');
      const searchCount = await cdp.evalJS(`document.querySelectorAll('.product-grid .product-card').length`);
      assert.ok(searchCount > 0 && searchCount < initialCount, `Search "Venus" should narrow results (got ${searchCount}/${initialCount})`);
      const hasClearBtn = await cdp.evalJS(`Boolean(document.querySelector('.search-field__clear'))`);
      assert.equal(hasClearBtn, true, 'Expected .search-field__clear button when search input has text');
      await cdp.clickSelector('.search-field__clear');
      await cdp.waitFor(
        `document.querySelector('.search-field input[type="search"]')?.value === '' && document.querySelectorAll('.product-grid .product-card').length === ${initialCount}`,
        5000,
        'search clear button restoring full catalog',
      );

      assertZeroErrors(`catalog-filters ${vp.label}`);
      flowResults.push({ name: `${prefix} Catalog Filters, Sort, Availability & Search`, status: 'PASS' });
    } catch (error) {
      flowResults.push({ name: `${prefix} Catalog Filters, Sort, Availability & Search`, status: 'FAIL', error: error.message });
    }

    // 3. Quick-View CatalogLightbox -> Add -> Stepper -> Live Announcement non-overlap -> Ver mi pedido -> CartDrawer
    logStep(`Flow ${prefix}: Quick-View Lightbox, Live Announcement & CartDrawer Checkout`);
    try {
      // Ensure clean cart on Catalog page
      await cdp.setViewport(vp);
      await cdp.evalJS(`window.localStorage.removeItem('carnivoras-tucuman-cart-v3')`);
      await cdp.navigateAndReady(`${origin}/catalogo.html`);

      // Click first available product's Quick-View trigger
      const openedQuickView = await cdp.evalJS(`(() => {
        const card = Array.from(document.querySelectorAll('.product-grid .product-card')).find((c) => !c.classList.contains('is-unavailable'));
        if (!card) return false;
        const trigger = card.querySelector('.product-card__detail-link') || card.querySelector('.product-card__image-trigger');
        if (!trigger) return false;
        trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
        trigger.click();
        return true;
      })()`);
      assert.equal(openedQuickView, true, 'Expected available product card Quick-View trigger');

      await cdp.waitFor(`Boolean(document.querySelector('dialog.catalog-viewer[open]'))`, 5000, 'CatalogLightbox <dialog> open');
      const dialogLayout = await inspectViewportLayout(cdp, { checkBottomFloatingOverlap: false });
      assert.equal(dialogLayout.overflowReport.hasHorizontalOverflow, false, 'CatalogLightbox must not cause horizontal overflow');
      assert.equal(
        dialogLayout.overflowReport.overflowing.length,
        0,
        `CatalogLightbox elements must not overflow viewport: ${JSON.stringify(dialogLayout.overflowReport.overflowing)}`,
      );

      // Add to cart from Quick-View
      await cdp.clickButtonByText('dialog.catalog-viewer', 'Agregar al pedido');

      // Immediately verify .floating-cart-bar and .live-announcement do NOT overlap
      await cdp.waitFor(
        `Boolean(document.querySelector('.floating-cart-bar')) && Boolean(document.querySelector('.live-announcement p'))`,
        5000,
        'floating-cart-bar and live-announcement after adding item',
      );
      const toastOverlap = await cdp.evalJS(`(() => {
        const toast = document.querySelector('.live-announcement');
        const bar = document.querySelector('.floating-cart-bar');
        if (!toast || !bar) return { missing: true };
        const tr = toast.getBoundingClientRect();
        const br = bar.getBoundingClientRect();
        const ox = Math.min(tr.right, br.right) - Math.max(tr.left, br.left);
        const oy = Math.min(tr.bottom, br.bottom) - Math.max(tr.top, br.top);
        return {
          missing: false,
          overlaps: ox > 2 && oy > 2,
          toastRect: { top: tr.top, bottom: tr.bottom, left: tr.left, right: tr.right },
          barRect: { top: br.top, bottom: br.bottom, left: br.left, right: br.right },
        };
      })()`);
      assert.equal(toastOverlap.missing, false);
      assert.equal(
        toastOverlap.overlaps,
        false,
        `.live-announcement overlaps .floating-cart-bar: ${JSON.stringify(toastOverlap)}`,
      );
      await assertFloatingCartBarIntegrity(cdp, `${vp.label} after Quick-View add`);

      // Verify inline stepper inside CatalogLightbox increments & decrements
      await cdp.waitFor(
        `Boolean(document.querySelector('dialog.catalog-viewer .catalog-viewer__stepper'))`,
        5000,
        'inline stepper inside CatalogLightbox',
      );
      await cdp.clickButtonByText('dialog.catalog-viewer .catalog-viewer__stepper', '+');
      await cdp.waitFor(
        `(document.querySelector('dialog.catalog-viewer .catalog-viewer__stepper')?.textContent || '').includes('2')`,
        5000,
        'lightbox stepper increment to 2',
      );
      await cdp.clickButtonByText('dialog.catalog-viewer .catalog-viewer__stepper', '−');
      await cdp.waitFor(
        `(document.querySelector('dialog.catalog-viewer .catalog-viewer__stepper')?.textContent || '').includes('1')`,
        5000,
        'lightbox stepper decrement to 1',
      );

      // Click "Ver mi pedido" -> closes <dialog> cleanly and opens CartDrawer
      await cdp.clickSelector('dialog.catalog-viewer .catalog-viewer__go-cart');
      await cdp.waitFor(
        `!document.querySelector('dialog.catalog-viewer[open]') && Boolean(document.querySelector('.cart-drawer'))`,
        5000,
        'CatalogLightbox close and CartDrawer open transition',
      );

      // Check CartDrawer layout (zero horizontal overflow & zero overflowing elements)
      const drawerLayout = await inspectViewportLayout(cdp, { checkBottomFloatingOverlap: false });
      assert.equal(drawerLayout.overflowReport.hasHorizontalOverflow, false, 'CartDrawer must not cause horizontal overflow');
      assert.equal(
        drawerLayout.overflowReport.overflowing.length,
        0,
        `CartDrawer elements must not overflow viewport: ${JSON.stringify(drawerLayout.overflowReport.overflowing)}`,
      );

      // Check CartDrawer sticky footer & WhatsApp CTA are immediately visible without scrolling
      const stickyFooterCheck = await cdp.evalJS(`(() => {
        const footer = document.querySelector('.cart-drawer__footer');
        const waBtn = footer?.querySelector('a[href^="https://wa.me/"]');
        if (!footer || !waBtn) return { missing: true };
        const fr = footer.getBoundingClientRect();
        const wr = waBtn.getBoundingClientRect();
        return {
          missing: false,
          footerTop: fr.top,
          footerBottom: fr.bottom,
          footerHeight: fr.height,
          waTop: wr.top,
          waBottom: wr.bottom,
          waHeight: wr.height,
          vh: window.innerHeight,
        };
      })()`);
      assert.equal(stickyFooterCheck.missing, false, 'Expected .cart-drawer__footer and WhatsApp CTA');
      assert.ok(
        stickyFooterCheck.footerTop >= 0 && stickyFooterCheck.footerBottom <= stickyFooterCheck.vh + 1 && stickyFooterCheck.footerHeight >= 40,
        `Sticky .cart-drawer__footer must be immediately visible at ${vp.label}: ${JSON.stringify(stickyFooterCheck)}`,
      );
      assert.ok(
        stickyFooterCheck.waTop >= 0 && stickyFooterCheck.waBottom <= stickyFooterCheck.vh + 1 && stickyFooterCheck.waHeight >= 40,
        `Sticky WhatsApp CTA must be immediately visible at ${vp.label}: ${JSON.stringify(stickyFooterCheck)}`,
      );

      // CartDrawer: payment reassurance, quantity stepper, cross-sell + remove, delivery selector, copy summary, order POST
      const hasPaymentNote = await cdp.evalJS(`Boolean(document.querySelector('.cart-drawer .cart-payment-note'))`);
      assert.equal(hasPaymentNote, true, 'Expected .cart-payment-note inside CartDrawer');

      // Increment/decrement inside CartDrawer
      await cdp.clickButtonByText('.cart-drawer .quantity-control', '+');
      await cdp.waitFor(
        `(document.querySelector('.cart-drawer .quantity-control span')?.textContent || '').trim() === '2'`,
        5000,
        'CartDrawer quantity increment to 2',
      );
      await cdp.clickButtonByText('.cart-drawer .quantity-control', '−');
      await cdp.waitFor(
        `(document.querySelector('.cart-drawer .quantity-control span')?.textContent || '').trim() === '1'`,
        5000,
        'CartDrawer quantity decrement to 1',
      );

      // Cross-sell add + quick remove
      const hasCrossSell = await cdp.evalJS(`Boolean(document.querySelector('.cart-drawer .cart-cross-sell__btn'))`);
      assert.equal(hasCrossSell, true, 'Expected .cart-cross-sell__btn inside CartDrawer');
      await cdp.clickSelector('.cart-drawer .cart-cross-sell__btn');
      await cdp.waitFor(
        `document.querySelectorAll('.cart-drawer .cart-item').length === 2`,
        5000,
        'cross-sell item added to CartDrawer',
      );
      await cdp.clickSelector('.cart-drawer .cart-item:nth-of-type(2) .cart-item__remove');
      await cdp.waitFor(
        `document.querySelectorAll('.cart-drawer .cart-item').length === 1`,
        5000,
        'cross-sell item removed via .cart-item__remove',
      );

      // Delivery preference selector
      const deliveryOptions = await cdp.evalJS(`Array.from(document.querySelector('.cart-drawer .cart-delivery-field select')?.options || []).map(o => o.value)`);
      assert.ok(deliveryOptions.length >= 2, 'Expected delivery preference options in .cart-delivery-field select');
      const chosenDelivery = deliveryOptions.find((v) => v.includes('Retiro')) || deliveryOptions[1];
      await cdp.setSelectValue('.cart-drawer .cart-delivery-field select', chosenDelivery);

      const waHrefAfterDelivery = await cdp.evalJS(`document.querySelector('.cart-drawer a[href^="https://wa.me/"]')?.getAttribute('href') || ''`);
      assert.ok(
        decodeURIComponent(waHrefAfterDelivery).includes(chosenDelivery),
        `Expected WhatsApp URL to include selected deliveryMethod "${chosenDelivery}"`,
      );

      // Fill customer name & optional notes (open collapsible details first)
      await cdp.setInputValue('.cart-drawer input[required]', `Comprador ${vp.label}`);
      const hasOptionalToggle = await cdp.evalJS(`Boolean(document.querySelector('.cart-drawer .cart-optional__summary'))`);
      if (hasOptionalToggle) {
        await cdp.clickSelector('.cart-drawer .cart-optional__summary');
      }
      const notesSelector = '.cart-drawer .cart-customer-field:not(.cart-delivery-field) input:not([required])';
      const notesInputExists = await cdp.evalJS(`Boolean(document.querySelector(${JSON.stringify(notesSelector)}))`);
      if (notesInputExists) {
        await cdp.setInputValue(notesSelector, `Prueba responsiva ${vp.label}`);
      }

      // Copy summary button
      await cdp.send('Browser.grantPermissions', {
        origin,
        permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
      }).catch(() => {});
      await cdp.clickSelector('.cart-drawer .cart-copy-btn');
      await cdp.waitFor(
        `(document.querySelector('.cart-drawer .cart-copy-btn')?.textContent || '').includes('Copiado')`,
        5000,
        'copy summary feedback on .cart-copy-btn',
      );

      // Submit order via WhatsApp CTA (intercept opening external tab in page or close extra tab after)
      const prevOrderCount = (await siteStore.get('orders'))?.length || 0;
      await cdp.evalJS(`(() => {
        const link = document.querySelector('.cart-drawer a[href^="https://wa.me/"]');
        if (link) {
          link.addEventListener('click', (e) => e.preventDefault(), { once: true });
        }
      })()`);
      await cdp.clickSelector('.cart-drawer a[href^="https://wa.me/"]');

      // Verify POST /api/orders persisted the order in siteStore
      const deadline = Date.now() + 6000;
      let persistedOrders = [];
      while (Date.now() < deadline) {
        persistedOrders = (await siteStore.get('orders')) || [];
        if (persistedOrders.length > prevOrderCount) break;
        await sleep(80);
      }
      assert.equal(persistedOrders.length, prevOrderCount + 1, 'Expected POST /api/orders to persist new order');
      assert.equal(persistedOrders[0].customerName, `Comprador ${vp.label}`);
      assert.equal(persistedOrders[0].deliveryMethod, chosenDelivery);

      await closeExtraTargets(debugPort, mainWsUrl);
      await cdp.send('Page.bringToFront').catch(() => {});

      // Close CartDrawer & verify floating-cart-bar bottom clearance at scroll bottom
      await cdp.clickSelector('.cart-drawer button[aria-label="Cerrar pedido"]');
      await cdp.waitFor(`!document.querySelector('.cart-drawer') && Boolean(document.querySelector('.floating-cart-bar'))`, 5000, 'CartDrawer closed and floating-cart-bar visible');
      const floatingCartLayout = await inspectViewportLayout(cdp, { checkBottomFloatingOverlap: true });
      assert.equal(
        floatingCartLayout.bottomOverlapReport.overlaps.length,
        0,
        `.floating-cart-bar overlaps footer/visit-counter at ${vp.label}: ${JSON.stringify(floatingCartLayout.bottomOverlapReport.overlaps)}`,
      );
      await assertFloatingCartBarIntegrity(cdp, `${vp.label} after closing CartDrawer`);

      // Clear cart cleanly for subsequent tests
      await cdp.clickSelector('.floating-cart-bar__edit');
      await cdp.waitFor(`Boolean(document.querySelector('.cart-drawer .clear-cart'))`, 5000, 'clear-cart button');
      await cdp.clickSelector('.cart-drawer .clear-cart');
      await cdp.clickSelector('.cart-drawer button[aria-label="Cerrar pedido"]');

      assertZeroErrors(`purchase-flow ${vp.label}`);
      flowResults.push({ name: `${prefix} Quick-View, CartDrawer & POST /api/orders`, status: 'PASS' });
    } catch (error) {
      flowResults.push({ name: `${prefix} Quick-View, CartDrawer & POST /api/orders`, status: 'FAIL', error: error.message });
    }
  }
}

async function runAdminVerification({ cdp, origin, adminMatrix, failures, assertZeroErrors }) {
  logStep('Verifying Admin Login & Dashboard Tabs across all 7 viewports (320px-1440px)');

  await cdp.send('Page.bringToFront').catch(() => {});
  await cdp.setViewport(VIEWPORTS[5]); // 1280px for clean login
  await cdp.navigateAndReady(`${origin}/admin.html`, { isAdmin: true });

  await cdp.waitFor(`Boolean(document.querySelector('form.admin-form input[name="email"]'))`, 10000, 'AdminLogin form');
  await cdp.setInputValue('form.admin-form input[name="email"]', QA_ADMIN_EMAIL);
  await cdp.setInputValue('form.admin-form input[name="password"]', QA_ADMIN_PASSWORD);
  await cdp.clickSelector('form.admin-form button[type="submit"]');

  await cdp.waitFor(
    `Boolean(document.querySelector('.admin-kpi-grid')) && Boolean(document.querySelector('.admin-visits-chart'))`,
    15000,
    'AdminDashboard overview KPIs & visits chart after login',
  );
  assertZeroErrors('admin-login');

  const adminTabs = [
    { key: 'admin:overview', tabSelector: '#admin-tab-overview', waitSelector: '.admin-kpi-grid, .admin-visits-chart' },
    { key: 'admin:products', tabSelector: '#admin-tab-products', waitSelector: '#products-list-title' },
    { key: 'admin:account', tabSelector: '#admin-tab-account', waitSelector: '#admin-panel-account .admin-orders-list, #admin-panel-account .admin-empty' },
    { key: 'admin:settings', tabSelector: '#admin-tab-settings', waitSelector: '.admin-subtabs' },
  ];

  for (const vp of VIEWPORTS) {
    await cdp.setViewport(vp);

    for (const tab of adminTabs) {
      try {
        await cdp.clickSelector(tab.tabSelector);
        await cdp.waitFor(`Boolean(document.querySelector(${JSON.stringify(tab.waitSelector)}))`, 8000, `${tab.key} mount`);
        await cdp.waitAnimationFrames(2);

        const { overflowReport } = await inspectViewportLayout(cdp, { checkBottomFloatingOverlap: false });
        if (overflowReport.hasHorizontalOverflow || overflowReport.overflowing.length > 0) {
          throw new Error(
            `Layout overflow at ${tab.key} (${vp.label}): scrollWidth=${overflowReport.scrollWidth} > innerWidth=${overflowReport.innerWidth}; overflowing=${JSON.stringify(overflowReport.overflowing)}`,
          );
        }
        assertZeroErrors(`${tab.key} @ ${vp.label}`);
        adminMatrix.set(`${tab.key}|${vp.label}`, 'PASS');
      } catch (error) {
        adminMatrix.set(`${tab.key}|${vp.label}`, 'FAIL');
        failures.push(`${tab.key} @ ${vp.label}: ${error.message}`);
      }
    }
  }
}

async function main() {
  const browserExe = findBrowserExecutable();
  const userDataDir = mkdtempSync(join(os.tmpdir(), 'carnivoras-responsive-qa-'));

  let httpServer = null;
  let browserProc = null;
  let cdp = null;
  let cleaningUp = false;

  const cleanup = async () => {
    if (cleaningUp) return;
    cleaningUp = true;
    if (cdp) {
      try {
        await cdp.send('Browser.close', {}, 2000);
      } catch {
        // ignore
      }
      cdp.close();
    }
    await terminateProcess(browserProc, 'Browser');
    if (httpServer) {
      await new Promise((resolvePromise) => httpServer.close(() => resolvePromise()));
    }
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        rmSync(userDataDir, { recursive: true, force: true });
        break;
      } catch {
        await sleep(150);
      }
    }
  };

  const onSignal = async (sig) => {
    console.error(`\n[QA] Received ${sig}, cleaning up...`);
    await cleanup();
    process.exit(1);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  try {
    logStep('1. Starting in-process dist/ + createApiHandler HTTP server');
    const serverCtx = await startLocalDistServer();
    httpServer = serverCtx.server;
    const { origin, siteStore } = serverCtx;
    console.log(`[QA] Serving ${DIST_DIR} and /api/* at ${origin}`);

    logStep(`2. Launching headless browser: ${browserExe}`);
    const browser = await launchHeadlessBrowser(browserExe, userDataDir);
    browserProc = browser.proc;

    cdp = new CdpClient(browser.wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Page.bringToFront');

    const runtimeErrors = [];
    const sameOriginHttpErrors = [];
    const requestUrls = new Map();

    cdp.on('Runtime.exceptionThrown', (params) => {
      const desc =
        params?.exceptionDetails?.exception?.description ||
        params?.exceptionDetails?.text ||
        JSON.stringify(params);
      runtimeErrors.push(`Runtime.exceptionThrown: ${desc}`);
    });

    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params?.type === 'error') {
        const text = (params.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
        runtimeErrors.push(`console.error: ${text}`);
      }
    });

    cdp.on('Log.entryAdded', (params) => {
      const entry = params?.entry;
      if (!entry || entry.level !== 'error') return;
      if (entry.url && !entry.url.startsWith(origin)) return;
      runtimeErrors.push(`Log.error (${entry.source}): ${entry.text} [${entry.url || ''}]`);
    });

    cdp.on('Network.requestWillBeSent', (params) => {
      if (params?.requestId && params?.request?.url) {
        requestUrls.set(params.requestId, {
          url: params.request.url,
          method: params.request.method || 'GET',
        });
      }
    });

    cdp.on('Network.responseReceived', (params) => {
      const url = params?.response?.url || '';
      const status = params?.response?.status ?? 0;
      const reqInfo = requestUrls.get(params.requestId);
      if (url.startsWith(origin) && status >= 400) {
        sameOriginHttpErrors.push(`HTTP ${status} ${reqInfo?.method || 'GET'} ${url}`);
      }
    });

    cdp.on('Network.loadingFailed', (params) => {
      if (params?.canceled) return;
      const reqInfo = requestUrls.get(params?.requestId);
      const url = reqInfo?.url || '';
      if (url.startsWith(origin)) {
        sameOriginHttpErrors.push(`Network.loadingFailed (${params.errorText || 'unknown'}) ${url}`);
      }
    });

    const assertZeroErrors = (phaseLabel) => {
      if (runtimeErrors.length > 0 || sameOriginHttpErrors.length > 0) {
        const errMsg = [
          ...runtimeErrors.map((e) => `  - ${e}`),
          ...sameOriginHttpErrors.map((e) => `  - ${e}`),
        ].join('\n');
        runtimeErrors.length = 0;
        sameOriginHttpErrors.length = 0;
        throw new Error(`Errors during ${phaseLabel}:\n${errMsg}`);
      }
    };

    const publicMatrix = new Map();
    const adminMatrix = new Map();
    const flowResults = [];
    const failures = [];

    logStep('3. Checking all 13 public sitemap pages across all 7 viewports (320px-1440px)');
    for (const page of PUBLIC_PAGES) {
      const pageUrl = `${origin}/${page === 'index.html' ? '' : page}`;
      console.log(`[QA]   -> ${page}`);
      let navigated = false;
      try {
        await cdp.setViewport(VIEWPORTS[0]);
        await cdp.navigateAndReady(pageUrl);
        navigated = true;
      } catch (navErr) {
        for (const vp of VIEWPORTS) {
          publicMatrix.set(`${page}|${vp.label}`, 'FAIL');
          failures.push(`${page} @ ${vp.label}: ${navErr.message}`);
        }
      }
      if (!navigated) continue;

      for (const vp of VIEWPORTS) {
        try {
          await cdp.setViewport(vp);

          const {
            overflowReport,
            mobileQuickNavReport,
            heroLeadReport,
            bottomOverlapReport,
          } = await inspectViewportLayout(cdp, {
            checkBottomFloatingOverlap: true,
            checkMobileQuickNav: [320, 360, 390, 768].includes(vp.width),
            checkHeroLead: page === 'index.html',
          });

          if (overflowReport.hasHorizontalOverflow || overflowReport.overflowing.length > 0) {
            throw new Error(
              `Overflow: scrollWidth=${overflowReport.scrollWidth}, innerWidth=${overflowReport.innerWidth}, elements=${JSON.stringify(overflowReport.overflowing)}`,
            );
          }

          if (
            mobileQuickNavReport.visible &&
            (mobileQuickNavReport.innerOverflow || mobileQuickNavReport.clippedPills.length > 0)
          ) {
            throw new Error(
              `Mobile quick-nav clipping/overflow: innerScrollWidth=${mobileQuickNavReport.innerScrollWidth}, innerClientWidth=${mobileQuickNavReport.innerClientWidth}, clippedPills=${JSON.stringify(mobileQuickNavReport.clippedPills)}`,
            );
          }

          if (heroLeadReport.checked && (heroLeadReport.missing || heroLeadReport.truncated)) {
            throw new Error(
              `Hero lead truncated/missing: missing=${heroLeadReport.missing}, scrollHeight=${heroLeadReport.scrollHeight}, clientHeight=${heroLeadReport.clientHeight}, text=${JSON.stringify(heroLeadReport.text || '')}`,
            );
          }

          if (bottomOverlapReport.overlaps.length > 0) {
            throw new Error(
              `Floating bar overlaps footer/visit-counter: ${JSON.stringify(bottomOverlapReport.overlaps)}`,
            );
          }

          assertZeroErrors(`${page} @ ${vp.label}`);
          publicMatrix.set(`${page}|${vp.label}`, 'PASS');
        } catch (error) {
          publicMatrix.set(`${page}|${vp.label}`, 'FAIL');
          failures.push(`${page} @ ${vp.label}: ${error.message}`);
        }
      }
    }

    logStep('4. Verifying interactive purchase & navigation flows (360px & 1280px)');
    await runInteractiveFlows({
      cdp,
      origin,
      debugPort: browser.debugPort,
      mainWsUrl: browser.wsUrl,
      siteStore,
      flowResults,
      assertZeroErrors,
    });
    for (const fr of flowResults) {
      if (fr.status === 'FAIL') {
        failures.push(`Flow "${fr.name}": ${fr.error}`);
      }
    }

    logStep('5. Verifying authenticated Admin dashboard across all 7 viewports');
    await runAdminVerification({
      cdp,
      origin,
      adminMatrix,
      failures,
      assertZeroErrors,
    });

    const viewportCols = VIEWPORTS.map((v) => v.label);
    console.log(formatMatrix('Public Sitemap Matrix (13 Pages x 7 Viewports)', PUBLIC_PAGES, viewportCols, publicMatrix));
    console.log(formatMatrix('Admin Dashboard Matrix (4 Views x 7 Viewports)', ['admin:overview', 'admin:products', 'admin:account', 'admin:settings'], viewportCols, adminMatrix));

    console.log('\n=== Interactive Purchase & Navigation Flows ===');
    for (const fr of flowResults) {
      console.log(`- [${fr.status}] ${fr.name}${fr.error ? ` -> ${fr.error}` : ''}`);
    }

    if (failures.length > 0) {
      console.error(`\n[QA] FAILED (${failures.length} failure(s)):`);
      for (const failure of failures) {
        console.error(`  * ${failure}`);
      }
      process.exitCode = 1;
    } else {
      console.log('\n[QA] ALL RESPONSIVE & PURCHASE FLOW CHECKS PASSED.');
    }
  } finally {
    await cleanup();
  }
}

main().catch((error) => {
  console.error(`\n[QA] FATAL ERROR: ${error?.stack || error}`);
  process.exit(1);
});
