import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocalAdminCopy,
  buildLocalCareDiagnosis,
  buildLocalCatalogRecommendations,
  normalizeMatchToken,
  resolveCatalogProductMatch,
} from '../../src/utils/botanical-assistant-fallback.js';
import {
  AssistantServiceError,
  callGeminiJson,
  clearAssistantResponseCache,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_PUBLIC_DAILY_LIMIT,
  diagnoseCarnivorousPlant,
  extractBalancedJsonObject,
  generateAdminCopy,
  getArgentinaDateKey,
  getGeminiModel,
  isGeminiConfigured,
  recommendCatalogProducts,
  resolveGeminiModelChain,
} from '../src/services/gemini-assistant.js';

const sampleCatalog = [
  {
    id: 'venus-small',
    name: 'Venus atrapamoscas chica',
    species: 'Dionaea muscipula',
    description: 'Planta juvenil aclimatada.',
    price: 8000,
    category: 'venus',
    categoryLabel: 'Venus',
    image: '/images/catalog/venus-small.png',
    imageAlt: 'Venus chica',
    note: 'Maceta n.º 6',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'nepenthes-bloody',
    name: 'Nepenthes Bloody Mary',
    species: 'Nepenthes ×',
    description: 'Híbrido tropical de jarros rojos.',
    price: 22000,
    category: 'otras',
    categoryLabel: 'Otras especies',
    image: '/images/gallery/nepenthes.jpeg',
    imageAlt: 'Nepenthes',
    note: 'Colgante',
    stockStatus: 'unavailable',
    isActive: true,
  },
];

const richCatalog = [
  {
    id: 'combo-tres-carnivoras',
    name: 'Combo inicial · 3 carnívoras',
    species: 'Venus + Drosera + Sarracenia',
    description: 'Ideal para empezar en Tucumán.',
    price: 13000,
    category: 'combos',
    categoryLabel: 'Combo',
    image: '/images/catalog/combo-three-plants.jpg',
    imageAlt: 'Combo inicial',
    note: 'Maceta n.º 6',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'drosera-capensis-unidad',
    name: 'Drosera capensis',
    species: 'Drosera capensis',
    description: 'Hojas con gotas brillantes.',
    price: 5000,
    category: 'otras',
    categoryLabel: 'Drosera',
    image: '/images/catalog/drosera-single.jpg',
    imageAlt: 'Drosera capensis',
    note: 'Maceta n.º 6',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'sarracenia-adulta',
    name: 'Sarracenia adulta · Verde y rojiza',
    species: 'Sarracenia',
    description: 'Trampas de tubos altas para sol pleno.',
    price: 35000,
    category: 'otras',
    categoryLabel: 'Sarracenia',
    image: '/images/catalog/sarracenia-adult.jpg',
    imageAlt: 'Sarracenia adulta',
    note: 'Tamaño adulto',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'nepenthes-ventrata',
    name: 'Nepenthes alata',
    species: 'Nepenthes × ventrata',
    description: 'Tropical de jarros colgantes para luz brillante sin sol directo.',
    price: 24000,
    category: 'otras',
    categoryLabel: 'Nepenthes',
    image: '/images/catalog/nepenthes.jpg',
    imageAlt: 'Nepenthes',
    note: 'Colgante',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'venus-bohemian-garnet',
    name: 'Venus · Bohemian Garnet',
    species: 'Dionaea muscipula · cultivar Bohemian Garnet',
    description: 'Cultivar de colección rojo profundo.',
    price: 25000,
    category: 'especiales',
    categoryLabel: 'Cultivar',
    image: '/images/catalog/venus-bohemian-garnet.jpeg',
    imageAlt: 'Bohemian Garnet',
    note: 'Maceta n.º 8',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'sustrato-carnivoras-1l',
    name: 'Sustrato para carnívoras (1 L)',
    species: '70% turba + 30% perlita fina',
    description: 'Mezcla inerte lista para trasplante.',
    price: 3000,
    category: 'otras',
    categoryLabel: 'Sustrato',
    image: '/images/catalog/sustrato-carnivoras.jpg',
    imageAlt: 'Sustrato 1 L',
    note: '1 litro',
    stockStatus: 'available',
    isActive: true,
  },
  {
    id: 'venus-sin-stock',
    name: 'Venus sin stock',
    species: 'Dionaea muscipula',
    description: 'No disponible.',
    price: 4000,
    category: 'venus',
    categoryLabel: 'Venus',
    image: '/images/catalog/venus-small.jpg',
    imageAlt: 'Venus sin stock',
    note: 'Agotada',
    stockStatus: 'unavailable',
    isActive: true,
  },
];

