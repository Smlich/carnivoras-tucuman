import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiHandler } from '../../netlify/functions/api.mjs';
import { THEME_PRESETS, defaultSiteSettings, mergeSiteSettings } from '../../src/data/site-defaults.js';
import {
  SEASONAL_AUTO_END_ISO,
  getActiveSeasonalTheme,
  isHolidayActive,
  isHolidayGarlandEnabled,
  isHolidaySnowEnabled,
  isSeasonalExpired,
} from '../../src/holiday/holiday-config.js';
import { createApp } from '../src/app.js';
import { createAdminToken } from '../src/auth/admin-session.js';
import { orderCreateSchema, siteSettingsSchema } from '../src/schemas/admin-schemas.js';
import { startTestServer } from './helpers/http.js';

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
  assert.equal(merged.home.trustBarItems.length, 4);
  assert.deepEqual(
    merged.home.trustBarItems.map((item) => item.href),
    ['/vivero.html', '/catalogo.html', '/cuidados.html', '/contacto.html'],
  );
  assert.equal(merged.home.faqItems.length, 4);
  assert.equal(merged.home.faqEyebrow, defaultSiteSettings.home.faqEyebrow);
  assert.equal(merged.home.faqTitlePrefix, defaultSiteSettings.home.faqTitlePrefix);
  assert.equal(merged.home.faqTitleEmphasis, defaultSiteSettings.home.faqTitleEmphasis);
  assert.equal(merged.sections.showTrustStrip, true);
  assert.equal(merged.sections.showGoogleReviews, true);
  assert.equal(merged.sections.showHomeFaq, true);
  assert.equal(merged.home.googleReviews.reviewUrl, 'https://g.page/r/CfQddowOHthdEBM/review');
  assert.equal(merged.home.googleReviews.reviewCount, 6);
  assert.equal(merged.home.googleReviews.items.length, 1);
  assert.equal(merged.footer.reviewsLabel, 'Reseñas en Google');
  assert.equal(merged.footer.reviewsUrl, 'https://g.page/r/CfQddowOHthdEBM/review');
  assert.equal(merged.cart.title, defaultSiteSettings.cart.title);
  assert.equal(merged.cart.paymentReassurance, defaultSiteSettings.cart.paymentReassurance);

  const emptyArraysFallback = mergeSiteSettings({
    home: {
      trustBarItems: [],
      faqItems: [],
    },
  });
  assert.equal(emptyArraysFallback.home.trustBarItems.length, 4);
  assert.equal(emptyArraysFallback.home.faqItems.length, 4);

  const legacyTrustMerged = mergeSiteSettings({
    home: {
      trustBarItems: [
        { badge: 'FOTOS REALES', title: 'Cultivo propio', detail: 'Ejemplares en Tucumán.' },
        { badge: 'STOCK VIVO', title: 'Confirmación', detail: 'Stock real.', href: null },
        { badge: 'GUÍA', title: 'Post-compra', detail: 'Cuidados.', href: '/juegos.html' },
      ],
    },
  });
  assert.equal(legacyTrustMerged.home.trustBarItems[0].href, '/vivero.html');
  assert.equal(legacyTrustMerged.home.trustBarItems[1].href, null);
  assert.equal(legacyTrustMerged.home.trustBarItems[2].href, '/juegos.html');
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

  const trustParsed = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    home: {
      ...defaultSiteSettings.home,
      trustBarItems: [
        { badge: 'STOCK', title: 'Catálogo', detail: 'Ver plantas disponibles.', href: '/catalogo.html' },
        { badge: 'EXTRA', title: 'Sin enlace', detail: 'Tarjeta sin navegación.', href: '' },
      ],
    },
  });
  assert.equal(trustParsed.home.trustBarItems[0].href, '/catalogo.html');
  assert.equal(trustParsed.home.trustBarItems[1].href, null);

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    home: {
      ...defaultSiteSettings.home,
      trustBarItems: [
        { badge: 'MALO', title: 'Inseguro', detail: 'No debería pasar.', href: 'javascript:alert(1)' },
      ],
    },
  }));

  const withDeveloperUrl = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      developerUrl: 'https://smlich.com.ar',
    },
  });
  assert.equal(withDeveloperUrl.footer.developerUrl, 'https://smlich.com.ar');

  const withEmptyDeveloperUrl = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      developerUrl: '',
    },
  });
  assert.equal(withEmptyDeveloperUrl.footer.developerUrl, '');

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      developerUrl: 'javascript:alert(1)',
    },
  }));

  const withFooterConversion = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      ctaMessage: 'Hola, estuve viendo su vivero y quería asesoramiento.',
      reviewsLabel: 'Experiencias reales',
      reviewsUrl: 'https://www.instagram.com/carnivoras_tucuman/',
    },
  });
  assert.equal(withFooterConversion.footer.ctaMessage, 'Hola, estuve viendo su vivero y quería asesoramiento.');
  assert.equal(withFooterConversion.footer.reviewsLabel, 'Experiencias reales');
  assert.equal(withFooterConversion.footer.reviewsUrl, 'https://www.instagram.com/carnivoras_tucuman/');

  const withEmptyReviewsUrl = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      reviewsUrl: '',
    },
  });
  assert.equal(withEmptyReviewsUrl.footer.reviewsUrl, '');

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    footer: {
      ...defaultSiteSettings.footer,
      reviewsUrl: 'javascript:alert(1)',
    },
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

