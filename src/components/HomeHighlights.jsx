import { Fragment, Suspense, lazy, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { defaultSiteSettings } from '../data/site-defaults';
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

const DEFAULT_FEATURE_HUB_CARDS = [
  {
    index: '01',
    tag: 'CATÁLOGO Y COMBOS',
    title: 'Comprar sin registro ni cobro web',
    description: 'Elegí plantas reales desde $4.000 o el Combo inicial, armá tu pedido y confirmalo directo por WhatsApp.',
    href: '/catalogo.html',
    cta: 'Abrir catálogo y precios',
    highlight: true,
  },
  {
    index: '02',
    tag: 'DIFERENCIADOR · IA 24/7',
    title: 'Asesor para elegir tu planta',
    description: 'Contanos cuántas horas de sol tenés (balcón, patio o ventana) y tu presupuesto: te recomienda las ideales hoy.',
    href: '/catalogo.html#asesor-catalogo',
    cta: 'Entrar al Asesor IA',
    highlight: true,
  },
  {
    index: '03',
    tag: 'DIFERENCIADOR · IA + FOTO',
    title: 'Doctor de carnívoras 24/7',
    description: '¿Trampas negras, hojas largas o sin gotitas? Subí una foto o tocá el síntoma para recibir primeros auxilios.',
    href: '/cuidados.html#doctor-ia',
    cta: 'Consultar al Doctor IA',
    highlight: true,
  },
  {
    index: '04',
    tag: 'MANUAL ILUSTRADO',
    title: 'Guía de riego, agua y sol',
    description: 'Método de la bandeja paso a paso, agua apta (<50 ppm), aclimatación solar en Tucumán y tabla Sí vs Nunca.',
    href: '/cuidados.html',
    cta: 'Leer guía de cuidados',
    highlight: false,
  },
  {
    index: '05',
    tag: 'FOTOS REALES',
    title: 'Álbum del vivero sin filtros',
    description: 'Recorré fotografías originales de nuestras Dionaea, Drosera, Sarracenia, Nepenthes y Pinguicula en cultivo.',
    href: '/vivero.html',
    cta: 'Ver álbum del vivero',
    highlight: false,
  },
  {
    index: '06',
    tag: 'BENEFICIO GRATIS',
    title: 'Juegos interactivos del vivero',
    description: 'Jugá Dionaea Strike y Vivero Carnívoro gratis en modo invitado desde el celular, o guardá tu récord en el ranking.',
    href: '/juegos.html',
    cta: 'Jugar gratis ahora',
    highlight: false,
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

function buildFeatureHubCards(directoryCards) {
  const defaultByHref = new Map(
    (defaultSiteSettings.home?.directoryCards || []).map((item) => [item.href, item]),
  );
  const storedByHref = new Map(
    (Array.isArray(directoryCards) ? directoryCards : [])
      .filter((item) => item && typeof item === 'object' && typeof item.href === 'string')
      .map((item) => [item.href, item]),
  );

  return DEFAULT_FEATURE_HUB_CARDS.map((card) => {
    const defaultCard = defaultByHref.get(card.href);
    const storedCard = storedByHref.get(card.href);
    if (!defaultCard || !storedCard) return card;

    const hasCustomTitle = typeof storedCard.title === 'string'
      && storedCard.title.trim() !== ''
      && storedCard.title !== defaultCard.title;
    const hasCustomDesc = typeof storedCard.description === 'string'
      && storedCard.description.trim() !== ''
      && storedCard.description !== defaultCard.description;
    if (!hasCustomTitle && !hasCustomDesc) return card;

    const hasCustomCta = typeof storedCard.cta === 'string'
      && storedCard.cta.trim() !== ''
      && storedCard.cta !== defaultCard.cta;

    return {
      ...card,
      title: hasCustomTitle ? storedCard.title : card.title,
      description: hasCustomDesc ? storedCard.description : card.description,
      cta: hasCustomCta ? storedCard.cta : card.cta,
    };
  });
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
  const featureHubCards = buildFeatureHubCards(directoryCards);
  const hasCustomDirectoryAside = typeof home.directoryAside === 'string'
    && home.directoryAside.trim() !== ''
    && home.directoryAside !== defaultSiteSettings.home?.directoryAside;
  const featureHubAside = hasCustomDirectoryAside
    ? home.directoryAside
    : 'Comprá directo por WhatsApp, elegí según tu luz con el Asesor IA, diagnosticá con foto en el Doctor 24/7 y consultá guías reales.';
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
                  <Fragment key={`${idx}-${item.title}`}>
                    {idx > 0 ? ' ' : null}
                    <li className="trust-strip__item">
                      {href ? (
                        <a
                          className="trust-strip__link"
                          href={href}
                          target={isExternal ? '_blank' : undefined}
                          rel={isExternal ? 'noopener noreferrer' : undefined}
                        >
                          <span className="trust-strip__head">
                            <span className="trust-strip__meta">
                              <span className="trust-strip__num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>{' '}
                              <span className="trust-strip__badge">{item.badge}</span>
                            </span>{' '}
                            <span className="trust-strip__arrow" aria-hidden="true">{isExternal ? '↗' : '→'}</span>
                          </span>
                          <strong>{item.title}</strong>
                          <p>{item.detail}</p>
                        </a>
                      ) : (
                        <div className="trust-strip__card">
                          <span className="trust-strip__meta">
                            <span className="trust-strip__num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>{' '}
                            <span className="trust-strip__badge">{item.badge}</span>
                          </span>
                          <strong>{item.title}</strong>
                          <p>{item.detail}</p>
                        </div>
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ul>
          </div>
        </section>
      )}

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
            <a className="home-intent-pill is-highlight" href="/catalogo.html?categoria=combos">Combos para empezar</a>{' '}
            <a className="home-intent-pill" href="/catalogo.html#asesor-catalogo">Elegir según mi luz (IA)</a>{' '}
            <a className="home-intent-pill" href="/catalogo.html?categoria=venus">Venus atrapamoscas</a>{' '}
            <a className="home-intent-pill" href="/catalogo.html?categoria=otras">Otras especies fáciles</a>{' '}
            <a className="home-intent-pill" href="/catalogo.html?categoria=especiales">Cultivares de colección</a>{' '}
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
            </a>{' '}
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

      {sections.showDirectory !== false && (
        <section className="feature-hub section-pad" id="funciones-vivero" aria-labelledby="funciones-vivero-title">
          <div className="page-shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow__line" /> Funciones y herramientas
                </p>
                <h2 id="funciones-vivero-title">
                  Todo lo que podés hacer <em>en nuestra web.</em>
                </h2>
              </div>
              <p className="section-heading__aside">
                {featureHubAside}
              </p>
            </div>

            <div className="feature-hub__grid">
              {featureHubCards.map((card, idx) => (
                <Fragment key={`${card.index}-${card.href}`}>
                  {idx > 0 ? ' ' : null}
                  <a
                    className={'feature-card' + (card.highlight ? ' feature-card--highlight' : '')}
                    href={card.href}
                  >
                    <span className="feature-card__top">
                      <span className="feature-card__num" aria-hidden="true">{card.index}</span>{' '}
                      <span className="feature-card__badge">{card.tag}</span>
                    </span>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                    <span className="feature-card__cta">
                      {card.cta} <span aria-hidden="true">→</span>
                    </span>
                  </a>
                </Fragment>
              ))}
            </div>
          </div>
        </section>
      )}

      <HolidayGiftBanner variant="compact" headingId="holiday-gift-title" />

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
              {SPECIES_SEO_PAGES.map((species, idx) => (
                <Fragment key={species.slug}>
                  {idx > 0 ? ' ' : null}
                  <a className="species-pill" href={`/${species.slug}.html`}>
                    <strong>{species.shortName}</strong>{' '}
                    <span>{species.scientificName}</span>
                  </a>
                </Fragment>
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
