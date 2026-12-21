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
            <picture className="announcement-bar__ornament" aria-hidden="true">
              <source type="image/webp" srcSet="/images/holiday/ornament-bauble.webp" />
              <img src="/images/holiday/ornament-bauble.png" alt="" width="13" height="16" decoding="async" />
            </picture>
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
