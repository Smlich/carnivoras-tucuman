import { JokeCategory } from './jokes';

export type CardRarity = 'comun' | 'rara' | 'legendaria';

export type PlantType = 'venus' | 'drosera' | 'sarracenia' | 'nepenthes' | 'pinguicula';

export interface CardEffect {
  venusDurabilityBonus?: number;
  venusRegrowSpeedMult?: number;
  venusScoreMult?: number;
  droseraRadiusMult?: number;
  droseraSlowBonus?: number;
  droseraDurationBonus?: number;
  sarraceniaPowerMult?: number;
  sarraceniaCatchRadiusBonus?: number;
  nepenthesSpeedMult?: number;
  nepenthesWidthBonus?: number;
  pinguiculaWindowBonus?: number;
  pinguiculaBonusPoints?: number;
  waterGainMult?: number;
  tapDamageReduce?: number;
  auraChargeMult?: number;
  auraDurationBonus?: number;
  scoreMult?: number;
  maxHpBonus?: number;
  healNow?: number;
  sunDecayMult?: number;
  enemySlowMult?: number;
  synergyTag?: string;
}

export interface MemeCard {
  id: string;
  name: string;
  subtitle: string;
  rarity: CardRarity;
  category: JokeCategory;
  plantFocus: PlantType | 'vivero';
  description: string;
  botanicalNote: string;
  effect: CardEffect;
}