test('siteSettingsSchema y API persisten configuración de conversión y deliveryMethod en pedidos', async () => {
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
    sections: {
      ...defaultSiteSettings.sections,
      showTrustStrip: false,
      showHomeFaq: true,
    },
    home: {
      ...defaultSiteSettings.home,
      trustBarItems: [
        { badge: 'TUCUMÁN', title: 'Retiro sin cargo', detail: 'Coordinás horario en San Miguel de Tucumán.' },
      ],
      faqItems: [
        { question: '¿Entregan en el día?', answer: 'Coordinamos entregas en el día según zona y horario.' },
      ],
    },
    cart: {
      ...defaultSiteSettings.cart,
      paymentReassurance: 'Transferencia o efectivo al recibir',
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
  const siteBody = await siteRes.json();
  assert.equal(siteBody.data.settings.sections.showTrustStrip, false);
  assert.equal(siteBody.data.settings.sections.showHomeFaq, true);
  assert.equal(siteBody.data.settings.home.trustBarItems.length, 1);
  assert.equal(siteBody.data.settings.home.faqItems.length, 1);
  assert.equal(siteBody.data.settings.cart.paymentReassurance, 'Transferencia o efectivo al recibir');

  const orderRes = await handler(new Request(`${ORIGIN}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      origin: ORIGIN,
    },
    body: JSON.stringify({
      customerName: 'Sofía',
      deliveryMethod: 'Retiro en San Miguel de Tucumán',
      authProvider: 'email',
      items: [{ id: 'venus-pequena', name: 'Venus', price: 6000, quantity: 1 }],
    }),
  }));
  assert.equal(orderRes.status, 201);
  const orderBody = await orderRes.json();
  assert.equal(orderBody.data.deliveryMethod, 'Retiro en San Miguel de Tucumán');
  assert.equal(orderBody.data.authProvider, 'email');
  assert.equal(orderBody.data.accountRegistered, false);

  const adminOrdersRes = await handler(new Request(`${ORIGIN}/api/admin/orders`, {
    method: 'GET',
    headers: {
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
    },
  }));
  assert.equal(adminOrdersRes.status, 200);
  const adminOrdersBody = await adminOrdersRes.json();
  assert.equal(adminOrdersBody.data[0].deliveryMethod, 'Retiro en San Miguel de Tucumán');
});

test('siteSettingsSchema hidrata defaults anidados cuando un payload heredado omite secciones o envía pages vacío', async () => {
  const minimalLegacy = {
    storeName: defaultSiteSettings.storeName,
    city: defaultSiteSettings.city,
    whatsappNumber: defaultSiteSettings.whatsappNumber,
    whatsappDisplay: defaultSiteSettings.whatsappDisplay,
    instagramUrl: defaultSiteSettings.instagramUrl,
    instagramHandle: defaultSiteSettings.instagramHandle,
    facebookUrl: '',
    showPreviewBanner: false,
    previewBannerText: defaultSiteSettings.previewBannerText,
    heroEyebrow: defaultSiteSettings.heroEyebrow,
    heroLatInfoTitle: defaultSiteSettings.heroLatInfoTitle,
    heroLatInfoText: defaultSiteSettings.heroLatInfoText,
    heroTitlePrefix: defaultSiteSettings.heroTitlePrefix,
    heroTitleEmphasis: defaultSiteSettings.heroTitleEmphasis,
    heroTitleSuffix: defaultSiteSettings.heroTitleSuffix,
    heroLead: defaultSiteSettings.heroLead,
    priceFreezeEnabled: true,
    priceFreezeTag: defaultSiteSettings.priceFreezeTag,
    priceFreezeLabel: defaultSiteSettings.priceFreezeLabel,
    priceFreezeStartDate: defaultSiteSettings.priceFreezeStartDate,
    heroPrimaryCtaLabel: defaultSiteSettings.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel: defaultSiteSettings.heroSecondaryCtaLabel,
    featuredProductIds: defaultSiteSettings.featuredProductIds,
  };

  const parsedOmitted = siteSettingsSchema.parse(minimalLegacy);
  assert.equal(parsedOmitted.theme.preset, defaultSiteSettings.theme.preset);
  assert.equal(parsedOmitted.navLabels.catalogo, defaultSiteSettings.navLabels.catalogo);
  assert.equal(parsedOmitted.sections.showTrustStrip, true);
  assert.equal(parsedOmitted.sections.showHomeFaq, true);
  assert.equal(parsedOmitted.home.trustBarItems.length, 4);
  assert.equal(parsedOmitted.home.faqItems.length, 4);
  assert.equal(parsedOmitted.home.faqEyebrow, defaultSiteSettings.home.faqEyebrow);
  assert.equal(parsedOmitted.pages.catalogo.eyebrow, defaultSiteSettings.pages.catalogo.eyebrow);
  assert.equal(parsedOmitted.pages.contacto.shortcuts.length, 3);
  assert.equal(parsedOmitted.cart.paymentReassurance, defaultSiteSettings.cart.paymentReassurance);
  assert.equal(parsedOmitted.footer.tagline, defaultSiteSettings.footer.tagline);
  assert.equal(parsedOmitted.footer.ctaTitle, '¿No sabés con cuál empezar?');
  assert.equal(parsedOmitted.footer.ctaTitle, defaultSiteSettings.footer.ctaTitle);
  assert.equal(parsedOmitted.footer.ctaLabel, 'Consultar por WhatsApp');
  assert.equal(parsedOmitted.footer.ctaLabel, defaultSiteSettings.footer.ctaLabel);
  assert.equal(
    parsedOmitted.footer.ctaMessage,
    'Hola, estuve recorriendo la web de Carnívoras Tucumán y quería asesoramiento para elegir mi primera planta.',
  );
  assert.equal(parsedOmitted.footer.ctaMessage, defaultSiteSettings.footer.ctaMessage);
  assert.equal(parsedOmitted.footer.reviewsLabel, 'Reseñas en Google');
  assert.equal(parsedOmitted.footer.reviewsLabel, defaultSiteSettings.footer.reviewsLabel);
  assert.equal(parsedOmitted.footer.reviewsUrl, 'https://g.page/r/CfQddowOHthdEBM/review');
  assert.equal(parsedOmitted.footer.reviewsUrl, defaultSiteSettings.footer.reviewsUrl);
  assert.equal(parsedOmitted.sections.showGoogleReviews, true);
  assert.equal(parsedOmitted.home.googleReviews.reviewCount, 6);
  assert.equal(parsedOmitted.home.googleReviews.items.length, 1);
  assert.equal(parsedOmitted.footer.developerName, 'SMlich Soluciones IT');
  assert.equal(parsedOmitted.footer.developerName, defaultSiteSettings.footer.developerName);
  assert.equal(parsedOmitted.footer.developerRole, 'Diseño & Ingeniería Web');
  assert.equal(parsedOmitted.footer.developerRole, defaultSiteSettings.footer.developerRole);
  assert.equal(parsedOmitted.footer.developerUrl, 'https://smlich-soluciones.netlify.app');
  assert.equal(parsedOmitted.footer.developerUrl, defaultSiteSettings.footer.developerUrl);
  assert.equal(
    mergeSiteSettings({ footer: { developerUrl: '/smlich.html' } }).footer.developerUrl,
    'https://smlich-soluciones.netlify.app',
  );

  const parsedEmptyPages = siteSettingsSchema.parse({ ...minimalLegacy, pages: {} });
  assert.equal(parsedEmptyPages.pages.catalogo.titleEmphasis, defaultSiteSettings.pages.catalogo.titleEmphasis);
  assert.equal(parsedEmptyPages.pages.vivero.eyebrow, defaultSiteSettings.pages.vivero.eyebrow);
  assert.equal(parsedEmptyPages.pages.juegos.eyebrow, defaultSiteSettings.pages.juegos.eyebrow);
  assert.equal(parsedEmptyPages.pages.contacto.shortcuts.length, 3);

  const store = createFakeStore();
  const mediaStore = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => mediaStore,
    env: (name) => testEnv[name],
  });
  const token = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);
  const putRes = await handler(new Request(`${ORIGIN}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
      'x-admin-request': '1',
      origin: ORIGIN,
    },
    body: JSON.stringify(minimalLegacy),
  }));
  assert.equal(putRes.status, 200);
  const putBody = await putRes.json();
  assert.equal(putBody.data.sections.showTrustStrip, true);
  assert.equal(putBody.data.home.trustBarItems.length, 4);
  assert.equal(putBody.data.home.faqItems.length, 4);
  assert.equal(putBody.data.cart.paymentReassurance, defaultSiteSettings.cart.paymentReassurance);
  assert.equal(putBody.data.footer.ctaTitle, defaultSiteSettings.footer.ctaTitle);
  assert.equal(putBody.data.footer.ctaLabel, defaultSiteSettings.footer.ctaLabel);
  assert.equal(putBody.data.footer.ctaMessage, defaultSiteSettings.footer.ctaMessage);
  assert.equal(putBody.data.footer.reviewsLabel, defaultSiteSettings.footer.reviewsLabel);
  assert.equal(putBody.data.footer.reviewsUrl, defaultSiteSettings.footer.reviewsUrl);
  assert.equal(putBody.data.footer.developerName, defaultSiteSettings.footer.developerName);
  assert.equal(putBody.data.footer.developerRole, defaultSiteSettings.footer.developerRole);
  assert.equal(putBody.data.footer.developerUrl, defaultSiteSettings.footer.developerUrl);
});

