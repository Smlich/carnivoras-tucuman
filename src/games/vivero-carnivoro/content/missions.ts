/**
 * Objetivos secundarios dinámicos por oleada ("Misión del Vivero").
 * Invitan al jugador a explorar distintas plantas y sinergias reales
 * de forma lúdica y opcional, otorgando una recompensa inmediata al completarse.
 */

export type WaveMissionKind =
  | 'drosera_synergy'
  | 'pure_water_catch'
  | 'sarracenia_dunk'
  | 'ecosystem_chain'
  | 'pinguicula_guard'
  | 'clean_venus';

export interface WaveMissionState {
  id: WaveMissionKind;
  title: string;
  shortLabel: string;
  target: number;
  progress: number;
  completed: boolean;
  failed: boolean;
  rewardScore: number;
  rewardAura: number;
  rewardWater: number;
}

export interface WaveMissionEvent {
  type:
    | 'drosera_synergy_catch'
    | 'pure_water_collected'
    | 'sarracenia_dunk'
    | 'ecosystem_count'
    | 'pinguicula_slap'
    | 'venus_empty_snap'
    | 'wave_cleared';
  value?: number;
}

const MISSION_REWARD = {
  score: 240,
  aura: 14,
  water: 10,
};

export function createWaveMission(
  wave: number,
  options: { hasSoilGnats: boolean; rng?: () => number }
): WaveMissionState {
  const rng = options.rng ?? Math.random;

  const pool: WaveMissionKind[] = ['drosera_synergy', 'pure_water_catch', 'sarracenia_dunk', 'ecosystem_chain', 'clean_venus'];
  if (options.hasSoilGnats) {
    pool.push('pinguicula_guard');
  }

  // Wave 1 starts with an approachable water or clean-venus mission; later waves rotate smoothly
  const kind: WaveMissionKind =
    wave === 1
      ? 'clean_venus'
      : wave === 2
        ? 'pure_water_catch'
        : pool[Math.floor(rng() * pool.length)];

  if (kind === 'drosera_synergy') {
    return {
      id: kind,
      title: 'Atrapá 2 bichos frenados por mucílago de Drosera',
      shortLabel: 'Sinergia Drosera',
      target: 2,
      progress: 0,
      completed: false,
      failed: false,
      rewardScore: MISSION_REWARD.score,
      rewardAura: MISSION_REWARD.aura,
      rewardWater: MISSION_REWARD.water,
    };
  }
  if (kind === 'pure_water_catch') {
    return {
      id: kind,
      title: 'Juntá 2 gotas de lluvia o agua destilada',
      shortLabel: 'Agua pura',
      target: 2,
      progress: 0,
      completed: false,
      failed: false,
      rewardScore: MISSION_REWARD.score,
      rewardAura: MISSION_REWARD.aura,
      rewardWater: MISSION_REWARD.water,
    };
  }
  if (kind === 'sarracenia_dunk') {
    return {
      id: kind,
      title: 'Embocá 2 insectos en los jarros de Sarracenia',
      shortLabel: 'Tiro a Sarracenia',
      target: 2,
      progress: 0,
      completed: false,
      failed: false,
      rewardScore: MISSION_REWARD.score,
      rewardAura: MISSION_REWARD.aura,
      rewardWater: MISSION_REWARD.water,
    };
  }
  if (kind === 'ecosystem_chain') {
    const ecoTarget = wave >= 8 ? 3 : 2;
    return {
      id: kind,
      title: `Encadená un Combo Ecosistema x${ecoTarget} (plantas distintas)`,
      shortLabel: `Ecosistema x${ecoTarget}`,
      target: ecoTarget,
      progress: 0,
      completed: false,
      failed: false,
      rewardScore: MISSION_REWARD.score,
      rewardAura: MISSION_REWARD.aura,
      rewardWater: MISSION_REWARD.water,
    };
  }
  if (kind === 'pinguicula_guard') {
    return {
      id: kind,
      title: 'Atrapá 2 mosquitas del sustrato con Pinguicula',
      shortLabel: 'Guardia Pinguicula',
      target: 2,
      progress: 0,
      completed: false,
      failed: false,
      rewardScore: MISSION_REWARD.score,
      rewardAura: MISSION_REWARD.aura,
      rewardWater: MISSION_REWARD.water,
    };
  }
  return {
    id: 'clean_venus',
    title: 'Superá la oleada sin cerrar ninguna Venus en vacío',
    shortLabel: 'Venus precisa',
    target: 1,
    progress: 0,
    completed: false,
    failed: false,
    rewardScore: MISSION_REWARD.score,
    rewardAura: MISSION_REWARD.aura,
    rewardWater: MISSION_REWARD.water,
  };
}

/**
 * Pure reducer that advances a WaveMissionState on gameplay events and reports
 * whether the mission just transitioned to completed on this exact event.
 */
export function advanceWaveMission(
  mission: WaveMissionState | null,
  event: WaveMissionEvent
): { next: WaveMissionState | null; completedNow: boolean } {
  if (!mission || mission.completed || mission.failed) {
    return { next: mission, completedNow: false };
  }

  if (mission.id === 'clean_venus') {
    if (event.type === 'venus_empty_snap') {
      return { next: { ...mission, failed: true }, completedNow: false };
    }
    if (event.type === 'wave_cleared') {
      return {
        next: { ...mission, progress: 1, completed: true },
        completedNow: true,
      };
    }
    return { next: mission, completedNow: false };
  }

  let nextProgress = mission.progress;
  if (mission.id === 'drosera_synergy' && event.type === 'drosera_synergy_catch') {
    nextProgress += 1;
  } else if (mission.id === 'pure_water_catch' && event.type === 'pure_water_collected') {
    nextProgress += 1;
  } else if (mission.id === 'sarracenia_dunk' && event.type === 'sarracenia_dunk') {
    nextProgress += 1;
  } else if (mission.id === 'pinguicula_guard' && event.type === 'pinguicula_slap') {
    nextProgress += 1;
  } else if (mission.id === 'ecosystem_chain' && event.type === 'ecosystem_count') {
    nextProgress = Math.max(nextProgress, event.value ?? 0);
  } else {
    return { next: mission, completedNow: false };
  }

  const clamped = Math.min(mission.target, nextProgress);
  const completedNow = clamped >= mission.target;
  return {
    next: {
      ...mission,
      progress: clamped,
      completed: completedNow,
    },
    completedNow,
  };
}
