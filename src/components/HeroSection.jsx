import { useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { defaultSiteSettings } from '../data/site-defaults';
import { formatFreezeUnit, getPriceFreezeDuration } from '../utils/price-freeze-duration';
import HolidaySnowfall from '../holiday/HolidaySnowfall';
import HolidayHeroDecor, { HolidayPriceHat } from '../holiday/HolidayHeroDecor';

const DEFAULT_HERO_IMAGE = '/images/gallery/jarro-con-gotas.jpeg';

export default function HeroSection() {
  const { settings } = useSiteContent();
  const [isLatInfoOpen, setIsLatInfoOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const latWrapRef = useRef(null);
  const helpButtonRef = useRef(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!isLatInfoOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsLatInfoOpen(false);
        helpButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      if (latWrapRef.current && !latWrapRef.current.contains(event.target)) {
        setIsLatInfoOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isLatInfoOpen]);

  const freezeDuration = getPriceFreezeDuration(now, settings.priceFreezeStartDate);
  const yearsLabel = formatFreezeUnit(freezeDuration.years, 'año', 'años');
  const monthsLabel = formatFreezeUnit(freezeDuration.months, 'mes', 'meses');
  const daysLabel = formatFreezeUnit(freezeDuration.days, 'día', 'días');
  const freezeSummary = `${freezeDuration.years} ${yearsLabel}, ${freezeDuration.months} ${monthsLabel} y ${freezeDuration.days} ${daysLabel} sin subir precios`;

  const heroImage = settings.heroImage || DEFAULT_HERO_IMAGE;
  const isDefaultHeroImage = heroImage === DEFAULT_HERO_IMAGE;
  const galleryMatch = /^\/images\/gallery\/([^/]+)\.jpe?g$/i.exec(heroImage);
  const heroSizes = '(max-width: 640px) 240px, (max-width: 860px) 412px, 448px';
  const heroWebpSrcSet = galleryMatch
    ? [360, 480, 680, 960]
        .map((width) => `/images/gallery/optimized/${galleryMatch[1]}-${width}w.webp ${width}w`)
        .join(', ')
    : undefined;
  const heroSrcSet = galleryMatch
    ? `/images/gallery/optimized/${galleryMatch[1]}-480w.jpg 480w, ${heroImage} 960w`
    : undefined;
  const heroSrc = isDefaultHeroImage
    ? '/images/gallery/optimized/jarro-con-gotas-480w.jpg'
    : heroImage;

  const heroEyebrow = settings.heroEyebrow || defaultSiteSettings.heroEyebrow;
  const heroLatInfoTitle = settings.heroLatInfoTitle || defaultSiteSettings.heroLatInfoTitle;
  const heroLatInfoText = settings.heroLatInfoText || defaultSiteSettings.heroLatInfoText;
  const heroTitlePrefix = settings.heroTitlePrefix ?? defaultSiteSettings.heroTitlePrefix;
  const heroTitleEmphasis = settings.heroTitleEmphasis ?? defaultSiteSettings.heroTitleEmphasis;
  const heroTitleSuffix = settings.heroTitleSuffix ?? defaultSiteSettings.heroTitleSuffix;
  const heroLead = settings.heroLead || defaultSiteSettings.heroLead;
  const priceFreezeTag = settings.priceFreezeTag || defaultSiteSettings.priceFreezeTag;
  const priceFreezeLabel = settings.priceFreezeLabel || defaultSiteSettings.priceFreezeLabel;
  const heroPrimaryCtaLabel = settings.heroPrimaryCtaLabel || defaultSiteSettings.heroPrimaryCtaLabel;
  const heroSecondaryCtaLabel = settings.heroSecondaryCtaLabel || defaultSiteSettings.heroSecondaryCtaLabel;
  const heroProofTitle = settings.heroProofTitle || defaultSiteSettings.heroProofTitle;
  const heroProofSubtitle = settings.heroProofSubtitle || defaultSiteSettings.heroProofSubtitle;
  return (
    <section className="hero-stage" id="inicio" aria-labelledby="hero-title">
      <div className="hero-stage__grid" aria-hidden="true" />
      <HolidaySnowfall variant="hero" />
      <HolidayHeroDecor />
      <div className="hero page-shell">
        <div className="hero__copy">
          <div className="hero__eyebrow-wrap" ref={latWrapRef}>
            <p className="eyebrow eyebrow--light">
              <span className="eyebrow__line" /> {heroEyebrow}
            </p>
            <button
              ref={helpButtonRef}
              type="button"
              className="eyebrow__help"
              data-nosnippet=""
              aria-label={heroLatInfoTitle}
              aria-expanded={isLatInfoOpen}
              aria-controls="lat-info-popover"
              onClick={() => setIsLatInfoOpen((open) => !open)}
            >
              ?
            </button>
            {isLatInfoOpen && (
              <div className="eyebrow-popover" id="lat-info-popover" role="region" aria-label="Información sobre latitud" data-nosnippet="">
                <strong>{heroLatInfoTitle}</strong>
                <p>{heroLatInfoText}</p>
              </div>
            )}
          </div>

          <h1 id="hero-title">
            {String(heroTitlePrefix || '').trimEnd()} <em>{String(heroTitleEmphasis || '').trim()}</em> {String(heroTitleSuffix || '').trimStart()}
          </h1>
          <p className="hero__lead">{heroLead}</p>

          {settings.priceFreezeEnabled && (
            <div className="price-freeze" aria-live="polite" data-nosnippet="">
              <HolidayPriceHat />
              <div className="price-freeze__header">
                <span className="price-freeze__tag">{priceFreezeTag}</span>
                <span className="price-freeze__since">{priceFreezeLabel}</span>
              </div>
              <div className="price-freeze__counters" role="group" aria-label={freezeSummary} suppressHydrationWarning>
                <div className="price-freeze__unit">
                  <strong data-freeze-years suppressHydrationWarning>{String(freezeDuration.years).padStart(2, '0')}</strong>
                  <span>{yearsLabel}</span>
                </div>
                <div className="price-freeze__unit">
                  <strong data-freeze-months suppressHydrationWarning>{String(freezeDuration.months).padStart(2, '0')}</strong>
                  <span>{monthsLabel}</span>
                </div>
                <div className="price-freeze__unit">
                  <strong data-freeze-days suppressHydrationWarning>{String(freezeDuration.days).padStart(2, '0')}</strong>
                  <span>{daysLabel}</span>
                </div>
              </div>
            </div>
          )}

          <div className="hero__actions">
            <a className="button button--dark" href="/catalogo.html">
              {heroPrimaryCtaLabel} <span aria-hidden="true">↗</span>
            </a>{' '}
            <a className="button button--outline-light" href="/cuidados.html">
              {heroSecondaryCtaLabel} <span aria-hidden="true">→</span>
            </a>
          </div>

          <div className="hero__tool-shortcuts" aria-label="Asistentes interactivos del vivero" data-nosnippet="">
            <span className="hero__tool-shortcuts-label">Herramientas 24/7:</span>{' '}
            <a className="hero__tool-chip" href="/catalogo.html#asesor-catalogo">
              Elegir planta según mi luz (IA) <span aria-hidden="true">→</span>
            </a>{' '}
            <a className="hero__tool-chip" href="/cuidados.html#doctor-ia">
              Doctor de carnívoras (foto/síntomas) <span aria-hidden="true">→</span>
            </a>
          </div>

          <ul className="hero__micro-trust" aria-label="Ventajas principales" data-nosnippet="">
            <li><span aria-hidden="true">★</span> 5,0 en Google Maps</li>{' '}
            <li>Retiro sin cargo en San Miguel · Envíos Uber</li>{' '}
            <li>Pagás recién al coordinar</li>
          </ul>

          {settings.sections?.showHeroProof !== false
            && Boolean(typeof settings.heroProofTitle === 'string' && settings.heroProofTitle.trim())
            && settings.heroProofTitle !== defaultSiteSettings.heroProofTitle && (
            <div className="hero__proof">
              <span className="hero__proof-tag">{settings.heroProofTag || 'TUC'}</span>
              <div>
                <strong>{heroProofTitle}</strong>
                <span>{heroProofSubtitle}</span>
              </div>
            </div>
          )}
        </div>

        <div className="hero__visual">
          <figure className="hero__plate">
            <div className="hero__photo-frame">
              <picture className="hero__picture">
                {heroWebpSrcSet && (
                  <source type="image/webp" srcSet={heroWebpSrcSet} sizes={heroSizes} />
                )}
                <img
                  className="hero__photo"
                  src={heroSrc}
                  srcSet={heroSrcSet}
                  sizes={heroSizes}
                  alt={settings.heroImageAlt || 'Trampa verde lima de Nepenthes cubierta de gotas de agua en el vivero.'}
                  width="960"
                  height="1280"
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
            </div>
            <figcaption className="hero__plate-caption">
              <span>{settings.heroPlateCode || 'LÁMINA 01 · YUNGAS 26°48′S'}</span>
              <em>{settings.heroPlateCaption || 'Nepenthes · Vivero Tucumán'}</em>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
