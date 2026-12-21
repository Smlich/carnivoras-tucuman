import { useSiteContent } from '../context/SiteContentContext';

export default function AnnouncementBar() {
  const { settings } = useSiteContent();
  if (!settings.sections?.showAnnouncementBar) return null;

  const seasonal = settings.seasonal || {};
  const isHoliday = seasonal.enabled !== false && seasonal.themeId !== 'none';
  const items = Array.isArray(settings.announcementItems)
    ? settings.announcementItems.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  if (isHoliday) {
    const holidayText = String(seasonal.announcementText || '').trim();
    const displayItems = holidayText ? [holidayText] : items.slice(0, 2);

    if (displayItems.length === 0) return null;

    return (
      <div className="announcement-bar announcement-bar--holiday" role="region" aria-label="Avisos de Fiestas del vivero">
        <div className="page-shell announcement-bar__inner">
          <span className="announcement-bar__badge">
            <svg className="announcement-bar__spark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 1.2 9.7 6.3 14.8 8 9.7 9.7 8 14.8 6.3 9.7 1.2 8 6.3 6.3 8 1.2Z" fill="currentColor" />
            </svg>
            <span>{seasonal.badge || 'Especial Fiestas'}</span>
          </span>
          {displayItems.map((item, idx) => (
            <span className="announcement-bar__item" key={`${idx}-${item}`}>
              {idx > 0 && <span className="announcement-bar__sep" aria-hidden="true">·</span>}
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="announcement-bar" role="region" aria-label="Avisos del vivero">
      <div className="page-shell announcement-bar__inner">
        {items.map((item, idx) => (
          <span className="announcement-bar__item" key={`${idx}-${item}`}>
            {idx > 0 && <span className="announcement-bar__sep" aria-hidden="true">·</span>}
            <span>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
