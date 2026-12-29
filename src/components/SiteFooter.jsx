import { Fragment } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import { createContactUrl } from '../utils/whatsapp';
import CatalogImage from './CatalogImage';
import HolidayGarland from '../holiday/HolidayGarland';
import HolidayLogoHat from '../holiday/HolidayLogoHat';
import HolidaySnowfall from '../holiday/HolidaySnowfall';
import { isHolidayActive, isNewYearTheme } from '../holiday/holiday-config';

const viveroNavItems = [
  { id: 'inicio', label: 'Inicio', href: '/' },
  { id: 'catalogo', label: 'Catálogo', href: '/catalogo.html' },
  { label: 'Asesor para elegir planta', href: '/catalogo.html#asesor-catalogo' },
  { label: 'Doctor de carnívoras (IA)', href: '/cuidados.html#doctor-ia' },
  { id: 'vivero', label: 'Álbum del vivero', href: '/vivero.html' },
  { id: 'cuidados', label: 'Guía de cuidados', href: '/cuidados.html' },
  { id: 'juegos', label: 'Juegos gratis', href: '/juegos.html' },
  { id: 'contacto', label: 'Contacto', href: '/contacto.html' },
];

const speciesPages = [
  { slug: 'venus-atrapamoscas', label: 'Venus atrapamoscas', href: '/venus-atrapamoscas.html' },
  { slug: 'drosera', label: 'Drosera capensis', href: '/drosera.html' },
  { slug: 'sarracenia', label: 'Sarracenia', href: '/sarracenia.html' },
  { slug: 'nepenthes', label: 'Nepenthes', href: '/nepenthes.html' },
  { slug: 'pinguicula', label: 'Pinguicula', href: '/pinguicula.html' },
];

const legalLinks = [
  { label: 'Términos y entregas', href: '/terminos.html' },
  { label: 'Política de devoluciones', href: '/devoluciones.html' },
  { label: 'Privacidad y datos', href: '/privacidad.html' },
  { label: 'Guía de agua y riego', href: '/cuidados.html#riego' },
];

function getSafeHref(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? trimmed : '';
  } catch {
    return '';
  }
}

function handleScrollTop() {
  if (typeof window === 'undefined') return;
  const reducedMotion = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
}