test('PUT /api/admin/settings acepta payloads válidos mayores a 16 KB en Express y Netlify sin error 413', async (context) => {
  const largeValidSettings = {
    ...defaultSiteSettings,
    home: {
      ...defaultSiteSettings.home,
      trustBarItems: Array.from({ length: 6 }, (_, i) => ({
        badge: `BADGE-${i + 1}-${'B'.repeat(16)}`,
        title: `Título ${i + 1} ${'T'.repeat(48)}`,
        detail: `Detalle ${i + 1} ${'D'.repeat(145)}`,
      })),
      faqItems: Array.from({ length: 8 }, (_, i) => ({
        question: `¿Pregunta ${i + 1} ${'Q'.repeat(140)}?`,
        answer: `Respuesta ${i + 1} ${'A'.repeat(380)}`,
      })),
      howToBuySteps: Array.from({ length: 4 }, (_, i) => ({
        title: `Paso ${i + 1} ${'S'.repeat(65)}`,
        description: `Descripción ${i + 1} ${'X'.repeat(220)}`,
      })),
      directoryCards: Array.from({ length: 6 }, (_, i) => ({
        title: `Tarjeta ${i + 1} ${'C'.repeat(45)}`,
        description: `Resumen ${i + 1} ${'Y'.repeat(220)}`,
        href: '/catalogo.html',
        cta: `Ir ${i + 1} ${'Z'.repeat(30)}`,
      })),
    },
  };

  siteSettingsSchema.parse(largeValidSettings);
  const serialized = JSON.stringify(largeValidSettings);
  assert.ok(Buffer.byteLength(serialized, 'utf8') > 16 * 1024);

  const token = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);

  // 1. Express (createApp): no debe rechazar con 413 Payload Too Large; sin MongoDB responde 503 DATABASE_UNAVAILABLE.
  const expressOrigin = await startTestServer(
    createApp({
      env: {
        ...testEnv,
        NODE_ENV: 'test',
        corsOrigins: [ORIGIN],
      },
    }),
    context,
  );
  const expressRes = await fetch(`${expressOrigin}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
      'x-admin-request': '1',
      origin: ORIGIN,
    },
    body: serialized,
  });
  assert.notEqual(expressRes.status, 413);
  assert.equal(expressRes.status, 503);
  assert.equal((await expressRes.json()).error.code, 'DATABASE_UNAVAILABLE');

  // 2. Netlify (createApiHandler): persiste correctamente el payload > 16 KB.
  const store = createFakeStore();
  const mediaStore = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => mediaStore,
    env: (name) => testEnv[name],
  });
  const netlifyRes = await handler(new Request(`${ORIGIN}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
      'x-admin-request': '1',
      origin: ORIGIN,
    },
    body: serialized,
  }));
  assert.equal(netlifyRes.status, 200);
  const netlifyBody = await netlifyRes.json();
  assert.equal(netlifyBody.data.home.trustBarItems.length, 6);
  assert.equal(netlifyBody.data.home.faqItems.length, 8);
});