export const MEME_CARDS: MemeCard[] = [
  {
    id: 'los_estimuladores',
    name: 'Los Estimuladores',
    subtitle: 'Operativo mosca señuelo',
    rarity: 'rara',
    category: 'ar2000',
    plantFocus: 'venus',
    description: 'Las moscas se acercan más a las Venus y +25% puntos al cerrar en 2 toques.',
    botanicalNote: 'Las Venus atraen presas con néctar y borde rojizo.',
    effect: { venusScoreMult: 0.25, auraChargeMult: 0.15, synergyTag: 'venus_bait' },
  },
  {
    id: 'casados_esquejes',
    name: 'Casados con Esquejes',
    subtitle: '¡Cuidá la boleta del agua!',
    rarity: 'comun',
    category: 'ar2000',
    plantFocus: 'vivero',
    description: 'Cada gota de lluvia o destilada rinde +35% y te cura +1 salud.',
    botanicalNote: 'Juntar agua de lluvia es gratis y la mejor opción.',
    effect: { waterGainMult: 0.35, healNow: 1 },
  },
  {
    id: 'floricarnivora',
    name: 'Floricarnívora',
    subtitle: 'Flores violetas sobre el sustrato',
    rarity: 'comun',
    category: 'ar2000',
    plantFocus: 'pinguicula',
    description: 'Las mosquitas del sustrato duran +0,7 s más visibles y suman +30 pts.',
    botanicalNote: 'Las Pinguiculas sacan flores violetas o rosadas en tallos altos para no atrapar a sus polinizadores.',
    effect: { pinguiculaWindowBonus: 0.7, pinguiculaBonusPoints: 30 },
  },
  {
    id: 'vivero_maiameee',
    name: '¡Vivero, Maiameee!',
    subtitle: 'Carta dorada de lujo',
    rarity: 'legendaria',
    category: 'ar2010',
    plantFocus: 'vivero',
    description: '+35% puntaje total, +2 s de Modo Aura y cura +2 corazones.',
    botanicalNote: 'Con buen sol y humedad, tu colección brilla.',
    effect: { scoreMult: 0.35, auraDurationBonus: 2, healNow: 2 },
  },
  {
    id: 'sustrato_campeon',
    name: 'Sustrato Campeón',
    subtitle: 'Tres estrellas de turba y perlita',
    rarity: 'rara',
    category: 'ar2010',
    plantFocus: 'venus',
    description: '+2 cierres de durabilidad por trampa Venus y rebrotan 35% más rápido.',
    botanicalNote: 'Turba rubia sin abono + perlita mantiene las raíces oxigenadas y sanas.',
    effect: { venusDurabilityBonus: 2, venusRegrowSpeedMult: 0.35 },
  },
  {
    id: 'session_53',
    name: 'Session #53 del Néctar',
    subtitle: 'Beat pegajoso',
    rarity: 'rara',
    category: 'ar2010',
    plantFocus: 'drosera',
    description: 'Las zonas de mucílago de Drosera son 30% más grandes y frenan mucho más.',
    botanicalNote: 'Cada tentáculo segrega una gota de mucílago pegajoso y luego enzimas para digerir la presa.',
    effect: { droseraRadiusMult: 0.3, droseraSlowBonus: 0.2 },
  },
  {
    id: 'never_gonna_fly',
    name: 'Never Gonna Let You Fly',
    subtitle: 'Sinergia Drosera + Venus',
    rarity: 'legendaria',
    category: 'intl2000',
    plantFocus: 'drosera',
    description: 'El mucílago dura +3 s extra y frena 20% a todos los insectos del vivero.',
    botanicalNote: 'Las hojas de Drosera se enrollan alrededor de la presa.',
    effect: { droseraDurationBonus: 3, enemySlowMult: 0.2, synergyTag: 'sticky_combo' },
  },
  {
    id: 'over_9000',
    name: 'Pelos Sensores +9000',
    subtitle: 'Reflejos de otro planeta',
    rarity: 'rara',
    category: 'intl2000',
    plantFocus: 'venus',
    description: 'Las trampas Venus rebrotan 50% más rápido y cargan +25% más Aura.',
    botanicalNote: 'Los pelos sensores disparan impulsos eléctricos: 2 toques en 20 a 30 s cierran la trampa.',
    effect: { venusRegrowSpeedMult: 0.5, auraChargeMult: 0.25 },
  },
  {
    id: 'matriz_verde',
    name: 'Neo-penthes Deluxe',
    subtitle: 'Esquivando minerales',
    rarity: 'legendaria',
    category: 'intl2000',
    plantFocus: 'nepenthes',
    description: 'El jarro de Nepenthes es +35% más ancho, se mueve más ágil y +2,5 s de Aura.',
    botanicalNote: 'El peristoma húmedo de Nepenthes es ultra resbaladizo.',
    effect: { nepenthesWidthBonus: 0.35, nepenthesSpeedMult: 0.28, auraDurationBonus: 2.5 },
  },
  {
    id: 'doge_sustrato',
    name: 'Much Trap, Very Wow',
    subtitle: 'Sello de calidad perruna',
    rarity: 'comun',
    category: 'intl2010',
    plantFocus: 'drosera',
    description: 'Mucílago +20% más grande y +2 s de duración en pantalla.',
    botanicalNote: 'Con buena luz y agua pura en bandeja, la Drosera produce abundantes gotitas de mucílago.',
    effect: { droseraRadiusMult: 0.2, droseraDurationBonus: 2 },
  },
  {
    id: 'this_is_fine',
    name: 'Taza "This Is Fine"',
    subtitle: 'Calma en los 45 °C',
    rarity: 'rara',
    category: 'intl2010',
    plantFocus: 'sarracenia',
    description: 'Los jarros de Sarracenia tienen boca +30% más ancha y el sol baja 25% más lento.',
    botanicalNote: 'La Sarracenia tolera el calor fuerte si tiene bandeja de agua.',
    effect: { sarraceniaCatchRadiusBonus: 0.3, sunDecayMult: 0.25 },
  },
  {
    id: 'guardia_latencia',
    name: 'Guardia de la Latencia',
    subtitle: 'Se viene el invierno',
    rarity: 'rara',
    category: 'intl2010',
    plantFocus: 'vivero',
    description: '+1 corazón máximo, cura +2 ahora y reduce el daño del agua de canilla.',
    botanicalNote: 'Cuidar el reposo invernal asegura un vivero sano todo el año.',
    effect: { maxHpBonus: 1, healNow: 2, tapDamageReduce: 1 },
  },
  {
    id: 'planta_tranqui',
    name: 'Planta Tranqui',
    subtitle: 'Chill guy del invernadero',
    rarity: 'comun',
    category: 'actual',
    plantFocus: 'vivero',
    description: 'Frena a los insectos un 12% y regenera +1 corazón al terminar cada estación.',
    botanicalNote: 'La paciencia es el mejor secreto de todo cultivador.',
    effect: { enemySlowMult: 0.12, healNow: 1 },
  },
  {
    id: 'mas_mil_aura',
    name: '+1000 de Aura',
    subtitle: 'Cine botánico absoluto',
    rarity: 'legendaria',
    category: 'actual',
    plantFocus: 'vivero',
    description: 'La barra de Aura se llena 45% más rápido y da +25% puntaje extra.',
    botanicalNote: 'La fotosíntesis les da energía; los insectos solo aportan nitrógeno y minerales que faltan en suelos pobres.',
    effect: { auraChargeMult: 0.45, scoreMult: 0.25 },
  },
  {
    id: 'trampini_carnivorini',
    name: 'Trampini Carnivorini',
    subtitle: 'Brainrot de rebrote veloz',
    rarity: 'comun',
    category: 'actual',
    plantFocus: 'venus',
    description: '+1 cierre de durabilidad a cada Venus y +20% velocidad de rebrote.',
    botanicalNote: 'Cada brote nuevo nace desde el rizoma central.',
    effect: { venusDurabilityBonus: 1, venusRegrowSpeedMult: 0.2 },
  },
  {
    id: 'sanguche_milanga',
    name: 'Sánguche de Milanga',
    subtitle: 'Completo con ají tucumano',
    rarity: 'legendaria',
    category: 'tucuman',
    plantFocus: 'vivero',
    description: '+2 corazones máximos, cura total, +20% puntos y potencia de honda +25%.',
    botanicalNote: 'El combustible oficial del viverista tucumano (¡solo para humanos!).',
    effect: { maxHpBonus: 2, healNow: 5, scoreMult: 0.2, sarraceniaPowerMult: 0.25 },
  },
  {
    id: 'brisa_san_javier',
    name: 'Brisa del San Javier',
    subtitle: 'Aire fresco de las yungas',
    rarity: 'comun',
    category: 'tucuman',
    plantFocus: 'nepenthes',
    description: 'Nepenthes se desliza 30% más rápido y el agua rinde +20% más.',
    botanicalNote: 'La humedad de las yungas le sienta genial a las Nepenthes.',
    effect: { nepenthesSpeedMult: 0.3, waterGainMult: 0.2 },
  },
  {
    id: 'tormenta_tucumana',
    name: 'Tormenta de Verano',
    subtitle: 'Lluvia pura del norte',
    rarity: 'rara',
    category: 'tucuman',
    plantFocus: 'vivero',
    description: 'Las gotas de lluvia valen +50% y reducen el daño de canilla.',
    botanicalNote: 'Aprovechá las tormentas tucumanas para juntar bidones de lluvia.',
    effect: { waterGainMult: 0.5, tapDamageReduce: 1 },
  },
  {
    id: 'honda_jarro_pro',
    name: 'Honda de Sarracenia Pro',
    subtitle: 'Tiro parabólico maestro',
    rarity: 'comun',
    category: 'botanica',
    plantFocus: 'sarracenia',
    description: 'Lanzamiento más firme (+25%) y embocar en jarro suma +20% puntos.',
    botanicalNote: 'Las Sarracenias tienen pelos apuntando hacia abajo para que no escapen.',
    effect: { sarraceniaPowerMult: 0.25, sarraceniaCatchRadiusBonus: 0.2, scoreMult: 0.1 },
  },
  {
    id: 'musgo_sphagnum',
    name: 'Musgo Sphagnum Vivo',
    subtitle: 'Esponja natural de humedad',
    rarity: 'comun',
    category: 'botanica',
    plantFocus: 'pinguicula',
    description: 'Pinguicula atrapa más fácil (+0,5 s) y el sol se aprovecha mejor.',
    botanicalNote: 'El musgo Sphagnum retiene agua con buena aireación y acidez natural, sin abono.',
    effect: { pinguiculaWindowBonus: 0.5, sunDecayMult: 0.2 },
  },
  {
    id: 'filtro_osmosis',
    name: 'Filtro de Ósmosis Casero',
    subtitle: 'Chau minerales pesados',
    rarity: 'rara',
    category: 'botanica',
    plantFocus: 'vivero',
    description: 'El agua de canilla hace menos daño y cada gota buena da +25% agua.',
    botanicalNote: 'Las carnívoras necesitan agua por debajo de 50 ppm de minerales.',
    effect: { tapDamageReduce: 1, waterGainMult: 0.25, healNow: 1 },
  },
  {
    id: 'jarro_turbo_aura',
    name: 'Jarro Turbo Aura',
    subtitle: 'Sinergia Sarracenia + Modo Aura',
    rarity: 'rara',
    category: 'actual',
    plantFocus: 'sarracenia',
    description: 'Embocar en Sarracenia durante Modo Aura suma +50% puntos y recarga Aura más rápido.',
    botanicalNote: 'Las Sarracenias digieren varias presas a la vez en el fondo del jarro.',
    effect: { sarraceniaPowerMult: 0.2, auraChargeMult: 0.2, synergyTag: 'sarracenia_aura' },
  },
  {
    id: 'trompeta_tucumana',
    name: 'Trompeta del Cerro',
    subtitle: 'Puntería de las yungas',
    rarity: 'comun',
    category: 'tucuman',
    plantFocus: 'sarracenia',
    description: 'Boca de Sarracenia +25% más ancha y lanzamientos +15% más veloces.',
    botanicalNote: 'A las Sarracenias se les dice plantas trompeta por la forma de sus hojas.',
    effect: { sarraceniaCatchRadiusBonus: 0.25, sarraceniaPowerMult: 0.15 },
  },
  {
    id: 'lluvia_de_jarro',
    name: 'Cosecha de Yungas',
    subtitle: 'Sinergia Nepenthes + Agua Pura',
    rarity: 'rara',
    category: 'tucuman',
    plantFocus: 'nepenthes',
    description: 'Atrapar lluvia o destilada con Nepenthes suma +30% agua extra y carga Aura.',
    botanicalNote: 'La tapita (opérculo) de Nepenthes evita que la lluvia diluya demasiado sus enzimas.',
    effect: { waterGainMult: 0.3, nepenthesWidthBonus: 0.2, synergyTag: 'nepenthes_water' },
  },
  {
    id: 'peristoma_jabonoso',
    name: 'Peristoma Resbaladizo',
    subtitle: 'Tobogán botánico',
    rarity: 'comun',
    category: 'botanica',
    plantFocus: 'nepenthes',
    description: 'Nepenthes es +25% más ancho y se desplaza 20% más ágil por el riel.',
    botanicalNote: 'El borde del jarro retiene una película microscópica de agua que hace patinar insectos.',
    effect: { nepenthesWidthBonus: 0.25, nepenthesSpeedMult: 0.2 },
  },
  {
    id: 'rocio_pinguicula',
    name: 'Combo de Sustrato',
    subtitle: 'Sinergia Pinguicula + Drosera',
    rarity: 'rara',
    category: 'botanica',
    plantFocus: 'pinguicula',
    description: 'Aplastar mosquitas con mucílago activo en pantalla da +45% puntos y Aura extra.',
    botanicalNote: 'Pinguicula y Drosera son el dúo clásico contra moscas del sustrato en viveros.',
    effect: { pinguiculaWindowBonus: 0.45, pinguiculaBonusPoints: 40, synergyTag: 'pinguicula_drosera' },
  },
  {
    id: 'roseta_relampago',
    name: 'Roseta Relámpago',
    subtitle: 'Reflejos de tierra húmeda',
    rarity: 'comun',
    category: 'actual',
    plantFocus: 'pinguicula',
    description: 'Pinguicula suma +45 pts por mosquita y carga +15% más Aura.',
    botanicalNote: 'Sus hojas grasosas atrapan decenas de mosquitas diminutas por semana.',
    effect: { pinguiculaBonusPoints: 45, auraChargeMult: 0.15 },
  },
  {
    id: 'rocio_san_javier',
    name: 'Rocío del Cerro',
    subtitle: 'Humedad tucumana en gotitas',
    rarity: 'comun',
    category: 'tucuman',
    plantFocus: 'drosera',
    description: 'Zonas de Drosera +20% más amplias y duran +1,5 s extra en el aire.',
    botanicalNote: 'Las Droseras producen más mucílago brillante cuando reciben buena luz y humedad.',
    effect: { droseraRadiusMult: 0.2, droseraDurationBonus: 1.5 },
  },
];

