import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiHandler } from '../../netlify/functions/api.mjs';
import { createAdminToken, createUserToken, hashPasswordPbkdf2 } from '../src/auth/admin-session.js';
import { defaultAdminProducts } from '../../src/data/site-defaults.js';

const ORIGIN = 'https://test.local';
const ADMIN_SECRET = 'a'.repeat(40);

const testEnv = {
  ADMIN_EMAIL: 'admin@example.test',
  ADMIN_PASSWORD_HASH: 'hash-de-prueba',
  ADMIN_SESSION_SECRET: ADMIN_SECRET,
};

// Almacén en memoria con la misma semántica condicional (ETag) que Netlify Blobs.
function createFakeStore() {
  const data = new Map();
  let etagCounter = 0;
  const tick = () => new Promise((resolve) => setImmediate(resolve));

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
      return { data: structuredClone(entry.value), etag: entry.etag, metadata: entry.metadata || {} };
    },
    async setJSON(key, value, options = {}) {
      await tick();
      const existing = data.get(key);
      if (options.onlyIfNew && existing) return { modified: false };
      if (options.onlyIfMatch && existing?.etag !== options.onlyIfMatch) return { modified: false };
      etagCounter += 1;
      const etag = `etag-${etagCounter}`;
      data.set(key, { value: structuredClone(value), etag, metadata: options.metadata || {} });
      return { modified: true, etag };
    },
    async set(key, value, options = {}) {
      await tick();
      etagCounter += 1;
      data.set(key, { value, etag: `etag-${etagCounter}`, metadata: options.metadata || {} });
      return { modified: true };
    },
    async delete(key) {
      await tick();
      data.delete(key);
    },
  };
}

