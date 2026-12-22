import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SPRITESHEET_URL,
  getBossSpriteKey,
  getEnemySpriteKey,
  getHeroSpriteKey,
  getPetSpriteKey,
  getPlayerProjectileSpriteKey,
  getPortalSpriteKey,
  getSpeciesIconKey,
  getSupplyPickupSpriteKey,
  isSpriteSheetReady,
  preloadDionaeaSprites,
  resetDionaeaSpritesForTest,
  resolveDionaeaSpritesheetUrl,
  shouldRotateProjectile,
  subscribeSpriteSheetReady,
  tryDrawSprite,
} from './spriteAtlas';
import { SPRITE_MANIFEST, type SpriteKey } from './spriteManifest';
import type {
  EnemyArchetypeId,
  LevelNumber,
  PetId,
  PlayerProjectileKind,
  PortalDestination,
  SpeciesId,
  SupplyPickupKind,
} from './types';

function createTrackingCanvasCtx() {
  let saveDepth = 0;
  let translateCalls = 0;
  let rotateCalls = 0;
  let scaleCalls = 0;
  const drawImageCalls: unknown[][] = [];
  const alphaAssignments: number[] = [];

  const target: Record<string, unknown> = {
    globalAlpha: 1,
    save: () => {
      saveDepth++;
    },
    restore: () => {
      saveDepth--;
      assert.ok(saveDepth >= 0, 'restore() called more times than save()');
    },
    translate: (x: number, y: number) => {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      translateCalls++;
    },
    rotate: (rad: number) => {
      assert.ok(Number.isFinite(rad));
      rotateCalls++;
    },
    scale: (sx: number, sy: number) => {
      assert.ok(Number.isFinite(sx) && Number.isFinite(sy));
      scaleCalls++;
    },
    drawImage: (...args: unknown[]) => {
      for (let i = 1; i < args.length; i++) {
        assert.ok(typeof args[i] === 'number' && Number.isFinite(args[i]));
      }
      drawImageCalls.push(args);
    },
  };

  const proxy = new Proxy(target, {
    set(obj, prop, val) {
      if (prop === 'globalAlpha') {
        assert.ok(typeof val === 'number' && Number.isFinite(val));
        alphaAssignments.push(val);
      }
      obj[prop as string] = val;
      return true;
    },
  });

  return {
    ctx: proxy as unknown as CanvasRenderingContext2D,
    getStats: () => ({ saveDepth, translateCalls, rotateCalls, scaleCalls, drawImageCalls, alphaAssignments }),
  };
}

