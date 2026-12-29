import {
  buildLocalCareDiagnosis,
  buildLocalCatalogRecommendations,
} from '../utils/botanical-assistant-fallback';

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const TARGET_UPLOAD_BYTES = 950_000;
const SMALL_PNG_BYTES = 500_000;
const COMPRESSION_PASSES = [
  { maxSide: 1120, quality: 0.8 },
  { maxSide: 960, quality: 0.72 },
  { maxSide: 768, quality: 0.64 },
];
const ALLOWED_FALLBACK_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const REQUEST_TIMEOUT_MS = 12_000;
const RETRY_DELAY_MS = 400;

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No pudimos leer la imagen seleccionada.'));
    reader.readAsDataURL(blob);
  });
}

function estimateBase64Bytes(dataBase64) {
  const raw = String(dataBase64 || '');
  const padding = raw.endsWith('==') ? 2 : raw.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((raw.length * 3) / 4) - padding);
}

function splitDataUrl(dataUrl, fallbackContentType) {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(String(dataUrl || ''));
  if (!match) {
    throw new Error('No pudimos preparar la imagen.');
  }
  const rawContentType = String(match[1] || fallbackContentType || '').trim().toLowerCase();
  const contentType = rawContentType === 'image/jpg' ? 'image/jpeg' : rawContentType;
  return {
    contentType,
    dataBase64: match[2],
  };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No pudimos procesar la imagen seleccionada.'));
    image.src = src;
  });
}

