import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_GAME_CONFIG } from './gameConfig';
import type { GameStatus, HudSnapshot, LevelNumber, PetId } from './types';

// Stub static image imports pulled in via renderer -> backgroundAssets when running in Node ESM
registerHooks({
  load(url, context, nextLoad) {
    if (/\.(?:jpg|jpeg|png|webp|gif|svg)(?:\?.*)?$/i.test(url)) {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default "stub-asset.jpg";',
      };
    }
    return nextLoad(url, context);
  },
});

(globalThis as Record<string, unknown>).React = React;

function createStrictCanvasContext(): {
  ctx: CanvasRenderingContext2D;
  stats: { drawCalls: number; finalSaveDepth: number };
} {
  let saveDepth = 0;
  const stats = { drawCalls: 0, finalSaveDepth: 0 };

  const assertFinite = (method: string, args: unknown[]) => {
    for (let i = 0; i < args.length; i += 1) {
      const v = args[i];
      if (typeof v === 'number') {
        assert.ok(Number.isFinite(v), `Canvas2D ${method} arg[${i}] must be finite (got ${String(v)})`);
      }
    }
  };

  const dummyGrad = { addColorStop: () => {} };
  const target: Record<string, unknown> = {
    save: () => {
      saveDepth += 1;
    },
    restore: () => {
      saveDepth -= 1;
      assert.ok(saveDepth >= 0, 'Canvas2D restore() called more times than save()');
      stats.finalSaveDepth = saveDepth;
    },
    arc: (x: number, y: number, r: number, s: number, e: number) => {
      assertFinite('arc', [x, y, r, s, e]);
      assert.ok(r >= 0, `Negative arc radius: ${r}`);
      stats.drawCalls += 1;
    },
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) => {
      assertFinite('ellipse', [x, y, rx, ry, rot, s, e]);
      assert.ok(rx >= 0 && ry >= 0, `Negative ellipse radius: ${rx}, ${ry}`);
      stats.drawCalls += 1;
    },
    createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
      assertFinite('createLinearGradient', [x0, y0, x1, y1]);
      return dummyGrad;
    },
    createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
      assertFinite('createRadialGradient', [x0, y0, r0, x1, y1, r1]);
      assert.ok(r0 >= 0 && r1 >= 0, `Negative gradient radius: ${r0}, ${r1}`);
      return dummyGrad;
    },
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    setLineDash: () => {},
    getLineDash: () => [],
  };

  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop as string];
      if (typeof prop === 'string') {
        return (...args: unknown[]) => {
          assertFinite(prop, args);
          stats.drawCalls += 1;
        };
      }
      return undefined;
    },
    set(obj, prop, val) {
      if (typeof val === 'number') {
        assert.ok(Number.isFinite(val), `Canvas2D prop ${String(prop)} assigned non-finite ${String(val)}`);
      }
      obj[prop as string] = val;
      return true;
    },
  });

  return { ctx: proxy as unknown as CanvasRenderingContext2D, stats };
}

function makeHud(overrides: Partial<HudSnapshot> = {}): HudSnapshot {
  return {
    hp: 4,
    maxHp: 5,
    shieldCharges: 0,
    maxShieldCharges: 2,
    powerBoostTimer: 0,
    powerBoostDuration: 9,
    score: 1200,
    highScore: 2500,
    previousHighScore: 2500,
    isNewHighScore: false,
    combo: 3,
    maxCombo: 5,
    comboMultiplier: 1.5,
    comboRank: 'B',
    comboTimerRatio: 0.5,
    comboMilestone: null,
    levelIndex: 1,
    difficulty: 'normal',
    waveInLevel: 1,
    wavesInLevel: 3,
    waveTitle: 'Nivel 1',
    landscape: 'pampa_dawn',
    speciesLevels: {
      dionaea: 1,
      drosera: 0,
      nepenthes: 0,
      utricularia: 0,
      sarracenia: 0,
      pinguicula: 0,
      heliamphora: 0,
      cephalotus: 0,
    },
    activeSlotsCount: 1,
    maxSlots: 2,
    secretEvolution: null,
    isSuperSaiyanFusion: false,
    apexFusionName: null,
    apexFusionAutoName: null,
    apexFusionManualName: null,
    portalActive: false,
    unlockedSpecies: ['dionaea', 'drosera', 'nepenthes', 'utricularia'],
    petId: 'batricio',
    unlockedPets: ['batricio'],
    clearedLevelSummary: null,
    specialCharge: 1,
    primarySpecies: 'dionaea',
    secondarySpecies: 'dionaea',
    secondaryName: 'Guillotina',
    secondaryCharge: 1,
    secondaryCooldownSec: 5.5,
    canSwapAbilities: false,
    invasionIntensity: 0.2,
    invasionAlertLabel: null,
    gamepadConnected: false,
    mafiaActive: false,
    mafiaRemainingSec: 0,
    activeSpecialLabel: null,
    activeSpecialRemainingSec: 0,
    frogReady: 1,
    frogActive: true,
    bossActive: false,
    isMiniBoss: false,
    queenArenaActive: false,
    isQueenBoss: false,
    bossName: 'TRILOBITES ABISAL',
    bossSubtitle: 'Jefe Nv.1',
    bossHp: 1800,
    bossMaxHp: 1800,
    bossPhase: 1,
    banner: null,
    enemiesDefeated: 10,
    damageTaken: 0,
    elapsedSec: 25,
    dynamicVelocityMult: 1,
    dynamicSpawnRateMult: 1,
    escalationTier: 0,
    ...overrides,
  };
}

