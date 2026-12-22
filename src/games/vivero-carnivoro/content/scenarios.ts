/**
 * Registro extensible de escenarios para "Vivero Carnívoro".
 * Cada escenario define su estética visual, identidad botánica real y modificadores
 * mecánicos puros. Para agregar un nuevo escenario en el futuro, basta con añadir
 * una entrada a SCENARIOS y su capa visual correspondiente en renderBackground.ts.
 */

export type ScenarioId = 'invernadero' | 'indoor' | 'exterior' | (string & {});

export interface ScenarioMechanics {
  /** Multiplicador de evaporación/consumo de agua destilada en bandeja. */
  waterDrainMult: number;
  /** Multiplicador de recarga de sol durante el día (o por LED). */
  sunGainMult: number;
  /** Multiplicador de pérdida de sol al caer la noche. */
  sunDecayMult: number;
  /** Nivel mínimo de luz garantizado (ej. luces LED en indoor). */
  minSunLevel: number;
  /** Multiplicador de velocidad de insectos. */
  enemySpeedMult: number;
  /** Multiplicador de frecuencia de mosquitas del sustrato (Pinguicula). */
  gnatSpawnMult: number;
  /** Si caen gotas de lluvia natural. En indoor no llueve: solo agua destilada manual. */
  naturalRainEnabled: boolean;
  /** Multiplicador de frecuencia de gotas buenas (lluvia/destilada). */
  goodDropRateMult: number;
  /** Probabilidad relativa de que una gota aleatoria sea agua de canilla (0..1). */
  tapDropChance: number;
  /** Brisa ambiental base para desvíos suaves en exterior (px/s²). */
  ambientWindAccelX: number;
  /** Multiplicador de recarga de Aura. */
  auraChargeMult: number;
  /** Bonus de puntaje del escenario por sus condiciones. */
  scoreMult: number;
  /** Si el ciclo visual día/noche se reemplaza por iluminación LED estable. */
  artificialLight: boolean;
}

export interface ScenarioDefinition {
  id: 'invernadero' | 'indoor' | 'exterior';
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  accentColor: string;
  surfaceTint: string;
  mechanicSummary: string;
  easyTip: string;
  botanicalNote: string;
  mechanics: ScenarioMechanics;
}

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'invernadero',
    name: 'Invernadero Tucumano',
    shortName: 'Invernadero',
    badge: 'Clásico · Equilibrado',
    tagline: 'Vidrio luminoso con vista al Cerro San Javier',
    accentColor: '#15803D',
    surfaceTint: '#ECFDF5',
    mechanicSummary:
      'Ciclo natural de día y noche, lluvia y agua destilada equilibradas. Ideal para aprender el ritmo de las 4 estaciones.',
    easyTip:
      'Usá todas tus plantas: atrapá lluvia y agua destilada con Nepenthes y cuidá la latencia en invierno.',
    botanicalNote:
      'Un invernadero ventilado protege del viento fuerte y deja pasar buena luz solar todo el año.',
    mechanics: {
      waterDrainMult: 1.0,
      sunGainMult: 1.0,
      sunDecayMult: 1.0,
      minSunLevel: 15,
      enemySpeedMult: 1.0,
      gnatSpawnMult: 1.0,
      naturalRainEnabled: true,
      goodDropRateMult: 1.0,
      tapDropChance: 0.28,
      ambientWindAccelX: 0,
      auraChargeMult: 1.0,
      scoreMult: 1.0,
      artificialLight: false,
    },
  },
  {
    id: 'indoor',
    name: 'Cultivo Indoor LED',
    shortName: 'Indoor LED',
    badge: 'Luz fija · +Pinguicula',
    tagline: 'Estantería interior con lámparas LED full-spectrum',
    accentColor: '#7C3AED',
    surfaceTint: '#F5F3FF',
    mechanicSummary:
      'Luz LED constante (+15% fotosíntesis y +12% recarga de Aura). Sin lluvia natural (solo agua destilada) y +25% mosquitas del sustrato.',
    easyTip:
      'Prestá mucha atención a las Pinguiculas abajo: en interior salen más mosquitas negras del sustrato y suman puntos fáciles.',
    botanicalNote:
      'En cultivo indoor las lámparas LED reemplazan al sol, pero sin lluvia dependés 100% de agua destilada o de ósmosis (< 50 ppm).',
    mechanics: {
      waterDrainMult: 0.86,
      sunGainMult: 1.35,
      sunDecayMult: 0.3,
      minSunLevel: 74,
      enemySpeedMult: 0.98,
      gnatSpawnMult: 1.28,
      naturalRainEnabled: false,
      goodDropRateMult: 1.08,
      tapDropChance: 0.22,
      ambientWindAccelX: 0,
      auraChargeMult: 1.12,
      scoreMult: 1.05,
      artificialLight: true,
    },
  },
  {
    id: 'exterior',
    name: 'Patio Exterior al Sol',
    shortName: 'Exterior',
    badge: '+15% pts · Lluvia y brisa',
    tagline: 'Mesada abierta bajo el cielo de Tucumán',
    accentColor: '#B45309',
    surfaceTint: '#FFFBEB',
    mechanicSummary:
      'Sol directo fuerte (+35% carga solar) y +30% lluvia pura, pero el agua se evapora 25% más rápido y la brisa desvía levemente la honda (+15% pts).',
    easyTip:
      'Aprovechá las gotas de lluvia con Nepenthes para que no se seque la bandeja y apuntá la honda mirando la dirección de la brisa.',
    botanicalNote:
      'Al aire libre, Venus y Sarracenia reciben sol pleno y lluvia real, pero en el calor tucumano hay que vigilar el agua a diario.',
    mechanics: {
      waterDrainMult: 1.25,
      sunGainMult: 1.35,
      sunDecayMult: 0.95,
      minSunLevel: 12,
      enemySpeedMult: 1.07,
      gnatSpawnMult: 0.9,
      naturalRainEnabled: true,
      goodDropRateMult: 1.3,
      tapDropChance: 0.16,
      ambientWindAccelX: 115,
      auraChargeMult: 1.05,
      scoreMult: 1.15,
      artificialLight: false,
    },
  },
];

export const DEFAULT_SCENARIO_ID: ScenarioDefinition['id'] = 'invernadero';

export function isValidScenarioId(id: string): id is ScenarioDefinition['id'] {
  return SCENARIOS.some((s) => s.id === id);
}

export function getScenarioById(id: string | null | undefined): ScenarioDefinition {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}
