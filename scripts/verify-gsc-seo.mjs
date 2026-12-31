import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { products as defaultProducts } from '../src/data/products.js';
import { defaultSiteSettings } from '../src/data/site-defaults.js';
import { getActiveSeasonalTheme, isHolidayActive } from '../src/holiday/holiday-config.js';
import {
  DEFAULT_SITE_URL,
  PUBLIC_SITEMAP_ROUTES,
  RETURN_POLICY_PATH,
  SPECIES_SITEMAP_ROUTES,
  resolveSiteUrl,
} from './seo-config.mjs';

const projectRoot = resolve(import.meta.dirname, '..');
const distDir = resolve(projectRoot, 'dist');
const siteUrl = resolveSiteUrl(process.env);
const MAX_INLINE_STYLE_BYTES = 10 * 1024;
const MAX_PRODUCT_IMAGE_BYTES = 500 * 1024;

const failures = [];
let checksPassed = 0;

function assert(condition, message) {
  if (condition) {
    checksPassed += 1;
    return true;
  }
  failures.push(message);
  return false;
}

function routeToDistFile(route) {
  return route === '/' ? 'index.html' : route.replace(/^\/+/, '');
}

function extractProductsFromJsonLd(node, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    for (const item of node) extractProductsFromJsonLd(item, found);
    return found;
  }
  if (node['@type'] === 'Product') {
    found.push(node);
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') {
      extractProductsFromJsonLd(value, found);
    }
  }
  return found;
}

function extractDomIds(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\bid=["']([^"']+)["']/gi)) {
    ids.add(match[1]);
  }
  return ids;
}

