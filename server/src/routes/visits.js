import { Router } from 'express';
import {
  ADMIN_COOKIE_NAME,
  parseCookies,
  verifyAdminToken,
} from '../auth/admin-session.js';
import { isDatabaseConnected } from '../config/database.js';
import { env } from '../config/env.js';
import { SiteMetric } from '../models/SiteMetric.js';
import {
  applyVisitIncrement,
  buildPublicVisitSummary,
  buildVisitCookie,
  createVisitorFingerprint,
  getArgentinaDateKey,
  hasActiveVisitCookie,
  isAutomatedVisit,
} from '../utils/visit-analytics.js';

const counterKey = 'visits';

function sendUnavailable(response) {
  return response.status(503).json({
    error: {
      code: 'COUNTER_UNAVAILABLE',
      message: 'El contador no está disponible temporalmente.',
    },
  });
}

function getClientIp(request) {
  const forwarded = request.get('x-forwarded-for') || '';
  return forwarded.split(',')[0].trim() || request.ip || '';
}

function hasActiveAdminCookie(request) {
  const secret = env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return false;
  const cookies = parseCookies(request.get('cookie') || '');
  return Boolean(verifyAdminToken(cookies[ADMIN_COOKIE_NAME], secret));
}

// Contador agregado de visitas reales: sin IP en claro, con ventana de sesión y filtro anti-bots.
export function createVisitsRouter() {
  const router = Router();

  router.use((request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/', async (request, response) => {
    if (!isDatabaseConnected()) return sendUnavailable(response);

    const document = await SiteMetric.findOne({ key: counterKey }).lean();
    return response.status(200).json(buildPublicVisitSummary(document, { counted: false }));
  });

  router.post('/', async (request, response) => {
    if (request.get('x-counter-request') !== '1') {
      return response.status(400).json({
        error: { code: 'INVALID_REQUEST', message: 'Solicitud de contador inválida.' },
      });
    }

    if (!isDatabaseConnected()) return sendUnavailable(response);

    const now = new Date();
    const userAgent = request.get('user-agent') || '';
    const isBot = isAutomatedVisit({
      userAgent,
      secPurpose: request.get('sec-purpose') || '',
      purpose: request.get('purpose') || '',
      xPurpose: request.get('x-purpose') || '',
    });

    if (isBot) {
      const existing = await SiteMetric.findOne({ key: counterKey }).lean();
      return response.status(200).json(buildPublicVisitSummary(existing, { now, counted: false, reason: 'bot' }));
    }

    if (hasActiveAdminCookie(request)) {
      const existing = await SiteMetric.findOne({ key: counterKey }).lean();
      return response.status(200).json(buildPublicVisitSummary(existing, { now, counted: false, reason: 'admin' }));
    }

    if (hasActiveVisitCookie(request.get('cookie') || '', now.getTime())) {
      const existing = await SiteMetric.findOne({ key: counterKey }).lean();
      return response.status(200).json(buildPublicVisitSummary(existing, { now, counted: false, reason: 'session-active' }));
    }

    const todayKey = getArgentinaDateKey(now);
    const fingerprint = createVisitorFingerprint({
      ip: getClientIp(request),
      userAgent,
      dateKey: todayKey,
      salt: env.ADMIN_SESSION_SECRET || env.USER_SESSION_SECRET || 'ct-visit-salt',
    });

    const existing = await SiteMetric.findOne({ key: counterKey }).lean();
    const applied = applyVisitIncrement(existing, { now, fingerprint });
    const https = request.secure || request.get('x-forwarded-proto') === 'https';

    if (!applied.counted) {
      response.append('Set-Cookie', buildVisitCookie({ dateKey: todayKey, timestampMs: now.getTime(), secure: https }));
      return response.status(200).json(buildPublicVisitSummary(applied.record, {
        now,
        counted: false,
        reason: applied.reason,
      }));
    }

    const updated = await SiteMetric.findOneAndUpdate(
      { key: counterKey },
      {
        $inc: { count: 1, [`daily.${todayKey}`]: 1 },
        $set: { recentVisitors: applied.record.recentVisitors },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).lean();

    response.append('Set-Cookie', buildVisitCookie({ dateKey: todayKey, timestampMs: now.getTime(), secure: https }));
    return response.status(200).json(buildPublicVisitSummary(updated, {
      now,
      counted: true,
      reason: 'counted',
    }));
  });

  return router;
}
