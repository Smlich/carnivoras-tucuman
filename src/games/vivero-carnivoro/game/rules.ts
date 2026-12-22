import { CardEffect, MemeCard } from '../content/cards';
import { CompanionId, getCompanionById } from '../content/companions';
import {
  ActiveCultivars,
  computeMutatorSummary,
  getCultivarById,
  getRelicById,
  MutatorId,
  RelicId,
} from '../content/cultivarsAndRelics';
import { getWaveDefinition, SEASONS } from '../content/waves';
import { Difficulty, sanitizeSubmitPayload, SubmitScorePayload } from '../services/leaderboard';
import { AggregatedModifiers, BugEntity, DropKind, VenusTrap } from './types';

export const WORLD_W = 1000;
export const WORLD_H = 620;
export const FIXED_DT = 1 / 60;
export const MAX_WAVE = 20;
export const BASE_VENUS_DURABILITY = 4;
export const BASE_AURA_DURATION = 8;
export const COMBO_DECAY_WINDOW = 4.2;
export const SARRACENIA_QUICK_COOLDOWN = 0.55;
export const SLINGSHOT_GRAVITY = 520;
export const SLINGSHOT_BASE_POWER = 5.2;
export const NECTAR_LURE_COOLDOWN = 8.5;
export const NECTAR_LURE_DURATION = 4.2;
export const NECTAR_LURE_RADIUS = 235;

export function computeSlingshotVelocity(
  startX: number,
  startY: number,
  currX: number,
  currY: number,
  powerMult = 1
): { vx: number; vy: number; speed: number } {
  const dx = startX - currX;
  const dy = startY - currY;
  const power = SLINGSHOT_BASE_POWER * Math.max(0.5, powerMult);
  const vx = Math.max(-720, Math.min(720, dx * power));
  const vy = Math.max(-680, Math.min(480, dy * power));
  return { vx, vy, speed: Math.hypot(vx, vy) };
}

export interface SlingshotPrediction {
  hitPitcherId: number | null;
  hitX: number;
  hitY: number;
  hitT: number;
}

/**
 * Predicts whether a Sarracenia slingshot arc will dunk into any pitcher mouth
 * so the player receives clear, honest lock-on feedback while aiming.
 */
export function predictSlingshotPitcherHit(
  startX: number,
  startY: number,
  currX: number,
  currY: number,
  powerMult: number,
  pitchers: Array<{ id: number; x: number; y: number; mouthRadius: number }>,
  bugRadius = 19,
  windAccelX = 0
): SlingshotPrediction {
  const { vx, vy } = computeSlingshotVelocity(startX, startY, currX, currY, powerMult);
  let lastX = startX;
  let lastY = startY;
  const stepDt = 0.032;
  for (let i = 1; i <= 42; i++) {
    const t = i * stepDt;
    const px = startX + vx * t + 0.5 * windAccelX * t * t;
    const py = startY + vy * t + 0.5 * SLINGSHOT_GRAVITY * t * t;
    lastX = px;
    lastY = py;
    for (const p of pitchers) {
      const dist = Math.hypot(px - p.x, py - (p.y - 16));
      if (dist < p.mouthRadius + bugRadius * 0.72) {
        return { hitPitcherId: p.id, hitX: p.x, hitY: p.y - 16, hitT: t };
      }
    }
    if (px < -30 || px > WORLD_W + 30 || py > WORLD_H + 30) break;
  }
  return { hitPitcherId: null, hitX: lastX, hitY: lastY, hitT: 0.75 };
}

export interface DifficultyConfig {
  label: string;
  enemySpeedMult: number;
  spawnRateMult: number;
  startingHp: number;
  scoreMult: number;
  waterDrainMult: number;
}

export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: 'Fácil (Tranqui)',
    enemySpeedMult: 0.84,
    spawnRateMult: 0.85,
    startingHp: 7,
    scoreMult: 0.85,
    waterDrainMult: 0.78,
  },
  normal: {
    label: 'Normal (Tucumán)',
    enemySpeedMult: 1.0,
    spawnRateMult: 1.0,
    startingHp: 5,
    scoreMult: 1.0,
    waterDrainMult: 1.0,
  },
  hard: {
    label: 'Difícil (45 °C)',
    enemySpeedMult: 1.2,
    spawnRateMult: 1.2,
    startingHp: 4,
    scoreMult: 1.3,
    waterDrainMult: 1.22,
  },
};

