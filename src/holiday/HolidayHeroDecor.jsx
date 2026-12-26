import { useSiteContent } from '../context/SiteContentContext';
import { isChristmasTheme, isNewYearTheme } from './holiday-config.js';

export default function HolidayHeroDecor({ compact = false }) {
  const { settings } = useSiteContent();
  if (isChristmasTheme(settings)) {
    return (
      <picture
        className={'holiday-hanging-baubles' + (compact ? ' holiday-hanging-baubles--compact' : '')}
        data-holiday-only=""
        aria-hidden="true"
      >
        <source type="image/webp" srcSet="/images/holiday/hanging-baubles.webp" />
        <img
          src="/images/holiday/hanging-baubles.png"
          alt=""
          width="160"
          height="396"
          loading="lazy"
          decoding="async"
        />
      </picture>
    );
  }

  if (isNewYearTheme(settings)) {
    return (
      <div
        className={'holiday-ny-pendants' + (compact ? ' holiday-ny-pendants--compact' : '')}
        data-holiday-only=""
        aria-hidden="true"
      >
        <svg viewBox="0 0 92 220" fill="none" className="holiday-ny-pendants__svg">
          <line x1="28" y1="0" x2="28" y2="92" stroke="rgba(232,196,104,0.55)" strokeWidth="1.2" />
          <line x1="66" y1="0" x2="66" y2="146" stroke="rgba(232,196,104,0.45)" strokeWidth="1.1" />
          <path
            d="M28 84 L31.2 93.8 L41 97 L31.2 100.2 L28 110 L24.8 100.2 L15 97 L24.8 93.8 Z"
            fill="#f4d98c"
            opacity="0.9"
          />
          <circle cx="28" cy="126" r="3" fill="#fff4cf" opacity="0.85" />
          <circle cx="66" cy="166" r="20" stroke="#e8c468" strokeWidth="1.3" fill="rgba(5,22,16,0.72)" />
          <circle cx="66" cy="166" r="15.5" stroke="rgba(247,227,168,0.45)" strokeWidth="0.8" />
          <text
            x="66"
            y="170"
            textAnchor="middle"
            fill="#f7e3a8"
            fontFamily="JetBrains Mono, monospace"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            2027
          </text>
          <path
            d="M66 196 L68.2 202.8 L75 205 L68.2 207.2 L66 214 L63.8 207.2 L57 205 L63.8 202.8 Z"
            fill="#e8c468"
            opacity="0.72"
          />
        </svg>
      </div>
    );
  }

  return null;
}

export function HolidayPriceHat() {
  const { settings } = useSiteContent();
  if (isChristmasTheme(settings)) {
    return (
      <picture
        className="holiday-price-hat"
        data-holiday-only=""
        aria-hidden="true"
      >
        <source type="image/webp" srcSet="/images/holiday/santa-hat.webp" />
        <img
          src="/images/holiday/santa-hat.png"
          alt=""
          width="180"
          height="164"
          loading="lazy"
          decoding="async"
        />
      </picture>
    );
  }

  if (isNewYearTheme(settings)) {
    return (
      <span className="holiday-price-badge" data-holiday-only="" aria-hidden="true">
        <span className="holiday-price-badge__spark">✦</span> 2027
      </span>
    );
  }

  return null;
}