test('adminSkipLevel advances cleanly across Lv1 -> Lv2 -> Lv3 -> Lv4 -> Lv5 -> Queen -> Victory', async () => {
  const { GameSimulation } = await import('./simulation');
  const state: { hud: HudSnapshot | null; status: GameStatus } = { hud: null, status: 'title' };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (snap) => {
      state.hud = snap;
    },
    (s) => {
      state.status = s;
    }
  );
  sim.resize(1280, 720);
  sim.startNewGame();
  assert.equal(sim.getLevelIndex(), 1);

  for (const expectedLevel of [2, 3, 4, 5] as const) {
    const res = sim.adminSkipLevel();
    assert.equal(res.skipped, true);
    assert.equal(res.levelIndex, expectedLevel);
    assert.equal(res.status, 'playing');
    assert.equal(state.hud?.levelIndex, expectedLevel);
  }

  // Skipping level 5 enters La Reina Nodriza finale
  const queenRes = sim.adminSkipLevel();
  assert.equal(queenRes.skipped, true);
  assert.equal(queenRes.queenArenaActive, true);
  assert.equal(queenRes.status, 'playing');

  // Skipping Queen arena finishes campaign in Victory
  const victoryRes = sim.adminSkipLevel();
  assert.equal(victoryRes.skipped, true);
  assert.equal(victoryRes.status, 'victory');
  assert.equal(state.status, 'victory');
});

test('GameHud strictly hides instant skip-level button for non-admins and shows it for admins', async () => {
  const { GameHud } = await import('../components/GameHud');
  const commonProps = {
    hud: makeHud({ shieldCharges: 1, powerBoostTimer: 6.4 }),
    config: DEFAULT_GAME_CONFIG,
    muted: false,
    onToggleMute: () => {},
    onPause: () => {},
    onRestart: () => {},
    onTriggerSpecial: () => {},
    onFireSecondary: () => {},
    onSwapAbilities: () => {},
  };

  // Non-admin user: skip button MUST NOT exist in DOM even if handler passed accidentally or omitted
  const nonAdminHtml = renderToStaticMarkup(
    React.createElement(GameHud, { ...commonProps, isAdmin: false, onAdminSkipLevel: () => {} })
  );
  assert.equal(nonAdminHtml.includes('admin-skip-level-btn'), false, 'Non-admin HTML must never contain skip button');
  assert.equal(nonAdminHtml.includes('hud-shield-badge'), true, 'Shield HUD badge renders when active');
  assert.equal(nonAdminHtml.includes('hud-boost-badge'), true, 'Boost HUD badge renders when active');

  // Admin user: skip button IS present
  const adminHtml = renderToStaticMarkup(
    React.createElement(GameHud, { ...commonProps, isAdmin: true, onAdminSkipLevel: () => {} })
  );
  assert.equal(adminHtml.includes('admin-skip-level-btn'), true, 'Admin HTML renders instant skip-level button');
});

