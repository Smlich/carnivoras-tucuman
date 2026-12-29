import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { parseEnvironment } from '../src/config/env.js';
import { startTestServer } from './helpers/http.js';

const productionEnv = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/carnivoras_tucuman',
  corsOrigins: ['https://carnivorastucuman.com'],
};

test('expone si OAuth está habilitado sin revelar configuración privada', async (context) => {
  const origin = await startTestServer(createApp(), context);
  const statusResponse = await fetch(`${origin}/api/auth/status`);
  assert.equal(statusResponse.status, 200);
  assert.equal(statusResponse.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await statusResponse.json(), { enabled: false, providers: [] });

  const signInResponse = await fetch(`${origin}/api/auth/sign-in/social`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'google' }),
  });
  assert.equal(signInResponse.status, 503);
  assert.deepEqual(await signInResponse.json(), {
    error: {
      code: 'AUTH_NOT_CONFIGURED',
      message: 'El inicio de sesión estará disponible cuando se configure MongoDB y al menos un proveedor social.',
    },
  });
});

test('informa estado degradado en desarrollo y 503 en producción cuando MongoDB no está conectado', async (context) => {
  const devOrigin = await startTestServer(createApp({ env: { NODE_ENV: 'development', corsOrigins: [] } }), context);
  const devHealth = await fetch(`${devOrigin}/api/health`);
  const devBody = await devHealth.json();

  assert.equal(devHealth.status, 200);
  assert.equal(devHealth.headers.get('cache-control'), 'no-store');
  assert.equal(devBody.data.status, 'degraded');
  assert.equal(devBody.data.database, 'not-configured');
  assert.equal(devBody.data.catalogMode, 'demo-catalog');

  const prodOrigin = await startTestServer(createApp({ env: productionEnv }), context);
  const prodHealth = await fetch(`${prodOrigin}/api/health`);
  const prodBody = await prodHealth.json();

  assert.equal(prodHealth.status, 503);
  assert.equal(prodBody.data.status, 'unavailable');
  assert.equal(prodBody.data.database, 'disconnected');
  assert.equal(prodBody.data.catalogMode, 'unavailable');
});

test('en producción nunca vuelve a precios demo si MongoDB no está conectado', async (context) => {
  const origin = await startTestServer(createApp({ env: productionEnv }), context);

  for (const path of ['/api/products', '/api/products/venus-pequena']) {
    const response = await fetch(`${origin}${path}`);
    const body = await response.json();

    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get('cache-control'), 'no-store', path);
    assert.equal(body.error.code, 'DATABASE_UNAVAILABLE', path);
  }
});

