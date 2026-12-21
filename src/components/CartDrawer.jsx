import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import { formatPrice } from '../utils/format-price';
import { createOrderMessage, createWhatsAppUrl } from '../utils/whatsapp';
import CatalogImage from './CatalogImage';
import '../mobile-catalog.css';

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

const CART_DRAFT_STORAGE_KEY = 'carnivoras-tucuman-cart-draft-v1';
const MAX_ORDER_NOTES_LENGTH = 360;

export default function CartDrawer({
  isOpen,
  items,
  products = [],
  onClose,
  onQuantityChange,
  onAdd,
  onClear,
}) {
  const { settings } = useSiteContent();
  const { user, enabled, providers, signInWithProvider } = useAuth();
  const [customerName, setCustomerName] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('');
  const [isGiftOrder, setIsGiftOrder] = useState(false);
  const [nameError, setNameError] = useState('');
  const [orderNotice, setOrderNotice] = useState('');
  const [copyStatus, setCopyStatus] = useState('idle');
  const drawerRef = useRef(null);
  const nameInputRef = useRef(null);
  const hasEditedNameRef = useRef(false);
  const hasHydratedDraftRef = useRef(false);
  const expectedDraftRef = useRef(null);
  const lastSubmissionRef = useRef({ signature: '', at: 0 });
  const copyTimerRef = useRef(null);
  const emptyStateActionRef = useRef(null);
  const previousItemCount = useRef(items.length);

  const isSignedIn = Boolean(user);
  const authProvider = user?.provider || '';
  const isGoogleRegistered = Boolean(user && authProvider === 'google');
  const userEmail = user?.email || '';
  const googleAvailable = enabled && providers.includes('google');
  const facebookAvailable = enabled && providers.includes('facebook');
  const hasUnavailableItems = items.some((item) => item.stockStatus === 'unavailable');
  const cartCopy = settings.cart || {};
  const seasonal = settings.seasonal || {};
  const showGiftOption = seasonal.enabled !== false
    && seasonal.themeId !== 'none'
    && seasonal.cartGiftOptionEnabled !== false;

  const crossSellProduct = useMemo(() => {
    if (!Array.isArray(products) || items.length === 0 || typeof onAdd !== 'function') return null;
    const inCartIds = new Set(items.map((item) => item.id));
    const candidates = products.filter(
      (product) => product && product.isActive !== false && product.stockStatus !== 'unavailable' && !inCartIds.has(product.id),
    );
    if (candidates.length === 0) return null;
    return candidates.find((product) => product.stockStatus === 'available') || candidates[0];
  }, [items, onAdd, products]);

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), []);

  useEffect(() => {
    let nextName = customerName;
    let nextDelivery = '';
    let nextNotes = '';
    let nextGift = false;

    try {
      const raw = window.sessionStorage.getItem(CART_DRAFT_STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && typeof draft === 'object') {
          if (typeof draft.customerName === 'string' && draft.customerName && !hasEditedNameRef.current && !customerName) {
            nextName = draft.customerName.slice(0, 80);
            setCustomerName(nextName);
          }
          if (typeof draft.deliveryMethod === 'string') {
            nextDelivery = draft.deliveryMethod;
            setDeliveryMethod(nextDelivery);
          }
          if (typeof draft.customerNotes === 'string') {
            nextNotes = draft.customerNotes.slice(0, 300);
            setCustomerNotes(nextNotes);
          }
          if (typeof draft.isGiftOrder === 'boolean') {
            nextGift = draft.isGiftOrder;
            setIsGiftOrder(nextGift);
          }
        }
      }
    } catch {
      // sessionStorage puede no estar disponible
    }

    expectedDraftRef.current = {
      customerName: nextName,
      deliveryMethod: nextDelivery,
      customerNotes: nextNotes,
      isGiftOrder: nextGift,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hasHydratedDraftRef.current) {
      const expected = expectedDraftRef.current;
      if (!expected) return;
      if (
        expected.deliveryMethod === deliveryMethod
        && expected.customerNotes === customerNotes
        && expected.isGiftOrder === isGiftOrder
        && (expected.customerName === customerName || Boolean(user?.name))
      ) {
        hasHydratedDraftRef.current = true;
      }
      return;
    }

    try {
      window.sessionStorage.setItem(
        CART_DRAFT_STORAGE_KEY,
        JSON.stringify({
          customerName: customerName.slice(0, 80),
          deliveryMethod,
          customerNotes: customerNotes.slice(0, 300),
          isGiftOrder,
        }),
      );
    } catch {
      // Ignorar errores de cuota o modo privado
    }
  }, [customerName, deliveryMethod, customerNotes, isGiftOrder, user?.name]);

  useEffect(() => {
    setOrderNotice('');
  }, [items, isOpen]);

  useEffect(() => {
    if (user?.name && !hasEditedNameRef.current) {
      setCustomerName(user.name);
      setNameError('');
    }
  }, [user?.name]);

  useEffect(() => {
    const itemCountChangedToEmpty = previousItemCount.current > 0 && items.length === 0;
    previousItemCount.current = items.length;

    if (isOpen && itemCountChangedToEmpty) {
      emptyStateActionRef.current?.focus();
    }
  }, [isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const drawer = drawerRef.current;
    const firstFocusable = drawer?.querySelector('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');

    document.body.style.overflow = 'hidden';
    firstFocusable?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !drawer) return;

      const focusable = Array.from(drawer.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ));
      if (focusable.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  function logOrderInquiry(trimmedName, trimmedNotes, selectedDelivery) {
    if (import.meta.env.VITE_STATIC_PREVIEW === 'true' || items.length === 0) return;

    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify({
        customerName: trimmedName,
        customerEmail: userEmail,
        googleRegistered: isGoogleRegistered,
        authProvider,
        deliveryMethod: selectedDelivery,
        notes: trimmedNotes,
        items: items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        source: 'whatsapp-cart',
      }),
    }).catch(() => {});
  }

  const trimmedName = customerName.trim();
  const trimmedNotes = customerNotes.trim();
  const giftNote = 'Regalo de Fiestas (preparar para regalo)';
  const effectiveNotes = (
    showGiftOption && isGiftOrder
      ? (trimmedNotes ? `${giftNote} · ${trimmedNotes}` : giftNote)
      : trimmedNotes
  ).slice(0, MAX_ORDER_NOTES_LENGTH);
  const customerPayload = {
    name: trimmedName,
    googleRegistered: isGoogleRegistered,
    provider: authProvider,
    email: userEmail,
    deliveryMethod,
    notes: effectiveNotes,
  };
  const whatsappUrl = createWhatsAppUrl(items, settings, customerPayload);

  function handleWhatsAppCheckout(event) {
    if (hasUnavailableItems) {
      event.preventDefault();
      setNameError('Quitá del pedido los productos sin stock antes de consultar.');
      return;
    }
    if (trimmedName.length < 2) {
      event.preventDefault();
      setNameError('Ingresá tu nombre para enviar la consulta por WhatsApp.');
      nameInputRef.current?.focus();
      return;
    }
    setNameError('');

    const signature = `${trimmedName}|${deliveryMethod}|${effectiveNotes}|${items.map((item) => `${item.id}:${item.quantity}`).join(',')}`;
    const now = Date.now();
    if (lastSubmissionRef.current.signature !== signature || now - lastSubmissionRef.current.at > 15_000) {
      lastSubmissionRef.current = { signature, at: now };
      logOrderInquiry(trimmedName, effectiveNotes, deliveryMethod);
    }
    setOrderNotice('Consulta registrada. Podés vaciar el pedido cuando termines en WhatsApp.');
  }

  async function handleCopySummary() {
    const summaryText = createOrderMessage(items, settings, customerPayload);
    window.clearTimeout(copyTimerRef.current);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        ok = true;
      } else {
        ok = legacyCopyText(summaryText);
      }
    } catch {
      ok = legacyCopyText(summaryText);
    }
    setCopyStatus(ok ? 'copied' : 'error');
    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
    }, 2200);
  }

  return (
    <div className="cart-layer">
      <button className="cart-layer__scrim" type="button" onClick={onClose} aria-label="Cerrar pedido" tabIndex={-1} />
      <aside ref={drawerRef} className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1}>
        <div className="cart-drawer__header">
          <div>
            <p className="eyebrow"><span className="eyebrow__line" /> {cartCopy.eyebrow || 'Tu selección'}</p>
            <h2 id="cart-title">{cartCopy.title || 'Mi pedido'}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Cerrar pedido">×</button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <span className="cart-empty__icon" aria-hidden="true">✳</span>
            <h3>{cartCopy.emptyTitle || 'Tu pedido está vacío'}</h3>
            <p>{cartCopy.emptyBody || 'Explorá el catálogo y sumá las plantas que te interesen para consultar por WhatsApp.'}</p>
            <button ref={emptyStateActionRef} className="button button--dark" type="button" onClick={onClose}>Volver al catálogo</button>
          </div>
        ) : (
          <>
            <ul className="cart-items">
              {items.map((item) => (
                <li className="cart-item" key={item.id}>
                  <CatalogImage
                    src={item.image}
                    alt=""
                    className="cart-item__image"
                    pictureClassName="cart-item__picture"
                    sizes="80px"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="cart-item__info">
                    <strong>{item.name}</strong>
                    <span>{formatPrice(item.price)} cada uno</span>
                    {item.stockStatus === 'unavailable' && (
                      <small className="cart-item__unavailable">Sin stock momentáneo · quitalo para continuar</small>
                    )}
                    <div className="cart-item__controls">
                      <div className="quantity-control" role="group" aria-label={'Cantidad de ' + item.name}>
                        <button type="button" onClick={() => onQuantityChange(item.id, item.quantity - 1)} aria-label={'Quitar una unidad de ' + item.name}>−</button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button type="button" onClick={() => onQuantityChange(item.id, item.quantity + 1)} aria-label={'Agregar una unidad de ' + item.name}>+</button>
                      </div>
                      <button
                        type="button"
                        className="cart-item__remove"
                        onClick={() => onQuantityChange(item.id, 0)}
                        aria-label={'Quitar ' + item.name + ' del pedido'}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                  <strong className="cart-item__subtotal">{formatPrice(item.price * item.quantity)}</strong>
                </li>
              ))}
            </ul>

            {crossSellProduct && (
              <div className="cart-cross-sell" aria-label="Sugerencia para completar tu pedido">
                <span className="cart-cross-sell__label">Completá tu pedido</span>
                <div className="cart-cross-sell__card">
                  <CatalogImage
                    src={crossSellProduct.image}
                    alt=""
                    className="cart-cross-sell__img"
                    sizes="52px"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="cart-cross-sell__info">
                    <strong>{crossSellProduct.name}</strong>
                    <span>{formatPrice(crossSellProduct.price)}</span>
                  </div>
                  <button
                    type="button"
                    className="cart-cross-sell__btn"
                    onClick={() => onAdd(crossSellProduct)}
                    aria-label={'Sumar ' + crossSellProduct.name + ' al pedido'}
                  >
                    + Sumar
                  </button>
                </div>
              </div>
            )}

            <div className="cart-summary">
              <div className={'cart-google-status' + (isSignedIn ? ' is-registered' : '')}>
                <div>
                  <span>Estado de cuenta</span>
                  <strong>
                    {authProvider === 'facebook'
                      ? 'Registrado con Facebook'
                      : authProvider === 'email'
                        ? 'Cuenta con correo'
                        : isSignedIn
                          ? 'Registrado con Google'
                          : 'Consulta sin registro'}
                  </strong>
                  <small>
                    {isSignedIn
                      ? (userEmail || 'Cuenta activa para tu pedido')
                      : 'Podés consultar igual sin crear cuenta.'}
                  </small>
                </div>
                {!isSignedIn && (googleAvailable || facebookAvailable) && (
                  <button
                    type="button"
                    className="cart-google-status__btn"
                    onClick={() => signInWithProvider(googleAvailable ? 'google' : 'facebook', `${window.location.pathname || '/'}${window.location.search || ''}`).catch(() => {})}
                  >
                    {googleAvailable ? 'Ingresar con Google' : 'Ingresar con Facebook'}
                  </button>
                )}
              </div>
              <label className="cart-customer-field">
                <span>Tu nombre y apellido *</span>
                <input
                  ref={nameInputRef}
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  aria-invalid={nameError ? 'true' : undefined}
                  aria-describedby={nameError ? 'cart-name-error' : undefined}
                  value={customerName}
                  onChange={(event) => {
                    hasEditedNameRef.current = true;
                    setCustomerName(event.target.value);
                    if (nameError && event.target.value.trim().length >= 2) setNameError('');
                  }}
                  placeholder="Ej. María González o Facundo"
                />
                {nameError && <small id="cart-name-error" className="cart-field-error" role="alert">{nameError}</small>}
              </label>
              <label className="cart-customer-field cart-delivery-field">
                <span>Preferencia de entrega</span>
                <select value={deliveryMethod} onChange={(event) => setDeliveryMethod(event.target.value)}>
                  <option value="">A coordinar por WhatsApp</option>
                  <option value="Retiro en San Miguel de Tucumán">Retiro en San Miguel de Tucumán</option>
                  <option value="Envío en Tucumán (a coordinar)">Envío en Tucumán (a coordinar)</option>
                  <option value="Consultar envío a otra localidad">Consultar envío a otra localidad</option>
                </select>
              </label>
              <label className="cart-customer-field">
                <span>Nota o zona de entrega (opcional)</span>
                <input
                  type="text"
                  maxLength={300}
                  value={customerNotes}
                  onChange={(event) => setCustomerNotes(event.target.value)}
                  placeholder="Ej. Barrio Norte, prefiero entrega por la tarde"
                />
              </label>
              {showGiftOption && (
                <button
                  type="button"
                  className={'cart-gift-toggle' + (isGiftOrder ? ' is-active' : '')}
                  aria-pressed={isGiftOrder}
                  onClick={() => setIsGiftOrder((value) => !value)}
                >
                  <span className="cart-gift-toggle__icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                      <rect x="3.5" y="10" width="17" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.7" />
                      <path d="M2.5 7.5h19v3h-19v-3ZM12 7.5v13" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                      <path d="M12 7.5H8.8a2.2 2.2 0 1 1 0-4.4c2.1 0 3.2 4.4 3.2 4.4Zm0 0h3.2a2.2 2.2 0 1 0 0-4.4c-2.1 0-3.2 4.4-3.2 4.4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="cart-gift-toggle__copy">
                    <strong>Es para regalar en estas Fiestas</strong>
                    <small>Avisamos por WhatsApp para prepararla para regalo</small>
                  </span>
                  <span className="cart-gift-toggle__state">{isGiftOrder ? 'Activo ✓' : 'Sumar'}</span>
                </button>
              )}
              <div><span>Total estimado (referencia)</span><strong>{formatPrice(total)}</strong></div>
              <div className="cart-trust-badge">
                {cartCopy.noOnlineChargeBadge || 'Sin cobro en la web · Pagás al coordinar entrega'}
              </div>
              <p className="cart-payment-note">
                {cartCopy.paymentReassurance || 'Efectivo o transferencia al coordinar · Retiro o envío en Tucumán'}
              </p>
              <p>{cartCopy.checkoutNote || 'Tu pedido se confirma por chat de WhatsApp: al enviar se abre la conversación con tus plantas para confirmar precio, stock y entrega.'}</p>
              <a
                className="button button--dark button--full"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppCheckout}
              >
                {cartCopy.checkoutCtaLabel || 'Consultar por WhatsApp'} <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                className="cart-copy-btn"
                data-copied={copyStatus === 'copied' ? '' : undefined}
                onClick={handleCopySummary}
              >
                {copyStatus === 'copied'
                  ? '✓ Copiado'
                  : copyStatus === 'error'
                    ? 'No se pudo copiar'
                    : 'Copiar resumen del pedido'}
              </button>
              <span className="visually-hidden" role="status" aria-live="polite">
                {copyStatus === 'copied' ? 'Resumen del pedido copiado al portapapeles.' : ''}
              </span>
              {orderNotice && <p className="cart-order-notice" role="status">{orderNotice}</p>}
              <button
                className="clear-cart"
                type="button"
                onClick={() => {
                  setCustomerNotes('');
                  setDeliveryMethod('');
                  setIsGiftOrder(false);
                  try {
                    window.sessionStorage.setItem(
                      CART_DRAFT_STORAGE_KEY,
                      JSON.stringify({
                        customerName: customerName.slice(0, 80),
                        deliveryMethod: '',
                        customerNotes: '',
                        isGiftOrder: false,
                      }),
                    );
                  } catch {
                    // Ignorar errores de almacenamiento
                  }
                  onClear();
                }}
              >
                Vaciar pedido
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
