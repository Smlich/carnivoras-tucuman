const STORAGE_KEY = 'carnivoras-tucuman:visit-session:v2';
const LEGACY_STORAGE_KEY = 'carnivoras-tucuman:visit-count:v1';
const COUNTER_SELECTOR = '[data-visit-counter]';
const VISIT_WINDOW_MS = 30 * 60 * 1000;
const COUNT_ANIMATION_MS = 420;

const numberFormatter = new Intl.NumberFormat('es-AR');

function formatCount(count) {
  return numberFormatter.format(count);
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readStoredState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number.isSafeInteger(parsed.count) && parsed.count >= 0) {
        return {
          count: parsed.count,
          todayCount: Number.isSafeInteger(parsed.todayCount) && parsed.todayCount >= 0 ? parsed.todayCount : 0,
          last7DaysCount: Number.isSafeInteger(parsed.last7DaysCount) && parsed.last7DaysCount >= 0 ? parsed.last7DaysCount : 0,
          lastCountedAt: Number.isFinite(parsed.lastCountedAt) ? parsed.lastCountedAt : 0,
          cachedAt: Number.isFinite(parsed.cachedAt) ? parsed.cachedAt : 0,
        };
      }
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }

  try {
    const legacy = JSON.parse(window.sessionStorage.getItem(LEGACY_STORAGE_KEY) || 'null');
    if (legacy && Number.isSafeInteger(legacy.count) && legacy.count >= 0) {
      return {
        count: legacy.count,
        todayCount: 0,
        last7DaysCount: 0,
        lastCountedAt: Date.now(),
        cachedAt: Date.now(),
      };
    }
  } catch {
    // Ignore legacy storage read errors.
  }

  return null;
}

function writeStoredState(nextState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Fallback to in-page display only.
  }
}

function hasRecentVisit(storedState, nowMs = Date.now()) {
  return Boolean(storedState?.lastCountedAt && (nowMs - storedState.lastCountedAt) < VISIT_WINDOW_MS);
}

function formatLiveCaption(summary) {
  if (Number.isSafeInteger(summary?.todayCount) && summary.todayCount > 0) {
    return `${formatCount(summary.todayCount)} hoy · visitas reales`;
  }
  return 'visitas reales del vivero';
}

function renderCounter(element, count, caption, state, { animate = false } = {}) {
  const valueEl = element.querySelector('[data-visit-count]');
  const noteEl = element.querySelector('[data-visit-caption]');

  if (state) {
    element.dataset.visitState = state;
  } else {
    delete element.dataset.visitState;
  }

  if (noteEl && caption) {
    noteEl.textContent = caption;
  }

  if (!valueEl) return;

  if (count === null || !Number.isSafeInteger(count) || count < 0) {
    valueEl.textContent = '—';
    return;
  }

  const prevTarget = Number(valueEl.dataset.targetCount);
  valueEl.dataset.targetCount = String(count);

  if (!animate || prefersReducedMotion() || count === 0 || prevTarget === count || typeof window.requestAnimationFrame !== 'function') {
    valueEl.textContent = formatCount(count);
    return;
  }

  const startValue = Number.isFinite(prevTarget) && prevTarget >= 0 && prevTarget < count
    ? prevTarget
    : Math.max(0, count - Math.min(28, Math.ceil(count * 0.12)));
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min(1, (now - startTime) / COUNT_ANIMATION_MS);
    const eased = 1 - ((1 - progress) ** 3);
    const currentValue = Math.round(startValue + (count - startValue) * eased);
    valueEl.textContent = formatCount(currentValue);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      valueEl.textContent = formatCount(count);
    }
  }

  window.requestAnimationFrame(step);
}

function resolveEndpoint(element) {
  const target = element || document.querySelector(COUNTER_SELECTOR);
  return target?.dataset?.visitEndpoint || '/api/visits';
}

async function fetchVisitSummary(endpoint, { register = false } = {}) {
  const response = await fetch(endpoint, {
    method: register ? 'POST' : 'GET',
    headers: register ? { 'X-Counter-Request': '1' } : undefined,
    cache: 'no-store',
    credentials: 'same-origin',
    priority: 'low',
  });
  if (!response.ok) {
    throw new Error('The shared visit counter is unavailable.');
  }
  const result = await response.json();
  if (!Number.isSafeInteger(result?.count) || result.count < 0) {
    throw new Error('The visit counter returned an invalid count.');
  }
  return result;
}

function isAutomatedClient() {
  return typeof navigator !== 'undefined' && navigator.webdriver === true;
}

function waitUntilPageVisible() {
  if (typeof document === 'undefined' || document.visibilityState === 'visible') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        document.removeEventListener('visibilitychange', handleVisibility);
        resolve();
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
  });
}

// Una sola consulta por carga de página, compartida por todos los contadores.
// El registro se dispara al cargar la pestaña visible sin esperar al footer;
// IntersectionObserver solo controla cuándo mostrar y animar el número.
let sharedLoad = null;
let sharedResult = null;
let lastSummary = null;
let hasAnimatedReveal = false;

