import { createHash } from 'node:crypto';
import { parseCookies } from '../auth/admin-session.js';

export const VISIT_COOKIE_NAME = 'ct_visit_v1';
export const VISIT_SESSION_TTL_SECONDS = 30 * 60;
export const DAILY_RETENTION_DAYS = 30;
export const MAX_RECENT_FINGERPRINTS = 500;

const ARGENTINA_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SHORT_DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const BOT_UA_PATTERN = /(?:bot|crawl|spider|slurp|mediapartners|facebookexternalhit|facebot|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|slackbot|applebot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic-ai|oai-searchbot|ccbot|uptimerobot|pingdom|statuscake|headlesschrome|phantomjs|playwright|puppeteer|selenium|lighthouse|pagespeed|gtmetrix|curl\/|wget\/|python-requests|axios\/|postmanruntime|insomnia|go-http-client|scrapy)/i;
const AUTOMATED_PURPOSE_PATTERN = /(?:prefetch|prerender|preview)/i;

function shiftToArgentinaDate(now = new Date()) {
  const ms = now instanceof Date ? now.getTime() : Number(now);
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return new Date(safeMs - ARGENTINA_OFFSET_MS);
}

export function getArgentinaDateKey(now = new Date()) {
  return shiftToArgentinaDate(now).toISOString().slice(0, 10);
}

function getRecentDateKeys(now = new Date(), days = 7) {
  const baseMs = shiftToArgentinaDate(now).getTime();
  const keys = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    keys.push(new Date(baseMs - offset * DAY_MS).toISOString().slice(0, 10));
  }
  return keys;
}

function formatDayLabel(dateKey, todayKey) {
  if (dateKey === todayKey) return 'Hoy';
  const [year, month, day] = dateKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = SHORT_DAY_NAMES[utcDate.getUTCDay()] || '';
  return `${weekday} ${day}`;
}

export function isAutomatedVisit({ userAgent = '', secPurpose = '', purpose = '', xPurpose = '' } = {}) {
  const combinedPurpose = `${secPurpose} ${purpose} ${xPurpose}`.trim();
  if (combinedPurpose && AUTOMATED_PURPOSE_PATTERN.test(combinedPurpose)) {
    return true;
  }
  const ua = String(userAgent || '').trim();
  if (!ua) return false;
  return BOT_UA_PATTERN.test(ua);
}

export function parseVisitCookie(cookieHeader = '') {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[VISIT_COOKIE_NAME];
  if (!raw || typeof raw !== 'string') return null;

  const dotIndex = raw.indexOf('.');
  if (dotIndex <= 0) return null;

  const dateKey = raw.slice(0, dotIndex);
  const timestampMs = Number(raw.slice(dotIndex + 1));
  if (!DATE_KEY_PATTERN.test(dateKey) || !Number.isFinite(timestampMs) || timestampMs <= 0) {
    return null;
  }

  return { dateKey, timestampMs };
}

export function hasActiveVisitCookie(cookieHeader = '', nowMs = Date.now()) {
  const parsed = parseVisitCookie(cookieHeader);
  if (!parsed) return false;
  const ageMs = nowMs - parsed.timestampMs;
  return ageMs >= 0 && ageMs < VISIT_SESSION_TTL_SECONDS * 1000;
}

