import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SAFE_WHATSAPP_URL_LIMIT,
  WHATSAPP_CONFIRMATION_LINE,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  createContactUrl,
  createOrderMessage,
  createWhatsAppUrl,
  formatGoogleStatusLabel,
} from '../../src/utils/whatsapp.js';

const sampleItems = [
  { id: 'venus-pequena', name: 'Dionaea muscipula · Venus atrapamoscas', price: 18500, quantity: 2 },
];

const multiItems = [
  { id: 'combo-tres-carnivoras', name: 'Combo inicial · 3 carnívoras', price: 13000, quantity: 2 },
  { id: 'combo-tres-medianas', name: 'Combo · 3 carnívoras medianas', price: 16000, quantity: 1 },
  { id: 'sarracenia-pequena', name: 'Sarracenia pequeña', price: 4000, quantity: 3 },
];

const sampleSettings = {
  storeName: 'Carnívoras Tucumán',
  whatsappNumber: '5493816168898',
};

function assertValidUnicodeWithoutLoneSurrogates(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      assert.ok(i + 1 < text.length, `High surrogate sin par al final en índice ${i}`);
      const low = text.charCodeAt(i + 1);
      assert.ok(low >= 0xdc00 && low <= 0xdfff, `High surrogate huérfano en índice ${i}`);
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      assert.fail(`Low surrogate huérfano en índice ${i}`);
    }
  }
  assert.ok(!text.includes('\uFFFD'), 'No debe contener el carácter de reemplazo U+FFFD');
}

test('formatGoogleStatusLabel distingue entre cuenta verificada de Google y cliente invitado', () => {
  assert.equal(
    formatGoogleStatusLabel({ googleRegistered: true, email: 'ana@gmail.com' }),
    'Registrado con Google (ana@gmail.com)',
  );
  assert.equal(
    formatGoogleStatusLabel({ googleRegistered: false }),
    'No registrado (sin cuenta de Google)',
  );
});

test('buildWhatsAppOrderMessage y buildWhatsAppUrl arman consulta completa con 1 planta', () => {
  assert.equal(buildWhatsAppOrderMessage, createOrderMessage);
  assert.equal(buildWhatsAppUrl, createWhatsAppUrl);

  const message = buildWhatsAppOrderMessage(sampleItems, sampleSettings, {
    name: 'Facundo Pérez',
    googleRegistered: false,
  });

  assert.match(message, /Hola, soy Facundo Pérez y quiero consultar este pedido en Carnívoras Tucumán:/);
  assert.match(message, /• Dionaea muscipula · Venus atrapamoscas × 2 — \$\s*37\.000/);
  assert.match(message, /Total estimado \(referencia\): \$\s*37\.000/);
  assert.match(message, /• Nombre: Facundo Pérez/);
  assert.match(message, /• Cuenta de Google: No registrado \(sin cuenta de Google\)/);
  assert.ok(message.endsWith(WHATSAPP_CONFIRMATION_LINE));

  const url = buildWhatsAppUrl(sampleItems, sampleSettings, {
    name: 'Facundo Pérez',
    googleRegistered: false,
  });
  assert.ok(url.startsWith('https://wa.me/5493816168898?text='));
  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT);
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.equal(decoded, message);
});

test('buildWhatsAppOrderMessage y buildWhatsAppUrl soportan varias plantas y totales acumulados', () => {
  const message = buildWhatsAppOrderMessage(multiItems, sampleSettings, {
    name: 'María González',
    googleRegistered: true,
    email: 'maria@gmail.com',
    deliveryMethod: 'Envío en Tucumán (a coordinar)',
  });

  assert.match(message, /• Combo inicial · 3 carnívoras × 2 — \$\s*26\.000/);
  assert.match(message, /• Combo · 3 carnívoras medianas × 1 — \$\s*16\.000/);
  assert.match(message, /• Sarracenia pequeña × 3 — \$\s*12\.000/);
  assert.match(message, /Total estimado \(referencia\): \$\s*54\.000/);
  assert.match(message, /• Entrega: Envío en Tucumán \(a coordinar\)/);
  assert.ok(message.includes(WHATSAPP_CONFIRMATION_LINE));

  const url = buildWhatsAppUrl(multiItems, sampleSettings, {
    name: 'María González',
    googleRegistered: true,
    email: 'maria@gmail.com',
    deliveryMethod: 'Envío en Tucumán (a coordinar)',
  });
  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT);
  assert.equal(decodeURIComponent(url.split('?text=')[1]), message);
});

