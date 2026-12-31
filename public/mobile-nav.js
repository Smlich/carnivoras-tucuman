const toggleButton = document.querySelector('[data-nav-toggle]');
const navMenu = document.getElementById('main-nav-menu');
const header = toggleButton?.closest('header');

if (toggleButton && navMenu) {
  function setOpen(open) {
    navMenu.classList.toggle('is-open', open);
    toggleButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleButton.setAttribute('aria-label', open ? 'Cerrar menú de secciones' : 'Abrir menú de secciones');
    toggleButton.dataset.open = open ? 'true' : 'false';
  }

  toggleButton.addEventListener('click', () => {
    const isOpen = navMenu.classList.contains('is-open');
    setOpen(!isOpen);
  });

  navMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
      setOpen(false);
      toggleButton.focus();
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (navMenu.classList.contains('is-open') && header && !header.contains(event.target)) {
      setOpen(false);
    }
  });

  const mediaQuery = window.matchMedia('(min-width: 861px)');
  mediaQuery.addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}

(async function hydrateAdminShortcutsWhenAuthenticated() {
  try {
    const response = await fetch('/api/admin/auth/session', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!response.ok) return;
    const payload = await response.json().catch(() => null);
    if (!payload?.data?.authenticated) return;

    if (navMenu && !navMenu.querySelector('.main-nav__admin-mobile')) {
      const mobileAdminLink = document.createElement('a');
      mobileAdminLink.className = 'main-nav__admin-mobile';
      mobileAdminLink.href = '/admin.html';
      mobileAdminLink.textContent = 'Panel Admin';
      const navList = navMenu.querySelector('.main-nav__list');
      if (navList) {
        const li = document.createElement('li');
        li.appendChild(mobileAdminLink);
        navList.appendChild(li);
      } else {
        navMenu.appendChild(mobileAdminLink);
      }
    }

    const headerActions = document.querySelector('.site-header__actions');
    if (headerActions && !headerActions.querySelector('.admin-pill-link')) {
      const adminPill = document.createElement('a');
      adminPill.className = 'admin-pill-link';
      adminPill.href = '/admin.html';
      adminPill.setAttribute('aria-label', 'Abrir panel de administración');
      adminPill.textContent = 'Admin';
      headerActions.insertBefore(adminPill, toggleButton || headerActions.firstChild);
    }

    const footerLinks = document.querySelector('.site-footer__links');
    if (footerLinks && !footerLinks.querySelector('a[href="/admin.html"]')) {
      const footerAdminLink = document.createElement('a');
      footerAdminLink.href = '/admin.html';
      footerAdminLink.textContent = 'Admin';
      if (footerLinks.tagName?.toUpperCase() === 'UL') {
        const li = document.createElement('li');
        li.appendChild(footerAdminLink);
        footerLinks.appendChild(li);
      } else {
        footerLinks.appendChild(footerAdminLink);
      }
    }
  } catch {
    // Silencioso para visitantes sin sesión de administrador.
  }
})();

(function hydrateCartShortcutFromStorage() {
  try {
    const headerActions = document.querySelector('.site-header__actions');
    if (!headerActions || headerActions.querySelector('.cart-trigger')) return;

    const raw = window.localStorage.getItem('carnivoras-tucuman-cart-v3');
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;

    let count = 0;
    for (const value of Object.values(parsed)) {
      if (Number.isInteger(value) && value >= 1) count += Math.min(value, 99);
    }
    if (count <= 0) return;

    const link = document.createElement('a');
    link.className = 'cart-trigger';
    link.href = '/catalogo.html';
    link.setAttribute('aria-label', `Ver mi pedido, ${count} ${count === 1 ? 'producto' : 'productos'}`);

    const svgNs = 'http://www.w3.org/2000/svg';
    const bagIcon = document.createElementNS(svgNs, 'svg');
    bagIcon.setAttribute('viewBox', '0 0 24 24');
    bagIcon.setAttribute('aria-hidden', 'true');
    bagIcon.setAttribute('class', 'bag-icon');

    const bagBody = document.createElementNS(svgNs, 'path');
    bagBody.setAttribute('d', 'M5.5 8.5h13l1 12h-15l1-12Z');
    bagBody.setAttribute('fill', 'none');
    bagBody.setAttribute('stroke', 'currentColor');
    bagBody.setAttribute('stroke-width', '1.7');
    bagBody.setAttribute('stroke-linejoin', 'round');

    const bagHandle = document.createElementNS(svgNs, 'path');
    bagHandle.setAttribute('d', 'M9 9V6a3 3 0 0 1 6 0v3');
    bagHandle.setAttribute('fill', 'none');
    bagHandle.setAttribute('stroke', 'currentColor');
    bagHandle.setAttribute('stroke-width', '1.7');
    bagHandle.setAttribute('stroke-linecap', 'round');

    bagIcon.append(bagBody, bagHandle);

    const labelSpan = document.createElement('span');
    labelSpan.className = 'cart-trigger__label';
    labelSpan.textContent = 'Mi pedido';

    const countSpan = document.createElement('span');
    countSpan.className = 'cart-trigger__count';
    countSpan.textContent = String(count);

    link.append(bagIcon, labelSpan, countSpan);
    headerActions.insertBefore(link, toggleButton || headerActions.firstChild);
  } catch {
    // Sin almacenamiento disponible.
  }
})();

function isSafeUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (!/^https:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function setTextIfPresent(selector, value) {
  if (typeof value !== 'string') return;
  const trimmed = value.trim();
  if (!trimmed) return;
  document.querySelectorAll(selector).forEach((node) => {
    node.textContent = trimmed;
  });
}

document.querySelectorAll('[data-scroll-top]').forEach((button) => {
  button.addEventListener('click', () => {
    const reducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });
});

function loadSharedSiteData() {
  if (!window.__ctSiteDataPromise) {
    window.__ctSiteDataPromise = fetch('/api/site-data', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((response) => (response.ok ? response.json().catch(() => null) : null))
      .catch(() => null);
  }
  return window.__ctSiteDataPromise;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function applyThemeTokens(theme) {
  if (!theme || typeof theme !== 'object') return;
  const root = document.documentElement;
  const tokenMap = [
    ['--bog-abyss', theme.primaryDark],
    ['--bog-canopy', theme.primaryCanopy],
    ['--lime', theme.accentLime],
    ['--lime-deep', theme.accentPrimary],
    ['--crimson', theme.accentCrimson],
    ['--paper', theme.paperBg],
    ['--surface', theme.surfaceBg],
    ['--ink', theme.inkColor],
  ];

  for (const [prop, value] of tokenMap) {
    if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
      root.style.setProperty(prop, value.trim());
    }
  }

  const density = ['compact', 'comfortable', 'spacious'].includes(theme.density)
    ? theme.density
    : 'comfortable';
  const btnRadius = ['pill', 'rounded', 'sharp'].includes(theme.buttonRadius)
    ? theme.buttonRadius
    : 'pill';

  root.style.setProperty('--density', density);
  root.dataset.density = density;
  root.dataset.btnRadius = btnRadius;
}

function applySeasonalState(settings) {
  const root = document.documentElement;
  const SEASONAL_AUTO_END_ISO = '2027-01-08T00:00:00-03:00';
  const rawSeasonal = settings.seasonal && typeof settings.seasonal === 'object' ? settings.seasonal : {};
  const isLegacyUntouchedChristmas = !rawSeasonal.campaignEpoch
    && rawSeasonal.enabled !== false
    && rawSeasonal.themeId === 'christmas'
    && (!rawSeasonal.badge || rawSeasonal.badge === 'Especial Fiestas');
  const seasonal = isLegacyUntouchedChristmas
    ? {
        ...rawSeasonal,
        themeId: 'new-year',
        campaignEpoch: '2027-new-year',
        badge: 'Año Nuevo 2027',
        announcementText: 'Empezá el 2027 cultivando vida real · Retiro sin cargo en San Miguel y envíos por Uber',
      }
    : rawSeasonal;
  const rawEnd = typeof seasonal.autoEndAt === 'string'
    ? seasonal.autoEndAt.trim()
    : (seasonal.autoEndAt === undefined ? SEASONAL_AUTO_END_ISO : '');
  const endMs = rawEnd ? Date.parse(rawEnd) : NaN;
  const isExpired = Boolean(rawEnd && Number.isFinite(endMs) && Date.now() >= endMs);
  const isActive = seasonal.enabled !== false && seasonal.themeId !== 'none' && !isExpired;
  root.dataset.seasonal = isActive ? (seasonal.themeId === 'christmas' ? 'christmas' : 'new-year') : 'off';
  root.dataset.garland = isActive && seasonal.garlandEnabled !== false ? 'on' : 'off';
  root.dataset.holidaySnow = isActive && seasonal.snowEnabled !== false ? 'on' : 'off';

  const showAnnouncementBar = isActive && settings.sections?.showAnnouncementBar !== false;
  document.querySelectorAll('[data-seasonal-bar]').forEach((bar) => {
    bar.hidden = !showAnnouncementBar;
    if (showAnnouncementBar) {
      bar.style.removeProperty('display');
    } else {
      bar.style.display = 'none';
    }
  });

  if (typeof seasonal.badge === 'string' && seasonal.badge.trim()) {
    document.querySelectorAll('[data-seasonal-badge]').forEach((el) => {
      el.textContent = seasonal.badge.trim();
    });
  }

  if (typeof seasonal.announcementText === 'string' && seasonal.announcementText.trim()) {
    const parts = seasonal.announcementText.trim().split(/\s*·\s*/).filter(Boolean);
    if (parts.length > 0) {
      document.querySelectorAll('[data-seasonal-announcement]').forEach((el) => {
        el.textContent = '';
        parts.forEach((part, idx) => {
          if (idx > 0) {
            const sep = document.createElement('span');
            sep.className = 'announcement-bar__sep';
            sep.setAttribute('aria-hidden', 'true');
            sep.textContent = '·';
            el.appendChild(sep);
          }
          const item = document.createElement('span');
          item.className = 'announcement-bar__item';
          item.textContent = part;
          el.appendChild(item);
        });
      });
    }
  }
  if (typeof seasonal.badge === 'string' && seasonal.badge.trim()) {
    setTextIfPresent('[data-seasonal-badge]', seasonal.badge);
  }
}

(function clearExpiredStaticSeasonal() {
  const defaultEndMs = Date.parse('2027-01-08T00:00:00-03:00');
  const current = document.documentElement.dataset.seasonal;
  if (current && current !== 'off' && Number.isFinite(defaultEndMs) && Date.now() >= defaultEndMs) {
    applySeasonalState({
      seasonal: { enabled: false, themeId: 'none' },
      sections: { showAnnouncementBar: false },
    });
  }
})();

(async function hydrateStaticSiteSettings() {
  try {
    const payload = await loadSharedSiteData();
    const settings = payload?.data?.settings;
    if (!settings || typeof settings !== 'object') return;

    applyThemeTokens(settings.theme);
    applySeasonalState(settings);

    const storeName = typeof settings.storeName === 'string' && settings.storeName.trim()
      ? settings.storeName.trim()
      : 'Carnívoras Tucumán';

    const footer = settings.footer && typeof settings.footer === 'object' ? settings.footer : {};
    const footerWaMessage = typeof footer.ctaMessage === 'string' && footer.ctaMessage.trim()
      ? footer.ctaMessage.trim()
      : (typeof settings.whatsappDefaultMessage === 'string' && settings.whatsappDefaultMessage.trim()
        ? settings.whatsappDefaultMessage.trim()
        : '');

    if (settings.whatsappNumber || footerWaMessage) {
      document.querySelectorAll('[data-store-whatsapp]').forEach((anchor) => {
        try {
          const parsed = new URL(anchor.getAttribute('href'), window.location.origin);
          if (settings.whatsappNumber) {
            parsed.pathname = `/${settings.whatsappNumber}`;
          }
          if (anchor.classList.contains('site-footer__wa-btn') && footerWaMessage) {
            parsed.search = `?text=${encodeURIComponent(footerWaMessage)}`;
          }
          anchor.setAttribute('href', parsed.toString());
        } catch {
          // Mantener enlace existente si no es URL válida.
        }
      });
    }

    if (settings.whatsappDisplay) {
      document.querySelectorAll('[data-store-whatsapp-display]').forEach((node) => {
        node.textContent = settings.whatsappDisplay;
      });
    }

    if (settings.instagramUrl || settings.instagramHandle) {
      document.querySelectorAll('[data-store-instagram]').forEach((anchor) => {
        if (isSafeUrl(settings.instagramUrl)) {
          anchor.setAttribute('href', settings.instagramUrl.trim());
        }
        if (typeof settings.instagramHandle === 'string' && settings.instagramHandle.trim()) {
          const handle = settings.instagramHandle.trim();
          const labelNode = anchor.querySelector('[data-store-instagram-label]');
          if (labelNode) {
            labelNode.textContent = handle;
          } else {
            anchor.textContent = handle;
          }
          anchor.setAttribute('aria-label', `Seguir a ${storeName} en Instagram ${handle}`);
        }
      });
    }

    if (isSafeUrl(settings.facebookUrl)) {
      const safeFacebookUrl = settings.facebookUrl.trim();
      document.querySelectorAll('.site-footer__cta-actions').forEach((actions) => {
        if (actions.querySelector('[data-store-facebook]')) return;
        const fbLink = document.createElement('a');
        fbLink.className = 'site-footer__social-btn';
        fbLink.setAttribute('data-store-facebook', '');
        fbLink.setAttribute('href', safeFacebookUrl);
        fbLink.setAttribute('target', '_blank');
        fbLink.setAttribute('rel', 'noopener noreferrer');
        fbLink.setAttribute('aria-label', `Seguir a ${storeName} en Facebook`);
        fbLink.innerHTML = '<svg class="site-footer__btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 8H17V4.5h-2.5A4.5 4.5 0 0 0 10 9v2.5H7.5V15H10v6h3.5v-6H16l.7-3.5h-3.2V9a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /></svg><span>Facebook</span>';
        actions.appendChild(fbLink);
      });
    }

    setTextIfPresent('[data-footer-tagline]', footer.tagline);
    setTextIfPresent('[data-footer-cta-title]', footer.ctaTitle);
    setTextIfPresent('[data-footer-cta-label]', footer.ctaLabel);
    if (typeof footer.speciesLabel === 'string') {
      setTextIfPresent('[data-footer-species-label]', footer.speciesLabel.replace(/:\s*$/, ''));
    }
    setTextIfPresent('[data-footer-bottom-note]', footer.bottomNote);
    setTextIfPresent('[data-footer-dev-role]', footer.developerRole);
    setTextIfPresent('[data-footer-dev-name]', footer.developerName);

    const reviewsHref = isSafeUrl(footer.reviewsUrl)
      ? footer.reviewsUrl.trim()
      : (isSafeUrl(settings.instagramUrl) ? settings.instagramUrl.trim() : '');
    const reviewsLabel = typeof footer.reviewsLabel === 'string' && footer.reviewsLabel.trim()
      ? footer.reviewsLabel.trim()
      : '';
    document.querySelectorAll('[data-footer-reviews]').forEach((anchor) => {
      if (reviewsHref) {
        anchor.setAttribute('href', reviewsHref);
        if (/^https:\/\//i.test(reviewsHref)) {
          anchor.setAttribute('target', '_blank');
          anchor.setAttribute('rel', 'noopener noreferrer');
        } else {
          anchor.removeAttribute('target');
          anchor.removeAttribute('rel');
        }
      }
      if (reviewsLabel) {
        const arrow = anchor.querySelector('span[aria-hidden="true"]') || (() => {
          const span = document.createElement('span');
          span.setAttribute('aria-hidden', 'true');
          span.textContent = '↗';
          return span;
        })();
        anchor.textContent = '';
        anchor.append(document.createTextNode(`${reviewsLabel} `), arrow);
      }
    });

    const devUrlRaw = footer.developerUrl;
    if (typeof devUrlRaw === 'string' && devUrlRaw.trim() === '') {
      document.querySelectorAll('[data-footer-signature]').forEach((signature) => {
        if (signature.tagName?.toUpperCase() !== 'A') return;
        const figure = document.createElement('figure');
        figure.className = 'site-footer__signature site-footer__mark--smlich';
        figure.setAttribute('data-footer-signature', '');

        const emblem = signature.querySelector('.site-footer__signature-emblem');
        const body = signature.querySelector('.site-footer__signature-body');
        if (emblem) figure.appendChild(emblem);
        if (body) {
          if (body.tagName?.toUpperCase() === 'FIGCAPTION') {
            figure.appendChild(body);
          } else {
            const figcaption = document.createElement('figcaption');
            figcaption.className = body.className || 'site-footer__signature-body';
            while (body.firstChild) {
              figcaption.appendChild(body.firstChild);
            }
            figure.appendChild(figcaption);
          }
        }

        signature.replaceWith(figure);
      });
    } else if (isSafeUrl(devUrlRaw)) {
      const safeDeveloperUrl = devUrlRaw.trim();
      const isExternalDev = /^https:\/\//i.test(safeDeveloperUrl);
      document.querySelectorAll('[data-footer-signature]').forEach((signature) => {
        if (signature.tagName?.toUpperCase() === 'A') {
          signature.classList.add('site-footer__signature', 'site-footer__signature--link', 'site-footer__mark--smlich');
          signature.setAttribute('href', safeDeveloperUrl);
          if (isExternalDev) {
            signature.setAttribute('target', '_blank');
            signature.setAttribute('rel', 'noopener noreferrer');
          } else {
            signature.removeAttribute('target');
            signature.removeAttribute('rel');
          }
          if (!signature.querySelector('.site-footer__signature-arrow')) {
            const arrow = document.createElement('span');
            arrow.className = 'site-footer__signature-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '↗';
            signature.appendChild(arrow);
          }
          return;
        }

        const link = document.createElement('a');
        link.className = 'site-footer__signature site-footer__signature--link site-footer__mark--smlich';
        link.setAttribute('data-footer-signature', '');
        link.setAttribute('href', safeDeveloperUrl);
        if (isExternalDev) {
          link.setAttribute('target', '_blank');
          link.setAttribute('rel', 'noopener noreferrer');
        }

        const emblem = signature.querySelector('.site-footer__signature-emblem');
        const body = signature.querySelector('.site-footer__signature-body');
        if (emblem) link.appendChild(emblem);
        if (body) {
          if (body.tagName?.toUpperCase() === 'FIGCAPTION') {
            const bodySpan = document.createElement('span');
            bodySpan.className = body.className || 'site-footer__signature-body';
            while (body.firstChild) {
              bodySpan.appendChild(body.firstChild);
            }
            link.appendChild(bodySpan);
          } else {
            link.appendChild(body);
          }
        }

        const arrow = document.createElement('span');
        arrow.className = 'site-footer__signature-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '↗';
        link.appendChild(arrow);

        signature.replaceWith(link);
      });
    }

    if (settings.sections?.showVisitCounter === false) {
      document.querySelectorAll('[data-visit-counter]').forEach((counter) => {
        counter.hidden = true;
        counter.style.display = 'none';
      });
    }

    if (settings.showPreviewBanner && settings.previewBannerText && !document.querySelector('.preview-banner')) {
      const banner = document.createElement('aside');
      banner.className = 'preview-banner';
      banner.setAttribute('role', 'note');
      banner.textContent = settings.previewBannerText;
      const skipLink = document.body.querySelector('.skip-link');
      if (skipLink) skipLink.after(banner);
      else document.body.prepend(banner);
    }
  } catch {
    // Modo offline o estático.
  }
})();

(function enableSmartPrefetch() {
  try {
    if (navigator.connection?.saveData) return;
    const seen = new Set();
    const maxPrefetches = 6;

    function prefetchAnchor(target) {
      if (seen.size >= maxPrefetches) return;
      const anchor = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const pathname = url.pathname || '/';
      if (pathname === window.location.pathname) return;
      if (pathname === '/admin.html' || pathname === '/admin' || pathname.startsWith('/api/')) return;
      if (pathname !== '/' && !pathname.endsWith('.html')) return;

      const key = `${url.origin}${pathname}`;
      if (seen.has(key)) return;
      seen.add(key);

      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = pathname;
      document.head.appendChild(link);
    }

    document.addEventListener('pointerover', (event) => prefetchAnchor(event.target), { passive: true });
    document.addEventListener('focusin', (event) => prefetchAnchor(event.target), { passive: true });
  } catch {
    // Prefetch opcional no bloqueante.
  }
})();

