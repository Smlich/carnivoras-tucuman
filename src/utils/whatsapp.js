import { store } from '../config/store.js';
import { formatPrice } from './format-price.js';

export const SAFE_WHATSAPP_URL_LIMIT = 1800;
export const WHATSAPP_CONFIRMATION_LINE = 'Precio y stock a confirmar por WhatsApp.';

const graphemeSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('es', { granularity: 'grapheme' })
  : null;

function splitSafeSegments(text) {
  const value = String(text || '');
  if (!value) return [];
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(value), (part) => part.segment);
  }
  return Array.from(value);
}

function hasLoneSurrogate(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (next < 0xdc00 || next > 0xdfff) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function sanitizeUnicode(text) {
  const value = String(text || '');
  if (!hasLoneSurrogate(value)) return value;
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        result += value[i] + value[i + 1];
        i += 1;
      }
    } else if (code < 0xdc00 || code > 0xdfff) {
      result += value[i];
    }
  }
  return result;
}

function truncateToEncodedBudget(text, maxEncodedLength, suffix = '…') {
  const clean = sanitizeUnicode(text);
  if (encodeURIComponent(clean).length <= maxEncodedLength) return clean;

  const cleanSuffix = sanitizeUnicode(suffix);
  const segments = splitSafeSegments(clean);
  if (encodeURIComponent(cleanSuffix).length > maxEncodedLength) {
    return '';
  }

  let low = 0;
  let high = segments.length;
  let best = '';
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = segments.slice(0, mid).join('').trimEnd() + (mid < segments.length ? cleanSuffix : '');
    if (encodeURIComponent(candidate).length <= maxEncodedLength) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

function normalizeCustomerInfo(customer) {
  if (typeof customer === 'string') {
    return {
      name: sanitizeUnicode(customer).trim(),
      googleRegistered: false,
      provider: '',
      email: '',
      deliveryMethod: '',
      notes: '',
    };
  }
  const googleRegistered = Boolean(customer?.googleRegistered);
  const rawProvider = String(customer?.provider || customer?.authProvider || '').trim().toLowerCase();
  const provider = rawProvider || (googleRegistered ? 'google' : '');
  return {
    name: sanitizeUnicode(customer?.name || '').trim(),
    googleRegistered,
    provider,
    email: sanitizeUnicode(customer?.email || '').trim(),
    deliveryMethod: sanitizeUnicode(customer?.deliveryMethod || '').trim(),
    notes: sanitizeUnicode(customer?.notes || '').trim(),
  };
}

export function formatGoogleStatusLabel({ googleRegistered = false, email = '', provider = '' } = {}) {
  const normalizedProvider = String(provider || (googleRegistered ? 'google' : '')).trim().toLowerCase();
  if (normalizedProvider === 'facebook') {
    return email ? `Registrado con Facebook (${email})` : 'Registrado con Facebook';
  }
  if (normalizedProvider === 'email') {
    return email ? `Cuenta con correo (${email})` : 'Cuenta con correo';
  }
  if (googleRegistered || normalizedProvider === 'google') {
    return email ? `Registrado con Google (${email})` : 'Registrado con Google';
  }
  return 'No registrado (sin cuenta de Google)';
}

function composeOrderMessageParts(items, storeSettings, info) {
  const safeItems = Array.isArray(items) ? items : [];
  const businessName = sanitizeUnicode(storeSettings?.storeName || storeSettings?.name || store.name).trim() || store.name;
  const itemLines = safeItems.map((item) => {
    const price = Number(item?.price) || 0;
    const quantity = Number(item?.quantity) || 1;
    const lineTotal = price * quantity;
    return `• ${sanitizeUnicode(item?.name || 'Planta')} × ${quantity} — ${formatPrice(lineTotal)}`;
  });
  const total = safeItems.reduce((sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 1), 0);
  const greeting = info.name
    ? `Hola, soy ${info.name} y quiero consultar este pedido en ${businessName}:`
    : `Hola, quiero consultar este pedido en ${businessName}:`;

  const accountPrefix = info.provider === 'facebook' || info.provider === 'email'
    ? '• Cuenta: '
    : '• Cuenta de Google: ';

  const customerBaseLines = [
    'Datos del cliente:',
    '• Nombre: ' + (info.name || 'No indicado'),
    accountPrefix + formatGoogleStatusLabel(info),
    ...(info.deliveryMethod ? ['• Entrega: ' + info.deliveryMethod] : []),
  ];

  return {
    greeting,
    itemLines,
    totalLine: 'Total estimado (referencia): ' + formatPrice(total),
    customerBaseLines,
    notes: info.notes,
    confirmationLine: WHATSAPP_CONFIRMATION_LINE,
  };
}

function joinOrderMessage({ greeting, itemLines, totalLine, customerBaseLines, notes, confirmationLine }) {
  const customerLines = notes
    ? [...customerBaseLines, '• Nota: ' + notes]
    : customerBaseLines;

  return [
    greeting,
    '',
    ...itemLines,
    '',
    totalLine,
    '',
    ...customerLines,
    '',
    confirmationLine,
  ].join('\n');
}

export function createOrderMessage(items, storeSettings = store, customer = {}) {
  const info = normalizeCustomerInfo(customer);
  return joinOrderMessage(composeOrderMessageParts(items, storeSettings, info));
}

function fitOrderMessageToEncodedBudget(items, storeSettings, info, maxEncodedLength) {
  const parts = composeOrderMessageParts(items, storeSettings, info);
  const fullMessage = joinOrderMessage(parts);
  if (encodeURIComponent(fullMessage).length <= maxEncodedLength) {
    return fullMessage;
  }

  // 1. Primero recortar la nota del cliente sin partir emojis ni omitir la confirmación final.
  if (parts.notes) {
    const withoutNotes = joinOrderMessage({ ...parts, notes: '' });
    if (encodeURIComponent(withoutNotes).length < maxEncodedLength) {
      const notePrefix = '\n• Nota: ';
      const remainingEncoded = maxEncodedLength - encodeURIComponent(withoutNotes + notePrefix).length;
      if (remainingEncoded > encodeURIComponent('…').length) {
        const fittedNote = truncateToEncodedBudget(parts.notes, remainingEncoded, '…');
        if (fittedNote) {
          const candidate = joinOrderMessage({ ...parts, notes: fittedNote });
          if (encodeURIComponent(candidate).length <= maxEncodedLength) {
            return candidate;
          }
        }
      }
      return withoutNotes;
    }
  }

  // 2. Si sigue excediendo por cantidad de ítems, conservar saludo, total, datos básicos y línea final.
  const withoutNotesParts = { ...parts, notes: '' };
  const safeItemLines = [];
  for (let i = 0; i < withoutNotesParts.itemLines.length; i += 1) {
    const remainingCount = withoutNotesParts.itemLines.length - (i + 1);
    const overflowLine = remainingCount > 0
      ? [`• … y ${remainingCount} ${remainingCount === 1 ? 'producto más' : 'productos más'}`]
      : [];
    const candidate = joinOrderMessage({
      ...withoutNotesParts,
      itemLines: [...safeItemLines, withoutNotesParts.itemLines[i], ...overflowLine],
    });
    if (encodeURIComponent(candidate).length <= maxEncodedLength) {
      safeItemLines.push(withoutNotesParts.itemLines[i]);
    } else {
      break;
    }
  }

  if (safeItemLines.length > 0) {
    const remainingCount = withoutNotesParts.itemLines.length - safeItemLines.length;
    const finalLines = remainingCount > 0
      ? [...safeItemLines, `• … y ${remainingCount} ${remainingCount === 1 ? 'producto más' : 'productos más'}`]
      : safeItemLines;
    const candidate = joinOrderMessage({ ...withoutNotesParts, itemLines: finalLines });
    if (encodeURIComponent(candidate).length <= maxEncodedLength) {
      return candidate;
    }
  }

  // 3. Caso extremo (ej. un único ítem o nombre larguísimo): compactar ítems y preservar confirmación final.
  const summaryItemLine = `• ${withoutNotesParts.itemLines.length} ${withoutNotesParts.itemLines.length === 1 ? 'planta seleccionada' : 'plantas seleccionadas'}`;
  const compactCandidate = joinOrderMessage({
    ...withoutNotesParts,
    itemLines: [summaryItemLine],
  });
  if (encodeURIComponent(compactCandidate).length <= maxEncodedLength) {
    return compactCandidate;
  }

  // 4. Último resguardo: acortar saludo/nombre preservando total y confirmación final intacta.
  const minimalTail = [
    withoutNotesParts.totalLine,
    '',
    withoutNotesParts.confirmationLine,
  ].join('\n');
  const minimalBudget = maxEncodedLength - encodeURIComponent(minimalTail + '\n\n').length;
  if (minimalBudget > 0) {
    const fittedHead = truncateToEncodedBudget(`${withoutNotesParts.greeting}\n${summaryItemLine}`, minimalBudget, '…');
    return fittedHead ? `${fittedHead}\n\n${minimalTail}` : minimalTail;
  }
  return truncateToEncodedBudget(withoutNotesParts.confirmationLine, maxEncodedLength, '');
}

export function createWhatsAppUrl(items, storeSettings = store, customer = {}, options = {}) {
  const rawNumber = storeSettings?.whatsappNumber || store.whatsappNumber;
  const whatsappNumber = String(rawNumber || '').replace(/\D+/g, '') || store.whatsappNumber;
  const baseUrl = 'https://wa.me/' + whatsappNumber + '?text=';
  const maxUrlLength = Number.isFinite(options?.maxUrlLength) && options.maxUrlLength > 200
    ? Math.floor(options.maxUrlLength)
    : SAFE_WHATSAPP_URL_LIMIT;
  const maxEncodedLength = Math.max(80, maxUrlLength - baseUrl.length);
  const info = normalizeCustomerInfo(customer);
  const message = fitOrderMessageToEncodedBudget(items, storeSettings, info, maxEncodedLength);
  return baseUrl + encodeURIComponent(message);
}

export function createContactUrl(customMessage = 'Hola, quisiera consultar por sus plantas carnívoras.', storeSettings = store, options = {}) {
  const rawNumber = storeSettings?.whatsappNumber || store.whatsappNumber;
  const whatsappNumber = String(rawNumber || '').replace(/\D+/g, '') || store.whatsappNumber;
  const baseUrl = 'https://wa.me/' + whatsappNumber + '?text=';
  const maxUrlLength = Number.isFinite(options?.maxUrlLength) && options.maxUrlLength > 200
    ? Math.floor(options.maxUrlLength)
    : SAFE_WHATSAPP_URL_LIMIT;
  const maxEncodedLength = Math.max(80, maxUrlLength - baseUrl.length);
  const fittedMessage = truncateToEncodedBudget(customMessage, maxEncodedLength, '…');
  return baseUrl + encodeURIComponent(fittedMessage);
}

export const buildWhatsAppOrderMessage = createOrderMessage;
export const buildWhatsAppUrl = createWhatsAppUrl;
