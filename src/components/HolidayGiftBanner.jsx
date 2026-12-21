import { useSiteContent } from '../context/SiteContentContext';
import { createContactUrl } from '../utils/whatsapp';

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

function HolidayEmblem() {
  return (
    <svg viewBox="0 0 180 140" fill="none" aria-hidden="true">
      <circle cx="90" cy="70" r="56" stroke="#e6bc53" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="3 5" />
      <circle cx="90" cy="70" r="42" fill="#0d3524" fillOpacity="0.72" stroke="#e6bc53" strokeOpacity="0.45" strokeWidth="1.2" />

      {/* Hojas de acebo / roseta inferior */}
      <path
        d="M88 86C67 84 49 71 39 54c11-2 22 0 29-7 5 9 13 17 22 25-1 5-1 10-2 14Z"
        fill="#1e6b3d"
        stroke="#7bc986"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M92 86c21-2 39-15 49-32-11-2-22 0-29-7-5 9-13 17-22 25 1 5 1 10 2 14Z"
        fill="#195c34"
        stroke="#7bc986"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M87 82C69 75 55 66 44 56M93 82c18-7 32-16 43-26" stroke="#c5f542" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />

      {/* Hojas de roseta Dionaea */}
      <path
        d="M90 88C75 68 62 56 54 34c16 6 29 20 36 39V88Z"
        fill="#2c844a"
        stroke="#c5f542"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M90 88c15-20 28-32 36-54-16 6-29 20-36 39V88Z"
        fill="#236d3c"
        stroke="#c5f542"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Trampa central Dionaea estilizada */}
      <path
        d="M66 56c3-14 14-24 24-24s21 10 24 24c-6 10-15 16-24 16s-18-6-24-16Z"
        fill="#8f1d2c"
        stroke="#f3cb68"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M66 56c10-6 38-6 48 0-8 10-16 15-24 15S74 66 66 56Z"
        fill="#c92a2a"
        fillOpacity="0.88"
      />
      {/* Cilios / dientes botánicos */}
      <path
        d="M72 47l-4-6M79 42l-2-7M86 39v-7M94 39v-7M101 42l2-7M108 47l4-6"
        stroke="#e6bc53"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Tallo y base */}
      <path
        d="M90 86v18M76 102c5 2 10 3 14 3s9-1 14-3"
        stroke="#e6bc53"
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Bayas de acebo */}
      <circle cx="90" cy="84" r="5.4" fill="#c92a2a" stroke="#f6d889" strokeWidth="1" />
      <circle cx="81" cy="89" r="4.6" fill="#a82028" stroke="#f6d889" strokeOpacity="0.7" strokeWidth="0.9" />
      <circle cx="99" cy="89" r="4.6" fill="#df3d38" stroke="#f6d889" strokeOpacity="0.7" strokeWidth="0.9" />
      <circle cx="88.5" cy="82.2" r="1.4" fill="#ffd9d4" fillOpacity="0.75" />

      {/* Gotas doradas de rocío Drosera */}
      <path
        d="M52 72 34 65M128 72l18-7M61 36 47 26M119 36l14-10M90 28V16"
        stroke="#e6bc53"
        strokeOpacity="0.55"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="32" cy="64" r="3.4" fill="#f3cb68" />
      <circle cx="148" cy="64" r="3.4" fill="#f3cb68" />
      <circle cx="45" cy="25" r="2.8" fill="#f6d889" />
      <circle cx="135" cy="25" r="2.8" fill="#f6d889" />
      <circle cx="90" cy="14" r="3.1" fill="#f6d889" />
      <circle cx="56" cy="94" r="2.1" fill="#f3cb68" fillOpacity="0.85" />
      <circle cx="124" cy="94" r="2.1" fill="#f3cb68" fillOpacity="0.85" />
      <circle cx="90" cy="116" r="2.2" fill="#e6bc53" fillOpacity="0.7" />
    </svg>
  );
}

export default function HolidayGiftBanner({
  variant = 'full',
  headingId = 'holiday-gift-title',
  onSelectCombos,
}) {
  const { settings } = useSiteContent();
  const seasonal = settings.seasonal || {};
  if (seasonal.enabled === false || seasonal.themeId === 'none') {
    return null;
  }

  const isCompact = variant === 'compact';
  const eyebrow = seasonal.eyebrow || 'Especial Fiestas · Tucumán';
  const titlePrefix = seasonal.titlePrefix || 'Regalá una planta carnívora';
  const titleEmphasis = seasonal.titleEmphasis || 'viva y real.';
  const lead = seasonal.lead
    || 'Una idea original para Navidad y Reyes: ejemplares aclimatados en Tucumán, guía ilustrada incluida y entrega coordinada por WhatsApp.';
  const primaryLabel = seasonal.primaryCtaLabel || 'Ver combos para regalar';
  const primaryHref = getSafeHref(seasonal.primaryCtaHref, '/catalogo.html?categoria=combos');
  const isExternalPrimary = /^https:\/\//i.test(primaryHref);
  const secondaryLabel = seasonal.secondaryCtaLabel || 'Consultar regalo por WhatsApp';
  const whatsappGiftUrl = createContactUrl(
    seasonal.whatsappGiftMessage || 'Hola, quiero consultar opciones de plantas carnívoras para regalar en estas Fiestas.',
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
      aria-labelledby={headingId}
    >
      <div className="page-shell">
        <div className="holiday-banner__card">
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
                  <strong>Presentación lista para regalar</strong>
                </li>
                <li className="holiday-banner__pillar">
                  <strong>Guía botánica incluida</strong>
                </li>
                <li className="holiday-banner__pillar">
                  <strong>Retiro sin cargo o Uber</strong>
                </li>
              </ul>
            )}

            <p className="holiday-banner__delivery">{deliveryNote}</p>
          </div>

          <div className="holiday-banner__side">
            <div className="holiday-banner__emblem" aria-hidden="true">
              <HolidayEmblem />
            </div>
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
