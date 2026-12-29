const HOW_TO_BUY_STEPS = [
  {
    title: 'Elegí tus plantas',
    description: 'Sumá al pedido tus favoritas desde el catálogo.',
  },
  {
    title: 'Enviá por WhatsApp',
    description: 'Armamos el mensaje automático, sin registro ni cobro web.',
  },
  {
    title: 'Retirá o recibí en el día',
    description: 'Confirmamos stock real y coordinamos entrega en Tucumán.',
  },
];

export default function HowToBuySection({
  id = 'como-comprar',
  titleId = 'how-to-buy-title',
  aside = 'Sin registros obligatorios ni cobros automáticos: primero confirmamos stock real por WhatsApp y te asesoramos.',
  compact = false,
}) {
  return (
    <section
      id={id}
      className={'how-to-buy section-pad' + (compact ? ' how-to-buy--compact' : '')}
      aria-labelledby={titleId}
    >
      <div className="page-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__line" /> Cómo comprar
            </p>
            <h2 id={titleId}>
              Cómo consultar y llevarte tu carnívora en <em>3 pasos.</em>
            </h2>
          </div>
          <p className="section-heading__aside">{aside}</p>
        </div>

        <ol className="how-to-buy__grid">
          {HOW_TO_BUY_STEPS.map((step, index) => (
            <li className="how-to-buy__card" key={step.title}>
              <span className="how-to-buy__num" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