function applyCardEffect(
  mod: AggregatedModifiers,
  e: CardEffect & { venusRadiusBonus?: number }
): void {
  if (e.venusDurabilityBonus) mod.venusDurabilityBonus += e.venusDurabilityBonus;
  if (e.venusRadiusBonus) mod.venusRadiusBonus += e.venusRadiusBonus;
  if (e.venusRegrowSpeedMult) mod.venusRegrowSpeedMult += e.venusRegrowSpeedMult;
  if (e.venusScoreMult) mod.venusScoreMult += e.venusScoreMult;
  if (e.droseraRadiusMult) mod.droseraRadiusMult += e.droseraRadiusMult;
  if (e.droseraSlowBonus) mod.droseraSlowBonus += e.droseraSlowBonus;
  if (e.droseraDurationBonus) mod.droseraDurationBonus += e.droseraDurationBonus;
  if (e.sarraceniaPowerMult) mod.sarraceniaPowerMult += e.sarraceniaPowerMult;
  if (e.sarraceniaCatchRadiusBonus) mod.sarraceniaCatchRadiusBonus += e.sarraceniaCatchRadiusBonus;
  if (e.nepenthesSpeedMult) mod.nepenthesSpeedMult += e.nepenthesSpeedMult;
  if (e.nepenthesWidthBonus) mod.nepenthesWidthBonus += e.nepenthesWidthBonus;
  if (e.pinguiculaWindowBonus) mod.pinguiculaWindowBonus += e.pinguiculaWindowBonus;
  if (e.pinguiculaBonusPoints) mod.pinguiculaBonusPoints += e.pinguiculaBonusPoints;
  if (e.waterGainMult) mod.waterGainMult += e.waterGainMult;
  if (e.tapDamageReduce) mod.tapDamageReduce += e.tapDamageReduce;
  if (e.auraChargeMult) mod.auraChargeMult += e.auraChargeMult;
  if (e.auraDurationBonus) mod.auraDurationBonus += e.auraDurationBonus;
  if (e.scoreMult) mod.scoreMult += e.scoreMult;
  if (e.maxHpBonus) mod.maxHpBonus += e.maxHpBonus;
  if (e.sunDecayMult) mod.sunDecayMult = Math.max(0.35, mod.sunDecayMult - e.sunDecayMult);
  if (e.enemySlowMult) mod.enemySlowMult = Math.min(0.48, mod.enemySlowMult + e.enemySlowMult);
}

export function aggregateModifiers(
  companionId: CompanionId,
  cards: MemeCard[],
  options?: {
    relicId?: RelicId | null;
    cultivars?: ActiveCultivars;
    mutators?: MutatorId[];
  }
): AggregatedModifiers {
  const companion = getCompanionById(companionId);
  const mod: AggregatedModifiers = {
    venusDurabilityBonus: companion.passive.venusDurabilityBonus,
    venusRadiusBonus: 0,
    venusRegrowSpeedMult: 1,
    venusScoreMult: 1,
    droseraRadiusMult: 1,
    droseraSlowBonus: 0,
    droseraDurationBonus: 0,
    sarraceniaPowerMult: 1,
    sarraceniaCatchRadiusBonus: 0,
    nepenthesSpeedMult: 1,
    nepenthesWidthBonus: 0,
    pinguiculaWindowBonus: 0,
    pinguiculaBonusPoints: 0,
    waterGainMult: 1 + companion.passive.waterGainMult,
    tapDamageReduce: 0,
    auraChargeMult: 1 + companion.passive.auraChargeMult,
    auraDurationBonus: 0,
    scoreMult: 1,
    maxHpBonus: 0,
    sunDecayMult: 1,
    enemySlowMult: companion.passive.enemySlowMult,
  };

  for (const card of cards) {
    applyCardEffect(mod, card.effect);
  }

  // Apply equipped Greenhouse Relic
  const relic = getRelicById(options?.relicId);
  if (relic) {
    applyCardEffect(mod, relic.effect);
  }

  // Apply evolved Real Carnivorous Plant Cultivars
  if (options?.cultivars) {
    for (const cultivarId of Object.values(options.cultivars)) {
      if (!cultivarId) continue;
      const cultivar = getCultivarById(cultivarId);
      if (cultivar) {
        applyCardEffect(mod, cultivar.effect);
      }
    }
  }

  // Apply active Challenge Mutators (score multiplier & Venus fragility penalty)
  if (options?.mutators && options.mutators.length > 0) {
    const mut = computeMutatorSummary(options.mutators);
    mod.scoreMult = Number((mod.scoreMult * mut.scoreMult).toFixed(3));
    mod.venusDurabilityBonus -= mut.venusDurabilityPenalty;
  }

  return mod;
}

