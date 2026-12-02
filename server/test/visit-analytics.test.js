import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyVisitIncrement,
  buildAdminVisitStats,
  buildPublicVisitSummary,
  buildVisitCookie,
  createVisitorFingerprint,
  getArgentinaDateKey,
  hasActiveVisitCookie,
  isAutomatedVisit,
  normalizeVisitRecord,
} from '../src/utils/visit-analytics.js';

test('getArgentinaDateKey usa el huso horario UTC-3 de Tucumán', () => {
  // 2026-12-02 01:30 UTC corresponde al 2026-12-01 22:30 en Argentina
  const lateNight = new Date('2026-12-02T01:30:00Z');
  assert.equal(getArgentinaDateKey(lateNight), '2026-12-01');
});

test('isAutomatedVisit filtra bots, prerenders y prefetches pero acepta navegadores reales', () => {
  assert.equal(isAutomatedVisit({ userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }), true);
  assert.equal(isAutomatedVisit({ userAgent: 'facebookexternalhit/1.1' }), true);
  assert.equal(isAutomatedVisit({ userAgent: 'WhatsApp/2.23.20.0 A' }), true);
  assert.equal(isAutomatedVisit({ userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Mobile Safari/537.36', secPurpose: 'prefetch' }), true);
  assert.equal(isAutomatedVisit({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1' }), false);
  assert.equal(isAutomatedVisit({ userAgent: 'undici' }), false);
});

test('cookie de visita valida la ventana de 30 minutos sin recontar', () => {
  const nowMs = Date.UTC(2026, 11, 2, 14, 0, 0);
  const cookieLine = buildVisitCookie({ dateKey: '2026-12-02', timestampMs: nowMs, secure: true });
  assert.match(cookieLine, /ct_visit_v1=2026-12-02\./);
  assert.match(cookieLine, /HttpOnly/);
  assert.match(cookieLine, /Secure/);

  const cookiePair = cookieLine.split(';')[0];
  assert.equal(hasActiveVisitCookie(cookiePair, nowMs + 5 * 60 * 1000), true);
  assert.equal(hasActiveVisitCookie(cookiePair, nowMs + 31 * 60 * 1000), false);
});

test('normalizeVisitRecord conserva el total legado y descarta datos vencidos o inválidos', () => {
  const now = new Date('2026-12-02T15:00:00Z');
  const normalized = normalizeVisitRecord({
    count: 142,
    daily: {
      '2026-12-02': 9,
      '2025-01-01': 99,
      invalido: 5,
    },
    recentVisitors: {
      abcdef1234567890: now.getTime() + 60_000,
      '1111222233334444': now.getTime() - 10_000,
    },
  }, now);

  assert.equal(normalized.count, 142);
  assert.deepEqual(normalized.daily, { '2026-12-02': 9 });
  assert.deepEqual(Object.keys(normalized.recentVisitors), ['abcdef1234567890']);
});

test('applyVisitIncrement deduplica huellas activas, incrementa día y arma resumen de 7 días', () => {
  const now = new Date('2026-12-02T15:00:00Z');
  const fingerprint = createVisitorFingerprint({
    ip: '190.10.20.30',
    userAgent: 'Mozilla/5.0 Chrome/131.0',
    dateKey: getArgentinaDateKey(now),
    salt: 'secret-salt',
  });
  assert.equal(typeof fingerprint, 'string');
  assert.equal(fingerprint.includes('190.10.20.30'), false);

  const first = applyVisitIncrement({ count: 10, daily: { '2026-12-01': 4 } }, { now, fingerprint });
  assert.equal(first.counted, true);
  assert.equal(first.record.count, 11);
  assert.equal(first.record.daily['2026-12-02'], 1);

  const second = applyVisitIncrement(first.record, {
    now: new Date(now.getTime() + 60_000),
    fingerprint,
  });
  assert.equal(second.counted, false);
  assert.equal(second.reason, 'recent-visit');
  assert.equal(second.record.count, 11);

  const publicSummary = buildPublicVisitSummary(first.record, { now, counted: true });
  assert.equal(publicSummary.count, 11);
  assert.equal(publicSummary.todayCount, 1);
  assert.equal(publicSummary.last7DaysCount, 5);

  const adminStats = buildAdminVisitStats(first.record, now);
  assert.equal(adminStats.visitsCount, 11);
  assert.equal(adminStats.visitsToday, 1);
  assert.equal(adminStats.visitsLast7Days, 5);
  assert.equal(adminStats.visitsDaily.length, 7);
  assert.equal(adminStats.visitsDaily[6].label, 'Hoy');
  assert.equal(adminStats.visitsDaily[6].count, 1);
});
