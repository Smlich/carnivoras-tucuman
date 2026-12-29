import { Fragment } from 'react';

function buildSteps(speciesName) {
  return [
    {
      id: 'catalogo',
      tag: 'COMPRA DIRECTA · PRECIOS DESDE $4.000',
      title: speciesName ? 'Catálogo completo y combos' : 'Catálogo y combos para empezar',
      description: 'Elegí plantas reales con precios congelados desde 2024 y armá tu consulta por WhatsApp sin registrarte.',
      href: '/catalogo.html',
      cta: 'Abrir catálogo',
    },
    {
      id: 'asesor',
      tag: 'ASESOR INTELIGENTE 24/7',
      title: 'Elegir planta según tu luz',
      description: 'Indicá si tenés sol directo, balcón o ventana luminosa y tu presupuesto para recibir 3 opciones ideales.',
      href: '/catalogo.html#asesor-catalogo',
      cta: 'Probar asesor IA',
    },
    {
      id: 'doctor',
      tag: 'PRIMEROS AUXILIOS CON FOTO',
      title: 'Doctor de carnívoras 24/7',
      description: speciesName
        ? `¿Notás algo raro en tu ${speciesName}? Consultá síntomas o subí una foto para diagnóstico inmediato.`
        : '¿Trampas negras o sin gotitas? Describí síntomas o subí una foto para diagnóstico calibrado a Tucumán.',
      href: '/cuidados.html#doctor-ia',
      cta: 'Consultar al Doctor IA',
    },
    {
      id: 'cuidados',
      tag: 'MANUAL ILUSTRADO',
      title: 'Guía de riego, sol y sustrato',
      description: 'Aprendé el método de la bandeja, qué agua usar (<50 ppm) y cómo aclimatarlas en 7 días.',
      href: '/cuidados.html#riego',
      cta: 'Ver guía paso a paso',
    },
    {
      id: 'vivero',
      tag: 'CULTIVO EN TUCUMÁN',
      title: 'Álbum real sin filtros',
      description: 'Mirá macros originales de trampas, mucílago y jarros cultivados en San Miguel de Tucumán.',
      href: '/vivero.html',
      cta: 'Ver fotos reales',
    },
    {
      id: 'contacto',
      tag: 'RETIRO Y ENVÍOS UBER',
      title: 'Horarios, retiro y zonas en Tucumán',
      description: 'Retiro sin cargo en Asunción 1474 (09 a 20 h) y envíos en el día a Yerba Buena, Tafí Viejo y Gran Tucumán.',
      href: '/contacto.html',
      cta: 'Ver retiro y contacto',
    },
  ];
}

export default function ConnectedNextSteps({ current = '', speciesName = '' }) {
  const safeSpeciesName = typeof speciesName === 'string' ? speciesName.trim() : '';
  const items = buildSteps(safeSpeciesName)
    .filter((item) => item.id !== current)
    .slice(0, 4);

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
