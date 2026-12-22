export type SeasonId = 'primavera' | 'verano' | 'otono' | 'invierno';

export type EnemyKind =
  | 'mosca_comun'
  | 'leeroy_mosquins'
  | 'mosquito_bizarrap'
  | 'nyan_fly'
  | 'mosquita_sustrato'
  | 'avispita_caida'
  | 'mini_moscon_polen'
  | 'mini_avispa_siesta'
  | 'mini_polilla_sustrato'
  | 'mini_tabanito_escarcha'
  | 'boss_mosquito_feo'
  | 'boss_tabano_45'
  | 'boss_audrina'
  | 'boss_moscalero';

export function isMiniBossKind(kind: EnemyKind): boolean {
  return (
    kind === 'mini_moscon_polen' ||
    kind === 'mini_avispa_siesta' ||
    kind === 'mini_polilla_sustrato' ||
    kind === 'mini_tabanito_escarcha'
  );
}

export interface SeasonMeta {
  id: SeasonId;
  name: string;
  subtitle: string;
  tempLabel: string;
  speedMult: number;
  waterDrainMult: number;
  dormancyActive: boolean;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  mountainFar: string;
  mountainNear: string;
}

export const SEASONS: Record<SeasonId, SeasonMeta> = {
  primavera: {
    id: 'primavera',
    name: 'Primavera',
    subtitle: 'Brotan las trampas en Tucumán',
    tempLabel: '24 °C',
    speedMult: 0.92,
    waterDrainMult: 0.85,
    dormancyActive: false,
    skyTop: '#4A7BC7',
    skyMid: '#86BBD8',
    skyBottom: '#F7D9A8',
    mountainFar: '#5D6E9E',
    mountainNear: '#3B6E52',
  },
  verano: {
    id: 'verano',
    name: 'Verano Tucumano',
    subtitle: '¡45 °C a la sombra, todo al palo!',
    tempLabel: '45 °C',
    speedMult: 1.24,
    waterDrainMult: 1.45,
    dormancyActive: false,
    skyTop: '#5E2750',
    skyMid: '#B94A62',
    skyBottom: '#FF9E64',
    mountainFar: '#6E355E',
    mountainNear: '#3B4D36',
  },
  otono: {
    id: 'otono',
    name: 'Otoño',
    subtitle: 'Atardecer violeta sobre el San Javier',
    tempLabel: '21 °C',
    speedMult: 1.08,
    waterDrainMult: 1.0,
    dormancyActive: false,
    skyTop: '#3E224C',
    skyMid: '#824670',
    skyBottom: '#E9976B',
    mountainFar: '#57365E',
    mountainNear: '#4D5A36',
  },
  invierno: {
    id: 'invierno',
    name: 'Invierno (Latencia)',
    subtitle: 'Las Venus duermen: ¡protegé el vivero!',
    tempLabel: '9 °C',
    speedMult: 1.12,
    waterDrainMult: 0.75,
    dormancyActive: true,
    skyTop: '#243050',
    skyMid: '#4E638E',
    skyBottom: '#C7D3E6',
    mountainFar: '#3B4A6E',
    mountainNear: '#2E4948',
  },
};

export interface WaveDefinition {
  wave: number; // 1..20
  season: SeasonId;
  title: string;
  durationSec: number;
  targetKills: number;
  spawnIntervalSec: number;
  maxConcurrent: number;
  enemies: EnemyKind[];
  boss?: EnemyKind;
  bossName?: string;
  bossQuote?: string;
  isMiniBoss?: boolean;
  hasMicrogameAfter: boolean;
}

