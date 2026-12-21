import { useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { formatPrice } from '../utils/format-price';
import { createContactUrl } from '../utils/whatsapp';
import CatalogImage from './CatalogImage';

function getOptimizedCatalog720Url(src) {
  const match = /^\/images\/catalog\/([^/]+)\.(png|jpe?g)$/i.exec(src ?? '');
  if (!match || match[1].startsWith('logo-')) return null;
  return `/images/catalog/optimized/${match[1]}-720w.webp`;
}

function legacyCopyText(text) {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true });
    }
  }
}

function getStockPill(stockStatus) {
  if (stockStatus === 'unavailable') return { label: 'Sin stock', modifier: 'is-unavailable' };
  if (stockStatus === 'available') return { label: 'Disponible', modifier: 'is-available' };
  return { label: 'Consultar stock', modifier: 'is-ask' };
}

export default function CatalogLightbox({
  products,
  activeProduct,
  addedProductId,
  cartQuantity = 0,
  onClose,
  onSelectProduct,
  onAdd,
  onQuantityChange,
  onOpenCart,
}) {
  const { settings } = useSiteContent();
  const [shareStatus, setShareStatus] = useState('idle');
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const shareTimerRef = useRef(null);

  const activeIndex = activeProduct
    ? products.findIndex((product) => product.id === activeProduct.id)
    : -1;
  const canNavigate = products.length > 1 && activeIndex !== -1;
  const isOutOfStock = activeProduct?.stockStatus === 'unavailable';
  const stockPill = getStockPill(activeProduct?.stockStatus);
  const hasCartUnits = cartQuantity > 0;
  const showGoToCart = Boolean(onOpenCart) && (hasCartUnits || addedProductId === activeProduct?.id);
  const restockUrl = activeProduct && isOutOfStock
    ? createContactUrl(`Hola, quería consultar cuándo vuelve a estar disponible ${activeProduct.name} en Tucumán.`, settings)
    : '';

  useEffect(() => () => window.clearTimeout(shareTimerRef.current), []);

  useEffect(() => {
    window.clearTimeout(shareTimerRef.current);
    setShareStatus('idle');
  }, [activeProduct?.id]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!activeProduct) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }
  }, [activeProduct]);

  useEffect(() => {
    if (!activeProduct || !canNavigate || typeof Image === 'undefined') return;
    const prevProduct = products[(activeIndex - 1 + products.length) % products.length];
    const nextProduct = products[(activeIndex + 1) % products.length];
    for (const candidate of [prevProduct, nextProduct]) {
      const preloadUrl = getOptimizedCatalog720Url(candidate?.image);
      if (preloadUrl) {
        const img = new Image();
        img.src = preloadUrl;
      }
    }
  }, [activeIndex, activeProduct, canNavigate, products]);

  function showProduct(offset) {
    if (!canNavigate) return;
    const nextIndex = (activeIndex + offset + products.length) % products.length;
    onSelectProduct(products[nextIndex].id);
  }

  function handleKeyDown(event) {
    if (!activeProduct) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showProduct(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showProduct(-1);
    }
  }

  function handleGoToCart() {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    onClose?.();
    onOpenCart?.();
  }

  async function handleShare() {
    if (!activeProduct || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/catalogo.html#${encodeURIComponent(activeProduct.id)}`;
    const storeName = settings.storeName || 'Carnívoras Tucumán';
    window.clearTimeout(shareTimerRef.current);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${activeProduct.name} · ${storeName}`,
          text: `Mirá ${activeProduct.name} en ${storeName}`,
          url: shareUrl,
        });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      } else {
        ok = legacyCopyText(shareUrl);
      }
    } catch {
      ok = legacyCopyText(shareUrl);
    }
    setShareStatus(ok ? 'copied' : 'error');
    shareTimerRef.current = window.setTimeout(() => setShareStatus('idle'), 2000);
  }

  return (
    <dialog
      className="gallery-viewer catalog-viewer"
      ref={dialogRef}
      aria-labelledby="catalog-viewer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      {activeProduct && (
        <div className="gallery-viewer__content">
          <button
            className="gallery-viewer__close"
            type="button"
            aria-label="Cerrar foto ampliada"
            ref={closeButtonRef}
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
            <span>Cerrar</span>
          </button>
          <div className="gallery-viewer__photo-row">
            {canNavigate ? (
              <button className="gallery-viewer__arrow" type="button" aria-label="Ver producto anterior" onClick={() => showProduct(-1)}>
                <span aria-hidden="true">←</span>
              </button>
            ) : <span aria-hidden="true" />}
            <CatalogImage
              className="gallery-viewer__image"
              pictureClassName="gallery-viewer__picture"
              src={activeProduct.image}
              alt={activeProduct.imageAlt}
              sizes="(max-width: 900px) 92vw, 720px"
              width="720"
              height="960"
              decoding="async"
            />
            {canNavigate ? (
              <button className="gallery-viewer__arrow" type="button" aria-label="Ver producto siguiente" onClick={() => showProduct(1)}>
                <span aria-hidden="true">→</span>
              </button>
            ) : <span aria-hidden="true" />}
          </div>
          <div className="gallery-viewer__caption">
            <div className="catalog-viewer__meta">
              <span>{activeProduct.categoryLabel} · {Math.max(activeIndex, 0) + 1} de {Math.max(products.length, 1)}</span>
              <span className={`product-card__stock-pill ${stockPill.modifier}`}>{stockPill.label}</span>
              <button
                type="button"
                className="catalog-viewer__share-btn"
                onClick={handleShare}
                aria-label={'Compartir enlace de ' + activeProduct.name}
              >
                {shareStatus === 'copied'
                  ? '✓ Enlace copiado'
                  : shareStatus === 'error'
                    ? 'No se pudo copiar'
                    : 'Compartir'}
              </button>
            </div>
            <h2 id="catalog-viewer-title">{activeProduct.name}</h2>
            <p className="catalog-viewer__species">{activeProduct.species}</p>
            <p>{activeProduct.description}</p>
            <p>{isOutOfStock ? 'Sin stock momentáneo · Consultá próxima fecha' : activeProduct.note}</p>
            <p className="catalog-viewer__care-pill">
              Aclimatada en Tucumán · Agua de lluvia o destilada · Asesoramiento por WhatsApp
            </p>
            <p className="catalog-viewer__quality">Foto real del vivero en alta definición</p>
            <div className="catalog-viewer__actions">
              <strong className="catalog-viewer__price">{formatPrice(activeProduct.price)}</strong>
              {isOutOfStock ? (
                <a
                  className="button button--outline-light product-card__restock-link"
                  href={restockUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Consultar próxima tanda <span aria-hidden="true">↗</span>
                </a>
              ) : hasCartUnits && typeof onQuantityChange === 'function' ? (
                <div className="catalog-viewer__stepper" role="group" aria-label={'Cantidad de ' + activeProduct.name}>
                  <button
                    type="button"
                    onClick={() => onQuantityChange(activeProduct.id, cartQuantity - 1)}
                    aria-label={'Quitar una unidad de ' + activeProduct.name}
                  >
                    −
                  </button>
                  <span aria-live="polite">{cartQuantity} en pedido</span>
                  <button
                    type="button"
                    onClick={() => onQuantityChange(activeProduct.id, cartQuantity + 1)}
                    aria-label={'Agregar una unidad de ' + activeProduct.name}
                  >
                    +
                  </button>
                </div>
              ) : (
                <button
                  className="button button--dark"
                  type="button"
                  onClick={() => onAdd(activeProduct)}
                >
                  <span aria-hidden="true">+</span> Agregar al pedido
                </button>
              )}
              {showGoToCart && (
                <button
                  type="button"
                  className="button button--outline-light catalog-viewer__go-cart"
                  onClick={handleGoToCart}
                >
                  Ver mi pedido / Consultar por WhatsApp <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
            <p className="catalog-viewer__added" role="status" aria-live="polite">
              {addedProductId === activeProduct.id || hasCartUnits
                ? `${hasCartUnits ? `${cartQuantity} ${cartQuantity === 1 ? 'unidad' : 'unidades'} en tu pedido.` : 'Agregado a tu pedido.'}`
                : ''}
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
