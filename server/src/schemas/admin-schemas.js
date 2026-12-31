import { z } from 'zod';
import { SEASONAL_AUTO_END_ISO } from '../../../src/holiday/holiday-config.js';

const safePathOrHttpsUrl = z.string().trim().min(1).refine(
  (value) => {
    if (value.startsWith('/') && !value.startsWith('//')) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  },
  'Usá una ruta local que empiece con "/" o una URL HTTPS válida.',
);

const optionalSafeUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  safePathOrHttpsUrl.nullable().optional(),
);

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Ingresá un correo válido.').max(160),
  password: z.string().min(1, 'Ingresá la contraseña.').max(200),
});

export const customerRegisterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresá tu nombre (mínimo 2 caracteres).')
    .max(80, 'El nombre no puede superar 80 caracteres.'),
  email: z.string().trim().toLowerCase().email('Ingresá un correo válido.').max(160),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(200, 'La contraseña es demasiado larga.'),
});

export const customerLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Ingresá un correo válido.').max(160),
  password: z.string().min(1, 'Ingresá tu contraseña.').max(200),
});

export const adminAccountUpdateSchema = z.object({
  email: z.string().trim().email('Ingresá un correo válido.').max(160),
  name: z.string().trim().min(2, 'Ingresá un nombre de al menos 2 caracteres.').max(80),
  currentPassword: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(1).max(200).optional(),
  ),
  newPassword: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.').max(200).optional(),
  ),
});

export const productsQuerySchema = z.object({
  category: z.enum(['combos', 'otras', 'venus', 'especiales']).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

const hexColorSchema = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Usá un color hexadecimal de 6 dígitos (ej. #051610).');

const themeSettingsSchema = z.object({
  preset: z.string().trim().min(1).max(40).default('yungas-editorial'),
  primaryDark: hexColorSchema.default('#051610'),
  primaryCanopy: hexColorSchema.default('#0b261c'),
  accentLime: hexColorSchema.default('#b7f43e'),
  accentPrimary: hexColorSchema.default('#1a6d36'),
  accentCrimson: hexColorSchema.default('#d93b32'),
  paperBg: hexColorSchema.default('#f3f3e6'),
  surfaceBg: hexColorSchema.default('#fbfbf3'),
  inkColor: hexColorSchema.default('#0a2017'),
  buttonRadius: z.enum(['pill', 'rounded', 'sharp']).default('pill'),
  density: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
});

const navLabelsSchema = z.object({
  inicio: z.string().trim().min(1).max(24).default('Inicio'),
  catalogo: z.string().trim().min(1).max(24).default('Catálogo'),
  vivero: z.string().trim().min(1).max(24).default('Vivero'),
  cuidados: z.string().trim().min(1).max(24).default('Cuidados'),
  juegos: z.string().trim().min(1).max(24).default('Juegos'),
  contacto: z.string().trim().min(1).max(24).default('Contacto'),
});

const sectionsVisibilitySchema = z.object({
  showAnnouncementBar: z.boolean().default(true),
  showHeroProof: z.boolean().default(true),
  showTrustStrip: z.boolean().default(true),
  showHowToBuy: z.boolean().default(true),
  showSpeciesStrip: z.boolean().default(true),
  showDirectory: z.boolean().default(true),
  showGoogleReviews: z.boolean().default(true),
  showHomeFaq: z.boolean().default(true),
  showCatalogRecommender: z.boolean().default(true),
  showVisitCounter: z.boolean().default(true),
  floatingWhatsAppEnabled: z.boolean().default(true),
});

const seasonalSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  themeId: z.enum(['new-year', 'christmas', 'none']).default('new-year'),
  campaignEpoch: z.string().trim().min(2).max(40).default('2027-new-year'),
  autoEndAt: z
    .string()
    .trim()
    .max(40)
    .refine((val) => val === '' || Number.isFinite(Date.parse(val)), 'Fecha de finalización automática inválida')
    .default(SEASONAL_AUTO_END_ISO),
  badge: z.string().trim().min(2).max(40).default('Año Nuevo 2027'),
  announcementText: z.string().trim().min(4).max(160).default('Empezá el 2027 cultivando vida real · Retiro sin cargo en San Miguel y envíos por Uber'),
  eyebrow: z.string().trim().min(2).max(60).default('Temporada 2027 · Vivero en Tucumán'),
  titlePrefix: z.string().trim().min(2).max(80).default('Empezá el 2027 con una carnívora'),
  titleEmphasis: z.string().trim().min(1).max(50).default('viva y real.'),
  lead: z.string().trim().min(4).max(280).default('Renová tu escritorio, balcón o patio este Año Nuevo (o sorprendé en Reyes): ejemplares aclimatados en Tucumán, guía ilustrada incluida y atención directa por WhatsApp.'),
  primaryCtaLabel: z.string().trim().min(2).max(60).default('Ver combos para empezar 2027'),
  primaryCtaHref: safePathOrHttpsUrl.default('/catalogo.html?categoria=combos'),
  secondaryCtaLabel: z.string().trim().min(2).max(60).default('Consultar por WhatsApp'),
  whatsappGiftMessage: z.string().trim().min(4).max(260).default('Hola, quiero consultar opciones de plantas carnívoras para empezar el 2027 o regalar en Reyes.'),
  deliveryNote: z.string().trim().min(4).max(200).default('Retiro sin cargo en Asunción 1474 (San Miguel de Tucumán) y envíos por Uber en Gran Tucumán.'),
  garlandEnabled: z.boolean().default(true),
  snowEnabled: z.boolean().default(true),
  catalogGiftBadgeEnabled: z.boolean().default(true),
  catalogGiftBadgeLabel: z.string().trim().min(2).max(48).default('Ideal 2027 · Reyes'),
  cartGiftOptionEnabled: z.boolean().default(true),
});

const trustBarItemSchema = z.object({
  badge: z.string().trim().min(1).max(24),
  title: z.string().trim().min(2).max(60),
  detail: z.string().trim().min(2).max(160),
  href: optionalSafeUrl,
});

const faqItemSchema = z.object({
  question: z.string().trim().min(4).max(160),
  answer: z.string().trim().min(6).max(400),
});

const howToBuyStepSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(240),
});

