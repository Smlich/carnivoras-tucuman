import { useSiteContent } from '../context/SiteContentContext';

export default function AnnouncementBar() {
  const { settings } = useSiteContent();
  if (!settings.sections?.showAnnouncementBar) return null;

  const items = Array.isArray(settings.announcementItems)
    ? settings.announcementItems.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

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
