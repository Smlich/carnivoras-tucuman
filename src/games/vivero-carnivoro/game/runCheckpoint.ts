import { CompanionId } from '../content/companions';
import { ActiveCultivars, MutatorId, RelicId } from '../content/cultivarsAndRelics';
import { DEFAULT_SCENARIO_ID, isValidScenarioId, ScenarioId } from '../content/scenarios';
import { Difficulty } from '../services/leaderboard';

const CHECKPOINT_KEY = 'vivero_carnivoro_checkpoint_v1';
const DAILY_BEST_KEY = 'vivero_carnivoro_daily_best_v1';
const UX_PREFS_KEY = 'vivero_carnivoro_ux_prefs_v1';

export interface RunCheckpoint {
  wave: number;
  score: number;
  hp: number;
  maxHp: number;
  water: number;
  sun: number;
  maxCombo: number;
  elapsedSec: number;
  enemiesDefeated: number;
  damageTaken: number;
  difficulty: Difficulty;
  companionId: CompanionId;
  scenarioId?: ScenarioId;
  ownedCardIds: string[];
  dailySeed: string | null;
  activeRelicId?: RelicId | null;
  activeMutators?: MutatorId[];
  activeCultivars?: ActiveCultivars;
  savedAt: string;
}

export interface UxPreferences {
  hapticsEnabled: boolean;
  highContrast: boolean;
  easyReading: boolean;
}

export function loadUxPreferences(): UxPreferences {
  try {
    const raw = localStorage.getItem(UX_PREFS_KEY);
    if (!raw) return { hapticsEnabled: true, highContrast: false, easyReading: false };
    const parsed = JSON.parse(raw) as Partial<UxPreferences>;
    return {
      hapticsEnabled: parsed.hapticsEnabled !== false,
      highContrast: Boolean(parsed.highContrast),
      easyReading: Boolean(parsed.easyReading),
    };
  } catch {
    return { hapticsEnabled: true, highContrast: false, easyReading: false };
  }
}

export function saveUxPreferences(prefs: UxPreferences): void {
  try {
    localStorage.setItem(UX_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function saveRunCheckpoint(cp: RunCheckpoint): void {
  try {
    if (cp.wave < 2 || cp.wave > 20) return;
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(cp));
  } catch {
    // ignore storage errors
  }
}

export function loadRunCheckpoint(): RunCheckpoint | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<RunCheckpoint>;
    if (
      !p ||
      typeof p.wave !== 'number' ||
      p.wave < 2 ||
      p.wave > 20 ||
      typeof p.score !== 'number' ||
      typeof p.hp !== 'number' ||
      p.hp <= 0 ||
      !Array.isArray(p.ownedCardIds)
    ) {
      return null;
    }
    const difficulty: Difficulty =
      p.difficulty === 'easy' || p.difficulty === 'hard' ? p.difficulty : 'normal';
    const companionId: CompanionId =
      p.companionId === 'lagartija_chango' || p.companionId === 'aranita_tejedora'
        ? p.companionId
        : 'ranita_tucu';
    const scenarioId: ScenarioId =
      typeof p.scenarioId === 'string' && isValidScenarioId(p.scenarioId)
        ? p.scenarioId
        : DEFAULT_SCENARIO_ID;
    return {
      wave: Math.round(p.wave),
      score: Math.max(0, Math.round(p.score)),
      hp: Math.max(1, Math.round(p.hp)),
      maxHp: Math.max(3, Math.round(p.maxHp ?? 5)),
      water: Math.max(15, Math.min(100, Math.round(p.water ?? 75))),
      sun: Math.max(20, Math.min(100, Math.round(p.sun ?? 75))),
      maxCombo: Math.max(0, Math.round(p.maxCombo ?? 0)),
      elapsedSec: Math.max(0, Number(p.elapsedSec ?? 0)),
      enemiesDefeated: Math.max(0, Math.round(p.enemiesDefeated ?? 0)),
      damageTaken: Math.max(0, Math.round(p.damageTaken ?? 0)),
      difficulty,
      companionId,
      scenarioId,
      ownedCardIds: p.ownedCardIds.filter((id): id is string => typeof id === 'string'),
      dailySeed: typeof p.dailySeed === 'string' ? p.dailySeed : null,
      activeRelicId: typeof p.activeRelicId === 'string' ? (p.activeRelicId as RelicId) : null,
      activeMutators: Array.isArray(p.activeMutators)
        ? (p.activeMutators.filter((m): m is MutatorId => typeof m === 'string') as MutatorId[])
        : [],
      activeCultivars:
        p.activeCultivars && typeof p.activeCultivars === 'object'
          ? (p.activeCultivars as ActiveCultivars)
          : {},
      savedAt: typeof p.savedAt === 'string' ? p.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function clearRunCheckpoint(): void {
  try {
    localStorage.removeItem(CHECKPOINT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadDailyBestScore(seedKey: string): number {
  try {
    const raw = localStorage.getItem(DAILY_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { seedKey?: string; best?: number };
    if (parsed.seedKey === seedKey && typeof parsed.best === 'number' && Number.isFinite(parsed.best)) {
      return Math.max(0, Math.round(parsed.best));
    }
    return 0;
  } catch {
    return 0;
  }
}

export function recordDailyBestScore(seedKey: string, score: number): number {
  const prev = loadDailyBestScore(seedKey);
  const next = Math.max(prev, Math.max(0, Math.round(score)));
  try {
    localStorage.setItem(DAILY_BEST_KEY, JSON.stringify({ seedKey, best: next }));
  } catch {
    // ignore storage errors
  }
  return next;
}
