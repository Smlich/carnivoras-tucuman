const ARS_FORMATTER = typeof Intl !== 'undefined' && typeof Intl.NumberFormat === 'function'
  ? new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  })
  : null;

const IMAGE_WHATSAPP_NOTE = 'Evaluamos los síntomas descritos con el protocolo botánico del vivero; si querés que revisemos tu foto en detalle, tocá el botón de WhatsApp y envianos la imagen.';

const DEFAULT_TUCUMAN_TIP = 'En San Miguel de Tucumán y el NOA usá siempre agua pura (< 50 ppm) y cuidá que la siesta de verano (12:00 a 16:30 h) no recaliente la bandeja ni queme las trampas.';

function stripDiacritics(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizePlainText(value) {
  return stripDiacritics(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeMatchToken(value) {
  return stripDiacritics(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatArsPrice(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '';
  if (ARS_FORMATTER) {
    return ARS_FORMATTER.format(numeric);
  }
  return `$${Math.round(numeric)}`;
}

function isEligibleProduct(product) {
  return Boolean(product && product.id && product.isActive !== false && product.stockStatus !== 'unavailable');
}

function formatDisplayProduct(product) {
  const numericPrice = Number(product.price);
  const price = Number.isFinite(numericPrice) ? numericPrice : 0;
  return {
    id: product.id,
    name: product.name || '',
    species: product.species || '',
    description: product.description || '',
    price,
    formattedPrice: formatArsPrice(price),
    image: product.image || '',
    imageAlt: product.imageAlt || product.name || '',
    note: product.note || '',
    badge: product.badge || product.categoryLabel || '',
    category: product.category || '',
    categoryLabel: product.categoryLabel || product.badge || '',
    stockStatus: product.stockStatus || 'ask',
  };
}

export function resolveCatalogProductMatch(rawIdOrName, eligibleCatalog = []) {
  if (!rawIdOrName || !Array.isArray(eligibleCatalog) || eligibleCatalog.length === 0) {
    return null;
  }

  const raw = String(rawIdOrName).trim();
  if (!raw) return null;

  const exactId = eligibleCatalog.find((product) => product && product.id === raw);
  if (exactId) return exactId;

  const token = normalizeMatchToken(raw);
  if (!token) return null;

  const normalizedIdMatch = eligibleCatalog.find(
    (product) => product && normalizeMatchToken(product.id) === token,
  );
  if (normalizedIdMatch) return normalizedIdMatch;

  const normalizedNameMatches = eligibleCatalog.filter(
    (product) => product && normalizeMatchToken(product.name) === token,
  );
  if (normalizedNameMatches.length === 1) return normalizedNameMatches[0];

  if (token.length < 5) return null;

  const substringMatches = eligibleCatalog.filter((product) => {
    if (!product) return false;
    const normId = normalizeMatchToken(product.id);
    const normName = normalizeMatchToken(product.name);
    const idSub = normId && (normId.includes(token) || (normId.length >= 5 && token.includes(normId)));
    const nameSub = normName && (normName.includes(token) || (normName.length >= 5 && token.includes(normName)));
    return Boolean(idSub || nameSub);
  });

  return substringMatches.length === 1 ? substringMatches[0] : null;
}

function includesAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function classifyProduct(product) {
  const haystack = normalizePlainText([
    product.id,
    product.name,
    product.species,
    product.category,
    product.categoryLabel,
    product.description,
    product.note,
  ].join(' '));

  const isSubstrate = includesAny(haystack, ['sustrato', 'turba', 'perlita', 'musgo', 'sphagnum']);
  const isCombo = product.category === 'combos' || includesAny(haystack, ['combo', 'promo', 'pack']);
  const isCollector = product.category === 'especiales' || includesAny(haystack, [
    'sawtooth',
    'red piranha',
    'bohemian',
    'cultivar',
    'coleccion',
    'adulta',
  ]);
  const isVenus = includesAny(haystack, ['venus', 'dionaea', 'atrapamoscas']);
  const isDrosera = includesAny(haystack, ['drosera', 'capensis', 'rocio']);
  const isSarracenia = includesAny(haystack, ['sarracenia', 'trompeta']);
  const isNepenthes = includesAny(haystack, ['nepenthes', 'jarro', 'bloody']);
  const isPinguicula = includesAny(haystack, ['pinguicula', 'grasilla']);
  const isSmallOrMedium = includesAny(haystack, ['pequena', 'chica', 'small', 'mediana', 'medium', 'n 6']);
  const isAdultOrLarge = includesAny(haystack, ['adulta', 'grande', 'large', 'n 8']);

  return {
    haystack,
    isSubstrate,
    isCombo,
    isCollector,
    isVenus,
    isDrosera,
    isSarracenia,
    isNepenthes,
    isPinguicula,
    isSmallOrMedium,
    isAdultOrLarge,
  };
}

function pickGenusKey(text) {
  if (includesAny(text, ['nepenthes', 'jarro'])) return 'nepenthes';
  if (includesAny(text, ['drosera', 'capensis', 'rocio del sol'])) return 'drosera';
  if (includesAny(text, ['sarracenia', 'trompeta'])) return 'sarracenia';
  if (includesAny(text, ['pinguicula', 'grasilla'])) return 'pinguicula';
  if (includesAny(text, ['venus', 'dionaea', 'atrapamoscas'])) return 'venus';
  return '';
}

function pickCareProducts(eligible, { genus = '', needsSubstrate = false } = {}) {
  if (eligible.length === 0) return [];

  const scored = eligible.map((product) => {
    const traits = classifyProduct(product);
    let score = 0;

    if (needsSubstrate) {
      if (traits.isSubstrate) score += 20;
      else if (traits.isCombo) score += 6;
      else if (traits.isDrosera && !traits.isCollector) score += 4;
      else if (traits.isVenus && traits.isSmallOrMedium && !traits.isCollector) score += 3;
    } else {
      if (traits.isSubstrate) score -= 2;
      if (genus === 'venus' && traits.isVenus) score += 8;
      if (genus === 'drosera' && traits.isDrosera) score += 8;
      if (genus === 'sarracenia' && traits.isSarracenia) score += 8;
      if (genus === 'nepenthes' && traits.isNepenthes) score += 8;
      if (genus === 'pinguicula' && traits.isPinguicula) score += 8;
      if (traits.isCombo && !genus) score += 6;
      if (traits.isSmallOrMedium && !traits.isCollector) score += 2;
      if (traits.isCollector) score -= 1;
    }

    return { product, score, price: Number(product.price) || 0 };
  });

  scored.sort((a, b) => b.score - a.score || a.price - b.price);
  return scored.slice(0, 2).map((entry) => formatDisplayProduct(entry.product));
}

function appendImageNote(summary, hasImage) {
  if (!hasImage) return summary;
  return `${summary} ${IMAGE_WHATSAPP_NOTE}`;
}

export function buildLocalCareDiagnosis({
  question = '',
  species = '',
  locationContext = '',
  hasImage = false,
  catalogProducts = [],
} = {}) {
  const eligible = (Array.isArray(catalogProducts) ? catalogProducts : []).filter(isEligibleProduct);
  const symptomText = normalizePlainText(`${question} ${locationContext}`);
  const fullText = normalizePlainText(`${species} ${question} ${locationContext}`);
  const genus = pickGenusKey(fullText);

  const mentionsCrownRot = includesAny(symptomText, [
    'rizoma negro',
    'rizoma blando',
    'corona negra',
    'cuello negro',
    'base blanda',
    'base podrida',
    'tallo blando',
    'tallo podrido',
    'pudricion',
    'pudriendo',
    'se pudre',
    'se pudrio',
    'podrida',
    'podrido',
    'olor feo',
    'mal olor',
    'hongo en la base',
    'colapso total',
    'se murio toda',
    'toda negra',
    'centro negro',
  ]) || (includesAny(symptomText, ['rizoma', 'corona', 'base']) && includesAny(symptomText, ['blando', 'blanda', 'negro', 'negra', 'mushy', 'olor']));

  const mentionsToxicInputs = includesAny(symptomText, [
    'canilla',
    'grifo',
    'agua mineral',
    'agua hervida',
    'hervi el agua',
    'hervir agua',
    'agua de pozo',
    'fertiliz',
    'abono',
    'humus',
    'tierra comun',
    'tierra negra',
    'tierra fertil',
    'maceta de barro',
    'barro sin esmal',
    'terracota',
    'compost',
    'enraizante',
    'nutriente',
  ]);

  const mentionsManualFeeding = includesAny(symptomText, [
    'carne',
    'queso',
    'jamon',
    'fiambre',
    'pollo',
    'hamburguesa',
    'comida humana',
    'darle de comer',
    'le di de comer',
    'alimentar a mano',
    'con el dedo',
    'cerrar las trampas',
    'tocar las trampas',
    'juegan con la trampa',
  ]) || /\bpan\b/.test(symptomText);

  const mentionsPestsOrFungus = includesAny(symptomText, [
    'pulgon',
    'pulgones',
    'cochinilla',
    'hongo',
    'hongos',
    'moho',
    'botrytis',
    'pelusa blanca',
    'mancha blanca',
    'arana roja',
    'acaro',
    'mosca blanca',
    'plaga',
    'bichitos',
    'insecticida',
  ]);

  const mentionsDroseraNoDew = includesAny(symptomText, [
    'sin gotitas',
    'perdio las gotitas',
    'no tiene gotitas',
    'sin rocio',
    'perdio el rocio',
    'sin mucilago',
    'sin pegamento',
    'no tiene gotas',
    'perdio las gotas',
    'no pega',
  ]) || (genus === 'drosera' && includesAny(symptomText, ['seca', 'seco', 'sin brillo', 'sin agua']));

  const mentionsNepenthesNoPitchers = includesAny(symptomText, [
    'sin jarros',
    'no forma jarros',
    'no saca jarros',
    'no da jarros',
    'no hace jarros',
    'jarros secos',
    'se seco el jarro',
    'jarro seco',
    'jarros marrones',
  ]) || (genus === 'nepenthes' && includesAny(symptomText, ['sin trampa', 'no saca trampa', 'secando jarro']));

  const mentionsBlackTraps = includesAny(symptomText, [
    'trampa negra',
    'trampas negras',
    'hoja negra',
    'hojas negras',
    'se ponen negras',
    'se puso negra',
    'puntas negras',
    'bordes negros',
  ]);

  const mentionsHeatStress = includesAny(symptomText, [
    'siesta',
    'quemada',
    'quemado',
    'quemadura',
    'bordes marrones',
    'puntas marrones',
    'sol fuerte',
    'mediodia',
    'calor fuerte',
    'mucho calor',
    '40c',
    '40 grados',
    '39 grados',
    '38 grados',
    'verano',
  ]) || /\b40\b/.test(symptomText);

  const mentionsDormancy = includesAny(symptomText, [
    'invierno',
    'dormancia',
    'hibernacion',
    'hiberna',
    'hibernar',
    'descanso invernal',
    'reposo',
    'helada',
    'frio',
  ]);

  const needsSubstrate = mentionsCrownRot || mentionsToxicInputs || includesAny(symptomText, ['trasplant', 'sustrato', 'turba', 'musgo']);

  let result;

  if (mentionsCrownRot) {
    result = {
      severity: 'urgente',
      summary: 'El oscurecimiento blando en la corona o el rizoma y el mal olor suelen indicar pudrición por exceso de agua estancada, calor sin ventilación o sustrato degradado.',
      possibleCauses: [
        'Exceso de humedad con poca aireación alrededor de la base.',
        'Sustrato compactado, viejo o con tierra común que retiene bacterias y hongos.',
        'Agua muy caliente en la bandeja durante la siesta tucumana.',
      ],
      steps: [
        'Retirá la planta de la bandeja hoy mismo y dejá escurrir el exceso de agua.',
        'Inspeccioná la base: si el centro está firme y blanco/verde, quitá solo las hojas y partes negras blandas con tijera desinfectada.',
        'Pasá el ejemplar a sustrato inerte limpio (turba rubia + perlita o musgo sphagnum aireado) en maceta plástica bien drenada.',
        'Ubicá en luz brillante suave sin sol directo fuerte mientras se recupera, regando apenas húmedo y con buena ventilación.',
      ],
      avoid: [
        'No la dejes sumergida en bandeja con agua mientras tenga tejido blando.',
        'No entierres la corona ni el centro de crecimiento bajo el sustrato.',
        'No apliques fertilizantes ni aerosoles domésticos para intentar frenarla.',
      ],
      tucumanTip: 'En el verano húmedo de Tucumán, priorizá ventilación cruzada y media sombra para evitar que el sustrato se cocine y pudra el rizoma.',
    };
  } else if (mentionsToxicInputs) {
    result = {
      severity: 'urgente',
      summary: 'Las plantas carnívoras no toleran sales minerales, fertilizantes, tierra común ni macetas de barro sin esmaltar: queman sus raíces rápidamente.',
      possibleCauses: [
        'Acumulación de sarro, cloro o minerales por agua de canilla, mineral o hervida (hervir concentra las sales).',
        'Presencia de nutrientes en tierra negra, compost, humus o fertilizantes.',
        'Liberación de sales minerales desde macetas de barro o terracota sin esmaltar.',
      ],
      steps: [
        'Suspendé de inmediato agua de canilla, mineral o hervida y pasate a agua destilada, de lluvia o de aire acondicionado limpia.',
        'Si solo usaste agua incorrecta sobre sustrato bueno, lavá enjuagando desde arriba con abundante agua pura dejando drenar todo afuera.',
        'Si está en tierra común, humus o maceta de barro, trasplantá cuanto antes a maceta plástica con turba rubia sin abono + perlita o sphagnum.',
        'Ubicá en luz brillante o sol suave de mañana durante 7 a 10 días para bajar el estrés de recuperación.',
      ],
      avoid: [
        'No hiervas agua de la canilla: al evaporarse concentra todavía más sales.',
        'No agregues compost, humus de lombriz, tierra fértil ni fertilizante líquido.',
        'No reutilices el sustrato contaminado para volver a plantar.',
      ],
      tucumanTip: 'En Tucumán el agua de red tiene alta dureza: juntá agua de lluvia en balde limpio o usá agua destilada de farmacia/lubricentro.',
    };
  } else if (mentionsManualFeeding) {
    result = {
      severity: 'atencion',
      summary: 'Las carnívoras obtienen su energía principalmente del sol y del agua pura. La comida humana o disparar trampas por juego agota la planta y suele pudrir la hoja.',
      possibleCauses: [
        'La carne, el queso o el jamón contienen grasas, sal y proteínas que la trampa no puede digerir.',
        'Cerrar trampas de Venus con los dedos consume reserva energética sin devolver nutrientes (cada trampa solo abre y cierra 3 a 5 veces).',
      ],
      steps: [
        'Retirá cualquier resto de comida humana si todavía no se descompuso o cortá la trampa afectada si ya se puso negra.',
        'Dejá la planta al sol aclimatado o luz brillante para que fabrique energía por fotosíntesis y capture insectos pequeños por su cuenta.',
        'Mantené la rutina de agua pura (< 50 ppm) sin manipular las trampas.',
      ],
      avoid: [
        'No le des carne, fiambre, queso, pan ni insectos muertos demasiado grandes.',
        'No estimules ni cierres trampas de Venus con los dedos o palitos.',
      ],
      tucumanTip: 'En Tucumán hay insectos suficientes al aire libre o cerca de ventanas abiertas: no hace falta alimentarlas a mano nunca.',
    };
  } else if (mentionsPestsOrFungus) {
    result = {
      severity: 'atencion',
      summary: 'Las plagas blandas (pulgón, cochinilla) o el moho gris aparecen cuando falta ventilación o baja el sol; conviene actuar rápido de forma suave.',
      possibleCauses: [
        'Poca circulación de aire y humedad estancada favorecen hongos y moho superficial.',
        'Brotes tiernos en lugares cerrados suelen atraer pulgones o cochinillas algodonosas.',
        'Restos de insectos o trampas viejas húmedas sin recortar.',
      ],
      steps: [
        'Aislá la maceta de otras plantas para evitar contagios y mejorá la ventilación del lugar.',
        'Retirá manualmente pulgones o cochinillas con hisopo embebido en agua pura o pinza limpia; si hay moho, recortá la hoja afectada.',
        'Sumá horas de luz natural suave (sol de mañana) para fortalecer las hojas nuevas.',
        'Mantené la bandeja limpia y dejala secar unas horas antes de volver a cargar 1 a 2 cm de agua pura.',
      ],
      avoid: [
        'No uses insecticidas en aerosol de uso doméstico ni alcohol concentrado sobre las trampas.',
        'No apliques remedios caseros con jabón, vinagre, aceite o bicarbonato sin consultar antes.',
      ],
      tucumanTip: 'En días nublados y húmedos de Tucumán, bajá el nivel de la bandeja y asegurá buena corriente de aire suave sin encierro.',
    };
  } else if (mentionsDroseraNoDew) {
    result = {
      severity: 'atencion',
      summary: 'Cuando una Drosera pierde las gotitas (mucílago), casi siempre le está faltando luz intensa aclimatada, agua pura en bandeja o la está secando el viento cálido.',
      possibleCauses: [
        'Poca luz solar directa suave o ubicación demasiado oscura en interior.',
        'Bandeja seca durante varias horas o sustrato deshidratado.',
        'Viento seco y caluroso (como ráfagas tipo Zonda) o estrés reciente por traslado.',
      ],
      steps: [
        'Acercala gradualmente a un sitio con sol suave de mañana (08:00 a 11:30 h) o luz muy brillante de ventana.',
        'Mantené de forma constante 1 a 2 cm de agua de lluvia, destilada o de aire acondicionado en la bandeja.',
        'Resguardala de corrientes de aire muy secas y ventiladores directos.',
        'Dale 1 a 2 semanas de estabilidad: las hojas nuevas son las que vuelven a producir gotitas abundantes.',
      ],
      avoid: [
        'No pulverices agua de la canilla buscando imitar rocío.',
        'No uses fertilizantes ni cambies la maceta de lugar todos los días.',
      ],
      tucumanTip: 'En Tucumán la Drosera capensis se llena de rocío con sol de mañana y media sombra en la siesta, protegida del viento seco tipo Zonda.',
    };
  } else if (mentionsNepenthesNoPitchers) {
    result = {
      severity: 'atencion',
      summary: 'Si tu Nepenthes saca hojas verdes sanas pero no forma jarros nuevos, suele faltar intensidad lumínica filtrada, estabilidad o humedad ambiental.',
      possibleCauses: [
        'Luz insuficiente (el síntoma número uno de Nepenthes sin jarros).',
        'Exceso de movimiento de la maceta o aclimatación reciente al nuevo ambiente.',
        'Aire muy seco, sol fuerte del mediodía que quema los zarcillos o sustrato encharcado.',
      ],
      steps: [
        'Ubicala en un espacio muy luminoso con luz indirecta brillante (o apenas sol muy suave temprano), lejos del sol fuerte de la siesta.',
        'Mantené la maceta fija en el mismo lugar para que cada zarcillo se sienta estable y forme el jarro.',
        'Regala por arriba con agua pura cuando el sustrato empiece a sentirse apenas húmedo, dejando drenar todo el exceso.',
        'Agrupala cerca de otras plantas o colocá un plato ancho con piedras húmedas debajo (sin que la base toque el agua) para mejorar la humedad local.',
      ],
      avoid: [
        'No la dejes sumergida en bandeja profunda con agua estancada.',
        'No cortes las hojas verdes aunque el jarro viejo ya se haya secado (cortá solo la parte marrón del jarro).',
      ],
      tucumanTip: 'En Tucumán las Nepenthes rinden bárbaro en galerías luminosas, patios techados o junto a ventana este, a salvo de las ráfagas secas y del sol de 12:00 a 16:30 h.',
    };
  } else if (mentionsBlackTraps) {
    const looksNatural = includesAny(symptomText, [
      'vieja',
      'viejas',
      'abajo',
      'externa',
      'externas',
      'centro',
      'verde',
      'verdes',
      'siguen saliendo',
      'salen nuevas',
      'hojas nuevas',
      'brotes nuevos',
    ]);
    result = {
      severity: looksNatural ? 'leve' : 'atencion',
      summary: looksNatural
        ? 'Las trampas u hojas exteriores que se ponen negras mientras el centro sigue sacando brotes verdes forman parte del recambio natural después de 3 a 5 cierres.'
        : 'Las trampas negras pueden ser recambio natural si el centro sigue verde, pero conviene revisar la calidad del agua, la luz y que la base no esté blanda.',
      possibleCauses: [
        'Ciclo natural de hojas viejas tras varios cierres o captura de insectos.',
        'Estrés de adaptación después de un cambio de lugar o traslado.',
        'Exceso de calor en el sustrato o agua con minerales si afecta también hojas jóvenes.',
      ],
      steps: [
        'Verificá el centro de crecimiento: si salen hojas verdes firmes, la planta está sana y en renovación.',
        'Cortá únicamente la trampa u hoja completamente negra usando tijera limpia, dejando la parte verde para que siga haciendo fotosíntesis.',
        'Confirmá que estés regando solo con agua pura (< 50 ppm) en bandeja de 1 a 2 cm.',
      ],
      avoid: [
        'No arranques hojas tirando con la mano porque podés dañar el rizoma.',
        'No cortes láminas verdes aunque la punta de la trampa esté oscura.',
      ],
      tucumanTip: 'Durante el recambio estacional en Tucumán es normal ver más trampas viejas oscurecerse; con sol de mañana y agua fresca recupera vigor rápido.',
    };
  } else if (mentionsHeatStress) {
    result = {
      severity: 'atencion',
      summary: 'Los bordes marrones y las hojas quemadas o flácidas durante tardes de calor extremo indican estrés térmico y exceso de radiación directa.',
      possibleCauses: [
        'Exposición directa al sol tucumano de la siesta (12:00 a 16:30 h) o cerca de paredes que irradian calor.',
        'Agua de la bandeja demasiado caliente durante la tarde.',
        'Deshidratación rápida por evaporación o viento seco.',
      ],
      steps: [
        'Ubicá la planta con sol directo suave de mañana (08:00 a 11:30 h) y pasala a sombra luminosa o media sombra del 35% al 50% entre las 12:00 y las 16:30 h.',
        'Usá una bandeja un poco más ancha con agua pura fresca y revisá el nivel al mediodía en días cercanos a 40 °C.',
        'Alejala de chapas, vidrios con efecto lupa o pisos oscuros que recalienten la maceta.',
      ],
      avoid: [
        'No cambies una planta de sombra a sol pleno de golpe en enero o febrero.',
        'No dejes la bandeja seca en plena ola de calor.',
      ],
      tucumanTip: 'En las siestas tucumanas de verano, el combo ganador es sol de 08:00 a 11:30 h + media sombra 35-50% hasta las 16:30 h y bandeja con agua fresca.',
    };
  } else if (mentionsDormancy) {
    result = {
      severity: 'leve',
      summary: 'En Venus (Dionaea) y Sarracenia es completamente normal bajar el ritmo en invierno: producen hojas más chicas o menos trampas para descansar.',
      possibleCauses: [
        'Reposo invernal natural disparado por menos horas de luz y temperaturas más frescas.',
        'Ciclo biológico anual necesario para que vuelvan con fuerza en primavera.',
      ],
      steps: [
        'Mantené el sustrato apenas húmedo (podés bajar el agua de bandeja y dejarla orear entre recargas) con agua pura.',
        'Dejá buena luz solar de invierno para que siga manteniendo su rizoma activo.',
        'Retirá solo hojas totalmente secas y negras para evitar hongos.',
      ],
      avoid: [
        'No la metas en un lugar caluroso y oscuro intentando forzar crecimiento todo el invierno.',
        'No tires la planta pensando que murió si todavía tiene el rizoma firme y verde/blanco.',
      ],
      tucumanTip: 'En el invierno templado de Tucumán la dormancia suele ser más suave: muchas Venus y Sarracenia siguen activas a media marcha y brotan fuerte en septiembre.',
    };
  } else {
    const genusProtocols = {
      venus: {
        summary: 'Tu Venus atrapamoscas (Dionaea muscipula) necesita mucha luz solar aclimatada, agua pura en bandeja y sustrato inerte sin abonos.',
        possibleCauses: ['Consultas preventivas de luz, riego o adaptación al clima local.'],
        steps: [
          'Regá por bandeja con 1 a 2 cm de agua de lluvia, destilada o de aire acondicionado.',
          'Dale sol directo suave de mañana (y media sombra en siestas muy fuertes de verano).',
          'Mantené el sustrato siempre húmedo (turba rubia + perlita o sphagnum) y dejá que cace sola.',
        ],
        avoid: [
          'No uses agua de canilla, mineral ni hervida.',
          'No cierres las trampas con los dedos ni le des carne.',
        ],
      },
      drosera: {
        summary: 'La Drosera es de las más agradecidas: con buena luz y bandeja siempre cargada de agua pura mantiene sus gotitas brillantes casi todo el año.',
        possibleCauses: ['Ajuste de luz, humedad en bandeja o aclimatación.'],
        steps: [
          'Mantené 1 a 2 cm de agua pura en la bandeja de forma constante.',
          'Ubicá con sol suave de mañana (08:00 a 11:30 h) o luz muy brillante.',
          'Protegela de vientos calurosos y secos que evaporan el rocío de las hojas.',
        ],
        avoid: [
          'No uses tierra común ni pulverices agua de red sobre las hojas.',
          'No la dejes en sombra cerrada donde pierde color y mucílago.',
        ],
      },
      sarracenia: {
        summary: 'Las Sarracenia aman el sol tucumano y el exterior: son muy resistentes si tienen agua pura permanente en la bandeja.',
        possibleCauses: ['Puesta a punto de ubicación solar, riego o recambio de jarros.'],
        steps: [
          'Colocala en patio o balcón con sol de mañana y luz amplia (media sombra solo en picos extremos de verano).',
          'Mantené bandeja con agua pura de 2 a 3 cm durante la temporada cálida.',
          'Cortá solo jarros completamente secos y marrones cuando pierdan utilidad.',
        ],
        avoid: [
          'No la cultives adentro sin luz intensa porque saca jarros débiles y verdes.',
          'No uses fertilizantes ni agua mineral.',
        ],
      },
      nepenthes: {
        summary: 'La Nepenthes es tropical: prefiere luz brillante filtrada sin sol fuerte directo, riego superior drenado y buena humedad ambiental.',
        possibleCauses: ['Ajuste de luz indirecta, riego sin encharcar o humedad del ambiente.'],
        steps: [
          'Ubicá en galería luminosa o ventana con luz filtrada brillante sin sol fuerte del mediodía.',
          'Regá por arriba con agua pura cuando la superficie baje a apenas húmeda y dejá escurrir.',
          'Mantené la maceta en un punto fijo para estimular la formación de nuevos jarros.',
        ],
        avoid: [
          'No la dejes sumergida en bandeja profunda con agua estancada.',
          'No la expongas al sol directo intenso ni a heladas invernales.',
        ],
      },
      pinguicula: {
        summary: 'La Pinguicula disfruta luz brillante suave (sin sol fuerte directo) y riego moderado sin mojar el centro de la roseta.',
        possibleCauses: ['Ajuste de humedad moderada o iluminación filtrada.'],
        steps: [
          'Ubicá en lugar muy luminoso con sol muy suave de primera hora o luz indirecta brillante.',
          'Regá con agua pura por el borde o bandeja baja dejando orear entre riegos.',
          'Evitá que queden gotas estancadas dentro del centro de las hojas.',
        ],
        avoid: [
          'No encharques la maceta como si fuera una Sarracenia.',
          'No uses agua de canilla ni sustratos fertilizados.',
        ],
      },
    };

    const chosen = genusProtocols[genus] || {
      summary: 'La base para cualquier planta carnívora sana en Tucumán es simple: agua pura (< 50 ppm), sustrato inerte sin abonos y luz adaptada a cada especie.',
      possibleCauses: ['Consulta general de mantenimiento o adaptación al ambiente.'],
      steps: [
        'Usá únicamente agua de lluvia, destilada o de aire acondicionado limpia.',
        'Mantené sustrato inerte (turba rubia + perlita o sphagnum) sin tierra común ni fertilizantes.',
        'Ajustá la luz según especie: Venus, Drosera y Sarracenia disfrutan buen sol aclimatado; Nepenthes y Pinguicula prefieren luz filtrada brillante.',
      ],
      avoid: [
        'No uses agua de canilla, mineral ni hervida.',
        'No apliques fertilizantes, compost ni macetas de barro sin esmaltar.',
      ],
    };

    result = {
      severity: 'leve',
      ...chosen,
      tucumanTip: DEFAULT_TUCUMAN_TIP,
    };
  }

  return {
    severity: result.severity,
    summary: appendImageNote(result.summary, hasImage),
    possibleCauses: result.possibleCauses.slice(0, 4),
    steps: result.steps.slice(0, 5),
    avoid: result.avoid.slice(0, 4),
    tucumanTip: result.tucumanTip || DEFAULT_TUCUMAN_TIP,
    recommendedProducts: pickCareProducts(eligible, { genus, needsSubstrate }),
    mode: 'local-guide',
  };
}

function buildRecommendationCopy(product, traits, { sunlight, experience }) {
  const parts = [];
  if (traits.isSubstrate) {
    parts.push('Mezcla inerte ideal para trasplantes seguros sin quemar raíces con sales o abonos.');
  } else if (traits.isCombo) {
    parts.push('Te da variedad en una sola compra para aprender cómo responde cada especie en tu espacio.');
  } else if (traits.isCollector) {
    parts.push('Cultivar especial para sumar carácter y detalle de colección en un ambiente ya aclimatado.');
  } else if (traits.isNepenthes) {
    parts.push('Muy buena para luz brillante sin sol directo fuerte en galerías o ventanas luminosas.');
  } else if (traits.isPinguicula) {
    parts.push('Compacta y cómoda para lugares luminosos sin sol abrasador de la siesta.');
  } else if (traits.isSarracenia) {
    parts.push('Tolera muy bien el exterior soleado tucumano y desarrolla jarros llamativos con buena luz.');
  } else if (traits.isDrosera) {
    parts.push('Muy resistente y vistosa: sus gotitas pegajosas atrapan mosquitos y se recuperan fácil.');
  } else if (traits.isVenus) {
    parts.push('La clásica atrapamoscas aclimatada al vivero, ideal para ver trampas activas en casa.');
  } else {
    parts.push('Ejemplar aclimatado en nuestro vivero de Tucumán listo para seguir creciendo.');
  }

  if (sunlight === 'sol-directo' && (traits.isSarracenia || traits.isVenus || traits.isCombo)) {
    parts.push('Aprovecha muy bien varias horas de sol aclimatado.');
  } else if ((sunlight === 'luz-brillante-sin-sol' || sunlight === 'interior-luminoso') && (traits.isNepenthes || traits.isPinguicula)) {
    parts.push('Funciona mejor ahí que las especies de pleno sol.');
  } else if (experience === 'principiante' && (traits.isCombo || traits.isDrosera)) {
    parts.push('Muy recomendada para arrancar sin complicaciones.');
  }

  let careSummary = 'Agua pura en bandeja de 1 a 2 cm y buena luz natural.';
  if (traits.isSubstrate) {
    careSummary = 'Humedecé con agua destilada o de lluvia antes de usar.';
  } else if (traits.isNepenthes) {
    careSummary = 'Riego por arriba con agua pura sin encharcar y luz indirecta brillante.';
  } else if (traits.isPinguicula) {
    careSummary = 'Luz brillante filtrada y riego moderado sin mojar el centro.';
  } else if (traits.isSarracenia) {
    careSummary = 'Exterior soleado (media sombra en siestas extremas) y bandeja con agua pura.';
  }

  return {
    reason: parts.join(' '),
    careSummary,
  };
}

export function buildLocalCatalogRecommendations({
  query = '',
  sunlight = '',
  experience = '',
  budgetMaxARS,
  catalogProducts = [],
} = {}) {
  const eligible = (Array.isArray(catalogProducts) ? catalogProducts : []).filter(isEligibleProduct);

  if (eligible.length === 0) {
    return {
      intro: 'En este momento no tenemos ejemplares disponibles para recomendar automáticamente.',
      recommendations: [],
      generalTip: 'Escribinos por WhatsApp para consultar próximos ingresos del vivero.',
      mode: 'local-guide',
    };
  }

  const q = normalizePlainText(query);
  const sun = normalizeMatchToken(sunlight);
  const exp = normalizeMatchToken(experience);
  const rawBudget = Number(budgetMaxARS);
  const hasBudget = budgetMaxARS !== '' && budgetMaxARS !== null && budgetMaxARS !== undefined && Number.isFinite(rawBudget) && rawBudget > 0;
  const maxBudget = hasBudget ? rawBudget : null;

  const asksSubstrate = includesAny(q, ['sustrato', 'turba', 'perlita', 'musgo', 'sphagnum', 'trasplant']);
  const asksIndoor = includesAny(q, ['interior', 'departamento', 'depto', 'oficina', 'adentro', 'sin sol']);
  const asksBalcony = includesAny(q, ['balcon', 'ventana']);
  const asksPatio = includesAny(q, ['patio', 'jardin', 'terraza', 'exterior', 'aire libre']);
  const asksGift = includesAny(q, ['regalo', 'regalar', 'cumple', 'obsequio']);
  const asksCombo = includesAny(q, ['combo', 'pack', 'promo', 'varias', 'surtido']);
  const asksStarter = includesAny(q, ['primera', 'empezar', 'arrancar', 'principiante', 'facil', 'resistente']);

  const scoredAll = eligible.map((product) => {
    const traits = classifyProduct(product);
    const price = Number(product.price) || 0;
    let score = 0;

    if (asksSubstrate) {
      score += traits.isSubstrate ? 18 : -2;
    } else if (traits.isSubstrate) {
      score -= 8;
    }

    if (sun === 'sol-directo') {
      if (traits.isCombo) score += 4;
      else if (traits.isSarracenia) score += 6;
      else if (traits.isVenus) score += 5;
      else if (traits.isDrosera) score += 2;
      else if (traits.isNepenthes) score -= 4;
      else if (traits.isPinguicula) score -= 2;
    } else if (sun === 'sol-parcial') {
      if (traits.isCombo) score += 5;
      else if (traits.isDrosera) score += 6;
      else if (traits.isVenus) score += 5;
      else if (traits.isPinguicula) score += 3;
      else if (traits.isSarracenia) score += 2;
      else if (traits.isNepenthes) score -= 1;
    } else if (sun === 'luz-brillante-sin-sol' || sun === 'interior-luminoso') {
      if (traits.isNepenthes) score += 8;
      else if (traits.isPinguicula) score += 7;
      else if (traits.isCombo) score -= 4;
      else if (traits.isDrosera) score += 4;
      else if (traits.isSarracenia) score -= 4;
      else if (traits.isVenus) score -= 3;
    }

    if (exp === 'principiante') {
      if (traits.isCombo && !traits.isCollector) score += 6;
      else if (traits.isDrosera && !traits.isCollector) score += 5;
      else if (traits.isVenus && !traits.isCollector) score += 3;
      else if (traits.isSarracenia && traits.isSmallOrMedium) score += 2;
      if (traits.isCollector || traits.isAdultOrLarge) score -= 3;
    } else if (exp === 'coleccionista') {
      if (traits.isCollector) score += 7;
      else if (traits.isSarracenia && traits.isAdultOrLarge) score += 5;
      else if (traits.isNepenthes) score += 5;
      else if (traits.isVenus && traits.isAdultOrLarge) score += 2;
      else if (traits.isCombo) score -= 1;
    }

    if (asksGift && (traits.isCombo || traits.isDrosera || traits.isVenus)) score += 4;
    if (asksCombo && traits.isCombo) score += 6;
    if (asksStarter && (traits.isCombo || traits.isDrosera || (traits.isVenus && traits.isSmallOrMedium))) score += 5;

    if (asksIndoor) {
      if (traits.isNepenthes) score += 6;
      else if (traits.isPinguicula) score += 5;
      else if (traits.isCombo) score -= 3;
      else if (traits.isDrosera) score += 3;
      else if (traits.isSarracenia) score -= 2;
    }
    if (asksBalcony) {
      if (traits.isCombo) score += 4;
      else if (traits.isDrosera || traits.isVenus) score += 4;
      else if (traits.isSarracenia && traits.isSmallOrMedium) score += 3;
    }
    if (asksPatio) {
      if (traits.isSarracenia && !traits.isCombo) score += 5;
      else if (traits.isVenus && !traits.isCombo) score += 3;
      else if (traits.isCombo) score += 3;
    }

    if (includesAny(q, ['venus', 'dionaea', 'atrapamoscas']) && traits.isVenus) score += 8;
    if (includesAny(q, ['drosera', 'capensis']) && traits.isDrosera) score += 8;
    if (includesAny(q, ['sarracenia', 'trompeta']) && traits.isSarracenia) score += 8;
    if (includesAny(q, ['nepenthes', 'jarro']) && traits.isNepenthes) score += 8;
    if (includesAny(q, ['pinguicula', 'grasilla']) && traits.isPinguicula) score += 8;
    if (includesAny(q, ['sawtooth']) && traits.haystack.includes('sawtooth')) score += 10;
    if (includesAny(q, ['bohemian', 'garnet']) && traits.haystack.includes('bohemian')) score += 10;
    if (includesAny(q, ['piranha']) && traits.haystack.includes('piranha')) score += 10;

    return {
      product,
      traits,
      price,
      score,
      inBudget: hasBudget ? price <= maxBudget : true,
    };
  });

  const withinBudget = hasBudget ? scoredAll.filter((entry) => entry.inBudget) : scoredAll;
  let picked;
  let overBudgetFallback = false;

  if (hasBudget && withinBudget.length === 0) {
    overBudgetFallback = true;
    picked = [...scoredAll]
      .sort((a, b) => a.price - b.price || b.score - a.score)
      .slice(0, 2);
  } else {
    picked = [...withinBudget]
      .sort((a, b) => b.score - a.score || a.price - b.price)
      .slice(0, 3);
  }

  const recommendations = picked.map((entry) => {
    const copy = buildRecommendationCopy(entry.product, entry.traits, {
      sunlight: sun,
      experience: exp,
    });
    return {
      productId: entry.product.id,
      reason: copy.reason,
      careSummary: copy.careSummary,
      product: formatDisplayProduct(entry.product),
    };
  });

  let intro = 'Según la guía botánica del vivero, estas opciones se adaptan mejor a tu espacio:';
  if (overBudgetFallback) {
    intro = `Hoy no hay opciones por debajo de ${formatArsPrice(maxBudget)}, así que te mostramos las alternativas más accesibles disponibles en catálogo:`;
  } else if (hasBudget) {
    intro = `Estas opciones disponibles entran dentro de tu tope de ${formatArsPrice(maxBudget)} y combinan con lo que buscás:`;
  }

  return {
    intro,
    recommendations,
    generalTip: 'Usá siempre agua de lluvia o destilada y confirmá disponibilidad actualizada por WhatsApp antes de retirar o coordinar envío en Tucumán.',
    mode: 'local-guide',
  };
}

export function buildLocalAdminCopy({
  target = 'product',
  name = '',
  species = '',
  category = '',
  price,
  note = '',
  existingDescription = '',
} = {}) {
  const isGallery = target === 'gallery';
  const cleanName = String(name || '').trim() || (isGallery ? 'Postales del vivero' : 'Ejemplar del vivero');
  const cleanSpecies = String(species || category || '').trim() || 'Planta carnívora';
  const cleanNote = String(note || '').trim();
  const cleanExisting = String(existingDescription || '').trim();
  const numericPrice = Number(price);
  const priceText = price !== '' && price !== null && price !== undefined && Number.isFinite(numericPrice) && numericPrice > 0
    ? formatArsPrice(numericPrice)
    : '';

  const genusTag = pickGenusKey(normalizePlainText(`${cleanName} ${cleanSpecies}`));
  const extraTag = genusTag ? ` #${genusTag.charAt(0).toUpperCase()}${genusTag.slice(1)}` : '';

  const suggestedTitle = cleanName.slice(0, 80);
  const description = cleanExisting
    ? cleanExisting.slice(0, 220)
    : isGallery
      ? `${cleanName} (${cleanSpecies}) cultivada en nuestro vivero de Tucumán${cleanNote ? `. ${cleanNote}` : ', aclimatada a la luz local'}.`.slice(0, 220)
      : `${cleanName} (${cleanSpecies}) aclimatada en Tucumán${cleanNote ? ` · ${cleanNote}` : ''}. Lista para sumar a tu colección con agua pura y buena luz.`.slice(0, 220);

  const altText = isGallery
    ? `${cleanName}, ${cleanSpecies} fotografiada en el vivero Carnívoras Tucumán.`.slice(0, 140)
    : `${cleanName} (${cleanSpecies}) en maceta de cultivo de Carnívoras Tucumán.`.slice(0, 140);

  const instagramCaption = [
    isGallery
      ? `${cleanName} hoy en el vivero: ${cleanSpecies} aclimatada al clima de Tucumán.`
      : `Disponible: ${cleanName}${priceText ? ` (${priceText})` : ''}.`,
    description,
    'Escribinos por WhatsApp para consultar stock actual, cuidados y retiro en San Miguel de Tucumán.',
    `#CarnivorasTucuman #PlantasCarnivoras #ViveroTucuman #Tucuman${extraTag}`,
  ].join('\n\n');

  const whatsappPitch = isGallery
    ? `Te comparto ${cleanName} (${cleanSpecies}), del vivero en Tucumán. ¿Querés consultar disponibilidad similar o cuidados?`
    : `Tenemos ${cleanName}${priceText ? ` a ${priceText}` : ''} (${cleanSpecies}).\nConsultame si querés reservar, ver fotos actuales o coordinar retiro en Tucumán.`;

  return {
    suggestedTitle,
    description,
    altText,
    instagramCaption,
    whatsappPitch,
    mode: 'local-guide',
  };
}
