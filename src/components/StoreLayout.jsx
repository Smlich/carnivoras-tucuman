import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { SiteContentProvider, useSiteContent } from '../context/SiteContentContext';
import { useCart } from '../hooks/use-cart';
import { formatPrice } from '../utils/format-price';
import { createContactUrl, createWhatsAppUrl } from '../utils/whatsapp';
import AnnouncementBar from './AnnouncementBar';
import PreviewBanner from './PreviewBanner';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

const AdminLiveCustomizer = lazy(() => import('./admin/AdminLiveCustomizer'));
const CartDrawer = lazy(() => import('./CartDrawer'));

function prefetchCartDrawer() {
  import('./CartDrawer').catch(() => {});
}

function StorefrontShell({ currentPage, currentSpeciesSlug = '', children }) {
  const { user, isAdmin, adminModeEnabled } = useAuth();
  const { products, settings } = useSiteContent();
  const cart = useCart(products);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hasOpenedCart, setHasOpenedCart] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const announcementTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(announcementTimerRef.current), []);

  useEffect(() => {
    const trigger = document.querySelector('.cart-trigger');
    if (!trigger) return undefined;
    trigger.addEventListener('pointerenter', prefetchCartDrawer, { once: true, passive: true });
    trigger.addEventListener('focus', prefetchCartDrawer, { once: true, passive: true });
    return () => {
      trigger.removeEventListener('pointerenter', prefetchCartDrawer);
      trigger.removeEventListener('focus', prefetchCartDrawer);
    };
  }, []);

  useEffect(() => {
    const MAX_PREFETCH = 6;
    const prefetched = new Set();

    function handleLinkPrefetch(event) {
      if (navigator.connection?.saveData) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!anchor) return;

      let parsed;
      try {
        parsed = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (parsed.origin !== window.location.origin) return;
      const { pathname } = parsed;
      if (pathname !== '/' && !pathname.endsWith('.html')) return;
      if (pathname === '/admin.html' || pathname.startsWith('/api/')) return;
      if (pathname === window.location.pathname) return;
      if (prefetched.has(pathname)) return;
      if (prefetched.size >= MAX_PREFETCH) return;
      if (document.head.querySelectorAll('link[rel="prefetch"]').length >= MAX_PREFETCH) return;
      if (document.head.querySelector(`link[rel="prefetch"][href="${pathname}"]`)) {
        prefetched.add(pathname);
        return;
      }

      prefetched.add(pathname);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = pathname;
      document.head.appendChild(link);
    }

    document.addEventListener('pointerover', handleLinkPrefetch, { passive: true });
    document.addEventListener('focusin', handleLinkPrefetch, { passive: true });
    return () => {
      document.removeEventListener('pointerover', handleLinkPrefetch);
      document.removeEventListener('focusin', handleLinkPrefetch);
    };
  }, []);

  const cartQuantities = useMemo(() => {
    const map = {};
    for (const item of cart.items) {
      map[item.id] = item.quantity;
    }
    return map;
  }, [cart.items]);

  const cartTotal = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart.items],
  );

  const hasUnavailableCartItems = useMemo(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return cart.items.some((item) => {
      const latest = byId.get(item.id);
      const status = latest?.stockStatus ?? item.stockStatus;
      return status === 'unavailable';
    });
  }, [cart.items, products]);

  const directWhatsAppUrl = useMemo(
    () => createWhatsAppUrl(cart.items, settings, {
      name: user?.name || '',
      email: user?.email || '',
      provider: user?.provider || '',
      googleRegistered: user?.provider === 'google',
    }),
    [cart.items, settings, user],
  );

  function announceAddedProduct(product) {
    setAnnouncement(`${product.name} se agregó al pedido.`);
    window.clearTimeout(announcementTimerRef.current);
    announcementTimerRef.current = window.setTimeout(() => setAnnouncement(''), 2600);
  }

  function handleAdd(product) {
    cart.addItem(product);
    announceAddedProduct(product);
  }

  const showFloatingCart = cart.count > 0 && !isCartOpen;
  const showFloatingWhatsApp = Boolean(settings.sections?.floatingWhatsAppEnabled) && cart.count === 0 && !isCartOpen;
  const hasFloatingBar = showFloatingCart || showFloatingWhatsApp;
  const openCart = () => {
    setHasOpenedCart(true);
    setIsCartOpen(true);
  };

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <AnnouncementBar />
      <PreviewBanner />
      <SiteHeader currentPage={currentPage} itemCount={cart.count} onOpenCart={openCart} />
      <main id="contenido" tabIndex={-1}>
        {typeof children === 'function'
          ? children({
            products,
            cartQuantities,
            onAdd: handleAdd,
            onQuantityChange: cart.setItemQuantity,
            onOpenCart: openCart,
          })
          : children}
      </main>
      <SiteFooter currentPage={currentPage} currentSpeciesSlug={currentSpeciesSlug} />
      <div className={'live-announcement' + (hasFloatingBar ? ' has-floating-bar' : '')} role="status" aria-live="polite" aria-atomic="true">
        {announcement && <p>{announcement}</p>}
      </div>

      {showFloatingCart && (
        <div className="floating-cart-bar" role="region" aria-label="Resumen rápido de tu pedido" data-nosnippet="">
          <div className="floating-cart-bar__info">
            <span className="floating-cart-bar__count">
              {cart.count} {cart.count === 1 ? 'planta' : 'plantas'} en tu pedido
            </span>
            <strong className="floating-cart-bar__total">{formatPrice(cartTotal)}</strong>
          </div>
          <div className="floating-cart-bar__actions">
            <button
              type="button"
              className="floating-cart-bar__edit"
              onClick={openCart}
              onPointerEnter={prefetchCartDrawer}
              onFocus={prefetchCartDrawer}
            >
              Ver detalle
            </button>
            {hasUnavailableCartItems ? (
              <button
                type="button"
                className="button button--dark floating-cart-bar__cta"
                onClick={openCart}
                onPointerEnter={prefetchCartDrawer}
                onFocus={prefetchCartDrawer}
              >
                Revisar pedido <span aria-hidden="true">→</span>
              </button>
            ) : (
              <a
                className="button button--dark floating-cart-bar__cta floating-cart-bar__wa"
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pedir por WhatsApp <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
      )}

      {showFloatingWhatsApp && (
        <a
          className="floating-whatsapp"
          data-nosnippet=""
          href={createContactUrl(settings.whatsappDefaultMessage, settings)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="floating-whatsapp__dot" aria-hidden="true" />
          <span>{settings.floatingWhatsAppLabel || '¿Dudas? Escribinos'}</span>
          <span className="visually-hidden"> — Consultar por WhatsApp al vivero</span>
          <span aria-hidden="true">↗</span>
        </a>
      )}

      {isAdmin && adminModeEnabled && (
        <Suspense fallback={null}>
          <AdminLiveCustomizer currentPage={currentPage} />
        </Suspense>
      )}

      {hasOpenedCart && (
        <Suspense fallback={null}>
          <CartDrawer
            isOpen={isCartOpen}
            items={cart.items}
            products={products}
            onClose={() => setIsCartOpen(false)}
            onQuantityChange={cart.setItemQuantity}
            onAdd={handleAdd}
            onClear={cart.clearCart}
          />
        </Suspense>
      )}
    </>
  );
}

export default function StoreLayout({ currentPage = 'inicio', currentSpeciesSlug = '', children }) {
  return (
    <AuthProvider>
      <SiteContentProvider>
        <StorefrontShell currentPage={currentPage} currentSpeciesSlug={currentSpeciesSlug}>{children}</StorefrontShell>
      </SiteContentProvider>
    </AuthProvider>
  );
}
