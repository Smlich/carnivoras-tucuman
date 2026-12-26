import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  DEFAULT_SITE_URL,
  PUBLIC_SITEMAP_ROUTES,
  SPECIES_SITEMAP_ROUTES,
  buildCatalogCollectionJsonLd,
  buildHomeFaqJsonLd,
  buildHomeFeaturedProductsJsonLd,
  buildLlmsTxt,
  buildMerchantFeedXml,
  buildRobotsTxt,
  buildSitemapXml,
  buildSpeciesJsonLdScripts,
  resolveSiteUrl,
} from '../../scripts/seo-config.mjs';
import { products } from '../../src/data/products.js';
import { defaultSiteSettings } from '../../src/data/site-defaults.js';
import { matchProductsForSpecies, SPECIES_SEO_PAGES } from '../../src/data/species-seo.js';

test('resolveSiteUrl usa el dominio personalizado válido o el dominio Netlify por defecto', () => {
  assert.equal(resolveSiteUrl({}), DEFAULT_SITE_URL);
  assert.equal(resolveSiteUrl({ SITE_URL: 'https://carnivorastucuman.com.ar/' }), 'https://carnivorastucuman.com.ar');
  assert.equal(resolveSiteUrl({ VITE_SITE_URL: 'https://vivero.example.com/catalogo.html' }), 'https://vivero.example.com');
  assert.equal(resolveSiteUrl({ SITE_URL: 'javascript:alert(1)' }), DEFAULT_SITE_URL);
  assert.equal(resolveSiteUrl({ SITE_URL: 'no-es-url' }), DEFAULT_SITE_URL);
});

test('buildSitemapXml incluye las 14 rutas públicas con el origen resuelto y escapado XML', () => {
  assert.equal(PUBLIC_SITEMAP_ROUTES.length, 14);
  const xml = buildSitemapXml('https://carnivorastucuman.com.ar/', '2026-11-26');
  for (const route of PUBLIC_SITEMAP_ROUTES) {
    assert.ok(xml.includes(`<loc>https://carnivorastucuman.com.ar${route}</loc>`), `Falta ruta ${route}`);
  }
  assert.ok(xml.includes('<loc>https://carnivorastucuman.com.ar/devoluciones.html</loc>'));
  assert.ok(!xml.includes('admin.html'));
  assert.ok(!xml.includes('jugar-dionaea'));
  assert.ok(!xml.includes('jugar-vivero'));
  assert.ok(xml.includes('<lastmod>2026-11-26</lastmod>'));
});

test('buildRobotsTxt bloquea rutas privadas/API y apunta al sitemap del origen configurado', () => {
  const robots = buildRobotsTxt('https://carnivorastucuman.com.ar');
  assert.ok(robots.includes('Disallow: /api/'));
  assert.ok(robots.includes('Disallow: /admin.html'));
  assert.ok(robots.includes('Disallow: /jugar-dionaea.html'));
  assert.ok(robots.includes('Disallow: /jugar-vivero.html'));
  assert.ok(robots.includes('Sitemap: https://carnivorastucuman.com.ar/sitemap.xml'));
});