test('THEME_PRESETS incluye navidad-botanica y mergeSiteSettings hidrata seasonal parcial sin romper el tema base', () => {
  assert.equal(defaultSiteSettings.theme.preset, 'yungas-editorial');
  assert.deepEqual(THEME_PRESETS['navidad-botanica'], {
    label: 'Navidad Botánica (Fiestas)',
    primaryDark: '#061811',
    primaryCanopy: '#0c2b1e',
    accentLime: '#c5f542',
    accentPrimary: '#196b38',
    accentCrimson: '#c92a2a',
    paperBg: '#f5f2e6',
    surfaceBg: '#fcfaf2',
    inkColor: '#0a2017',
  });
  assert.ok(THEME_PRESETS['ano-nuevo-2027']);

  assert.equal(defaultSiteSettings.seasonal.enabled, true);
  assert.equal(defaultSiteSettings.seasonal.themeId, 'new-year');
  assert.equal(defaultSiteSettings.seasonal.campaignEpoch, '2027-new-year');
  assert.equal(defaultSiteSettings.seasonal.badge, 'Año Nuevo 2027');
  assert.equal(defaultSiteSettings.seasonal.primaryCtaHref, '/catalogo.html?categoria=combos');
  assert.equal(defaultSiteSettings.seasonal.garlandEnabled, true);
  assert.equal(defaultSiteSettings.seasonal.snowEnabled, true);
  assert.equal(defaultSiteSettings.seasonal.catalogGiftBadgeEnabled, true);
  assert.equal(defaultSiteSettings.seasonal.cartGiftOptionEnabled, true);

  const missingSeasonal = mergeSiteSettings({ storeName: 'Vivero Test' });
  assert.deepEqual(missingSeasonal.seasonal, defaultSiteSettings.seasonal);

  const partialSeasonal = mergeSiteSettings({
    seasonal: {
      enabled: false,
      badge: 'Especial Reyes',
      garlandEnabled: false,
    },
  });
  assert.equal(partialSeasonal.seasonal.enabled, false);
  assert.equal(partialSeasonal.seasonal.badge, 'Especial Reyes');
  assert.equal(partialSeasonal.seasonal.garlandEnabled, false);
  assert.equal(partialSeasonal.seasonal.snowEnabled, true);
  assert.equal(partialSeasonal.seasonal.themeId, 'new-year');
  assert.equal(partialSeasonal.seasonal.deliveryNote, defaultSiteSettings.seasonal.deliveryNote);
  assert.equal(partialSeasonal.seasonal.cartGiftOptionEnabled, true);

  const legacyUntouchedChristmas = mergeSiteSettings({
    seasonal: {
      enabled: true,
      themeId: 'christmas',
      badge: 'Especial Fiestas',
      snowEnabled: false,
    },
  });
  assert.equal(legacyUntouchedChristmas.seasonal.themeId, 'new-year');
  assert.equal(legacyUntouchedChristmas.seasonal.campaignEpoch, '2027-new-year');
  assert.equal(legacyUntouchedChristmas.seasonal.badge, 'Año Nuevo 2027');
  assert.equal(legacyUntouchedChristmas.seasonal.snowEnabled, false);

  const explicitAdminChristmas = mergeSiteSettings({
    seasonal: {
      enabled: true,
      themeId: 'christmas',
      campaignEpoch: '2027-new-year',
      badge: 'Especial Fiestas',
    },
  });
  assert.equal(explicitAdminChristmas.seasonal.themeId, 'christmas');
  assert.equal(explicitAdminChristmas.seasonal.badge, 'Especial Fiestas');

  const explicitAdminOff = mergeSiteSettings({
    seasonal: {
      enabled: false,
      themeId: 'christmas',
      badge: 'Especial Fiestas',
    },
  });
  assert.equal(explicitAdminOff.seasonal.enabled, false);
  assert.equal(explicitAdminOff.seasonal.themeId, 'christmas');
});