export const WAVES: WaveDefinition[] = [
  // PRIMAVERA (1-5)
  {
    wave: 1,
    season: 'primavera',
    title: 'Primeras moscas en la mesada',
    durationSec: 26,
    targetKills: 7,
    spawnIntervalSec: 2.1,
    maxConcurrent: 4,
    enemies: ['mosca_comun', 'avispita_caida'],
    hasMicrogameAfter: false,
  },
  {
    wave: 2,
    season: 'primavera',
    title: 'Llegó el mucílago',
    durationSec: 28,
    targetKills: 9,
    spawnIntervalSec: 1.9,
    maxConcurrent: 5,
    enemies: ['mosca_comun', 'mosquito_bizarrap', 'mosquita_sustrato'],
    hasMicrogameAfter: false,
  },
  {
    wave: 3,
    season: 'primavera',
    title: 'Zumbido en el Jardín',
    durationSec: 30,
    targetKills: 11,
    spawnIntervalSec: 1.75,
    maxConcurrent: 5,
    enemies: ['mosca_comun', 'avispita_caida', 'mosquita_sustrato', 'nyan_fly'],
    boss: 'mini_moscon_polen',
    bossName: 'Moscón del Polen',
    bossQuote: '¡A puro zumbido primaveral, che!',
    isMiniBoss: true,
    hasMicrogameAfter: true,
  },
  {
    wave: 4,
    season: 'primavera',
    title: '¡Ojo con Leeroy!',
    durationSec: 32,
    targetKills: 13,
    spawnIntervalSec: 1.65,
    maxConcurrent: 6,
    enemies: ['mosca_comun', 'leeroy_mosquins', 'mosquito_bizarrap', 'mosquita_sustrato'],
    hasMicrogameAfter: false,
  },
  {
    wave: 5,
    season: 'primavera',
    title: 'Jefe de Primavera',
    durationSec: 40,
    targetKills: 12,
    spawnIntervalSec: 1.9,
    maxConcurrent: 6,
    enemies: ['mosca_comun', 'mosquito_bizarrap', 'avispita_caida'],
    boss: 'boss_mosquito_feo',
    bossName: 'Mosquito Feo',
    bossQuote: '¡Nadie tiene más estilo que yo en este vivero!',
    hasMicrogameAfter: false,
  },

  // VERANO TUCUMANO (6-10)
  {
    wave: 6,
    season: 'verano',
    title: 'Siesta de 45 °C',
    durationSec: 30,
    targetKills: 13,
    spawnIntervalSec: 1.55,
    maxConcurrent: 6,
    enemies: ['mosca_comun', 'leeroy_mosquins', 'avispita_caida', 'mosquito_bizarrap'],
    hasMicrogameAfter: true,
  },
  {
    wave: 7,
    season: 'verano',
    title: 'Humedad del San Javier',
    durationSec: 32,
    targetKills: 14,
    spawnIntervalSec: 1.5,
    maxConcurrent: 7,
    enemies: ['mosquito_bizarrap', 'nyan_fly', 'mosquita_sustrato', 'avispita_caida'],
    hasMicrogameAfter: false,
  },
  {
    wave: 8,
    season: 'verano',
    title: 'This is fine...',
    durationSec: 34,
    targetKills: 16,
    spawnIntervalSec: 1.4,
    maxConcurrent: 7,
    enemies: ['mosca_comun', 'leeroy_mosquins', 'nyan_fly', 'mosquita_sustrato'],
    boss: 'mini_avispa_siesta',
    bossName: 'Avispa de la Siesta',
    bossQuote: '¡Con 45 °C nadie duerme la siesta!',
    isMiniBoss: true,
    hasMicrogameAfter: false,
  },
  {
    wave: 9,
    season: 'verano',
    title: 'Tormenta de bichos',
    durationSec: 34,
    targetKills: 17,
    spawnIntervalSec: 1.35,
    maxConcurrent: 8,
    enemies: ['leeroy_mosquins', 'mosquito_bizarrap', 'avispita_caida', 'nyan_fly', 'mosquita_sustrato'],
    hasMicrogameAfter: true,
  },
  {
    wave: 10,
    season: 'verano',
    title: 'Jefe del Verano Tucumano',
    durationSec: 44,
    targetKills: 15,
    spawnIntervalSec: 1.7,
    maxConcurrent: 7,
    enemies: ['leeroy_mosquins', 'avispita_caida', 'mosquita_sustrato'],
    boss: 'boss_tabano_45',
    bossName: 'El Tábano de los 45 °C',
    bossQuote: '¡Che chango, a esta hora no sale ni la sombra!',
    hasMicrogameAfter: false,
  },

  // OTOÑO (11-15)
  {
    wave: 11,
    season: 'otono',
    title: 'Atardecer Violeta',
    durationSec: 32,
    targetKills: 16,
    spawnIntervalSec: 1.4,
    maxConcurrent: 7,
    enemies: ['mosca_comun', 'nyan_fly', 'avispita_caida', 'mosquita_sustrato'],
    hasMicrogameAfter: false,
  },
  {
    wave: 12,
    season: 'otono',
    title: 'Los Bizarrap-ados',
    durationSec: 34,
    targetKills: 18,
    spawnIntervalSec: 1.32,
    maxConcurrent: 8,
    enemies: ['mosquito_bizarrap', 'leeroy_mosquins', 'mosquita_sustrato', 'nyan_fly'],
    hasMicrogameAfter: true,
  },
  {
    wave: 13,
    season: 'otono',
    title: 'Lluvia de hojas y bichos',
    durationSec: 35,
    targetKills: 19,
    spawnIntervalSec: 1.28,
    maxConcurrent: 8,
    enemies: ['avispita_caida', 'mosca_comun', 'leeroy_mosquins', 'mosquito_bizarrap'],
    boss: 'mini_polilla_sustrato',
    bossName: 'Polilla del Sustrato',
    bossQuote: '¡Despertemos las mosquitas de otoño!',
    isMiniBoss: true,
    hasMicrogameAfter: false,
  },
  {
    wave: 14,
    season: 'otono',
    title: 'Último sol tibio',
    durationSec: 36,
    targetKills: 20,
    spawnIntervalSec: 1.24,
    maxConcurrent: 8,
    enemies: ['nyan_fly', 'leeroy_mosquins', 'mosquita_sustrato', 'avispita_caida', 'mosquito_bizarrap'],
    hasMicrogameAfter: false,
  },
  {
    wave: 15,
    season: 'otono',
    title: 'Jefa de Otoño',
    durationSec: 46,
    targetKills: 16,
    spawnIntervalSec: 1.6,
    maxConcurrent: 7,
    enemies: ['mosca_comun', 'nyan_fly', 'mosquita_sustrato'],
    boss: 'boss_audrina',
    bossName: 'Audrina: ¡Alimentame!',
    bossQuote: '¡Alimentame, chango! ¡Un bocado no alcanza!',
    hasMicrogameAfter: true,
  },

  // INVIERNO - LATENCIA (16-20)
  {
    wave: 16,
    season: 'invierno',
    title: 'Se viene la latencia',
    durationSec: 34,
    targetKills: 18,
    spawnIntervalSec: 1.32,
    maxConcurrent: 8,
    enemies: ['mosquita_sustrato', 'avispita_caida', 'mosquito_bizarrap', 'mosca_comun'],
    hasMicrogameAfter: false,
  },
  {
    wave: 17,
    season: 'invierno',
    title: 'Protegé las Venus dormidas',
    durationSec: 36,
    targetKills: 20,
    spawnIntervalSec: 1.25,
    maxConcurrent: 8,
    enemies: ['leeroy_mosquins', 'mosquita_sustrato', 'nyan_fly', 'avispita_caida'],
    hasMicrogameAfter: false,
  },
  {
    wave: 18,
    season: 'invierno',
    title: 'Frío en el Cerro',
    durationSec: 36,
    targetKills: 21,
    spawnIntervalSec: 1.2,
    maxConcurrent: 9,
    enemies: ['mosquito_bizarrap', 'leeroy_mosquins', 'nyan_fly', 'mosquita_sustrato', 'avispita_caida'],
    boss: 'mini_tabanito_escarcha',
    bossName: 'Tabanito de la Escarcha',
    bossQuote: '¡El frío del cerro no me frena!',
    isMiniBoss: true,
    hasMicrogameAfter: true,
  },
  {
    wave: 19,
    season: 'invierno',
    title: 'El último zumbido',
    durationSec: 38,
    targetKills: 23,
    spawnIntervalSec: 1.15,
    maxConcurrent: 9,
    enemies: ['leeroy_mosquins', 'mosquito_bizarrap', 'nyan_fly', 'avispita_caida', 'mosquita_sustrato'],
    hasMicrogameAfter: false,
  },
  {
    wave: 20,
    season: 'invierno',
    title: 'Gran Final del Vivero',
    durationSec: 52,
    targetKills: 20,
    spawnIntervalSec: 1.45,
    maxConcurrent: 8,
    enemies: ['leeroy_mosquins', 'mosquito_bizarrap', 'nyan_fly', 'mosquita_sustrato'],
    boss: 'boss_moscalero',
    bossName: 'Moscalero Moscalá',
    bossQuote: '¡Moscalero Moscalá! ¡Nadie frena mi enjambre supremo!',
    hasMicrogameAfter: false,
  },
];

export function getWaveDefinition(waveNumber: number): WaveDefinition {
  const clamped = Math.max(1, Math.min(WAVES.length, Math.round(waveNumber)));
  return WAVES[clamped - 1];
}