export async function compressImageForAssistant(file) {
  if (!file) return null;

  const rawType = String(file.type || '').trim().toLowerCase();
  if (rawType && !rawType.startsWith('image/')) {
    throw new Error('Formato admitido: JPG, PNG, WebP u otro formato de imagen compatible.');
  }
  if (typeof file.size === 'number' && file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('La imagen supera el máximo de 15 MB permitidos antes de comprimir.');
  }

  let attemptedCanvas = false;
  let bestCandidate = null;
  const objectUrl = typeof URL?.createObjectURL === 'function' ? URL.createObjectURL(file) : null;

  try {
    if (objectUrl && typeof document !== 'undefined') {
      const image = await loadImageElement(objectUrl);
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');

      if (context) {
        attemptedCanvas = true;
        const naturalWidth = image.naturalWidth || 0;
        const naturalHeight = image.naturalHeight || 0;
        const naturalMaxSide = Math.max(naturalWidth, naturalHeight);

        for (let index = 0; index < COMPRESSION_PASSES.length; index += 1) {
          const pass = COMPRESSION_PASSES[index];
          const scale = naturalMaxSide > pass.maxSide ? pass.maxSide / naturalMaxSide : 1;
          const width = Math.max(1, Math.round((naturalWidth || pass.maxSide) * scale));
          const height = Math.max(1, Math.round((naturalHeight || pass.maxSide) * scale));

          canvas.width = width;
          canvas.height = height;

          if (index === 0 && rawType === 'image/png' && file.size <= SMALL_PNG_BYTES) {
            context.clearRect(0, 0, width, height);
            context.drawImage(image, 0, 0, width, height);
            const pngUrl = canvas.toDataURL('image/png');
            const pngParsed = splitDataUrl(pngUrl, 'image/png');
            const pngBytes = estimateBase64Bytes(pngParsed.dataBase64);
            if (pngBytes <= TARGET_UPLOAD_BYTES) {
              return pngParsed;
            }
            if (!bestCandidate || pngBytes < bestCandidate.bytes) {
              bestCandidate = { parsed: pngParsed, bytes: pngBytes };
            }
          }

          // Fill white behind transparent regions before encoding as JPEG.
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', pass.quality);
          const parsed = splitDataUrl(dataUrl, 'image/jpeg');
          const estimatedBytes = estimateBase64Bytes(parsed.dataBase64);

          if (!bestCandidate || estimatedBytes < bestCandidate.bytes) {
            bestCandidate = { parsed, bytes: estimatedBytes };
          }
          if (estimatedBytes <= TARGET_UPLOAD_BYTES) {
            return parsed;
          }
        }
      }
    }
  } catch {
    // Fallback abajo si el canvas o la decodificación del navegador fallan.
  } finally {
    if (objectUrl && typeof URL?.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (attemptedCanvas && bestCandidate) {
    if (bestCandidate.bytes <= MAX_UPLOAD_BYTES) {
      return bestCandidate.parsed;
    }
    throw new Error('La imagen supera los 2 MB permitidos incluso después de comprimir.');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen supera los 2 MB permitidos y no pudimos comprimirla automáticamente.');
  }

  const normalizedType = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
  if (normalizedType && !ALLOWED_FALLBACK_TYPES.has(normalizedType)) {
    throw new Error('No pudimos convertir este formato en tu navegador. Probá con JPG, PNG o WebP.');
  }

  const fallbackUrl = await readBlobAsDataUrl(file);
  const parsed = splitDataUrl(fallbackUrl, normalizedType || 'image/jpeg');
  if (!ALLOWED_FALLBACK_TYPES.has(parsed.contentType)) {
    throw new Error('No pudimos convertir este formato en tu navegador. Probá con JPG, PNG o WebP.');
  }
  if (estimateBase64Bytes(parsed.dataBase64) > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen supera los 2 MB permitidos.');
  }
  return parsed;
}

function createAbortError(message = 'La consulta fue cancelada.') {
  if (typeof DOMException === 'function') {
    return new DOMException(message, 'AbortError');
  }
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

function createTimeoutError() {
  const error = new Error('La consulta tardó demasiado en responder.');
  error.code = 'ASSISTANT_TIMEOUT';
  return error;
}

function delayWithSignal(ms, signal) {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(createAbortError());
    }

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

function isRetryableAssistantError(error) {
  if (!error || error.name === 'AbortError') return false;
  if (error.code === 'ASSISTANT_TIMEOUT') return true;
  if (error instanceof TypeError) return true;
  if (error.status === 502 || error.status === 504) return true;
  if (error.status === 503 && error.code !== 'ASSISTANT_NOT_CONFIGURED') return true;
  return false;
}

async function requestAssistantJson(url, options = {}) {
  const { signal: callerSignal, headers, ...fetchOptions } = options;

  for (let attempt = 0; attempt <= 1; attempt += 1) {
    if (callerSignal?.aborted) {
      throw createAbortError();
    }

    const controller = new AbortController();
    let timedOut = false;
    const onCallerAbort = () => controller.abort();

    if (callerSignal) {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    let resolvedError = null;
    try {
      const response = await fetch(url, {
        credentials: 'include',
        cache: 'no-store',
        ...fetchOptions,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
          ...(headers || {}),
        },
      });
      const payload = await response.json().catch(() => null);
      if (callerSignal?.aborted) {
        throw createAbortError();
      }
      if (timedOut) {
        throw createTimeoutError();
      }
      if (!response.ok) {
        const error = new Error(payload?.error?.message || 'No pudimos completar tu consulta en este momento.');
        error.status = response.status;
        error.code = payload?.error?.code;
        throw error;
      }
      return payload?.data ?? payload;
    } catch (error) {
      if (callerSignal?.aborted) {
        resolvedError = error?.name === 'AbortError' ? error : createAbortError();
      } else if (timedOut) {
        resolvedError = createTimeoutError();
      } else {
        resolvedError = error;
      }
    } finally {
      clearTimeout(timeoutId);
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort);
      }
    }

    if (attempt === 0 && isRetryableAssistantError(resolvedError)) {
      await delayWithSignal(RETRY_DELAY_MS, callerSignal);
      continue;
    }
    throw resolvedError;
  }

  throw createTimeoutError();
}

export async function fetchAssistantStatus() {
  if (import.meta.env.VITE_STATIC_PREVIEW === 'true') {
    return { enabled: false };
  }
  try {
    const data = await requestAssistantJson('/api/assistant/status');
    return { enabled: Boolean(data?.enabled) };
  } catch {
    return { enabled: false };
  }
}

export async function askCareAssistant({
  question,
  species = '',
  locationContext = '',
  image = null,
  catalogProducts = [],
  preferLocal = false,
  signal,
}) {
  if (preferLocal || import.meta.env.VITE_STATIC_PREVIEW === 'true') {
    return buildLocalCareDiagnosis({
      question,
      species,
      locationContext,
      hasImage: Boolean(image),
      catalogProducts,
    });
  }

  try {
    const data = await requestAssistantJson('/api/assistant/care', {
      method: 'POST',
      signal,
      body: JSON.stringify({ question, species, locationContext, image }),
    });
    if (!data || typeof data !== 'object' || typeof data.summary !== 'string' || !data.summary.trim()) {
      const invalidError = new Error('La respuesta del asistente no estuvo completa.');
      invalidError.code = 'ASSISTANT_INVALID_RESPONSE';
      throw invalidError;
    }
    return { ...data, mode: data?.mode || 'ai' };
  } catch (error) {
    if (error?.name === 'AbortError' || error?.status === 400) {
      throw error;
    }
    const fallbackResult = buildLocalCareDiagnosis({
      question,
      species,
      locationContext,
      hasImage: Boolean(image),
      catalogProducts,
    });
    return {
      ...fallbackResult,
      mode: 'local-guide',
      fallbackReason: error?.code || 'unavailable',
    };
  }
}

export async function askCatalogRecommender({
  query,
  sunlight = '',
  experience = '',
  budgetMaxARS,
  catalogProducts = [],
  preferLocal = false,
  signal,
}) {
  if (preferLocal || import.meta.env.VITE_STATIC_PREVIEW === 'true') {
    return buildLocalCatalogRecommendations({
      query,
      sunlight,
      experience,
      budgetMaxARS,
      catalogProducts,
    });
  }

  try {
    const data = await requestAssistantJson('/api/assistant/recommend', {
      method: 'POST',
      signal,
      body: JSON.stringify({
        query,
        sunlight,
        experience,
        ...(budgetMaxARS ? { budgetMaxARS: Number(budgetMaxARS) } : {}),
      }),
    });
    if (!data || typeof data !== 'object' || !Array.isArray(data.recommendations)) {
      const invalidError = new Error('La respuesta del recomendador no estuvo completa.');
      invalidError.code = 'ASSISTANT_INVALID_RESPONSE';
      throw invalidError;
    }
    return { ...data, mode: data?.mode || 'ai' };
  } catch (error) {
    if (error?.name === 'AbortError' || error?.status === 400) {
      throw error;
    }
    const fallbackResult = buildLocalCatalogRecommendations({
      query,
      sunlight,
      experience,
      budgetMaxARS,
      catalogProducts,
    });
    return {
      ...fallbackResult,
      mode: 'local-guide',
      fallbackReason: error?.code || 'unavailable',
    };
  }
}
