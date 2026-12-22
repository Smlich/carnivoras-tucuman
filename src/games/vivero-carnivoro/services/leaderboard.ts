export type Difficulty = 'easy' | 'normal' | 'hard';

export interface ScoreRecord {
  scoreId: string;
  playerName: string;
  score: number;
  highScore: number;
  maxCombo: number;
  levelReached: number;
  victory: boolean;
  difficulty: Difficulty;
  createdAt: string;
  isPersonal?: boolean;
}

export interface SubmitScorePayload {
  score: number;
  highScore: number;
  maxCombo: number;
  levelReached: number; // int 1-20
  victory: boolean;
  elapsedSec: number;
  enemiesDefeated: number;
  damageTaken: number;
  petId: string; // max 40 chars
  difficulty: Difficulty;
}

export interface LeaderboardFetchResult {
  scores: ScoreRecord[];
  mode: 'online' | 'local';
  notice?: string;
}

export interface LeaderboardSubmitResult {
  ok: boolean;
  mode: 'online' | 'local';
  message?: string;
  statusCode?: number;
  retryAfterSec?: number;
  queuedPending?: boolean;
}

export interface LeaderboardService {
  readonly mode: 'online' | 'local';
  getTopScores(limit?: number): Promise<LeaderboardFetchResult>;
  submitScore(payload: SubmitScorePayload, localDisplayName?: string): Promise<LeaderboardSubmitResult>;
  getPersonalBest(): number;
  recordPersonalBest(score: number): void;
  getPendingScore(): SubmitScorePayload | null;
  clearPendingScore(): void;
  retryPendingScore(localDisplayName?: string): Promise<LeaderboardSubmitResult | null>;
}

const LOCAL_SCORES_KEY = 'vivero_carnivoro_local_scores_v1';
const PERSONAL_BEST_KEY = 'vivero_carnivoro_personal_best_v1';
const PENDING_SCORE_KEY = 'vivero_carnivoro_pending_score_v1';
const FETCH_TIMEOUT_MS = 8000;

const SEEDED_LOCAL_SCORES: ScoreRecord[] = [
  {
    scoreId: 'seed-1',
    playerName: 'Facu (Vivero)',
    score: 14850,
    highScore: 14850,
    maxCombo: 28,
    levelReached: 20,
    victory: true,
    difficulty: 'hard',
    createdAt: '2026-03-10T18:00:00.000Z',
  },
  {
    scoreId: 'seed-2',
    playerName: 'Mica San Javier',
    score: 10900,
    highScore: 10900,
    maxCombo: 21,
    levelReached: 17,
    victory: false,
    difficulty: 'normal',
    createdAt: '2026-03-11T15:30:00.000Z',
  },
  {
    scoreId: 'seed-3',
    playerName: 'Chango Botánico',
    score: 7600,
    highScore: 7600,
    maxCombo: 15,
    levelReached: 12,
    victory: false,
    difficulty: 'normal',
    createdAt: '2026-03-12T12:15:00.000Z',
  },
  {
    scoreId: 'seed-4',
    playerName: 'Drosera Fan',
    score: 4300,
    highScore: 4300,
    maxCombo: 10,
    levelReached: 7,
    victory: false,
    difficulty: 'easy',
    createdAt: '2026-03-13T20:05:00.000Z',
  },
];

export function sanitizeSubmitPayload(raw: SubmitScorePayload): SubmitScorePayload {
  const score = Math.max(0, Math.round(Number.isFinite(raw.score) ? raw.score : 0));
  const highScore = Math.max(score, Math.round(Number.isFinite(raw.highScore) ? raw.highScore : score));
  const maxCombo = Math.max(0, Math.round(Number.isFinite(raw.maxCombo) ? raw.maxCombo : 0));
  const levelReached = Math.max(1, Math.min(20, Math.round(Number.isFinite(raw.levelReached) ? raw.levelReached : 1)));
  const victory = Boolean(raw.victory);
  const elapsedSec = Math.max(0, Number((Number.isFinite(raw.elapsedSec) ? raw.elapsedSec : 0).toFixed(2)));
  const enemiesDefeated = Math.max(0, Math.round(Number.isFinite(raw.enemiesDefeated) ? raw.enemiesDefeated : 0));
  const damageTaken = Math.max(0, Math.round(Number.isFinite(raw.damageTaken) ? raw.damageTaken : 0));
  const petId = String(raw.petId || 'ranita_tucu').slice(0, 40);
  const difficulty: Difficulty =
    raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'normal';

  // Exact 10 fields required by contract — NO playerName included
  return {
    score,
    highScore,
    maxCombo,
    levelReached,
    victory,
    elapsedSec,
    enemiesDefeated,
    damageTaken,
    petId,
    difficulty,
  };
}

