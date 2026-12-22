import { CardEffect, PlantType } from './cards';

export type CultivarId =
  | 'dionaea_b52'
  | 'dionaea_red_dragon'
  | 'drosera_capensis_alba'
  | 'drosera_binata'
  | 'sarracenia_leucophylla_tarnok'
  | 'sarracenia_flava_rugelii';

export type EvolutionPlant = Extract<PlantType, 'venus' | 'drosera' | 'sarracenia'>;

export interface CultivarDefinition {
  id: CultivarId;
  plant: EvolutionPlant;
  unlockWave: 5 | 10 | 15;
  name: string;
  scientificName: string;
  tagline: string;
  description: string;
  visualNote: string;
  botanicalNote: string;
  accentColor: string;
  effect: CardEffect & {
    venusRadiusBonus?: number;
  };
}

export const CULTIVARS: CultivarDefinition[] = [
  // === OLEADA 5: EVOLUCIÓN DE VENUS (Dionaea muscipula) ===
  {
    id: 'dionaea_b52',
    plant: 'venus',
    unlockWave: 5,
    name: "Dionaea 'B52'",
    scientificName: 'Dionaea muscipula cv. B52',
    tagline: 'Mandíbula gigante de récord mundial',
    description: '+10 px radio de captura en Venus, +2 cierres de durabilidad y +25% puntaje Venus.',
    visualNote: 'Trampas XL verde intenso con cilios dorados alargados.',
    botanicalNote: 'El cultivar B52 produce algunas de las trampas más grandes del mundo (más de 5 cm).',
    accentColor: '#65C466',
    effect: {
      venusRadiusBonus: 10,
      venusDurabilityBonus: 2,
      venusScoreMult: 0.25,
    },
  },
  {
    id: 'dionaea_red_dragon',
    plant: 'venus',
    unlockWave: 5,
    name: "Dionaea 'Red Dragon'",
    scientificName: 'Dionaea muscipula cv. Akai Ryu',
    tagline: 'Carmesí volcánico cargador de Aura',
    description: '+35% velocidad de carga de Aura, rebrote Venus +45% más rápido y +15% pts Venus.',
    visualNote: 'Pecíolos y mandíbulas totalmente bordó-rubí con destello carmesí.',
    botanicalNote: 'Al sol pleno de Tucumán, Akai Ryu adquiere un rojo borgoña intenso desde los pecíolos hasta los cilios.',
    accentColor: '#E11D48',
    effect: {
      auraChargeMult: 0.35,
      venusRegrowSpeedMult: 0.45,
      venusScoreMult: 0.15,
    },
  },

  // === OLEADA 10: EVOLUCIÓN DE DROSERA ===
  {
    id: 'drosera_capensis_alba',
    plant: 'drosera',
    unlockWave: 10,
    name: "Drosera capensis 'Alba'",
    scientificName: 'Drosera capensis f. alba',
    tagline: 'Rocío cristalino expansivo',
    description: 'Zonas de mucílago +35% más amplias, duran +2,5 s extra y +12% puntaje total.',
    visualNote: 'Hojas acintadas verde-menta sin pigmento rojo y gotitas de rocío cristalino.',
    botanicalNote: 'Variedad albina sin antocianinas: sus gotitas brillan como diamantes bajo el sol.',
    accentColor: '#38BDF8',
    effect: {
      droseraRadiusMult: 0.35,
      droseraDurationBonus: 2.5,
      scoreMult: 0.12,
    },
  },
  {
    id: 'drosera_binata',
    plant: 'drosera',
    unlockWave: 10,
    name: "Drosera binata 'Dichotoma'",
    scientificName: 'Drosera binata var. dichotoma',
    tagline: 'Tentáculos bífidos ultra pegajosos',
    description: 'Mucílago frena casi en seco (+25%), ralentiza 15% a toda la plaga y +20% Aura.',
    visualNote: 'Hojas bífidas en "Y" tono bronce-esmeralda con gotas ámbar.',
    botanicalNote: 'Sus hojas bifurcadas forman redes pegajosas muy efectivas contra mosquitos y moscas pequeñas.',
    accentColor: '#F59E0B',
    effect: {
      droseraSlowBonus: 0.25,
      enemySlowMult: 0.15,
      auraChargeMult: 0.2,
    },
  },

  // === OLEADA 15: EVOLUCIÓN DE SARRACENIA ===
  {
    id: 'sarracenia_leucophylla_tarnok',
    plant: 'sarracenia',
    unlockWave: 15,
    name: "Sarracenia 'Tarnok'",
    scientificName: 'Sarracenia leucophylla cv. Tarnok',
    tagline: 'Jarro real de boca monumental',
    description: 'Boca de Sarracenia +35% más ancha, +25% puntaje total, +1 corazón máx. y cura +2.',
    visualNote: 'Trompeta nívea con venas rubí, capucha rizada y su famosa flor doble mutante carmesí.',
    botanicalNote: 'Famosa por sus flores dobles mutantes y trompetas otoñales blanco-carmesí.',
    accentColor: '#EC4899',
    effect: {
      sarraceniaCatchRadiusBonus: 0.35,
      scoreMult: 0.25,
      maxHpBonus: 1,
      healNow: 2,
    },
  },
  {
    id: 'sarracenia_flava_rugelii',
    plant: 'sarracenia',
    unlockWave: 15,
    name: 'Sarracenia flava Rugelii',
    scientificName: 'Sarracenia flava var. rugelii',
    tagline: 'Trompeta dorada supersónica',
    description: 'Potencia de honda +35%, +2,5 s de Modo Aura y +25% velocidad de carga de Aura.',
    visualNote: 'Tubo amarillo-lima brillante con la clásica mancha bordó en la garganta.',
    botanicalNote: 'Sus jarros amarillo-dorados con mancha bordó producen néctar con trazas del alcaloide coniína, que puede desorientar levemente a algunos insectos.',
    accentColor: '#EAB308',
    effect: {
      sarraceniaPowerMult: 0.35,
      auraDurationBonus: 2.5,
      auraChargeMult: 0.25,
    },
  },
];

