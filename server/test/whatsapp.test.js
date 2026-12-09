import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createOrderMessage,
  createWhatsAppUrl,
  formatGoogleStatusLabel,
} from '../../src/utils/whatsapp.js';

const sampleItems = [
  { id: 'venus-pequena', name: 'Dionaea muscipula · Venus atrapamoscas', price: 18500, quantity: 2 },
];

const sampleSettings = {
  storeName: 'Carnívoras Tucumán',
  whatsappNumber: '5493816168898',
};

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

test('createOrderMessage incluye nombre y registro Google del cliente para WhatsApp', () => {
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
    name: 'Carlos Ruiz',
    googleRegistered: false,
  });

  assert.match(guestMessage, /• Nombre: Carlos Ruiz/);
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
