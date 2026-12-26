import { useSiteContent } from '../context/SiteContentContext';
import { isChristmasTheme } from './holiday-config.js';

export default function HolidayLogoHat({ size = 'header' }) {
  const { settings } = useSiteContent();
  if (!isChristmasTheme(settings)) {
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
        height="164"
        decoding="async"
      />
    </picture>
  );
}
