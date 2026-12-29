import { useSiteContent } from '../context/SiteContentContext';
import { createContactUrl } from '../utils/whatsapp';
import LocalServiceStrip from './LocalServiceStrip';

export default function ContactSection({ showHeading = true, showShortcuts = false, showLocalService = true }) {
  const { settings } = useSiteContent();
  const contactCopy = settings.pages?.contacto || {};
  const contactTopics = Array.isArray(contactCopy.shortcuts) ? contactCopy.shortcuts : [];

  return (
    <section className="contact-section section-pad" id="contacto" aria-labelledby={showHeading ? 'contact-title' : undefined} aria-label={showHeading ? undefined : 'Contacto directo por WhatsApp e Instagram'}>
      <div className="page-shell contact-card">
        <div className="contact-card__copy">
          {showHeading && (
            <p className="eyebrow">
              <span className="eyebrow__line" /> {contactCopy.cardEyebrow || 'Hablemos de plantas'}
            </p>
          )}
          {showHeading ? (
            <h2 id="contact-title">
              {contactCopy.cardTitlePrefix || 'Tu próxima planta está'} <em>{contactCopy.cardTitleEmphasis || 'a un mensaje.'}</em>
            </h2>
          ) : (
            <h2>
              {contactCopy.cardTitlePrefix || 'Tu próxima planta está'} <em>{contactCopy.cardTitleEmphasis || 'a un mensaje.'}</em>
            </h2>
          )}
          <p>{contactCopy.cardBody || `Te ayudamos a elegir según tu sol y espacio, respondemos dudas de cuidado y coordinamos entrega en ${settings.city}.`}</p>
          {!showLocalService && (
            <ul className="contact-card__local-pills" aria-label="Horarios, retiro y envíos en Tucumán">
              <li>Lun a Dom · 09 a 20 h</li>{' '}
              <li>Retiro sin cargo: Asunción 1474</li>{' '}
              <li>Envíos Uber Gran Tucumán</li>
            </ul>
          )}
        </div>
        <div className="contact-card__action">
          <a className="button button--dark" href={createContactUrl(settings.whatsappDefaultMessage, settings)} target="_blank" rel="noopener noreferrer">
            {contactCopy.cardCtaLabel || 'Escribir por WhatsApp'} <span aria-hidden="true">↗</span>
          </a>
          <span>{settings.whatsappDisplay}</span>
          <a className="contact-card__instagram" href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="17.5" cy="6.7" r="1" fill="currentColor" />
            </svg>
            <span>Seguinos en Instagram <strong>{settings.instagramHandle}{'\u00A0'}<span aria-hidden="true">↗</span></strong></span>
            <span className="visually-hidden"> ({settings.storeName})</span>
          </a>
        </div>
      </div>

      {showLocalService && <LocalServiceStrip variant="inline" />}

      {showShortcuts && contactTopics.length > 0 && (
        <div className="page-shell contact-shortcuts">
          {contactTopics.map((topic, idx) => (
            <article className="contact-shortcut" key={`${idx}-${topic.badge}`}>
              <span className="contact-shortcut__badge">{topic.badge}</span>
              <h3>{topic.title}</h3>
              <p>{topic.description}</p>
              <a className="text-link" href={createContactUrl(topic.message, settings)} target="_blank" rel="noopener noreferrer">
                {topic.cta} <span aria-hidden="true">↗</span>
              </a>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