test('createOrderMessage distingue sesión iniciada (Google/Facebook/Email) vs sin sesión', () => {
  const registeredMessage = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Ana Gómez',
    googleRegistered: true,
    email: 'ana@gmail.com',
  });

  assert.match(registeredMessage, /Hola, soy Ana Gómez y quiero consultar este pedido en Carnívoras Tucumán:/);
  assert.match(registeredMessage, /Datos del cliente:/);
  assert.match(registeredMessage, /• Nombre: Ana Gómez/);
  assert.match(registeredMessage, /• Cuenta de Google: Registrado con Google \(ana@gmail\.com\)/);

  const guestMessage = createOrderMessage(sampleItems, sampleSettings, {
    googleRegistered: false,
  });

  assert.match(guestMessage, /^Hola, quiero consultar este pedido en Carnívoras Tucumán:/);
  assert.match(guestMessage, /• Nombre: No indicado/);
  assert.match(guestMessage, /• Cuenta de Google: No registrado \(sin cuenta de Google\)/);

  const legacyUrl = createWhatsAppUrl(sampleItems, sampleSettings, 'Lucía');
  const decoded = decodeURIComponent(legacyUrl.split('?text=')[1]);
  assert.match(decoded, /• Nombre: Lucía/);
  assert.match(decoded, /• Cuenta de Google: No registrado \(sin cuenta de Google\)/);
  assert.doesNotMatch(decoded, /• Nota:/);

  const notedMessage = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Lucía',
    googleRegistered: false,
    notes: 'Barrio Norte, después de las 17 h',
  });
  assert.match(notedMessage, /• Nota: Barrio Norte, después de las 17 h/);
});

test('formatGoogleStatusLabel y createOrderMessage soportan cuentas con Facebook y correo', () => {
  assert.equal(
    formatGoogleStatusLabel({ provider: 'facebook', email: 'sol@fb.test' }),
    'Registrado con Facebook (sol@fb.test)',
  );
  assert.equal(
    formatGoogleStatusLabel({ provider: 'email', email: 'lucia@correo.test' }),
    'Cuenta con correo (lucia@correo.test)',
  );

  const emailMessage = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Lucía',
    provider: 'email',
    email: 'lucia@correo.test',
  });
  assert.match(emailMessage, /• Cuenta: Cuenta con correo \(lucia@correo\.test\)/);

  const facebookMessage = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Sol',
    provider: 'facebook',
    email: 'sol@fb.test',
  });
  assert.match(facebookMessage, /• Cuenta: Registrado con Facebook \(sol@fb\.test\)/);
});

test('createOrderMessage incluye entrega solo cuando deliveryMethod no está vacío', () => {
  const withoutDelivery = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Ana Gómez',
    googleRegistered: true,
    email: 'ana@gmail.com',
    deliveryMethod: '   ',
  });
  assert.doesNotMatch(withoutDelivery, /• Entrega:/);

  const withDelivery = createOrderMessage(sampleItems, sampleSettings, {
    name: 'Ana Gómez',
    googleRegistered: true,
    email: 'ana@gmail.com',
    deliveryMethod: 'Retiro en San Miguel de Tucumán',
    notes: 'Paso después de las 18 h',
  });
  assert.match(withDelivery, /• Entrega: Retiro en San Miguel de Tucumán/);
  assert.match(withDelivery, /• Nota: Paso después de las 18 h/);

  const whatsappUrl = createWhatsAppUrl(sampleItems, sampleSettings, {
    name: 'Ana Gómez',
    deliveryMethod: 'Envío en Tucumán (a coordinar)',
  });
  const decoded = decodeURIComponent(whatsappUrl.split('?text=')[1]);
  assert.match(decoded, /• Entrega: Envío en Tucumán \(a coordinar\)/);
});