const directoryCardSchema = z.object({
  title: z.string().trim().min(2).max(60),
  description: z.string().trim().min(4).max(240),
  href: safePathOrHttpsUrl,
  cta: z.string().trim().min(2).max(40),
});

const googleReviewItemSchema = z.object({
  author: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  quote: z.string().trim().min(6).max(360),
  meta: z.string().trim().min(2).max(80).default('Opinión en Google Maps'),
});

const DEFAULT_GOOGLE_REVIEW_URL = 'https://g.page/r/CfQddowOHthdEBM/review';
const DEFAULT_GOOGLE_MAPS_URL = 'https://www.google.com/maps/place/Carn%C3%ADvoras+Tucum%C3%A1n/@-26.807146,-65.220969,17z/data=!4m8!3m7!1s0x94225d002ef550ab:0x5dd81e0e8c761df4!8m2!3d-26.807146!4d-65.2183941!9m1!1b1!16s%2Fg%2F11zy2qbc1d';

const googleReviewsSchema = z.object({
  eyebrow: z.string().trim().min(2).max(60).default('Opiniones en Google'),
  titlePrefix: z.string().trim().min(2).max(80).default('Quienes ya cultivan en'),
  titleEmphasis: z.string().trim().min(1).max(50).default('Tucumán.'),
  aside: z.string().trim().min(4).max(280).default('Centralizamos todas las experiencias en Google Maps para que siempre veas opiniones reales en un solo lugar.'),
  ratingScore: z.string().trim().min(1).max(10).default('5,0'),
  reviewCount: z.coerce.number().int().min(0).max(100000).default(6),
  reviewUrl: safePathOrHttpsUrl.default(DEFAULT_GOOGLE_REVIEW_URL),
  mapsUrl: safePathOrHttpsUrl.default(DEFAULT_GOOGLE_MAPS_URL),
  ctaLabel: z.string().trim().min(2).max(60).default('Dejar mi reseña en Google'),
  secondaryLabel: z.string().trim().min(2).max(60).default('Ver todas en Google Maps'),
  items: z.array(googleReviewItemSchema).min(0).max(6).default([
    {
      author: 'Natalia Noemí Romero',
      rating: 5,
      quote: 'Ella muy amable! Y las plantas hermosas, y si necesitas te hace un seguimiento para ayudarte a criarla 👌🏻❤️',
      meta: 'Opinión en Google Maps',
    },
  ]),
}).prefault({});

