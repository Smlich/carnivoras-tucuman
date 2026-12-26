export const DEFAULT_SITE_URL = 'https://carnivorastucuman.com.ar';
export const RETURN_POLICY_PATH = '/devoluciones.html';
export const DEFAULT_OFFER_VALID_FROM = '2024-08-01';

export const SPECIES_SITEMAP_ROUTES = [
  '/venus-atrapamoscas.html',
  '/drosera.html',
  '/sarracenia.html',
  '/nepenthes.html',
  '/pinguicula.html',
];

export const PUBLIC_SITEMAP_ROUTES = [
  '/',
  '/catalogo.html',
  ...SPECIES_SITEMAP_ROUTES,
  '/vivero.html',
  '/cuidados.html',
  '/juegos.html',
  '/contacto.html',
  '/privacidad.html',
  '/terminos.html',
  RETURN_POLICY_PATH,
];

/** Normaliza el origen canónico público desde variables de entorno, usando carnivorastucuman.com.ar por defecto. */
export function resolveSiteUrl(env = process.env) {
  const candidate = String(env?.SITE_URL || env?.VITE_SITE_URL || '').trim();
  if (!candidate) return DEFAULT_SITE_URL;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Devuelve la fecha actual YYYY-MM-DD según la zona horaria de Argentina. */
export function getArgentinaTodayIso(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(pathOrUrl, baseUrl) {
  const value = String(pathOrUrl || '').trim();
  if (!value) return baseUrl;
  if (/^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith('/') ? value : `/${value}`}`;
}

/** Resuelve la variante JPEG 960w optimizada para Google Merchant / JSON-LD (evita PNG pesados sin compresión). */
export function toMerchantImageUrl(pathOrUrl, baseUrl) {
  const value = String(pathOrUrl || '').trim();
  const catalogMatch = /^\/images\/catalog\/([^/]+)\.(png|jpe?g)$/i.exec(value);
  if (catalogMatch && !catalogMatch[1].startsWith('logo-')) {
    return `${baseUrl}/images/catalog/optimized/${catalogMatch[1]}-960w.jpg`;
  }
  return toAbsoluteUrl(value, baseUrl);
}

/** Construye la política de devoluciones conforme a Schema.org/Google Merchant para plantas vivas perecederas. */
export function buildMerchantReturnPolicy(baseUrl) {
  const origin = resolveSiteUrl({ SITE_URL: baseUrl });
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'AR',
    returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    merchantReturnLink: `${origin}${RETURN_POLICY_PATH}`,
  };
}

/** Construye los detalles de envío declarados en cada Offer: retiro coordinado sin cargo en San Miguel de Tucumán. */
export function buildOfferShippingDetails() {
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: 0,
      currency: 'ARS',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'AR',
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: 0,
        maxValue: 2,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 0,
        maxValue: 2,
        unitCode: 'DAY',
      },
    },
  };
}

/** Devuelve una fecha futura YYYY-MM-DD (fin del año siguiente) para priceValidUntil en Offer JSON-LD. */
export function getDefaultPriceValidUntil(todayIso = getArgentinaTodayIso()) {
  const year = Number(String(todayIso).slice(0, 4));
  const targetYear = Number.isFinite(year) && year >= 2024 ? year + 1 : 2027;
  return `${targetYear}-12-31`;
}

function buildProductSchemaItem(product, baseUrl, targetPageUrl, priceValidUntil = getDefaultPriceValidUntil()) {
  const isAvailable = product?.stockStatus !== 'unavailable';
  const productUrl = product?.id
    ? `${targetPageUrl}#${encodeURIComponent(product.id)}`
    : targetPageUrl;

  const schema = {
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: toMerchantImageUrl(product.image, baseUrl),
    url: productUrl,
    brand: {
      '@type': 'Brand',
      name: 'Carnívoras Tucumán',
    },
    category: product.categoryLabel || product.species || 'Plantas carnívoras',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'ARS',
      price: Number(product.price) || 0,
      validFrom: DEFAULT_OFFER_VALID_FROM,
      priceValidUntil,
      itemCondition: 'https://schema.org/NewCondition',
      availability: isAvailable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: productUrl,
      seller: { '@type': 'Organization', name: 'Carnívoras Tucumán' },
      shippingDetails: buildOfferShippingDetails(),
      hasMerchantReturnPolicy: buildMerchantReturnPolicy(baseUrl),
    },
  };

  if (product?.id) {
    schema.sku = product.id;
  }

  return schema;
}

/** Genera el JSON-LD ItemList para los ejemplares destacados mostrados en la portada (index.html). */
export function buildHomeFeaturedProductsJsonLd(products, featuredProductIds, siteUrl) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const homeUrl = `${baseUrl}/`;
  const allProducts = Array.isArray(products) ? products : [];
  const byId = new Map(allProducts.map((product) => [product.id, product]));
  const ids = Array.isArray(featuredProductIds) ? featuredProductIds : [];
  const selected = ids.map((id) => byId.get(id)).filter(Boolean);
  const list = selected.length > 0 ? selected : allProducts.slice(0, 4);

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Plantas carnívoras destacadas | Carnívoras Tucumán',
    url: homeUrl,
    numberOfItems: list.length,
    itemListElement: list.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: buildProductSchemaItem(product, baseUrl, homeUrl),
    })),
  };
}

