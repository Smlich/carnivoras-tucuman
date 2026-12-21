const DEFAULT_REVIEW_URL = 'https://g.page/r/CfQddowOHthdEBM/review';
const DEFAULT_MAPS_URL = 'https://www.google.com/maps/place/Carn%C3%ADvoras+Tucum%C3%A1n/@-26.807146,-65.220969,17z/data=!4m8!3m7!1s0x94225d002ef550ab:0x5dd81e0e8c761df4!8m2!3d-26.807146!4d-65.2183941!9m1!1b1!16s%2Fg%2F11zy2qbc1d';

function getSafeHttpsUrl(value, fallback) {
  const raw = String(value || '').trim();
  if (/^https:\/\//i.test(raw)) return raw;
  return fallback;
}

function getAuthorInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function StarRow({ count = 5, label }) {
  const clamped = Math.max(1, Math.min(5, Math.round(Number(count) || 5)));
  return (
    <span className="google-reviews__stars" role="img" aria-label={label || `${clamped} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <svg
          key={index}
          viewBox="0 0 20 20"
          width="17"
          height="17"
          fill={index <= clamped ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.42l-4.94 2.59.94-5.5-4-3.9 5.53-.8L10 1.8z" />
        </svg>
      ))}
    </span>
  );
}

function GoogleMark() {
  return (
    <span className="google-reviews__mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
    </span>
  );
}

/**
 * Sección visual de reputación en Google Maps.
 * No emite datos estructurados Review/AggregateRating para cumplir las políticas de Google Search.
 */
export default function GoogleReviewsSection({ config = {} }) {
  const eyebrow = config.eyebrow || 'Opiniones en Google';
  const titlePrefix = config.titlePrefix || 'Quienes ya cultivan en';
  const titleEmphasis = config.titleEmphasis || 'Tucumán.';
  const aside = config.aside || 'Centralizamos todas las experiencias en Google Maps para que siempre veas opiniones reales en un solo lugar.';
  const ratingScore = config.ratingScore || '5,0';
  const reviewCount = Math.max(0, Number.parseInt(config.reviewCount, 10) || 0);
  const reviewUrl = getSafeHttpsUrl(config.reviewUrl, DEFAULT_REVIEW_URL);
  const mapsUrl = getSafeHttpsUrl(config.mapsUrl, DEFAULT_MAPS_URL);
  const ctaLabel = config.ctaLabel || 'Dejar mi reseña en Google';
  const secondaryLabel = config.secondaryLabel || 'Ver todas en Google Maps';
  const items = Array.isArray(config.items) ? config.items.filter((item) => item && item.quote) : [];
  const remainingCount = Math.max(0, reviewCount - items.length);
  const isSingleCard = items.length <= 1;

  return (
    <section className="google-reviews section-pad" id="opiniones-google" aria-labelledby="google-reviews-title">
      <div className="page-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow__line" /> {eyebrow}</p>
            <h2 id="google-reviews-title">
              {titlePrefix} <em>{titleEmphasis}</em>
            </h2>
          </div>
          <p className="section-heading__aside">{aside}</p>
        </div>

        <div className="google-reviews__grid">
          <div className="google-reviews__seal">
            <div className="google-reviews__seal-head">
              <GoogleMark />
              <div className="google-reviews__seal-meta">
                <strong>Google Maps</strong>
                <span>Vivero · Tucumán</span>
              </div>
            </div>

            <div className="google-reviews__score-row">
              <strong className="google-reviews__score">{ratingScore}</strong>
              <div className="google-reviews__score-detail">
                <StarRow count={5} label={`Calificación ${ratingScore} de 5 estrellas en Google`} />
                <span className="google-reviews__count">
                  {reviewCount > 0
                    ? `Basado en ${reviewCount} ${reviewCount === 1 ? 'opinión' : 'opiniones'} en Google`
                    : 'Calificaciones reales en Google'}
                </span>
              </div>
            </div>

            <div className="google-reviews__actions">
              <a
                className="button button--light google-reviews__cta"
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {ctaLabel} <span aria-hidden="true">↗</span>
              </a>
              <a
                className="google-reviews__maps-link"
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {secondaryLabel} <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>

          <div className="google-reviews__feed">
            {items.length > 0 && (
              <div className={`google-reviews__cards${isSingleCard ? ' google-reviews__cards--single' : ''}`}>
                {items.map((item, idx) => (
                  <figure className="google-review-card" key={`${idx}-${item.author}`}>
                    <div className="google-review-card__top">
                      <StarRow count={item.rating} label={`${item.rating || 5} de 5 estrellas`} />
                      <span className="google-review-card__badge">Google Maps</span>
                    </div>
                    <blockquote className="google-review-card__quote">
                      «{item.quote}»
                    </blockquote>
                    <figcaption className="google-review-card__author">
                      <span className="google-review-card__avatar" aria-hidden="true">
                        {getAuthorInitials(item.author)}
                      </span>
                      <div>
                        <strong>{item.author}</strong>
                        <span>{item.meta || 'Opinión en Google Maps'}</span>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {remainingCount > 0 && (
              <a
                className="google-reviews__more-pill"
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="google-reviews__more-dot" aria-hidden="true">★</span>
                <span>
                  +{remainingCount} {remainingCount === 1 ? 'calificación más de 5★' : 'calificaciones más de 5★'} en Google Maps
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
