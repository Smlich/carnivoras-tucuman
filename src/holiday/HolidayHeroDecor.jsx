import { useSiteContent } from '../context/SiteContentContext';
import { isHolidayActive } from './holiday-config.js';

export default function HolidayHeroDecor({ compact = false }) {
  const { settings } = useSiteContent();
  if (!isHolidayActive(settings)) {
    return null;
  }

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

export function HolidayPriceHat() {
  const { settings } = useSiteContent();
  if (!isHolidayActive(settings)) {
    return null;
  }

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
