import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiHandler } from '../../netlify/functions/api.mjs';
import { defaultSiteSettings, mergeSiteSettings } from '../../src/data/site-defaults.js';
import { createAdminToken } from '../src/auth/admin-session.js';
import { siteSettingsSchema } from '../src/schemas/admin-schemas.js';

const ORIGIN = 'https://test.local';
const ADMIN_SECRET = 'b'.repeat(40);
const testEnv = {
  ADMIN_EMAIL: 'admin@example.test',
  ADMIN_PASSWORD_HASH: 'hash-de-prueba',
  ADMIN_SESSION_SECRET: ADMIN_SECRET,
};

function createFakeStore() {
  const data = new Map();
  let etagCounter = 0;
  return {
    async get(key) {
      return data.has(key) ? structuredClone(data.get(key).value) : null;
    },
    async getWithMetadata(key) {
      if (!data.has(key)) return null;
      const entry = data.get(key);
      return { data: structuredClone(entry.value), etag: entry.etag, metadata: entry.metadata || {} };
    },
    async setJSON(key, value) {
      etagCounter += 1;
      const etag = `etag-${etagCounter}`;
      data.set(key, { value: structuredClone(value), etag, metadata: {} });
      return { modified: true, etag };
    },
    async set(key, value) {
      etagCounter += 1;
      data.set(key, { value, etag: `etag-${etagCounter}`, metadata: {} });
      return { modified: true };
    },
    async delete(key) {
      data.delete(key);
    },
  };
}

test('mergeSiteSettings conserva valores heredados parciales y completa los defaults nuevos', () => {
  const merged = mergeSiteSettings({
    storeName: 'Mi Vivero Custom',
    theme: { primaryDark: '#112233' },
    pages: {
      catalogo: { eyebrow: 'Stock hoy' },
    },
  });

  assert.equal(merged.storeName, 'Mi Vivero Custom');
  assert.equal(merged.theme.primaryDark, '#112233');
  assert.equal(merged.theme.accentLime, defaultSiteSettings.theme.accentLime);
  assert.equal(merged.pages.catalogo.eyebrow, 'Stock hoy');
  assert.equal(merged.pages.catalogo.titleEmphasis, defaultSiteSettings.pages.catalogo.titleEmphasis);
  assert.equal(merged.home.howToBuySteps.length, 3);
  assert.equal(merged.cart.title, defaultSiteSettings.cart.title);
});

test('siteSettingsSchema acepta configuración completa y rechaza colores hex o URLs inseguras', () => {
  const valid = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    theme: {
      ...defaultSiteSettings.theme,
      preset: 'selva-esmeralda',
      primaryDark: '#061a14',
      buttonRadius: 'rounded',
      density: 'compact',
    },
  });

  assert.equal(valid.theme.preset, 'selva-esmeralda');
  assert.equal(valid.theme.buttonRadius, 'rounded');
  assert.equal(valid.theme.density, 'compact');

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    theme: { ...defaultSiteSettings.theme, primaryDark: 'red' },
  }));

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    heroImage: 'javascript:alert(1)',
  }));
});

test('PUT /api/admin/settings persiste tema, páginas y secciones y GET /api/site-data los expone', async () => {
  const store = createFakeStore();
  const mediaStore = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => mediaStore,
    env: (name) => testEnv[name],
  });

  const token = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);
  const customPayload = {
    ...defaultSiteSettings,
    theme: {
      ...defaultSiteSettings.theme,
      preset: 'terracota-botanica',
      primaryDark: '#1c1410',
      density: 'spacious',
      buttonRadius: 'sharp',
    },
    sections: {
      ...defaultSiteSettings.sections,
      showHowToBuy: false,
    },
    pages: {
      ...defaultSiteSettings.pages,
      catalogo: {
        ...defaultSiteSettings.pages.catalogo,
        titleEmphasis: 'Tucumán hoy.',
      },
    },
  };

  const putRes = await handler(new Request(`${ORIGIN}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
      'x-admin-request': '1',
      origin: ORIGIN,
    },
    body: JSON.stringify(customPayload),
  }));
  assert.equal(putRes.status, 200);

  const siteRes = await handler(new Request(`${ORIGIN}/api/site-data`, { method: 'GET' }));
  assert.equal(siteRes.status, 200);
  const body = await siteRes.json();
  assert.equal(body.data.settings.theme.preset, 'terracota-botanica');
  assert.equal(body.data.settings.theme.density, 'spacious');
  assert.equal(body.data.settings.theme.buttonRadius, 'sharp');
  assert.equal(body.data.settings.sections.showHowToBuy, false);
  assert.equal(body.data.settings.pages.catalogo.titleEmphasis, 'Tucumán hoy.');
});
