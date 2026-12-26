import { STORE_LOCAL_SERVICE_INFO } from '../data/site-defaults';
import { useSiteContent } from '../context/SiteContentContext';
import { createContactUrl } from '../utils/whatsapp';

export default function LocalServiceStrip({ variant = 'section' }) {
  const { settings } = useSiteContent();
  const waHref = createContactUrl(
    'Hola, quería consultar disponibilidad y coordinar horario para retirar o pedir envío en Tucumán.',
    settings,
  );
  const waDisplay = settings.whatsappDisplay || '+54 9 381 616 8898';

  if (variant === 'inline') {
    return (
      <div className="page-shell local-service-grid local-service-grid--inline" aria-label="Horarios, retiro y zonas de entrega en Tucumán">
        <article className="local-service-card">
          <span className="local-service-card__tag">HORARIOS DE ATENCIÓN</span>
          <h3>Lunes a domingos · 09:00 a 20:00 h</h3>
          <p>{STORE_LOCAL_SERVICE_INFO.hoursSummary}. Respondemos rápido por WhatsApp al {waDisplay}.</p>
        </article>
        <article className="local-service-card">
          <span className="local-service-card__tag">RETIRO SIN CARGO</span>
          <h3>{STORE_LOCAL_SERVICE_INFO.pickupAddress}</h3>
          <p>{STORE_LOCAL_SERVICE_INFO.pickupNote}</p>
        </article>
        <article className="local-service-card">
          <span className="local-service-card__tag">ENVÍOS EN EL DÍA</span>
          <h3>Yerba Buena, Tafí Viejo y Gran Tucumán</h3>
          <p>{STORE_LOCAL_SERVICE_INFO.deliveryZones}</p>
        </article>
      </div>
    );
  }

  return (
    <section className="local-service-section section-pad" aria-labelledby="local-service-title">
      <div className="page-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__line" /> Atención y entregas en Tucumán
            </p>
            <h2 id="local-service-title">
              Horarios, retiro y zonas de <em>envío.</em>
            </h2>
          </div>
          <p className="section-heading__aside">
            Atención directa sin vueltas: coordinamos día y franja horaria por WhatsApp para que elijas o recibas tu planta en óptimas condiciones.
          </p>
        </div>

        <ul className="local-service-grid">
          <li className="local-service-card">
            <span className="local-service-card__tag">HORARIOS DE ATENCIÓN</span>
            <h3>Lunes a domingos de 09:00 a 20:00 h</h3>
            <p>
              Consultas al instante por WhatsApp ({waDisplay}) y retiros coordinados todos los días de la semana.
            </p>
            <a className="text-link" href={waHref} target="_blank" rel="noopener noreferrer">
              Consultar horario disponible <span aria-hidden="true">↗</span>
            </a>
          </li>
          <li className="local-service-card">
            <span className="local-service-card__tag">RETIRO EN SAN MIGUEL</span>
            <h3>{STORE_LOCAL_SERVICE_INFO.pickupAddress}</h3>
            <p>{STORE_LOCAL_SERVICE_INFO.pickupNote}</p>
            <a className="text-link" href="/contacto.html">
              Cómo coordinar retiro <span aria-hidden="true">→</span>
            </a>
          </li>
          <li className="local-service-card">
            <span className="local-service-card__tag">ENVÍOS EN EL DÍA</span>
            <h3>Yerba Buena, Tafí Viejo y Gran Tucumán</h3>
            <p>{STORE_LOCAL_SERVICE_INFO.deliveryZones}</p>
            <a className="text-link" href="/terminos.html#zonas-entrega">
              Ver zonas y condiciones <span aria-hidden="true">→</span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