test('buildWhatsAppUrl codifica correctamente emojis y caracteres especiales', () => {
  const url = buildWhatsAppUrl(sampleItems, sampleSettings, {
    name: 'Sofía Ñandú & Hijos',
    deliveryMethod: 'Retiro en San Miguel de Tucumán',
    notes: 'Barrio Sur · ¿Hay con gotitas 🌱🪴👨‍🌾?',
  });

  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT);
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assertValidUnicodeWithoutLoneSurrogates(decoded);
  assert.match(decoded, /Sofía Ñandú & Hijos/);
  assert.match(decoded, /Barrio Sur · ¿Hay con gotitas 🌱🪴👨‍🌾\?/);
  assert.ok(decoded.endsWith(WHATSAPP_CONFIRMATION_LINE));
});

test('buildWhatsAppUrl respeta el límite seguro de URL con notas largas llenas de emojis sin partir pares sustitutos ni truncar la confirmación final', () => {
  const longEmojiNotes = 'Barrio Norte 🌱🪴🪲 '.repeat(80);
  const url = buildWhatsAppUrl(multiItems, sampleSettings, {
    name: 'Facundo Pérez',
    googleRegistered: true,
    email: 'facundo@gmail.com',
    deliveryMethod: 'Envío en Tucumán (a coordinar)',
    notes: longEmojiNotes,
  });

  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT, `La URL midió ${url.length} chars (máx ${SAFE_WHATSAPP_URL_LIMIT})`);
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assertValidUnicodeWithoutLoneSurrogates(decoded);
  assert.ok(decoded.endsWith(WHATSAPP_CONFIRMATION_LINE), 'Debe preservar íntegra la línea final de confirmación');
  assert.match(decoded, /Total estimado \(referencia\): \$\s*54\.000/);
  assert.match(decoded, /• Combo inicial · 3 carnívoras × 2/);
});

test('buildWhatsAppUrl respeta el límite seguro de URL con muchos ítems sin truncar el total ni la línea de confirmación final', () => {
  const manyItems = Array.from({ length: 28 }, (_, index) => ({
    id: `planta-${index + 1}`,
    name: `Cultivar especial n.º ${index + 1} · Dionaea muscipula 🌱`,
    price: 12000 + index * 500,
    quantity: (index % 3) + 1,
  }));

  const url = buildWhatsAppUrl(manyItems, sampleSettings, {
    name: 'Lucía Fernández',
    googleRegistered: false,
    deliveryMethod: 'Retiro en San Miguel de Tucumán',
    notes: 'Coordinar horario por la tarde 🪴',
  });

  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT, `La URL midió ${url.length} chars (máx ${SAFE_WHATSAPP_URL_LIMIT})`);
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assertValidUnicodeWithoutLoneSurrogates(decoded);
  assert.match(decoded, /• … y \d+ productos? más/);
  assert.match(decoded, /Total estimado \(referencia\):/);
  assert.match(decoded, /• Nombre: Lucía Fernández/);
  assert.ok(decoded.endsWith(WHATSAPP_CONFIRMATION_LINE), 'Debe preservar íntegra la línea final de confirmación');
});

test('createContactUrl también respeta el límite seguro de URL sin romper emojis', () => {
  const longMessage = 'Hola 🌱🪴 '.repeat(220);
  const url = createContactUrl(longMessage, sampleSettings);

  assert.ok(url.length <= SAFE_WHATSAPP_URL_LIMIT);
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assertValidUnicodeWithoutLoneSurrogates(decoded);
  assert.ok(decoded.endsWith('…'));
});