/** Genera el feed XML RSS 2.0 compatible con Google Merchant Center (/merchant-feed.xml). */
export function buildMerchantFeedXml(products = [], siteUrl) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const list = Array.isArray(products) ? products : [];

  const itemsXml = list.map((product) => {
    const id = String(product.id || '').trim();
    const productLink = `${baseUrl}/catalogo.html${id ? `#${encodeURIComponent(id)}` : ''}`;
    const imageLink = toMerchantImageUrl(product.image, baseUrl);
    const availability = product?.stockStatus === 'unavailable' ? 'out_of_stock' : 'in_stock';
    const price = Number(product.price) || 0;

    return [
      '    <item>',
      `      <g:id>${escapeXml(id)}</g:id>`,
      `      <g:title>${escapeXml(product.name)}</g:title>`,
      `      <g:description>${escapeXml(product.description)}</g:description>`,
      `      <g:link>${escapeXml(productLink)}</g:link>`,
      `      <g:image_link>${escapeXml(imageLink)}</g:image_link>`,
      `      <g:product_type>Plantas carnívoras &gt; ${escapeXml(product.categoryLabel || product.species || 'Ejemplares')}</g:product_type>`,
      `      <g:availability>${availability}</g:availability>`,
      `      <g:price>${price} ARS</g:price>`,
      '      <g:condition>new</g:condition>',
      '      <g:brand>Carnívoras Tucumán</g:brand>',
      '      <g:identifier_exists>no</g:identifier_exists>',
      '      <g:shipping>',
      '        <g:country>AR</g:country>',
      '        <g:service>Retiro coordinado en San Miguel de Tucumán</g:service>',
      '        <g:price>0 ARS</g:price>',
      '      </g:shipping>',
      '    </item>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '  <channel>',
    '    <title>Carnívoras Tucumán</title>',
    `    <link>${escapeXml(baseUrl)}</link>`,
    '    <description>Catálogo oficial de plantas carnívoras cultivadas en San Miguel de Tucumán, Argentina.</description>',
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

/** Genera el JSON-LD FAQPage de la portada sincronizado con las FAQs visibles. */
export function buildHomeFaqJsonLd(faqItems = []) {
  const validItems = (Array.isArray(faqItems) ? faqItems : []).filter(
    (faq) => faq && String(faq.question || '').trim() && String(faq.answer || '').trim(),
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: validItems.map((faq) => ({
      '@type': 'Question',
      name: String(faq.question).trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: String(faq.answer).trim(),
      },
    })),
  };
}

/** Genera el JSON-LD CollectionPage + ItemList de catálogo sincronizado con el catálogo base. */
export function buildCatalogCollectionJsonLd(products, siteUrl) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const catalogUrl = `${baseUrl}/catalogo.html`;
  const list = Array.isArray(products) ? products : [];

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Plantas Carnívoras: Catálogo y Precios | Carnívoras Tucumán',
    description: 'Catálogo de plantas carnívoras aclimatadas a Tucumán desde $4.000 y Combo inicial $13.000. Retiro en San Miguel, envíos a Yerba Buena y pedido WhatsApp.',
    url: catalogUrl,
    inLanguage: 'es-AR',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: list.length,
      itemListElement: list.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: buildProductSchemaItem(product, baseUrl, catalogUrl),
      })),
    },
  };
}

