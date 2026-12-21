import '../mobile-home-nav.css';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import AccountMenu from './AccountMenu';
import CatalogImage from './CatalogImage';

const navLinks = [
  { id: 'inicio', label: 'Inicio', href: '/' },
  { id: 'catalogo', label: 'Catálogo', href: '/catalogo.html' },
  { id: 'vivero', label: 'Vivero', href: '/vivero.html' },
  { id: 'cuidados', label: 'Cuidados', href: '/cuidados.html' },
  { id: 'juegos', label: 'Juegos', href: '/juegos.html' },
  { id: 'contacto', label: 'Contacto', href: '/contacto.html' },
];

const quickNavLinks = [
  { id: 'catalogo', label: 'Ver catálogo →', href: '/catalogo.html', isCta: true },
  { id: 'cuidados', label: 'Cuidados', href: '/cuidados.html' },
  { id: 'vivero', label: 'Fotos reales', href: '/vivero.html' },
  { id: 'contacto', label: 'Contacto', href: '/contacto.html' },
];

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="bag-icon">
      <path d="M5.5 8.5h13l1 12h-15l1-12Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon({ isOpen }) {
  if (isOpen) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-toggle__icon">
        <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-toggle__icon">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function SiteHeader({ currentPage = 'inicio', itemCount, onOpenCart }) {
  const { isAdmin, hasAdminAccess, adminModeEnabled, toggleAdminMode } = useAuth();
  const { settings } = useSiteContent();
  const navLabels = settings.navLabels || {};
  const dynamicNavLinks = navLinks.map((link) => ({
    ...link,
    label: navLabels[link.id] || link.label,
  }));
  const seasonal = settings.seasonal || {};
  const isHoliday = seasonal.enabled !== false && seasonal.themeId !== 'none';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleButtonRef = useRef(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 861px)');
    function handleBreakpointChange(event) {
      if (event.matches) setIsMenuOpen(false);
    }
    mediaQuery.addEventListener('change', handleBreakpointChange);
    return () => mediaQuery.removeEventListener('change', handleBreakpointChange);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="site-header__inner page-shell">
        <a className="brand" href="/">
          <CatalogImage src="/images/catalog/logo-light.png" alt="" className="brand__logo" width="48" height="48" sizes="48px" decoding="async" />
          <span className="brand__text">
            {settings.storeName === 'Carnívoras Tucumán' ? (
              <>
                <strong>Carnívoras</strong>{' '}
                <span>{settings.brandSubtitle || 'Tucumán'}</span>
              </>
            ) : (
              <>
                <strong>{settings.storeName}</strong>{' '}
                <span>{settings.brandSubtitle || settings.city}</span>
              </>
            )}
          </span>
          {isHoliday && (
            <span className="brand__seasonal-badge" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none">
                <path d="M8 2.2c1.6 1.8 3.9 2.6 5.5 2.4-.3 2.1-1.6 3.9-3.6 4.7.9 1.3 1.2 2.9.8 4.4-1.6-.6-2.7-1.6-2.7-3.1 0 1.5-1.1 2.5-2.7 3.1-.4-1.5-.1-3.1.8-4.4-2-.8-3.3-2.6-3.6-4.7 1.6.2 3.9-.6 5.5-2.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                <circle cx="8" cy="9.2" r="1.5" fill="currentColor" />
              </svg>
              <span className="brand__seasonal-text">{seasonal.badge || 'Fiestas'}</span>
            </span>
          )}
          <span className="visually-hidden"> — inicio</span>
        </a>

        <nav
          id="main-nav-menu"
          className={'main-nav' + (isMenuOpen ? ' is-open' : '')}
          aria-label="Navegación principal"
        >
          {dynamicNavLinks.map((link) => (
            <a
              key={link.id}
              href={link.href}
              aria-current={currentPage === link.id ? 'page' : undefined}
              onClick={() => setIsMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          {isAdmin && (
            <a
              className="main-nav__admin-mobile"
              href="/admin.html"
              onClick={() => setIsMenuOpen(false)}
            >
              Panel Admin
            </a>
          )}
          {hasAdminAccess && (
            <button
              type="button"
              className={'main-nav__admin-toggle' + (adminModeEnabled ? ' is-on' : ' is-off')}
              role="switch"
              aria-checked={adminModeEnabled}
              onClick={toggleAdminMode}
            >
              <span>Modo Admin: {adminModeEnabled ? 'ON' : 'OFF'}</span>
            </button>
          )}
        </nav>

        <div className="site-header__actions">
          {hasAdminAccess && (
            <button
              type="button"
              className={'admin-mode-toggle' + (adminModeEnabled ? ' is-on' : ' is-off')}
              role="switch"
              aria-checked={adminModeEnabled}
              aria-label={adminModeEnabled ? 'Desactivar modo administrador' : 'Activar modo administrador'}
              title={adminModeEnabled ? 'Modo Admin activo (clic para desactivar)' : 'Modo Admin desactivado (clic para activar)'}
              onClick={toggleAdminMode}
            >
              <span className="admin-mode-toggle__dot" aria-hidden="true" />
              <span>{adminModeEnabled ? 'Admin ON' : 'Admin OFF'}</span>
            </button>
          )}
          {isAdmin && (
            <a className="admin-pill-link" href="/admin.html" aria-label="Abrir panel de administración">
              Admin
            </a>
          )}
          <AccountMenu />
          <button className="cart-trigger" type="button" onClick={onOpenCart} aria-label={'Abrir pedido, ' + itemCount + (itemCount === 1 ? ' producto' : ' productos')}>
            <BagIcon />
            <span className="cart-trigger__label">Mi pedido</span>
            <span className="cart-trigger__count" aria-live="polite">{itemCount}</span>
          </button>
          <button
            ref={toggleButtonRef}
            className="nav-toggle"
            type="button"
            aria-expanded={isMenuOpen}
            aria-controls="main-nav-menu"
            aria-label={isMenuOpen ? 'Cerrar menú de secciones' : 'Abrir menú de secciones'}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <MenuIcon isOpen={isMenuOpen} />
          </button>
        </div>
      </div>

      <nav className="mobile-quick-nav" aria-label="Acceso rápido móvil">
        <div className="page-shell mobile-quick-nav__inner">
          {quickNavLinks.map((item) => (
            <a
              key={item.id}
              className={'mobile-quick-nav__pill' + (item.isCta ? ' mobile-quick-nav__cta' : '')}
              href={item.href}
              aria-current={currentPage === item.id ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
      {isHoliday && seasonal.garlandEnabled !== false && (
        <div className="holiday-garland" aria-hidden="true" />
      )}
    </header>
  );
}