test('isGeminiConfigured, getGeminiModel, resolveGeminiModelChain, DEFAULT_PUBLIC_DAILY_LIMIT y getArgentinaDateKey', () => {
  assert.equal(DEFAULT_PUBLIC_DAILY_LIMIT, 300);
  assert.equal(isGeminiConfigured({}), false);
  assert.equal(isGeminiConfigured({ GEMINI_API_KEY: 'corta' }), false);
  assert.equal(isGeminiConfigured({ GEMINI_API_KEY: 'AIzaSyTestKeyExample123456' }), true);

  assert.equal(getGeminiModel({}), DEFAULT_GEMINI_MODEL);
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'gemini-2.5-flash' }), 'gemini-2.5-flash');
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'gemini-1.5-flash' }), DEFAULT_GEMINI_MODEL);
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'gemini-2.0-flash' }), DEFAULT_GEMINI_MODEL);
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'invalido con espacios!' }), DEFAULT_GEMINI_MODEL);

  assert.deepEqual(resolveGeminiModelChain('gemini-2.0-flash', {}), [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
  ]);
  assert.deepEqual(
    resolveGeminiModelChain('gemini-3.5-flash-lite', {
      GEMINI_FALLBACK_MODELS: 'gemini-3.5-flash-lite, gemini-1.5-pro, gemini-3.1-flash-lite, gemini-2.5-flash',
    }),
    ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'],
  );

  // 2026-11-26T02:00:00Z corresponde a las 23:00 del 25/11 en Argentina (UTC-3).
  assert.equal(getArgentinaDateKey(new Date('2026-11-26T02:00:00Z')), '2026-11-25');
});

test('diagnoseCarnivorousPlant envía header x-goog-api-key, imagen multimodal, mode ai y filtra productos no disponibles', async () => {
  let capturedUrl = '';
  let capturedHeaders = null;
  let capturedBody = null;

  const mockFetch = async (url, init) => {
    capturedUrl = String(url);
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                severity: 'leve',
                summary: 'Las trampas viejas negras suelen ser recambio natural si el centro sigue verde.',
                possibleCauses: ['Recambio natural de trampas'],
                steps: ['Cortá solo la parte negra seca con tijera limpia.'],
                avoid: ['No uses agua de la canilla'],
                tucumanTip: 'En siestas de verano tucumano evitá sol directo entre las 12 y 16 h.',
                recommendedProductIds: ['venus-small', 'Venus atrapamoscas chica', 'nepenthes-bloody', 'inventado'],
              }),
            }],
          },
        }],
      }),
    };
  };

  const result = await diagnoseCarnivorousPlant({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.5-flash-lite',
    question: 'Tiene hojas negras viejas en la base',
    species: 'Venus atrapamoscas',
    image: { contentType: 'image/jpeg', dataBase64: 'AAAA' },
    catalogProducts: sampleCatalog,
    fetchImpl: mockFetch,
  });

  assert.equal(capturedUrl.includes('AIzaSySecretKeyNoLeak'), false);
  assert.equal(capturedHeaders['x-goog-api-key'], 'AIzaSySecretKeyNoLeak');
  assert.equal(capturedBody.contents[0].parts.length, 2);
  assert.equal(capturedBody.contents[0].parts[1].inlineData.mimeType, 'image/jpeg');
  assert.equal(result.severity, 'leve');
  assert.equal(result.mode, 'ai');
  assert.deepEqual(result.recommendedProducts.map((p) => p.id), ['venus-small']);
});

test('recommendCatalogProducts hidrata productos del catálogo, descarta IDs inexistentes y agrega mode ai', async () => {
  const result = await recommendCatalogProducts({
    apiKey: 'AIzaSySecretKeyNoLeak',
    query: 'Balcón con 3 horas de sol en Yerba Buena',
    sunlight: 'sol-parcial',
    experience: 'principiante',
    budgetMaxARS: 12000,
    catalogProducts: sampleCatalog,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                intro: 'Para empezar en balcón te conviene esta Venus.',
                recommendations: [
                  { productId: 'venus-small', reason: 'Ideal para sol suave de mañana.', careSummary: 'Bandeja con agua de lluvia.' },
                  { productId: 'no-existe', reason: 'Alucinación', careSummary: 'Nada' },
                ],
                generalTip: 'Aclimatá al sol gradualmente.',
              }),
            }],
          },
        }],
      }),
    }),
  });

  assert.equal(result.mode, 'ai');
  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].product.price, 8000);
  assert.equal(result.recommendations[0].product.name, 'Venus atrapamoscas chica');
});