/** Genera BreadcrumbList, CollectionPage/WebPage y FAQPage JSON-LD para una ficha de especie. */
export function buildSpeciesJsonLdScripts(species, matchingProducts, siteUrl) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const pageUrl = `${baseUrl}/${species.slug}.html`;
  const list = Array.isArray(matchingProducts) ? matchingProducts : [];

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Catálogo', item: `${baseUrl}/catalogo.html` },
      { '@type': 'ListItem', position: 3, name: species.shortName, item: pageUrl },
    ],
  };

  const pageSchema = list.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: species.metaTitle,
        description: species.metaDescription,
        url: pageUrl,
        inLanguage: 'es-AR',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: list.length,
          itemListElement: list.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: buildProductSchemaItem(product, baseUrl, pageUrl),
          })),
        },
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: species.metaTitle,
        description: species.metaDescription,
        url: pageUrl,
        inLanguage: 'es-AR',
      };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (species.faqs || []).map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return [breadcrumb, pageSchema, faqSchema];
}

/** Genera el contenido XML de sitemap.xml usando el origen canónico configurado. */
export function buildSitemapXml(siteUrl, lastmod = getArgentinaTodayIso()) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const urls = PUBLIC_SITEMAP_ROUTES.map((route) => {
    const loc = escapeXml(`${baseUrl}${route}`);
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** Genera robots.txt bloqueando rutas privadas/API y apuntando al sitemap del origen configurado. */
export function buildRobotsTxt(siteUrl) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /admin.html',
    'Disallow: /jugar-dionaea',
    'Disallow: /jugar-dionaea.html',
    'Disallow: /jugar-vivero',
    'Disallow: /jugar-vivero.html',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

/** Genera /llms.txt para resumir estructura, especies, precios base y cuidados locales para motores IA. */
export function buildLlmsTxt(siteUrl, products = [], speciesPages = []) {
  const baseUrl = resolveSiteUrl({ SITE_URL: siteUrl });
  const speciesLines = speciesPages.map(
    (sp) => `- [${sp.shortName} en Tucumán](${baseUrl}/${sp.slug}.html): ${sp.metaDescription}`,
  );
  const productLines = products.map(
    (p) => `- ${p.name} (${p.species}) — $${Number(p.price || 0).toLocaleString('es-AR')} ARS: ${p.description}`,
  );

  return [
    '# Carnívoras Tucumán',
    '',
    '> Vivero especializado en plantas carnívoras cultivadas en San Miguel de Tucumán, Argentina. Precios de referencia en pesos argentinos, fotografías reales sin filtros y atención por WhatsApp.',
    '',
    '## Páginas principales',
    `- [Inicio](${baseUrl}/): Presentación del vivero, ejemplares destacados y contacto directo.`,
    `- [Catálogo completo](${baseUrl}/catalogo.html): Stock, filtros por especie, recomendador y armado de pedido por WhatsApp.`,
    `- [Guía ilustrada de cuidados](${baseUrl}/cuidados.html): Agua destilada/lluvia, luz solar en Tucumán, sustrato inerte y asistente botánico.`,
    `- [Álbum fotográfico del vivero](${baseUrl}/vivero.html): Galería real de cultivo en Tucumán.`,
    `- [Juegos gratis del vivero](${baseUrl}/juegos.html): Dionaea Strike — Carnívora vs Moscas Alien y Vivero Carnívoro — El Ataque de las Moscas, jugables gratis en navegador en modo invitado o con cuenta de Google para el ranking.`,
    `- [Contacto y pedidos](${baseUrl}/contacto.html): WhatsApp (+54 9 381 616-8898) e Instagram (@carnivoras_tucuman).`,
    `- [Política de devoluciones](${baseUrl}/devoluciones.html): Revisión en entrega y condiciones para plantas vivas.`,
    '',
    '## Fichas por especie en Tucumán',
    ...speciesLines,
    '',
    '## Catálogo de referencia',
    ...productLines,
    '',
    '## Reglas esenciales de cultivo en Tucumán',
    '- Agua: siempre agua destilada, desmineralizada, de lluvia o de aire acondicionado. Nunca agua de red ni mineral.',
    '- Sustrato: turba rubia / musgo sphagnum y perlita sin fertilizantes; nunca tierra fértil ni compost.',
    '- Sol: Venus y Sarracenia aman 4-6 h de sol evitando la siesta extrema tucumana (12-16 h en verano); Nepenthes y Pinguicula prefieren luz brillante indirecta.',
    '',
  ].join('\n');
}
