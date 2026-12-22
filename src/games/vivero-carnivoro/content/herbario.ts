import { PlantType } from './cards';

export interface PlantCareStats {
  light: string;
  water: string;
  dormancy: string;
  careLevel: string;
}

export interface HerbarioEntry {
  id: string;
  group: 'planta' | 'minijefe' | 'jefe';
  title: string;
  scientificOrSeason: string;
  plantIcon?: PlantType;
  careStats?: PlantCareStats;
  summary: string;
  careTip: string;
  unlockHint: string;
}

export const HERBARIO_ENTRIES: HerbarioEntry[] = [
  {
    id: 'venus',
    group: 'planta',
    title: 'Venus Atrapamoscas',
    scientificOrSeason: 'Dionaea muscipula',
    plantIcon: 'venus',
    careStats: {
      light: 'Sol directo 4–6 h',
      water: 'Bandeja destilada/lluvia',
      dormancy: 'Sí · Latencia invernal',
      careLevel: 'Media',
    },
    summary:
      'Su trampa se cierra cuando la presa roza los pelos sensores 2 veces en unos 20 a 30 segundos, evitando falsas alarmas por lluvia. Digiere en 5 a 12 días y cada trampa aguanta 3 a 5 cierres.',
    careTip:
      'Sol directo (4–6 h), bandeja con 1–2 cm de agua destilada o de lluvia (< 50 ppm), turba rubia sin abono con perlita, latencia invernal y jamás carne ni fertilizante.',
    unlockHint: 'Desbloqueada desde el inicio.',
  },
  {
    id: 'drosera',
    group: 'planta',
    title: 'Drosera (Rocío de Sol)',
    scientificOrSeason: 'Drosera capensis / D. spatulata',
    plantIcon: 'drosera',
    careStats: {
      light: 'Sol brillante o LED',
      water: 'Bandeja destilada/lluvia',
      dormancy: 'No (especies subtropicales)',
      careLevel: 'Fácil',
    },
    summary:
      'Sus tentáculos producen gotitas brillantes de mucílago pegajoso que inmovilizan insectos chicos y luego se curvan lentamente sobre la presa para digerirla.',
    careTip:
      'Mucha luz solar para mantener las gotas brillantes y riego constante por bandeja con agua libre de minerales (< 50 ppm).',
    unlockHint: 'Usá la Drosera en partida para desbloquearla.',
  },
  {
    id: 'sarracenia',
    group: 'planta',
    title: 'Sarracenia (Planta Trompeta)',
    scientificOrSeason: 'Sarracenia leucophylla / S. flava',
    plantIcon: 'sarracenia',
    careStats: {
      light: 'Sol pleno 6+ h',
      water: 'Bandeja destilada/lluvia',
      dormancy: 'Sí · Latencia invernal',
      careLevel: 'Media',
    },
    summary:
      'Originaria de Norteamérica: sus jarros verticales atraen insectos con néctar en el borde y pelos internos hacia abajo que impiden que vuelvan a trepar.',
    careTip:
      'Ama el sol pleno tucumano con agua pura constante en la bandeja inferior y necesita latencia invernal para brotar fuerte cada primavera.',
    unlockHint: 'Embocá un insecto en Sarracenia para desbloquearla.',
  },
  {
    id: 'nepenthes',
    group: 'planta',
    title: 'Nepenthes (Jarro Colgante)',
    scientificOrSeason: 'Nepenthes × ventrata / N. alata',
    plantIcon: 'nepenthes',
    careStats: {
      light: 'Luz filtrada brillante',
      water: 'Húmeda sin encharcar',
      dormancy: 'No · Tropical todo el año',
      careLevel: 'Media',
    },
    summary:
      'Planta tropical trepadora sin latencia invernal: sus zarcillos forman jarros colgantes con borde húmedo resbaladizo (peristoma) y tapita fija (opérculo) que protege del exceso de lluvia.',
    careTip:
      'Luz muy brillante filtrada (sin sol quemador de siesta), buena humedad ambiental, sustrato aireado de musgo Sphagnum y agua pura sin encharcar.',
    unlockHint: 'Atrapá un bicho o gota pura con Nepenthes para desbloquearla.',
  },
  {
    id: 'pinguicula',
    group: 'planta',
    title: 'Pinguicula (Grasilla)',
    scientificOrSeason: 'Pinguicula moranensis / P. gigantea',
    plantIcon: 'pinguicula',
    careStats: {
      light: 'Luz brillante indirecta',
      water: 'Agua pura, buen drenaje',
      dormancy: 'Reposo seco (mexicanas)',
      careLevel: 'Fácil',
    },
    summary:
      'Roseta de hojas pegajosas que atrapan insectos diminutos y sacan flores violetas o rosadas en tallos largos para no atrapar a sus polinizadores.',
    careTip:
      'Muy útil contra las mosquitas negras del sustrato (Sciaridae). Luz brillante indirecta, agua pura y sustrato bien drenado sin exceso de encharcamiento.',
    unlockHint: 'Aplastá una mosquita del sustrato con Pinguicula.',
  },
  {
    id: 'mini_moscon_polen',
    group: 'minijefe',
    title: 'Moscón del Polen',
    scientificOrSeason: 'Mini-Jefe de Primavera · Oleada 3',
    summary:
      'Visitante zumbador de media primavera: acelera en ráfagas cortas entre trampas para probar tu precisión con los 2 toques.',
    careTip:
      'Pintá mucílago con Drosera [2] en su recorrido para bajarle la velocidad o embocalo con Sarracenia [3].',
    unlockHint: 'Enfrentalo en la Oleada 3 (Primavera).',
  },
  {
    id: 'mini_avispa_siesta',
    group: 'minijefe',
    title: 'Avispa de la Siesta',
    scientificOrSeason: 'Mini-Jefe de Verano · Oleada 8',
    summary:
      'Aparece en plena siesta calurosa y arroja gotas de agua de canilla para confundir tu jarro de Nepenthes.',
    careTip:
      'Esquivá el agua de canilla con Nepenthes [4] y castigá su patrulla combinando Drosera + Sarracenia.',
    unlockHint: 'Enfrentala en la Oleada 8 (Verano Tucumano).',
  },
  {
    id: 'mini_polilla_sustrato',
    group: 'minijefe',
    title: 'Polilla del Sustrato',
    scientificOrSeason: 'Mini-Jefe de Otoño · Oleada 13',
    summary:
      'Revolotea sobre la mesada húmeda y agita el sustrato para despertar mosquitas (Sciaridae) en las Pinguiculas.',
    careTip:
      'Atendé primero las alertas de Pinguicula [5] y aprovechá la sinergia Pinguicula + Drosera para sumar Aura.',
    unlockHint: 'Enfrentala en la Oleada 13 (Otoño).',
  },
  {
    id: 'mini_tabanito_escarcha',
    group: 'minijefe',
    title: 'Tabanito de la Escarcha',
    scientificOrSeason: 'Mini-Jefe de Invierno · Oleada 18',
    summary:
      'Llega con el aire frío invernal e invoca exploradores veloces mientras parte de tus Venus descansan en latencia.',
    careTip:
      'Recordá que Nepenthes y Drosera siguen activas todo el invierno: usalas para proteger tus Venus dormidas.',
    unlockHint: 'Enfrentalo en la Oleada 18 (Invierno).',
  },
  {
    id: 'boss_mosquito_feo',
    group: 'jefe',
    title: 'Mosquito Feo',
    scientificOrSeason: 'Jefe de Primavera · Oleada 5',
    summary:
      'Estrella rockstar de primavera: por debajo del 50% de vida hace fintas en figura-8 cambiando de trampa objetivo.',
    careTip:
      'Frenalo con mucílago de Drosera para leer mejor su picada y cerrá la Venus justo al segundo toque.',
    unlockHint: 'Enfrentá al jefe de Primavera (Oleada 5).',
  },
  {
    id: 'boss_tabano_45',
    group: 'jefe',
    title: 'El Tábano de los 45 °C',
    scientificOrSeason: 'Jefe de Verano Tucumano · Oleada 10',
    summary:
      'Trae la siesta tucumana en pleno enero: suelta gotas tóxicas de agua de canilla mientras patrulla a toda velocidad.',
    careTip:
      'Dato real: a 45 °C el agua se evapora rápido, pero jamás reemplaces agua destilada por canilla.',
    unlockHint: 'Enfrentá al jefe de Verano Tucumano (Oleada 10).',
  },
  {
    id: 'boss_audrina',
    group: 'jefe',
    title: 'Audrina: ¡Alimentame!',
    scientificOrSeason: 'Jefe de Otoño · Oleada 15',
    summary:
      'Diva teatral del invernadero: despierta mosquitas del sustrato durante su patrulla para distraerte.',
    careTip:
      'Mantené limpias las Pinguiculas y combiná Drosera + Sarracenia cuando baje a picar.',
    unlockHint: 'Enfrentá al jefe de Otoño (Oleada 15).',
  },
  {
    id: 'boss_moscalero',
    group: 'jefe',
    title: 'Moscalero Moscalá',
    scientificOrSeason: 'Jefe de Invierno · Oleada 20',
    summary:
      'Comandante final del enjambre: invoca avispitas y moscas exploradoras mientras tus Venus entran en latencia invernal.',
    careTip:
      'En la naturaleza Venus y Sarracenia entran en latencia invernal; acá tus Venus descansan mientras las especies sin latencia (Nepenthes, Drosera tropical y Pinguicula) y los jarros de otoño defienden el vivero.',
    unlockHint: 'Enfrentá al jefe final de Invierno (Oleada 20).',
  },
];

const HERBARIO_STORAGE_KEY = 'vivero_carnivoro_herbario_v1';

export function loadHerbarioUnlocked(): string[] {
  const base = ['venus'];
  try {
    const raw = localStorage.getItem(HERBARIO_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return base;
    const set = new Set<string>([...base, ...parsed.filter((x) => typeof x === 'string')]);
    return Array.from(set);
  } catch {
    return base;
  }
}

export function unlockHerbarioEntry(id: string): { unlockedNow: boolean; all: string[] } {
  const current = loadHerbarioUnlocked();
  if (current.includes(id)) {
    return { unlockedNow: false, all: current };
  }
  const next = [...current, id];
  try {
    localStorage.setItem(HERBARIO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return { unlockedNow: true, all: next };
}
