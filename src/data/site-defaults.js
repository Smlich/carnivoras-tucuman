import { galleryItems } from './gallery.js';
import { games } from './games.js';
import { products } from './products.js';
import {
  NEW_YEAR_SEASONAL_PRESET,
} from '../holiday/holiday-config.js';

export const THEME_PRESETS = {
  'ano-nuevo-2027': {
    label: 'Año Nuevo 2027 (Champán & Yungas)',
    primaryDark: '#051610',
    primaryCanopy: '#0b261c',
    accentLime: '#c8f547',
    accentPrimary: '#1a6d36',
    accentCrimson: '#c98a2c',
    paperBg: '#f5f3e7',
    surfaceBg: '#fcfbf4',
    inkColor: '#0a2017',
  },
  'yungas-editorial': {
    label: 'Yungas Editorial (Original)',
    primaryDark: '#051610',
    primaryCanopy: '#0b261c',
    accentLime: '#b7f43e',
    accentPrimary: '#1a6d36',
    accentCrimson: '#d93b32',
    paperBg: '#f3f3e6',
    surfaceBg: '#fbfbf3',
    inkColor: '#0a2017',
  },
  'selva-esmeralda': {
    label: 'Selva Esmeralda',
    primaryDark: '#061a14',
    primaryCanopy: '#0f3326',
    accentLime: '#8bf5a0',
    accentPrimary: '#166534',
    accentCrimson: '#c83e2b',
    paperBg: '#f2f6f0',
    surfaceBg: '#fafcf9',
    inkColor: '#0c2319',
  },
  'terracota-botanica': {
    label: 'Terracota Botánica',
    primaryDark: '#1c1410',
    primaryCanopy: '#2e211a',
    accentLime: '#d9f26b',
    accentPrimary: '#24663b',
    accentCrimson: '#c7462d',
    paperBg: '#f7f2e8',
    surfaceBg: '#fdfbf6',
    inkColor: '#1f1914',
  },
  'herbario-nocturno': {
    label: 'Herbario Profundo',
    primaryDark: '#07131c',
    primaryCanopy: '#102433',
    accentLime: '#a7f359',
    accentPrimary: '#156c4b',
    accentCrimson: '#d94848',
    paperBg: '#f1f4f2',
    surfaceBg: '#fafcfb',
    inkColor: '#0b1d26',
  },
  'navidad-botanica': {
    label: 'Navidad Botánica (Fiestas)',
    primaryDark: '#061811',
    primaryCanopy: '#0c2b1e',
    accentLime: '#c5f542',
    accentPrimary: '#196b38',
    accentCrimson: '#c92a2a',
    paperBg: '#f5f2e6',
    surfaceBg: '#fcfaf2',
    inkColor: '#0a2017',
  },
};

export const STORE_LOCAL_SERVICE_INFO = {
  hoursSummary: 'Lunes a domingos de 09:00 a 20:00 h (consultas por WhatsApp y retiros con horario coordinado)',
  opens: '09:00',
  closes: '20:00',
  pickupAddress: 'Asunción 1474, San Miguel de Tucumán',
  pickupNote: 'Retiro sin cargo coordinando horario previo por WhatsApp para revisar tu planta en mano.',
  deliveryZones: 'Yerba Buena, Tafí Viejo, Banda del Río Salí y Gran Tucumán (envío en el día por Uber).',
};

