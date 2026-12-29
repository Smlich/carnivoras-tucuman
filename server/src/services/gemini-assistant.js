import {
  buildLocalCatalogRecommendations,
  normalizeMatchToken,
  resolveCatalogProductMatch,
} from '../../../src/utils/botanical-assistant-fallback.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
];
export const DEFAULT_PUBLIC_DAILY_LIMIT = 300;
export const DEFAULT_ADMIN_DAILY_LIMIT = 80;

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,64}$/i;
const RETIRED_MODEL_PATTERN = /^gemini-(?:1\.|2\.0)/i;
const RESPONSE_CACHE_TTL_MS = 10 * 60_000;
const RESPONSE_CACHE_MAX_ENTRIES = 120;

const responseCache = new Map();

export function clearAssistantResponseCache() {
  responseCache.clear();
}

function getCachedResponse(cacheKey) {
  const entry = responseCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(cacheKey);
    return null;
  }
  responseCache.delete(cacheKey);
  responseCache.set(cacheKey, entry);
  return structuredClone(entry.value);
}

function setCachedResponse(cacheKey, value) {
  if (responseCache.has(cacheKey)) {
    responseCache.delete(cacheKey);
  }
  while (responseCache.size >= RESPONSE_CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
  responseCache.set(cacheKey, {
    value: structuredClone(value),
    expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
  });
}

function buildCatalogSignature(eligibleCatalog) {
  return eligibleCatalog
    .map((product) => `${product.id}:${product.price ?? ''}:${product.stockStatus || 'ask'}`)
    .join('|');
}

export class AssistantServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AssistantServiceError';
    this.status = status;
    this.code = code;
  }
}

export function isGeminiConfigured(envConfig = {}) {
  return Boolean(typeof envConfig.GEMINI_API_KEY === 'string' && envConfig.GEMINI_API_KEY.trim().length >= 10);
}

function sanitizePrimaryModel(model) {
  const candidate = typeof model === 'string' ? model.trim() : '';
  if (!candidate || !MODEL_NAME_PATTERN.test(candidate) || RETIRED_MODEL_PATTERN.test(candidate)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return candidate;
}

export function getGeminiModel(envConfig = {}) {
  return sanitizePrimaryModel(envConfig.GEMINI_MODEL);
}

export function resolveGeminiModelChain(model, envConfig = {}) {
  const primary = sanitizePrimaryModel(model ?? envConfig?.GEMINI_MODEL);
  const rawFallbacks = envConfig?.GEMINI_FALLBACK_MODELS || process.env.GEMINI_FALLBACK_MODELS;

  let fallbackCandidates = DEFAULT_GEMINI_FALLBACK_MODELS;
  if (typeof rawFallbacks === 'string' && rawFallbacks.trim()) {
    const parsed = rawFallbacks
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item && MODEL_NAME_PATTERN.test(item) && !RETIRED_MODEL_PATTERN.test(item));
    if (parsed.length > 0) {
      fallbackCandidates = parsed;
    }
  } else if (Array.isArray(rawFallbacks) && rawFallbacks.length > 0) {
    const parsed = rawFallbacks
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item && MODEL_NAME_PATTERN.test(item) && !RETIRED_MODEL_PATTERN.test(item));
    if (parsed.length > 0) {
      fallbackCandidates = parsed;
    }
  }

  const seen = new Set();
  const chain = [];
  for (const candidate of [primary, ...fallbackCandidates]) {
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    chain.push(candidate);
  }
  return chain;
}

export function getGeminiDailyLimit(envConfig = {}) {
  const raw = envConfig.GEMINI_DAILY_LIMIT;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 10_000) {
    return parsed;
  }
  return DEFAULT_PUBLIC_DAILY_LIMIT;
}

export function getArgentinaDateKey(date = new Date()) {
  const argentinaMs = date.getTime() - 3 * 60 * 60 * 1000;
  return new Date(argentinaMs).toISOString().slice(0, 10);
}

