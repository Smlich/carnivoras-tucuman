import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import { join, resolve } from 'node:path';

const ROOT_DIR = resolve(import.meta.dirname, '..');
const API_PORT = 4000;
const WEB_PORT = 5173;
const API_ORIGIN = `http://127.0.0.1:${API_PORT}`;
const WEB_ORIGIN = `http://127.0.0.1:${WEB_PORT}`;
const GAME_URL = `${WEB_ORIGIN}/jugar-dionaea.html?e2e=1`;

const E2E_ADMIN_EMAIL = 'e2e-dionaea@carnivorastucuman.local';
const E2E_ADMIN_NAME = 'E2E Dionaea Tester';
const E2E_ADMIN_PASSWORD = 'E2E-Dionaea-Pass-2026!';
const E2E_ADMIN_SESSION_SECRET = 'e2e-only-admin-session-secret-min-32-chars-2026';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function logStep(label) {
  console.log(`\n[E2E] ${label}`);
}

async function assertPortFree(port, host = '127.0.0.1') {
  await new Promise((resolvePromise, rejectPromise) => {
    const srv = net.createServer();
    srv.unref();
    srv.once('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        rejectPromise(
          new Error(
            `Port ${host}:${port} is already in use. Stop any existing dev server before running verify-dionaea-e2e.mjs.`
          )
        );
      } else {
        rejectPromise(err);
      }
    });
    srv.listen({ host, port }, () => {
      srv.close((closeErr) => {
        if (closeErr) rejectPromise(closeErr);
        else resolvePromise();
      });
    });
  });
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
  throw new Error(
    `Could not locate Chrome/Edge executable. Checked: ${candidates.join(', ')}`
  );
}

async function pollHttpOk(url, validateJson = null, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        if (!validateJson) return res;
        const json = await res.json();
        if (validateJson(json)) return json;
        lastErr = new Error(`Validation failed for ${url}: ${JSON.stringify(json)}`);
      } else {
        lastErr = new Error(`HTTP ${res.status} from ${url}`);
      }
    } catch (err) {
      lastErr = err;
    }
    await sleep(250);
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
    new Promise((res) => proc.once('exit', () => res(true))),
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
      new Promise((res) => proc.once('exit', () => res(true))),
      sleep(1000).then(() => false),
    ]);
  }
  if (proc.exitCode === null && proc.signalCode === null) {
    console.warn(`[E2E] Warning: ${name} PID ${proc.pid} did not confirm exit`);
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
          for (const h of handlers) {
            h(msg.params);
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
      timeoutMs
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

  async clickSelector(selector, timeoutMs = 10000) {
    const box = await this.waitFor(
      `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        if ('disabled' in el && el.disabled) return null;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`,
      timeoutMs,
      `clickable selector ${selector}`
    );
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: box.x,
      y: box.y,
    });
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
  }

  async clickButtonByText(rootSelector, textSubstring, timeoutMs = 10000) {
    const box = await this.waitFor(
      `(() => {
        const root = document.querySelector(${JSON.stringify(rootSelector)});
        if (!root) return null;
        const btns = Array.from(root.querySelectorAll('button'));
        const el = btns.find((b) => !b.disabled && (b.textContent || '').includes(${JSON.stringify(textSubstring)}));
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`,
      timeoutMs,
      `button "${textSubstring}" inside ${rootSelector}`
    );
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: box.x,
      y: box.y,
    });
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
  }

  async pressKey(key, code, windowsVirtualKeyCode, holdMs = 40) {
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
  }

  async dragMouse(fromX, fromY, toX, toY, steps = 6) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: fromX,
      y: fromY,
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: fromX,
      y: fromY,
      button: 'left',
      clickCount: 1,
    });
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      await this.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: fromX + (toX - fromX) * t,
        y: fromY + (toY - fromY) * t,
        buttons: 1,
      });
      await sleep(16);
    }
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: toX,
      y: toY,
      button: 'left',
      clickCount: 1,
    });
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

    const onData = (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (match) {
        clearTimeout(timer);
        resolvePromise(Number(match[1]));
      }
    };
    proc.stderr.on('data', onData);
    proc.once('exit', (code) => {
      clearTimeout(timer);
      rejectPromise(new Error(`Browser exited early with code ${code}. stderr:\n${stderrBuf}`));
    });
  });

  const targets = await pollHttpOk(
    `http://127.0.0.1:${debugPort}/json/list`,
    (arr) => Array.isArray(arr) && arr.some((t) => t.type === 'page' && t.webSocketDebuggerUrl),
    10000
  );
  const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  return { proc, wsUrl: pageTarget.webSocketDebuggerUrl };
}

