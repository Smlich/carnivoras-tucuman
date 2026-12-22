import { SPRITE_MANIFEST, type SpriteFrameMeta, type SpriteKey } from './spriteManifest';
import type {
  EnemyArchetypeId,
  LevelNumber,
  PetId,
  PlayerProjectileKind,
  PortalDestination,
  SpeciesId,
  SupplyPickupKind,
} from './types';

export const DEFAULT_SPRITESHEET_URL = '/dionaea-strike/spritesheet.png';
export const SPRITE_SHEET_WIDTH = 2016;
export const SPRITE_SHEET_HEIGHT = 1876;

export type { SpriteFrameMeta, SpriteKey };

export interface DrawSpriteOptions {
  width?: number;
  height?: number;
  rotationRad?: number;
  alpha?: number;
  flipX?: boolean;
}

const MINIBOSS_SPRITE_BY_LEVEL: Record<LevelNumber, SpriteKey> = {
  1: 'miniboss_lvl1_pampa',
  2: 'miniboss_lvl2_jungle',
  3: 'miniboss_lvl3_city',
  4: 'miniboss_lvl4_viaduct',
  5: 'miniboss_lvl5_andes',
};

const BOSS_SPRITE_BY_LEVEL: Record<LevelNumber, SpriteKey> = {
  1: 'boss_lvl1_pampa',
  2: 'boss_lvl2_jungle',
  3: 'boss_lvl3_city',
  4: 'boss_lvl4_viaduct',
  5: 'boss_lvl5_andes',
};

let loadedSheet: HTMLImageElement | null = null;
let loadedUrl: string | null = null;
let preloadPromise: Promise<HTMLImageElement | null> | null = null;
const readyListeners = new Set<() => void>();

function notifyReadyListeners(): void {
  for (const listener of readyListeners) {
    try {
      listener();
    } catch {
      // Keep notifying remaining listeners even if one throws.
    }
  }
}

export function resolveDionaeaSpritesheetUrl(assetBasePath?: string): string {
  const trimmed = assetBasePath ? assetBasePath.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === './' || trimmed === '/') {
    return DEFAULT_SPRITESHEET_URL;
  }
  return `${trimmed.replace(/\/+$/, '')}/dionaea-strike/spritesheet.png`;
}

export function preloadDionaeaSprites(url = DEFAULT_SPRITESHEET_URL): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  if (preloadPromise && loadedUrl === url) {
    return preloadPromise;
  }

  loadedUrl = url;
  loadedSheet = null;
  preloadPromise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (loadedUrl !== url) {
        resolve(null);
        return;
      }
      if (img.complete && img.naturalWidth > 0) {
        loadedSheet = img;
        notifyReadyListeners();
        resolve(img);
      } else {
        loadedSheet = null;
        resolve(null);
      }
    };
    img.onerror = () => {
      if (loadedUrl === url) {
        loadedSheet = null;
      }
      resolve(null);
    };
    img.src = url;
  });

  return preloadPromise;
}

export function isSpriteSheetReady(): boolean {
  return Boolean(loadedSheet && loadedSheet.complete && loadedSheet.naturalWidth > 0);
}

export function getSpriteSheetUrl(): string {
  return loadedUrl ?? DEFAULT_SPRITESHEET_URL;
}

export function getSpriteSheetDimensions(): { width: number; height: number } {
  return {
    width: loadedSheet?.naturalWidth || SPRITE_SHEET_WIDTH,
    height: loadedSheet?.naturalHeight || SPRITE_SHEET_HEIGHT,
  };
}

export function subscribeSpriteSheetReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

export function tryDrawSprite(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  cx: number,
  cy: number,
  opts?: DrawSpriteOptions
): boolean {
  if (!isSpriteSheetReady() || !loadedSheet) {
    return false;
  }
  const frame = SPRITE_MANIFEST[key];
  if (!frame) {
    return false;
  }

  const drawW = opts?.width ?? frame.w;
  const drawH = opts?.height ?? frame.h;
  if (
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(drawW) ||
    !Number.isFinite(drawH) ||
    drawW <= 0 ||
    drawH <= 0
  ) {
    return false;
  }

  const rot = opts?.rotationRad ?? 0;
  const needsRotate = Number.isFinite(rot) && Math.abs(rot) > 0.0001;
  const needsFlip = Boolean(opts?.flipX);
  const hasAlpha = opts?.alpha !== undefined && Number.isFinite(opts.alpha) && opts.alpha < 0.999;

  if (!needsRotate && !needsFlip && !hasAlpha) {
    ctx.drawImage(
      loadedSheet,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      cx - drawW * 0.5,
      cy - drawH * 0.5,
      drawW,
      drawH
    );
    return true;
  }

  ctx.save();
  if (hasAlpha) {
    const prevAlpha =
      typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
    ctx.globalAlpha = prevAlpha * Math.max(0, Math.min(1, opts!.alpha!));
  }
  if (needsRotate || needsFlip) {
    ctx.translate(cx, cy);
    if (needsRotate) {
      ctx.rotate(rot);
    }
    if (needsFlip) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      loadedSheet,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      -drawW * 0.5,
      -drawH * 0.5,
      drawW,
      drawH
    );
  } else {
    ctx.drawImage(
      loadedSheet,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      cx - drawW * 0.5,
      cy - drawH * 0.5,
      drawW,
      drawH
    );
  }
  ctx.restore();
  return true;
}

export function getHeroSpriteKey({
  isSuperSaiyanFusion,
  mafiaActive,
}: {
  isSuperSaiyanFusion?: boolean;
  mafiaActive?: boolean;
}): SpriteKey {
  if (isSuperSaiyanFusion) return 'hero_dionaea_apex';
  if (mafiaActive) return 'hero_dionaea_mafia';
  return 'hero_dionaea_biplane';
}

export function getPetSpriteKey(petId: PetId): SpriteKey {
  return `pet_${petId}` as SpriteKey;
}

export function getEnemySpriteKey(archetype: EnemyArchetypeId): SpriteKey {
  return `enemy_${archetype}` as SpriteKey;
}

export function getBossSpriteKey({
  level,
  isMiniBoss,
  isQueenBoss,
  phase,
}: {
  level: LevelNumber;
  isMiniBoss?: boolean;
  isQueenBoss?: boolean;
  phase?: 1 | 2;
}): SpriteKey {
  if (isQueenBoss) {
    return phase === 2 ? 'boss_queen_enraged' : 'boss_queen_mothership';
  }
  if (isMiniBoss) {
    return MINIBOSS_SPRITE_BY_LEVEL[level];
  }
  return BOSS_SPRITE_BY_LEVEL[level];
}

export function getSpeciesIconKey(speciesId: SpeciesId): SpriteKey {
  return `icon_${speciesId}` as SpriteKey;
}

export function getSupplyPickupSpriteKey(kind: SupplyPickupKind): SpriteKey {
  return `pickup_${kind}` as SpriteKey;
}

export function getPortalSpriteKey(dest: PortalDestination): SpriteKey {
  return dest === 'queen_mothership' ? 'vfx_portal_queen' : 'vfx_portal_vortex';
}

export function getPlayerProjectileSpriteKey(kind: PlayerProjectileKind): SpriteKey {
  return `proj_${kind}` as SpriteKey;
}

export function shouldRotateProjectile(kind: PlayerProjectileKind): boolean {
  return kind !== 'frog_bubble' && kind !== 'singularity' && kind !== 'mega_acid';
}

export function resetDionaeaSpritesForTest(): void {
  loadedSheet = null;
  loadedUrl = null;
  preloadPromise = null;
  readyListeners.clear();
}
