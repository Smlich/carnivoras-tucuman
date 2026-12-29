import { useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';

const initialVisibleCount = 8;
const gallerySizes = '(max-width: 460px) 46vw, (max-width: 760px) 46vw, (max-width: 1000px) 30vw, 23vw';

function getGalleryWebpSrcSet(item) {
  const match = /^\/images\/gallery\/([^/]+)\.jpe?g$/i.exec(item?.src ?? '');
  if (!match) return undefined;
  return [360, 480, 680, 960]
    .map((width) => `/images/gallery/optimized/${match[1]}-${width}w.webp ${width}w`)
    .join(', ');
}

function getResponsiveSrcSet(item) {
  const match = /^\/images\/gallery\/([^/]+)\.jpe?g$/i.exec(item.src ?? '');
  if (!match) return undefined;
  return `/images/gallery/optimized/${match[1]}-480w.jpg 480w, ${item.src} ${item.width || 960}w`;
}

function getOptimizedGallery960Url(item) {
  const match = /^\/images\/gallery\/([^/]+)\.jpe?g$/i.exec(item?.src ?? '');
  if (!match) return null;
  return `/images/gallery/optimized/${match[1]}-960w.webp`;
}

function getGenusKey(label) {
  const text = String(label ?? '').toLowerCase();
  if (text.includes('venus')) return 'venus';
  if (text.includes('drosera')) return 'drosera';
  if (text.includes('nepenthes')) return 'nepenthes';
  if (text.includes('sarracenia')) return 'sarracenia';
  if (text.includes('pinguicula')) return 'pinguicula';
  return 'vivero';
}

const GENUS_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'venus', label: 'Venus' },
  { id: 'drosera', label: 'Drosera' },
  { id: 'sarracenia', label: 'Sarracenia' },
  { id: 'nepenthes', label: 'Nepenthes' },
  { id: 'pinguicula', label: 'Pinguicula' },
];

