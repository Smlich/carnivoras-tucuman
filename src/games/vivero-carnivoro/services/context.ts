import { SubmitScorePayload } from './leaderboard';

export interface PlayerContext {
  playerName: string | null;
  role: string | null;
  isAdmin: boolean;
  adminProps: Record<string, unknown> | null;
  autostart: boolean;
}

export function isUrlAdminAllowedInCurrentEnv(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.includes('ais-dev-') ||
    host.includes('ais-pre-')
  ) {
    return true;
  }
  try {
    return Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  } catch {
    return false;
  }
}

export function parsePlayerContextFromSearch(
  search: string,
  allowUrlAdmin = isUrlAdminAllowedInCurrentEnv()
): PlayerContext {
  const params = new URLSearchParams(search);
  const rawPlayer = params.get('player');
  const rawRole = params.get('role');
  const rawIsAdmin = params.get('isAdmin');
  const rawAdminProps = params.get('adminProps');
  const autostart = params.get('autostart') === '1' || params.get('autostart') === 'true';

  let adminProps: Record<string, unknown> | null = null;
  if (allowUrlAdmin && rawAdminProps) {
    try {
      const parsed = JSON.parse(rawAdminProps);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        adminProps = parsed as Record<string, unknown>;
      }
    } catch {
      adminProps = null;
    }
  }

  const isAdmin = allowUrlAdmin && (rawIsAdmin === 'true' || rawIsAdmin === '1');

  return {
    playerName: rawPlayer ? rawPlayer.trim().slice(0, 40) : null,
    role: rawRole ? rawRole.trim().slice(0, 30) : null,
    isAdmin,
    adminProps,
    autostart,
  };
}

/**
 * Pure validator for incoming CARNIVORAS_PLAYER_CONTEXT postMessage payloads.
 * Strictly requires same-origin AND (when embedded) parent window source before
 * trusting player context or admin elevation.
 */
export function extractPlayerContextPatchFromMessage(params: {
  eventOrigin: string;
  expectedOrigin: string;
  isFromExpectedSource: boolean;
  data: unknown;
}): Partial<PlayerContext> | null {
  if (!params.expectedOrigin || params.eventOrigin !== params.expectedOrigin) {
    return null;
  }
  if (!params.isFromExpectedSource) {
    return null;
  }
  if (!params.data || typeof params.data !== 'object') {
    return null;
  }

  const record = params.data as Record<string, unknown>;
  if (record.type !== 'CARNIVORAS_PLAYER_CONTEXT') {
    return null;
  }

  const patch: Partial<PlayerContext> = {};
  if (typeof record.playerName === 'string') {
    patch.playerName = record.playerName.trim().slice(0, 40) || null;
  }
  if (typeof record.role === 'string') {
    patch.role = record.role.trim().slice(0, 30) || null;
  }
  if (typeof record.isAdmin === 'boolean') {
    patch.isAdmin = record.isAdmin;
  }
  if (record.adminProps && typeof record.adminProps === 'object' && !Array.isArray(record.adminProps)) {
    patch.adminProps = record.adminProps as Record<string, unknown>;
  }
  return patch;
}

function postSameOriginToParent(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.parent && window.parent !== window) {
      const targetOrigin = window.location.origin;
      if (targetOrigin && targetOrigin !== 'null') {
        window.parent.postMessage(payload, targetOrigin);
      }
    }
  } catch {
    // ignore cross-origin restrictions cleanly
  }
}

export function notifyParentGameReady(): void {
  postSameOriginToParent({
    type: 'CARNIVORAS_GAME_READY',
    gameId: 'vivero-carnivoro',
    aspectRatio: '16:9',
  });
}

export function notifyParentScoreSubmitted(
  payload: SubmitScorePayload,
  mode: 'online' | 'local'
): void {
  postSameOriginToParent({
    type: 'CARNIVORAS_SCORE_SUBMITTED',
    gameId: 'vivero-carnivoro',
    mode,
    score: payload.score,
    levelReached: payload.levelReached,
    victory: payload.victory,
    difficulty: payload.difficulty,
  });
}

export function subscribeToPlayerContext(
  onUpdate: (patch: Partial<PlayerContext>) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const expectedOrigin = window.location.origin;

  const handler = (event: MessageEvent) => {
    const isEmbedded = window.parent && window.parent !== window;
    const isFromExpectedSource = isEmbedded
      ? event.source === window.parent
      : event.source === window;

    const patch = extractPlayerContextPatchFromMessage({
      eventOrigin: event.origin,
      expectedOrigin,
      isFromExpectedSource,
      data: event.data,
    });
    if (patch) {
      onUpdate(patch);
    }
  };

  window.addEventListener('message', handler);
  // Handshake with same-origin parent page
  postSameOriginToParent({ type: 'CARNIVORAS_REQUEST_CONTEXT' });
  notifyParentGameReady();

  return () => window.removeEventListener('message', handler);
}