export const defaultSiteSettings = {
  storeName: 'Carnívoras Tucumán',
  brandSubtitle: 'Tucumán',
  city: 'Tucumán, Argentina',
  currency: 'ARS',
  whatsappNumber: '5493816168898',
  whatsappDisplay: '+54 9 381 616 8898',
  whatsappDefaultMessage: 'Hola, quisiera consultar por disponibilidad y precios de plantas carnívoras en Tucumán.',
  floatingWhatsAppLabel: '¿Dudas? Escribinos',
  instagramUrl: 'https://www.instagram.com/carnivoras_tucuman/',
  instagramHandle: '@carnivoras_tucuman',
  facebookUrl: '',
  announcementItems: [
    'Desde Tucumán para toda Argentina',
    'Fotos reales de nuestras plantas',
    'Consultas directas por WhatsApp',
  ],
  showPreviewBanner: false,
  previewBannerText: 'Vista de prueba · Confirmá precio, stock y entrega por WhatsApp antes de hacer un pedido.',
  heroEyebrow: 'Coordenadas · Tucumán 26.8° S',
  heroLatInfoTitle: '¿Qué significa Tucumán 26.8° S?',
  heroLatInfoText: 'Es la latitud sur de San Miguel de Tucumán. Indica nuestra radiación solar subtropical e inviernos moderados.',
  heroTitlePrefix: 'Plantas carnívoras en',
  heroTitleEmphasis: 'Tucumán,',
  heroTitleSuffix: 'reales y al mismo precio desde 2024.',
  heroLead: 'Vivero propio con plantas aclimatadas desde $4.000 y Combo inicial a $13.000. Retiro sin cargo en San Miguel de Tucumán, envíos a Yerba Buena y guía por WhatsApp.',
  heroImage: '/images/gallery/jarro-con-gotas.jpeg',
  heroImageAlt: 'Trampa verde lima de Nepenthes cubierta de gotas de agua en el vivero.',
  heroPlateCode: 'YUNGAS 26°48′S',
  heroPlateCaption: 'Nepenthes · Vivero Tucumán',
  priceFreezeEnabled: true,
  priceFreezeTag: 'Precios congelados',
  priceFreezeLabel: 'Tiempo sin aumentar nuestros precios.',
  priceFreezeStartDate: '2024-08-01',
  heroPrimaryCtaLabel: 'Ver catálogo y precios',
  heroSecondaryCtaLabel: 'Guía ilustrada de cuidados',
  heroProofTag: 'TUC',
  heroProofTitle: 'Atención directa desde Tucumán, Argentina',
  heroProofSubtitle: 'Consultá stock vigente, envíos y cuidados personalizados por WhatsApp.',
  featuredProductIds: [
    'combo-tres-carnivoras',
    'venus-pequena',
    'drosera-capensis-unidad',
    'venus-bohemian-garnet',
  ],
  theme: {
    preset: 'yungas-editorial',
    primaryDark: '#051610',
    primaryCanopy: '#0b261c',
    accentLime: '#b7f43e',
    accentPrimary: '#1a6d36',
    accentCrimson: '#d93b32',
    paperBg: '#f3f3e6',
    surfaceBg: '#fbfbf3',
    inkColor: '#0a2017',
    buttonRadius: 'pill',
    density: 'comfortable',
  },
  navLabels: {
    inicio: 'Inicio',
    catalogo: 'Catálogo',
    vivero: 'Vivero',
    cuidados: 'Cuidados',
    juegos: 'Juegos',
    contacto: 'Contacto',
  },
  sections: {
    showAnnouncementBar: true,
    showHeroProof: true,
    showTrustStrip: true,
    showHowToBuy: true,
    showSpeciesStrip: true,
    showDirectory: true,
    showGoogleReviews: true,
    showHomeFaq: true,
    showCatalogRecommender: true,
    showVisitCounter: true,
    floatingWhatsAppEnabled: true,
  },
  seasonal: { ...NEW_YEAR_SEASONAL_PRESET },
  home: {
    featuredEyebrow: 'Destacadas del vivero',
    featuredTitlePrefix: 'Ejemplares ideales para',
    featuredTitleEmphasis: 'empezar hoy.',
    featuredAside: 'Elegí entre combos iniciales, clásicos fáciles de cuidar y cultivares de colección. Todas con fotos reales.',
    featuredCtaLabel: 'Ver el catálogo completo',
    featuredSecondaryLabel: 'Leer guía de cuidados antes de elegir',
    trustBarItems: [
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
    ],
    faqEyebrow: 'Dudas frecuentes',
    faqTitlePrefix: 'Antes de elegir tu',
    faqTitleEmphasis: 'primera carnívora.',
    faqItems: [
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
    ],
    howToBuyEyebrow: 'Consulta simple y directa',
    howToBuyTitlePrefix: 'Cómo llevarte tu carnívora en',
    howToBuyTitleEmphasis: '3 pasos.',
    howToBuyAside: 'Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real y te ayudamos a elegir.',
    howToBuySteps: [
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
    ],
    speciesStripEyebrow: 'Guías por especie en Tucumán',
    speciesStripTitlePrefix: 'Buscá por',
    speciesStripTitleEmphasis: 'especie.',
    directoryEyebrow: 'Recorré el vivero',
    directoryTitlePrefix: 'Todo lo que necesitás para',
    directoryTitleEmphasis: 'elegir y cuidar.',
    directoryAside: 'Catálogo con stock actualizado, fotos reales sin filtros, guía ilustrada adaptada al clima tucumano y juegos gratis.',
    directoryCards: [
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
        description: 'Probá gratis Dionaea Strike y Vivero Carnívoro en modo invitado, o iniciá sesión con Google o correo para el ranking.',
        href: '/juegos.html',
        cta: 'Explorar juegos',
      },
    ],
    googleReviews: {
      eyebrow: 'Opiniones en Google',
      titlePrefix: 'Quienes ya cultivan en',
      titleEmphasis: 'Tucumán.',
      aside: 'Centralizamos todas las experiencias en Google Maps para que siempre veas opiniones reales en un solo lugar.',
      ratingScore: '5,0',
      reviewCount: 6,
      reviewUrl: 'https://g.page/r/CfQddowOHthdEBM/review',
      mapsUrl: 'https://www.google.com/maps/place/Carn%C3%ADvoras+Tucum%C3%A1n/@-26.807146,-65.220969,17z/data=!4m8!3m7!1s0x94225d002ef550ab:0x5dd81e0e8c761df4!8m2!3d-26.807146!4d-65.2183941!9m1!1b1!16s%2Fg%2F11zy2qbc1d',
      ctaLabel: 'Dejar mi reseña en Google',
      secondaryLabel: 'Ver todas en Google Maps',
      items: [
        {
          author: 'Natalia Noemí Romero',
          rating: 5,
          quote: 'Ella muy amable! Y las plantas hermosas, y si necesitas te hace un seguimiento para ayudarte a criarla 👌🏻❤️',
          meta: 'Opinión en Google Maps',
        },
      ],
    },
  },
  pages: {
    catalogo: {
      eyebrow: 'Catálogo completo',
      titlePrefix: 'Plantas carnívoras en',
      titleEmphasis: 'Tucumán.',
      lead: 'Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido directo por WhatsApp.',
      leadFrozen: 'Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido por WhatsApp con precios congelados desde 2024.',
      notePrefix: 'Precios de referencia en pesos argentinos. Tocá cualquier foto para ampliarla.',
      recommenderEyebrow: 'Asesor inteligente del vivero',
      recommenderTitle: '¿No sabés cuál elegir? Te recomendamos según tu espacio.',
      recommenderLead: 'Contanos cuánta luz tenés en tu patio, balcón o ventana y qué buscás. Comparamos solo ejemplares disponibles de hoy.',
    },
    vivero: {
      eyebrow: 'Álbum del vivero',
      titlePrefix: 'De nuestro vivero,',
      titleEmphasis: 'sin filtros.',
      lead: 'Fotografías originales tomadas mientras cultivamos y observamos cada ejemplar en Tucumán. Tocá cualquier foto para ampliarla.',
      galleryNote: 'Las fotos muestran ejemplares reales de nuestro vivero; la disponibilidad cambia por temporada. Consultá el catálogo vigente antes de armar tu pedido.',
    },
    juegos: {
      eyebrow: 'Beneficio para clientes',
      titlePrefix: 'Juegos gratis del',
      titleEmphasis: 'vivero.',
      lead: 'Probá gratis en modo invitado Dionaea Strike y Vivero Carnívoro sin registrarte, o iniciá sesión con Google o correo para guardar tu puntaje en el ranking.',
    },
    contacto: {
      eyebrow: 'Atención personalizada',
      titlePrefix: 'Hablemos directo sobre',
      titleEmphasis: 'tu planta.',
      lead: 'Coordinamos stock, entrega en Tucumán y acompañamiento en cuidados para que tu carnívora crezca sana desde el primer día.',
      cardEyebrow: 'Hablemos de plantas',
      cardTitlePrefix: 'Tu próxima planta está',
      cardTitleEmphasis: 'a un mensaje.',
      cardBody: 'Te ayudamos a elegir según tu sol y espacio, respondemos dudas de cuidado y coordinamos entrega en Tucumán.',
      cardCtaLabel: 'Escribir por WhatsApp',
      shortcuts: [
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
      ],
    },
  },
  cart: {
    eyebrow: 'Tu selección',
    title: 'Mi pedido',
    emptyTitle: 'Tu pedido está vacío',
    emptyBody: 'Explorá el catálogo y sumá las plantas que te interesen para consultar por WhatsApp.',
    noOnlineChargeBadge: 'Sin cobro en la web · Pagás al coordinar entrega',
    paymentReassurance: 'Efectivo o transferencia al coordinar · Retiro o envío en Tucumán',
    checkoutNote: 'Tu pedido se confirma por chat de WhatsApp: al enviar se abre la conversación con tus plantas para confirmar precio, stock y entrega.',
    checkoutCtaLabel: 'Consultar por WhatsApp',
  },
  footer: {
    tagline: 'Todo crece mejor con amor.',
    ctaTitle: '¿No sabés con cuál empezar?',
    ctaLabel: 'Consultar por WhatsApp',
    ctaMessage: 'Hola, estuve recorriendo la web de Carnívoras Tucumán y quería asesoramiento para elegir mi primera planta.',
    speciesLabel: 'Especies en Tucumán:',
    reviewsLabel: 'Reseñas en Google',
    reviewsUrl: 'https://g.page/r/CfQddowOHthdEBM/review',
    bottomNote: 'Fotografías originales de nuestro vivero.',
    developerName: 'SMlich Soluciones IT',
    developerRole: 'Diseño & Ingeniería Web',
    developerUrl: 'https://smlich-soluciones.netlify.app',
  },
};