async function main() {
  await assertPortFree(API_PORT);
  await assertPortFree(WEB_PORT);

  const browserExe = findBrowserExecutable();
  const userDataDir = mkdtempSync(join(os.tmpdir(), 'dionaea-e2e-'));

  let expressProc = null;
  let viteProc = null;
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
    await terminateProcess(viteProc, 'Vite');
    await terminateProcess(expressProc, 'Express');
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        rmSync(userDataDir, { recursive: true, force: true });
        break;
      } catch {
        await sleep(200);
      }
    }
  };

  const onSignal = async (sig) => {
    console.error(`\n[E2E] Received ${sig}, cleaning up...`);
    await cleanup();
    process.exit(1);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  try {
    logStep('1. Starting isolated Express (in-memory DB) and Vite dev servers');
    expressProc = spawn(process.execPath, ['server/src/index.js'], {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PORT: String(API_PORT),
        MONGODB_URI: ' ',
        ADMIN_EMAIL: E2E_ADMIN_EMAIL,
        ADMIN_EMAILS: ' ',
        ADMIN_NAME: E2E_ADMIN_NAME,
        ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
        ADMIN_PASSWORD_HASH: ' ',
        ADMIN_SESSION_SECRET: E2E_ADMIN_SESSION_SECRET,
        USER_SESSION_SECRET: ' ',
        BETTER_AUTH_URL: ' ',
        BETTER_AUTH_SECRET: ' ',
        GOOGLE_CLIENT_ID: ' ',
        GOOGLE_CLIENT_SECRET: ' ',
        FACEBOOK_CLIENT_ID: ' ',
        FACEBOOK_CLIENT_SECRET: ' ',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    const expressLogs = [];
    expressProc.stdout.on('data', (d) => expressLogs.push(d.toString('utf8')));
    expressProc.stderr.on('data', (d) => expressLogs.push(d.toString('utf8')));

    const apiHealth = await pollHttpOk(
      `${API_ORIGIN}/api/health`,
      (json) => json?.data?.database === 'not-configured' && json?.data?.catalogMode === 'demo-catalog',
      20000
    );
    assert.equal(apiHealth.data.database, 'not-configured');
    assert.equal(apiHealth.data.catalogMode, 'demo-catalog');

    viteProc = spawn(
      process.execPath,
      ['./node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(WEB_PORT), '--strictPort'],
      {
        cwd: ROOT_DIR,
        env: {
          ...process.env,
          VITE_STATIC_PREVIEW: 'false',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );
    await pollHttpOk(`${WEB_ORIGIN}/api/health`, (json) => json?.data?.database === 'not-configured', 25000);
    await pollHttpOk(`${WEB_ORIGIN}/jugar-dionaea.html`, null, 25000);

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
    const sameOriginResponses = [];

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
      if (entry.url && !entry.url.startsWith(WEB_ORIGIN)) {
        // Ignore third-party font/CDN failures in offline environments
        return;
      }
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
      if (url.startsWith(WEB_ORIGIN)) {
        sameOriginResponses.push({
          url,
          status,
          method: reqInfo?.method || 'GET',
        });
        if (status >= 400) {
          sameOriginHttpErrors.push(`HTTP ${status} ${reqInfo?.method || 'GET'} ${url}`);
        }
      }
    });

    cdp.on('Network.loadingFailed', (params) => {
      if (params?.canceled) return;
      const reqInfo = requestUrls.get(params?.requestId);
      const url = reqInfo?.url || '';
      if (url.startsWith(WEB_ORIGIN)) {
        sameOriginHttpErrors.push(`Network.loadingFailed (${params.errorText || 'unknown'}) ${url}`);
      }
    });

    const assertZeroErrors = (phaseLabel) => {
      assert.deepEqual(
        runtimeErrors,
        [],
        `Uncaught runtime/console errors during ${phaseLabel}:\n${runtimeErrors.join('\n')}`
      );
      assert.deepEqual(
        sameOriginHttpErrors,
        [],
        `Unexpected same-origin HTTP errors during ${phaseLabel}:\n${sameOriginHttpErrors.join('\n')}`
      );
    };

    logStep('3. Verifying GameAccessGate + Admin Auth Login');
    await cdp.send('Page.navigate', { url: GAME_URL });
    await cdp.waitFor(
      `document.body.innerText.includes('Dionaea Strike') && !document.body.innerText.includes('Comprobando tu acceso')`,
      15000,
      'GameAccessGate render'
    );
    const gateCheck = await cdp.evalJS(`({
      hasTitle: document.body.textContent.includes('Dionaea Strike'),
      hasSubtitle: document.body.textContent.includes('Zona de juegos gratis'),
      hasCanvas: Boolean(document.querySelector('[data-testid="game-canvas"]')),
    })`);
    assert.equal(gateCheck.hasTitle, true);
    assert.equal(gateCheck.hasSubtitle, true);
    assert.equal(gateCheck.hasCanvas, false, 'Canvas should remain locked behind GameAccessGate before auth');

    const loginRes = await cdp.evalJS(`(async () => {
      const r = await fetch('/api/admin/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: ${JSON.stringify(JSON.stringify({ email: E2E_ADMIN_EMAIL, password: E2E_ADMIN_PASSWORD }))},
      });
      return { ok: r.ok, status: r.status };
    })()`);
    assert.equal(loginRes.status, 200, 'Expected POST /api/admin/auth/login to return 200');

    await cdp.send('Page.reload', { ignoreCache: true });
    await cdp.send('Page.bringToFront');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="game-canvas"]')) && Boolean(window.__dionaeaE2E)`,
      15000,
      'authenticated game mount and __dionaeaE2E bridge'
    );

    const initialScoresProbe = await cdp.evalJS(`(async () => {
      const r = await fetch('/api/games/dionaea-strike/scores?limit=10', { credentials: 'include' });
      const data = await r.json();
      return { status: r.status, ok: data.ok, count: Array.isArray(data.scores) ? data.scores.length : -1 };
    })()`);
    assert.equal(initialScoresProbe.status, 200);
    assert.equal(initialScoresProbe.ok, true);
    assert.equal(initialScoresProbe.count, 0);

    logStep('4. Verifying CreatorIntroOverlay + /assets/video/intro.webm + Skip Intro');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="creator-intro-overlay"]')) && Boolean(document.querySelector('video[data-testid="creator-intro-video"]'))`,
      10000,
      'creator-intro-overlay and creator-intro-video'
    );
    await cdp.waitFor(
      `(() => {
        const v = document.querySelector('video[data-testid="creator-intro-video"]');
        return Boolean(v && v.currentSrc && v.currentSrc.includes('/assets/video/intro.webm') && v.readyState >= 1);
      })()`,
      10000,
      'intro.webm source attached and metadata ready'
    );
    assert.ok(
      sameOriginResponses.some((r) => r.url.includes('/assets/video/intro.webm') && r.status < 400),
      'Expected /assets/video/intro.webm to load with HTTP < 400'
    );

    await cdp.clickSelector('[data-testid="skip-intro-btn"]');
    await cdp.waitFor(
      `!document.querySelector('[data-testid="creator-intro-overlay"]') && Boolean(document.querySelector('[data-testid="title-screen-container"]'))`,
      10000,
      'title screen reveal after skipping intro'
    );
    assertZeroErrors('intro');

    logStep('5. Verifying DifficultySelector (easy/normal/hard) & Pet Hangar');
    for (const [diffId, expectedSnippet, expectedShort] of [
      ['easy', '0.8×', 'FÁCIL'],
      ['normal', '1.0×', 'NORMAL'],
      ['hard', '1.25×', 'DIFÍCIL'],
    ]) {
      await cdp.clickSelector(`[data-testid="difficulty-btn-${diffId}"]`);
      const diffCheck = await cdp.evalJS(`({
        ariaChecked: document.querySelector('[data-testid="difficulty-btn-${diffId}"]')?.getAttribute('aria-checked'),
        stats: document.querySelector('[data-testid="difficulty-stats"]')?.textContent || '',
        bodyDiff: document.body.dataset.difficulty,
        storedDiff: localStorage.getItem('dionaea_strike_difficulty_v1'),
        shortCheck: ${JSON.stringify(expectedShort)},
      })`);
      assert.equal(diffCheck.ariaChecked, 'true', `Expected ${diffId} radio aria-checked="true"`);
      assert.ok(diffCheck.stats.includes(expectedSnippet), `Expected difficulty-stats to include ${expectedSnippet}`);
      assert.equal(diffCheck.bodyDiff, diffId);
      assert.equal(diffCheck.storedDiff, diffId);
    }

    const petCheck = await cdp.evalJS(`({
      tucanDisabled: Boolean(document.querySelector('[data-testid="pet-btn-tucan"]')?.disabled),
      batricioExists: Boolean(document.querySelector('[data-testid="pet-btn-batricio"]')),
    })`);
    assert.equal(petCheck.tucanDisabled, true, 'Tucán must start locked before clearing the campaign');
    assert.equal(petCheck.batricioExists, true, 'Batricio button must exist in hangar');
    await cdp.clickSelector('[data-testid="pet-btn-batricio"]');
    await cdp.clickSelector('[data-start="true"]');

    await cdp.waitFor(
      `window.__dionaeaE2E.getState().status === 'playing' && document.body.dataset.state === 'playing'`,
      10000,
      'playing status after Iniciar Misión'
    );

    logStep('6. Verifying Live Gameplay, Canvas2D rendering, Controls, Combos & Fusion/Dual Abilities');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="hud-difficulty-badge"]')) && Boolean(document.querySelector('[data-testid="dual-ability-dock"]'))`,
      10000,
      'HUD badges during gameplay'
    );
    const hudDiffText = await cdp.evalJS(
      `document.querySelector('[data-testid="hud-difficulty-badge"]')?.textContent?.trim()`
    );
    assert.equal(hudDiffText, 'DIFÍCIL');

    const canvasMetrics = await cdp.evalJS(`window.__dionaeaE2E.getCanvasMetrics()`);
    assert.ok(canvasMetrics.width > 0 && canvasMetrics.height > 0, 'Canvas dimensions must be positive');
    assert.ok(canvasMetrics.nonDarkPixels > 100, `Expected non-blank Canvas2D render, got ${canvasMetrics.nonDarkPixels}`);
    assert.ok(canvasMetrics.sampledUniqueColors >= 5, 'Expected rich Canvas2D colors');

    // Real CDP keyboard movement + pointer drag
    const posBefore = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    await cdp.pressKey('ArrowDown', 'ArrowDown', 40, 140);
    await cdp.pressKey('KeyD', 'KeyD', 68, 120);
    const posAfterKey = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    assert.ok(
      posAfterKey.y !== posBefore.y || posAfterKey.x !== posBefore.x,
      'Expected keyboard movement to move player'
    );

    const canvasRect = await cdp.evalJS(`(() => {
      const r = document.querySelector('[data-testid="game-canvas"]').getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    })()`);
    await cdp.dragMouse(
      canvasRect.left + canvasRect.width * 0.2,
      canvasRect.top + canvasRect.height * 0.5,
      canvasRect.left + canvasRect.width * 0.25,
      canvasRect.top + canvasRect.height * 0.32
    );

    // Trigger Batricio Special via Spacebar
    await cdp.pressKey(' ', 'Space', 32, 30);
    const afterSpecial = await cdp.evalJS(`window.__dionaeaE2E.getHud()`);
    assert.ok(
      afterSpecial.specialCharge < 1 || afterSpecial.activeSpecialLabel === 'Ranitas Venenosas',
      'Expected Spacebar to activate Sapo Batricio special'
    );

    // Step simulation frames while aiming at live enemies via canvas pointer to build combo >= 2
    let comboSeen = false;
    for (let iter = 0; iter < 24; iter++) {
      const targetInfo = await cdp.evalJS(`(() => {
        const enemies = window.__dionaeaE2E.getEnemies();
        const metrics = window.__dionaeaE2E.getCanvasMetrics();
        const r = document.querySelector('[data-testid="game-canvas"]').getBoundingClientRect();
        if (enemies.length === 0) return null;
        const target = enemies[0];
        const scaleY = r.height / Math.max(1, metrics.logicalHeight);
        return {
          x: r.left + Math.min(r.width * 0.25, 220),
          y: r.top + Math.max(100, Math.min(r.height - 76, target.y * scaleY)),
        };
      })()`);
      if (targetInfo) {
        await cdp.send('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          x: targetInfo.x,
          y: targetInfo.y,
        });
        await cdp.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: targetInfo.x,
          y: targetInfo.y,
          button: 'left',
          clickCount: 1,
        });
        await cdp.evalJS(`window.__dionaeaE2E.stepFrames(25, 1/60, { keepAlive: true })`);
        await cdp.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: targetInfo.x,
          y: targetInfo.y,
          button: 'left',
          clickCount: 1,
        });
      } else {
        await cdp.evalJS(`window.__dionaeaE2E.stepFrames(25, 1/60, { keepAlive: true })`);
      }
      const pl = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
      if (pl.combo >= 2) {
        comboSeen = true;
        break;
      }
    }
    assert.equal(comboSeen, true, 'Expected real enemy kills to build combo >= 2');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="combo-gauge"]'))`,
      5000,
      'combo-gauge in HUD'
    );

    // Grant a real mutagen drop and step frames so player collects it genuinely
    await cdp.evalJS(`window.__dionaeaE2E.grantMutagenDrop('drosera')`);
    for (let i = 0; i < 6; i++) {
      await cdp.evalJS(`window.__dionaeaE2E.stepFrames(15, 1/60, { keepAlive: true })`);
      const p = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
      if (p.speciesLevels.drosera > 0) break;
    }
    const fusedPlayer = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    assert.ok(fusedPlayer.speciesLevels.drosera >= 1, 'Expected Drosera mutation level >= 1');
    assert.equal(fusedPlayer.secondarySpecies, 'drosera');

    await cdp.waitFor(
      `!document.querySelector('[data-testid="swap-ability-btn"]')?.disabled && !document.querySelector('[data-testid="secondary-skill-btn"]')?.disabled`,
      5000,
      'enabled swap and secondary buttons after 2nd evolution'
    );

    // Fire Secondary [E] and Swap [Q] via real CDP key events
    await cdp.pressKey('e', 'KeyE', 69, 30);
    await cdp.evalJS(`window.__dionaeaE2E.stepFrames(4, 1/60, { keepAlive: true })`);
    const afterSec = await cdp.evalJS(`window.__dionaeaE2E.getHud()`);
    assert.ok(afterSec.secondaryCharge < 1, 'Expected KeyE to fire secondary ability');

    await cdp.pressKey('q', 'KeyQ', 81, 30);
    await cdp.evalJS(`window.__dionaeaE2E.stepFrames(2, 1/60, { keepAlive: true })`);
    const afterSwap = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    assert.equal(afterSwap.primarySpecies, 'drosera', 'Expected KeyQ to swap Drosera into primary');
    assert.equal(afterSwap.secondarySpecies, 'dionaea', 'Expected KeyQ to swap Dionaea into secondary');

    // Swap back so Dionaea straight thorns are primary for boss alignment
    await cdp.pressKey('q', 'KeyQ', 81, 30);
    await cdp.evalJS(`window.__dionaeaE2E.stepFrames(2, 1/60, { keepAlive: true })`);
    const afterSwapBack = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    assert.equal(afterSwapBack.primarySpecies, 'dionaea');
    assertZeroErrors('live combat & abilities');

    logStep('7. Progressing through Levels 1..5 Bosses, Portals & La Reina Nodriza Finale');
    const defeatActiveBoss = async (expectedLabel, isQueen = false) => {
      // Wait for boss to fly into arena
      for (let t = 0; t < 20; t++) {
        const b = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
        if (b.active && b.x <= b.targetX + 35) break;
        await cdp.evalJS(`window.__dionaeaE2E.stepFrames(15, 1/60, { keepAlive: true })`);
      }

      if (isQueen) {
        // Verify Phase 2 transition at <= 50% HP first
        const bInit = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
        assert.equal(bInit.isQueenBoss, true);
        await cdp.evalJS(`window.__dionaeaE2E.calibrateBossHp(${Math.floor(bInit.maxHp * 0.42)})`);
        await cdp.evalJS(`window.__dionaeaE2E.stepFrames(10, 1/60, { keepAlive: true, alignWithBoss: true })`);
        const bPhase2 = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
        assert.equal(bPhase2.phase, 2, 'Expected La Reina Nodriza to enter Phase 2 below 50% HP');
      }

      // Calibrate remaining HP to 15 so real player projectiles deliver the killing blow
      await cdp.evalJS(`window.__dionaeaE2E.calibrateBossHp(15)`);
      let killed = false;
      for (let t = 0; t < 45; t++) {
        let stepRes;
        if (t < 10) {
          stepRes = await cdp.evalJS(
            `window.__dionaeaE2E.stepFrames(15, 1/60, { keepAlive: true, alignWithBoss: true })`
          );
        } else {
          // Close distance via real canvas pointer if long-range vertical phase evades shots
          const aimPt = await cdp.evalJS(`(() => {
            const b = window.__dionaeaE2E.getBoss();
            const metrics = window.__dionaeaE2E.getCanvasMetrics();
            const r = document.querySelector('[data-testid="game-canvas"]').getBoundingClientRect();
            const scaleX = r.width / Math.max(1, metrics.logicalWidth);
            const scaleY = r.height / Math.max(1, metrics.logicalHeight);
            const lx = Math.max(120, Math.min(metrics.logicalWidth - 180, b.x - 160));
            const ly = Math.max(115, Math.min(metrics.logicalHeight - 80, b.y));
            return { x: r.left + lx * scaleX, y: r.top + ly * scaleY };
          })()`);
          await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: aimPt.x, y: aimPt.y });
          await cdp.send('Input.dispatchMouseEvent', {
            type: 'mousePressed',
            x: aimPt.x,
            y: aimPt.y,
            button: 'left',
            clickCount: 1,
          });
          stepRes = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(15, 1/60, { keepAlive: true })`);
          await cdp.send('Input.dispatchMouseEvent', {
            type: 'mouseReleased',
            x: aimPt.x,
            y: aimPt.y,
            button: 'left',
            clickCount: 1,
          });
        }
        if (stepRes.bossDyingTimer > 0 || !stepRes.bossActive || stepRes.portal || stepRes.status !== 'playing') {
          killed = true;
          break;
        }
      }
      assert.equal(killed, true, `Expected real player shots to defeat ${expectedLabel}`);
    };

    for (const level of [1, 2, 3, 4, 5]) {
      console.log(`[E2E]   -> Level ${level}/5`);
      // Advance waves naturally until mini-boss or level boss appears
      for (let guard = 0; guard < 12; guard++) {
        const st = await cdp.evalJS(`window.__dionaeaE2E.getState()`);
        if (st.bossActive) {
          const b = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
          if (b.isMiniBoss) {
            await defeatActiveBoss(`Level ${level} Mini-Boss`, false);
            // Step through mini-boss dying timer until miniBossDefeatedForLevel
            for (let d = 0; d < 10; d++) {
              const s2 = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(10, 1/60, { keepAlive: true })`);
              if (!s2.bossActive) break;
            }
          } else {
            break;
          }
        }
        await cdp.evalJS(`window.__dionaeaE2E.advanceCurrentWave()`);
      }

      const bossInfo = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
      assert.equal(bossInfo.active, true, `Expected Level ${level} final boss active`);
      assert.equal(bossInfo.isMiniBoss, false, `Expected final boss (not mini-boss) on Level ${level}`);
      assert.equal(bossInfo.level, level);

      await defeatActiveBoss(`Level ${level} Boss`, false);

      // Observe genuine portal phases: forming -> entering -> closing
      const observedPhases = new Set();
      let queenPortalSeen = false;
      for (let pStep = 0; pStep < 45; pStep++) {
        const stepRes = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(12, 1/60, { keepAlive: true })`);
        if (stepRes.portal?.phase) {
          observedPhases.add(stepRes.portal.phase);
          if (level === 5 && stepRes.portal.label === 'PORTAL · LA REINA NODRIZA') {
            queenPortalSeen = true;
          }
        }
        if (level < 5 && stepRes.status === 'level_clear') break;
        if (level === 5 && (await cdp.evalJS(`window.__dionaeaE2E.getState().queenArenaActive`))) break;
      }

      assert.ok(observedPhases.has('forming'), `Level ${level}: expected portal 'forming' phase`);
      assert.ok(observedPhases.has('entering'), `Level ${level}: expected portal 'entering' phase`);
      assert.ok(observedPhases.has('closing'), `Level ${level}: expected portal 'closing' phase`);

      if (level < 5) {
        await cdp.waitFor(
          `Boolean(document.querySelector('[role="dialog"][aria-label="Nivel ${level} completado"]'))`,
          8000,
          `Level ${level} level_clear dialog`
        );
        await cdp.clickSelector('[data-continue="true"]');
        await cdp.waitFor(
          `window.__dionaeaE2E.getState().status === 'playing' && window.__dionaeaE2E.getState().levelIndex === ${level + 1}`,
          8000,
          `transition to Level ${level + 1}`
        );
        const exitPortal = await cdp.evalJS(`window.__dionaeaE2E.getPortal()`);
        assert.equal(exitPortal?.phase, 'exiting', `Expected exiting portal on Level ${level + 1}`);
        // Step through exiting portal
        for (let e = 0; e < 15; e++) {
          const sr = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(10, 1/60, { keepAlive: true })`);
          if (!sr.portal) break;
        }
      } else {
        assert.equal(queenPortalSeen, true, 'Expected PORTAL · LA REINA NODRIZA after Level 5 boss');
        const queenArenaState = await cdp.evalJS(`window.__dionaeaE2E.getState()`);
        assert.equal(queenArenaState.queenArenaActive, true);
        const qExit = await cdp.evalJS(`window.__dionaeaE2E.getPortal()`);
        assert.equal(qExit?.phase, 'exiting');
        assert.equal(qExit?.textureTarget, 'queen_mothership');

        // Step through Queen exiting portal until La Reina Nodriza spawns
        for (let e = 0; e < 25; e++) {
          const sr = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(10, 1/60, { keepAlive: true })`);
          const b = await cdp.evalJS(`window.__dionaeaE2E.getBoss()`);
          if (!sr.portal && b.active && b.isQueenBoss) break;
        }

        await cdp.waitFor(
          `document.body.innerText.includes('FINAL · REINA NODRIZA') && document.body.innerText.includes('LA REINA NODRIZA')`,
          8000,
          'Queen Mothership HUD labels'
        );

        await defeatActiveBoss('LA REINA NODRIZA', true);
        // Step through Queen dyingTimer to victory
        for (let d = 0; d < 15; d++) {
          const sr = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(10, 1/60, { keepAlive: true })`);
          if (sr.status === 'victory') break;
        }
      }
    }

    logStep('8. Verifying Victory Modal, Tucán Unlock & Score Submission (POST 201)');
    await cdp.waitFor(
      `Boolean(document.querySelector('[role="dialog"][aria-label="Victoria"]')) && Boolean(document.querySelector('[data-testid="queen-mothership-victory"]'))`,
      10000,
      'Victoria modal and queen-mothership-victory banner'
    );

    const postCountAfterVictory = await (async () => {
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline) {
        const posts = sameOriginResponses.filter(
          (r) => r.method === 'POST' && r.url.includes('/api/games/dionaea-strike/scores')
        );
        if (posts.length >= 1) return posts;
        await sleep(100);
      }
      return [];
    })();
    assert.ok(
      postCountAfterVictory.length >= 1 && postCountAfterVictory[0].status === 201,
      `Expected POST /api/games/dionaea-strike/scores 201 on victory, got ${JSON.stringify(postCountAfterVictory)}`
    );

    const playerVictory = await cdp.evalJS(`window.__dionaeaE2E.getPlayer()`);
    assert.equal(playerVictory.unlockedPets.includes('tucan'), true, 'Expected tucan to unlock on victory');

    // Click Equipar inside victory modal
    await cdp.clickSelector('[data-testid="queen-mothership-victory"] button');
    await cdp.waitFor(
      `window.__dionaeaE2E.getPlayer().petId === 'tucan'`,
      5000,
      'equipping Tucán Tucumano from victory modal'
    );
    const equipText = await cdp.evalJS(
      `document.querySelector('[data-testid="queen-mothership-victory"] button')?.textContent?.trim()`
    );
    assert.equal(equipText, 'Equipado');

    // Return to Title Menu to start Run 2 with Tucán + Easy difficulty
    await cdp.clickButtonByText('[role="dialog"][aria-label="Victoria"]', 'Menú Principal');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="title-screen-container"]'))`,
      8000,
      'title screen before Run 2'
    );

    logStep('9. Verifying Second Run with Tucán Tucumano + Easy Difficulty & Tormenta de las Yungas');
    const tucanUnlockedOnTitle = await cdp.evalJS(
      `!document.querySelector('[data-testid="pet-btn-tucan"]')?.disabled`
    );
    assert.equal(tucanUnlockedOnTitle, true, 'Expected pet-btn-tucan to be enabled in hangar after victory');
    await cdp.clickSelector('[data-testid="pet-btn-tucan"]');
    await cdp.clickSelector('[data-testid="difficulty-btn-easy"]');
    await cdp.clickSelector('[data-start="true"]');

    await cdp.waitFor(
      `window.__dionaeaE2E.getState().status === 'playing'`,
      8000,
      'Run 2 playing state'
    );
    const run2DiffBadge = await cdp.evalJS(
      `document.querySelector('[data-testid="hud-difficulty-badge"]')?.textContent?.trim()`
    );
    assert.equal(run2DiffBadge, 'FÁCIL');

    // Fire Tucán's Tormenta de las Yungas via real Spacebar
    await cdp.pressKey(' ', 'Space', 32, 30);
    const tucanSpecialHud = await cdp.evalJS(`window.__dionaeaE2E.getHud()`);
    assert.equal(tucanSpecialHud.petId, 'tucan');
    assert.equal(tucanSpecialHud.activeSpecialLabel, 'Yungas');

    // Step frames so Tucán special & feathers score points, then finish Run 2 naturally via real enemy collisions
    for (let i = 0; i < 6; i++) {
      await cdp.evalJS(`window.__dionaeaE2E.stepFrames(25, 1/60, { keepAlive: true })`);
    }
    // Now fly toward active mini-boss or incoming enemies from the right via real canvas pointer
    // so rightward auto-fire does not clear targets before natural collisions end Run 2.
    let run2Ended = false;
    let emptyStreak = 0;
    for (let i = 0; i < 240; i++) {
      const targetInfo = await cdp.evalJS(`(() => {
        const st = window.__dionaeaE2E.getState();
        if (st.status === 'gameover') return { done: true, status: st.status };
        if (st.status !== 'playing') return { done: false, unexpectedStatus: st.status };
        const player = window.__dionaeaE2E.getPlayer();
        const boss = window.__dionaeaE2E.getBoss();
        const enemies = window.__dionaeaE2E.getEnemies();
        const metrics = window.__dionaeaE2E.getCanvasMetrics();
        const r = document.querySelector('[data-testid="game-canvas"]').getBoundingClientRect();
        const scaleX = r.width / Math.max(1, metrics.logicalWidth);
        const scaleY = r.height / Math.max(1, metrics.logicalHeight);
        const target = boss.active && boss.dyingTimer <= 0 ? boss : enemies[0];
        const rightEdgeX = metrics.logicalWidth - 75;
        let logicalX;
        let logicalY;
        if (player.invulnTimer > 0) {
          logicalX = rightEdgeX;
          logicalY = target && target.y > metrics.logicalHeight * 0.5 ? 115 : metrics.logicalHeight - 80;
        } else {
          const approachX = target
            ? boss.active && boss.dyingTimer <= 0
              ? target.x + 12
              : target.x + 8
            : rightEdgeX;
          logicalX = Math.max(45, Math.min(rightEdgeX, approachX));
          logicalY = target
            ? Math.max(115, Math.min(metrics.logicalHeight - 80, target.y))
            : metrics.logicalHeight * 0.5;
        }
        return {
          done: false,
          waveIndex: st.waveIndex,
          bossActive: boss.active,
          enemiesCount: enemies.length,
          x: r.left + logicalX * scaleX,
          y: r.top + logicalY * scaleY,
        };
      })()`);
      if (targetInfo.done) {
        run2Ended = true;
        break;
      }
      assert.equal(
        targetInfo.unexpectedStatus,
        undefined,
        `Unexpected Run 2 status before gameover: ${targetInfo.unexpectedStatus}`
      );
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: targetInfo.x,
        y: targetInfo.y,
      });
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: targetInfo.x,
        y: targetInfo.y,
        button: 'left',
        clickCount: 1,
      });
      const stepRes = await cdp.evalJS(`window.__dionaeaE2E.stepFrames(15, 1/60, { keepAlive: false })`);
      await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: targetInfo.x,
        y: targetInfo.y,
        button: 'left',
        clickCount: 1,
      });
      if (stepRes.status === 'gameover') {
        run2Ended = true;
        break;
      }
      if (!targetInfo.bossActive && targetInfo.enemiesCount === 0) {
        emptyStreak++;
        if (emptyStreak >= 4 && targetInfo.waveIndex < 2) {
          await cdp.evalJS(`window.__dionaeaE2E.advanceCurrentWave()`);
          emptyStreak = 0;
        }
      } else {
        emptyStreak = 0;
      }
    }
    assert.equal(run2Ended, true, 'Expected Run 2 to conclude naturally with gameover');

    await cdp.waitFor(
      `Boolean(document.querySelector('[role="dialog"][aria-label="Fin de la partida"]'))`,
      8000,
      'Run 2 gameover modal'
    );

    const postCountAfterRun2 = await (async () => {
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline) {
        const posts = sameOriginResponses.filter(
          (r) => r.method === 'POST' && r.url.includes('/api/games/dionaea-strike/scores')
        );
        if (posts.length >= 2) return posts;
        await sleep(100);
      }
      return [];
    })();
    assert.ok(
      postCountAfterRun2.length >= 2 && postCountAfterRun2[1].status === 201,
      `Expected second POST /api/games/dionaea-strike/scores 201, got ${JSON.stringify(postCountAfterRun2)}`
    );

    logStep('10. Verifying HighScoreModal (Top Global + Récord Local + Difficulty Badges + Refresh)');
    await cdp.clickButtonByText('[role="dialog"][aria-label="Fin de la partida"]', 'Menú Principal');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="open-records-btn"]'))`,
      8000,
      'open-records-btn on Title screen'
    );
    await cdp.clickSelector('[data-testid="open-records-btn"]');
    await cdp.waitFor(
      `Boolean(document.querySelector('[data-testid="highscores-modal"]')) && Boolean(document.querySelector('[data-testid="global-leaderboard-list"]')) && !document.querySelector('[data-testid="refresh-global-scores-btn"]')?.disabled`,
      8000,
      'highscores-modal with refreshed global-leaderboard-list'
    );

    const modalCheck = await cdp.evalJS(`(() => {
      const globalSec = document.querySelector('[data-testid="global-leaderboard-section"]');
      const localSec = document.querySelector('[data-testid="local-records-section"]');
      const globalList = document.querySelector('[data-testid="global-leaderboard-list"]');
      const localList = document.querySelector('[data-testid="records-leaderboard-list"]');
      const globalBadges = globalSec ? Array.from(globalSec.querySelectorAll('[data-testid="difficulty-badge"]')).map((el) => el.textContent.trim()) : [];
      const localBadges = localSec ? Array.from(localSec.querySelectorAll('[data-testid="difficulty-badge"]')).map((el) => el.textContent.trim()) : [];
      return {
        hasGlobalSection: Boolean(globalSec),
        hasLocalSection: Boolean(localSec),
        globalText: globalList?.textContent || '',
        localText: localList?.textContent || '',
        globalBadges,
        localBadges,
      };
    })()`);

    assert.equal(modalCheck.hasGlobalSection, true);
    assert.equal(modalCheck.hasLocalSection, true);
    assert.ok(modalCheck.globalText.includes(E2E_ADMIN_NAME), 'Expected player name in Top Global');
    assert.ok(modalCheck.globalText.includes('Tucán Tucumano'), 'Expected Tucán Tucumano in Top Global');
    assert.ok(modalCheck.globalBadges.includes('Difícil'), 'Expected Difícil badge in Top Global');
    assert.ok(modalCheck.globalBadges.includes('Fácil'), 'Expected Fácil badge in Top Global');
    assert.ok(modalCheck.localBadges.length >= 1, 'Expected difficulty badges in Récord Local');

    const getScoresCountBefore = sameOriginResponses.filter(
      (r) => r.method === 'GET' && r.url.includes('/api/games/dionaea-strike/scores')
    ).length;
    await cdp.clickSelector('[data-testid="refresh-global-scores-btn"]');
    await cdp.waitFor(
      `!document.querySelector('[data-testid="refresh-global-scores-btn"]')?.disabled`,
      8000,
      'refresh-global-scores-btn completion'
    );
    const getScoresCountAfter = sameOriginResponses.filter(
      (r) => r.method === 'GET' && r.url.includes('/api/games/dionaea-strike/scores')
    ).length;
    assert.ok(
      getScoresCountAfter > getScoresCountBefore,
      'Expected Actualizar button to trigger GET /api/games/dionaea-strike/scores'
    );

    assertZeroErrors('HighScoreModal & final verification');

    const audioLoads = sameOriginResponses.filter((r) => r.url.includes('/assets/audio/') && r.status < 400);
    const webpLoads = sameOriginResponses.filter((r) => r.url.includes('.webp') && r.status < 400);
    assert.ok(webpLoads.length >= 1, 'Expected .webp game assets to load cleanly');
    console.log(
      `\n[E2E] SUCCESS: Full Dionaea Strike headless verification passed!\n` +
        `  - Same-origin responses checked: ${sameOriginResponses.length} (0 errors)\n` +
        `  - Audio responses <400: ${audioLoads.length}, WebP responses <400: ${webpLoads.length}\n` +
        `  - POST /api/games/dionaea-strike/scores (201): ${postCountAfterRun2.length}\n` +
        `  - Runtime/Console/Log errors: 0`
    );
  } finally {
    await cleanup();
  }
}

main().catch((err) => {
  console.error('\n[E2E] FAILED:', err);
  process.exit(1);
});
