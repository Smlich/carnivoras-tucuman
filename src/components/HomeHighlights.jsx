import { useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { SPECIES_SEO_PAGES } from '../data/species-seo';
import CatalogLightbox from './CatalogLightbox';
import ProductCard from './ProductCard';

function selectFeaturedProducts(products, featuredIds) {
  const byId = new Map(products.map((product) => [product.id, product]));
  const picked = (featuredIds || []).map((id) => byId.get(id)).filter(Boolean);
  if (picked.length > 0) return picked;
  return products.slice(0, 4);
}

export default function HomeHighlights({ products, cartQuantities = {}, onAdd }) {
  const { settings } = useSiteContent();
  const [activeProductId, setActiveProductId] = useState(null);
  const [addedProductId, setAddedProductId] = useState(null);

  const featuredProducts = selectFeaturedProducts(products, settings.featuredProductIds);
  const activeProduct = activeProductId === null
    ? null
    : featuredProducts.find((product) => product.id === activeProductId) ?? null;

  const home = settings.home || {};
  const sections = settings.sections || {};
  const howToBuySteps = Array.isArray(home.howToBuySteps) ? home.howToBuySteps : [];
  const directoryCards = Array.isArray(home.directoryCards) ? home.directoryCards : [];

  function openProduct(product) {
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

        <CatalogLightbox
          products={featuredProducts}
          activeProduct={activeProduct}
          addedProductId={addedProductId}
          onClose={() => setActiveProductId(null)}
          onSelectProduct={handleSelectProduct}
          onAdd={handleLightboxAdd}
        />
      </section>

      {sections.showHowToBuy !== false && howToBuySteps.length > 0 && (
        <section className="how-to-buy section-pad" aria-labelledby="how-to-buy-title">
          <div className="page-shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> {home.howToBuyEyebrow || 'Compra simple y directa'}</p>
                <h2 id="how-to-buy-title">
                  {home.howToBuyTitlePrefix || 'Cómo llevarte tu carnívora en'} <em>{home.howToBuyTitleEmphasis || '3 pasos.'}</em>
                </h2>
              </div>
              <p className="section-heading__aside">
                {home.howToBuyAside || 'Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real y te ayudamos a elegir.'}
              </p>
            </div>

            <ol className="how-to-buy__grid">
              {howToBuySteps.map((step, index) => (
                <li className="how-to-buy__card" key={`${index}-${step.title}`}>
                  <span className="how-to-buy__num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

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
    </>
  );
}
