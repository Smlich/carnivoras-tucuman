import { useSiteContent } from '../context/SiteContentContext';
import { isHolidaySnowEnabled } from './holiday-config.js';

const FLAKE_CLASSES = [
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-md is-gold',
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-md',
  'holiday-snow__flake is-sm is-gold',
  'holiday-snow__flake is-md',
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-gold',
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-md',
  'holiday-snow__flake is-sm is-gold',
  'holiday-snow__flake is-md',
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-gold',
  'holiday-snow__flake is-sm',
  'holiday-snow__flake is-md',
];

export default function HolidaySnowfall({ variant = 'hero' }) {
  const { settings } = useSiteContent();
  if (!isHolidaySnowEnabled(settings)) {
    return null;
  }

  return (
    <div
      className={'holiday-snowfall holiday-snowfall--' + variant}
      data-holiday-only=""
      aria-hidden="true"
    >
      {FLAKE_CLASSES.map((className, index) => (
        <span key={index} className={className} />
      ))}
    </div>
  );
}
