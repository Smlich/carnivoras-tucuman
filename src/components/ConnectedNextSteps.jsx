import { Fragment } from 'react';

function buildSteps(speciesName) {
  return [
    {
      id: 'catalogo',
      tag: 'DESDE $4.000',
      title: speciesName ? 'Catálogo completo y combos' : 'Catálogo y combos',
      description: 'Plantas reales con precios congelados desde 2024.',
      href: '/catalogo.html',
      cta: 'Abrir catálogo',
    },
    {
      id: 'asesor',
      tag: 'IA · ELEGIR PLANTA',
      title: 'Asesor según tu luz',
      description: 'Te recomienda 3 plantas ideales según tu sol y presupuesto.',
      href: '/catalogo.html#asesor-catalogo',
      cta: 'Probar asesor IA',
    },
    {
      id: 'doctor',
      tag: 'IA + FOTO · 24/7',
      title: 'Doctor de carnívoras',
      description: speciesName
        ? `Diagnóstico inmediato para tu ${speciesName}.`
        : 'Subí una foto o síntoma para diagnóstico al instante.',
      href: '/cuidados.html#doctor-ia',
      cta: 'Consultar Doctor IA',
    },
    {
      id: 'cuidados',
      tag: 'GUÍA PRÁCTICA',
      title: 'Riego, sol y sustrato',
      description: 'Método de la bandeja y aclimatación en Tucumán.',
      href: '/cuidados.html#riego',
      cta: 'Ver guía paso a paso',
    },
    {
      id: 'vivero',
      tag: 'FOTOS REALES',
      title: 'Álbum sin filtros',
      description: 'Macros originales cultivados en San Miguel de Tucumán.',
      href: '/vivero.html',
      cta: 'Ver fotos reales',
    },
    {
      id: 'contacto',
      tag: 'RETIRO Y UBER',
      title: 'Horarios y contacto',
      description: 'Retiro en Asunción 1474 y envíos en Gran Tucumán.',
      href: '/contacto.html',
      cta: 'Ver retiro y contacto',
    },
  ];
}

export default function ConnectedNextSteps({ current = '', speciesName = '' }) {
  const safeSpeciesName = typeof speciesName === 'string' ? speciesName.trim() : '';
  const items = buildSteps(safeSpeciesName)
    .filter((item) => item.id !== current)
    .slice(0, 3);

  return (
    <section className="connected-steps section-pad" aria-labelledby="connected-steps-title" data-nosnippet="">
      <div className="page-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__line" /> Accesos rápidos del vivero
            </p>
            <h2 id="connected-steps-title">
              Seguí explorando <em>funciones y guías.</em>
            </h2>
          </div>
        </div>

        <div className="connected-steps__grid">
          {items.map((item, idx) => (
            <Fragment key={item.id}>
              {idx > 0 ? ' ' : null}
              <a className="connected-step-card" href={item.href}>
                <span className="connected-step-card__tag">{item.tag}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="connected-step-card__cta">
                  {item.cta} <span aria-hidden="true">→</span>
                </span>
              </a>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