const homeSettingsSchema = z.object({
  featuredEyebrow: z.string().trim().min(2).max(60).default('Destacadas del vivero'),
  featuredTitlePrefix: z.string().trim().min(2).max(80).default('Ejemplares ideales para'),
  featuredTitleEmphasis: z.string().trim().min(1).max(50).default('empezar hoy.'),
  featuredAside: z.string().trim().min(4).max(280).default('Elegí entre combos iniciales, clásicos fáciles de cuidar y cultivares de colección. Todas con fotos reales.'),
  featuredCtaLabel: z.string().trim().min(2).max(60).default('Ver el catálogo completo'),
  featuredSecondaryLabel: z.string().trim().min(2).max(80).default('Leer guía de cuidados antes de elegir'),
  trustBarItems: z.array(trustBarItemSchema).min(1).max(6).default([
    {
      badge: 'FOTOS REALES',
      title: 'Cultivo propio en Tucumán',
      detail: 'Ejemplares aclimatados a nuestra radiación y humedad, fotografiados sin filtros.',
      href: '/vivero.html',
    },
    {
      badge: 'STOCK VIVO',
      title: 'Confirmación antes de pagar',
      detail: 'Validamos disponibilidad real por WhatsApp antes de coordinar entrega.',
      href: '/catalogo.html',
    },
    {
      badge: 'GUÍA INCLUIDA',
      title: 'Acompañamiento post-consulta',
      detail: 'Te indicamos riego por bandeja, luz solar y agua segura para los primeros días.',
      href: '/cuidados.html',
    },
    {
      badge: 'SIN COBRO WEB',
      title: 'Coordinás retiro o envío',
      detail: 'Pagás recién al acordar entrega en San Miguel de Tucumán o consultar envío.',
      href: '/contacto.html',
    },
  ]),
  faqEyebrow: z.string().trim().min(2).max(60).default('Dudas frecuentes'),
  faqTitlePrefix: z.string().trim().min(2).max(80).default('Antes de elegir tu'),
  faqTitleEmphasis: z.string().trim().min(1).max(50).default('primera carnívora.'),
  faqItems: z.array(faqItemSchema).min(1).max(8).default([
    {
      question: '¿Cómo se paga y cuándo confirmo el pedido?',
      answer: 'No cobramos en la web. Enviás tu selección por WhatsApp, te confirmamos stock real con fotos si querés y recién ahí coordinamos efectivo o transferencia.',
    },
    {
      question: '¿Entregan en San Miguel de Tucumán o hacen envíos?',
      answer: 'Podés retirar en San Miguel de Tucumán, coordinar envío a domicilio en el Gran Tucumán o consultarnos por envíos a otras localidades según época.',
    },
    {
      question: '¿Son difíciles de cuidar si es mi primera planta?',
      answer: 'Para empezar recomendamos Venus atrapamoscas o Drosera capensis. Solo necesitan luz brillante o sol directo suave, agua de lluvia o destilada y riego por bandeja.',
    },
    {
      question: '¿Qué agua y sustrato necesitan?',
      answer: 'Siempre agua de lluvia, destilada o de osmosis (nunca agua de la canilla con minerales) y sustrato inerte sin fertilizantes ni tierra negra común.',
    },
  ]),
  howToBuyEyebrow: z.string().trim().min(2).max(60).default('Consulta simple y directa'),
  howToBuyTitlePrefix: z.string().trim().min(2).max(80).default('Cómo llevarte tu carnívora en'),
  howToBuyTitleEmphasis: z.string().trim().min(1).max(40).default('3 pasos.'),
  howToBuyAside: z.string().trim().min(4).max(280).default('Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real y te ayudamos a elegir.'),
  howToBuySteps: z.array(howToBuyStepSchema).min(1).max(4).default([
    {
      title: 'Elegí tus plantas',
      description: 'Explorá el catálogo y sumá al pedido lo que más te guste.',
    },
    {
      title: 'Enviá tu consulta por WhatsApp',
      description: 'En un clic te armamos el mensaje con tu selección. Te confirmamos disponibilidad real y fotos si querés.',
    },
    {
      title: 'Retirá o coordiná entrega en Tucumán',
      description: 'Acordamos horario, medio de pago y te damos los consejos exactos para los primeros días de tu planta.',
    },
  ]),
  speciesStripEyebrow: z.string().trim().min(2).max(60).default('Guías por especie en Tucumán'),
  speciesStripTitlePrefix: z.string().trim().min(1).max(60).default('Buscá por'),
  speciesStripTitleEmphasis: z.string().trim().min(1).max(40).default('especie.'),
  directoryEyebrow: z.string().trim().min(2).max(60).default('Recorré el vivero'),
  directoryTitlePrefix: z.string().trim().min(2).max(80).default('Todo lo que necesitás para'),
  directoryTitleEmphasis: z.string().trim().min(1).max(50).default('elegir y cuidar.'),
  directoryAside: z.string().trim().min(4).max(280).default('Catálogo con stock actualizado, fotos reales sin filtros, guía ilustrada adaptada al clima tucumano y juegos gratis.'),
  directoryCards: z.array(directoryCardSchema).min(1).max(6).default([
    {
      title: 'Catálogo completo',
      description: 'Explorá todas las especies, combos, promociones y cultivares con fotos ampliables en alta definición.',
      href: '/catalogo.html',
      cta: 'Abrir catálogo',
    },
    {
      title: 'Álbum del vivero',
      description: 'Fotografías reales de nuestras trampas, gotas de mucílago, jarros y floraciones en cultivo tucumano.',
      href: '/vivero.html',
      cta: 'Ver álbum',
    },
    {
      title: 'Guía ilustrada de cuidados',
      description: 'Aprendé con láminas botánicas y paso a paso el riego por bandeja, luz solar y sustratos inertes.',
      href: '/cuidados.html',
      cta: 'Leer guía',
    },
    {
      title: 'Zona de juegos gratis',
      description: 'Jugá gratis en línea a Dionaea Strike con tu cuenta gratuita de Google o correo electrónico.',
      href: '/juegos.html',
      cta: 'Explorar juegos',
    },
  ]),
  googleReviews: googleReviewsSchema,
});

