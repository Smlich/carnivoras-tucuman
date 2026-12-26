import { Suspense, lazy, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { SPECIES_SEO_PAGES } from '../data/species-seo';
import GoogleReviewsSection from './GoogleReviewsSection';
import HolidayGiftBanner from './HolidayGiftBanner';
import HowToBuySection from './HowToBuySection';
import LocalServiceStrip from './LocalServiceStrip';
import ProductCard from './ProductCard';

const CatalogLightbox = lazy(() => import('./CatalogLightbox'));

const DEFAULT_TRUST_BAR_ITEMS = [
  {
    badge: 'STOCK REAL',
    title: 'Fotos sin filtros',
    detail: 'Cada planta publicada está aclimatada en nuestro vivero de Tucumán.',
    href: '/vivero.html',
  },
  {
    badge: 'WHATSAPP',
    title: 'Asesoramiento directo',
    detail: 'Te ayudamos a elegir según el sol de tu balcón, patio o ventana.',
    href: '/contacto.html',
  },
  {
    badge: 'SIN CARGO WEB',
    title: 'Pagás al coordinar',
    detail: 'Efectivo o transferencia cuando confirmamos disponibilidad real.',
    href: '/catalogo.html',
  },
  {
    badge: 'GUÍA LOCAL',
    title: 'Cuidados paso a paso',
    detail: 'Te llevás las indicaciones exactas de agua, luz y sustrato.',
    href: '/cuidados.html',
  },
];

const DEFAULT_FAQ_ITEMS = [
  {
    question: '¿Cómo se paga y se coordina la entrega?',
    answer: 'No cobramos en la web. Enviás tu selección por WhatsApp, confirmamos stock real y coordinamos retiro en San Miguel de Tucumán o envío por efectivo o transferencia.',
  },
  {
    question: '¿Qué agua necesitan las plantas carnívoras?',
    answer: 'Siempre agua destilada, desmineralizada, de lluvia o de aire acondicionado. El agua de la canilla contiene sales que dañan sus raíces.',
  },
  {
    question: '¿Cuál conviene si es mi primera carnívora?',
    answer: 'Drosera capensis o el Combo inicial de 3 especies son las opciones más nobles para empezar en el clima tucumano.',
  },
  {
    question: '¿Hacen envíos dentro de Tucumán y a otras localidades?',
    answer: 'Sí, coordinamos retiro en San Miguel de Tucumán, envíos en zonas cercanas y consultas a otras localidades según especie y temporada.',
  },
];

function selectFeaturedProducts(products, featuredIds) {
  const byId = new Map(products.map((product) => [product.id, product]));
  const picked = (featuredIds || []).map((id) => byId.get(id)).filter(Boolean);
  if (picked.length > 0) return picked;
  return products.slice(0, 4);
}

export default function HomeHighlights({
  products,
  cartQuantities = {},
  onAdd,
  onQuantityChange,
  onOpenCart,
}) {
  const { settings } = useSiteContent();
  const [activeProductId, setActiveProductId] = useState(null);
  const [hasOpenedLightbox, setHasOpenedLightbox] = useState(false);
  const [addedProductId, setAddedProductId] = useState(null);

  const featuredProducts = selectFeaturedProducts(products, settings.featuredProductIds);
  const activeProduct = activeProductId === null
    ? null
    : featuredProducts.find((product) => product.id === activeProductId) ?? null;

  const home = settings.home || {};
  const sections = settings.sections || {};
  const directoryCards = Array.isArray(home.directoryCards) ? home.directoryCards : [];
  const trustBarItems = Array.isArray(home.trustBarItems) && home.trustBarItems.length > 0
    ? home.trustBarItems
    : DEFAULT_TRUST_BAR_ITEMS;
  const faqItems = Array.isArray(home.faqItems) && home.faqItems.length > 0
    ? home.faqItems
    : DEFAULT_FAQ_ITEMS;

  function openProduct(product) {
    setHasOpenedLightbox(true);
    setAddedProductId(null);
    setActiveProductId(product.id);
  }

  function handleSelectProduct(productId) {
    setAddedProductId(null);
    setActiveProductId(productId);
  }

  function handleLightboxAdd(product) {
    onAdd(product);
    setAddedProductId(product.id);
  }

  return (
    <>
      {sections.showTrustStrip !== false && trustBarItems.length > 0 && (
        <section className="trust-strip" aria-label="Garantías y respaldo del vivero">
          <div className="page-shell">
            <ul className="trust-strip__grid">
              {trustBarItems.map((item, idx) => {
                const href = typeof item.href === 'string' && item.href.trim() ? item.href.trim() : null;
                const isExternal = Boolean(href && /^https:\/\//i.test(href));

                return (
                  <li className="trust-strip__item" key={`${idx}-${item.title}`}>
                    {href ? (
                      <a
                        className="trust-strip__link"
                        href={href}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                      >
                        <span className="trust-strip__head">
                          <span className="trust-strip__meta">
                            <span className="trust-strip__num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                            <span className="trust-strip__badge">{item.badge}</span>
                          </span>
                          <span className="trust-strip__arrow" aria-hidden="true">{isExternal ? '↗' : '→'}</span>
                        </span>
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                      </a>
                    ) : (
                      <div className="trust-strip__card">
                        <span className="trust-strip__meta">
                          <span className="trust-strip__num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="trust-strip__badge">{item.badge}</span>
                        </span>
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <HolidayGiftBanner variant="full" headingId="holiday-gift-title" />

      <section className="catalog-section home-highlights section-pad" aria-labelledby="featured-title">
        <div className="page-shell">
          <div className="section-heading section-heading--catalog">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> {home.featuredEyebrow || 'Destacadas del vivero'}</p>
              <h2 id="featured-title">
                {home.featuredTitlePrefix || 'Ejemplares ideales para'} <em>{home.featuredTitleEmphasis || 'empezar hoy.'}</em>
              </h2>
            </div>
            <p className="section-heading__aside">
              {home.featuredAside || `Seleccionamos ${featuredProducts.length} opciones clave del vivero. En el catálogo completo podés buscar y filtrar todo el stock.`}
            </p>
          </div>

          <nav className="home-intent-pills" aria-label="Accesos rápidos al catálogo">
            <a className="home-intent-pill is-highlight" href="/catalogo.html?categoria=combos">Combos para empezar</a>
            <a className="home-intent-pill" href="/catalogo.html?categoria=venus">Venus atrapamoscas</a>
            <a className="home-intent-pill" href="/catalogo.html?categoria=otras">Otras especies fáciles</a>
            <a className="home-intent-pill" href="/catalogo.html?categoria=especiales">Cultivares de colección</a>
            <a className="home-intent-pill" href="/catalogo.html?disponibles=1">Disponibles hoy</a>
          </nav>

          <div className="product-grid">
            {featuredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                quantityInCart={cartQuantities[product.id] || 0}
                onAdd={onAdd}
                onInspect={openProduct}
              />
            ))}
          </div>

          <div className="home-highlights__footer">
            <a className="button button--dark" href="/catalogo.html">
              {home.featuredCtaLabel || 'Ver el catálogo completo'} ({products.length} plantas) <span aria-hidden="true">→</span>
            </a>
            <a className="text-link" href="/cuidados.html">
              {home.featuredSecondaryLabel || 'Leer guía de cuidados antes de elegir'} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        {hasOpenedLightbox && (
          <Suspense fallback={null}>
            <CatalogLightbox
              products={featuredProducts}
              activeProduct={activeProduct}
              addedProductId={addedProductId}
              cartQuantity={activeProduct ? (cartQuantities[activeProduct.id] || 0) : 0}
              onClose={() => setActiveProductId(null)}
              onSelectProduct={handleSelectProduct}
              onAdd={handleLightboxAdd}
              onQuantityChange={onQuantityChange}
              onOpenCart={onOpenCart}
            />
          </Suspense>
        )}
      </section>

      {sections.showHowToBuy !== false && (
        <HowToBuySection
          aside={home.howToBuyAside || 'Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real y te ayudamos a elegir.'}
        />
      )}

      <LocalServiceStrip />

      {sections.showSpeciesStrip !== false && (
        <section className="species-quick-strip" aria-labelledby="species-strip-title">
          <div className="page-shell species-quick-strip__inner">
            <div className="species-quick-strip__head">
              <p className="eyebrow"><span className="eyebrow__line" /> {home.speciesStripEyebrow || 'Guías por especie en Tucumán'}</p>
              <h2 id="species-strip-title">
                {home.speciesStripTitlePrefix || 'Buscá por'} <em>{home.speciesStripTitleEmphasis || 'especie.'}</em>
              </h2>
            </div>
            <div className="species-quick-strip__links">
              {SPECIES_SEO_PAGES.map((species) => (
                <a className="species-pill" key={species.slug} href={`/${species.slug}.html`}>
                  <strong>{species.shortName}</strong>
                  <span>{species.scientificName}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {sections.showDirectory !== false && directoryCards.length > 0 && (
        <section className="home-directory section-pad" aria-labelledby="directory-title">
          <div className="page-shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> {home.directoryEyebrow || 'Recorré el vivero'}</p>
                <h2 id="directory-title">
                  {home.directoryTitlePrefix || 'Todo lo que necesitás para'} <em>{home.directoryTitleEmphasis || 'elegir y cuidar.'}</em>
                </h2>
              </div>
              <p className="section-heading__aside">
                {home.directoryAside || 'Catálogo con stock actualizado, fotos reales sin filtros, guía ilustrada adaptada al clima tucumano y juegos gratis.'}
              </p>
            </div>

            <div className="home-directory__grid">
              {directoryCards.map((item, idx) => (
                <a className="directory-card" key={`${idx}-${item.href}`} href={item.href}>
                  <span className="directory-card__index" aria-hidden="true">{String(idx + 1).padStart(2, '0')} · SECCIÓN</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <span className="directory-card__cta">{item.cta} <span aria-hidden="true">→</span></span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {sections.showGoogleReviews !== false && (
        <GoogleReviewsSection config={home.googleReviews} />
      )}

      {sections.showHomeFaq !== false && faqItems.length > 0 && (
        <section className="home-faq section-pad" aria-labelledby="home-faq-title">
          <div className="page-shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> {home.faqEyebrow || 'Dudas frecuentes'}</p>
                <h2 id="home-faq-title">
                  {home.faqTitlePrefix || 'Antes de elegir tu'} <em>{home.faqTitleEmphasis || 'primera carnívora.'}</em>
                </h2>
              </div>
            </div>

            <div className="home-faq__list">
              {faqItems.map((item, idx) => (
                <details className="home-faq__item" key={`${idx}-${item.question}`}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