export const CARD_SYNERGY_PARTNERS: Record<string, string[]> = {
  never_gonna_fly: ['los_estimuladores', 'rocio_pinguicula'],
  los_estimuladores: ['never_gonna_fly', 'session_53', 'rocio_san_javier'],
  session_53: ['los_estimuladores', 'rocio_pinguicula'],
  rocio_san_javier: ['los_estimuladores', 'rocio_pinguicula'],
  rocio_pinguicula: ['session_53', 'never_gonna_fly', 'rocio_san_javier', 'doge_sustrato'],
  jarro_turbo_aura: ['mas_mil_aura', 'matriz_verde', 'vivero_maiameee'],
  mas_mil_aura: ['jarro_turbo_aura', 'matriz_verde'],
  lluvia_de_jarro: ['tormenta_tucumana', 'casados_esquejes', 'filtro_osmosis'],
  tormenta_tucumana: ['lluvia_de_jarro'],
  casados_esquejes: ['lluvia_de_jarro'],
};

export interface CardSynergyInfo {
  /** Which plants synergize cleanly with this card */
  plants: Array<PlantType | 'aura' | 'agua'>;
  /** Short clear label shown in all difficulties (e.g. "Drosera + Venus") */
  pairLabel: string;
  /** Easy-mode coaching explaining WHY they synergize and HOW to profit from it */
  easyWhyAndHow: string;
}

