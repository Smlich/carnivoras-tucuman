import { Fragment } from 'react';
import CatalogRecommender from '../components/CatalogRecommender';
import ConnectedNextSteps from '../components/ConnectedNextSteps';
import HolidayGiftBanner from '../components/HolidayGiftBanner';
import HowToBuySection from '../components/HowToBuySection';
import PageBanner from '../components/PageBanner';
import ProductCatalog from '../components/ProductCatalog';
import StoreLayout from '../components/StoreLayout';
import { useSiteContent } from '../context/SiteContentContext';
import { SPECIES_SEO_PAGES } from '../data/species-seo';
import '../mobile-catalog.css';

function CatalogoPageContent({ products, cartQuantities, onAdd, onQuantityChange, onOpenCart }) {
  const { settings } = useSiteContent();
  const pageCopy = settings.pages?.catalogo || {};
  const freezeYearMatch = /^(\d{4})/.exec(String(settings.priceFreezeStartDate || '').trim());
  const freezeStartYear = freezeYearMatch ? freezeYearMatch[1] : '2024';
  const defaultLeadFrozen = `Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido por WhatsApp con precios congelados desde ${freezeStartYear}.`;
  const lead = settings.priceFreezeEnabled
    ? (pageCopy.leadFrozen
      ? String(pageCopy.leadFrozen).replace(/\b2024\b/, freezeStartYear)
      : defaultLeadFrozen)
    : (pageCopy.lead || 'Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido directo por WhatsApp.');

  return (
    <>
      <PageBanner
        currentLabel={settings.navLabels?.catalogo || 'Catálogo'}
        eyebrow={pageCopy.eyebrow || 'Catálogo completo'}
        title={<>{pageCopy.titlePrefix || 'Plantas carnívoras en'} <em>{pageCopy.titleEmphasis || 'Tucumán.'}</em></>}
        lead={lead}
      />
      <div className="catalog-species-strip">
        <div className="page-shell catalog-species-strip__inner">
          <span className="catalog-species-strip__label">Fichas por especie:</span>
          <div className="catalog-species-strip__links">
            {SPECIES_SEO_PAGES.map((species, idx) => (
              <Fragment key={species.slug}>
                {idx > 0 ? ' ' : null}
                <a className="catalog-species-pill" href={`/${species.slug}.html`}>
                  {species.shortName}
                </a>
              </Fragment>
            ))}
          </div>
          <div className="catalog-species-strip__tools">
            {settings.sections?.showCatalogRecommender !== false && (
              <>
                <a className="catalog-species-strip__jump" href="#asesor-catalogo">
                  Elegir según mi luz (Asesor IA) ↓
                </a>{' '}
              </>
            )}
            <a className="catalog-species-strip__jump catalog-species-strip__jump--secondary" href="/cuidados.html#doctor-ia">
              Doctor de plantas (IA) →
            </a>
          </div>
        </div>
      </div>
      <ProductCatalog
        products={products}
        cartQuantities={cartQuantities}
        onAdd={onAdd}
        onQuantityChange={onQuantityChange}
        onOpenCart={onOpenCart}
        showHeading={false}
      />
      {settings.sections?.showCatalogRecommender !== false && (
        <CatalogRecommender products={products} onAdd={onAdd} />
      )}
      <HolidayGiftBanner
        variant="compact"
        headingId="holiday-gift-catalog-title"
        onSelectCombos={() => {
          window.dispatchEvent(new CustomEvent('ct:filter-category', { detail: 'combos' }));
          document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
      <HowToBuySection
        id="como-comprar-catalogo"
        titleId="catalog-how-to-buy-title"
        aside="Sin cobro en la web: armás tu consulta en segundos y confirmamos stock, precio vigente y entrega por WhatsApp."
        compact
      />
      <ConnectedNextSteps current="catalogo" />
    </>
  );
}

export default function CatalogoPage() {
  return (
    <StoreLayout currentPage="catalogo">
      {({ products, cartQuantities, onAdd, onQuantityChange, onOpenCart }) => (
        <CatalogoPageContent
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