/**
 * Pure client-side sanity check before calling the leaderboard API to avoid
 * accidental 400 rejections from state races or corrupted timers.
 */
export function validateRunSanity(payload: SubmitScorePayload): {
  ok: boolean;
  reason?: string;
  sanitized: SubmitScorePayload;
} {
  const sanitized = sanitizeSubmitPayload(payload);
  if (sanitized.score > 500000) {
    return { ok: false, reason: 'Puntaje fuera de rango esperado.', sanitized };
  }
  if (sanitized.victory && sanitized.levelReached < 20) {
    return {
      ok: true,
      sanitized: { ...sanitized, levelReached: 20 },
    };
  }
  if (sanitized.levelReached >= 2 && sanitized.elapsedSec < 1) {
    return {
      ok: true,
      sanitized: { ...sanitized, elapsedSec: 1 },
    };
  }
  return { ok: true, sanitized };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function savePendingScoreToStorage(payload: SubmitScorePayload): void {
  try {
    localStorage.setItem(PENDING_SCORE_KEY, JSON.stringify(sanitizeSubmitPayload(payload)));
  } catch {
    // ignore storage errors
  }
}

function readPendingScoreFromStorage(): SubmitScorePayload | null {
  try {
    const raw = localStorage.getItem(PENDING_SCORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SubmitScorePayload;
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeSubmitPayload(parsed);
  } catch {
    return null;
  }
}

function clearPendingScoreFromStorage(): void {
  try {
    localStorage.removeItem(PENDING_SCORE_KEY);
  } catch {
    // ignore storage errors
  }
}

export class LocalLeaderboard implements LeaderboardService {
  readonly mode = 'local' as const;

  getPersonalBest(): number {
    try {
      const val = Number(localStorage.getItem(PERSONAL_BEST_KEY) || '0');
      return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
    } catch {
      return 0;
    }
  }

  public recordPersonalBest(score: number): void {
    this.savePersonalBest(score);
  }

  getPendingScore(): SubmitScorePayload | null {
    return null;
  }

  clearPendingScore(): void {
    clearPendingScoreFromStorage();
  }

  async retryPendingScore(): Promise<LeaderboardSubmitResult | null> {
    return null;
  }

  private savePersonalBest(score: number): void {
    try {
      if (!Number.isFinite(score) || score <= 0) return;
      const best = Math.max(this.getPersonalBest(), Math.round(score));
      localStorage.setItem(PERSONAL_BEST_KEY, String(best));
    } catch {
      // ignore storage errors
    }
  }

  private loadAll(): ScoreRecord[] {
    try {
      const raw = localStorage.getItem(LOCAL_SCORES_KEY);
      if (!raw) return [...SEEDED_LOCAL_SCORES];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return [...SEEDED_LOCAL_SCORES];
      }
      return parsed;
    } catch {
      return [...SEEDED_LOCAL_SCORES];
    }
  }

  async getTopScores(limit = 10): Promise<LeaderboardFetchResult> {
    const sorted = this.loadAll()
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return {
      scores: sorted,
      mode: 'local',
      notice: 'Ranking local (vista previa)',
    };
  }

  async submitScore(
    payload: SubmitScorePayload,
    localDisplayName = 'Vos (Local)'
  ): Promise<LeaderboardSubmitResult> {
    const clean = sanitizeSubmitPayload(payload);
    this.savePersonalBest(clean.highScore);
    const list = this.loadAll();
    const entry: ScoreRecord = {
      scoreId: `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      playerName: (localDisplayName || 'Vos (Local)').slice(0, 32),
      score: clean.score,
      highScore: Math.max(clean.highScore, this.getPersonalBest()),
      maxCombo: clean.maxCombo,
      levelReached: clean.levelReached,
      victory: clean.victory,
      difficulty: clean.difficulty,
      createdAt: new Date().toISOString(),
      isPersonal: true,
    };
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 25);
    try {
      localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage errors
    }
    return {
      ok: true,
      mode: 'local',
      message: 'Puntaje guardado en el ranking local.',
    };
  }
}

export class CarnivorasLeaderboard implements LeaderboardService {
  readonly mode = 'online' as const;
  private readonly fallback = new LocalLeaderboard();
  private readonly baseUrl = '/api/games/vivero-carnivoro/scores';

  getPersonalBest(): number {
    return this.fallback.getPersonalBest();
  }

  recordPersonalBest(score: number): void {
    this.fallback.recordPersonalBest(score);
  }

  getPendingScore(): SubmitScorePayload | null {
    return readPendingScoreFromStorage();
  }

  clearPendingScore(): void {
    clearPendingScoreFromStorage();
  }

  async retryPendingScore(localDisplayName?: string): Promise<LeaderboardSubmitResult | null> {
    const pending = readPendingScoreFromStorage();
    if (!pending) return null;
    const res = await this.submitScore(pending, localDisplayName);
    if (res.ok && res.mode === 'online') {
      clearPendingScoreFromStorage();
    }
    return res;
  }

  async getTopScores(limit = 10): Promise<LeaderboardFetchResult> {
    try {
      const res = await fetchWithTimeout(`${this.baseUrl}?limit=${encodeURIComponent(String(limit))}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (res.status === 404) {
        const local = await this.fallback.getTopScores(limit);
        return {
          scores: local.scores,
          mode: 'local',
          notice: 'Ranking local (sin conexión)',
        };
      }

      if (res.status === 401 || res.status === 403) {
        const local = await this.fallback.getTopScores(limit);
        return {
          scores: local.scores,
          mode: 'local',
          notice: 'Iniciá sesión con Google en la web para entrar al ranking',
        };
      }

      if (res.status === 429) {
        const retryAfter = res.headers.get('Retry-After');
        const local = await this.fallback.getTopScores(limit);
        return {
          scores: local.scores,
          mode: 'local',
          notice: retryAfter
            ? `Esperá unos segundos (${retryAfter}s)`
            : 'Esperá unos segundos',
        };
      }

      if (!res.ok) {
        const local = await this.fallback.getTopScores(limit);
        return {
          scores: local.scores,
          mode: 'local',
          notice: 'Ranking local (sin conexión)',
        };
      }

      const data = await res.json();
      if (data && data.ok && Array.isArray(data.scores)) {
        return {
          scores: data.scores as ScoreRecord[],
          mode: 'online',
        };
      }

      const local = await this.fallback.getTopScores(limit);
      return {
        scores: local.scores,
        mode: 'local',
        notice: 'Ranking local (sin conexión)',
      };
    } catch {
      const local = await this.fallback.getTopScores(limit);
      return {
        scores: local.scores,
        mode: 'local',
        notice: 'Ranking local (sin conexión)',
      };
    }
  }

  async submitScore(
    payload: SubmitScorePayload,
    localDisplayName?: string
  ): Promise<LeaderboardSubmitResult> {
    const check = validateRunSanity(payload);
    if (!check.ok) {
      return {
        ok: false,
        mode: 'online',
        statusCode: 400,
        message: check.reason || 'Puntaje inválido.',
      };
    }
    const clean = check.sanitized;

    // Keep personal best synced locally too
    this.fallback.recordPersonalBest(clean.highScore);

    try {
      const res = await fetchWithTimeout(this.baseUrl, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(clean),
      });

      if (res.status === 401 || res.status === 403) {
        await this.fallback.submitScore(clean, localDisplayName);
        return {
          ok: false,
          mode: 'online',
          statusCode: res.status,
          message: 'Iniciá sesión con Google en la web para entrar al ranking',
        };
      }

      if (res.status === 429) {
        const retryHeader = res.headers.get('Retry-After');
        const retryAfterSec = retryHeader ? Number(retryHeader) || undefined : undefined;
        return {
          ok: false,
          mode: 'online',
          statusCode: 429,
          retryAfterSec,
          message: retryAfterSec
            ? `Esperá unos segundos (${retryAfterSec}s)`
            : 'Esperá unos segundos',
        };
      }

      if (res.status === 404 || !res.ok) {
        await this.fallback.submitScore(clean, localDisplayName);
        if (res.status >= 500) {
          savePendingScoreToStorage(clean);
        }
        return {
          ok: true,
          mode: 'local',
          statusCode: res.status,
          queuedPending: res.status >= 500,
          message: 'Ranking local (sin conexión)',
        };
      }

      clearPendingScoreFromStorage();
      return {
        ok: true,
        mode: 'online',
        message: '¡Puntaje subido al ranking oficial de Carnívoras Tucumán!',
      };
    } catch {
      await this.fallback.submitScore(clean, localDisplayName);
      savePendingScoreToStorage(clean);
      return {
        ok: true,
        mode: 'local',
        queuedPending: true,
        message: 'Sin conexión: guardado localmente y en cola para reenviar.',
      };
    }
  }
}

export function isSameOriginIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.self === window.top) return false;
    // Accessing parent.location.origin throws SecurityError if cross-origin
    return window.parent.location.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function createLeaderboardService(options?: { forceOnline?: boolean }): LeaderboardService {
  if (options?.forceOnline || isSameOriginIframe()) {
    return new CarnivorasLeaderboard();
  }
  return new LocalLeaderboard();
}