test('SPECIES_SEO_PAGES cumple longitudes de SEO y genera JSON-LD válido por especie', () => {
  assert.equal(SPECIES_SEO_PAGES.length, 5);
  assert.deepEqual(
    SPECIES_SEO_PAGES.map((entry) => `/${entry.slug}.html`),
    SPECIES_SITEMAP_ROUTES,
  );

  for (const species of SPECIES_SEO_PAGES) {
    assert.ok(species.metaTitle.length <= 60, `Título largo en ${species.slug}`);
    assert.ok(
      species.metaDescription.length >= 120 && species.metaDescription.length <= 160,
      `Descripción fuera de rango en ${species.slug}: ${species.metaDescription.length}`,
    );
    assert.ok(species.faqs.length >= 3, `Faltan FAQs en ${species.slug}`);

    const matching = matchProductsForSpecies(products, species);
    const scripts = buildSpeciesJsonLdScripts(species, matching, 'https://carnivorastucuman.com.ar');
    assert.equal(scripts.length, 3);
    assert.equal(scripts[0]['@type'], 'BreadcrumbList');
    assert.equal(scripts[2]['@type'], 'FAQPage');
    assert.equal(scripts[2].mainEntity.length, species.faqs.length);

    if (matching.length > 0) {
      const firstSpeciesProduct = scripts[1].mainEntity.itemListElement[0].item;
      assert.equal(firstSpeciesProduct.sku, matching[0].id);
      assert.equal(
        firstSpeciesProduct.offers.url,
        `https://carnivorastucuman.com.ar/${species.slug}.html#${matching[0].id}`,
      );
      assert.equal(firstSpeciesProduct.offers.shippingDetails['@type'], 'OfferShippingDetails');
      assert.match(firstSpeciesProduct.offers.validFrom, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(firstSpeciesProduct.offers.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(
        firstSpeciesProduct.offers.hasMerchantReturnPolicy.merchantReturnLink,
        'https://carnivorastucuman.com.ar/devoluciones.html',
      );
    }
  }
});

test('buildCatalogCollectionJsonLd y buildLlmsTxt reflejan el catálogo base y el dominio configurado', () => {
  const catalogJson = buildCatalogCollectionJsonLd(products, 'https://carnivorastucuman.com.ar');
  assert.equal(catalogJson['@type'], 'CollectionPage');
  assert.equal(catalogJson.mainEntity.numberOfItems, products.length);

  const firstProduct = catalogJson.mainEntity.itemListElement[0].item;
  assert.equal(firstProduct.sku, products[0].id);
  assert.ok(firstProduct.image.endsWith('-960w.jpg'));
  assert.equal(firstProduct.offers.priceCurrency, 'ARS');
  assert.match(firstProduct.offers.validFrom, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(firstProduct.offers.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(firstProduct.offers.url, `https://carnivorastucuman.com.ar/catalogo.html#${products[0].id}`);
  assert.equal(firstProduct.offers.shippingDetails['@type'], 'OfferShippingDetails');
  assert.equal(firstProduct.offers.shippingDetails.shippingRate.value, 0);
  assert.equal(firstProduct.offers.shippingDetails.shippingDestination.addressCountry, 'AR');
  assert.equal(firstProduct.offers.hasMerchantReturnPolicy['@type'], 'MerchantReturnPolicy');
  assert.equal(
    firstProduct.offers.hasMerchantReturnPolicy.returnPolicyCategory,
    'https://schema.org/MerchantReturnNotPermitted',
  );
  assert.equal(
    firstProduct.offers.hasMerchantReturnPolicy.merchantReturnLink,
    'https://carnivorastucuman.com.ar/devoluciones.html',
  );

  const llms = buildLlmsTxt('https://carnivorastucuman.com.ar', products, SPECIES_SEO_PAGES);
  assert.ok(llms.includes('# Carnívoras Tucumán'));
  assert.ok(llms.includes('https://carnivorastucuman.com.ar/venus-atrapamoscas.html'));
  assert.ok(llms.includes('https://carnivorastucuman.com.ar/devoluciones.html'));
  assert.ok(llms.includes('Venus atrapamoscas pequeña'));
});

test('buildHomeFeaturedProductsJsonLd y buildMerchantFeedXml exponen los productos destacados y el feed XML de Merchant Center', () => {
  const featured = buildHomeFeaturedProductsJsonLd(
    products,
    defaultSiteSettings.featuredProductIds,
    'https://carnivorastucuman.com.ar',
  );
  assert.equal(featured['@type'], 'ItemList');
  assert.equal(featured.numberOfItems, 4);
  assert.equal(featured.itemListElement[0].item.sku, defaultSiteSettings.featuredProductIds[0]);
  assert.equal(
    featured.itemListElement[0].item.offers.url,
    `https://carnivorastucuman.com.ar/#${defaultSiteSettings.featuredProductIds[0]}`,
  );
  assert.match(featured.itemListElement[0].item.offers.validFrom, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(featured.itemListElement[0].item.offers.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(featured.itemListElement[0].item.image.endsWith('-960w.jpg'));

  const homeFaq = buildHomeFaqJsonLd(defaultSiteSettings.home.faqItems);
  assert.equal(homeFaq['@type'], 'FAQPage');
  assert.equal(homeFaq.mainEntity.length, defaultSiteSettings.home.faqItems.length);

  const feedXml = buildMerchantFeedXml(products, 'https://carnivorastucuman.com.ar');
  assert.ok(feedXml.includes('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">'));
  assert.ok(feedXml.includes('<g:id>venus-pequena</g:id>'));
  assert.ok(feedXml.includes('<g:image_link>https://carnivorastucuman.com.ar/images/catalog/optimized/venus-small-960w.jpg</g:image_link>'));
  assert.ok(feedXml.includes('<g:product_type>Plantas carnívoras &gt; '));
  assert.ok(feedXml.includes('<g:price>6000 ARS</g:price>'));
  assert.ok(feedXml.includes('<g:identifier_exists>no</g:identifier_exists>'));
});

test('las 4 páginas HTML estáticas mantienen paridad de footer editorial, sellos y rutas SEO', () => {
  const projectRoot = resolve(import.meta.dirname, '..', '..');
  const staticPages = ['cuidados.html', 'devoluciones.html', 'privacidad.html', 'terminos.html'];

  for (const fileName of staticPages) {
    const html = readFileSync(resolve(projectRoot, fileName), 'utf8');
    const footerMatch = /<footer\b[^>]*class=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>([\s\S]*?)<\/footer>/i.exec(html);
    assert.ok(footerMatch, `${fileName}: falta <footer class="site-footer">`);

    const footerHtml = footerMatch[0];
    assert.ok(footerHtml.includes('id="pie-pagina"'), `${fileName}: falta id="pie-pagina" en footer`);
    assert.ok(
      footerHtml.includes(`href="/${fileName}" aria-current="page"`),
      `${fileName}: falta aria-current="page" en /${fileName} dentro del footer`,
    );

    for (const speciesRoute of SPECIES_SITEMAP_ROUTES) {
      assert.ok(
        footerHtml.includes(`href="${speciesRoute}"`),
        `${fileName}: falta enlace de especie ${speciesRoute} en footer`,
      );
    }

    assert.ok(footerHtml.includes('href="/devoluciones.html"'), `${fileName}: falta /devoluciones.html en footer`);
    assert.ok(!html.includes('/cuidados.html#agua'), `${fileName}: no debe contener ancla rota /cuidados.html#agua`);
    assert.ok(footerHtml.includes('href="/cuidados.html#riego"'), `${fileName}: falta enlace corregido /cuidados.html#riego en footer`);
    assert.ok(footerHtml.includes('data-footer-reviews'), `${fileName}: falta [data-footer-reviews] en footer`);
    assert.ok(footerHtml.includes('Yerba Buena'), `${fileName}: falta zona Yerba Buena en footer`);
    assert.ok(footerHtml.includes('Tafí Viejo'), `${fileName}: falta zona Tafí Viejo en footer`);
    assert.ok(
      footerHtml.includes('/images/brand/hecho-en-argentina.svg?v=2'),
      `${fileName}: falta sello hecho-en-argentina.svg?v=2 en footer`,
    );
    assert.ok(
      footerHtml.includes('/images/brand/codeado-en-argentina.svg?v=2'),
      `${fileName}: falta sello codeado-en-argentina.svg?v=2 en footer`,
    );
    assert.ok(
      footerHtml.includes('/images/brand/smlich-soluciones.svg?v=2'),
      `${fileName}: falta sello smlich-soluciones.svg?v=2 en footer`,
    );
    assert.ok(footerHtml.includes('SMlich'), `${fileName}: falta mención a SMlich en footer`);
    assert.ok(
      footerHtml.includes('href="https://smlich-soluciones.netlify.app"'),
      `${fileName}: falta href="https://smlich-soluciones.netlify.app" en firma SMlich`,
    );
    assert.ok(
      footerHtml.includes('rel="noopener noreferrer"'),
      `${fileName}: falta rel="noopener noreferrer" en firma SMlich`,
    );
    assert.ok(footerHtml.includes('data-visit-counter'), `${fileName}: falta [data-visit-counter] en footer`);
    assert.ok(footerHtml.includes('data-scroll-top'), `${fileName}: falta [data-scroll-top] en footer`);
    assert.ok(html.includes('data-seasonal="new-year"'), `${fileName}: falta data-seasonal="new-year" en <html>`);
    assert.ok(html.includes('data-seasonal-bar'), `${fileName}: falta [data-seasonal-bar]`);
    assert.ok(html.includes('holiday-garland'), `${fileName}: falta .holiday-garland`);
    assert.ok(html.includes('/visit-counter.js?v=3'), `${fileName}: falta script /visit-counter.js?v=3`);
    assert.ok(html.includes('/mobile-nav.js?v=6'), `${fileName}: falta script /mobile-nav.js?v=6`);
  }

  const terminosHtml = readFileSync(resolve(projectRoot, 'terminos.html'), 'utf8');
  assert.ok(terminosHtml.includes('id="zonas-entrega"'), 'terminos.html: falta sección id="zonas-entrega"');
  assert.ok(terminosHtml.includes('Yerba Buena y Tafí Viejo'), 'terminos.html: falta zona Yerba Buena y Tafí Viejo en #zonas-entrega');
});

test('todos los HTML versionan visit-counter.js y mobile-nav.js y su caché obliga a revalidar', () => {
  const projectRoot = resolve(import.meta.dirname, '..', '..');
  const htmlFiles = readdirSync(projectRoot).filter((file) => file.endsWith('.html'));
  const scriptSrcRegex = /<script\b[^>]*\bsrc=["']([^"']*(?:visit-counter|mobile-nav)\.js[^"']*)["'][^>]*>/gi;

  let visitCounterTags = 0;
  let mobileNavTags = 0;

  for (const fileName of htmlFiles) {
    const html = readFileSync(resolve(projectRoot, fileName), 'utf8');
    for (const match of html.matchAll(scriptSrcRegex)) {
      const src = match[1];
      assert.match(
        src,
        /^\/(?:visit-counter|mobile-nav)\.js\?v=\d+$/,
        `${fileName}: el script "${src}" debe incluir versión explícita ?v=<número>`,
      );
      if (src.startsWith('/visit-counter.js')) {
        assert.equal(src, '/visit-counter.js?v=3', `${fileName}: visit-counter.js debe usar ?v=3`);
        visitCounterTags += 1;
      }
      if (src.startsWith('/mobile-nav.js')) {
        assert.equal(src, '/mobile-nav.js?v=6', `${fileName}: mobile-nav.js debe usar ?v=6`);
        mobileNavTags += 1;
      }
    }
  }

  assert.equal(visitCounterTags, PUBLIC_SITEMAP_ROUTES.length, 'Las 14 páginas públicas deben cargar /visit-counter.js?v=3');
  assert.equal(mobileNavTags, 4, 'Las 4 páginas HTML estáticas deben cargar /mobile-nav.js?v=6');

  const headersText = readFileSync(resolve(projectRoot, 'public/_headers'), 'utf8');
  for (const scriptPath of ['/visit-counter.js', '/mobile-nav.js']) {
    const escaped = scriptPath.replace('.', '\\.');
    const block = new RegExp(`^${escaped}\\s*\\n\\s*Cache-Control:\\s*([^\\n]+)`, 'm').exec(headersText);
    assert.ok(block, `public/_headers: falta regla para ${scriptPath}`);
    assert.equal(block[1].trim(), 'public, max-age=0, must-revalidate', `public/_headers: caché inválida para ${scriptPath}`);
  }

  const appJs = readFileSync(resolve(projectRoot, 'server/src/app.js'), 'utf8');
  const appCacheMatch = /endsWith\('\/visit-counter\.js'\)\s*\|\|\s*normalizedPath\.endsWith\('\/mobile-nav\.js'\)[\s\S]{0,160}?setHeader\('Cache-Control',\s*'([^']+)'\)/.exec(appJs);
  assert.ok(appCacheMatch, 'server/src/app.js: falta regla Cache-Control para visit-counter.js y mobile-nav.js');
  assert.equal(appCacheMatch[1], 'public, max-age=0, must-revalidate');
});
