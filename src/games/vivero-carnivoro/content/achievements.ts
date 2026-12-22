import { CompanionId } from './companions';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: 'venus' | 'water' | 'aura' | 'boss' | 'winter' | 'combo' | 'micro' | 'trophy';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'primer_nam',
    title: 'Primer ¡Ñam!',
    description: 'Atrapá tu primer insecto con la Venus tocando dos pelos sensores.',
    icon: 'venus',
  },
  {
    id: 'combo_10',
    title: 'Much Combo, Very Wow',
    description: 'Alcanzá un combo de 10 capturas seguidas.',
    icon: 'combo',
  },
  {
    id: 'modo_aura',
    title: '+1000 de Aura',
    description: 'Activá el Modo Neo-penthes por primera vez.',
    icon: 'aura',
  },
  {
    id: 'agua_pura',
    title: 'Zero Canilla',
    description: 'Juntá 10 gotas de lluvia o agua destilada en una partida.',
    icon: 'water',
  },
  {
    id: 'verano_45',
    title: 'This Is Fine (45 °C)',
    description: 'Llegá al Verano Tucumano (oleada 6).',
    icon: 'boss',
  },
  {
    id: 'jefe_primavera',
    title: 'Chau Mosquito Feo',
    description: 'Derrotá al jefe de Primavera en la oleada 5.',
    icon: 'boss',
  },
  {
    id: 'micro_maestro',
    title: 'Rey del Microjuego',
    description: 'Ganá un microjuego de 5 segundos.',
    icon: 'micro',
  },
  {
    id: 'latencia_pro',
    title: 'Guardián de la Latencia',
    description: 'Llegá al Invierno (oleada 16) cuidando las plantas dormidas.',
    icon: 'winter',
  },
  {
    id: 'vivero_campeon',
    title: 'Jardín de la República',
    description: 'Completá las 20 oleadas y ganá la partida.',
    icon: 'trophy',
  },
  {
    id: 'botanico_cauto',
    title: 'Ni un Cierre al Vicio',
    description: 'Superá una oleada sin cerrar ninguna Venus en vacío.',
    icon: 'venus',
  },
  {
    id: 'sarracenia_maestro',
    title: 'Tiro al Jarro',
    description: 'Embocá 3 insectos en los jarros de Sarracenia en una partida.',
    icon: 'combo',
  },
  {
    id: 'nepenthes_puro',
    title: 'Jarro de Lluvia Pura',
    description: 'Atrapá 3 gotas de lluvia o destilada directamente con Nepenthes.',
    icon: 'water',
  },
  {
    id: 'pinguicula_reflejos',
    title: 'Sustrato Impecable',
    description: 'Aplastá 5 mosquitas del sustrato con Pinguicula en una partida.',
    icon: 'venus',
  },
  {
    id: 'trio_companeros',
    title: 'Banda del Vivero',
    description: 'Jugá al menos una partida con cada uno de los 3 compañeros.',
    icon: 'aura',
  },
  {
    id: 'modo_dificil_pro',
    title: 'Viverista Extremo',
    description: 'Completá las 20 oleadas en dificultad Difícil.',
    icon: 'trophy',
  },
  {
    id: 'herbario_completo',
    title: 'Botánico de Tucumán',
    description: 'Descubrí al menos 6 fichas del Herbario de Carnívoras Tucumán.',
    icon: 'trophy',
  },
  {
    id: 'cazador_minijefes',
    title: 'Guardia de Media Estación',
    description: 'Derrotá a un Mini-Jefe temático en las oleadas 3, 8, 13 o 18.',
    icon: 'boss',
  },
  {
    id: 'cultivador_indoor',
    title: 'Maestro del LED',
    description: 'Superá al menos 3 oleadas en el escenario Cultivo Indoor LED.',
    icon: 'aura',
  },
  {
    id: 'sol_exterior',
    title: 'Bajo el Sol Tucumano',
    description: 'Superá al menos 3 oleadas en el escenario Patio Exterior al Sol.',
    icon: 'water',
  },
  {
    id: 'botanico_sabio',
    title: 'Enciclopedia del Vivero',
    description: 'Respondé correctamente 3 Retos Botánicos en una misma partida.',
    icon: 'trophy',
  },
];

const STORAGE_KEY = 'vivero_carnivoro_achievements_v1';
const PLAYED_COMPANIONS_KEY = 'vivero_carnivoro_companions_played_v1';

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(id: string): { unlockedNow: boolean; all: string[] } {
  const current = loadUnlockedAchievements();
  if (current.includes(id)) {
    return { unlockedNow: false, all: current };
  }
  const next = [...current, id];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return { unlockedNow: true, all: next };
}

export function recordCompanionPlayed(companionId: CompanionId): CompanionId[] {
  try {
    const raw = localStorage.getItem(PLAYED_COMPANIONS_KEY);
    const prev: string[] = raw ? JSON.parse(raw) : [];
    const set = new Set<CompanionId>(
      Array.isArray(prev)
        ? (prev.filter(
            (x) => x === 'ranita_tucu' || x === 'lagartija_chango' || x === 'aranita_tejedora'
          ) as CompanionId[])
        : []
    );
    set.add(companionId);
    const list = Array.from(set);
    localStorage.setItem(PLAYED_COMPANIONS_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [companionId];
  }
}