test('recommendCatalogProducts completa recomendaciones desde fallback local si IA solo devolvió IDs inválidos', async () => {
  const result = await recommendCatalogProducts({
    apiKey: 'AIzaSySecretKeyNoLeak',
    query: 'Quiero una planta para luz brillante sin sol directo',
    sunlight: 'luz-brillante-sin-sol',
    experience: 'principiante',
    catalogProducts: richCatalog,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                intro: 'Te recomiendo estas opciones.',
                recommendations: [
                  { productId: 'id-inexistente-999', reason: 'No existe', careSummary: 'Nada' },
                ],
                generalTip: 'Usá agua de lluvia.',
              }),
            }],
          },
        }],
      }),
    }),
  });

  assert.equal(result.mode, 'ai');
  assert.ok(result.recommendations.length >= 1);
  assert.equal(result.recommendations[0].productId, 'nepenthes-ventrata');
});

test('generateAdminCopy devuelve mode ai, título, descripción, alt SEO y captions y sanitiza errores 429/401', async () => {
  const copy = await generateAdminCopy({
    apiKey: 'AIzaSySecretKeyNoLeak',
    target: 'product',
    name: 'Venus chica',
    species: 'Dionaea muscipula',
    price: 8000,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: '```json\n{"suggestedTitle":"Venus atrapamoscas juvenil","description":"Cultivada en Tucumán con trampas activas.","altText":"Venus atrapamoscas verde en maceta negra.","instagramCaption":"Sumá una Venus a tu balcón #CarnivorasTucuman","whatsappPitch":"Tenemos Venus chicas disponibles a $8.000."}\n```',
            }],
          },
        }],
      }),
    }),
  });

  assert.equal(copy.mode, 'ai');
  assert.equal(copy.suggestedTitle, 'Venus atrapamoscas juvenil');
  assert.match(copy.instagramCaption, /CarnivorasTucuman/);

  await assert.rejects(
    () => diagnoseCarnivorousPlant({
      apiKey: 'AIzaSySecretKeyNoLeak',
      question: '¿Cómo la riego?',
      fetchImpl: async () => ({ ok: false, status: 429 }),
    }),
    (err) => err instanceof AssistantServiceError && err.status === 429 && !err.message.includes('AIzaSy'),
  );

  let authCalls = 0;
  await assert.rejects(
    () => callGeminiJson({
      apiKey: 'AIzaSySecretKeyNoLeak',
      model: 'gemini-3.5-flash-lite',
      systemInstruction: 'System',
      userText: 'User',
      retryDelayMs: 0,
      fetchImpl: async () => {
        authCalls += 1;
        return { ok: false, status: 401, text: async () => 'invalid key' };
      },
    }),
    (err) => err instanceof AssistantServiceError && err.status === 503 && err.code === 'ASSISTANT_UNAVAILABLE',
  );
  assert.equal(authCalls, 1);
});

test('gemini-3.5-flash-lite omite temperature, usa maxOutputTokens 2048 + thinkingConfig y reintenta 503 una vez', async () => {
  const seenConfigs = [];
  let attempts = 0;

  const res35 = await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.5-flash-lite',
    systemInstruction: 'System',
    userText: 'User',
    retryDelayMs: 0,
    fetchImpl: async (_url, init) => {
      attempts += 1;
      const body = JSON.parse(init.body);
      seenConfigs.push(body.generationConfig);
      if (attempts === 1) {
        return { ok: false, status: 503, text: async () => 'temporarily unavailable' };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      };
    },
  });

  assert.equal(attempts, 2);
  assert.equal(res35.ok, true);
  assert.equal('temperature' in seenConfigs[0], false);
  assert.equal(seenConfigs[0].maxOutputTokens, 2048);
  assert.deepEqual(seenConfigs[0].thinkingConfig, { thinkingLevel: 'MINIMAL' });

  let legacyConfig = null;
  await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-2.5-flash',
    systemInstruction: 'System',
    userText: 'User',
    temperature: 0.4,
    retryDelayMs: 0,
    fetchImpl: async (_url, init) => {
      legacyConfig = JSON.parse(init.body).generationConfig;
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      };
    },
  });
  assert.equal(legacyConfig.temperature, 0.4);
  assert.equal(legacyConfig.maxOutputTokens, 2048);
  assert.deepEqual(legacyConfig.thinkingConfig, { thinkingBudget: 0 });

  let g37Config = null;
  await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.7-flash',
    systemInstruction: 'System',
    userText: 'User',
    temperature: 0.4,
    retryDelayMs: 0,
    fetchImpl: async (_url, init) => {
      g37Config = JSON.parse(init.body).generationConfig;
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      };
    },
  });
  assert.equal('temperature' in g37Config, false);
  assert.deepEqual(g37Config.thinkingConfig, { thinkingLevel: 'LOW' });
});