test('all 71 SPRITE_MANIFEST keys are covered by typed mappers and direct VFX keys', () => {
  const covered = new Set<SpriteKey>();

  // 3 Hero forms
  covered.add(getHeroSpriteKey({ isSuperSaiyanFusion: false, mafiaActive: false }));
  covered.add(getHeroSpriteKey({ isSuperSaiyanFusion: true, mafiaActive: false }));
  covered.add(getHeroSpriteKey({ isSuperSaiyanFusion: false, mafiaActive: true }));
  assert.equal(getHeroSpriteKey({ isSuperSaiyanFusion: true, mafiaActive: true }), 'hero_dionaea_apex');
  assert.equal(getHeroSpriteKey({ isSuperSaiyanFusion: false, mafiaActive: true }), 'hero_dionaea_mafia');
  assert.equal(getHeroSpriteKey({ isSuperSaiyanFusion: false, mafiaActive: false }), 'hero_dionaea_biplane');

  // 6 Pets
  const pets: PetId[] = ['batricio', 'roy', 'sicario', 'palito', 'carpincho', 'tucan'];
  for (const pet of pets) covered.add(getPetSpriteKey(pet));

  // 8 Enemies
  const enemies: EnemyArchetypeId[] = [
    'drone',
    'mosquito',
    'tank',
    'sniper',
    'flanker',
    'hornet',
    'locust',
    'bomber',
  ];
  for (const e of enemies) covered.add(getEnemySpriteKey(e));

  // 5 Minibosses + 5 Bosses + 2 Queen phases
  const levels: LevelNumber[] = [1, 2, 3, 4, 5];
  for (const level of levels) {
    covered.add(getBossSpriteKey({ level, isMiniBoss: true, isQueenBoss: false, phase: 1 }));
    covered.add(getBossSpriteKey({ level, isMiniBoss: false, isQueenBoss: false, phase: 1 }));
  }
  covered.add(getBossSpriteKey({ level: 5, isMiniBoss: false, isQueenBoss: true, phase: 1 }));
  covered.add(getBossSpriteKey({ level: 5, isMiniBoss: false, isQueenBoss: true, phase: 2 }));

  // 8 Species icons
  const species: SpeciesId[] = [
    'dionaea',
    'drosera',
    'nepenthes',
    'utricularia',
    'sarracenia',
    'pinguicula',
    'heliamphora',
    'cephalotus',
  ];
  for (const sp of species) covered.add(getSpeciesIconKey(sp));

  // 3 Supply pickups + mutagen pod
  const pickups: SupplyPickupKind[] = ['heart', 'shield', 'boost'];
  for (const pk of pickups) covered.add(getSupplyPickupSpriteKey(pk));
  covered.add('pickup_mutagen_pod');

  // 2 Portals
  const portals: PortalDestination[] = ['pampa_dawn', 'queen_mothership'];
  for (const dest of portals) covered.add(getPortalSpriteKey(dest));
  assert.equal(getPortalSpriteKey('queen_mothership'), 'vfx_portal_queen');
  assert.equal(getPortalSpriteKey('jungle_falls'), 'vfx_portal_vortex');

  // 25 Player projectiles + 2 enemy projectiles + comic explosion
  const playerProjectiles: PlayerProjectileKind[] = [
    'thorn',
    'mucilage',
    'acid',
    'vacuum',
    'snap',
    'frog_bubble',
    'trumpet',
    'crystal',
    'solar_arc',
    'mortar',
    'jaw_guillotine',
    'sticky_bola',
    'mega_acid',
    'singularity',
    'supersonic_rocket',
    'prism_crystal',
    'solar_helix',
    'cluster_bomb',
    'pistol_shot',
    'meow_wave',
    'mate_shot',
    'palito_heart',
    'tucan_feather',
    'apex_fusion_auto',
    'apex_fusion_manual',
  ];
  for (const kind of playerProjectiles) covered.add(getPlayerProjectileSpriteKey(kind));
  covered.add('proj_enemy_stinger');
  covered.add('proj_enemy_plasma');
  covered.add('vfx_explosion_comic');

  const manifestKeys = Object.keys(SPRITE_MANIFEST) as SpriteKey[];
  assert.equal(manifestKeys.length, 71);
  assert.equal(covered.size, manifestKeys.length);
  for (const key of manifestKeys) {
    assert.ok(covered.has(key), `Missing coverage for manifest key: ${key}`);
    assert.ok(SPRITE_MANIFEST[key], `Missing manifest entry for key: ${key}`);
  }
});

test('shouldRotateProjectile disables rotation only for symmetric orbs', () => {
  const nonRotating = new Set<PlayerProjectileKind>(['frog_bubble', 'singularity', 'mega_acid']);
  const allKinds: PlayerProjectileKind[] = [
    'thorn',
    'mucilage',
    'acid',
    'vacuum',
    'snap',
    'frog_bubble',
    'trumpet',
    'crystal',
    'solar_arc',
    'mortar',
    'jaw_guillotine',
    'sticky_bola',
    'mega_acid',
    'singularity',
    'supersonic_rocket',
    'prism_crystal',
    'solar_helix',
    'cluster_bomb',
    'pistol_shot',
    'meow_wave',
    'mate_shot',
    'palito_heart',
    'tucan_feather',
    'apex_fusion_auto',
    'apex_fusion_manual',
  ];

  for (const kind of allKinds) {
    assert.equal(shouldRotateProjectile(kind), !nonRotating.has(kind), `Unexpected rotation flag for ${kind}`);
  }
});