test('siteSettingsSchema hidrata seasonal en payload heredado y PUT /api/admin/settings persiste seasonal.enabled: false', async () => {
  const minimalLegacy = {
    storeName: defaultSiteSettings.storeName,
    city: defaultSiteSettings.city,
    whatsappNumber: defaultSiteSettings.whatsappNumber,
    whatsappDisplay: defaultSiteSettings.whatsappDisplay,
    instagramUrl: defaultSiteSettings.instagramUrl,
    instagramHandle: defaultSiteSettings.instagramHandle,
    facebookUrl: '',
    showPreviewBanner: false,
    previewBannerText: defaultSiteSettings.previewBannerText,
    heroEyebrow: defaultSiteSettings.heroEyebrow,
    heroLatInfoTitle: defaultSiteSettings.heroLatInfoTitle,
    heroLatInfoText: defaultSiteSettings.heroLatInfoText,
    heroTitlePrefix: defaultSiteSettings.heroTitlePrefix,
    heroTitleEmphasis: defaultSiteSettings.heroTitleEmphasis,
    heroTitleSuffix: defaultSiteSettings.heroTitleSuffix,
    heroLead: defaultSiteSettings.heroLead,
    priceFreezeEnabled: true,
    priceFreezeTag: defaultSiteSettings.priceFreezeTag,
    priceFreezeLabel: defaultSiteSettings.priceFreezeLabel,
    priceFreezeStartDate: defaultSiteSettings.priceFreezeStartDate,
    heroPrimaryCtaLabel: defaultSiteSettings.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel: defaultSiteSettings.heroSecondaryCtaLabel,
    featuredProductIds: defaultSiteSettings.featuredProductIds,
  };

  const parsedLegacy = siteSettingsSchema.parse(minimalLegacy);
  assert.deepEqual(parsedLegacy.seasonal, defaultSiteSettings.seasonal);
  assert.equal(parsedLegacy.seasonal.snowEnabled, true);

  const legacySeasonalWithoutSnow = { ...defaultSiteSettings.seasonal };
  delete legacySeasonalWithoutSnow.snowEnabled;
  const parsedWithoutSnow = siteSettingsSchema.parse({
    ...defaultSiteSettings,
    seasonal: legacySeasonalWithoutSnow,
  });
  assert.equal(parsedWithoutSnow.seasonal.snowEnabled, true);

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    seasonal: { ...defaultSiteSettings.seasonal, themeId: 'halloween' },
  }));

  assert.throws(() => siteSettingsSchema.parse({
    ...defaultSiteSettings,
    seasonal: { ...defaultSiteSettings.seasonal, primaryCtaHref: 'javascript:alert(1)' },
  }));

  const store = createFakeStore();
  const mediaStore = createFakeStore();
  const handler = createApiHandler({
    getSiteStore: () => store,
    getMediaStore: () => mediaStore,
    env: (name) => testEnv[name],
  });
  const token = createAdminToken({ email: testEnv.ADMIN_EMAIL, name: 'Admin' }, ADMIN_SECRET);

  const putRes = await handler(new Request(`${ORIGIN}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      cookie: `ct_admin_session=${encodeURIComponent(token)}`,
      'x-admin-request': '1',
      origin: ORIGIN,
    },
    body: JSON.stringify({
      ...defaultSiteSettings,
      seasonal: {
        ...defaultSiteSettings.seasonal,
        enabled: false,
        garlandEnabled: false,
        snowEnabled: false,
        badge: 'Temporada regular',
      },
    }),
  }));
  assert.equal(putRes.status, 200);

  const siteRes = await handler(new Request(`${ORIGIN}/api/site-data`, { method: 'GET' }));
  assert.equal(siteRes.status, 200);
  const siteBody = await siteRes.json();
  assert.equal(siteBody.data.settings.seasonal.enabled, false);
  assert.equal(siteBody.data.settings.seasonal.garlandEnabled, false);
  assert.equal(siteBody.data.settings.seasonal.snowEnabled, false);
  assert.equal(siteBody.data.settings.seasonal.badge, 'Temporada regular');
  assert.equal(siteBody.data.settings.seasonal.cartGiftOptionEnabled, true);
});

test('orderCreateSchema acepta nota de regalo de 345 caracteres y rechaza más de 360', () => {
  const giftPrefix = '🎁 REGALO DE FIESTAS — Para: Ana. Dedicatoria: ';
  const note345 = (giftPrefix + 'a'.repeat(345)).slice(0, 345);
  assert.equal(note345.length, 345);

  const parsed = orderCreateSchema.parse({
    customerName: 'Sofía',
    notes: note345,
    items: [{ id: 'combo-tres-carnivoras', name: 'Combo 3 carnívoras', price: 15000, quantity: 1 }],
  });
  assert.equal(parsed.notes, note345);

  assert.throws(() => orderCreateSchema.parse({
    customerName: 'Sofía',
    notes: 'x'.repeat(361),
    items: [{ id: 'combo-tres-carnivoras', name: 'Combo 3 carnívoras', price: 15000, quantity: 1 }],
  }));
});

test('mergeSiteSettings actualiza textos heredados de un solo juego y respeta textos personalizados', () => {
  const upgraded = mergeSiteSettings({
    home: {
      directoryCards: [
        {
          title: 'Catálogo completo',
          description: 'Descripción custom catálogo.',
          href: '/catalogo.html',
          cta: 'Abrir catálogo',
        },
        {
          title: 'Zona de juegos gratis',
          description: 'Jugá gratis en línea a Dionaea Strike con tu cuenta gratuita de Google o correo electrónico.',
          href: '/juegos.html',
          cta: 'Explorar juegos',
        },
      ],
    },
    pages: {
      juegos: {
        lead: 'Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y competir en el ranking.',
      },
    },
  });

  assert.equal(upgraded.pages.juegos.lead, defaultSiteSettings.pages.juegos.lead);
  assert.equal(upgraded.home.directoryCards[1].description, defaultSiteSettings.home.directoryCards[3].description);
  assert.equal(upgraded.home.directoryCards[0].description, 'Descripción custom catálogo.');

  const customPreserved = mergeSiteSettings({
    home: {
      directoryCards: [
        {
          title: 'Juegos del vivero',
          description: 'Texto propio editado por el administrador.',
          href: '/juegos.html',
          cta: 'Entrar',
        },
      ],
    },
    pages: {
      juegos: {
        lead: 'Bajada personalizada por el administrador.',
      },
    },
  });

  assert.equal(customPreserved.pages.juegos.lead, 'Bajada personalizada por el administrador.');
  assert.equal(customPreserved.home.directoryCards[0].description, 'Texto propio editado por el administrador.');
});

test('expiración automática estacional post-Reyes apaga tema/efectos desde 2027-01-08 00:00 ART y respeta override manual', () => {
  const beforeEnd = '2027-01-07T23:59:59-03:00';
  const atEnd = '2027-01-08T00:00:00-03:00';
  const afterEnd = '2027-01-10T12:00:00-03:00';

  assert.equal(defaultSiteSettings.seasonal.autoEndAt, SEASONAL_AUTO_END_ISO);
  assert.equal(isSeasonalExpired(defaultSiteSettings, beforeEnd), false);
  assert.equal(getActiveSeasonalTheme(defaultSiteSettings, beforeEnd), 'new-year');
  assert.equal(isHolidayActive(defaultSiteSettings, beforeEnd), true);
  assert.equal(isHolidayGarlandEnabled(defaultSiteSettings, beforeEnd), true);
  assert.equal(isHolidaySnowEnabled(defaultSiteSettings, beforeEnd), true);

  assert.equal(isSeasonalExpired(defaultSiteSettings, atEnd), true);
  assert.equal(getActiveSeasonalTheme(defaultSiteSettings, atEnd), 'off');
  assert.equal(isHolidayActive(defaultSiteSettings, atEnd), false);
  assert.equal(isHolidayGarlandEnabled(defaultSiteSettings, atEnd), false);
  assert.equal(isHolidaySnowEnabled(defaultSiteSettings, atEnd), false);

  const manualOverride = mergeSiteSettings({
    seasonal: { enabled: true, themeId: 'new-year', autoEndAt: '' },
  });
  assert.equal(isSeasonalExpired(manualOverride, afterEnd), false);
  assert.equal(getActiveSeasonalTheme(manualOverride, afterEnd), 'new-year');
  assert.equal(isHolidayActive(manualOverride, afterEnd), true);

  const legacyWithoutAutoEnd = {
    seasonal: { enabled: true, themeId: 'new-year', garlandEnabled: true, snowEnabled: true },
  };
  assert.equal(isSeasonalExpired(legacyWithoutAutoEnd, beforeEnd), false);
  assert.equal(isSeasonalExpired(legacyWithoutAutoEnd, atEnd), true);
  assert.equal(getActiveSeasonalTheme(legacyWithoutAutoEnd, atEnd), 'off');

  const customFuture = mergeSiteSettings({
    seasonal: {
      enabled: true,
      themeId: 'christmas',
      campaignEpoch: '2027-new-year',
      autoEndAt: '2027-01-20T00:00:00-03:00',
    },
  });
  assert.equal(getActiveSeasonalTheme(customFuture, afterEnd), 'christmas');
  assert.equal(getActiveSeasonalTheme(customFuture, '2027-01-20T00:00:00-03:00'), 'off');

  const basePayload = {
    storeName: defaultSiteSettings.storeName,
    city: defaultSiteSettings.city,
    whatsappNumber: defaultSiteSettings.whatsappNumber,
    whatsappDisplay: defaultSiteSettings.whatsappDisplay,
    instagramUrl: defaultSiteSettings.instagramUrl,
    instagramHandle: defaultSiteSettings.instagramHandle,
  };
  assert.throws(() => siteSettingsSchema.parse({
    ...basePayload,
    seasonal: { ...defaultSiteSettings.seasonal, autoEndAt: 'fecha-mala' },
  }));
});



