import { Fragment } from 'react';
import { useSiteContent } from '../context/SiteContentContext';
import { isHolidayActive } from '../holiday/holiday-config';

export default function AnnouncementBar() {
  const { settings } = useSiteContent();
  if (!settings.sections?.showAnnouncementBar) return null;

  const seasonal = settings.seasonal || {};
  const isHoliday = isHolidayActive(settings);
  const items = Array.isArray(settings.announcementItems)
    ? settings.announcementItems.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  if (isHoliday) {
    const holidayText = String(seasonal.announcementText || '').trim();
    const displayItems = holidayText
      ? holidayText.split(/\s*·\s*/).filter(Boolean)
      : items.slice(0, 2);

    if (displayItems.length === 0) return null;

    return (
      <div
        className="announcement-bar announcement-bar--holiday"
        data-holiday-only=""
        data-seasonal-bar=""
        data-nosnippet=""
        role="region"
        aria-label="Avisos de Fiestas del vivero"
      >
        <div className="page-shell announcement-bar__inner">
          <span className="announcement-bar__badge">
            <svg
              className="announcement-bar__spark"
              viewBox="0 0 16 16"
              width="13"
              height="13"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 1 9.8 6.2 15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8L8 1Z" />
            </svg>
            <span>{seasonal.badge || 'Especial Fiestas'}</span>
          </span>{' '}
          {displayItems.map((item, idx) => (
            <Fragment key={`${idx}-${item}`}>
              {idx > 0 && <>{' '}<span className="announcement-bar__sep" aria-hidden="true">·</span>{' '}</>}
              <span className="announcement-bar__item">{item}</span>
            </Fragment>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="announcement-bar" data-nosnippet="" role="region" aria-label="Avisos del vivero">
      <div className="page-shell announcement-bar__inner">
        {items.map((item, idx) => (
          <Fragment key={`${idx}-${item}`}>
            {idx > 0 && ' '}
            <span className="announcement-bar__item">
              {idx > 0 && <><span className="announcement-bar__sep" aria-hidden="true">·</span>{' '}</>}
              <span>{item}</span>
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