async function loadSummary(endpoint = resolveEndpoint()) {
  const readOnlyClient = isAutomatedClient();
  if (!readOnlyClient) {
    await waitUntilPageVisible();
  }

  const freshStored = readStoredState();
  const shouldRegister = !readOnlyClient && !hasRecentVisit(freshStored);

  try {
    const summary = await fetchVisitSummary(endpoint, { register: shouldRegister });
    const nowMs = Date.now();
    const prevLastCounted = freshStored?.lastCountedAt || 0;
    const nextLastCounted = summary.counted || summary.reason === 'session-active' || summary.reason === 'recent-visit'
      ? Math.max(prevLastCounted, nowMs)
      : prevLastCounted;

    writeStoredState({
      count: summary.count,
      todayCount: summary.todayCount ?? 0,
      last7DaysCount: summary.last7DaysCount ?? 0,
      lastCountedAt: nextLastCounted,
      cachedAt: nowMs,
    });

    sharedResult = { summary, freshStored };
    return sharedResult;
  } catch {
    sharedResult = { summary: null, freshStored };
    return sharedResult;
  }
}

function ensureSharedLoad(element) {
  if (!sharedLoad) {
    sharedLoad = loadSummary(resolveEndpoint(element));
  }
  return sharedLoad;
}

async function syncCounter(element) {
  if (lastSummary && hasAnimatedReveal) {
    renderCounter(element, lastSummary.count, formatLiveCaption(lastSummary), 'live', { animate: false });
    return;
  }

  const stored = sharedResult ? sharedResult.freshStored : readStoredState();
  if (stored !== null) {
    renderCounter(element, stored.count, 'sincronizando visitas…', 'cached', { animate: false });
  }

  const { summary, freshStored } = await ensureSharedLoad(element);

  // Si React reemplazó el elemento mientras esperábamos, el nuevo se inicializa solo.
  if (!element.isConnected) return;

  if (summary) {
    const shouldAnimate = !hasAnimatedReveal;
    hasAnimatedReveal = true;
    lastSummary = summary;
    renderCounter(element, summary.count, formatLiveCaption(summary), 'live', { animate: shouldAnimate });
  } else if (freshStored !== null) {
    renderCounter(element, freshStored.count, 'último registro guardado', 'cached', { animate: false });
  } else {
    renderCounter(element, null, 'contador temporalmente no disponible', 'offline', { animate: false });
  }
}

function handleCrossTabStorage(event) {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try {
    const parsed = JSON.parse(event.newValue);
    if (!Number.isSafeInteger(parsed?.count) || parsed.count < 0) return;
    document.querySelectorAll(COUNTER_SELECTOR).forEach((element) => {
      renderCounter(element, parsed.count, formatLiveCaption(parsed), 'live', { animate: false });
    });
  } catch {
    // Ignore malformed cross-tab payloads.
  }
}

function scheduleAfterHydration(callback) {
  let rafId = null;
  let timerId = null;

  const afterLoad = () => {
    const run = () => {
      timerId = window.setTimeout(() => callback(), 60);
    };

    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(run);
    } else {
      run();
    }
  };

  if (document.readyState === 'complete') {
    afterLoad();
  } else {
    window.addEventListener('load', afterLoad, { once: true });
  }

  return () => {
    window.removeEventListener('load', afterLoad);
    if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    }
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  };
}

function scheduleIdleVisitRegistration(callback) {
  let idleId = null;
  let timerId = null;

  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(() => callback(), { timeout: 1500 });
    } else {
      timerId = window.setTimeout(() => callback(), 200);
    }
  };

  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
  }

  return () => {
    window.removeEventListener('load', schedule);
    if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId);
    }
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  };
}

function initializeCounter(element) {
  if (element.dataset.initialized) return;
  element.dataset.initialized = 'true';

  const stored = sharedResult ? sharedResult.freshStored : readStoredState();
  element.dataset.visitState = stored !== null ? 'cached' : 'idle';

  scheduleAfterHydration(() => {
    if (!element.isConnected) return;

    const latestStored = sharedResult ? sharedResult.freshStored : readStoredState();
    if (latestStored !== null) {
      renderCounter(element, latestStored.count, 'sincronizando visitas…', 'cached', { animate: false });
    }

    if (typeof IntersectionObserver !== 'function') {
      syncCounter(element);
      return;
    }

    const intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        intersectionObserver.unobserve(entry.target);
        intersectionObserver.disconnect();
        syncCounter(entry.target);
        break;
      }
    }, { rootMargin: '240px' });

    intersectionObserver.observe(element);
  });
}

function initializeCounters() {
  const counters = document.querySelectorAll(COUNTER_SELECTOR);
  counters.forEach(initializeCounter);
}

window.addEventListener('storage', handleCrossTabStorage);

const observer = new MutationObserver(initializeCounters);
observer.observe(document.documentElement, { childList: true, subtree: true });
initializeCounters();

// Registrar la visita apenas cargue la página en idle (cuando la pestaña sea visible), sin bloquear la ruta crítica.
scheduleIdleVisitRegistration(() => {
  ensureSharedLoad();
});