const contactShortcutSchema = z.object({
  badge: z.string().trim().min(2).max(32),
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(240),
  cta: z.string().trim().min(2).max(50),
  message: z.string().trim().min(4).max(260),
});

const pagesSettingsSchema = z.object({
  catalogo: z.object({
    eyebrow: z.string().trim().min(2).max(60).default('Catálogo completo'),
    titlePrefix: z.string().trim().min(2).max(80).default('Plantas carnívoras en'),
    titleEmphasis: z.string().trim().min(1).max(50).default('Tucumán.'),
    lead: z.string().trim().min(4).max(280).default('Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido directo por WhatsApp.'),
    leadFrozen: z.string().trim().min(4).max(280).default('Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido por WhatsApp con precios congelados desde 2024.'),
    notePrefix: z.string().trim().min(4).max(160).default('Precios de referencia en pesos argentinos. Tocá cualquier foto para ampliarla.'),
    recommenderEyebrow: z.string().trim().min(2).max(60).default('Asesor inteligente del vivero'),
    recommenderTitle: z.string().trim().min(4).max(120).default('¿No sabés cuál elegir? Te recomendamos según tu espacio.'),
    recommenderLead: z.string().trim().min(4).max(280).default('Contanos cuánta luz tenés en tu patio, balcón o ventana y qué buscás. Comparamos solo ejemplares disponibles de hoy.'),
  }).prefault({}),
  vivero: z.object({
    eyebrow: z.string().trim().min(2).max(60).default('Álbum del vivero'),
    titlePrefix: z.string().trim().min(2).max(80).default('De nuestro vivero,'),
    titleEmphasis: z.string().trim().min(1).max(50).default('sin filtros.'),
    lead: z.string().trim().min(4).max(280).default('Fotografías originales tomadas mientras cultivamos y observamos cada ejemplar en Tucumán. Tocá cualquier foto para ampliarla.'),
    galleryNote: z.string().trim().min(4).max(240).default('Las fotos muestran ejemplares reales de nuestro vivero; la disponibilidad cambia por temporada. Consultá el catálogo vigente antes de armar tu pedido.'),
  }).prefault({}),
  juegos: z.object({
    eyebrow: z.string().trim().min(2).max(60).default('Beneficio para clientes'),
    titlePrefix: z.string().trim().min(2).max(80).default('Juegos gratis del'),
    titleEmphasis: z.string().trim().min(1).max(50).default('vivero.'),
    lead: z.string().trim().min(4).max(280).default('Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y competir en el ranking.'),
  }).prefault({}),
  contacto: z.object({
    eyebrow: z.string().trim().min(2).max(60).default('Atención personalizada'),
    titlePrefix: z.string().trim().min(2).max(80).default('Hablemos directo sobre'),
    titleEmphasis: z.string().trim().min(1).max(50).default('tu planta.'),
    lead: z.string().trim().min(4).max(280).default('Coordinamos stock, entrega en Tucumán y acompañamiento en cuidados para que tu carnívora crezca sana desde el primer día.'),
    cardEyebrow: z.string().trim().min(2).max(60).default('Hablemos de plantas'),
    cardTitlePrefix: z.string().trim().min(2).max(80).default('Tu próxima planta está'),
    cardTitleEmphasis: z.string().trim().min(1).max(50).default('a un mensaje.'),
    cardBody: z.string().trim().min(4).max(260).default('Te ayudamos a elegir según tu sol y espacio, respondemos dudas de cuidado y coordinamos entrega en Tucumán.'),
    cardCtaLabel: z.string().trim().min(2).max(50).default('Escribir por WhatsApp'),
    shortcuts: z.array(contactShortcutSchema).min(1).max(4).default([
      {
        badge: 'STOCK Y ENVÍOS',
        title: 'Consultar disponibilidad y entrega',
        description: 'Confirmamos ejemplares listos hoy y coordinamos entrega o retiro en San Miguel de Tucumán.',
        cta: 'Consultar disponibilidad',
        message: 'Hola, quería consultar qué plantas carnívoras tienen disponibles hoy y cómo coordinar entrega en Tucumán.',
      },
      {
        badge: 'ASESORAMIENTO',
        title: 'Confirmar cuidados de tu planta',
        description: 'Mandanos foto, cuánta luz recibe y qué agua usás para guiarte paso a paso sin costo.',
        cta: 'Pedir asesoramiento',
        message: 'Hola, ya tengo una planta carnívora y quería consultar por sus cuidados (luz, riego y sustrato).',
      },
      {
        badge: 'ARREGLOS Y COMBOS',
        title: 'Combos para regalo o principiantes',
        description: 'Te ayudamos a elegir el primer combo según el sol y el espacio que tengas en casa.',
        cta: 'Preguntar por combos',
        message: 'Hola, quiero asesoramiento para elegir un combo inicial de plantas carnívoras.',
      },
    ]),
  }).prefault({}),
});