function mergePlainObject(base, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ...base };
  }
  const next = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return next;
}

const LEGACY_JUEGOS_LEADS = new Set([
  'Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y competir en el ranking.',
  'Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y Vivero Carnívoro y competir en el ranking.',
]);
const LEGACY_JUEGOS_CARD_DESCS = new Set([
  'Jugá gratis en línea a Dionaea Strike con tu cuenta gratuita de Google o correo electrónico.',
  'Jugá gratis en línea a Dionaea Strike y Vivero Carnívoro con tu cuenta gratuita de Google o correo electrónico.',
]);
const LEGACY_HERO_LEAD = 'Ejemplares vigorosos adaptados al clima tucumano, con guía práctica de cuidado y asesoramiento por WhatsApp.';

/** Fusiona un objeto parcial guardado de settings con todos los valores por defecto actuales. */
export function mergeSiteSettings(stored) {
  if (!stored || typeof stored !== 'object') {
    return structuredClone(defaultSiteSettings);
  }

  const storedHome = stored.home && typeof stored.home === 'object' ? stored.home : {};
  const storedPages = stored.pages && typeof stored.pages === 'object' ? stored.pages : {};
  const storedContact = storedPages.contacto && typeof storedPages.contacto === 'object' ? storedPages.contacto : {};
  const mergedJuegosPage = mergePlainObject(defaultSiteSettings.pages.juegos, storedPages.juegos);
  if (LEGACY_JUEGOS_LEADS.has(mergedJuegosPage.lead)) {
    mergedJuegosPage.lead = defaultSiteSettings.pages.juegos.lead;
  }

  const upgradedHero = {};
  if (stored.heroTitlePrefix === 'Plantas carnívoras' && stored.heroTitleEmphasis === 'REALES') {
    upgradedHero.heroTitlePrefix = defaultSiteSettings.heroTitlePrefix;
    upgradedHero.heroTitleEmphasis = defaultSiteSettings.heroTitleEmphasis;
    upgradedHero.heroTitleSuffix = defaultSiteSettings.heroTitleSuffix;
  }
  if (stored.heroLead === LEGACY_HERO_LEAD) {
    upgradedHero.heroLead = defaultSiteSettings.heroLead;
  }

  return {
    ...defaultSiteSettings,
    ...stored,
    ...upgradedHero,
    announcementItems: Array.isArray(stored.announcementItems) && stored.announcementItems.length > 0
      ? stored.announcementItems
      : defaultSiteSettings.announcementItems,
    featuredProductIds: Array.isArray(stored.featuredProductIds) && stored.featuredProductIds.length > 0
      ? stored.featuredProductIds
      : defaultSiteSettings.featuredProductIds,
    theme: mergePlainObject(defaultSiteSettings.theme, stored.theme),
    navLabels: mergePlainObject(defaultSiteSettings.navLabels, stored.navLabels),
    sections: mergePlainObject(defaultSiteSettings.sections, stored.sections),
    seasonal: (() => {
      const rawSeasonal = stored.seasonal && typeof stored.seasonal === 'object' ? stored.seasonal : null;
      if (
        rawSeasonal
        && !rawSeasonal.campaignEpoch
        && rawSeasonal.enabled !== false
        && rawSeasonal.themeId === 'christmas'
        && (!rawSeasonal.badge || rawSeasonal.badge === 'Especial Fiestas')
      ) {
        return {
          ...defaultSiteSettings.seasonal,
          garlandEnabled: rawSeasonal.garlandEnabled ?? true,
          snowEnabled: rawSeasonal.snowEnabled ?? true,
          catalogGiftBadgeEnabled: rawSeasonal.catalogGiftBadgeEnabled ?? true,
          cartGiftOptionEnabled: rawSeasonal.cartGiftOptionEnabled ?? true,
        };
      }
      return mergePlainObject(defaultSiteSettings.seasonal, rawSeasonal);
    })(),
    home: {
      ...defaultSiteSettings.home,
      ...storedHome,
      featuredTitleEmphasis: storedHome.featuredTitleEmphasis === 'EMPEZAR.'
        ? defaultSiteSettings.home.featuredTitleEmphasis
        : (storedHome.featuredTitleEmphasis ?? defaultSiteSettings.home.featuredTitleEmphasis),
      trustBarItems: Array.isArray(storedHome.trustBarItems) && storedHome.trustBarItems.length > 0
        ? storedHome.trustBarItems.map((item, idx) => (
          item && typeof item === 'object' && item.href === undefined
            ? { ...item, href: defaultSiteSettings.home.trustBarItems[idx]?.href ?? null }
            : item
        ))
        : defaultSiteSettings.home.trustBarItems,
      howToBuySteps: Array.isArray(storedHome.howToBuySteps) && storedHome.howToBuySteps.length > 0
        ? storedHome.howToBuySteps
        : defaultSiteSettings.home.howToBuySteps,
      directoryCards: Array.isArray(storedHome.directoryCards) && storedHome.directoryCards.length > 0
        ? storedHome.directoryCards.map((card) => (
          card && typeof card === 'object' && card.href === '/juegos.html' && LEGACY_JUEGOS_CARD_DESCS.has(card.description)
            ? { ...card, description: defaultSiteSettings.home.directoryCards[3].description }
            : card
        ))
        : defaultSiteSettings.home.directoryCards,
      faqItems: Array.isArray(storedHome.faqItems) && storedHome.faqItems.length > 0
        ? storedHome.faqItems
        : defaultSiteSettings.home.faqItems,
      googleReviews: (() => {
        const mergedReviews = mergePlainObject(defaultSiteSettings.home.googleReviews, storedHome.googleReviews);
        mergedReviews.items = Array.isArray(storedHome.googleReviews?.items) && storedHome.googleReviews.items.length > 0
          ? storedHome.googleReviews.items
          : defaultSiteSettings.home.googleReviews.items;
        return mergedReviews;
      })(),
    },
    pages: {
      catalogo: mergePlainObject(defaultSiteSettings.pages.catalogo, storedPages.catalogo),
      vivero: mergePlainObject(defaultSiteSettings.pages.vivero, storedPages.vivero),
      juegos: mergedJuegosPage,
      contacto: {
        ...defaultSiteSettings.pages.contacto,
        ...storedContact,
        shortcuts: Array.isArray(storedContact.shortcuts) && storedContact.shortcuts.length > 0
          ? storedContact.shortcuts
          : defaultSiteSettings.pages.contacto.shortcuts,
      },
    },
    cart: mergePlainObject(defaultSiteSettings.cart, stored.cart),
    footer: (() => {
      const mergedFooter = mergePlainObject(defaultSiteSettings.footer, stored.footer);
      if (mergedFooter.developerUrl === '/smlich.html') {
        mergedFooter.developerUrl = defaultSiteSettings.footer.developerUrl;
      }
      return mergedFooter;
    })(),
  };
}

export function mapDefaultGalleryItems(items) {
  return items.map((item, index) => ({
    ...item,
    id: 'foto-' + String(index + 1).padStart(2, '0'),
    isActive: true,
    sortOrder: index,
  }));
}

export function mapDefaultAdminGames(items) {
  return items.map((game, index) => ({
    ...game,
    adminEmbedUrl: game.adminEmbedUrl ?? null,
    adminProps: game.adminProps ?? {
      adminMode: true,
      debugTools: true,
      unlockAll: true,
    },
    sortOrder: index,
  }));
}

export const defaultAdminProducts = /*#__PURE__*/ products.map((product, index) => ({
  ...product,
  stockStatus: product.stockStatus ?? 'ask',
  isActive: true,
  sortOrder: index,
}));

export const defaultGalleryItems = /*#__PURE__*/ mapDefaultGalleryItems(galleryItems);

export const defaultAdminGames = /*#__PURE__*/ mapDefaultAdminGames(games);
