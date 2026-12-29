import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { normalizeSearchText } from '../utils/normalize-text';
import { formatCatalogPriceNote } from '../utils/price-freeze-duration';
import ProductCard from './ProductCard';

const CatalogLightbox = lazy(() => import('./CatalogLightbox'));

const VALID_CATEGORIES = new Set(['combos', 'venus', 'otras', 'especiales']);
const VALID_SORTS = new Set(['price-asc', 'price-desc', 'available-first']);

const filters = [
  { id: 'todos', label: 'Todo el catálogo' },
  { id: 'combos', label: 'Combos y promos' },
  { id: 'venus', label: 'Venus atrapamoscas' },
  { id: 'otras', label: 'Otras especies' },
  { id: 'especiales', label: 'Cultivares' },
];

const STOCK_PRIORITY = {
  available: 0,
  ask: 1,
  unavailable: 2,
};

export default function ProductCatalog({
  products: catalogProducts,
  cartQuantities = {},
  onAdd,
  onQuantityChange,
  onOpenCart,
  showHeading = true,
}) {
  const { settings } = useSiteContent();
  const [activeFilter, setActiveFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [activeProductId, setActiveProductId] = useState(null);
  const [hasOpenedLightbox, setHasOpenedLightbox] = useState(false);
  const [addedProductId, setAddedProductId] = useState(null);
  const [highlightedTarget, setHighlightedTarget] = useState(null);
  const hasHydratedParamsRef = useRef(false);
  const expectedInitialParamsRef = useRef(null);
  const handledInitialHashRef = useRef(false);
  const catalogProductsRef = useRef(catalogProducts);
  const currentFiltersRef = useRef({ activeFilter, onlyAvailable, searchTerm });
  const scrolledHighlightTokenRef = useRef(null);
  const highlightTimeoutRef = useRef(null);

  catalogProductsRef.current = catalogProducts;
  currentFiltersRef.current = { activeFilter, onlyAvailable, searchTerm };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const categoria = (params.get('categoria') || '').trim().toLowerCase();
    const orden = (params.get('orden') || '').trim().toLowerCase();
    const q = (params.get('q') || '').trim().slice(0, 80);
    const disponibles = params.get('disponibles') === '1';

    const nextCategory = VALID_CATEGORIES.has(categoria) ? categoria : 'todos';
    const nextSort = VALID_SORTS.has(orden) ? orden : 'featured';
    const nextQuery = q || '';

    expectedInitialParamsRef.current = {
      activeFilter: nextCategory,
      onlyAvailable: disponibles,
      sortBy: nextSort,
      searchTerm: nextQuery,
    };

    if (nextCategory !== 'todos') setActiveFilter(nextCategory);
    if (disponibles) setOnlyAvailable(true);
    if (nextSort !== 'featured') setSortBy(nextSort);
    if (nextQuery) setSearchTerm(nextQuery);

    function handleCategoryFilter(event) {
      const targetCategory = String(event?.detail || '').trim().toLowerCase();
      if (targetCategory === 'todos' || VALID_CATEGORIES.has(targetCategory)) {
        setActiveFilter(targetCategory);
        setSearchTerm('');
      }
    }

    window.addEventListener('ct:filter-category', handleCategoryFilter);
    return () => window.removeEventListener('ct:filter-category', handleCategoryFilter);
  }, []);

  useEffect(() => {
    if (!hasHydratedParamsRef.current) {
      const expected = expectedInitialParamsRef.current;
      if (!expected) return;
      if (
        expected.activeFilter === activeFilter
        && expected.onlyAvailable === onlyAvailable
        && expected.sortBy === sortBy
        && expected.searchTerm === searchTerm
      ) {
        hasHydratedParamsRef.current = true;
      }
      return;
    }

    const params = new URLSearchParams();
    if (activeFilter !== 'todos') params.set('categoria', activeFilter);
    if (onlyAvailable) params.set('disponibles', '1');
    if (sortBy !== 'featured') params.set('orden', sortBy);
    const trimmedQuery = searchTerm.trim().slice(0, 80);
    if (trimmedQuery) params.set('q', trimmedQuery);

    const queryString = params.toString();
    const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [activeFilter, onlyAvailable, sortBy, searchTerm]);

  useEffect(() => {
    function focusHashProduct(isInitialCheck = false) {
      const rawHash = window.location.hash.slice(1);
      if (!rawHash) return;

      let targetId = rawHash;
      try {
        targetId = decodeURIComponent(rawHash);
      } catch {
        targetId = rawHash;
      }

      const matchedProduct = catalogProductsRef.current.find((product) => product.id === targetId);
      if (!matchedProduct) return;

      const filterState = (isInitialCheck && !hasHydratedParamsRef.current && expectedInitialParamsRef.current)
        ? expectedInitialParamsRef.current
        : currentFiltersRef.current;
      const normalizedSearch = normalizeSearchText(filterState.searchTerm);
      const matchesCategory = filterState.activeFilter === 'todos' || matchedProduct.category === filterState.activeFilter;
      const matchesAvailability = !filterState.onlyAvailable || matchedProduct.stockStatus !== 'unavailable';
      const searchable = normalizeSearchText(
        [matchedProduct.name, matchedProduct.species, matchedProduct.description, matchedProduct.categoryLabel, matchedProduct.note].join(' '),
      );
      const isVisible = matchesCategory && matchesAvailability && searchable.includes(normalizedSearch);

      if (!isVisible) {
        hasHydratedParamsRef.current = true;
        setActiveFilter('todos');
        setOnlyAvailable(false);
        setSearchTerm('');
      }

      setHighlightedTarget({ id: targetId, token: Date.now() });
    }

    if (!handledInitialHashRef.current && catalogProducts.length > 0) {
      handledInitialHashRef.current = true;
      focusHashProduct(true);
    }

    function handleHashChange() {
      focusHashProduct(false);
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [catalogProducts.length]);

  const categoryCounts = useMemo(() => {
    const counts = { todos: catalogProducts.length };
    for (const product of catalogProducts) {
      counts[product.category] = (counts[product.category] || 0) + 1;
    }
    return counts;
  }, [catalogProducts]);

  const visibleProducts = useMemo(() => {
    const normalizedSearch = normalizeSearchText(searchTerm);
    const filtered = catalogProducts.filter((product) => {
      const matchesCategory = activeFilter === 'todos' || product.category === activeFilter;
      const matchesAvailability = !onlyAvailable || product.stockStatus !== 'unavailable';
      const searchable = normalizeSearchText(
        [product.name, product.species, product.description, product.categoryLabel, product.note].join(' '),
      );
      return matchesCategory && matchesAvailability && searchable.includes(normalizedSearch);
    });

    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'available-first') {
      return [...filtered].sort((a, b) => {
        const rankA = STOCK_PRIORITY[a.stockStatus] ?? STOCK_PRIORITY.ask;
        const rankB = STOCK_PRIORITY[b.stockStatus] ?? STOCK_PRIORITY.ask;
        return rankA - rankB;
      });
    }
    return filtered;
  }, [activeFilter, catalogProducts, onlyAvailable, searchTerm, sortBy]);

  useEffect(() => {
    if (!highlightedTarget?.id) return;
    if (scrolledHighlightTokenRef.current === highlightedTarget.token) return;

    const targetEl = document.getElementById(highlightedTarget.id);
    if (!targetEl) return;

    scrolledHighlightTokenRef.current = highlightedTarget.token;
    if (highlightTimeoutRef.current) {
      window.clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = null;
    }
    document.querySelectorAll('.product-card.is-highlighted').forEach((el) => {
      if (el !== targetEl) el.classList.remove('is-highlighted');
    });

    const prefersReducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    targetEl.classList.add('is-highlighted');
    targetEl.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });

    highlightTimeoutRef.current = window.setTimeout(() => {
      targetEl.classList.remove('is-highlighted');
      highlightTimeoutRef.current = null;
      setHighlightedTarget((current) => (
        current?.token === highlightedTarget.token ? null : current
      ));
    }, 2800);
  }, [highlightedTarget, visibleProducts]);

  useEffect(() => () => {
    if (highlightTimeoutRef.current) {
      window.clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = null;
    }
    document.querySelectorAll('.product-card.is-highlighted').forEach((el) => {
      el.classList.remove('is-highlighted');
    });
  }, []);

  const activeProduct = activeProductId === null
    ? null
    : catalogProducts.find((product) => product.id === activeProductId) ?? null;
  const viewerProducts = activeProduct && !visibleProducts.some((product) => product.id === activeProduct.id)
    ? [activeProduct]
    : visibleProducts;

  const hasActiveFilters = activeFilter !== 'todos'
    || searchTerm.trim() !== ''
    || onlyAvailable
    || sortBy !== 'featured';

  function resetFilters() {
    setSearchTerm('');
    setActiveFilter('todos');
    setOnlyAvailable(false);
    setSortBy('featured');
  }

  function openProduct(product) {
    setHasOpenedLightbox(true);
    setAddedProductId(null);
    setActiveProductId(product.id);
  }

  function handleSelectProduct(productId) {
    setAddedProductId(null);
    setActiveProductId(productId);
  }

  function handleViewerAdd(product) {
    onAdd(product);
    setAddedProductId(product.id);
  }

  const resultAnnouncement = visibleProducts.length === 0
    ? 'No se encontraron plantas.'
    : visibleProducts.length === 1
      ? 'Se encontró 1 planta.'
      : `Se encontraron ${visibleProducts.length} plantas.`;

  return (
    <section className={`catalog-section section-pad${showHeading ? '' : ' catalog-section--subpage'}`} id="catalogo" aria-labelledby={showHeading ? 'catalog-title' : undefined} aria-label={showHeading ? undefined : 'Catálogo de plantas carnívoras'}>
      <div className="page-shell">
        {showHeading ? (
          <div className="section-heading section-heading--catalog">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> Nuestro catálogo</p>
              <h2 id="catalog-title">Pequeñas maravillas, <em>grandes personalidades.</em></h2>
            </div>
            <p className="section-heading__aside">Elegí tus favoritas y armá una consulta. Te confirmamos disponibilidad y entrega desde {settings.city}.</p>
          </div>
        ) : (
          <h2 className="visually-hidden">Lista de plantas y precios</h2>
        )}

        <div className="catalog-toolbar">
          <div className="filter-list" role="group" aria-label="Filtrar catálogo por tipo">
            {filters.map((filter) => (
              <button
                key={filter.id}
                className={'filter-chip' + (activeFilter === filter.id ? ' is-active' : '')}
                type="button"
                aria-pressed={activeFilter === filter.id}
                onClick={() => setActiveFilter(filter.id)}
              >
                {filter.label} ({categoryCounts[filter.id] || 0})
              </button>
            ))}
          </div>
          <div className="catalog-toolbar__controls">
            <button
              type="button"
              className={'catalog-availability-toggle' + (onlyAvailable ? ' is-active' : '')}
              aria-pressed={onlyAvailable}
              onClick={() => setOnlyAvailable((current) => !current)}
            >
              Solo disponibles
            </button>
            <select
              className="catalog-sort-select"
              aria-label="Ordenar catálogo"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="featured">Destacadas</option>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
              <option value="available-first">Disponibles primero</option>
            </select>
            <label className="search-field">
              <span className="search-field__icon" aria-hidden="true">⌕</span>
              <span className="visually-hidden">Buscar en el catálogo</span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar una planta"
              />
              {searchTerm.length > 0 && (
                <button
                  type="button"
                  className="search-field__clear"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearchTerm('')}
                >
                  ×
                </button>
              )}
            </label>
          </div>
        </div>

        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {resultAnnouncement}
        </p>

        <div className="catalog-results-bar">
          <span>
            Mostrando {visibleProducts.length} de {catalogProducts.length}{' '}
            {catalogProducts.length === 1 ? 'ejemplar' : 'ejemplares'}
          </span>
          {hasActiveFilters && (
            <button type="button" className="text-link" onClick={resetFilters}>
              Limpiar filtros
            </button>
          )}
        </div>

        <p className="catalog-note" suppressHydrationWarning>
          {formatCatalogPriceNote(settings)}
        </p>

        {visibleProducts.length > 0 ? (
          <div className="product-grid">
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                quantityInCart={cartQuantities[product.id] || 0}
                onAdd={onAdd}
                onInspect={openProduct}
                imageLoading={index < 2 ? 'eager' : 'lazy'}
                imageFetchPriority={index === 0 ? 'high' : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="empty-search">
            <span aria-hidden="true">✳</span>
            <h3>No encontramos esa planta</h3>
            <p>Probá con otra búsqueda o volvé a ver todo el catálogo.</p>
            <div className="empty-search__actions">
              <button className="text-link" type="button" onClick={resetFilters}>Mostrar todo el catálogo</button>
              {settings.sections?.showCatalogRecommender !== false && (
                <>
                  {' '}
                  <a className="text-link" href="#asesor-catalogo">
                    ¿No sabés cuál buscar? Probá el Asesor según tu luz ↓
                  </a>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {hasOpenedLightbox && (
        <Suspense fallback={null}>
          <CatalogLightbox
            products={viewerProducts}
            activeProduct={activeProduct}
            addedProductId={addedProductId}
            cartQuantity={activeProduct ? (cartQuantities[activeProduct.id] || 0) : 0}
            onClose={() => setActiveProductId(null)}
            onSelectProduct={handleSelectProduct}
            onAdd={handleViewerAdd}
            onQuantityChange={onQuantityChange}
            onOpenCart={onOpenCart}
          />
        </Suspense>
      )}
    </section>
  );
}