function setup(env = testEnv, rateLimits = {}, fetchImpl = globalThis.fetch) {
  const store = createFakeStore();
  const mediaStore = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => mediaStore,
    env: (name) => env[name],
    rateLimits,
    fetchImpl,
  });
  const call = (path, { method = 'GET', body, headers = {} } = {}) => handler(new Request(`${ORIGIN}${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  }));
  return { store, mediaStore, call };
}

function adminHeaders() {
  const token = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);
  return { cookie: `ct_admin_session=${encodeURIComponent(token)}`, 'x-admin-request': '1', origin: ORIGIN };
}

const validOrder = (name = 'Ana') => ({
  customerName: name,
  items: [{ id: 'venus-pequena', name: 'Venus atrapamoscas', price: 18500, quantity: 2 }],
});

const newProduct = (id) => ({
  id,
  name: `Planta ${id}`,
  species: 'Dionaea muscipula',
  description: 'Planta de prueba.',
  price: 1000,
  category: 'venus',
  categoryLabel: 'Venus',
  image: '/images/catalog/test.png',
  imageAlt: 'Foto de prueba',
  note: 'Nota de prueba',
});

test('GET /api/health informa el almacenamiento de Netlify Blobs', async () => {
  const { call } = setup();
  const response = await call('/api/health');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.database, 'netlify-blobs');
});

test('POST /api/orders crea y guarda un pedido usando precios del catálogo vigente', async () => {
  const { call, store } = setup();
  const response = await call('/api/orders', {
    method: 'POST',
    body: {
      customerName: 'Ana',
      items: [{ id: 'venus-pequena', name: 'Nombre manipulado', price: 1, quantity: 2 }],
    },
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.match(body.data.id, /^PED-/);
  assert.equal(body.data.items[0].name, 'Venus atrapamoscas pequeña');
  assert.equal(body.data.items[0].price, 6000);
  assert.equal(body.data.totalARS, 12000);
  assert.equal(store.data.get('orders').value.length, 1);

  const missingProduct = await call('/api/orders', {
    method: 'POST',
    body: { customerName: 'Ana', items: [{ id: 'planta-falsa', name: 'X', price: 100, quantity: 1 }] },
  });
  assert.equal(missingProduct.status, 400);
  assert.equal((await missingProduct.json()).error.code, 'INVALID_ORDER_ITEM');

  await call('/api/admin/products/venus-pequena', {
    method: 'PUT',
    body: { ...defaultAdminProducts.find((item) => item.id === 'venus-pequena'), stockStatus: 'unavailable' },
    headers: adminHeaders(),
  });
  const unavailable = await call('/api/orders', { method: 'POST', body: validOrder() });
  assert.equal(unavailable.status, 409);
  assert.equal((await unavailable.json()).error.code, 'PRODUCT_UNAVAILABLE');
});

test('POST /api/orders no pierde pedidos simultáneos', async () => {
  const { call, store } = setup();
  const responses = await Promise.all(
    Array.from({ length: 10 }, (_, index) => call('/api/orders', { method: 'POST', body: validOrder(`Cliente ${index}`) })),
  );

  assert.deepEqual(responses.map((response) => response.status), Array(10).fill(201));
  const stored = store.data.get('orders').value;
  assert.equal(stored.length, 10);
  assert.equal(new Set(stored.map((order) => order.id)).size, 10);
});

test('POST /api/orders rechaza otros orígenes y pedidos vacíos', async () => {
  const { call } = setup();

  const foreign = await call('/api/orders', {
    method: 'POST',
    body: validOrder(),
    headers: { origin: 'https://evil.example' },
  });
  assert.equal(foreign.status, 403);

  const empty = await call('/api/orders', { method: 'POST', body: { items: [] } });
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).error.code, 'VALIDATION_ERROR');
});

test('GET /api/admin/orders exige sesión de administrador', async () => {
  const { call } = setup();
  const response = await call('/api/admin/orders');
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, 'ADMIN_AUTH_REQUIRED');
});

test('el administrador actualiza el estado de un pedido y recibe 404 si no existe', async () => {
  const { call } = setup();
  const created = await (await call('/api/orders', { method: 'POST', body: validOrder() })).json();
  const id = created.data.id;

  const patched = await call(`/api/admin/orders/${id}`, {
    method: 'PATCH',
    body: { status: 'confirmado', adminNotes: 'Coordinado' },
    headers: adminHeaders(),
  });
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).data.status, 'confirmado');

  const listed = await (await call('/api/admin/orders', { headers: adminHeaders() })).json();
  assert.equal(listed.data[0].status, 'confirmado');

  const missingPatch = await call('/api/admin/orders/PED-NO-EXISTE', {
    method: 'PATCH',
    body: { status: 'entregado' },
    headers: adminHeaders(),
  });
  assert.equal(missingPatch.status, 404);

  const missingDelete = await call('/api/admin/orders/PED-NO-EXISTE', { method: 'DELETE', headers: adminHeaders() });
  assert.equal(missingDelete.status, 404);

  const deleted = await call(`/api/admin/orders/${id}`, { method: 'DELETE', headers: adminHeaders() });
  assert.equal(deleted.status, 200);
});

test('las mutaciones de administrador exigen la cabecera de seguridad', async () => {
  const { call } = setup();
  const headers = adminHeaders();
  delete headers['x-admin-request'];
  const response = await call('/api/admin/orders/PED-X', { method: 'DELETE', headers });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'MISSING_ADMIN_HEADER');
});

test('altas simultáneas de productos se conservan junto con los predeterminados', async () => {
  const { call, store } = setup();
  const responses = await Promise.all(
    ['planta-uno', 'planta-dos', 'planta-tres'].map((id) => call('/api/admin/products', {
      method: 'POST',
      body: newProduct(id),
      headers: adminHeaders(),
    })),
  );

  assert.deepEqual(responses.map((response) => response.status), [201, 201, 201]);
  const stored = store.data.get('catalog-products').value;
  assert.equal(stored.length, defaultAdminProducts.length + 3);

  const duplicate = await call('/api/admin/products', {
    method: 'POST',
    body: newProduct('planta-uno'),
    headers: adminHeaders(),
  });
  assert.equal(duplicate.status, 409);
});

test('POST /api/orders respeta límite de consultas por IP', async () => {
  const { call } = setup(testEnv, { ordersMax: 2 });
  const headers = { 'x-nf-client-connection-ip': '203.0.113.10' };

  assert.equal((await call('/api/orders', { method: 'POST', body: validOrder(), headers })).status, 201);
  assert.equal((await call('/api/orders', { method: 'POST', body: validOrder(), headers })).status, 201);

  const limited = await call('/api/orders', { method: 'POST', body: validOrder(), headers });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);
  assert.equal((await limited.json()).error.code, 'RATE_LIMIT_EXCEEDED');
});

test('POST /api/admin/auth/login bloquea temporalmente tras intentos fallidos repetidos', async () => {
  const envWithPass = {
    ...testEnv,
    ADMIN_PASSWORD_HASH: hashPasswordPbkdf2('ClaveCorrecta#2026'),
  };
  const { call } = setup(envWithPass, { loginMax: 2 });
  const headers = { 'x-admin-request': '1', origin: ORIGIN, 'x-nf-client-connection-ip': '203.0.113.20' };

  const bad = () => call('/api/admin/auth/login', {
    method: 'POST',
    body: { email: testEnv.ADMIN_EMAIL, password: 'incorrecta' },
    headers,
  });

  assert.equal((await bad()).status, 401);
  assert.equal((await bad()).status, 401);
  const locked = await bad();
  assert.equal(locked.status, 429);
  assert.ok(Number(locked.headers.get('retry-after')) >= 1);
  assert.equal((await locked.json()).error.code, 'TOO_MANY_LOGIN_ATTEMPTS');
});

test('PUT /api/admin/auth/account revoca sesiones previas y exige clave en Google-only sin password', async () => {
  const envWithPass = {
    ...testEnv,
    ADMIN_PASSWORD_HASH: hashPasswordPbkdf2('ClaveInicial#2026'),
  };
  const { call } = setup(envWithPass);
  const oldHeaders = adminHeaders();

  const wrongCurrent = await call('/api/admin/auth/account', {
    method: 'PUT',
    body: { email: testEnv.ADMIN_EMAIL, name: 'Admin', currentPassword: 'mala', newPassword: 'NuevaClave#2026' },
    headers: oldHeaders,
  });
  assert.equal(wrongCurrent.status, 401);

  const updated = await call('/api/admin/auth/account', {
    method: 'PUT',
    body: { email: testEnv.ADMIN_EMAIL, name: 'Admin', currentPassword: 'ClaveInicial#2026', newPassword: 'NuevaClave#2026' },
    headers: oldHeaders,
  });
  assert.equal(updated.status, 200);
  const setCookie = updated.headers.get('set-cookie') || '';
  const newCookie = setCookie.split(';')[0];

  const oldTokenRejected = await call('/api/admin/orders', { headers: { cookie: oldHeaders.cookie } });
  assert.equal(oldTokenRejected.status, 401);

  const newTokenAccepted = await call('/api/admin/orders', { headers: { cookie: newCookie } });
  assert.equal(newTokenAccepted.status, 200);

  const googleOnlyEnv = {
    ADMIN_EMAILS: 'googleadmin@example.test',
    ADMIN_SESSION_SECRET: ADMIN_SECRET,
    GOOGLE_CLIENT_ID: 'cid',
    GOOGLE_CLIENT_SECRET: 'csec',
  };
  const { call: callGoogle } = setup(googleOnlyEnv);
  const googleToken = createAdminToken({ email: 'googleadmin@example.test', name: 'GAdmin', method: 'google' }, ADMIN_SECRET);
  const googleHeaders = { cookie: `ct_admin_session=${encodeURIComponent(googleToken)}`, 'x-admin-request': '1', origin: ORIGIN };

  const missingNew = await callGoogle('/api/admin/auth/account', {
    method: 'PUT',
    body: { email: 'googleadmin@example.test', name: 'GAdmin' },
    headers: googleHeaders,
  });
  assert.equal(missingNew.status, 400);
  assert.equal((await missingNew.json()).error.code, 'NEW_PASSWORD_REQUIRED');

  const okSet = await callGoogle('/api/admin/auth/account', {
    method: 'PUT',
    body: { email: 'googleadmin@example.test', name: 'GAdmin', newPassword: 'NuevaClave#2026' },
    headers: googleHeaders,
  });
  assert.equal(okSet.status, 200);
});

test('GET /api/products valida parámetros y media subida se sirve desde Blobs', async () => {
  const { call } = setup();

  const badCategory = await call('/api/products?category=invalida');
  assert.equal(badCategory.status, 400);
  assert.equal((await badCategory.json()).error.code, 'VALIDATION_ERROR');

  const badPage = await call('/api/products?page=abc');
  assert.equal(badPage.status, 400);

  const forgedMedia = await call('/api/admin/media', {
    method: 'POST',
    body: { filename: 'falsa.png', contentType: 'image/png', dataBase64: Buffer.from('no-es-png-real-12345').toString('base64') },
    headers: adminHeaders(),
  });
  assert.equal(forgedMedia.status, 400);

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03]);
  const uploaded = await call('/api/admin/media', {
    method: 'POST',
    body: { filename: 'foto-test.png', contentType: 'image/png', dataBase64: validPng.toString('base64') },
    headers: adminHeaders(),
  });
  assert.equal(uploaded.status, 201);
  const uploadedBody = await uploaded.json();
  assert.match(uploadedBody.data.url, /^\/api\/media\/.+-foto-test\.png$/);

  const fetched = await call(uploadedBody.data.url);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await fetched.arrayBuffer()).equals(validPng), true);
});

test('POST /api/orders guarda notas del cliente y la limpieza borra medios huérfanos sin tocar compartidos', async () => {
  const { call, mediaStore } = setup();

  const notedOrder = await call('/api/orders', {
    method: 'POST',
    body: { ...validOrder('Sofía'), notes: 'Barrio Sur, por la tarde' },
  });
  assert.equal(notedOrder.status, 201);
  assert.equal((await notedOrder.json()).data.notes, 'Barrio Sur, por la tarde');

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03]);
  const uploadA = await (await call('/api/admin/media', {
    method: 'POST',
    body: { filename: 'sola.png', contentType: 'image/png', dataBase64: validPng.toString('base64') },
    headers: adminHeaders(),
  })).json();
  const uploadShared = await (await call('/api/admin/media', {
    method: 'POST',
    body: { filename: 'compartida.png', contentType: 'image/png', dataBase64: validPng.toString('base64') },
    headers: adminHeaders(),
  })).json();

  await call('/api/admin/products', {
    method: 'POST',
    body: { ...newProduct('prod-solo'), image: uploadA.data.url },
    headers: adminHeaders(),
  });
  await call('/api/admin/products', {
    method: 'POST',
    body: { ...newProduct('prod-compartido'), image: uploadShared.data.url },
    headers: adminHeaders(),
  });
  await call('/api/admin/gallery', {
    method: 'POST',
    body: {
      id: 'foto-compartida',
      src: uploadShared.data.url,
      label: 'Venus',
      title: 'Foto compartida',
      description: 'Descripción de prueba',
      alt: 'Alt de prueba',
    },
    headers: adminHeaders(),
  });

  await call('/api/admin/products/prod-solo', { method: 'DELETE', headers: adminHeaders() });
  assert.equal(mediaStore.data.has(uploadA.data.key), false);

  await call('/api/admin/products/prod-compartido', { method: 'DELETE', headers: adminHeaders() });
  assert.equal(mediaStore.data.has(uploadShared.data.key), true);

  await call('/api/admin/gallery/foto-compartida', { method: 'DELETE', headers: adminHeaders() });
  assert.equal(mediaStore.data.has(uploadShared.data.key), false);
});

test('endpoints de asistente Gemini validan origen, fotos, cuota diaria, admin auth y recomendaciones', async () => {
  const unconfigured = setup(testEnv);
  assert.equal((await (await unconfigured.call('/api/assistant/status')).json()).data.enabled, false);
  const notConfiguredCare = await unconfigured.call('/api/assistant/care', {
    method: 'POST',
    body: { question: '¿Qué agua uso?' },
  });
  assert.equal(notConfiguredCare.status, 503);

  let callMode = 'care';
  const mockGeminiFetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: callMode === 'care'
              ? JSON.stringify({
                severity: 'leve',
                summary: 'Usá agua de lluvia o destilada.',
                possibleCauses: ['Riego con agua dura'],
                steps: ['Cambiá al método de bandeja con agua destilada.'],
                avoid: ['No uses agua de canilla'],
                tucumanTip: 'Evitá sol directo entre 12 y 16 h.',
                recommendedProductIds: ['venus-pequena'],
              })
              : callMode === 'recommend'
                ? JSON.stringify({
                  intro: 'Te conviene empezar con Venus.',
                  recommendations: [
                    { productId: 'venus-pequena', reason: 'Ideal para empezar en Tucumán.', careSummary: 'Sol suave y bandeja.' },
                  ],
                  generalTip: 'Siempre agua de lluvia.',
                })
                : JSON.stringify({
                  suggestedTitle: 'Venus atrapamoscas juvenil',
                  description: 'Ejemplar sano en crecimiento.',
                  altText: 'Venus atrapamoscas con trampas abiertas.',
                  instagramCaption: 'Disponible #CarnivorasTucuman',
                  whatsappPitch: 'Tenemos Venus listas para retirar.',
                }),
          }],
        },
      }],
    }),
  });

  const aiEnv = { ...testEnv, GEMINI_API_KEY: 'AIzaSyTestKeyExample987654', GEMINI_DAILY_LIMIT: '3' };
  const { call } = setup(aiEnv, { assistantMax: 10 }, mockGeminiFetch);

  assert.equal((await (await call('/api/assistant/status')).json()).data.enabled, true);

  const foreignCare = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: '¿Qué hago con mi planta?' },
    headers: { origin: 'https://otro.example' },
  });
  assert.equal(foreignCare.status, 403);

  const forgedImageCare = await call('/api/assistant/care', {
    method: 'POST',
    body: {
      question: '¿Qué tiene mi planta?',
      image: { contentType: 'image/png', dataBase64: Buffer.from('falsa-imagen-123456').toString('base64') },
    },
  });
  assert.equal(forgedImageCare.status, 400);
  assert.equal((await forgedImageCare.json()).error.code, 'INVALID_MEDIA');

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03]);
  callMode = 'care';
  const okCare = await call('/api/assistant/care', {
    method: 'POST',
    body: {
      question: 'Tiene hojas viejas oscuras',
      species: 'Venus',
      image: { contentType: 'image/png', dataBase64: validPng.toString('base64') },
    },
  });
  assert.equal(okCare.status, 200);
  const okCareBody = await okCare.json();
  assert.equal(okCareBody.data.recommendedProducts[0].id, 'venus-pequena');

  callMode = 'recommend';
  const okRec = await call('/api/assistant/recommend', {
    method: 'POST',
    body: { query: 'Balcón con sol de mañana en Yerba Buena', budgetMaxARS: 10000 },
  });
  assert.equal(okRec.status, 200);
  assert.equal((await okRec.json()).data.recommendations[0].product.price, 6000);

  callMode = 'care';
  const thirdCall = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta número 3 del día' },
  });
  assert.equal(thirdCall.status, 200);

  const fourthLimited = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta 4 supera cuota diaria' },
  });
  assert.equal(fourthLimited.status, 429);
  assert.equal((await fourthLimited.json()).error.code, 'ASSISTANT_DAILY_LIMIT');

  assert.equal((await call('/api/admin/assistant/status')).status, 401);

  const uploaded = await (await call('/api/admin/media', {
    method: 'POST',
    body: { filename: 'venus-ai.png', contentType: 'image/png', dataBase64: validPng.toString('base64') },
    headers: adminHeaders(),
  })).json();

  callMode = 'admin';
  const adminStatus = await (await call('/api/admin/assistant/status', { headers: adminHeaders() })).json();
  assert.equal(adminStatus.data.usedToday, 3);
  assert.equal(adminStatus.data.dailyLimit, 3);

  const adminCopy = await call('/api/admin/assistant/copy', {
    method: 'POST',
    body: { target: 'product', name: 'Venus', imageUrl: uploaded.data.url },
    headers: adminHeaders(),
  });
  assert.equal(adminCopy.status, 200);
  assert.equal((await adminCopy.json()).data.suggestedTitle, 'Venus atrapamoscas juvenil');
});

test('Dionaea Strike restringe configuración a Admin y persiste puntajes de usuarios', async () => {
  const { call } = setup();

  assert.equal((await call('/api/games/dionaea-strike/config')).status, 401);
  assert.equal((await call('/api/games/dionaea-strike/scores', { method: 'POST', body: { score: 100 } })).status, 401);

  const playerToken = createUserToken({ id: 'u-1', email: 'cliente@example.com', name: 'Sofía' }, ADMIN_SECRET);
  const playerHeaders = { cookie: `ct_user_session=${encodeURIComponent(playerToken)}`, origin: ORIGIN };

  const playerTryAdminSave = await call('/api/admin/games/dionaea-strike/config', {
    method: 'PUT',
    body: {
      gameTitle: 'Hack',
      player: {},
      species: {},
      enemies: {},
      waves: [{}],
      bosses: [{}],
    },
    headers: { ...playerHeaders, 'x-admin-request': '1' },
  });
  assert.equal(playerTryAdminSave.status, 401);

  const sampleGameConfig = {
    gameTitle: 'DIONAEA STRIKE PRO',
    gameSubtitle: 'Balance Admin',
    player: { maxHp: 7 },
    species: { dionaea: { damage: 15 } },
    enemies: { drone: { hp: 20 } },
    waves: [{ level: 1 }],
    bosses: [{ name: 'Mosca Reina' }],
  };
  const adminSave = await call('/api/admin/games/dionaea-strike/config', {
    method: 'PUT',
    body: sampleGameConfig,
    headers: adminHeaders(),
  });
  assert.equal(adminSave.status, 200);

  const playerSessionRes = await call('/api/admin/auth/session', { headers: playerHeaders });
  assert.equal(playerSessionRes.status, 200);
  assert.equal((await playerSessionRes.json()).data.authenticated, false);

  const playerReadConfig = await call('/api/games/dionaea-strike/config', { headers: playerHeaders });
  assert.equal(playerReadConfig.status, 200);
  const playerReadBody = await playerReadConfig.json();
  assert.equal(playerReadBody.data.gameTitle, 'DIONAEA STRIKE PRO');
  assert.equal(playerReadBody.meta.isAdmin, false);

  // Admin autenticado vía Google (solo cookie ct_user_session) también recibe permisos Admin reales
  const googleAdminToken = createUserToken({
    id: 'adm-1',
    email: testEnv.ADMIN_EMAIL,
    name: 'Facundo Admin',
    provider: 'google',
    emailVerified: true,
  }, ADMIN_SECRET);
  const googleAdminHeaders = { cookie: `ct_user_session=${encodeURIComponent(googleAdminToken)}`, origin: ORIGIN };

  const googleAdminSessionRes = await call('/api/admin/auth/session', { headers: googleAdminHeaders });
  assert.equal(googleAdminSessionRes.status, 200);
  const googleAdminSessionBody = await googleAdminSessionRes.json();
  assert.equal(googleAdminSessionBody.data.authenticated, true);
  assert.equal(googleAdminSessionBody.data.user.email, testEnv.ADMIN_EMAIL);

  const googleAdminReadCfg = await call('/api/games/dionaea-strike/config', { headers: googleAdminHeaders });
  assert.equal(googleAdminReadCfg.status, 200);
  assert.equal((await googleAdminReadCfg.json()).meta.isAdmin, true);

  const googleAdminPutCfg = await call('/api/admin/games/dionaea-strike/config', {
    method: 'PUT',
    body: { ...sampleGameConfig, gameTitle: 'DIONAEA STRIKE GOOGLE ADMIN' },
    headers: { ...googleAdminHeaders, 'x-admin-request': '1' },
  });
  assert.equal(googleAdminPutCfg.status, 200);
  assert.equal((await googleAdminPutCfg.json()).data.gameTitle, 'DIONAEA STRIKE GOOGLE ADMIN');

  const scoreSave = await call('/api/games/dionaea-strike/scores', {
    method: 'POST',
    body: { score: 4500, highScore: 4500, maxCombo: 18, levelReached: 3, victory: false, petId: 'roy' },
    headers: playerHeaders,
  });
  assert.equal(scoreSave.status, 201);
  const scoreBody = await scoreSave.json();
  assert.equal(scoreBody.data.playerName, 'Sofía');
  assert.equal(scoreBody.data.score, 4500);

  const adminScores = await call('/api/admin/games/dionaea-strike/scores', { headers: adminHeaders() });
  assert.equal(adminScores.status, 200);
  assert.equal((await adminScores.json()).data.length, 1);
});

test('fallos >= 500 de Gemini reembolsan cuota, /scores aplica rate limit y /auth/status + /site-data incluyen estado', async () => {
  const failThenOkEnv = {
    ...testEnv,
    GEMINI_API_KEY: 'AIzaSyTestKeyExample987654',
    GEMINI_DAILY_LIMIT: '1',
    GOOGLE_CLIENT_ID: 'cid',
    GOOGLE_CLIENT_SECRET: 'csec',
  };

  let shouldFailUpstream = true;
  const mockFetch = async () => {
    if (shouldFailUpstream) {
      return { ok: false, status: 502, text: async () => 'upstream bad gateway' };
    }
    return {
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                intro: 'Te recomendamos empezar con Venus.',
                recommendations: [],
                generalTip: 'Usá agua de lluvia.',
              }),
            }],
          },
        }],
      }),
    };
  };

  const { call, store } = setup(failThenOkEnv, { assistantMax: 10, scoresMax: 2 }, mockFetch);

  const siteDataRes = await call('/api/site-data');
  assert.equal(siteDataRes.status, 200);
  assert.equal((await siteDataRes.json()).data.assistantEnabled, true);

  const failedRec = await call('/api/assistant/recommend', {
    method: 'POST',
    body: { query: 'Quiero una carnívora fácil' },
  });
  assert.equal(failedRec.status, 502);

  shouldFailUpstream = false;
  const okAfterRefund = await call('/api/assistant/recommend', {
    method: 'POST',
    body: { query: 'Quiero una carnívora fácil' },
  });
  assert.equal(okAfterRefund.status, 200);

  const quotaBlob = store.data.get('assistant-daily-quota')?.value || {};
  const todayBucket = Object.values(quotaBlob)[0];
  assert.equal(todayBucket.public, 1);

  const playerToken = createUserToken({ id: 'u-2', email: 'jugador@example.com', name: 'Lucas' }, ADMIN_SECRET);
  const playerHeaders = {
    cookie: `ct_user_session=${encodeURIComponent(playerToken)}`,
    origin: ORIGIN,
    'x-nf-client-connection-ip': '203.0.113.88',
  };

  const authStatusRes = await call('/api/auth/status', { headers: playerHeaders });
  assert.equal(authStatusRes.status, 200);
  const authStatusBody = await authStatusRes.json();
  assert.equal(authStatusBody.enabled, true);
  assert.equal(authStatusBody.session.user.email, 'jugador@example.com');

  assert.equal((await call('/api/games/dionaea-strike/scores', { method: 'POST', body: { score: 100 }, headers: playerHeaders })).status, 201);
  assert.equal((await call('/api/games/dionaea-strike/scores', { method: 'POST', body: { score: 200 }, headers: playerHeaders })).status, 201);
  const limitedScore = await call('/api/games/dionaea-strike/scores', { method: 'POST', body: { score: 300 }, headers: playerHeaders });
  assert.equal(limitedScore.status, 429);
  assert.ok(Number(limitedScore.headers.get('retry-after')) >= 1);
  assert.equal((await limitedScore.json()).error.code, 'RATE_LIMIT_EXCEEDED');
});

function extractCookieValue(setCookieHeaders, cookieName) {
  for (const header of setCookieHeaders) {
    const firstPart = header.split(';')[0] || '';
    if (firstPart.startsWith(`${cookieName}=`)) {
      return firstPart;
    }
  }
  return '';
}

test('registro e ingreso con correo funciona, bloquea duplicados/rate-limit y nunca eleva a Admin', async () => {
  const { call, store } = setup(testEnv, { customerAuthMax: 2, customerAuthWindowMs: 60_000 });

  const statusBefore = await (await call('/api/auth/status')).json();
  assert.equal(statusBefore.enabled, true);
  assert.ok(statusBefore.providers.includes('email'));

  const regRes = await call('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Intento Admin Email',
      email: testEnv.ADMIN_EMAIL,
      password: 'ClaveClienteSegura2026',
    },
    headers: { 'x-nf-client-connection-ip': '198.51.100.10' },
  });
  assert.equal(regRes.status, 201);
  const regCookies = regRes.headers.getSetCookie();
  const userCookie = extractCookieValue(regCookies, 'ct_user_session');
  assert.ok(userCookie);
  assert.equal(extractCookieValue(regCookies, 'ct_admin_session'), '');

  const regBody = await regRes.json();
  assert.equal(regBody.user.provider, 'email');
  assert.equal(regBody.user.email, testEnv.ADMIN_EMAIL);

  const usersStored = store.data.get('registered-users')?.value || [];
  assert.equal(usersStored[0].passwordHash, undefined);
  assert.equal(usersStored[0].provider, 'email');
  assert.ok(store.data.get('user-credentials')?.value?.[testEnv.ADMIN_EMAIL]?.passwordHash);

  const dupRes = await call('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Otro',
      email: testEnv.ADMIN_EMAIL,
      password: 'ClaveClienteSegura2026',
    },
    headers: { 'x-nf-client-connection-ip': '198.51.100.11' },
  });
  assert.equal(dupRes.status, 409);

  // Sesión por correo desbloquea /api/games pero JAMÁS desbloquea rutas Admin
  const gamesRes = await call('/api/games', { headers: { cookie: userCookie } });
  assert.equal(gamesRes.status, 200);
  const adminBlocked = await call('/api/admin/orders', { headers: { cookie: userCookie } });
  assert.equal(adminBlocked.status, 401);

  // Pedidos con sesión de correo registran proveedor sin marcar googleRegistered
  const orderRes = await call('/api/orders', {
    method: 'POST',
    body: validOrder('Intento Admin Email'),
    headers: { cookie: userCookie },
  });
  assert.equal(orderRes.status, 201);
  const savedOrder = (await orderRes.json()).data;
  assert.equal(savedOrder.accountRegistered, true);
  assert.equal(savedOrder.googleRegistered, false);
  assert.equal(savedOrder.authProvider, 'email');

  // Login correcto e incorrecto + rate limit en una IP separada
  const loginOk = await call('/api/auth/login', {
    method: 'POST',
    body: { email: testEnv.ADMIN_EMAIL, password: 'ClaveClienteSegura2026' },
    headers: { 'x-nf-client-connection-ip': '198.51.100.20' },
  });
  assert.equal(loginOk.status, 200);

  const loginBad = await call('/api/auth/login', {
    method: 'POST',
    body: { email: testEnv.ADMIN_EMAIL, password: 'IncorrectaPassword' },
    headers: { 'x-nf-client-connection-ip': '198.51.100.20' },
  });
  assert.equal(loginBad.status, 401);

  const loginRateLimited = await call('/api/auth/login', {
    method: 'POST',
    body: { email: testEnv.ADMIN_EMAIL, password: 'ClaveClienteSegura2026' },
    headers: { 'x-nf-client-connection-ip': '198.51.100.20' },
  });
  assert.equal(loginRateLimited.status, 429);
  assert.ok(Number(loginRateLimited.headers.get('retry-after')) >= 1);
});

test('Facebook OAuth inicia flujo, valida state, registra cliente y nunca eleva a Admin', async () => {
  const fbEnv = {
    ...testEnv,
    FACEBOOK_CLIENT_ID: 'fb-app-123',
    FACEBOOK_CLIENT_SECRET: 'fb-secret-xyz',
  };
  const mockFetch = async (targetUrl) => {
    const href = String(targetUrl);
    if (href.startsWith('https://graph.facebook.com/v20.0/oauth/access_token')) {
      return { ok: true, json: async () => ({ access_token: 'fb-token-abc' }) };
    }
    if (href.startsWith('https://graph.facebook.com/me')) {
      return {
        ok: true,
        json: async () => ({
          id: '987654321',
          name: 'Facu Meta',
          email: testEnv.ADMIN_EMAIL,
          picture: { data: { url: 'https://fbcdn.test/avatar.jpg' } },
        }),
      };
    }
    return { ok: false, json: async () => ({}) };
  };

  const { call, store } = setup(fbEnv, {}, mockFetch);
  const statusJson = await (await call('/api/auth/status')).json();
  assert.ok(statusJson.providers.includes('facebook'));

  const startRes = await call('/api/auth/facebook/start?returnTo=/admin.html');
  assert.equal(startRes.status, 302);
  const locationUrl = new URL(startRes.headers.get('location'));
  assert.equal(locationUrl.origin, 'https://www.facebook.com');
  const state = locationUrl.searchParams.get('state');
  const stateCookie = extractCookieValue(startRes.headers.getSetCookie(), 'ct_oauth_state');
  assert.ok(state && stateCookie);

  const cbRes = await call(`/api/auth/callback/facebook?code=fb-code-1&state=${encodeURIComponent(state)}`, {
    headers: { cookie: stateCookie },
  });
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get('location'), '/admin.html?auth_error=not_admin');

  const cbCookies = cbRes.headers.getSetCookie();
  const userCookie = extractCookieValue(cbCookies, 'ct_user_session');
  assert.ok(userCookie);
  assert.equal(extractCookieValue(cbCookies, 'ct_admin_session'), '');

  const users = store.data.get('registered-users')?.value || [];
  assert.equal(users[0].provider, 'facebook');
  assert.equal(users[0].image, 'https://fbcdn.test/avatar.jpg');

  const adminCheck = await call('/api/admin/orders', { headers: { cookie: userCookie } });
  assert.equal(adminCheck.status, 401);
});

test('GET y POST /api/games/:slug/scores en Netlify manejan difficulty, petId tucan, legado, ordenamiento, límites y sin PII', async () => {
  const { call, store } = setup(testEnv, { scoresMax: 3 });

  // Unauthenticated GET -> 401
  const unauthGet = await call('/api/games/dionaea-strike/scores');
  assert.equal(unauthGet.status, 401);
  assert.equal((await unauthGet.json()).error.code, 'AUTH_REQUIRED');

  const playerToken = createUserToken({ id: 'u-rank', email: 'secreto@example.com', name: 'Valeria' }, ADMIN_SECRET);
  const playerHeaders = {
    cookie: `ct_user_session=${encodeURIComponent(playerToken)}`,
    origin: ORIGIN,
    'x-nf-client-connection-ip': '198.51.100.44',
  };

  // Seed legacy Blob record lacking difficulty & scoreId, plus tie-breaker cases
  await store.setJSON('game-scores', [
    {
      id: 'SCR-LEGACY-1',
      gameSlug: 'dionaea-strike',
      playerName: 'LegacyPlayer',
      playerEmail: 'legacy.pii@example.com',
      isAdmin: true,
      score: 9000,
      highScore: 9000,
      maxCombo: 15,
      levelReached: 4,
      victory: true,
      elapsedSec: 120,
      enemiesDefeated: 40,
      damageTaken: 2,
      petId: 'batricio',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'SCR-TIE-LOSS',
      gameSlug: 'dionaea-strike',
      playerName: 'TieLoss',
      playerEmail: 'tieloss@example.com',
      isAdmin: false,
      score: 9000,
      highScore: 9000,
      maxCombo: 45,
      levelReached: 5,
      victory: false,
      elapsedSec: 140,
      enemiesDefeated: 55,
      damageTaken: 4,
      petId: 'roy',
      difficulty: 'easy',
      createdAt: '2026-02-01T00:00:00.000Z',
    },
    {
      id: 'SCR-TIE-COMBO',
      gameSlug: 'dionaea-strike',
      playerName: 'TieWinHigherCombo',
      playerEmail: 'tiecombo@example.com',
      isAdmin: false,
      score: 9000,
      highScore: 9000,
      maxCombo: 28,
      levelReached: 4,
      victory: true,
      elapsedSec: 115,
      enemiesDefeated: 44,
      damageTaken: 1,
      petId: 'carpincho',
      difficulty: 'normal',
      createdAt: '2026-01-15T00:00:00.000Z',
    },
    {
      id: 'SCR-OTHER-GAME',
      gameSlug: 'otro-juego',
      playerName: 'Otro',
      playerEmail: 'otro@example.com',
      isAdmin: false,
      score: 999999,
      createdAt: '2026-03-01T00:00:00.000Z',
    },
  ]);

  // Invalid difficulty -> 400
  const invalidDiff = await call('/api/games/dionaea-strike/scores', {
    method: 'POST',
    body: { score: 15000, difficulty: 'nightmare' },
    headers: playerHeaders,
  });
  assert.equal(invalidDiff.status, 400);
  assert.equal((await invalidDiff.json()).error.code, 'VALIDATION_ERROR');

  // Valid POST #1 with difficulty: 'hard' & petId: 'tucan'
  const validHard = await call('/api/games/dionaea-strike/scores', {
    method: 'POST',
    body: {
      score: 16400,
      highScore: 16400,
      maxCombo: 42,
      levelReached: 5,
      victory: true,
      elapsedSec: 275,
      enemiesDefeated: 96,
      damageTaken: 1,
      petId: 'tucan',
      difficulty: 'hard',
    },
    headers: playerHeaders,
  });
  assert.equal(validHard.status, 201);
  const validHardBody = await validHard.json();
  assert.equal(validHardBody.data.difficulty, 'hard');
  assert.equal(validHardBody.data.petId, 'tucan');
  assert.ok(validHardBody.data.scoreId && validHardBody.data.scoreId === validHardBody.data.id);

  // Valid POST #2 (exhausts scoresMax = 2)
  const validNormal = await call('/api/games/dionaea-strike/scores', {
    method: 'POST',
    body: { score: 5200, highScore: 5200, maxCombo: 12, levelReached: 3, victory: false, petId: 'palito' },
    headers: playerHeaders,
  });
  assert.equal(validNormal.status, 201);
  const validNormalBody = await validNormal.json();

  // 3rd POST is rate-limited (429)
  const limitedPost = await call('/api/games/dionaea-strike/scores', {
    method: 'POST',
    body: { score: 100 },
    headers: playerHeaders,
  });
  assert.equal(limitedPost.status, 429);

  // GET /scores is NOT affected by POST scoresMax rate limit
  const getRes = await call('/api/games/dionaea-strike/scores?limit=99', { headers: playerHeaders });
  assert.equal(getRes.status, 200);
  const getBody = await getRes.json();
  assert.equal(getBody.ok, true);
  assert.equal(getBody.scores.length, 5);

  assert.deepEqual(
    getBody.scores.map((s) => ({
      scoreId: s.scoreId,
      playerName: s.playerName,
      score: s.score,
      difficulty: s.difficulty,
      petId: s.petId,
    })),
    [
      { scoreId: validHardBody.data.scoreId, playerName: 'Valeria', score: 16400, difficulty: 'hard', petId: 'tucan' },
      { scoreId: 'SCR-TIE-COMBO', playerName: 'TieWinHigherCombo', score: 9000, difficulty: 'normal', petId: 'carpincho' },
      { scoreId: 'SCR-LEGACY-1', playerName: 'LegacyPlayer', score: 9000, difficulty: 'normal', petId: 'batricio' },
      { scoreId: 'SCR-TIE-LOSS', playerName: 'TieLoss', score: 9000, difficulty: 'easy', petId: 'roy' },
      { scoreId: validNormalBody.data.scoreId, playerName: 'Valeria', score: 5200, difficulty: 'normal', petId: 'palito' },
    ],
  );

  // Strict PII check
  for (const row of getBody.scores) {
    assert.equal('playerEmail' in row, false);
    assert.equal('isAdmin' in row, false);
    assert.equal('_id' in row, false);
    assert.equal('gameSlug' in row, false);
  }

  // Invalid limit & unknown slug
  assert.equal((await call('/api/games/dionaea-strike/scores?limit=abc', { headers: playerHeaders })).status, 400);
  assert.equal((await call('/api/games/dionaea-strike/scores?limit=0', { headers: playerHeaders })).status, 400);
  const unknownSlugRes = await call('/api/games/no-existe/scores', { headers: playerHeaders });
  assert.equal(unknownSlugRes.status, 404);
  assert.equal((await unknownSlugRes.json()).error.code, 'GAME_NOT_FOUND');

  // Clamping > 50 to 50
  const manyScores = Array.from({ length: 56 }, (_, idx) => ({
    id: `SCR-BULK-${idx}`,
    gameSlug: 'dionaea-strike',
    playerName: `Bulk${idx}`,
    playerEmail: `bulk${idx}@example.com`,
    score: 1000 + idx,
    createdAt: '2026-03-01T00:00:00.000Z',
  }));
  await store.setJSON('game-scores', manyScores);
  const clampedGet = await call('/api/games/dionaea-strike/scores?limit=99', { headers: playerHeaders });
  assert.equal(clampedGet.status, 200);
  const clampedJson = await clampedGet.json();
  assert.equal(clampedJson.scores.length, 50);
  assert.equal(clampedJson.scores[0].score, 1055);
  assert.equal(clampedJson.scores[0].difficulty, 'normal');
});

test('/api/visits en Netlify filtra bots y admin, deduplica por cookie/huella y alimenta el resumen diario', async () => {
  const store = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => store,
    env: (key) => testEnv[key],
    rateLimits: { visitsMax: 5 },
  });

  async function call(path, options = {}) {
    return handler(new Request(`${ORIGIN}${path}`, {
      method: options.method || 'GET',
      headers: options.headers || {},
    }));
  }

  // 1. Lectura inicial sin registrar visita
  const initialGet = await call('/api/visits');
  assert.equal(initialGet.status, 200);
  assert.equal((await initialGet.json()).count, 0);

  // 2. Exige cabecera X-Counter-Request
  const invalidPost = await call('/api/visits', { method: 'POST' });
  assert.equal(invalidPost.status, 400);

  // 3. Visita real desde navegador cuenta 1 vez y devuelve cookie ct_visit_v1
  const humanHeaders = {
    'x-counter-request': '1',
    'x-nf-client-connection-ip': '190.10.20.30',
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  };
  const firstVisit = await call('/api/visits', { method: 'POST', headers: humanHeaders });
  assert.equal(firstVisit.status, 200);
  const firstBody = await firstVisit.json();
  assert.equal(firstBody.count, 1);
  assert.equal(firstBody.todayCount, 1);
  assert.equal(firstBody.counted, true);
  const setCookie = firstVisit.headers.get('set-cookie') || '';
  assert.match(setCookie, /ct_visit_v1=/);
  const visitCookie = setCookie.split(';')[0];

  // 4. Reintento dentro de la ventana de 30 min con cookie no vuelve a incrementar
  const repeatCookie = await call('/api/visits', {
    method: 'POST',
    headers: { ...humanHeaders, cookie: visitCookie },
  });
  const repeatCookieBody = await repeatCookie.json();
  assert.equal(repeatCookieBody.count, 1);
  assert.equal(repeatCookieBody.counted, false);
  assert.equal(repeatCookieBody.reason, 'session-active');

  // 5. Ventana incógnito desde misma IP+UA tampoco infla el contador
  const incognitoRepeat = await call('/api/visits', { method: 'POST', headers: humanHeaders });
  const incognitoBody = await incognitoRepeat.json();
  assert.equal(incognitoBody.count, 1);
  assert.equal(incognitoBody.counted, false);
  assert.equal(incognitoBody.reason, 'recent-visit');

  // 6. Bots / crawlers / prefetches no cuentan
  const botVisit = await call('/api/visits', {
    method: 'POST',
    headers: {
      'x-counter-request': '1',
      'x-nf-client-connection-ip': '66.249.66.1',
      'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    },
  });
  const botBody = await botVisit.json();
  assert.equal(botBody.count, 1);
  assert.equal(botBody.counted, false);
  assert.equal(botBody.reason, 'bot');

  // 7. Otro visitante real sí incrementa a 2
  const secondHuman = await call('/api/visits', {
    method: 'POST',
    headers: {
      'x-counter-request': '1',
      'x-nf-client-connection-ip': '181.45.99.12',
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1',
    },
  });
  const secondBody = await secondHuman.json();
  assert.equal(secondBody.count, 2);
  assert.equal(secondBody.todayCount, 2);
  assert.equal(secondBody.counted, true);

  // 8. Admin con sesión activa no infla el contador público
  const adminToken = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);
  const adminVisit = await call('/api/visits', {
    method: 'POST',
    headers: {
      'x-counter-request': '1',
      'x-nf-client-connection-ip': '200.1.2.3',
      'user-agent': 'Mozilla/5.0 Chrome/131.0.0.0',
      cookie: `ct_admin_session=${adminToken}`,
    },
  });
  const adminVisitBody = await adminVisit.json();
  assert.equal(adminVisitBody.count, 2);
  assert.equal(adminVisitBody.counted, false);
  assert.equal(adminVisitBody.reason, 'admin');

  // 9. Overview Admin incluye total, hoy, últimos 7 días e historial diario
  const overviewRes = await call('/api/admin/overview', {
    headers: { cookie: `ct_admin_session=${adminToken}` },
  });
  assert.equal(overviewRes.status, 200);
  const overviewJson = await overviewRes.json();
  assert.equal(overviewJson.data.visitsCount, 2);
  assert.equal(overviewJson.data.visitsToday, 2);
  assert.equal(overviewJson.data.visitsLast7Days, 2);
  assert.equal(overviewJson.data.visitsDaily.length, 7);
  assert.equal(overviewJson.data.visitsDaily[6].label, 'Hoy');
  assert.equal(overviewJson.data.visitsDaily[6].count, 2);
});

test('Netlify Blobs auto-sincroniza vivero-carnivoro, permite puntajes y respeta DELETE desde Admin', async () => {
  const { call, store } = setup();
  await store.setJSON('games', [
    {
      id: 'dionaea-strike',
      slug: 'dionaea-strike',
      title: 'Dionaea Strike — Carnívora vs Moscas Alien',
      description: 'Shoot ’em up aéreo en español.',
      status: 'playable',
      requiresAuth: true,
      requiredProviders: ['google'],
      platform: 'Carnívoras Tucumán · React + Canvas 2D',
      embedUrl: '/jugar-dionaea.html',
      adminEmbedUrl: '/jugar-dionaea.html',
      adminProps: { adminMode: true },
      aspectRatio: '16 / 9',
      badge: 'Gratis con Google',
      sortOrder: 0,
    },
  ]);

  const playerToken = createUserToken({ id: 'u-vc', email: 'jugador@example.com', name: 'Mica' }, ADMIN_SECRET);
  const playerHeaders = { cookie: `ct_user_session=${encodeURIComponent(playerToken)}`, origin: ORIGIN };

  const gamesRes = await call('/api/games', { headers: playerHeaders });
  assert.equal(gamesRes.status, 200);
  const gamesJson = await gamesRes.json();
  assert.deepEqual(
    gamesJson.data.map((game) => game.slug),
    ['dionaea-strike', 'vivero-carnivoro'],
  );

  const postScore = await call('/api/games/vivero-carnivoro/scores', {
    method: 'POST',
    headers: playerHeaders,
    body: {
      score: 11200,
      highScore: 11200,
      maxCombo: 22,
      levelReached: 20,
      victory: true,
      elapsedSec: 390,
      enemiesDefeated: 160,
      damageTaken: 2,
      petId: 'ranita_tucu',
      difficulty: 'normal',
    },
  });
  assert.equal(postScore.status, 201);

  const getScores = await call('/api/games/vivero-carnivoro/scores?limit=10', { headers: playerHeaders });
  assert.equal(getScores.status, 200);
  const scoresJson = await getScores.json();
  assert.equal(scoresJson.ok, true);
  assert.equal(scoresJson.scores.length, 1);
  assert.equal(scoresJson.scores[0].score, 11200);
  assert.equal(scoresJson.scores[0].petId, 'ranita_tucu');
  assert.equal(scoresJson.scores[0].levelReached, 20);

  const deleteRes = await call('/api/admin/games/vivero-carnivoro', {
    method: 'DELETE',
    headers: adminHeaders(),
  });
  assert.equal(deleteRes.status, 200);

  const afterDeleteRes = await call('/api/games', { headers: playerHeaders });
  assert.equal(afterDeleteRes.status, 200);
  const afterDeleteJson = await afterDeleteRes.json();
  assert.deepEqual(
    afterDeleteJson.data.map((game) => game.slug),
    ['dionaea-strike'],
  );
});

test('upstream 429 de Gemini reembolsa cuota diaria en care, recommend y admin copy, expone fallbackReady y reenvía GEMINI_FALLBACK_MODELS', async () => {
  const unconfigured = setup(testEnv);
  const unconfStatus = (await (await unconfigured.call('/api/assistant/status')).json()).data;
  assert.equal(unconfStatus.enabled, false);
  assert.equal(unconfStatus.fallbackReady, true);

  const requestedModels = [];
  let shouldRateLimit = true;
  const mockFetch = async (targetUrl) => {
    const match = /\/models\/([^:]+):generateContent/.exec(String(targetUrl));
    if (match) requestedModels.push(decodeURIComponent(match[1]));
    if (shouldRateLimit) {
      return { ok: false, status: 429, text: async () => 'resource exhausted' };
    }
    const href = String(targetUrl);
    if (href.includes('custom-fallback')) {
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  severity: 'atencion',
                  summary: 'Regá solo con agua destilada o de lluvia.',
                  possibleCauses: ['Sales minerales'],
                  steps: ['Cambiá el agua de la bandeja.'],
                  avoid: ['No uses agua de canilla.'],
                  tucumanTip: 'Evitá sol fuerte de siesta en verano.',
                  recommendedProductIds: [],
                  intro: 'Opciones recomendadas para empezar.',
                  recommendations: [],
                  generalTip: 'Siempre agua pura.',
                  suggestedTitle: 'Venus atrapamoscas',
                  description: 'Ejemplar sano del vivero.',
                  altText: 'Planta carnívora Venus atrapamoscas.',
                  instagramCaption: 'Disponible #CarnivorasTucuman',
                  whatsappPitch: 'Escribinos para reservar.',
                }),
              }],
            },
          }],
        }),
      };
    }
    return { ok: false, status: 429, text: async () => 'primary rate limited' };
  };

  const aiEnv = {
    ...testEnv,
    GEMINI_API_KEY: 'AIzaSyTestKeyExample987654',
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_FALLBACK_MODELS: 'custom-fallback-model',
    GEMINI_DAILY_LIMIT: '1',
  };
  const { call, store } = setup(aiEnv, { assistantMax: 10 }, mockFetch);

  const statusData = (await (await call('/api/assistant/status')).json()).data;
  assert.equal(statusData.enabled, true);
  assert.equal(statusData.fallbackReady, true);

  // 1. /api/assistant/care recibe 429 upstream -> reembolsa cuota pública
  const busyCare = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Mi Venus tiene hojas negras' },
  });
  assert.equal(busyCare.status, 429);
  assert.equal((await busyCare.json()).error.code, 'ASSISTANT_BUSY');
  assert.ok(requestedModels.includes('gemini-3.5-flash-lite'));
  assert.ok(requestedModels.includes('custom-fallback-model'));

  // 2. /api/assistant/recommend recibe 429 upstream -> reembolsa cuota pública
  const busyRec = await call('/api/assistant/recommend', {
    method: 'POST',
    body: { query: 'Quiero mi primera carnívora' },
  });
  assert.equal(busyRec.status, 429);
  assert.equal((await busyRec.json()).error.code, 'ASSISTANT_BUSY');

  const quotaAfter429 = Object.values(store.data.get('assistant-daily-quota')?.value || {})[0];
  assert.equal(quotaAfter429.public, 0);

  // 3. Una vez que el fallback responde 200, la consulta entra y consume 1 unidad
  shouldRateLimit = false;
  const okCareAfterRefund = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Mi Venus tiene hojas negras' },
  });
  assert.equal(okCareAfterRefund.status, 200);
  const quotaAfterSuccess = Object.values(store.data.get('assistant-daily-quota')?.value || {})[0];
  assert.equal(quotaAfterSuccess.public, 1);

  // 4. /api/admin/assistant/copy con 429 upstream reembolsa cuota admin
  shouldRateLimit = true;
  const busyAdminCopy = await call('/api/admin/assistant/copy', {
    method: 'POST',
    body: { target: 'product', name: 'Venus' },
    headers: adminHeaders(),
  });
  assert.equal(busyAdminCopy.status, 429);
  assert.equal((await busyAdminCopy.json()).error.code, 'ASSISTANT_BUSY');
  const quotaAfterAdmin429 = Object.values(store.data.get('assistant-daily-quota')?.value || {})[0];
  assert.equal(quotaAfterAdmin429.admin, 0);
});

test('isSameOriginRequest acepta x-forwarded-host y host coincidentes y rechaza orígenes externos', async () => {
  const aiEnv = { ...testEnv, GEMINI_API_KEY: 'AIzaSyTestKeyExample987654' };
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              severity: 'leve',
              summary: 'Todo bien.',
              possibleCauses: ['Ciclo normal'],
              steps: ['Seguí con agua pura.'],
              avoid: ['No uses abonos.'],
              tucumanTip: 'Buena luz de mañana.',
              recommendedProductIds: [],
            }),
          }],
        },
      }],
    }),
  });
  const { call } = setup(aiEnv, {}, mockFetch);

  const viaForwardedHost = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta por dominio propio' },
    headers: {
      origin: 'https://carnivorastucuman.com.ar',
      'x-forwarded-host': 'carnivorastucuman.com.ar, edge.netlify.app',
      'x-forwarded-proto': 'https, http',
    },
  });
  assert.equal(viaForwardedHost.status, 200);

  const viaHostHeader = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta por host header' },
    headers: {
      origin: 'https://www.carnivorastucuman.com.ar',
      host: 'www.carnivorastucuman.com.ar',
    },
  });
  assert.equal(viaHostHeader.status, 200);

  const viaHttpProto = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta por proto http' },
    headers: {
      origin: 'http://localhost:8888',
      'x-forwarded-host': 'localhost:8888',
      'x-forwarded-proto': 'http',
    },
  });
  assert.equal(viaHttpProto.status, 200);

  const wrongProto = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Proto distinto' },
    headers: {
      origin: 'https://localhost:8888',
      'x-forwarded-host': 'localhost:8888',
      'x-forwarded-proto': 'http',
    },
  });
  assert.equal(wrongProto.status, 403);
  assert.equal((await wrongProto.json()).error.code, 'FORBIDDEN_ORIGIN');

  const malformedHost = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Host malformado' },
    headers: {
      origin: 'https://otro.example',
      'x-forwarded-host': 'otro.example/path',
      'x-forwarded-proto': 'https',
    },
  });
  assert.equal(malformedHost.status, 403);

  const foreignOrigin = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Origen externo' },
    headers: {
      origin: 'https://otro.example',
      'x-forwarded-host': 'carnivorastucuman.com.ar',
      'x-forwarded-proto': 'https',
    },
  });
  assert.equal(foreignOrigin.status, 403);
  assert.equal((await foreignOrigin.json()).error.code, 'FORBIDDEN_ORIGIN');
});

test('límite por defecto de asistente en Netlify permite más de 8 consultas (24 por ventana)', async () => {
  const aiEnv = { ...testEnv, GEMINI_API_KEY: 'AIzaSyTestKeyExample987654' };
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              severity: 'leve',
              summary: 'Ok.',
              possibleCauses: ['Ciclo normal'],
              steps: ['Agua de lluvia.'],
              avoid: ['No uses abono.'],
              tucumanTip: 'Sol de mañana.',
              recommendedProductIds: [],
            }),
          }],
        },
      }],
    }),
  });
  const { call } = setup(aiEnv, {}, mockFetch);
  const headers = { 'x-nf-client-connection-ip': '190.10.99.5' };

  for (let i = 0; i < 24; i += 1) {
    const res = await call('/api/assistant/care', {
      method: 'POST',
      body: { question: `Consulta CGNAT ${i}` },
      headers,
    });
    assert.equal(res.status, 200, `Request ${i + 1} should succeed`);
  }

  const limited = await call('/api/assistant/care', {
    method: 'POST',
    body: { question: 'Consulta CGNAT 25' },
    headers,
  });
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error.code, 'RATE_LIMIT_EXCEEDED');
});