test('multi-model failover ante 429, 404, 503 y MAX_TOKENS', async () => {
  const calledModels = [];
  const res = await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.5-flash-lite',
    envConfig: { GEMINI_FALLBACK_MODELS: 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite' },
    systemInstruction: 'System',
    userText: 'User',
    retryDelayMs: 0,
    fetchImpl: async (url) => {
      const modelMatch = String(url).match(/models\/([^:]+):generateContent/);
      const m = modelMatch ? decodeURIComponent(modelMatch[1]) : 'unknown';
      calledModels.push(m);
      if (calledModels.length === 1) return { ok: false, status: 429, text: async () => 'quota' };
      if (calledModels.length === 2) return { ok: false, status: 404, text: async () => 'not found' };
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"fallback":"ok"}' }] } }],
        }),
      };
    },
  });

  assert.deepEqual(res, { fallback: 'ok' });
  assert.deepEqual(calledModels, [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
  ]);

  const maxTokenCalls = [];
  const resAfterTrunc = await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.5-flash-lite',
    retryDelayMs: 0,
    fetchImpl: async (url) => {
      const modelMatch = String(url).match(/models\/([^:]+):generateContent/);
      maxTokenCalls.push(modelMatch ? decodeURIComponent(modelMatch[1]) : 'unknown');
      if (maxTokenCalls.length === 1) {
        return {
          ok: true,
          json: async () => ({
            candidates: [{
              finishReason: 'MAX_TOKENS',
              content: { parts: [{ text: '{"partial":' }] },
            }],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"recovered":true}' }] } }],
        }),
      };
    },
  });
  assert.deepEqual(resAfterTrunc, { recovered: true });
  assert.deepEqual(maxTokenCalls, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);

  const retry503Models = [];
  const res503 = await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-3.5-flash-lite',
    retryDelayMs: 0,
    fetchImpl: async (url) => {
      const modelMatch = String(url).match(/models\/([^:]+):generateContent/);
      retry503Models.push(modelMatch ? decodeURIComponent(modelMatch[1]) : 'unknown');
      if (retry503Models.length <= 2) {
        return { ok: false, status: 503, text: async () => 'overloaded' };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"via":"secondary"}' }] } }],
        }),
      };
    },
  });
  assert.deepEqual(res503, { via: 'secondary' });
  assert.deepEqual(retry503Models, [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
  ]);
});

test('400 self-heal reintenta el mismo modelo quitando thinkingConfig y temperature', async () => {
  const configs = [];
  const res = await callGeminiJson({
    apiKey: 'AIzaSySecretKeyNoLeak',
    model: 'gemini-2.5-flash',
    temperature: 0.4,
    retryDelayMs: 0,
    fetchImpl: async (_url, init) => {
      configs.push(JSON.parse(init.body).generationConfig);
      if (configs.length === 1) {
        return { ok: false, status: 400, text: async () => 'Unsupported field thinkingConfig' };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"healed":true}' }] } }],
        }),
      };
    },
  });

  assert.deepEqual(res, { healed: true });
  assert.equal(configs.length, 2);
  assert.ok('thinkingConfig' in configs[0]);
  assert.equal(configs[0].temperature, 0.4);
  assert.equal('thinkingConfig' in configs[1], false);
  assert.equal('temperature' in configs[1], false);
});