test('headless Node environment safely resolves null and falls back cleanly', async () => {
  resetDionaeaSpritesForTest();
  assert.equal(resolveDionaeaSpritesheetUrl('.'), DEFAULT_SPRITESHEET_URL);
  assert.equal(resolveDionaeaSpritesheetUrl('/'), DEFAULT_SPRITESHEET_URL);
  assert.equal(resolveDionaeaSpritesheetUrl('/juego/'), '/juego/dionaea-strike/spritesheet.png');

  const res = await preloadDionaeaSprites();
  assert.equal(res, null);
  assert.equal(isSpriteSheetReady(), false);

  const { ctx, getStats } = createTrackingCanvasCtx();
  assert.equal(tryDrawSprite(ctx, 'hero_dionaea_biplane', 100, 100), false);
  assert.equal(getStats().drawImageCalls.length, 0);
  assert.equal(getStats().saveDepth, 0);
});

test('mocked browser Image loads once, notifies listeners, and draws centered sprites with transforms', async () => {
  resetDionaeaSpritesForTest();
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevImage = (globalThis as { Image?: unknown }).Image;
  const instances: MockImage[] = [];

  class MockImage {
    public decoding = '';
    public referrerPolicy = '';
    public complete = false;
    public naturalWidth = 0;
    public naturalHeight = 0;
    public onload: (() => void) | null = null;
    public onerror: (() => void) | null = null;
    private _src = '';

    constructor() {
      instances.push(this);
    }

    get src() {
      return this._src;
    }

    set src(value: string) {
      this._src = value;
    }
  }

  try {
    (globalThis as { window?: unknown }).window = {};
    (globalThis as { Image?: unknown }).Image = MockImage;

    let notified = 0;
    const unsubscribe = subscribeSpriteSheetReady(() => {
      notified++;
    });

    const p1 = preloadDionaeaSprites('/dionaea-strike/spritesheet.png');
    const p2 = preloadDionaeaSprites('/dionaea-strike/spritesheet.png');
    assert.strictEqual(p1, p2, 'preloadDionaeaSprites must deduplicate identical URL calls');
    assert.equal(instances.length, 1);
    assert.equal(instances[0].decoding, 'async');
    assert.equal(isSpriteSheetReady(), false);

    // Simulate async image completion
    instances[0].complete = true;
    instances[0].naturalWidth = 2016;
    instances[0].naturalHeight = 1876;
    instances[0].onload?.();

    const loaded = await p1;
    assert.strictEqual(loaded, instances[0]);
    assert.equal(isSpriteSheetReady(), true);
    assert.equal(notified, 1);
    unsubscribe();

    const frame = SPRITE_MANIFEST.hero_dionaea_biplane;
    const { ctx, getStats } = createTrackingCanvasCtx();

    // Fast path: no rotate, no flip, no alpha
    assert.equal(tryDrawSprite(ctx, 'hero_dionaea_biplane', 200, 120, { width: 100, height: 80 }), true);
    const fast = getStats();
    assert.equal(fast.drawImageCalls.length, 1);
    assert.equal(fast.translateCalls, 0);
    assert.equal(fast.rotateCalls, 0);
    assert.equal(fast.scaleCalls, 0);
    assert.deepEqual(fast.drawImageCalls[0], [instances[0], frame.x, frame.y, frame.w, frame.h, 150, 80, 100, 80]);

    // Transform path: rotate + flipX + alpha
    assert.equal(
      tryDrawSprite(ctx, 'hero_dionaea_biplane', 200, 120, {
        width: 100,
        height: 80,
        rotationRad: 0.5,
        flipX: true,
        alpha: 0.5,
      }),
      true
    );
    const tx = getStats();
    assert.equal(tx.drawImageCalls.length, 2);
    assert.equal(tx.translateCalls, 1);
    assert.equal(tx.rotateCalls, 1);
    assert.equal(tx.scaleCalls, 1);
    assert.deepEqual(tx.drawImageCalls[1], [instances[0], frame.x, frame.y, frame.w, frame.h, -50, -40, 100, 80]);
    assert.equal(tx.alphaAssignments[0], 0.5);
    assert.equal(tx.saveDepth, 0);

    // Invalid key or non-finite coords safely return false
    assert.equal(tryDrawSprite(ctx, 'nonexistent_key' as SpriteKey, 100, 100), false);
    assert.equal(tryDrawSprite(ctx, 'hero_dionaea_biplane', Number.NaN, 100), false);
  } finally {
    resetDionaeaSpritesForTest();
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
    if (prevImage === undefined) delete (globalThis as { Image?: unknown }).Image;
    else (globalThis as { Image?: unknown }).Image = prevImage;
  }
});