export function extractBalancedJsonObject(rawText) {
  const text = String(rawText ?? '');
  let searchFrom = 0;

  while (searchFrom < text.length) {
    const start = text.indexOf('{', searchFrom);
    if (start === -1) break;

    let depth = 0;
    let inString = false;
    let escaped = false;
    let out = '';
    let matchedEnd = -1;

    for (let i = start; i < text.length; i += 1) {
      const ch = text[i];
      const code = ch.charCodeAt(0);

      if (inString) {
        if (escaped) {
          out += ch;
          escaped = false;
        } else if (ch === '\\') {
          out += ch;
          escaped = true;
        } else if (ch === '"') {
          out += ch;
          inString = false;
        } else if (code < 0x20) {
          if (ch === '\n') out += '\\n';
          else if (ch === '\r') out += '\\r';
          else if (ch === '\t') out += '\\t';
          else if (ch === '\b') out += '\\b';
          else if (ch === '\f') out += '\\f';
          else out += `\\u${code.toString(16).padStart(4, '0')}`;
        } else {
          out += ch;
        }
      } else {
        if (ch === '"') {
          out += ch;
          inString = true;
        } else if (ch === '{') {
          depth += 1;
          out += ch;
        } else if (ch === '}') {
          depth -= 1;
          out += ch;
          if (depth === 0) {
            matchedEnd = i;
            break;
          }
        } else {
          out += ch;
        }
      }
    }

    if (matchedEnd !== -1) {
      try {
        const parsed = JSON.parse(out);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Seguir buscando si el primer bloque entre llaves no era JSON válido (ej. prosa previa).
      }
    }

    searchFrom = start + 1;
  }

  throw new SyntaxError('No balanced JSON object found in model output.');
}

function clampString(value, maxLength, fallback = '') {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return fallback;
  return text.length > maxLength ? text.slice(0, maxLength).trim() : text;
}