test('extractBalancedJsonObject tolera prosa, markdown fences, llaves anidadas y caracteres de control', () => {
  const messy = 'Aquí tenés el diagnóstico:\n```json\n{"summary":"Línea 1\nLínea 2\tcon \\"comillas\\" y {nota}","nested":{"ok":true}}\n```\nSaludos del vivero.';
  const parsed = extractBalancedJsonObject(messy);
  assert.equal(parsed.summary, 'Línea 1\nLínea 2\tcon "comillas" y {nota}');
  assert.deepEqual(parsed.nested, { ok: true });

  const withBell = '{"msg":"hola\x07mundo"}';
  assert.deepEqual(extractBalancedJsonObject(withBell), { msg: 'hola\x07mundo' });

  assert.throws(() => extractBalancedJsonObject('sin objeto json aquí'));
});

test('normalizeMatchToken y resolveCatalogProductMatch manejan acentos, nombres y ambigüedad', () => {
  assert.equal(normalizeMatchToken('  Venus · Acción_Rápida!  '), 'venus-accion-rapida');

  assert.equal(resolveCatalogProductMatch('venus-bohemian-garnet', richCatalog)?.id, 'venus-bohemian-garnet');
  assert.equal(resolveCatalogProductMatch('VENUS BOHEMIAN GARNET', richCatalog)?.id, 'venus-bohemian-garnet');
  assert.equal(resolveCatalogProductMatch('bohemian garnet', richCatalog)?.id, 'venus-bohemian-garnet');
  assert.equal(resolveCatalogProductMatch('Sustrato para carnívoras (1 L)', richCatalog)?.id, 'sustrato-carnivoras-1l');
  // Ambiguo: hay más de un producto que contiene "venus".
  assert.equal(resolveCatalogProductMatch('venus', richCatalog), null);
  // Demasiado corto (< 5 chars).
  assert.equal(resolveCatalogProductMatch('sarr', richCatalog), null);
  // Inexistente.
  assert.equal(resolveCatalogProductMatch('no-existe', richCatalog), null);
});