export interface VenusSnapResolution {
  outcome: 'caught' | 'empty_snap' | 'ignored';
  nextState: VenusTrap['state'];
  nextDurability: number;
  blackened: boolean;
}

/**
 * Pure botanical rule for Venus Flytrap (Dionaea muscipula):
 * - Can only close when state === 'open' (not dormant, blackened, or already digesting).
 * - Requires triggerTouches >= 2 AND a bug inside to succeed.
 * - Closing on empty (triggerTouches < 2 or no bug) still consumes 1 durability!
 * - When durability hits 0 (after 4 closes by default), the trap blackens and must regrow.
 */
export function resolveVenusSnap(
  trap: Pick<VenusTrap, 'state' | 'triggerTouches' | 'durability'>,
  hasBugInside: boolean
): VenusSnapResolution {
  if (trap.state !== 'open') {
    return {
      outcome: 'ignored',
      nextState: trap.state,
      nextDurability: trap.durability,
      blackened: trap.state === 'blackened',
    };
  }

  const nextDurability = Math.max(0, trap.durability - 1);
  const blackened = nextDurability <= 0;

  if (trap.triggerTouches >= 2 && hasBugInside) {
    return {
      outcome: 'caught',
      nextState: 'digesting',
      nextDurability,
      blackened,
    };
  }

  return {
    outcome: 'empty_snap',
    nextState: blackened ? 'blackened' : 'empty_closed',
    nextDurability,
    blackened,
  };
}

export interface WaterDropResolution {
  waterDelta: number;
  hpDelta: number;
  scoreDelta: number;
  auraDelta: number;
  isHarmful: boolean;
}

/**
 * Pure botanical rule for water drops:
 * - Rain & Distilled water add water (+16 / +20) and points.
 * - Tap water ("agua de canilla") has minerals: damages HP and drains clean water!
 * - Sánguche de Milanga power-up heals HP and boosts Aura!
 */
export function resolveDropCollection(
  kind: DropKind,
  mod: Pick<AggregatedModifiers, 'waterGainMult' | 'tapDamageReduce'>
): WaterDropResolution {
  if (kind === 'rain') {
    return {
      waterDelta: Math.round(18 * mod.waterGainMult),
      hpDelta: 0,
      scoreDelta: 40,
      auraDelta: 6,
      isHarmful: false,
    };
  }
  if (kind === 'distilled') {
    return {
      waterDelta: Math.round(24 * mod.waterGainMult),
      hpDelta: 0,
      scoreDelta: 55,
      auraDelta: 8,
      isHarmful: false,
    };
  }
  if (kind === 'milanga') {
    return {
      waterDelta: 15,
      hpDelta: 1,
      scoreDelta: 180,
      auraDelta: 28,
      isHarmful: false,
    };
  }
  // Tap water ("agua de canilla"): minerals hurt the plants
  const baseDamage = 1;
  const reduced = mod.tapDamageReduce >= 2 ? 0 : baseDamage;
  return {
    waterDelta: mod.tapDamageReduce >= 1 ? -8 : -16,
    hpDelta: -reduced,
    scoreDelta: 0,
    auraDelta: -12,
    isHarmful: true,
  };
}

export function calculateCatchScore(params: {
  basePoints: number;
  combo: number;
  auraActive: boolean;
  difficulty: Difficulty;
  scoreMult: number;
  plantBonusMult?: number;
  sunLevel: number; // 0..100
}): number {
  const diffMult = DIFFICULTY_CONFIG[params.difficulty].scoreMult;
  const comboMult = 1 + Math.min(params.combo, 25) * 0.08;
  const auraMult = params.auraActive ? 2 : 1;
  const sunBonus = params.sunLevel >= 65 ? 1.15 : 1.0;
  const plantMult = params.plantBonusMult ?? 1.0;
  return Math.max(
    10,
    Math.round(params.basePoints * comboMult * auraMult * diffMult * params.scoreMult * plantMult * sunBonus)
  );
}