const cartSettingsSchema = z.object({
  eyebrow: z.string().trim().min(2).max(50).default('Tu selección'),
  title: z.string().trim().min(2).max(50).default('Mi pedido'),
  emptyTitle: z.string().trim().min(2).max(80).default('Tu pedido está vacío'),
  emptyBody: z.string().trim().min(4).max(200).default('Explorá el catálogo y sumá las plantas que te interesen para consultar por WhatsApp.'),
  noOnlineChargeBadge: z.string().trim().min(4).max(120).default('Sin cobro en la web · Pagás al coordinar entrega'),
  paymentReassurance: z.string().trim().min(4).max(140).default('Efectivo o transferencia al coordinar · Retiro o envío en Tucumán'),
  checkoutNote: z.string().trim().min(4).max(240).default('Tu pedido se confirma por chat de WhatsApp: al enviar se abre la conversación con tus plantas para confirmar precio, stock y entrega.'),
  checkoutCtaLabel: z.string().trim().min(2).max(60).default('Consultar por WhatsApp'),
});

const footerSettingsSchema = z.object({
  tagline: z.string().trim().min(4).max(160).default('Todo crece mejor con amor.'),
  ctaTitle: z.string().trim().min(2).max(90).default('¿No sabés con cuál empezar?'),
  ctaLabel: z.string().trim().min(2).max(48).default('Consultar por WhatsApp'),
  ctaMessage: z.string().trim().min(4).max(260).default('Hola, estuve recorriendo la web de Carnívoras Tucumán y quería asesoramiento para elegir mi primera planta.'),
  speciesLabel: z.string().trim().min(2).max(50).default('Especies en Tucumán:'),
  reviewsLabel: z.string().trim().min(2).max(60).default('Reseñas en Google'),
  reviewsUrl: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? '' : value),
    z.union([z.literal(''), safePathOrHttpsUrl]).default(DEFAULT_GOOGLE_REVIEW_URL),
  ),
  bottomNote: z.string().trim().min(2).max(120).default('Fotografías originales de nuestro vivero.'),
  developerName: z.string().trim().min(2).max(60).default('SMlich Soluciones IT'),
  developerRole: z.string().trim().min(2).max(60).default('Diseño & Ingeniería Web'),
  developerUrl: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? '' : value),
    z.union([z.literal(''), safePathOrHttpsUrl]).default('https://smlich-soluciones.netlify.app'),
  ),
});

