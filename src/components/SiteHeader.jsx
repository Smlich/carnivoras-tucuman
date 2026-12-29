import '../mobile-home-nav.css';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import AccountMenu from './AccountMenu';
import CatalogImage from './CatalogImage';
import HolidayGarland from '../holiday/HolidayGarland';
import HolidayLogoHat from '../holiday/HolidayLogoHat';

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
  { id: 'asesor-ia', label: 'Elegir planta IA', href: '/catalogo.html#asesor-catalogo', isTool: true },
  { id: 'doctor-ia', label: 'Doctor IA', href: '/cuidados.html#doctor-ia', isTool: true },
  { id: 'cuidados', label: 'Cuidados', href: '/cuidados.html' },
  { id: 'vivero', label: 'Fotos reales', href: '/vivero.html' },
  { id: 'juegos', label: 'Juegos gratis', href: '/juegos.html' },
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
    <header className="site-header" ref={headerRef} data-nosnippet="">
      <div className="site-header__inner page-shell">
        <a className="brand" href="/">
          <span className="brand__logo-wrap">
            <CatalogImage src="/images/catalog/logo-light.png" alt="" className="brand__logo" width="48" height="48" sizes="48px" decoding="async" />
            <HolidayLogoHat size="header" />
          </span>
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
          <span className="visually-hidden"> — inicio</span>
        </a>

        <nav
          id="main-nav-menu"
          className={'main-nav' + (isMenuOpen ? ' is-open' : '')}
          aria-label="Navegación principal"
        >
          <ul className="main-nav__list">
            {dynamicNavLinks.map((link, idx) => (
              <Fragment key={link.id}>
                {idx > 0 && ' '}
                <li>
                  <a
                    href={link.href}
                    aria-current={currentPage === link.id ? 'page' : undefined}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.label}
                  </a>
                </li>
              </Fragment>
            ))}
            {isAdmin && (
              <>
                {' '}
                <li>
                  <a
                    className="main-nav__admin-mobile"
                    href="/admin.html"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Panel Admin
                  </a>
                </li>
              </>
            )}
          </ul>
          <div className="main-nav__tools" role="group" aria-label="Funciones principales y diferenciadoras">
            <p className="main-nav__tools-title">Funciones rápidas del vivero</p>
            <div className="main-nav__tools-grid">
              <a className="main-nav__tool-link" href="/catalogo.html?categoria=combos" onClick={() => setIsMenuOpen(false)}>
                <strong>Combos para empezar</strong>{' '}
                <span>3 plantas aclimatadas · Mejor valor</span>
              </a>{' '}
              <a className="main-nav__tool-link" href="/catalogo.html#asesor-catalogo" onClick={() => setIsMenuOpen(false)}>
                <strong>Asesor para elegir planta (IA)</strong>{' '}
                <span>Recomendación según tu sol y presupuesto</span>
              </a>{' '}
              <a className="main-nav__tool-link" href="/cuidados.html#doctor-ia" onClick={() => setIsMenuOpen(false)}>
                <strong>Doctor de carnívoras (IA + foto)</strong>{' '}
                <span>Diagnóstico paso a paso 24/7</span>
              </a>
            </div>
          </div>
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
        <ul className="page-shell mobile-quick-nav__inner">
          {quickNavLinks.map((item, idx) => (
            <Fragment key={item.id}>
              {idx > 0 && ' '}
              <li className="mobile-quick-nav__item">
                <a
                  className={'mobile-quick-nav__pill' + (item.isCta ? ' mobile-quick-nav__cta' : item.isTool ? ' mobile-quick-nav__pill--tool' : '')}
                  href={item.href}
                  aria-current={!item.isTool && currentPage === item.id ? 'page' : undefined}
                >
                  {item.label}
                </a>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>
      <HolidayGarland variant="header" />
    </header>
  );
}