export function getCardSynergyInfo(card: MemeCard): CardSynergyInfo {
  const tag = card.effect.synergyTag;
  if (tag === 'venus_bait' || card.plantFocus === 'venus') {
    return {
      plants: ['drosera', 'venus'],
      pairLabel: 'Drosera + Venus',
      easyWhyAndHow:
        'Frená primero al bicho con el mucílago de Drosera [2] para que toque 2 veces los pelos de la Venus [1] sin apuro: ganás +50% puntos y más Aura.',
    };
  }
  if (tag === 'sticky_combo' || card.plantFocus === 'drosera') {
    return {
      plants: ['drosera', 'venus', 'sarracenia'],
      pairLabel: 'Drosera + Venus / Sarracenia',
      easyWhyAndHow:
        'Pintá mucílago con Drosera [2] en el camino del insecto: al quedar pegajoso es facilísimo atraparlo con Venus [1] (+50% pts) o embocarlo en Sarracenia [3] (+40% pts).',
    };
  }
  if (tag === 'sarracenia_aura' || card.plantFocus === 'sarracenia') {
    return {
      plants: ['sarracenia', 'drosera', 'aura'],
      pairLabel: 'Sarracenia + Drosera / Modo Aura',
      easyWhyAndHow:
        'Lanzá bichos pegajosos (de Drosera) o embocá durante Modo Aura [R/Y] en los jarros de Sarracenia [3]: sumás tiro con efecto (+40% a +65% pts).',
    };
  }
  if (tag === 'nepenthes_water' || card.plantFocus === 'nepenthes') {
    return {
      plants: ['nepenthes', 'drosera', 'agua'],
      pairLabel: 'Nepenthes + Agua Pura / Drosera',
      easyWhyAndHow:
        'Deslizá Nepenthes [4] bajo gotas de lluvia/destilada para mantener hidratado el vivero, o atrapá bichos frenados por Drosera para +45% pts.',
    };
  }
  if (tag === 'pinguicula_drosera' || card.plantFocus === 'pinguicula') {
    return {
      plants: ['pinguicula', 'drosera'],
      pairLabel: 'Pinguicula + Drosera',
      easyWhyAndHow:
        'Dejá mucílago de Drosera [2] activo en pantalla y tocá rápido las alertas de Pinguicula [5]: ese dúo contra mosquitas suma +35% a +65% pts y Aura extra.',
    };
  }
  return {
    plants: ['nepenthes', 'aura'],
    pairLabel: 'Todo el Vivero + Combo Ecosistema',
    easyWhyAndHow:
      'Alterná entre 2 o más plantas distintas durante tu racha (Combo Ecosistema) para potenciar esta mejora con puntos, Agua y Aura extra.',
  };
}

