import { galleryItems } from './gallery.js';
import { games } from './games.js';
import { products } from './products.js';

export const THEME_PRESETS = {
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
    'Vivero botánico · Tucumán, Argentina',
    'Fotos reales de nuestras plantas',
    'Consultas directas por WhatsApp',
  ],
  showPreviewBanner: false,
  previewBannerText: 'Vista de prueba · Confirmá precio, stock y entrega por WhatsApp antes de hacer un pedido.',
  heroEyebrow: 'Estación botánica · Tucumán 26.8° S',
  heroLatInfoTitle: '¿Qué significa Tucumán 26.8° S?',
  heroLatInfoText: 'Es la latitud sur de San Miguel de Tucumán. Indica nuestra radiación solar subtropical e inviernos moderados: cultivamos al aire libre para que tu planta llegue sana y ya aclimatada.',
  heroTitlePrefix: 'Plantas carnívoras ',
  heroTitleEmphasis: 'sanas',
  heroTitleSuffix: ' y al mismo precio desde 2024.',
  heroLead: 'Ejemplares vigorosos cultivados en vivero tucumano, con guía práctica de cuidado, asesoramiento por WhatsApp y precios congelados desde agosto de 2024.',
  heroImage: '/images/gallery/jarro-con-gotas.jpeg',
  heroImageAlt: 'Trampa verde lima de Nepenthes cubierta de gotas de agua en el vivero.',
  heroPlateCode: 'LÁMINA 01 · YUNGAS 26°48′S',
  heroPlateCaption: 'Nepenthes · Vivero Tucumán',
  priceFreezeEnabled: true,
  priceFreezeTag: 'Precios congelados',
  priceFreezeLabel: 'Tiempo sin aumentar desde agosto de 2024',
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
    'venus-red-piranha',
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
    showHowToBuy: true,
    showSpeciesStrip: true,
    showDirectory: true,
    showCatalogRecommender: true,
    showVisitCounter: true,
    floatingWhatsAppEnabled: true,
  },
  home: {
    featuredEyebrow: 'Destacadas del vivero',
    featuredTitlePrefix: 'Ejemplares ideales para',
    featuredTitleEmphasis: 'empezar hoy.',
    featuredAside: 'Elegí entre combos iniciales, clásicos fáciles de cuidar y cultivares de colección. Todas con fotos reales del vivero.',
    featuredCtaLabel: 'Ver el catálogo completo',
    featuredSecondaryLabel: 'Leer guía de cuidados antes de elegir',
    howToBuyEyebrow: 'Compra simple y directa',
    howToBuyTitlePrefix: 'Cómo llevarte tu carnívora en',
    howToBuyTitleEmphasis: '3 pasos.',
    howToBuyAside: 'Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real y te ayudamos a elegir.',
    howToBuySteps: [
      {
        title: 'Elegí tus plantas',
        description: 'Explorá el catálogo con precios en pesos argentinos y sumá al pedido las que más te interesen.',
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
        description: 'Jugá gratis en línea a Dionaea Strike con tu cuenta gratuita de Google o correo electrónico.',
        href: '/juegos.html',
        cta: 'Explorar juegos',
      },
    ],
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
      lead: 'Ingresá con Google o correo electrónico para jugar gratis en línea a Dionaea Strike y competir en el ranking.',
    },
    contacto: {
      eyebrow: 'Atención personalizada',
      titlePrefix: 'Hablemos directo sobre',
      titleEmphasis: 'tu planta.',
      lead: 'Coordinamos stock, entrega en Tucumán y asesoramiento post-compra para que tu carnívora crezca sana desde el primer día.',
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
    checkoutNote: 'Al enviar se abre WhatsApp con el detalle de tus plantas y tu nombre para confirmar stock y entrega.',
    checkoutCtaLabel: 'Enviar consulta por WhatsApp',
  },
  footer: {
    tagline: 'Un rincón extraordinario de la naturaleza, cultivado en Tucumán con paciencia.',
    speciesLabel: 'Especies en Tucumán:',
    bottomNote: 'Fotografías originales de nuestro vivero.',
  },
};

function mergePlainObject(base, patch) {
  return patch && typeof patch === 'object' && !Array.isArray(patch)
    ? { ...base, ...patch }
    : { ...base };
}

/** Fusiona un objeto parcial guardado de settings con todos los valores por defecto actuales. */
export function mergeSiteSettings(stored) {
  if (!stored || typeof stored !== 'object') {
    return structuredClone(defaultSiteSettings);
  }

  const storedHome = stored.home && typeof stored.home === 'object' ? stored.home : {};
  const storedPages = stored.pages && typeof stored.pages === 'object' ? stored.pages : {};
  const storedContact = storedPages.contacto && typeof storedPages.contacto === 'object' ? storedPages.contacto : {};

  return {
    ...defaultSiteSettings,
    ...stored,
    announcementItems: Array.isArray(stored.announcementItems) && stored.announcementItems.length > 0
      ? stored.announcementItems
      : defaultSiteSettings.announcementItems,
    featuredProductIds: Array.isArray(stored.featuredProductIds) && stored.featuredProductIds.length > 0
      ? stored.featuredProductIds
      : defaultSiteSettings.featuredProductIds,
    theme: mergePlainObject(defaultSiteSettings.theme, stored.theme),
    navLabels: mergePlainObject(defaultSiteSettings.navLabels, stored.navLabels),
    sections: mergePlainObject(defaultSiteSettings.sections, stored.sections),
    home: {
      ...defaultSiteSettings.home,
      ...storedHome,
      howToBuySteps: Array.isArray(storedHome.howToBuySteps) && storedHome.howToBuySteps.length > 0
        ? storedHome.howToBuySteps
        : defaultSiteSettings.home.howToBuySteps,
      directoryCards: Array.isArray(storedHome.directoryCards) && storedHome.directoryCards.length > 0
        ? storedHome.directoryCards
        : defaultSiteSettings.home.directoryCards,
    },
    pages: {
      catalogo: mergePlainObject(defaultSiteSettings.pages.catalogo, storedPages.catalogo),
      vivero: mergePlainObject(defaultSiteSettings.pages.vivero, storedPages.vivero),
      juegos: mergePlainObject(defaultSiteSettings.pages.juegos, storedPages.juegos),
      contacto: {
        ...defaultSiteSettings.pages.contacto,
        ...storedContact,
        shortcuts: Array.isArray(storedContact.shortcuts) && storedContact.shortcuts.length > 0
          ? storedContact.shortcuts
          : defaultSiteSettings.pages.contacto.shortcuts,
      },
    },
    cart: mergePlainObject(defaultSiteSettings.cart, stored.cart),
    footer: mergePlainObject(defaultSiteSettings.footer, stored.footer),
  };
}

export const defaultAdminProducts = products.map((product, index) => ({
  ...product,
  stockStatus: product.stockStatus ?? 'ask',
  isActive: true,
  sortOrder: index,
}));

export const defaultGalleryItems = galleryItems.map((item, index) => ({
  ...item,
  id: 'foto-' + String(index + 1).padStart(2, '0'),
  isActive: true,
  sortOrder: index,
}));

export const defaultAdminGames = games.map((game, index) => ({
  ...game,
  adminEmbedUrl: game.adminEmbedUrl ?? null,
  adminProps: game.adminProps ?? {
    adminMode: true,
    debugTools: true,
    unlockAll: true,
  },
  sortOrder: index,
}));
