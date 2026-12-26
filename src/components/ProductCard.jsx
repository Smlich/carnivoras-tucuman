import { useSiteContent } from '../context/SiteContentContext';
import { getCatalogGiftBadgeLabel, isHolidayActive } from '../holiday/holiday-config';
import { formatPrice } from '../utils/format-price';
import { createContactUrl } from '../utils/whatsapp';
import CatalogImage from './CatalogImage';
import '../mobile-catalog.css';

function getStockPill(stockStatus) {
  if (stockStatus === 'unavailable') return { label: 'Sin stock', modifier: 'is-unavailable' };
  if (stockStatus === 'available') return { label: 'Disponible', modifier: 'is-available' };
  return { label: 'Consultar stock', modifier: 'is-ask' };
}

export default function ProductCard({
  product,
  index = 0,
  quantityInCart = 0,
  onAdd,
  onInspect,
  imageLoading = 'lazy',
  imageFetchPriority,
}) {
  const { settings } = useSiteContent();
  const isOutOfStock = product.stockStatus === 'unavailable';
  const seasonal = settings.seasonal || {};
  const giftBadgeLabel = getCatalogGiftBadgeLabel(settings);
  const showGiftTag = isHolidayActive(settings)
    && seasonal.catalogGiftBadgeEnabled !== false
    && !isOutOfStock
    && (product.category === 'combos' || (settings.featuredProductIds || []).includes(product.id));
  const specimenCode = `ESP. ${String((Number.isFinite(index) ? index : 0) + 1).padStart(2, '0')}`;
  const stockPill = getStockPill(product.stockStatus);
  const restockUrl = isOutOfStock
    ? createContactUrl(`Hola, quería consultar cuándo vuelve a estar disponible ${product.name} en Tucumán.`, settings)
    : '';

  return (
    <article id={product.id} className={'product-card' + (isOutOfStock ? ' is-unavailable' : '')} data-category={product.category}>
      <div className="product-card__image-wrap">
        <button
          className="product-card__image-trigger"
          type="button"
          aria-haspopup="dialog"
          aria-label={'Ampliar foto de ' + product.name + ' en máxima calidad'}
          onClick={() => onInspect(product)}
        >
          <CatalogImage
            className="product-card__image"
            src={product.image}
            alt={product.imageAlt}
            pictureClassName="product-card__picture"
            sizes="(max-width: 640px) calc(50vw - 28px), (max-width: 1080px) calc(33vw - 24px), 293px"
            width="480"
            height="640"
            loading={imageLoading}
            fetchPriority={imageFetchPriority}
            decoding="async"
          />
          <span className="product-card__zoom" aria-hidden="true" data-nosnippet="">Ampliar ↗</span>
        </button>
        <span className="product-card__badge" data-nosnippet="">{product.categoryLabel}</span>
      </div>
      <div className="product-card__body">
        <div className="product-card__meta">
          <ul className="product-card__tags" data-nosnippet="" aria-label="Estado del ejemplar">
            <li className="product-card__tag-item"><span className="product-card__index">{specimenCode}</span></li>{' '}
            <li className="product-card__tag-item"><span className={`product-card__stock-pill ${stockPill.modifier}`}>{stockPill.label}</span></li>
            {showGiftTag && (
              <>
                {' '}
                <li className="product-card__tag-item">
                  <span className="product-card__gift-tag" data-holiday-only="">
                    <span aria-hidden="true">✦</span> {giftBadgeLabel}
                  </span>
                </li>
              </>
            )}
          </ul>
          <p className="product-card__species">{product.species}</p>
        </div>
        <h3>{product.name}</h3>
        <p className="product-card__description">{product.description}</p>
        <p className="product-card__note">
          {isOutOfStock ? 'Sin stock momentáneo · Consultá próxima fecha' : product.note}
        </p>
        <button
          className="product-card__detail-link"
          type="button"
          data-nosnippet=""
          aria-haspopup="dialog"
          aria-label={'Ver ficha de ' + product.name}
          onClick={() => onInspect(product)}
        >
          Ver ficha <span aria-hidden="true">↗</span>
        </button>
        <div className="product-card__footer">
          <strong className="product-card__price">{formatPrice(product.price)}</strong>
          {isOutOfStock ? (
            <a
              className="product-card__restock-link"
              href={restockUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-nosnippet=""
              aria-label={'Consultar próxima tanda de ' + product.name + ' por WhatsApp'}
            >
              Consultar próxima tanda <span aria-hidden="true">↗</span>
            </a>
          ) : (
            <button
              className={'add-button' + (quantityInCart > 0 ? ' is-in-cart' : '')}
              type="button"
              data-nosnippet=""
              onClick={() => onAdd(product)}
              aria-label={
                quantityInCart > 0
                  ? `${product.name}, ${quantityInCart} en tu pedido. Agregar otra unidad`
                  : 'Agregar ' + product.name + ' al pedido'
              }
            >
              {quantityInCart > 0 ? (
                <>✓ En pedido ({quantityInCart}) · +1</>
              ) : (
                <><span aria-hidden="true">+</span> Agregar</>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