export type ActiveCultivars = Partial<Record<EvolutionPlant, CultivarId>>;

export function getCultivarById(id: CultivarId): CultivarDefinition | undefined {
  return CULTIVARS.find((c) => c.id === id);
}

export function getEvolutionChoicesForWave(waveCleared: number): CultivarDefinition[] {
  if (waveCleared === 5 || waveCleared === 10 || waveCleared === 15) {
    return CULTIVARS.filter((c) => c.unlockWave === waveCleared);
  }
  return [];
}

// ============================================================
// RELIQUIAS DEL VIVERO (Equipables antes de empezar la partida)
// ============================================================

export type RelicId =
  | 'sustrato_turba_premium'
  | 'pulverizador_destilado'
  | 'lupa_botanica'
  | 'campana_vidrio'
  | 'bandeja_termica'
  | 'nepenthes_yungas_amuleto';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  tagline: string;
  description: string;
  unlockHint: string;
  starterUnlocked: boolean;
  accentColor: string;
  startingWater?: number;
  effect: CardEffect;
}

export const RELICS: RelicDefinition[] = [
  {
    id: 'sustrato_turba_premium',
    name: 'Sustrato de Turba Premium',
    tagline: 'Mezcla aireada 70/30',
    description: '+1 cierre de durabilidad en todas las Venus y rebrotan +25% más rápido.',
    unlockHint: 'Disponible desde el inicio.',
    starterUnlocked: true,
    accentColor: '#65C466',
    effect: {
      venusDurabilityBonus: 1,
      venusRegrowSpeedMult: 0.25,
    },
  },
  {
    id: 'pulverizador_destilado',
    name: 'Pulverizador Destilado',
    tagline: '0 ppm de minerales',
    description: 'Arrancás con 100% agua destilada, gotas puras rinden +25% y menos daño de canilla.',
    unlockHint: 'Disponible desde el inicio.',
    starterUnlocked: true,
    accentColor: '#38BDF8',
    startingWater: 100,
    effect: {
      waterGainMult: 0.25,
      tapDamageReduce: 1,
    },
  },
  {
    id: 'lupa_botanica',
    name: 'Lupa Botánica',
    tagline: 'Precisión de viverista',
    description: 'Pinguicula dura +0,6 s más, boca de Sarracenia +20% más ancha y +15% pts Venus.',
    unlockHint: 'Desbloqueo: alcanzá la Oleada 5 o lográ 20+ capturas en una partida.',
    starterUnlocked: false,
    accentColor: '#F472B6',
    effect: {
      pinguiculaWindowBonus: 0.6,
      sarraceniaCatchRadiusBonus: 0.2,
      venusScoreMult: 0.15,
    },
  },
  {
    id: 'campana_vidrio',
    name: 'Media Sombra 35%',
    tagline: 'Protección en siesta de 45 °C',
    description: '+1 corazón máximo desde el arranque y el sol baja 25% más lento.',
    unlockHint: 'Desbloqueo: superá la Oleada 10 (Jefe de Verano).',
    starterUnlocked: false,
    accentColor: '#A78BFA',
    effect: {
      maxHpBonus: 1,
      sunDecayMult: 0.25,
    },
  },
  {
    id: 'bandeja_termica',
    name: 'Bandeja de Riego Profunda',
    tagline: 'Método de bandeja (1–2 cm)',
    description: 'La barra de Aura carga +30% más rápido y el Modo Aura dura +2 s extra.',
    unlockHint: 'Desbloqueo: lográ un Combo x8+ o alcanzá la Oleada 12.',
    starterUnlocked: false,
    accentColor: '#F59E0B',
    effect: {
      auraChargeMult: 0.3,
      auraDurationBonus: 2,
    },
  },
  {
    id: 'nepenthes_yungas_amuleto',
    name: 'Zarcillo de las Yungas',
    tagline: 'Reliquia del cerro San Javier',
    description: 'Nepenthes +30% más ancho/ágil y zonas de Drosera +25% más grandes.',
    unlockHint: 'Desbloqueo: alcanzá la Oleada 15 o ganá una partida.',
    starterUnlocked: false,
    accentColor: '#10B981',
    effect: {
      nepenthesWidthBonus: 0.3,
      nepenthesSpeedMult: 0.25,
      droseraRadiusMult: 0.25,
    },
  },
];