export function advanceAuraMeter(params: {
  currentAura: number;
  auraActive: boolean;
  gain: number;
  auraChargeMult: number;
  auraDurationBonus: number;
}): { aura: number; triggeredNow: boolean; auraDuration: number } {
  if (params.auraActive) {
    return {
      aura: params.currentAura,
      triggeredNow: false,
      auraDuration: 0,
    };
  }
  const next = Math.max(0, Math.min(100, params.currentAura + params.gain * params.auraChargeMult));
  if (next >= 100) {
    return {
      aura: 100,
      triggeredNow: true,
      auraDuration: BASE_AURA_DURATION + params.auraDurationBonus,
    };
  }
  return {
    aura: next,
    triggeredNow: false,
    auraDuration: 0,
  };
}

export function computeSunFactor(dayPhase: number): number {
  // dayPhase in [0, 1): 0.25 = peak Tucumán midday sun, 0.75 = midnight
  const raw = Math.sin(dayPhase * Math.PI * 2);
  return Math.max(0, raw); // 0 during night, up to 1 at midday
}

export function getWaveSeasonSpeed(wave: number, difficulty: Difficulty, enemySlowMult: number): number {
  const def = getWaveDefinition(wave);
  const season = SEASONS[def.season];
  const diff = DIFFICULTY_CONFIG[difficulty];
  return season.speedMult * diff.enemySpeedMult * Math.max(0.5, 1 - enemySlowMult);
}

export interface SynergyBonus {
  label: string | null;
  scoreMult: number;
  auraBonus: number;
}

export function computeSynergyBonus(params: {
  catchMethod: 'venus' | 'sarracenia' | 'drosera' | 'nepenthes' | 'pinguicula';
  wasSlowedByDrosera: boolean;
  ownedCardIds: string[];
  auraActive?: boolean;
  hasActiveMucilage?: boolean;
}): SynergyBonus {
  const hasStickyCombo = params.ownedCardIds.includes('never_gonna_fly');
  const hasVenusBait = params.ownedCardIds.includes('los_estimuladores');
  const hasSarraceniaAura = params.ownedCardIds.includes('jarro_turbo_aura');
  const hasPinguiculaDrosera = params.ownedCardIds.includes('rocio_pinguicula');

  if (params.catchMethod === 'venus' && params.wasSlowedByDrosera) {
    return {
      label: '¡SINERGIA DROSERA + VENUS!',
      scoreMult: hasStickyCombo ? 1.75 : 1.5,
      auraBonus: hasVenusBait ? 14 : 8,
    };
  }
  if (params.catchMethod === 'sarracenia' && params.auraActive) {
    return {
      label: '¡SINERGIA SARRACENIA + AURA!',
      scoreMult: hasSarraceniaAura ? 1.65 : 1.35,
      auraBonus: hasSarraceniaAura ? 14 : 6,
    };
  }
  if (params.catchMethod === 'sarracenia' && params.wasSlowedByDrosera) {
    return {
      label: '¡TIRO CON EFECTO!',
      scoreMult: 1.4,
      auraBonus: 15,
    };
  }
  if (params.catchMethod === 'pinguicula' && params.hasActiveMucilage) {
    return {
      label: '¡SINERGIA PINGUICULA + DROSERA!',
      scoreMult: hasPinguiculaDrosera ? 1.65 : 1.35,
      auraBonus: hasPinguiculaDrosera ? 12 : 6,
    };
  }
  if (params.catchMethod === 'nepenthes' && params.wasSlowedByDrosera) {
    return {
      label: '¡NÉCTAR PEGAJOSO!',
      scoreMult: 1.45,
      auraBonus: 10,
    };
  }
  if (params.catchMethod === 'nepenthes' && params.auraActive) {
    return {
      label: '¡JARRO MAGNÉTICO!',
      scoreMult: 1.35,
      auraBonus: 6,
    };
  }
  return { label: null, scoreMult: 1, auraBonus: 0 };
}

/**
 * Rewards simultaneous multi-insect Venus snaps (2+ bugs in a single closing jaw).
 */
export function computeMultiCatchBonus(catchCount: number): {
  label: string | null;
  scoreMult: number;
  auraBonus: number;
} {
  if (catchCount >= 3) {
    return { label: '¡TRIPLE ÑAM!', scoreMult: 1.7, auraBonus: 16 };
  }
  if (catchCount === 2) {
    return { label: '¡DOBLE ÑAM!', scoreMult: 1.35, auraBonus: 10 };
  }
  return { label: null, scoreMult: 1, auraBonus: 0 };
}