function clampStringArray(items, maxItems, maxLength) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => clampString(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function formatCatalogSummaryItem(product) {
  return {
    id: product.id,
    name: product.name,
    species: product.species,
    category: product.category,
    categoryLabel: product.categoryLabel,
    priceARS: product.price,
    note: product.note,
    stockStatus: product.stockStatus || 'ask',
    description: clampString(product.description, 180),
  };
}

function hydratePublicProduct(product) {
  return {
    id: product.id,
    name: product.name,
    species: product.species,
    description: product.description,
    price: product.price,
    category: product.category,
    categoryLabel: product.categoryLabel,
    image: product.image,
    imageAlt: product.imageAlt,
    note: product.note,
    stockStatus: product.stockStatus || 'ask',
  };
}

function shouldOmitTemperature(modelName) {
  return /^gemini-3\.(?:[5-9]|\d{2})/i.test(String(modelName || '').trim());
}

function getThinkingConfigForModel(modelName) {
  const normalized = String(modelName || '').trim().toLowerCase();
  if (/^gemini-3\.[7-9]/.test(normalized)) {
    return { thinkingLevel: 'LOW' };
  }
  if (/^gemini-3\.(?:1|5|6)/.test(normalized) || /^gemini-3-flash/.test(normalized)) {
    return { thinkingLevel: 'MINIMAL' };
  }
  if (/^gemini-2\.5/.test(normalized)) {
    return { thinkingBudget: 0 };
  }
  return null;
}

function buildGenerationConfig({
  modelName,
  responseSchema,
  maxOutputTokens,
  temperature,
  stripOptionalConfig = false,
}) {
  const config = {
    responseMimeType: 'application/json',
    responseSchema,
    maxOutputTokens,
  };

  let sentOptionalConfig = false;
  if (!stripOptionalConfig) {
    if (!shouldOmitTemperature(modelName) && typeof temperature === 'number') {
      config.temperature = temperature;
      sentOptionalConfig = true;
    }
    const thinkingConfig = getThinkingConfigForModel(modelName);
    if (thinkingConfig) {
      config.thinkingConfig = thinkingConfig;
      sentOptionalConfig = true;
    }
  }

  return { generationConfig: config, sentOptionalConfig };
}

export async function callGeminiJson({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  envConfig = {},
  fallbackModels,
  systemInstruction,
  userText,
  image = null,
  responseSchema,
  maxOutputTokens = 2048,
  temperature = 0.35,
  retryDelayMs = 150,
  totalTimeoutMs = 8_200,
  fetchImpl = globalThis.fetch,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new AssistantServiceError(503, 'ASSISTANT_UNAVAILABLE', 'El asistente no está disponible en este momento.');
  }

  const effectiveEnv = fallbackModels
    ? { ...envConfig, GEMINI_FALLBACK_MODELS: Array.isArray(fallbackModels) ? fallbackModels.join(',') : fallbackModels }
    : envConfig;
  const modelChain = resolveGeminiModelChain(model, effectiveEnv);

  const hasImagePart = Boolean(image?.contentType && image?.dataBase64);
  const parts = [{ text: String(userText || '') }];
  if (hasImagePart) {
    parts.push({
      inlineData: {
        mimeType: image.contentType,
        data: image.dataBase64,
      },
    });
  }

  const transientRetryStatuses = new Set([502, 503, 504]);
  const startedAt = Date.now();
  let lastStatus = 502;

  for (let modelIndex = 0; modelIndex < modelChain.length; modelIndex += 1) {
    const currentModel = modelChain[modelIndex];
    let usedTransientRetry = false;
    let usedConfigHealRetry = false;
    let stripOptionalConfig = false;

    while (true) {
      const remainingMs = totalTimeoutMs - (Date.now() - startedAt);
      if (remainingMs <= 150) {
        modelIndex = modelChain.length;
        break;
      }

      const attemptTimeoutMs = Math.max(200, Math.min(remainingMs, hasImagePart ? 6_200 : 4_800));
      const { generationConfig, sentOptionalConfig } = buildGenerationConfig({
        modelName: currentModel,
        responseSchema,
        maxOutputTokens,
        temperature,
        stripOptionalConfig,
      });

      const requestBody = JSON.stringify({
        systemInstruction: {
          parts: [{ text: String(systemInstruction || '') }],
        },
        contents: [
          {
            role: 'user',
            parts,
          },
        ],
        generationConfig,
      });

      let response;
      try {
        response = await fetchImpl(`${GEMINI_API_BASE}/${encodeURIComponent(currentModel)}:generateContent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': String(apiKey).trim(),
          },
          body: requestBody,
          signal: AbortSignal.timeout(attemptTimeoutMs),
        });
      } catch (networkError) {
        lastStatus = 502;
        const remainingAfter = totalTimeoutMs - (Date.now() - startedAt);
        if (modelIndex === 0 && !usedTransientRetry && remainingAfter > 3_000) {
          usedTransientRetry = true;
          if (retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
          continue;
        }
        console.error('Gemini API network error:', { model: currentModel, message: networkError?.message || 'network failure' });
        break;
      }

      if (!response.ok) {
        let detail = '';
        try {
          const errText = await response.text?.();
          detail = String(errText || '').slice(0, 240);
        } catch {
          detail = '';
        }
        console.error('Gemini API upstream error:', { status: response.status, model: currentModel, detail });
        lastStatus = response.status;

        if (response.status === 401 || response.status === 403) {
          throw new AssistantServiceError(503, 'ASSISTANT_UNAVAILABLE', 'El asistente botánico no está disponible temporalmente.');
        }

        if (response.status === 400 && sentOptionalConfig && !usedConfigHealRetry) {
          usedConfigHealRetry = true;
          stripOptionalConfig = true;
          continue;
        }

        if (transientRetryStatuses.has(response.status) && modelIndex === 0 && !usedTransientRetry) {
          const remainingAfter = totalTimeoutMs - (Date.now() - startedAt);
          if (remainingAfter > 3_000) {
            usedTransientRetry = true;
            if (retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
            continue;
          }
        }

        // Fail over immediately on 404, 429, 500, unresolved 400, or after primary retry.
        break;
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        lastStatus = 502;
        break;
      }

      const candidate = payload?.candidates?.[0];
      const finishReason = candidate?.finishReason;
      const candidateParts = candidate?.content?.parts;
      const rawText = Array.isArray(candidateParts)
        ? candidateParts.map((part) => (!part?.thought && typeof part?.text === 'string' ? part.text : '')).join('\n')
        : '';

      if (finishReason === 'MAX_TOKENS' || !rawText.trim()) {
        console.error('Gemini API incomplete candidate:', { model: currentModel, finishReason: finishReason || 'EMPTY' });
        lastStatus = 502;
        break;
      }

      try {
        return extractBalancedJsonObject(rawText);
      } catch {
        console.error('Gemini API invalid JSON output:', { model: currentModel, preview: rawText.slice(0, 160) });
        lastStatus = 502;
        break;
      }
    }
  }

  if (lastStatus === 429) {
    throw new AssistantServiceError(429, 'ASSISTANT_BUSY', 'El asistente está recibiendo muchas consultas. Esperá un momento o escribinos por WhatsApp.');
  }
  throw new AssistantServiceError(502, 'ASSISTANT_ERROR', 'No pudimos procesar la consulta botánica en este momento.');
}

const CARE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    severity: { type: 'STRING', enum: ['leve', 'atencion', 'urgente'] },
    summary: { type: 'STRING' },
    possibleCauses: { type: 'ARRAY', items: { type: 'STRING' } },
    steps: { type: 'ARRAY', items: { type: 'STRING' } },
    avoid: { type: 'ARRAY', items: { type: 'STRING' } },
    tucumanTip: { type: 'STRING' },
    recommendedProductIds: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['severity', 'summary', 'possibleCauses', 'steps', 'avoid', 'tucumanTip', 'recommendedProductIds'],
};

export async function diagnoseCarnivorousPlant({
  apiKey,
  model,
  envConfig = {},
  fallbackModels,
  question,
  species = '',
  locationContext = '',
  image = null,
  catalogProducts = [],
  fetchImpl = globalThis.fetch,
}) {
  const eligibleCatalog = (Array.isArray(catalogProducts) ? catalogProducts : [])
    .filter((product) => product && product.isActive !== false && product.stockStatus !== 'unavailable');

  const canUseCache = !image && fetchImpl === globalThis.fetch;
  const effectiveEnv = fallbackModels
    ? { ...envConfig, GEMINI_FALLBACK_MODELS: Array.isArray(fallbackModels) ? fallbackModels.join(',') : fallbackModels }
    : envConfig;
  const cacheKey = canUseCache
    ? JSON.stringify([
      'care',
      resolveGeminiModelChain(model, effectiveEnv).join(','),
      normalizeMatchToken(question),
      normalizeMatchToken(species),
      normalizeMatchToken(locationContext),
      buildCatalogSignature(eligibleCatalog),
    ])
    : '';

  if (canUseCache) {
    const cached = getCachedResponse(cacheKey);
    if (cached) return cached;
  }

  const systemInstruction = [
    'Sos el Doctor de Carnívoras de Carnívoras Tucumán (San Miguel de Tucumán, Argentina).',
    'Respondés siempre en español argentino natural (usá voseo: "regá", "ubicá", "evitá", "fijate"), con tono claro, cercano y práctico.',
    'Respondés únicamente sobre cultivo, diagnóstico y cuidados de plantas carnívoras.',
    'Reglas botánicas del vivero:',
    '- Agua pura (< 50 ppm): lluvia, destilada o de ósmosis inversa. Nunca agua de canilla, mineral ni hervida (hervir concentra sales).',
    '- Sustrato inerte: musgo sphagnum, turba rubia ácida sin fertilizantes o perlita. Nunca tierra común, compost ni abonos.',
    '- Luz en Tucumán: Dionaea (Venus), Drosera y Sarracenia necesitan buena luz solar aclimatada; en días extremos de verano tucumano usar media sombra o evitar sol directo de 12 a 16 h para no hervir el agua de la bandeja. Nepenthes y Pinguicula van con luz brillante filtrada sin sol fuerte directo.',
    '- Riego por bandeja: recomendado para Venus, Drosera y Sarracenia; Nepenthes se riega por arriba sin encharcar; Pinguicula moderado sin mojar el centro.',
    '- Hábitos clave: no dar carne/fiambre, no cerrar trampas de Venus con los dedos, respetar reposo/hibernación invernal en especies templadas.',
    'Si el usuario adjunta una foto que no muestra una planta o es borrosa, indicalo con amabilidad en `summary` y pedí una foto con luz natural o consulta por WhatsApp.',
    'Para `recommendedProductIds`, elegí entre 0 y 2 IDs exactos de la lista entregada solo si realmente aportan al caso (si ninguno aplica, devolvé []).',
  ].join('\n');

  const catalogListText = eligibleCatalog.length > 0
    ? JSON.stringify(eligibleCatalog.map(formatCatalogSummaryItem))
    : '[]';

  const userText = [
    `Especie indicada: ${species || 'No especificada'}`,
    `Ubicación / luz / riego actual: ${locationContext || 'No especificado'}`,
    `Foto adjunta: ${image ? 'Sí' : 'No'}`,
    `Consulta del cultivador: ${question}`,
    `Productos disponibles para recomendar (solo usar estos IDs si aplica): ${catalogListText}`,
  ].join('\n');

  const raw = await callGeminiJson({
    apiKey,
    model,
    envConfig,
    fallbackModels,
    systemInstruction,
    userText,
    image,
    responseSchema: CARE_RESPONSE_SCHEMA,
    maxOutputTokens: 2048,
    temperature: 0.35,
    fetchImpl,
  });

  const severity = ['leve', 'atencion', 'urgente'].includes(raw?.severity) ? raw.severity : 'atencion';
  const recommendedProducts = [];
  const seenIds = new Set();
  for (const rawId of Array.isArray(raw?.recommendedProductIds) ? raw.recommendedProductIds : []) {
    const match = resolveCatalogProductMatch(rawId, eligibleCatalog);
    if (!match || seenIds.has(match.id)) continue;
    seenIds.add(match.id);
    recommendedProducts.push(hydratePublicProduct(match));
    if (recommendedProducts.length >= 2) break;
  }

  const result = {
    severity,
    summary: clampString(raw?.summary, 420, 'Revisamos tu consulta según las pautas del vivero.'),
    possibleCauses: clampStringArray(raw?.possibleCauses, 4, 220),
    steps: clampStringArray(raw?.steps, 5, 240),
    avoid: clampStringArray(raw?.avoid, 4, 220),
    tucumanTip: clampString(
      raw?.tucumanTip,
      280,
      'En Tucumán cuidá que el sol fuerte del mediodía en verano no caliente en exceso la bandeja ni el sustrato.',
    ),
    recommendedProducts,
    mode: 'ai',
  };

  if (canUseCache) {
    setCachedResponse(cacheKey, result);
  }
  return result;
}

const RECOMMEND_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    intro: { type: 'STRING' },
    recommendations: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          productId: { type: 'STRING' },
          reason: { type: 'STRING' },
          careSummary: { type: 'STRING' },
        },
        required: ['productId', 'reason', 'careSummary'],
      },
    },
    generalTip: { type: 'STRING' },
  },
  required: ['intro', 'recommendations', 'generalTip'],
};

export async function recommendCatalogProducts({
  apiKey,
  model,
  envConfig = {},
  fallbackModels,
  query,
  sunlight = '',
  experience = '',
  budgetMaxARS,
  catalogProducts = [],
  fetchImpl = globalThis.fetch,
}) {
  const eligibleCatalog = (Array.isArray(catalogProducts) ? catalogProducts : [])
    .filter((product) => product && product.isActive !== false && product.stockStatus !== 'unavailable');

  if (eligibleCatalog.length === 0) {
    return {
      intro: 'En este momento no tenemos ejemplares disponibles para recomendar automáticamente.',
      recommendations: [],
      generalTip: 'Escribinos por WhatsApp para consultar próximos ingresos del vivero.',
      mode: 'ai',
    };
  }

  const canUseCache = fetchImpl === globalThis.fetch;
  const effectiveEnv = fallbackModels
    ? { ...envConfig, GEMINI_FALLBACK_MODELS: Array.isArray(fallbackModels) ? fallbackModels.join(',') : fallbackModels }
    : envConfig;
  const cacheKey = canUseCache
    ? JSON.stringify([
      'recommend',
      resolveGeminiModelChain(model, effectiveEnv).join(','),
      normalizeMatchToken(query),
      normalizeMatchToken(sunlight),
      normalizeMatchToken(experience),
      Number.isFinite(Number(budgetMaxARS)) && Number(budgetMaxARS) > 0 && budgetMaxARS !== '' && budgetMaxARS !== null ? Number(budgetMaxARS) : '',
      buildCatalogSignature(eligibleCatalog),
    ])
    : '';

  if (canUseCache) {
    const cached = getCachedResponse(cacheKey);
    if (cached) return cached;
  }

  const systemInstruction = [
    'Sos el asesor de compras de Carnívoras Tucumán (vivero en Tucumán, Argentina).',
    'Respondé en español argentino cercano (voseo) y recomendá únicamente productos que existan en el catálogo entregado.',
    'Nunca inventes IDs, especies ni precios distintos a los del catálogo.',
    'Elegí entre 1 y 3 productos ordenados del más adecuado al menos adecuado según luz, clima de Tucumán, experiencia y presupuesto máximo si fue indicado.',
    'Si el presupuesto máximo es menor que todos los productos, indicá con honestidad las opciones más accesibles del catálogo.',
  ].join('\n');

  const userText = [
    `Necesidad del cliente: ${query}`,
    `Luz disponible: ${sunlight || 'No especificada'}`,
    `Experiencia previa: ${experience || 'No especificada'}`,
    `Presupuesto máximo aproximado (ARS): ${Number.isFinite(budgetMaxARS) ? budgetMaxARS : 'Sin límite indicado'}`,
    `Catálogo activo disponible: ${JSON.stringify(eligibleCatalog.map(formatCatalogSummaryItem))}`,
  ].join('\n');

  const raw = await callGeminiJson({
    apiKey,
    model,
    envConfig,
    fallbackModels,
    systemInstruction,
    userText,
    responseSchema: RECOMMEND_RESPONSE_SCHEMA,
    maxOutputTokens: 2048,
    temperature: 0.35,
    fetchImpl,
  });

  const recommendations = [];
  const seenIds = new Set();
  for (const entry of Array.isArray(raw?.recommendations) ? raw.recommendations : []) {
    const rawId = typeof entry?.productId === 'string' ? entry.productId.trim() : '';
    if (!rawId) continue;
    const match = resolveCatalogProductMatch(rawId, eligibleCatalog);
    if (!match || seenIds.has(match.id)) continue;
    seenIds.add(match.id);
    recommendations.push({
      productId: match.id,
      reason: clampString(entry?.reason, 260, 'Se adapta bien a las condiciones que nos contaste.'),
      careSummary: clampString(entry?.careSummary, 200, match.note || 'Agua pura y buena luz natural.'),
      product: hydratePublicProduct(match),
    });
    if (recommendations.length >= 3) break;
  }

  if (recommendations.length === 0 && eligibleCatalog.length > 0) {
    const localFallback = buildLocalCatalogRecommendations({
      query,
      sunlight,
      experience,
      budgetMaxARS,
      catalogProducts: eligibleCatalog,
    });
    for (const item of localFallback.recommendations) {
      recommendations.push(item);
      if (recommendations.length >= 3) break;
    }
  }

  const result = {
    intro: clampString(raw?.intro, 280, 'Estas opciones de nuestro catálogo se adaptan mejor a tu espacio:'),
    recommendations,
    generalTip: clampString(
      raw?.generalTip,
      260,
      'Usá siempre agua de lluvia o destilada y consultanos disponibilidad vigente al enviar tu pedido.',
    ),
    mode: 'ai',
  };

  if (canUseCache) {
    setCachedResponse(cacheKey, result);
  }
  return result;
}

const ADMIN_COPY_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    suggestedTitle: { type: 'STRING' },
    description: { type: 'STRING' },
    altText: { type: 'STRING' },
    instagramCaption: { type: 'STRING' },
    whatsappPitch: { type: 'STRING' },
  },
  required: ['suggestedTitle', 'description', 'altText', 'instagramCaption', 'whatsappPitch'],
};

export async function generateAdminCopy({
  apiKey,
  model,
  envConfig = {},
  fallbackModels,
  target = 'product',
  name = '',
  species = '',
  category = '',
  price,
  note = '',
  existingDescription = '',
  image = null,
  fetchImpl = globalThis.fetch,
}) {
  const isGallery = target === 'gallery';
  const systemInstruction = [
    'Sos el asistente editorial y de redes de Carnívoras Tucumán.',
    'Escribís en español argentino natural (voseo), con tono botánico honesto, claro y sin exageraciones.',
    'Generá:',
    '- `suggestedTitle`: título claro y atractivo en español (máximo 80 caracteres).',
    isGallery
      ? '- `description`: epígrafe breve y real para el álbum del vivero (1 a 2 oraciones, máximo 220 caracteres).'
      : '- `description`: descripción comercial clara para tarjeta de catálogo con punto fuerte de la planta (1 a 2 oraciones, máximo 220 caracteres).',
    '- `altText`: texto alternativo accesible para lectores de pantalla y SEO, describiendo lo que se ve en la foto sin frases como "imagen de" ni relleno de palabras clave (máximo 140 caracteres).',
    '- `instagramCaption`: texto listo para publicar en @carnivoras_tucuman con cierre para consultar por WhatsApp y 4 a 6 hashtags relevantes (#CarnivorasTucuman #PlantasCarnivoras, etc.).',
    '- `whatsappPitch`: mensaje corto y directo (2 a 3 líneas) para responder consultas por WhatsApp.',
  ].join('\n');

  const userText = [
    `Tipo de carga: ${isGallery ? 'Fotografía del álbum del vivero' : 'Producto de catálogo'}`,
    `Nombre o título actual: ${name || 'No especificado'}`,
    `Especie o etiqueta: ${species || category || 'No especificada'}`,
    `Categoría: ${category || 'No especificada'}`,
    `Precio (ARS): ${Number.isFinite(price) ? price : 'No especificado'}`,
    `Nota actual: ${note || 'No especificada'}`,
    `Descripción actual: ${existingDescription || 'Vacía'}`,
    `Foto adjunta para analizar: ${image ? 'Sí (describí con fidelidad los detalles visuales reales que se observan)' : 'No'}`,
  ].join('\n');

  const raw = await callGeminiJson({
    apiKey,
    model,
    envConfig,
    fallbackModels,
    systemInstruction,
    userText,
    image,
    responseSchema: ADMIN_COPY_RESPONSE_SCHEMA,
    maxOutputTokens: 2048,
    temperature: 0.45,
    fetchImpl,
  });

  return {
    suggestedTitle: clampString(raw?.suggestedTitle, 90, name || 'Ejemplar del vivero'),
    description: clampString(raw?.description, 260, existingDescription || 'Ejemplar cultivado en nuestro vivero de Tucumán.'),
    altText: clampString(raw?.altText, 150, 'Planta carnívora cultivada en Carnívoras Tucumán.'),
    instagramCaption: clampString(raw?.instagramCaption, 700, ''),
    whatsappPitch: clampString(raw?.whatsappPitch, 400, ''),
    mode: 'ai',
  };
}