export function buildVisitCookie({ dateKey = getArgentinaDateKey(), timestampMs = Date.now(), secure = false } = {}) {
  const safeDateKey = DATE_KEY_PATTERN.test(dateKey) ? dateKey : getArgentinaDateKey();
  const safeTimestamp = Number.isFinite(timestampMs) ? Math.floor(timestampMs) : Date.now();
  const parts = [
    `${VISIT_COOKIE_NAME}=${safeDateKey}.${safeTimestamp}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${VISIT_SESSION_TTL_SECONDS}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function createVisitorFingerprint({ ip = '', userAgent = '', dateKey = getArgentinaDateKey(), salt = 'ct-visits' } = {}) {
  const cleanIp = String(ip || '').trim();
  if (!cleanIp || cleanIp === 'unknown') return null;

  return createHash('sha256')
    .update(`${salt}|${dateKey}|${cleanIp}|${String(userAgent || '').slice(0, 180)}`)
    .digest('hex')
    .slice(0, 16);
}

export function normalizeVisitRecord(raw, now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Date.now();
  const count = Number.isSafeInteger(raw?.count) && raw.count >= 0 ? raw.count : 0;

  const allowedKeys = new Set(getRecentDateKeys(now, DAILY_RETENTION_DAYS));
  const daily = {};
  if (raw?.daily && typeof raw.daily === 'object' && !Array.isArray(raw.daily)) {
    for (const [dateKey, value] of Object.entries(raw.daily)) {
      if (DATE_KEY_PATTERN.test(dateKey) && allowedKeys.has(dateKey) && Number.isSafeInteger(value) && value >= 0) {
        daily[dateKey] = value;
      }
    }
  }

  const recentVisitors = {};
  if (raw?.recentVisitors && typeof raw.recentVisitors === 'object' && !Array.isArray(raw.recentVisitors)) {
    const validEntries = Object.entries(raw.recentVisitors)
      .filter(([key, expiresAt]) => (
        typeof key === 'string'
        && /^[a-f0-9]{8,64}$/i.test(key)
        && Number.isFinite(expiresAt)
        && expiresAt > nowMs
      ))
      .sort((left, right) => right[1] - left[1])
      .slice(0, MAX_RECENT_FINGERPRINTS);

    for (const [key, expiresAt] of validEntries) {
      recentVisitors[key] = expiresAt;
    }
  }

  const updatedAt = typeof raw?.updatedAt === 'string' && raw.updatedAt.trim() ? raw.updatedAt : null;

  return {
    count,
    daily,
    recentVisitors,
    updatedAt,
  };
}

export function applyVisitIncrement(raw, { now = new Date(), fingerprint = null } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : Date.now();
  const record = normalizeVisitRecord(raw, now);

  if (fingerprint && Number.isFinite(record.recentVisitors[fingerprint]) && record.recentVisitors[fingerprint] > nowMs) {
    return {
      counted: false,
      reason: 'recent-visit',
      record,
    };
  }

  const todayKey = getArgentinaDateKey(now);
  const nextDaily = {
    ...record.daily,
    [todayKey]: (record.daily[todayKey] || 0) + 1,
  };

  const nextRecent = { ...record.recentVisitors };
  if (fingerprint) {
    nextRecent[fingerprint] = nowMs + VISIT_SESSION_TTL_SECONDS * 1000;
  }

  const prunedRecent = {};
  for (const [key, expiresAt] of Object.entries(nextRecent)
    .sort((left, right) => right[1] - left[1])
    .slice(0, MAX_RECENT_FINGERPRINTS)) {
    prunedRecent[key] = expiresAt;
  }

  return {
    counted: true,
    reason: 'counted',
    record: {
      count: record.count + 1,
      daily: nextDaily,
      recentVisitors: prunedRecent,
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}

export function buildPublicVisitSummary(raw, { now = new Date(), counted = false, reason = undefined } = {}) {
  const record = normalizeVisitRecord(raw, now);
  const todayDate = getArgentinaDateKey(now);
  const todayCount = record.daily[todayDate] || 0;
  const last7Keys = getRecentDateKeys(now, 7);
  const last7DaysCount = last7Keys.reduce((total, key) => total + (record.daily[key] || 0), 0);

  return {
    count: record.count,
    todayCount,
    last7DaysCount,
    todayDate,
    updatedAt: record.updatedAt,
    counted: Boolean(counted),
    ...(reason ? { reason } : {}),
  };
}

export function buildAdminVisitStats(raw, now = new Date()) {
  const record = normalizeVisitRecord(raw, now);
  const todayDate = getArgentinaDateKey(now);
  const last7Keys = getRecentDateKeys(now, 7);
  const visitsDaily = last7Keys.map((dateKey) => ({
    date: dateKey,
    label: formatDayLabel(dateKey, todayDate),
    count: record.daily[dateKey] || 0,
  }));

  const visitsToday = record.daily[todayDate] || 0;
  const visitsLast7Days = visitsDaily.reduce((total, item) => total + item.count, 0);

  return {
    visitsCount: record.count,
    visitsToday,
    visitsLast7Days,
    visitsDaily,
  };
}
