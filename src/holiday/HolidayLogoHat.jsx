import { useSiteContent } from '../context/SiteContentContext';
import { isHolidayActive } from './holiday-config.js';

export default function HolidayLogoHat({ size = 'header' }) {
  const { settings } = useSiteContent();
  if (!isHolidayActive(settings)) {
    return null;
  }

  return (
    <picture
      className={'holiday-logo-hat holiday-logo-hat--' + size}
      data-holiday-only=""
      aria-hidden="true"
    >
      <source type="image/webp" srcSet="/images/holiday/santa-hat.webp" />
      <img
        src="/images/holiday/santa-hat.png"
        alt=""
        width="180"
        height="142"
        decoding="async"
      />
    </picture>
  );
}
