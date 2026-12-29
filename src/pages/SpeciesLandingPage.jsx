import { Suspense, lazy, useState } from 'react';
import CatalogImage from '../components/CatalogImage';
import ConnectedNextSteps from '../components/ConnectedNextSteps';
import PageBanner from '../components/PageBanner';
import ProductCard from '../components/ProductCard';
import StoreLayout from '../components/StoreLayout';
import { useSiteContent } from '../context/SiteContentContext';
import { getSpeciesBySlug, matchProductsForSpecies, SPECIES_SEO_PAGES } from '../data/species-seo';
import { createContactUrl } from '../utils/whatsapp';
import '../mobile-catalog.css';

const CatalogLightbox = lazy(() => import('../components/CatalogLightbox'));

function SpeciesContent({ slug, products, cartQuantities = {}, onAdd, onQuantityChange, onOpenCart }) {
  const { settings } = useSiteContent();
  const species = getSpeciesBySlug(slug);
  const matchingProducts = matchProductsForSpecies(products, species);
  const [activeProductId, setActiveProductId] = useState(null);
  const [hasOpenedLightbox, setHasOpenedLightbox] = useState(false);
  const [addedProductId, setAddedProductId] = useState(null);

  const activeProduct = activeProductId === null
    ? null
    : matchingProducts.find((item) => item.id === activeProductId) ?? null;

  const whatsappInquiryUrl = createContactUrl(
    `Hola, quisiera consultar por disponibilidad y precios de ${species.shortName} en Tucumán.`,
    settings,
  );
  const otherSpecies = SPECIES_SEO_PAGES.filter((entry) => entry.slug !== species.slug);

  return (
    <>
      <PageBanner
        currentLabel={species.shortName}
        eyebrow={species.scientificName}
        title={<>{species.h1Prefix} <em>{species.h1Emphasis}</em></>}
        lead={species.lead}
      />

      <section className="catalog-section section-pad" aria-labelledby="species-stock-title">
        <div className="page-shell">
          <div className="section-heading section-heading--catalog">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> Ejemplares y disponibilidad</p>
              <h2 id="species-stock-title">{species.shortName} en <em>nuestro catálogo.</em></h2>
            </div>
            <p className="section-heading__aside">
              Fotos reales de nuestro vivero en Tucumán. Tocá cualquier tarjeta para ampliarla o sumarla a tu consulta por WhatsApp.
            </p>
          </div>

          {matchingProducts.length > 0 ? (
            <>
              <div className="product-grid">
                {matchingProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    quantityInCart={cartQuantities[product.id] || 0}
                    onAdd={onAdd}
                    onInspect={(item) => {
                      setHasOpenedLightbox(true);
                      setAddedProductId(null);
                      setActiveProductId(item.id);
                    }}
                  />
                ))}
              </div>
              <div className="home-highlights__footer">
                <a className="button button--dark" href="/catalogo.html">
                  Ver todo el catálogo ({products.length} plantas) <span aria-hidden="true">→</span>
                </a>
                <a className="text-link" href={whatsappInquiryUrl} target="_blank" rel="noopener noreferrer">
                  Consultar sobre {species.shortName} por WhatsApp <span aria-hidden="true">↗</span>
                </a>
              </div>
              {hasOpenedLightbox && (
                <Suspense fallback={null}>
                  <CatalogLightbox
                    products={matchingProducts}
                    activeProduct={activeProduct}
                    addedProductId={addedProductId}
                    cartQuantity={activeProduct ? (cartQuantities[activeProduct.id] || 0) : 0}
                    onClose={() => setActiveProductId(null)}
                    onSelectProduct={(id) => {
                      setAddedProductId(null);
                      setActiveProductId(id);
                    }}
                    onAdd={(product) => {
                      onAdd(product);
                      setAddedProductId(product.id);
                    }}
                    onQuantityChange={onQuantityChange}
                    onOpenCart={onOpenCart}
                  />
                </Suspense>
              )}
            </>
          ) : (
            <div className="species-seasonal-card">
              <div className="species-seasonal-card__media">
                <CatalogImage
                  src={species.heroImage}
                  alt={species.heroImageAlt}
                  className="species-seasonal-card__img"
                  sizes="(max-width: 760px) 92vw, 320px"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="species-seasonal-card__body">
                <p className="eyebrow"><span className="eyebrow__line" /> Cultivo estacional</p>
                <h3>Disponibilidad por camadas del vivero</h3>
                <p>
                  Las {species.shortName} se publican apenas salen de aclimatación. Si hoy no figuran en stock en línea, podés escribirnos para reservar o consultar cuándo sale la próxima tanda en Tucumán.
                </p>
                <div className="species-seasonal-card__actions">
                  <a className="button button--dark" href={whatsappInquiryUrl} target="_blank" rel="noopener noreferrer">
                    Consultar próxima tanda por WhatsApp <span aria-hidden="true">↗</span>
                  </a>
                  <a className="text-link" href="/catalogo.html">
                    Ver especies disponibles ahora <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="species-care-section section-pad" aria-labelledby="species-care-title">
        <div className="page-shell">
          <div className="section-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> Cuidados en Tucumán</p>
              <h2 id="species-care-title">Cómo mantener sana tu <em>{species.shortName}.</em></h2>
            </div>
            <p className="section-heading__aside">
              Reglas prácticas adaptadas al sol intenso del verano y al invierno suave de San Miguel de Tucumán, Yerba Buena y alrededores.
            </p>
          </div>

          <dl className="species-care-grid">
            {species.careItems.map((item) => (
              <div className="species-care-card" key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="home-highlights__footer">
            <a className="button button--dark" href="/cuidados.html">
              Abrir guía ilustrada de cuidados <span aria-hidden="true">→</span>
            </a>{' '}
            <a className="text-link" href="/cuidados.html#doctor-ia">
              Diagnosticar mi {species.shortName} en Doctor IA <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      <section className="species-faq-section section-pad" aria-labelledby="species-faq-title">
        <div className="page-shell">
          <div className="section-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> Preguntas frecuentes</p>
              <h2 id="species-faq-title">Dudas comunes sobre <em>{species.shortName}.</em></h2>
            </div>
          </div>

          <div className="species-faq-list">
            {species.faqs.map((faq) => (
              <details className="species-faq-item" key={faq.question}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="species-quick-strip" aria-labelledby="other-species-title">
        <div className="page-shell species-quick-strip__inner">
          <h2 id="other-species-title" className="species-quick-strip__title">
            Otras especies en <em>Tucumán:</em>
          </h2>
          <div className="species-quick-strip__links">
            {otherSpecies.map((entry) => (
              <a className="species-pill" key={entry.slug} href={`/${entry.slug}.html`}>
                <strong>{entry.shortName}</strong>
              </a>
            ))}
          </div>
        </div>
      </section>

      <ConnectedNextSteps current="especie" speciesName={species.shortName} />
    </>
  );
}

export default function SpeciesLandingPage({ slug }) {
  return (
    <StoreLayout currentPage="catalogo" currentSpeciesSlug={slug}>
      {({ products, cartQuantities, onAdd, onQuantityChange, onOpenCart }) => (
        <SpeciesContent
          slug={slug}
          products={products}
          cartQuantities={cartQuantities}
          onAdd={onAdd}
          onQuantityChange={onQuantityChange}
          onOpenCart={onOpenCart}
        />
      )}
    </StoreLayout>
  );
}