export default function SiteFooter({ currentPage = '', currentSpeciesSlug = '' }) {
  const { isAdmin } = useAuth();
  const { settings } = useSiteContent();

  const footerCopy = settings.footer || {};
  const navLabels = settings.navLabels || {};
  const storeName = settings.storeName || 'Carnívoras Tucumán';
  const instagramUrl = getSafeHref(settings.instagramUrl);
  const facebookUrl = getSafeHref(settings.facebookUrl);
  const developerUrl = getSafeHref(footerCopy.developerUrl);
  const isExternalDev = /^https:\/\//i.test(developerUrl);
  const developerRole = footerCopy.developerRole || 'Diseño & Ingeniería Web';
  const developerName = footerCopy.developerName || 'SMlich Soluciones IT';
  const whatsappHref = createContactUrl(
    footerCopy.ctaMessage || 'Hola, estuve recorriendo la web de Carnívoras Tucumán y quería asesoramiento para elegir mi primera planta.',
    settings,
  );
  const reviewsHref = getSafeHref(footerCopy.reviewsUrl) || instagramUrl;
  const isExternalReviews = /^https:\/\//i.test(reviewsHref);
  const speciesHeading = (footerCopy.speciesLabel || 'Especies en Tucumán').replace(/:\s*$/, '');
  const priceFreezeActive = settings.priceFreezeEnabled !== false;
  const freezeYearMatch = /^(\d{4})/.exec(String(settings.priceFreezeStartDate || '').trim());
  const freezeStartYear = freezeYearMatch ? freezeYearMatch[1] : '2024';

  return (
    <footer className="site-footer" id="pie-pagina" data-nosnippet="">
      <HolidayGarland variant="footer" />
      <HolidaySnowfall variant="footer" />
      <div className="site-footer__trust">
        <div className="page-shell">
          <ul className="site-footer__trust-list" aria-label="Garantías y respaldo del vivero">
            <li className="site-footer__trust-item">
              <span className="site-footer__trust-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 20V9M12 14c-4.5 0-7-2.6-7-7 4.2 0 7 2.4 7 7Zm0-3c0-4.2 2.8-6.5 7-6.5 0 4.4-2.5 6.5-7 6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <strong>Cultivo propio en Tucumán</strong>
                <span>Fotos reales · Clima 26.8° S</span>
              </div>
            </li>
            <li className="site-footer__trust-item">
              <span className="site-footer__trust-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3 5 6v6c0 4.6 3 7.9 7 9 4-1.1 7-4.4 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="m9.2 12.2 2 2 3.8-4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <strong>Sin cobro en la web</strong>
                <span>Confirmás stock antes de pagar</span>
              </div>
            </li>
            <li className="site-footer__trust-item">
              <span className="site-footer__trust-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 21s6-5.2 6-10.5a6 6 0 1 0-12 0C6 15.8 12 21 12 21Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="12" cy="10.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </span>
              <div>
                <strong>Retiro sin cargo en Tucumán</strong>
                <span>Envíos coordinados por WhatsApp</span>
              </div>
            </li>
            <li className="site-footer__trust-item">
              <span className="site-footer__trust-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M12 7.5V12l3 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                {priceFreezeActive ? (
                  <>
                    <strong>Precios congelados desde {freezeStartYear}</strong>
                    <span>Guía y soporte directo incluidos</span>
                  </>
                ) : (
                  <>
                    <strong>Asesoramiento post-consulta</strong>
                    <span>Te guiamos en tus primeros días</span>
                  </>
                )}
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div className="page-shell site-footer__grid">
        <div className="site-footer__brand-col">
          <a className="footer-brand" href="/">
            <span className="brand__logo-wrap brand__logo-wrap--footer">
              <CatalogImage
                src="/images/catalog/logo-dark.png"
                alt=""
                className="footer-brand__logo"
                width="52"
                height="52"
                sizes="52px"
                loading="lazy"
                decoding="async"
              />
              <HolidayLogoHat size="footer" />
            </span>
            <span>
              {storeName === 'Carnívoras Tucumán' ? (
                <><strong>Carnívoras</strong>{' '}<small>{settings.city}</small></>
              ) : (
                <><strong>{storeName}</strong>{' '}<small>{settings.city}</small></>
              )}
            </span>
            <span className="visually-hidden"> — volver al inicio</span>
          </a>
          <p className="site-footer__line" data-footer-tagline>
            {footerCopy.tagline || 'Todo crece mejor con amor.'}
          </p>
          {isHolidayActive(settings) && (
            <p className="site-footer__holiday-note" data-holiday-only="">
              <span aria-hidden="true">✦</span>{' '}
              {isNewYearTheme(settings)
                ? 'Feliz Año Nuevo 2027 desde Tucumán'
                : 'Felices Fiestas desde Tucumán'}
            </p>
          )}

          <div className="site-footer__cta-box">
            <p className="site-footer__cta-title" data-footer-cta-title>
              {footerCopy.ctaTitle || '¿No sabés con cuál empezar?'}
            </p>
            <div className="site-footer__cta-actions">
              <a
                className="site-footer__wa-btn"
                data-store-whatsapp
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg className="site-footer__btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M20 11.7A8 8 0 0 1 8.2 18.7L4 20l1.3-4.1A8 8 0 1 1 20 11.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.6 1.4c.1.2.1.4-.1.6l-.4.5c-.1.2-.2.3-.1.5.4.8 1.1 1.5 1.9 1.9.2.1.3 0 .5-.1l.5-.4c.2-.2.4-.2.6-.1l1.4.6c.3.1.4.3.4.5v.5c0 .3-.1.6-.4.8-.5.3-1.2.4-2 .2-1.8-.5-3.6-2-4.6-3.7-.7-1.1-.8-2.1-.5-2.7Z" fill="currentColor" />
                </svg>
                <span data-footer-cta-label>{footerCopy.ctaLabel || 'Consultar por WhatsApp'}</span>
                <span aria-hidden="true">↗</span>
              </a>
              {instagramUrl && (
                <a
                  className="site-footer__social-btn"
                  data-store-instagram
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Seguir a ${storeName} en Instagram ${settings.instagramHandle}`}
                >
                  <svg className="site-footer__btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
                    <circle cx="17.5" cy="6.7" r="1" fill="currentColor" />
                  </svg>
                  <span data-store-instagram-label>{settings.instagramHandle}</span>
                </a>
              )}
              {facebookUrl && (
                <a
                  className="site-footer__social-btn"
                  data-store-facebook
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Seguir a ${storeName} en Facebook`}
                >
                  <svg className="site-footer__btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M14 8h2.5V4.5H14c-2.5 0-4 1.6-4 4.2V11H7.5v3.5H10V20h3.5v-5.5h2.6l.4-3.5h-3V8.8c0-.5.2-.8.5-.8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                  <span>Facebook</span>
                </a>
              )}
            </div>
            <p className="site-footer__contact-meta">
              <span>WhatsApp directo:</span>
              <strong data-store-whatsapp-display>{settings.whatsappDisplay}</strong>
            </p>
          </div>
        </div>

        <nav className="site-footer__col" aria-labelledby="footer-nav-vivero">
          <h2 className="site-footer__col-title" id="footer-nav-vivero">Vivero y tienda</h2>
          <ul className="site-footer__links site-footer__col-links">
            {viveroNavItems.map((item, idx) => (
              <Fragment key={item.href}>
                {idx > 0 && ' '}
                <li>
                  <a
                    href={item.href}
                    aria-current={item.id && currentPage === item.id && !currentSpeciesSlug ? 'page' : undefined}
                  >
                    {item.id ? (navLabels[item.id] || item.label) : item.label}
                  </a>
                </li>
              </Fragment>
            ))}
            {isAdmin && (
              <>
                {' '}
                <li><a href="/admin.html">Admin</a></li>
              </>
            )}
          </ul>
        </nav>

        <nav className="site-footer__col site-footer__species-col" aria-labelledby="footer-nav-species">
          <h2 className="site-footer__col-title" id="footer-nav-species" data-footer-species-label>
            {speciesHeading}
          </h2>
          <ul className="site-footer__col-links">
            {speciesPages.map((item, idx) => (
              <Fragment key={item.href}>
                {idx > 0 && ' '}
                <li>
                  <a
                    href={item.href}
                    aria-current={currentSpeciesSlug === item.slug ? 'page' : undefined}
                  >
                    {item.label}
                  </a>
                </li>
              </Fragment>
            ))}
          </ul>
        </nav>

        <nav className="site-footer__col site-footer__legal-col" aria-labelledby="footer-nav-legal">
          <h2 className="site-footer__col-title" id="footer-nav-legal">Compra segura y legal</h2>
          <ul className="site-footer__col-links">
            {legalLinks.map((item, idx) => (
              <Fragment key={item.href}>
                {idx > 0 && ' '}
                <li>
                  <a href={item.href}>
                    {item.label}
                  </a>
                </li>
              </Fragment>
            ))}
            {reviewsHref && (
              <>
                {' '}
                <li>
                  <a
                    data-footer-reviews
                    href={reviewsHref}
                    target={isExternalReviews ? '_blank' : undefined}
                    rel={isExternalReviews ? 'noopener noreferrer' : undefined}
                  >
                    {footerCopy.reviewsLabel || 'Reseñas en Google'} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              </>
            )}
          </ul>
          <p className="site-footer__legal-note">
            Retiro en San Miguel de Tucumán · Envíos en Yerba Buena, Tafí Viejo y Gran Tucumán.
          </p>
        </nav>
      </div>

      <section className="page-shell site-footer__craft" aria-label="Origen argentino y desarrollo web">
        <div className="site-footer__origin-marks">
          <figure className="site-footer__mark">
            <img src="/images/brand/hecho-en-argentina.svg?v=2" alt="" width="44" height="44" loading="lazy" decoding="async" />
            <figcaption><span>Hecho en</span><strong>Argentina</strong></figcaption>
          </figure>
          <figure className="site-footer__mark">
            <img src="/images/brand/codeado-en-argentina.svg?v=2" alt="" width="44" height="44" loading="lazy" decoding="async" />
            <figcaption><span>Codeado en</span><strong>Argentina</strong></figcaption>
          </figure>
        </div>

        {developerUrl ? (
          <a
            className="site-footer__signature site-footer__signature--link site-footer__mark--smlich"
            href={developerUrl}
            target={isExternalDev ? '_blank' : undefined}
            rel={isExternalDev ? 'noopener noreferrer' : undefined}
            data-footer-signature
          >
            <span className="site-footer__signature-emblem" aria-hidden="true">
              <img src="/images/brand/smlich-soluciones.svg?v=2" alt="" width="46" height="46" loading="lazy" decoding="async" />
            </span>
            <span className="site-footer__signature-body">
              <span className="site-footer__signature-kicker" data-footer-dev-role>{developerRole}</span>
              <strong className="site-footer__signature-name" data-footer-dev-name>{developerName}</strong>
            </span>
            <span className="site-footer__signature-arrow" aria-hidden="true">↗</span>
          </a>
        ) : (
          <figure className="site-footer__signature site-footer__mark--smlich" data-footer-signature>
            <span className="site-footer__signature-emblem" aria-hidden="true">
              <img src="/images/brand/smlich-soluciones.svg?v=2" alt="" width="46" height="46" loading="lazy" decoding="async" />
            </span>
            <figcaption className="site-footer__signature-body">
              <span className="site-footer__signature-kicker" data-footer-dev-role>{developerRole}</span>
              <strong className="site-footer__signature-name" data-footer-dev-name>{developerName}</strong>
            </figcaption>
          </figure>
        )}
      </section>

      <div className="page-shell site-footer__bottom">
        <div className="site-footer__meta">
          <span>© {new Date().getFullYear()} {storeName}</span>
          <span className="site-footer__meta-sep" aria-hidden="true">·</span>
          <span data-footer-bottom-note>{footerCopy.bottomNote || 'Fotografías originales de nuestro vivero.'}</span>
        </div>
        <div className="site-footer__bottom-tools">
          {settings.sections?.showVisitCounter !== false && (
            <div className="visit-counter" data-visit-counter data-visit-endpoint="/api/visits" aria-live="polite" aria-atomic="true">
              <span className="visit-counter__plant" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <path d="M15.8 27c1.2-7.7 1-14.8-.2-21.5M15.7 20c-4.6-4.2-8.5-5.3-12.1-4.9 1.3 5.2 5.1 8.2 11.8 8.7M15.7 15.7c3.8-5.2 7.7-7.5 12.1-7.7-1 5.7-4.7 9.2-11.6 11.3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                  <circle cx="4.1" cy="15.1" r="1.8" fill="currentColor" />
                  <circle cx="27.8" cy="7.8" r="1.8" fill="currentColor" />
                  <circle cx="15.6" cy="5.1" r="1.6" fill="currentColor" />
                </svg>
              </span>
              <span className="visit-counter__label">Visitas del vivero</span>
              <strong className="visit-counter__value" data-visit-count suppressHydrationWarning>—</strong>
              <span className="visit-counter__caption" data-visit-caption suppressHydrationWarning>conectando el contador</span>
            </div>
          )}
          <button
            type="button"
            className="site-footer__top-btn"
            data-scroll-top
            aria-label="Volver al inicio de la página"
            onClick={handleScrollTop}
          >
            <span>Subir</span><span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