export interface EcosystemBonus {
  distinctCount: number;
  label: string | null;
  scoreMult: number;
  auraBonus: number;
  waterBonus: number;
}

/**
 * Rewards switching across distinct carnivorous plant species within an active combo chain
 * ("Combo Ecosistema"). Encouraging players to combine Venus, Drosera, Sarracenia,
 * Nepenthes, and Pinguicula deepens tactical flow and showcases each species' real trap.
 */
export function computeEcosystemBonus(
  recentPlants: readonly string[],
  newPlant: string
): { nextPlants: string[]; bonus: EcosystemBonus } {
  if (newPlant === 'companion') {
    return {
      nextPlants: [...recentPlants],
      bonus: {
        distinctCount: recentPlants.length,
        label: null,
        scoreMult: 1,
        auraBonus: 0,
        waterBonus: 0,
      },
    };
  }
  const alreadyIncluded = recentPlants.includes(newPlant);
  const nextPlants = alreadyIncluded ? [...recentPlants] : [...recentPlants, newPlant];
  const count = nextPlants.length;

  if (!alreadyIncluded && count >= 4) {
    return {
      nextPlants,
      bonus: {
        distinctCount: count,
        label: `¡ECOSISTEMA x${count}!`,
        scoreMult: 1.45,
        auraBonus: 14,
        waterBonus: 6,
      },
    };
  }
  if (!alreadyIncluded && count === 3) {
    return {
      nextPlants,
      bonus: {
        distinctCount: 3,
        label: '¡ECOSISTEMA x3!',
        scoreMult: 1.3,
        auraBonus: 10,
        waterBonus: 4,
      },
    };
  }
  if (!alreadyIncluded && count === 2) {
    return {
      nextPlants,
      bonus: {
        distinctCount: 2,
        label: '¡ECOSISTEMA x2!',
        scoreMult: 1.15,
        auraBonus: 6,
        waterBonus: 0,
      },
    };
  }
  return {
    nextPlants,
    bonus: {
      distinctCount: count,
      label: null,
      scoreMult: 1,
      auraBonus: 0,
      waterBonus: 0,
    },
  };
}

/**
 * Eliminates empty-arena dead air when a skilled player clears bugs rapidly,
 * keeping wave rhythm snappy and preserving combo chains.
 */
export function computeAdaptiveSpawnDelay(
  currentTimer: number,
  liveBugCount: number,
  remainingKills: number
): number {
  if (liveBugCount === 0 && remainingKills > 0) {
    return Math.min(currentTimer, 0.42);
  }
  return currentTimer;
}

/**
 * Preserves live enemies across card/cultivar selection transitions so the arena
 * never abruptly wipes or resets bugs when the player picks an upgrade.
 * Strips dying corpses / out-of-bounds flung bugs and gently caps imminent
 * attack telegraphs so closing the modal never causes an unfair instant hit.
 */
export function preserveSurvivingEnemiesForNextWave(bugs: BugEntity[]): BugEntity[] {
  const kept: BugEntity[] = [];
  for (const bug of bugs) {
    if (bug.dying) continue;
    if (
      bug.flung &&
      (bug.x < -40 || bug.x > WORLD_W + 40 || bug.y < -60 || bug.y > WORLD_H + 40)
    ) {
      continue;
    }
    kept.push({
      ...bug,
      attackTelegraph: Math.min(bug.attackTelegraph, 0.35),
      trail: [...bug.trail],
    });
  }
  return kept;
}

/**
 * Deterministic daily seed string (YYYY-MM-DD) & Mulberry32 PRNG for "Desafío Diario del Vivero".
 */
export function getDailySeedKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildLeaderboardPayload(input: {
  score: number;
  previousHighScore: number;
  maxCombo: number;
  wave: number;
  victory: boolean;
  elapsedSec: number;
  enemiesDefeated: number;
  damageTaken: number;
  petId: CompanionId;
  difficulty: Difficulty;
}): SubmitScorePayload {
  return sanitizeSubmitPayload({
    score: input.score,
    highScore: Math.max(input.score, input.previousHighScore),
    maxCombo: input.maxCombo,
    levelReached: Math.max(1, Math.min(MAX_WAVE, input.wave)),
    victory: input.victory,
    elapsedSec: input.elapsedSec,
    enemiesDefeated: input.enemiesDefeated,
    damageTaken: input.damageTaken,
    petId: input.petId,
    difficulty: input.difficulty,
  });
}