export function getRelicById(id: RelicId | null | undefined): RelicDefinition | undefined {
  if (!id) return undefined;
  return RELICS.find((r) => r.id === id);
}

const RELICS_STORAGE_KEY = 'vivero_carnivoro_relics_v1';

export function getStarterRelicIds(): RelicId[] {
  return RELICS.filter((r) => r.starterUnlocked).map((r) => r.id);
}

export function loadUnlockedRelics(): RelicId[] {
  const starters = getStarterRelicIds();
  try {
    const raw = localStorage.getItem(RELICS_STORAGE_KEY);
    if (!raw) return starters;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return starters;
    const validIds = new Set<RelicId>(RELICS.map((r) => r.id));
    const merged = new Set<RelicId>(starters);
    for (const item of parsed) {
      if (typeof item === 'string' && validIds.has(item as RelicId)) {
        merged.add(item as RelicId);
      }
    }
    return Array.from(merged);
  } catch {
    return starters;
  }
}

export function saveUnlockedRelics(ids: RelicId[]): void {
  try {
    const merged = Array.from(new Set([...getStarterRelicIds(), ...ids]));
    localStorage.setItem(RELICS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

export function evaluateRelicUnlocksForRun(stats: {
  waveReached: number;
  enemiesDefeated: number;
  maxCombo: number;
  victory: boolean;
}): RelicId[] {
  const earned: RelicId[] = [];
  if (stats.waveReached >= 5 || stats.enemiesDefeated >= 20) {
    earned.push('lupa_botanica');
  }
  if (stats.waveReached >= 10 || stats.victory) {
    earned.push('campana_vidrio');
  }
  if (stats.maxCombo >= 8 || stats.waveReached >= 12) {
    earned.push('bandeja_termica');
  }
  if (stats.waveReached >= 15 || stats.victory) {
    earned.push('nepenthes_yungas_amuleto');
  }
  return earned;
}

export function unlockRelicsAndPersist(newlyEarned: RelicId[]): RelicId[] {
  const current = new Set<RelicId>(loadUnlockedRelics());
  const added: RelicId[] = [];
  for (const id of newlyEarned) {
    if (!current.has(id)) {
      current.add(id);
      added.push(id);
    }
  }
  if (added.length > 0) {
    saveUnlockedRelics(Array.from(current));
  }
  return added;
}

// ============================================================
// MUTADORES DE DESAFÍO (Riesgo / Recompensa en pantalla Setup)
// ============================================================

export type MutatorId = 'viento_zonda' | 'sequia_45c' | 'plaga_turbo' | 'trampas_fragiles';

export interface MutatorDefinition {
  id: MutatorId;
  name: string;
  badge: string;
  description: string;
  scoreBonus: number; // additive bonus: 0.25 -> +25% score
  waterDrainMult: number;
  enemySpeedMult: number;
  venusDurabilityPenalty: number;
  windAccelX: number; // px/s² horizontal wind deflection for drops & slingshot arcs
}

export const MUTATORS: MutatorDefinition[] = [
  {
    id: 'viento_zonda',
    name: 'Viento Zonda',
    badge: '+25% pts',
    description: 'Ráfagas laterales desvían gotas y lanzamientos de Sarracenia (¡ajustá tu puntería!).',
    scoreBonus: 0.25,
    waterDrainMult: 1,
    enemySpeedMult: 1,
    venusDurabilityPenalty: 0,
    windAccelX: 175,
  },
  {
    id: 'sequia_45c',
    name: 'Sequía 45 °C',
    badge: '+30% pts',
    description: 'El agua destilada se evapora 45% más rápido todo el año.',
    scoreBonus: 0.3,
    waterDrainMult: 1.45,
    enemySpeedMult: 1,
    venusDurabilityPenalty: 0,
    windAccelX: 0,
  },
  {
    id: 'plaga_turbo',
    name: 'Plaga Turbo',
    badge: '+25% pts',
    description: 'Todos los insectos vuelan 22% más rápido y atacan con más ritmo.',
    scoreBonus: 0.25,
    waterDrainMult: 1,
    enemySpeedMult: 1.22,
    venusDurabilityPenalty: 0,
    windAccelX: 0,
  },
  {
    id: 'trampas_fragiles',
    name: 'Trampas Delicadas',
    badge: '+20% pts',
    description: 'Cada trampa Venus tiene -1 cierre de durabilidad (¡prohibido cerrar en vacío!).',
    scoreBonus: 0.2,
    waterDrainMult: 1,
    enemySpeedMult: 1,
    venusDurabilityPenalty: 1,
    windAccelX: 0,
  },
];

export interface MutatorSummary {
  scoreBonus: number;
  scoreMult: number;
  waterDrainMult: number;
  enemySpeedMult: number;
  venusDurabilityPenalty: number;
  windAccelX: number;
}

export function computeMutatorSummary(activeIds: MutatorId[]): MutatorSummary {
  let scoreBonus = 0;
  let waterDrainMult = 1;
  let enemySpeedMult = 1;
  let venusDurabilityPenalty = 0;
  let windAccelX = 0;

  const unique = new Set(activeIds);
  for (const m of MUTATORS) {
    if (!unique.has(m.id)) continue;
    scoreBonus += m.scoreBonus;
    waterDrainMult *= m.waterDrainMult;
    enemySpeedMult *= m.enemySpeedMult;
    venusDurabilityPenalty += m.venusDurabilityPenalty;
    windAccelX += m.windAccelX;
  }

  return {
    scoreBonus,
    scoreMult: Number((1 + scoreBonus).toFixed(2)),
    waterDrainMult: Number(waterDrainMult.toFixed(2)),
    enemySpeedMult: Number(enemySpeedMult.toFixed(2)),
    venusDurabilityPenalty,
    windAccelX,
  };
}