export const siteSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  brandSubtitle: z.string().trim().min(1).max(40).default('Tucumán'),
  city: z.string().trim().min(2).max(80),
  currency: z.string().trim().min(3).max(8).default('ARS'),
  whatsappNumber: z.string().trim().regex(/^[0-9]{8,16}$/, 'Usá solo dígitos sin espacios ni "+" (ej. 5493816168898).'),
  whatsappDisplay: z.string().trim().min(6).max(32),
  whatsappDefaultMessage: z.string().trim().min(4).max(260).default('Hola, quisiera consultar por disponibilidad y precios de plantas carnívoras en Tucumán.'),
  floatingWhatsAppLabel: z.string().trim().min(2).max(40).default('¿Dudas? Escribinos'),
  instagramUrl: safePathOrHttpsUrl,
  instagramHandle: z.string().trim().min(2).max(50),
  facebookUrl: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? '' : value),
    z.union([z.literal(''), safePathOrHttpsUrl]),
  ),
  announcementItems: z.array(z.string().trim().min(2).max(90)).min(1).max(6).default([
    'Desde Tucumán para toda Argentina',
    'Fotos reales de nuestras plantas',
    'Consultas directas por WhatsApp',
  ]),
  showPreviewBanner: z.boolean(),
  previewBannerText: z.string().trim().min(4).max(180),
  heroEyebrow: z.string().trim().min(3).max(90),
  heroLatInfoTitle: z.string().trim().min(3).max(90),
  heroLatInfoText: z.string().trim().min(10).max(360),
  heroTitlePrefix: z.string().trim().min(1).max(80),
  heroTitleEmphasis: z.string().trim().min(1).max(40),
  heroTitleSuffix: z.string().trim().max(80),
  heroLead: z.string().trim().min(10).max(360),
  heroImage: safePathOrHttpsUrl.default('/images/gallery/jarro-con-gotas.jpeg'),
  heroImageAlt: z.string().trim().min(4).max(220).default('Trampa verde lima de Nepenthes cubierta de gotas de agua en el vivero.'),
  heroPlateCode: z.string().trim().min(2).max(60).default('YUNGAS 26°48′S'),
  heroPlateCaption: z.string().trim().min(2).max(80).default('Nepenthes · Vivero Tucumán'),
  priceFreezeEnabled: z.boolean(),
  priceFreezeTag: z.string().trim().min(2).max(50),
  priceFreezeLabel: z.string().trim().min(4).max(90),
  priceFreezeStartDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato esperado AAAA-MM-DD.'),
  heroPrimaryCtaLabel: z.string().trim().min(2).max(50),
  heroSecondaryCtaLabel: z.string().trim().min(2).max(60),
  heroProofTag: z.string().trim().min(2).max(8).default('TUC'),
  heroProofTitle: z.string().trim().min(3).max(90).default('Atención directa desde Tucumán, Argentina'),
  heroProofSubtitle: z.string().trim().min(3).max(160).default('Consultá stock vigente, envíos y cuidados personalizados por WhatsApp.'),
  featuredProductIds: z.array(z.string().trim().regex(/^[a-z0-9-]+$/)).min(1).max(8),
  theme: themeSettingsSchema.prefault({}),
  navLabels: navLabelsSchema.prefault({}),
  sections: sectionsVisibilitySchema.prefault({}),
  seasonal: seasonalSettingsSchema.prefault({}),
  home: homeSettingsSchema.prefault({}),
  pages: pagesSettingsSchema.prefault({}),
  cart: cartSettingsSchema.prefault({}),
  footer: footerSettingsSchema.prefault({}),
});