export default function GallerySection({ defaultExpanded = false, showHeading = true }) {
  const { gallery: galleryItems, settings } = useSiteContent();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [activeGenus, setActiveGenus] = useState('all');
  const [activeIndex, setActiveIndex] = useState(null);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const filteredItems = activeGenus === 'all'
    ? galleryItems
    : galleryItems.filter((item) => getGenusKey(item.label) === activeGenus);
  const activeItem = activeIndex === null ? null : filteredItems[activeIndex] ?? null;
  const activeWebpSrcSet = activeItem ? getGalleryWebpSrcSet(activeItem) : undefined;
  const visibleItems = isExpanded ? filteredItems : filteredItems.slice(0, initialVisibleCount);
  const genusCounts = galleryItems.reduce((acc, item) => {
    const key = getGenusKey(item.label);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, { all: galleryItems.length });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!activeItem) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }
  }, [activeItem]);

  useEffect(() => {
    if (activeIndex === null || filteredItems.length < 2 || typeof Image === 'undefined') return;
    const prevItem = filteredItems[(activeIndex - 1 + filteredItems.length) % filteredItems.length];
    const nextItem = filteredItems[(activeIndex + 1) % filteredItems.length];
    for (const candidate of [prevItem, nextItem]) {
      const preloadUrl = getOptimizedGallery960Url(candidate);
      if (preloadUrl) {
        const img = new Image();
        img.src = preloadUrl;
      }
    }
  }, [activeIndex, filteredItems]);

  function handleViewerKeyDown(event) {
    if (activeIndex === null || filteredItems.length === 0) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % filteredItems.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + filteredItems.length) % filteredItems.length);
    }
  }

  return (
    <section className="gallery-section section-pad" id="galeria" aria-labelledby={showHeading ? 'gallery-title' : undefined} aria-label={showHeading ? undefined : 'Álbum del vivero'}>
      <div className="page-shell">
        {showHeading && (
          <div className="section-heading gallery-section__heading">
            <div>
              <p className="eyebrow"><span className="eyebrow__line" /> Álbum del vivero</p>
              <h2 id="gallery-title">De nuestro vivero, <em>sin filtros.</em></h2>
            </div>
            <div className="gallery-section__intro">
              <p>Una colección de fotos reales, tomadas mientras cultivamos y observamos nuestras plantas.</p>
              <a className="text-link" href="/catalogo.html">Ver plantas del catálogo <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        )}

        {defaultExpanded && (
          <div className="gallery-filters" role="group" aria-label="Filtrar álbum por especie">
            {GENUS_FILTERS.filter((f) => f.id === 'all' || genusCounts[f.id] > 0).map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={'filter-chip' + (activeGenus === filter.id ? ' is-active' : '')}
                aria-pressed={activeGenus === filter.id}
                onClick={() => {
                  setActiveGenus(filter.id);
                  setActiveIndex(null);
                }}
              >
                {filter.label} ({genusCounts[filter.id] || 0})
              </button>
            ))}
          </div>
        )}

        <div className="gallery-grid" id="gallery-grid">
          {visibleItems.map((item, index) => {
            const webpSrcSet = getGalleryWebpSrcSet(item);
            return (
              <figure className="gallery-card" key={item.id || item.src} data-genus={getGenusKey(item.label)}>
                <button
                  className="gallery-card__open"
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Ampliar foto: ${item.title}`}
                  onClick={() => setActiveIndex(index)}
                >
                  <picture className="gallery-card__picture">
                    {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={gallerySizes} />}
                    <img
                      src={item.src}
                      srcSet={getResponsiveSrcSet(item)}
                      sizes={gallerySizes}
                      alt={item.alt}
                      width={item.width || 960}
                      height={item.height || 1280}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                  <span className="gallery-card__zoom" aria-hidden="true">↗</span>
                </button>
                <figcaption className="gallery-card__caption">
                  <span>{item.label}</span>
                  <strong>{item.title}</strong>
                </figcaption>
              </figure>
            );
          })}
        </div>

        {filteredItems.length > initialVisibleCount && !defaultExpanded && (
          <button
            className="gallery-section__toggle"
            type="button"
            aria-expanded={isExpanded}
            aria-controls="gallery-grid"
            onClick={() => setIsExpanded((expanded) => !expanded)}
          >
            {isExpanded ? 'Mostrar una selección' : `Ver el álbum completo · ${filteredItems.length} fotos`}
            <span aria-hidden="true">{isExpanded ? '↑' : '↓'}</span>
          </button>
        )}
        <p className="gallery-section__note">
          {settings.pages?.vivero?.galleryNote || 'Las fotos muestran ejemplares reales de nuestro vivero; la disponibilidad cambia por temporada. Consultá el catálogo vigente antes de armar tu pedido.'}
        </p>
      </div>

      <dialog
        className="gallery-viewer"
        ref={dialogRef}
        aria-labelledby="gallery-viewer-title"
        onClose={() => setActiveIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setActiveIndex(null);
        }}
        onKeyDown={handleViewerKeyDown}
      >
        {activeItem && (
          <div className="gallery-viewer__content">
            <button
              className="gallery-viewer__close"
              type="button"
              aria-label="Cerrar foto ampliada"
              ref={closeButtonRef}
              onClick={() => setActiveIndex(null)}
            >
              <span aria-hidden="true">×</span>
              <span>Cerrar</span>
            </button>
            <div className="gallery-viewer__photo-row">
              <button
                className="gallery-viewer__arrow"
                type="button"
                aria-label="Ver foto anterior"
                onClick={() => setActiveIndex((current) => (current - 1 + galleryItems.length) % galleryItems.length)}
              >
                <span aria-hidden="true">←</span>
              </button>
              <picture className="gallery-viewer__picture">
                {activeWebpSrcSet && (
                  <source
                    type="image/webp"
                    srcSet={activeWebpSrcSet}
                    sizes="(max-width: 900px) 92vw, 860px"
                  />
                )}
                <img
                  className="gallery-viewer__image"
                  src={activeItem.src}
                  srcSet={getResponsiveSrcSet(activeItem)}
                  sizes="(max-width: 900px) 92vw, 860px"
                  alt={activeItem.alt}
                  width={activeItem.width || 960}
                  height={activeItem.height || 1280}
                  decoding="async"
                />
              </picture>
              <button
                className="gallery-viewer__arrow"
                type="button"
                aria-label="Ver foto siguiente"
                onClick={() => setActiveIndex((current) => (current + 1) % galleryItems.length)}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
            <div className="gallery-viewer__caption">
              <span>{activeItem.label} · {activeIndex + 1} de {galleryItems.length}</span>
              <h2 id="gallery-viewer-title">{activeItem.title}</h2>
              <p>{activeItem.description}</p>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
