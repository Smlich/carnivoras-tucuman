import { z } from 'zod';

export const GAME_DIFFICULTIES = ['easy', 'normal', 'hard'];
export const gameDifficultySchema = z.enum(GAME_DIFFICULTIES);

export const gameScorePayloadSchema = z.object({
  score: z.coerce.number().int().min(0).max(100_000_000).default(0),
  highScore: z.coerce.number().int().min(0).max(100_000_000).default(0),
  maxCombo: z.coerce.number().int().min(0).max(100_000).default(0),
  levelReached: z.coerce.number().int().min(1).max(20).default(1),
  victory: z.boolean().default(false),
  elapsedSec: z.coerce.number().min(0).max(86_400).default(0),
  enemiesDefeated: z.coerce.number().int().min(0).max(1_000_000).default(0),
  damageTaken: z.coerce.number().int().min(0).max(100_000).default(0),
  petId: z.string().trim().min(1).max(40).default('batricio'),
  difficulty: gameDifficultySchema.default('normal'),
});

export const gameScoresQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).transform((n) => Math.min(n, 50)).default(10),
});

export function sortGameScores(a, b) {
  if ((b?.score ?? 0) !== (a?.score ?? 0)) return (b?.score ?? 0) - (a?.score ?? 0);
  const bWin = b?.victory ? 1 : 0;
  const aWin = a?.victory ? 1 : 0;
  if (bWin !== aWin) return bWin - aWin;
  if ((b?.levelReached ?? 1) !== (a?.levelReached ?? 1)) return (b?.levelReached ?? 1) - (a?.levelReached ?? 1);
  if ((b?.maxCombo ?? 0) !== (a?.maxCombo ?? 0)) return (b?.maxCombo ?? 0) - (a?.maxCombo ?? 0);
  const bTime = Date.parse(b?.createdAt ?? '') || 0;
  const aTime = Date.parse(a?.createdAt ?? '') || 0;
  return bTime - aTime;
}

function toFiniteNumber(value, fallback = 0) {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return fallback;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function toPublicGameScore(doc) {
  const difficulty = GAME_DIFFICULTIES.includes(doc?.difficulty) ? doc.difficulty : 'normal';
  const createdAt = doc?.createdAt instanceof Date
    ? doc.createdAt.toISOString()
    : (typeof doc?.createdAt === 'string' && doc.createdAt ? doc.createdAt : new Date(0).toISOString());

  return {
    scoreId: String(doc?.scoreId || doc?.id || ''),
    playerName: String(doc?.playerName || 'Jugador'),
    score: toFiniteNumber(doc?.score, 0),
    highScore: toFiniteNumber(doc?.highScore, 0),
    maxCombo: toFiniteNumber(doc?.maxCombo, 0),
    levelReached: toFiniteNumber(doc?.levelReached, 1),
    victory: Boolean(doc?.victory),
    elapsedSec: toFiniteNumber(doc?.elapsedSec, 0),
    enemiesDefeated: toFiniteNumber(doc?.enemiesDefeated, 0),
    damageTaken: toFiniteNumber(doc?.damageTaken, 0),
    petId: String(doc?.petId || 'batricio'),
    difficulty,
    createdAt,
  };
}

const gameRuntimeConfigSchema = z.object({
  gameTitle: z.string().trim().min(1).max(100),
  gameSubtitle: z.string().trim().max(180).optional().default(''),
  player: z.record(z.string(), z.unknown()),
  species: z.record(z.string(), z.unknown()),
  enemies: z.record(z.string(), z.unknown()),
  waves: z.array(z.record(z.string(), z.unknown())).min(1).max(60),
  bosses: z.array(z.record(z.string(), z.unknown())).min(1).max(20),
}).passthrough();

export function validateGameRuntimeConfig(raw) {
  if (!raw || Array.isArray(raw) || typeof raw !== 'object') {
    throw new Error('La configuración del juego debe ser un objeto JSON válido.');
  }
  const serialized = JSON.stringify(raw);
  if (serialized.length > 96_000) {
    throw new Error('La configuración del juego supera el tamaño máximo permitido.');
  }
  return gameRuntimeConfigSchema.parse(raw);
}