export const productPayloadSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/, 'El identificador debe usar minúsculas, números y guiones.').max(80),
  name: z.string().trim().min(2).max(100),
  species: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(500),
  price: z.coerce.number().int('El precio debe ser un número entero de pesos.').min(0).max(50_000_000),
  category: z.enum(['combos', 'otras', 'venus', 'especiales']),
  categoryLabel: z.string().trim().min(2).max(40),
  image: safePathOrHttpsUrl,
  imageAlt: z.string().trim().min(4).max(240),
  note: z.string().trim().min(2).max(160),
  stockStatus: z.enum(['ask', 'available', 'unavailable']).default('ask'),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const galleryItemPayloadSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/, 'El identificador debe usar minúsculas, números y guiones.').max(80),
  src: safePathOrHttpsUrl,
  width: z.coerce.number().int().min(100).max(6000).default(960),
  height: z.coerce.number().int().min(100).max(6000).default(1280),
  label: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(4).max(320),
  alt: z.string().trim().min(4).max(240),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const gamePayloadSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, 'El slug debe usar minúsculas, números y guiones.').max(80),
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(4).max(400),
  status: z.enum(['coming-soon', 'playable', 'admin-only']).default('coming-soon'),
  requiresAuth: z.boolean().default(true),
  platform: z.string().trim().min(2).max(80).default('Google AI Studio'),
  embedUrl: optionalSafeUrl,
  adminEmbedUrl: optionalSafeUrl,
  coverImage: optionalSafeUrl,
  coverAlt: z.string().trim().max(200).optional().default(''),
  aspectRatio: z.string().trim().regex(/^\d+\s*\/\s*\d+$/, 'Usá formato tipo "16 / 9".').default('16 / 9'),
  badge: z.string().trim().min(2).max(50).default('Gratis con Google'),
  adminProps: z.record(z.string(), z.unknown()).default({}),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const orderItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  price: z.coerce.number().int().min(0).max(50_000_000),
  quantity: z.coerce.number().int().min(1).max(99),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().max(80).optional().default(''),
  customerEmail: z.string().trim().max(160).optional().default(''),
  googleRegistered: z.boolean().optional().default(false),
  authProvider: z.enum(['', 'google', 'facebook', 'email']).optional().default(''),
  deliveryMethod: z.string().trim().max(80).optional().default(''),
  notes: z.string().trim().max(360).optional().default(''),
  items: z.array(orderItemSchema).min(1).max(40),
  source: z.string().trim().max(40).optional().default('whatsapp-cart'),
});

export const orderUpdateSchema = z.object({
  status: z.enum(['nuevo', 'en-proceso', 'confirmado', 'entregado', 'cancelado']),
  adminNotes: z.string().trim().max(400).optional().default(''),
});

export const mediaUploadSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  contentType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  dataBase64: z.string().min(16).max(2_900_000),
});

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function matchesImageSignature(buffer, contentType) {
  if (contentType === 'image/png') {
    return buffer.length >= 8
      && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
      && buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a;
  }

  if (contentType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (contentType === 'image/webp') {
    return buffer.length >= 12
      && buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP';
  }

  return false;
}

export function validateAndDecodeImageBase64(dataBase64, contentType) {
  const cleaned = String(dataBase64 || '').replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const buffer = Buffer.from(cleaned, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen debe pesar menos de 2 MB.');
  }

  if (!matchesImageSignature(buffer, contentType)) {
    throw new Error('El archivo no coincide con una imagen PNG, JPEG o WebP válida.');
  }

  return buffer;
}
