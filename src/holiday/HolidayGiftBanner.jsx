import { useSiteContent } from '../context/SiteContentContext';
import { createContactUrl } from '../utils/whatsapp';
import { isHolidayActive, isNewYearTheme } from './holiday-config.js';

function getSafeHref(value, fallback) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

export default function HolidayGiftBanner({
  variant = 'full',
  headingId = 'holiday-gift-title',
  onSelectCombos,
}) {
  const { settings } = useSiteContent();
  if (!isHolidayActive(settings)) {
    return null;
  }

  const isNewYear = isNewYearTheme(settings);
  const seasonal = settings.seasonal || {};
  const isCompact = variant === 'compact';
  const eyebrow = seasonal.eyebrow || (isNewYear ? 'Temporada 2027 · Vivero en Tucumán' : 'Especial Fiestas · Tucumán');
  const titlePrefix = seasonal.titlePrefix || (isNewYear ? 'Empezá el 2027 con una carnívora' : 'Regalá una planta carnívora');
  const titleEmphasis = seasonal.titleEmphasis || 'viva y real.';
  const lead = seasonal.lead || (
    isCompact
      ? 'Ejemplares aclimatados en Tucumán con guía ilustrada incluida, ideales para renovar tu espacio o regalar.'
      : isNewYear
        ? 'Renová tu escritorio, balcón o patio este Año Nuevo (o sorprendé en Reyes): ejemplares aclimatados en Tucumán, guía ilustrada incluida y atención directa por WhatsApp.'
        : 'Una idea original para Navidad y Reyes: ejemplares aclimatados en Tucumán, guía ilustrada incluida y entrega coordinada por WhatsApp.'
  );
  const primaryLabel = seasonal.primaryCtaLabel || (isNewYear ? 'Ver combos para empezar 2027' : 'Ver combos para regalar');
  const primaryHref = getSafeHref(seasonal.primaryCtaHref, '/catalogo.html?categoria=combos');
  const isExternalPrimary = /^https:\/\//i.test(primaryHref);
  const secondaryLabel = seasonal.secondaryCtaLabel || (isNewYear ? 'Consultar por WhatsApp' : 'Consultar regalo por WhatsApp');
  const whatsappGiftUrl = createContactUrl(
    seasonal.whatsappGiftMessage || (
      isNewYear
        ? 'Hola, quiero consultar opciones de plantas carnívoras para empezar el 2027 o regalar en Reyes.'
        : 'Hola, quiero consultar opciones de plantas carnívoras para regalar en estas Fiestas.'
    ),
    settings,
  );
  const deliveryNote = seasonal.deliveryNote
    || 'Retiro sin cargo en Asunción 1474 (San Miguel de Tucumán) y envíos por Uber en Gran Tucumán.';

  function handlePrimaryClick(event) {
    if (typeof onSelectCombos === 'function' && /categoria=combos/i.test(primaryHref)) {
      event.preventDefault();
      onSelectCombos();
    }
  }

  return (
    <section
      className={'holiday-banner' + (isCompact ? ' holiday-banner--compact' : '')}
      data-holiday-only=""
      aria-labelledby={headingId}
    >
      <div className="page-shell">
        <div className="holiday-banner__card">
          {isNewYear ? (
            <div className="holiday-banner__ny-emblem" data-holiday-only="" aria-hidden="true">
              <svg viewBox="0 0 112 44" fill="none">
                <path d="M12 22 L15 13 L18 22 L27 25 L18 28 L15 37 L12 28 L3 25 Z" fill="currentColor" opacity="0.88" />
                <text
                  x="34"
                  y="29"
                  fill="currentColor"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="18"
                  fontWeight="700"
                  letterSpacing="0.12em"
                >
                  2027
                </text>
              </svg>
            </div>
          ) : (
            <picture className="holiday-banner__holly" data-holiday-only="" aria-hidden="true">
              <source type="image/webp" srcSet="/images/holiday/holly-corner.webp" />
              <img
                src="/images/holiday/holly-corner.png"
                alt=""
                width="140"
                height="138"
                loading="lazy"
                decoding="async"
              />
            </picture>
          )}
          <div className="holiday-banner__copy">
            <p className="holiday-banner__eyebrow">
              <svg className="holiday-banner__eyebrow-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 1.2 9.7 6.3 14.8 8 9.7 9.7 8 14.8 6.3 9.7 1.2 8 6.3 6.3 8 1.2Z" fill="currentColor" />
              </svg>
              <span>{eyebrow}</span>
            </p>
            <h2 id={headingId} className="holiday-banner__title">
              {titlePrefix} <em>{titleEmphasis}</em>
            </h2>
            <p className="holiday-banner__lead">{lead}</p>

            {!isCompact && (
              <ul className="holiday-banner__pillars">
                <li className="holiday-banner__pillar">
                  <strong>{isNewYear ? 'Aclimatadas al verano tucumano' : 'Presentación lista para regalar'}</strong>
                </li>
                <li className="holiday-banner__pillar">
                  <strong>{isNewYear ? 'Guía botánica paso a paso' : 'Guía botánica incluida'}</strong>
                </li>
                <li className="holiday-banner__pillar">
                  <strong>Retiro sin cargo o Uber</strong>
                </li>
              </ul>
            )}

            {!isCompact && <p className="holiday-banner__delivery">{deliveryNote}</p>}
          </div>

          <div className="holiday-banner__side">
            {isCompact ? (
              <div className="holiday-banner__visual holiday-banner__visual--compact">
                {isNewYear ? (
                  <picture>
                    <source
                      type="image/webp"
                      srcSet="/images/holiday/ano-nuevo-regalo-360w.webp 360w, /images/holiday/ano-nuevo-regalo-480w.webp 480w"
                      sizes="(max-width: 767px) 112px, 148px"
                    />
                    <img
                      src="/images/holiday/ano-nuevo-regalo-480w.jpg"
                      alt="Presentación de regalo botánico con cinta dorada champán junto a planta carnívora Drosera"
                      width="480"
                      height="480"
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                ) : (
                  <picture>
                    <source
                      type="image/webp"
                      srcSet="/images/holiday/navidad-regalo-ornamentos-360w.webp 360w, /images/holiday/navidad-regalo-ornamentos-480w.webp 480w"
                      sizes="(max-width: 767px) 112px, 148px"
                    />
                    <img
                      src="/images/holiday/navidad-regalo-ornamentos-480w.jpg"
                      alt="Caja de regalo navideña con adornos rojos y dorados y ramas de pino"
                      width="480"
                      height="480"
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                )}
              </div>
            ) : (
              <div className="holiday-banner__visual-wrap">
                <figure className="holiday-banner__visual">
                  {isNewYear ? (
                    <picture>
                      <source
                        type="image/webp"
                        srcSet="/images/holiday/ano-nuevo-venus-480w.webp 480w, /images/holiday/ano-nuevo-venus-720w.webp 720w"
                        sizes="(max-width: 1023px) calc(100vw - 68px), 340px"
                      />
                      <img
                        src="/images/holiday/ano-nuevo-venus-720w.jpg"
                        alt="Venus atrapamoscas viva en maceta cerámica oscura con cinta dorada champán y etiqueta 2027"
                        width="720"
                        height="540"
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                  ) : (
                    <picture>
                      <source
                        type="image/webp"
                        srcSet="/images/holiday/navidad-venus-regalo-480w.webp 480w, /images/holiday/navidad-venus-regalo-720w.webp 720w"
                        sizes="(max-width: 1023px) calc(100vw - 68px), 340px"
                      />
                      <img
                        src="/images/holiday/navidad-venus-regalo-720w.jpg"
                        alt="Venus atrapamoscas en maceta verde con moño rojo, gorro de Navidad y adornos navideños"
                        width="720"
                        height="540"
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                  )}
                </figure>
              </div>
            )}
            <div className="holiday-banner__actions">
              <a
                className="holiday-banner__btn holiday-banner__btn--primary"
                href={primaryHref}
                target={isExternalPrimary ? '_blank' : undefined}
                rel={isExternalPrimary ? 'noopener noreferrer' : undefined}
                onClick={handlePrimaryClick}
              >
                <span>{primaryLabel}</span>
                <span aria-hidden="true">{isExternalPrimary ? '↗' : '→'}</span>
              </a>
              <a
                className="holiday-banner__btn holiday-banner__btn--secondary"
                href={whatsappGiftUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{secondaryLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