test('Scarce supply pickups grant shield protection, boost overdrive, extra life, and obey strict per-level cap', async () => {
  const { GameSimulation } = await import('./simulation');
  const hudState: { hud: HudSnapshot | null } = { hud: null };
  const sim = new GameSimulation(
    DEFAULT_GAME_CONFIG,
    (s) => {
      hudState.hud = s;
    },
    () => {}
  );
  sim.resize(1280, 720);
  sim.startNewGame();

  const simAny = sim as unknown as {
    hp: number;
    maxHp: number;
    combo: number;
    playerX: number;
    playerY: number;
    playerInvulnTimer: number;
    shieldCharges: number;
    powerBoostTimer: number;
    supplyDropsThisLevel: number;
    supplyDropCooldown: number;
    damagePlayer: (dx: number, dy: number) => void;
    maybeSpawnSupplyPickup: (x: number, y: number, isElite: boolean, isMiniBoss?: boolean) => void;
    step: (dt: number) => void;
  };

  // 1. Heart restores +1 HP when damaged
  simAny.hp = 3;
  sim.spawnSupplyPickup(simAny.playerX, simAny.playerY, 'heart');
  sim.step(1 / 60);
  assert.equal(simAny.hp, 4, 'Heart pickup restores 1 HP');

  // 2. Shield absorbs next hit without reducing HP or breaking combo
  sim.spawnSupplyPickup(simAny.playerX, simAny.playerY, 'shield');
  sim.step(1 / 60);
  assert.equal(simAny.shieldCharges, 1);
  assert.equal(hudState.hud?.shieldCharges, 1);

  simAny.combo = 12;
  simAny.playerInvulnTimer = 0;
  simAny.damagePlayer(-1, 0);
  assert.equal(simAny.shieldCharges, 0, 'Shield consumes 1 charge to block impact');
  assert.equal(simAny.hp, 4, 'HP stays intact when shield absorbs hit');
  assert.equal(simAny.combo, 12, 'Combo stays intact when shield absorbs hit');

  // 3. Overdrive booster activates timer (step a few frames so shield hitstop expires first)
  sim.spawnSupplyPickup(simAny.playerX, simAny.playerY, 'boost');
  for (let i = 0; i < 6; i++) sim.step(1 / 60);
  assert.ok(simAny.powerBoostTimer > 8.5, 'Boost pickup activates Overdrive timer');
  assert.ok((hudState.hud?.powerBoostTimer ?? 0) > 8.5);

  // 4. Strict scarcity cap of 2 random drops per level
  simAny.supplyDropsThisLevel = 2;
  simAny.supplyDropCooldown = 0;
  simAny.maybeSpawnSupplyPickup(600, 360, true, true);
  assert.equal(simAny.supplyDropsThisLevel, 2, 'Drops cannot exceed per-level cap of 2');
});

test('Super Saiyan custom sprites render cleanly across Hero + all 6 Pets + pickups + boss heavy attacks', async () => {
  const { GameSimulation } = await import('./simulation');
  const sim = new GameSimulation(DEFAULT_GAME_CONFIG, () => {}, () => {});
  sim.resize(1280, 720);
  sim.startNewGame();

  const { ctx, stats } = createStrictCanvasContext();
  const simAny = sim as unknown as {
    speciesLevels: Record<string, number>;
    shieldCharges: number;
    powerBoostTimer: number;
    unlockedPets: PetId[];
    levelIndex: LevelNumber;
    boss: {
      active: boolean;
      level: LevelNumber;
      isMiniBoss: boolean;
      isQueenBoss?: boolean;
      x: number;
      y: number;
      targetX: number;
      phase: 1 | 2;
    };
    spawnBossEncounter: (lv: LevelNumber, mini: boolean) => void;
    spawnQueenBossEncounter: () => void;
    executeBossHeavyAttack: (b: unknown) => void;
  };

  // Activate Dual Lv.4 Super Saiyan Fusion + Shield + Overdrive + all 3 supply pickup visuals
  simAny.speciesLevels.dionaea = 4;
  simAny.speciesLevels.nepenthes = 4;
  simAny.shieldCharges = 2;
  simAny.powerBoostTimer = 8;
  sim.spawnSupplyPickup(320, 220, 'heart');
  sim.spawnSupplyPickup(420, 320, 'shield');
  sim.spawnSupplyPickup(520, 420, 'boost');

  const allPets: PetId[] = ['batricio', 'roy', 'sicario', 'palito', 'carpincho', 'tucan'];
  simAny.unlockedPets = [...allPets];

  for (const pet of allPets) {
    sim.setSelectedPet(pet);
    sim.step(1 / 60);
    sim.render(ctx);
  }

  // Trigger every final boss heavy attack (Lv1..5 + Queen) + render beams & orbs cleanly
  for (const lv of [1, 2, 3, 4, 5] as const) {
    simAny.levelIndex = lv;
    simAny.spawnBossEncounter(lv, false);
    simAny.boss.x = simAny.boss.targetX;
    simAny.executeBossHeavyAttack(simAny.boss);
    sim.step(1 / 60);
    sim.render(ctx);
  }
  simAny.spawnQueenBossEncounter();
  simAny.boss.x = simAny.boss.targetX;
  simAny.executeBossHeavyAttack(simAny.boss);
  sim.step(1 / 60);
  sim.render(ctx);

  assert.ok(stats.drawCalls > 400, 'Expected rich Canvas2D rendering across all 6 SSJ pets and boss beams');
  assert.equal(stats.finalSaveDepth, 0, 'Canvas2D save/restore depth must remain balanced at 0');
});