test('botanical-assistant-fallback: reglas de cuidado en Tucumán, recomendador y copy admin', () => {
  const rot = buildLocalCareDiagnosis({
    question: 'El rizoma está negro y blando con mal olor',
    species: 'Venus atrapamoscas',
    hasImage: true,
    catalogProducts: richCatalog,
  });
  assert.equal(rot.severity, 'urgente');
  assert.equal(rot.mode, 'local-guide');
  assert.match(rot.summary, /WhatsApp/);
  assert.equal(rot.recommendedProducts[0]?.id, 'sustrato-carnivoras-1l');
  assert.ok(rot.steps.length >= 2 && rot.steps.length <= 5);

  const tapWater = buildLocalCareDiagnosis({
    question: 'La regué con agua de la canilla y está en tierra común con maceta de barro',
    catalogProducts: richCatalog,
  });
  assert.equal(tapWater.severity, 'urgente');
  assert.equal(tapWater.recommendedProducts[0]?.id, 'sustrato-carnivoras-1l');

  const oldTraps = buildLocalCareDiagnosis({
    question: 'Trampas viejas negras pero del centro siguen saliendo hojas verdes',
    species: 'Venus atrapamoscas',
    catalogProducts: richCatalog,
  });
  assert.equal(oldTraps.severity, 'leve');

  const noDew = buildLocalCareDiagnosis({
    question: 'Mi Drosera está sin rocío y sin gotitas',
    species: 'Drosera capensis',
    catalogProducts: richCatalog,
  });
  assert.equal(noDew.severity, 'atencion');
  assert.match(noDew.tucumanTip, /Zonda/i);

  const noPitchers = buildLocalCareDiagnosis({
    question: 'Hace semanas está sin jarros y con jarros secos',
    species: 'Nepenthes',
    catalogProducts: richCatalog,
  });
  assert.equal(noPitchers.severity, 'atencion');

  const heat = buildLocalCareDiagnosis({
    question: 'A la siesta con 40 grados se le quemaron bordes marrones',
    catalogProducts: richCatalog,
  });
  assert.equal(heat.severity, 'atencion');
  assert.match(heat.tucumanTip, /08:00/);

  const pest = buildLocalCareDiagnosis({
    question: 'Tiene pulgón y un poco de moho blanco',
    catalogProducts: richCatalog,
  });
  assert.equal(pest.severity, 'atencion');

  const dormancy = buildLocalCareDiagnosis({
    question: 'Entró en dormancia de invierno',
    species: 'Dionaea',
    catalogProducts: richCatalog,
  });
  assert.equal(dormancy.severity, 'leve');

  const food = buildLocalCareDiagnosis({
    question: 'Le quise dar de comer carne y queso',
    catalogProducts: richCatalog,
  });
  assert.equal(food.severity, 'atencion');

  const generalSarracenia = buildLocalCareDiagnosis({
    question: '¿Cómo la cuido todos los días?',
    species: 'Sarracenia',
    catalogProducts: richCatalog,
  });
  assert.equal(generalSarracenia.severity, 'leve');

  // Recomendador: luz brillante sin sol -> prioriza Nepenthes.
  const indoorRec = buildLocalCatalogRecommendations({
    query: 'Para departamento luminoso',
    sunlight: 'luz-brillante-sin-sol',
    experience: 'principiante',
    catalogProducts: richCatalog,
  });
  assert.equal(indoorRec.mode, 'local-guide');
  assert.equal(indoorRec.recommendations[0]?.productId, 'nepenthes-ventrata');
  assert.ok(indoorRec.recommendations[0]?.product?.formattedPrice);

  // Recomendador: coleccionista + sol directo -> prioriza adult Sarracenia y cultivar.
  const collectorRec = buildLocalCatalogRecommendations({
    query: 'Busco algo de colección',
    sunlight: 'sol-directo',
    experience: 'coleccionista',
    catalogProducts: richCatalog,
  });
  const topCollectorIds = collectorRec.recommendations.slice(0, 2).map((item) => item.productId);
  assert.ok(topCollectorIds.includes('sarracenia-adulta'));
  assert.ok(topCollectorIds.includes('venus-bohemian-garnet'));

  // Recomendador: dentro de presupuesto -> nunca devuelve productos sobre el tope.
  const inBudgetRec = buildLocalCatalogRecommendations({
    query: 'Primera planta para balcón',
    sunlight: 'sol-parcial',
    experience: 'principiante',
    budgetMaxARS: 13000,
    catalogProducts: richCatalog,
  });
  assert.ok(inBudgetRec.recommendations.length >= 1);
  assert.ok(inBudgetRec.recommendations.every((item) => item.product.price <= 13000));
  const topInBudgetIds = inBudgetRec.recommendations.slice(0, 2).map((item) => item.productId);
  assert.ok(topInBudgetIds.includes('combo-tres-carnivoras'));
  assert.ok(topInBudgetIds.includes('drosera-capensis-unidad'));

  // Recomendador: consulta por sustrato -> prioriza sustrato.
  const substrateRec = buildLocalCatalogRecommendations({
    query: 'Necesito sustrato y turba para trasplantar',
    catalogProducts: richCatalog,
  });
  assert.equal(substrateRec.recommendations[0]?.productId, 'sustrato-carnivoras-1l');

  // Recomendador: presupuesto menor al catálogo -> devuelve 1-2 más económicos y lo aclara.
  const lowBudgetRec = buildLocalCatalogRecommendations({
    query: 'Quiero empezar',
    budgetMaxARS: 2000,
    catalogProducts: richCatalog,
  });
  assert.ok(lowBudgetRec.recommendations.length >= 1 && lowBudgetRec.recommendations.length <= 2);
  assert.equal(lowBudgetRec.recommendations[0]?.productId, 'sustrato-carnivoras-1l');
  assert.match(lowBudgetRec.intro, /2\.000/);

  // Recomendador: catálogo vacío.
  const emptyRec = buildLocalCatalogRecommendations({ query: 'Hola', catalogProducts: [] });
  assert.equal(emptyRec.mode, 'local-guide');
  assert.deepEqual(emptyRec.recommendations, []);

  // Admin copy
  const draft = buildLocalAdminCopy({
    target: 'product',
    name: 'Venus Bohemian Garnet',
    species: 'Dionaea muscipula',
    category: 'especiales',
    price: 25000,
    note: 'Maceta n.º 8',
  });
  assert.equal(draft.mode, 'local-guide');
  assert.match(draft.instagramCaption, /#CarnivorasTucuman/);
  assert.match(draft.instagramCaption, /#PlantasCarnivoras/);
  assert.match(draft.whatsappPitch, /25\.000/);

  const galleryDraft = buildLocalAdminCopy({
    target: 'gallery',
    name: 'Jarros al amanecer',
    species: 'Nepenthes',
  });
  assert.equal(galleryDraft.mode, 'local-guide');
  assert.match(galleryDraft.instagramCaption, /#CarnivorasTucuman #PlantasCarnivoras/);

  assert.doesNotThrow(() => clearAssistantResponseCache());
});