test('rechaza slugs inválidos con error de validación', async (context) => {
  const origin = await startTestServer(createApp(), context);
  const response = await fetch(`${origin}/api/products/slug_invalido!`);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('limita peticiones repetidas con estado 429 y cabecera Retry-After', async (context) => {
  const origin = await startTestServer(createApp({ rateLimits: { productsMax: 2 } }), context);

  assert.equal((await fetch(`${origin}/api/products`)).status, 200);
  assert.equal((await fetch(`${origin}/api/products`)).status, 200);

  const limited = await fetch(`${origin}/api/products`);
  const body = await limited.json();

  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);
  assert.equal(body.error.code, 'RATE_LIMIT_EXCEEDED');
});

test('envía cabeceras CSP explícitas y respeta orígenes permitidos de CORS', async (context) => {
  const origin = await startTestServer(createApp({ env: productionEnv }), context);

  const allowedResponse = await fetch(`${origin}/api/auth/status`, {
    headers: { Origin: 'https://carnivorastucuman.com' },
  });
  const csp = allowedResponse.headers.get('content-security-policy') || '';

  assert.equal(allowedResponse.headers.get('access-control-allow-origin'), 'https://carnivorastucuman.com');
  assert.match(csp, /frame-src 'self'/);
  assert.match(csp, /lh3\.googleusercontent\.com/);

  const disallowedResponse = await fetch(`${origin}/api/auth/status`, {
    headers: { Origin: 'https://sitio-externo.example' },
  });
  assert.equal(disallowedResponse.headers.get('access-control-allow-origin'), null);
});

test('redirige secciones HTML y entrega 404 HTML o JSON según la ruta en producción', async (context) => {
  const origin = await startTestServer(createApp({ env: productionEnv }), context);

  for (const page of ['catalogo', 'vivero', 'cuidados', 'juegos', 'contacto', 'admin', 'privacidad', 'terminos', 'devoluciones']) {
    const redirectResponse = await fetch(`${origin}/${page}`, { redirect: 'manual' });
    assert.equal(redirectResponse.status, 301);
    assert.equal(redirectResponse.headers.get('location'), `/${page}.html`);

    const trailingResponse = await fetch(`${origin}/${page}/`, { redirect: 'manual' });
    assert.equal(trailingResponse.status, 301);
    assert.equal(trailingResponse.headers.get('location'), `/${page}.html`);
  }

  const htmlNotFound = await fetch(`${origin}/pagina-que-no-existe`, {
    headers: { Accept: 'text/html' },
  });
  assert.equal(htmlNotFound.status, 404);
  assert.match(htmlNotFound.headers.get('content-type') || '', /text\/html/);
  assert.match(await htmlNotFound.text(), /No encontramos esa página/);

  const apiNotFound = await fetch(`${origin}/api/ruta-inexistente`, {
    headers: { Accept: 'text/html, application/json' },
  });
  assert.equal(apiNotFound.status, 404);
  assert.equal((await apiNotFound.json()).error.code, 'ROUTE_NOT_FOUND');
});

test('POST /api/orders recalcula precios en el servidor y aplica rate limit', async (context) => {
  const origin = await startTestServer(createApp({ rateLimits: { ordersMax: 2 } }), context);

  const created = await fetch(`${origin}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Lucía',
      items: [{ id: 'venus-pequena', name: 'Falso', price: 1, quantity: 2 }],
    }),
  });
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  assert.equal(createdBody.data.items[0].name, 'Venus atrapamoscas pequeña');
  assert.equal(createdBody.data.items[0].price, 6000);
  assert.equal(createdBody.data.totalARS, 12000);

  const invalid = await fetch(`${origin}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Lucía',
      items: [{ id: 'no-existe', name: 'X', price: 100, quantity: 1 }],
    }),
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'INVALID_ORDER_ITEM');

  const limited = await fetch(`${origin}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Lucía',
      items: [{ id: 'venus-pequena', name: 'X', price: 6000, quantity: 1 }],
    }),
  });
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error.code, 'RATE_LIMIT_EXCEEDED');
});

test('Express expone /api/assistant/status y /api/assistant/care con Gemini mockeado', async (context) => {
  const aiEnv = { ...productionEnv, GEMINI_API_KEY: 'AIzaSyExpressMockKey12345' };
  const origin = await startTestServer(createApp({
    env: aiEnv,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                severity: 'atencion',
                summary: 'Revisá la calidad del agua.',
                possibleCauses: ['Sales minerales'],
                steps: ['Usá agua destilada.'],
                avoid: ['No uses agua de red'],
                tucumanTip: 'En Tucumán cuidá el calor extremo.',
                recommendedProductIds: [],
              }),
            }],
          },
        }],
      }),
    }),
  }), context);

  const statusRes = await fetch(`${origin}/api/assistant/status`);
  assert.equal(statusRes.status, 200);
  assert.equal((await statusRes.json()).data.enabled, true);

  const careRes = await fetch(`${origin}/api/assistant/care`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'Mi Drosera perdió sus gotitas' }),
  });
  assert.equal(careRes.status, 200);
  assert.equal((await careRes.json()).data.severity, 'atencion');

  const unauthGameCfg = await fetch(`${origin}/api/games/dionaea-strike/config`);
  assert.equal(unauthGameCfg.status, 503);
  const unauthAdminCfg = await fetch(`${origin}/api/admin/games/dionaea-strike/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
    body: JSON.stringify({ gameTitle: 'Hack', player: {}, species: {}, enemies: {}, waves: [{}], bosses: [{}] }),
  });
  assert.equal(unauthAdminCfg.status, 503);
});

test('parseEnvironment conserva GEMINI_FALLBACK_MODELS y Express lo reenvía en failover de /api/assistant/care', async (context) => {
  const minimalParsed = parseEnvironment({
    NODE_ENV: 'test',
    GEMINI_FALLBACK_MODELS: 'gemini-3.1-flash-lite,gemini-2.5-flash-lite',
  });
  assert.equal(minimalParsed.GEMINI_FALLBACK_MODELS, 'gemini-3.1-flash-lite,gemini-2.5-flash-lite');

  const parsedEnv = parseEnvironment({
    NODE_ENV: 'test',
    GEMINI_API_KEY: 'AIzaSyExpressMockKey12345',
    GEMINI_MODEL: 'gemini-primary-test',
    GEMINI_FALLBACK_MODELS: 'gemini-3.1-flash-lite,gemini-2.5-flash-lite',
  });

  const requestedModels = [];
  const origin = await startTestServer(createApp({
    env: parsedEnv,
    fetchImpl: async (url) => {
      const modelSegment = String(url).split('/models/')[1] || String(url);
      requestedModels.push(modelSegment);
      if (modelSegment !== 'gemini-2.5-flash-lite:generateContent') {
        return {
          ok: false,
          status: 404,
          text: async () => 'model not found',
        };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  severity: 'leve',
                  summary: 'Respondió el modelo de respaldo configurado.',
                  possibleCauses: ['Falta de luz solar directa'],
                  steps: ['Sumá horas de sol gradualmente.'],
                  avoid: ['No fertilices la maceta'],
                  tucumanTip: 'En Tucumán evitá el sol fuerte del mediodía en verano.',
                  recommendedProductIds: [],
                }),
              }],
            },
          }],
        }),
      };
    },
  }), context);

  const careRes = await fetch(`${origin}/api/assistant/care`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'Mi Venus perdió color rojo en las trampas' }),
  });
  assert.equal(careRes.status, 200);
  assert.equal((await careRes.json()).data.severity, 'leve');
  assert.deepEqual(requestedModels, [
    'gemini-primary-test:generateContent',
    'gemini-3.1-flash-lite:generateContent',
    'gemini-2.5-flash-lite:generateContent',
  ]);
});