/**
 * Generates 2-3 ultra-scannable stat badges for a card so school-age players understand
 * the exact benefit in 1 second before reading the full description.
 */
export function getCardEffectChips(card: MemeCard): Array<{ label: string; tone: 'nature' | 'water' | 'aura' | 'sun' | 'stat' }> {
  const e = card.effect;
  const chips: Array<{ label: string; tone: 'nature' | 'water' | 'aura' | 'sun' | 'stat' }> = [];
  if (e.venusDurabilityBonus) chips.push({ label: `+${e.venusDurabilityBonus} cierres Venus`, tone: 'nature' });
  if (e.venusRegrowSpeedMult) chips.push({ label: `+${Math.round(e.venusRegrowSpeedMult * 100)}% rebrote`, tone: 'nature' });
  if (e.venusScoreMult) chips.push({ label: `+${Math.round(e.venusScoreMult * 100)}% pts Venus`, tone: 'stat' });
  if (e.droseraRadiusMult) chips.push({ label: `+${Math.round(e.droseraRadiusMult * 100)}% mucílago`, tone: 'nature' });
  if (e.droseraDurationBonus) chips.push({ label: `+${e.droseraDurationBonus}s mucílago`, tone: 'nature' });
  if (e.sarraceniaCatchRadiusBonus) chips.push({ label: `+${Math.round(e.sarraceniaCatchRadiusBonus * 100)}% boca jarro`, tone: 'nature' });
  if (e.sarraceniaPowerMult) chips.push({ label: `+${Math.round(e.sarraceniaPowerMult * 100)}% honda`, tone: 'stat' });
  if (e.nepenthesWidthBonus) chips.push({ label: `+${Math.round(e.nepenthesWidthBonus * 100)}% ancho jarro`, tone: 'nature' });
  if (e.nepenthesSpeedMult) chips.push({ label: `+${Math.round(e.nepenthesSpeedMult * 100)}% agilidad`, tone: 'stat' });
  if (e.pinguiculaWindowBonus) chips.push({ label: `+${e.pinguiculaWindowBonus}s ventana`, tone: 'nature' });
  if (e.pinguiculaBonusPoints) chips.push({ label: `+${e.pinguiculaBonusPoints} pts mosquita`, tone: 'stat' });
  if (e.waterGainMult) chips.push({ label: `+${Math.round(e.waterGainMult * 100)}% agua pura`, tone: 'water' });
  if (e.tapDamageReduce) chips.push({ label: 'Escudo canilla', tone: 'water' });
  if (e.auraChargeMult) chips.push({ label: `+${Math.round(e.auraChargeMult * 100)}% carga Aura`, tone: 'aura' });
  if (e.auraDurationBonus) chips.push({ label: `+${e.auraDurationBonus}s Modo Aura`, tone: 'aura' });
  if (e.scoreMult) chips.push({ label: `+${Math.round(e.scoreMult * 100)}% puntaje`, tone: 'sun' });
  if (e.maxHpBonus) chips.push({ label: `+${e.maxHpBonus} salud máx.`, tone: 'nature' });
  if (e.healNow) chips.push({ label: `Cura +${e.healNow} ♥`, tone: 'nature' });
  if (e.sunDecayMult) chips.push({ label: `Sol dura +${Math.round(e.sunDecayMult * 100)}%`, tone: 'sun' });
  if (e.enemySlowMult) chips.push({ label: `-${Math.round(e.enemySlowMult * 100)}% vel. bichos`, tone: 'aura' });
  return chips.slice(0, 3);
}

export function rollMemeCards(
  ownedCardIds: string[],
  count = 3,
  rng: () => number = Math.random
): MemeCard[] {
  const pool = [...MEME_CARDS];
  const chosen: MemeCard[] = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    // Weighted rarity roll: 56% comun, 32% rara, 12% legendaria
    const roll = rng();
    let targetRarity: CardRarity = 'comun';
    if (roll > 0.88) targetRarity = 'legendaria';
    else if (roll > 0.56) targetRarity = 'rara';

    let candidates = pool.filter((c) => c.rarity === targetRarity && !ownedCardIds.includes(c.id));
    if (candidates.length === 0) {
      candidates = pool.filter((c) => !ownedCardIds.includes(c.id));
    }
    if (candidates.length === 0) {
      candidates = pool;
    }
    const pick = candidates[Math.floor(rng() * candidates.length)];
    chosen.push(pick);
    const idx = pool.findIndex((c) => c.id === pick.id);
    if (idx >= 0) pool.splice(idx, 1);
  }

  return chosen;
}