function validateMerchantProduct(product, fileName, domIds, seenOfferUrls) {
  const label = `${fileName} -> Product "${product.name || '(sin nombre)'}"`;
  assert(Boolean(product.name && String(product.name).trim()), `${label}: falta name`);
  assert(Boolean(product.description && String(product.description).trim()), `${label}: falta description`);
  assert(typeof product.image === 'string' && /^https?:\/\//i.test(product.image), `${label}: image debe ser URL absoluta`);
  if (typeof product.image === 'string' && product.image.startsWith(`${siteUrl}/`)) {
    const relImgPath = product.image.slice(siteUrl.length).replace(/^\/+/, '');
    const distImgPath = resolve(distDir, relImgPath);
    assert(existsSync(distImgPath), `${label}: no existe la imagen ${relImgPath} en dist/`);
    if (existsSync(distImgPath)) {
      const imgBytes = statSync(distImgPath).size;
      assert(
        imgBytes <= MAX_PRODUCT_IMAGE_BYTES,
        `${label}: la imagen ${relImgPath} pesa ${imgBytes} bytes (límite ${MAX_PRODUCT_IMAGE_BYTES}); usá la variante -960w.jpg`,
      );
    }
  }
  assert(Boolean(product.sku && String(product.sku).trim()), `${label}: falta sku`);
  assert(Boolean(product.brand?.name), `${label}: falta brand.name`);

  // Regla anti-spam de Google: prohibido fabricar reseñas o ratings sin fuente verificada.
  assert(
    !('aggregateRating' in product) && !('review' in product),
    `${label}: no debe incluir aggregateRating ni review sin reseñas verificadas reales`,
  );

  const offer = product.offers;
  assert(offer && offer['@type'] === 'Offer', `${label}: falta offers.@type = Offer`);
  if (!offer) return;

  assert(offer.priceCurrency === 'ARS', `${label}: offers.priceCurrency debe ser ARS`);
  assert(typeof offer.price === 'number' && Number.isFinite(offer.price) && offer.price > 0, `${label}: offers.price debe ser numérico > 0`);
  assert(
    typeof offer.validFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(offer.validFrom),
    `${label}: offers.validFrom debe ser fecha YYYY-MM-DD (${offer.validFrom})`,
  );
  assert(
    typeof offer.priceValidUntil === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(offer.priceValidUntil),
    `${label}: offers.priceValidUntil debe ser fecha YYYY-MM-DD (${offer.priceValidUntil})`,
  );
  assert(
    offer.availability === 'https://schema.org/InStock' || offer.availability === 'https://schema.org/OutOfStock',
    `${label}: offers.availability inválido`,
  );
  assert(offer.itemCondition === 'https://schema.org/NewCondition', `${label}: offers.itemCondition debe ser NewCondition`);

  assert(typeof offer.url === 'string' && offer.url.startsWith(`${siteUrl}/`), `${label}: offers.url inválido (${offer.url})`);
  if (offer.url) {
    assert(!seenOfferUrls.has(offer.url), `${label}: offers.url duplicada en la página (${offer.url})`);
    seenOfferUrls.add(offer.url);

    const hashIndex = offer.url.indexOf('#');
    assert(hashIndex !== -1, `${label}: offers.url debe incluir fragmento #id único (${offer.url})`);
    if (hashIndex !== -1) {
      const fragment = decodeURIComponent(offer.url.slice(hashIndex + 1));
      assert(domIds.has(fragment), `${label}: el fragmento #${fragment} de offers.url no existe como id en ${fileName}`);
    }
  }

  const shipping = offer.shippingDetails;
  assert(shipping && shipping['@type'] === 'OfferShippingDetails', `${label}: falta offers.shippingDetails`);
  if (shipping) {
    assert(
      shipping.shippingRate?.['@type'] === 'MonetaryAmount'
        && shipping.shippingRate?.currency === 'ARS'
        && typeof shipping.shippingRate?.value === 'number',
      `${label}: shippingDetails.shippingRate inválido`,
    );
    assert(
      shipping.shippingDestination?.['@type'] === 'DefinedRegion'
        && shipping.shippingDestination?.addressCountry === 'AR',
      `${label}: shippingDetails.shippingDestination.addressCountry debe ser AR`,
    );
    assert(
      shipping.deliveryTime?.['@type'] === 'ShippingDeliveryTime'
        && shipping.deliveryTime?.handlingTime?.unitCode === 'DAY'
        && shipping.deliveryTime?.transitTime?.unitCode === 'DAY',
      `${label}: shippingDetails.deliveryTime inválido`,
    );
  }

  const policy = offer.hasMerchantReturnPolicy;
  assert(policy && policy['@type'] === 'MerchantReturnPolicy', `${label}: falta offers.hasMerchantReturnPolicy`);
  if (policy) {
    assert(policy.applicableCountry === 'AR', `${label}: hasMerchantReturnPolicy.applicableCountry debe ser AR`);
    assert(
      policy.returnPolicyCategory === 'https://schema.org/MerchantReturnNotPermitted',
      `${label}: returnPolicyCategory debe ser MerchantReturnNotPermitted`,
    );
    assert(
      !('merchantReturnDays' in policy),
      `${label}: MerchantReturnNotPermitted no debe declarar merchantReturnDays`,
    );
    assert(
      policy.merchantReturnLink === `${siteUrl}${RETURN_POLICY_PATH}`,
      `${label}: merchantReturnLink debe apuntar a ${siteUrl}${RETURN_POLICY_PATH}`,
    );
  }
}

function main() {
  assert(existsSync(distDir), 'No existe el directorio dist/. Ejecutá primero npm run build.');
  if (!existsSync(distDir)) {
    reportAndExit();
  }

  const sitemapPath = resolve(distDir, 'sitemap.xml');
  assert(existsSync(sitemapPath), 'Falta dist/sitemap.xml');
  const sitemapXml = existsSync(sitemapPath) ? readFileSync(sitemapPath, 'utf8') : '';
  assert(!sitemapXml.includes('admin.html'), 'sitemap.xml no debe incluir admin.html');
  assert(!sitemapXml.includes('jugar-dionaea'), 'sitemap.xml no debe incluir jugar-dionaea');
  assert(!sitemapXml.includes('jugar-vivero'), 'sitemap.xml no debe incluir jugar-vivero');

  const productPages = new Set(['index.html', 'catalogo.html', ...SPECIES_SITEMAP_ROUTES.map((route) => routeToDistFile(route))]);
  let totalProductsValidated = 0;

  for (const route of PUBLIC_SITEMAP_ROUTES) {
    const fileName = routeToDistFile(route);
    const filePath = resolve(distDir, fileName);
    assert(existsSync(filePath), `Falta archivo público en dist/: ${fileName}`);
    assert(sitemapXml.includes(`<loc>${siteUrl}${route}</loc>`), `Falta <loc>${siteUrl}${route}</loc> en sitemap.xml`);
    if (!existsSync(filePath)) continue;

    const html = readFileSync(filePath, 'utf8');
    const expectedCanonical = `${siteUrl}${route}`;
    const canonicalMatch = /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i.exec(html);
    assert(canonicalMatch && canonicalMatch[1] === expectedCanonical, `${fileName}: canonical esperado ${expectedCanonical}`);

    const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
    const titleText = titleMatch ? titleMatch[1].trim() : '';
    assert(Boolean(titleText), `${fileName}: falta <title> no vacío`);
    assert(
      titleText.length >= 45 && titleText.length <= 60,
      `${fileName}: <title> fuera de rango óptimo 45–60 caracteres (${titleText.length}: "${titleText}")`,
    );

    const descMatch = /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i.exec(html)
      || /<meta\s+[^>]*content=["']([^"']+)["'][^>]*name=["']description["'][^>]*>/i.exec(html);
    const descText = descMatch ? descMatch[1].trim() : '';
    assert(Boolean(descText), `${fileName}: falta <meta name="description">`);
    assert(
      descText.length >= 120 && descText.length <= 160,
      `${fileName}: meta description fuera de rango 120–160 caracteres (${descText.length})`,
    );

    assert(
      !html.includes('/cuidados.html#agua'),
      `${fileName}: contiene ancla rota /cuidados.html#agua (usar /cuidados.html#riego)`,
    );

    if (isHolidayActive(defaultSiteSettings)) {
      const htmlTagMatch = /<html\b[^>]*>/i.exec(html);
      const expectedSeasonal = getActiveSeasonalTheme(defaultSiteSettings);
      assert(
        Boolean(htmlTagMatch && htmlTagMatch[0].includes(`data-seasonal="${expectedSeasonal}"`)),
        `${fileName}: falta data-seasonal="${expectedSeasonal}" en <html> (causa CLS de hidratación en modo estacional)`,
      );
    }

    const h1Count = [...html.matchAll(/<h1\b/gi)].length;
    assert(h1Count === 1, `${fileName}: debe tener exactamente 1 <h1> (tiene ${h1Count})`);

    assert(!/fonts\.googleapis\.com/i.test(html), `${fileName}: no debe enlazar fonts.googleapis.com en páginas públicas`);

    for (const styleMatch of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      const styleBytes = Buffer.byteLength(styleMatch[1], 'utf8');
      assert(
        styleBytes <= MAX_INLINE_STYLE_BYTES,
        `${fileName}: contiene <style> inline de ${styleBytes} bytes (límite ${MAX_INLINE_STYLE_BYTES}); no inlinees el CSS completo`,
      );
    }

    const jsonLdBlocks = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    assert(jsonLdBlocks.length >= 1, `${fileName}: falta JSON-LD`);

    const parsedSchemas = [];
    for (const block of jsonLdBlocks) {
      try {
        parsedSchemas.push(JSON.parse(block[1]));
      } catch (error) {
        assert(false, `${fileName}: JSON-LD inválido (${error.message})`);
      }
    }

    if (fileName !== 'index.html') {
      const breadcrumbSchema = parsedSchemas.find((item) => item['@type'] === 'BreadcrumbList');
      assert(
        Boolean(breadcrumbSchema && Array.isArray(breadcrumbSchema.itemListElement) && breadcrumbSchema.itemListElement.length >= 2),
        `${fileName}: falta schema BreadcrumbList válido`,
      );
    }

    const plainTextCheck = html.replace(/<[^>]+>/g, '');
    assert(
      !plainTextCheck.includes('InicioCatálogo'),
      `${fileName}: navegación concatenada sin separación semántica ("InicioCatálogo")`,
    );
    assert(
      !/ESP\.\s*\d+(?:Disponible|Sin stock|Consultar stock)/i.test(plainTextCheck),
      `${fileName}: badges de producto concatenados sin espacio ni <li>`,
    );

    if (fileName === 'index.html') {
      const storeSchema = parsedSchemas.find((item) => item['@type'] === 'GardenStore');
      assert(Boolean(storeSchema), 'index.html: falta schema GardenStore');
      assert(
        Boolean(
          Array.isArray(storeSchema?.openingHoursSpecification)
            && storeSchema.openingHoursSpecification.length >= 1
            && storeSchema.openingHoursSpecification[0]?.['@type'] === 'OpeningHoursSpecification'
            && storeSchema.openingHoursSpecification[0]?.opens
            && storeSchema.openingHoursSpecification[0]?.closes,
        ),
        'index.html: GardenStore.openingHoursSpecification inválido o faltante',
      );
      assert(
        storeSchema?.hasMerchantReturnPolicy?.['@type'] === 'MerchantReturnPolicy'
          && storeSchema?.hasMerchantReturnPolicy?.applicableCountry === 'AR'
          && storeSchema?.hasMerchantReturnPolicy?.returnPolicyCategory === 'https://schema.org/MerchantReturnNotPermitted'
          && storeSchema?.hasMerchantReturnPolicy?.merchantReturnLink === `${siteUrl}${RETURN_POLICY_PATH}`,
        'index.html: GardenStore.hasMerchantReturnPolicy debe apuntar a /devoluciones.html con MerchantReturnNotPermitted',
      );
      const faqSchema = parsedSchemas.find((item) => item['@type'] === 'FAQPage');
      assert(
        Boolean(faqSchema && Array.isArray(faqSchema.mainEntity) && faqSchema.mainEntity.length >= 4),
        'index.html: falta schema FAQPage con >= 4 preguntas',
      );
    }

    if (fileName === 'cuidados.html') {
      const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
      const mainHtml = mainMatch ? mainMatch[1] : '';
      for (const speciesRoute of SPECIES_SITEMAP_ROUTES) {
        assert(
          mainHtml.includes(`href="${speciesRoute}"`),
          `cuidados.html: falta enlace interno a ${speciesRoute} dentro de <main>`,
        );
      }
    }

    if (fileName === 'devoluciones.html') {
      const returnPolicySchema = parsedSchemas.find((item) => item['@type'] === 'WebPage' && item.mainEntity?.['@type'] === 'MerchantReturnPolicy');
      assert(Boolean(returnPolicySchema), 'devoluciones.html: falta WebPage.mainEntity MerchantReturnPolicy');
    }

    if (productPages.has(fileName)) {
      const domIds = extractDomIds(html);
      const seenOfferUrls = new Set();
      const productsFound = extractProductsFromJsonLd(parsedSchemas);
      if (fileName === 'index.html') {
        assert(productsFound.length >= 4, `index.html: se esperaban >= 4 Products destacados en JSON-LD (hay ${productsFound.length})`);
      }
      if (fileName === 'catalogo.html') {
        assert(productsFound.length >= 8, `catalogo.html: se esperaban >= 8 Products en JSON-LD (hay ${productsFound.length})`);
      }
      for (const product of productsFound) {
        validateMerchantProduct(product, fileName, domIds, seenOfferUrls);
        totalProductsValidated += 1;
      }
    }
  }

  const feedPath = resolve(distDir, 'merchant-feed.xml');
  assert(existsSync(feedPath), 'Falta dist/merchant-feed.xml');
  if (existsSync(feedPath)) {
    const feedXml = readFileSync(feedPath, 'utf8');
    assert(
      feedXml.includes('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">'),
      'merchant-feed.xml: falta cabecera RSS 2.0 con namespace Google Merchant xmlns:g',
    );
    const feedItems = [...feedXml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    assert(
      feedItems.length === defaultProducts.length,
      `merchant-feed.xml: se esperaban ${defaultProducts.length} <item> (hay ${feedItems.length})`,
    );
    for (const [idx, match] of feedItems.entries()) {
      const itemXml = match[1];
      const productTypeMatch = /<g:product_type>([^<]+)<\/g:product_type>/i.exec(itemXml);
      assert(Boolean(productTypeMatch && productTypeMatch[1].trim()), `merchant-feed.xml item #${idx + 1}: falta <g:product_type>`);
      const imgMatch = /<g:image_link>([^<]+)<\/g:image_link>/i.exec(itemXml);
      assert(Boolean(imgMatch), `merchant-feed.xml item #${idx + 1}: falta <g:image_link>`);
      if (imgMatch) {
        const imgUrl = imgMatch[1].trim();
        assert(
          imgUrl.startsWith(`${siteUrl}/`) && imgUrl.endsWith('-960w.jpg'),
          `merchant-feed.xml item #${idx + 1}: <g:image_link> debe apuntar a -960w.jpg en ${siteUrl} (${imgUrl})`,
        );
        if (imgUrl.startsWith(`${siteUrl}/`)) {
          const relFeedImg = imgUrl.slice(siteUrl.length).replace(/^\/+/, '');
          assert(existsSync(resolve(distDir, relFeedImg)), `merchant-feed.xml item #${idx + 1}: falta ${relFeedImg} en dist/`);
        }
      }
    }
  }

  const netlifyToml = readFileSync(resolve(projectRoot, 'netlify.toml'), 'utf8');
  assert(
    /from\s*=\s*"\/devoluciones"[\s\S]*?to\s*=\s*"\/devoluciones\.html"[\s\S]*?status\s*=\s*301/m.test(netlifyToml),
    'netlify.toml: falta redirect 301 de /devoluciones a /devoluciones.html',
  );
  for (const aliasRoute of ['/venus', '/venus.html', '/dionaea', '/dionaea.html']) {
    const escapedAlias = aliasRoute.replace('.', '\\.');
    assert(
      new RegExp(`from\\s*=\\s*"${escapedAlias}"[\\s\\S]*?to\\s*=\\s*"\\/venus-atrapamoscas\\.html"[\\s\\S]*?status\\s*=\\s*301`, 'm').test(netlifyToml),
      `netlify.toml: falta redirect 301 de ${aliasRoute} a /venus-atrapamoscas.html`,
    );
  }

  const headersText = readFileSync(resolve(projectRoot, 'public/_headers'), 'utf8');
  assert(!/Strict-Transport-Security:[^\n]*preload/i.test(headersText), 'public/_headers: no incluir preload en HSTS');
  const imagesBlock = /\/images\/\*[\s\S]*?Cache-Control:([^\n]+)/i.exec(headersText);
  assert(
    Boolean(imagesBlock && !/immutable/i.test(imagesBlock[1])),
    'public/_headers: /images/* no debe usar immutable en nombres sin hash',
  );

  console.log(`[verify:seo] Origen: ${siteUrl} (default: ${DEFAULT_SITE_URL})`);
  console.log(`[verify:seo] Páginas públicas auditadas: ${PUBLIC_SITEMAP_ROUTES.length} | Productos Merchant validados: ${totalProductsValidated}`);
  reportAndExit();
}

function reportAndExit() {
  if (failures.length > 0) {
    console.error(`\n[verify:seo] FALLÓ (${failures.length} errores, ${checksPassed} comprobaciones OK):`);
    for (const err of failures) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(`[verify:seo] OK (${checksPassed} comprobaciones aprobadas, 0 errores).`);
}

main();
