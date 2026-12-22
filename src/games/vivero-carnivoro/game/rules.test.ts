import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS } from '../content/achievements';
import {
  BOTANY_BONUS_REWARD,
  BOTANY_CHALLENGES,
  BOTANY_MYTHS,
  getBotanicalRank,
  pickBotanyChallenge,
  VERIFIED_BOTANY_FACTS,
} from '../content/botany';
import { GUIDE_TIPS, GuideTopicId } from '../content/guides';
import { HERBARIO_ENTRIES } from '../content/herbario';
import { ALL_JOKES, getContextualDefeatJoke, JOKES_BY_CATEGORY } from '../content/jokes';
import { advanceWaveMission, createWaveMission } from '../content/missions';
import { DEFAULT_SCENARIO_ID, getScenarioById, isValidScenarioId, SCENARIOS } from '../content/scenarios';
import { isMiniBossKind, WAVES } from '../content/waves';
import {
  CARD_SYNERGY_PARTNERS,
  getCardEffectChips,
  getCardSynergyInfo,
  MEME_CARDS,
  PlantType,
  rollMemeCards,
} from '../content/cards';
import {
  computeMutatorSummary,
  CULTIVARS,
  evaluateRelicUnlocksForRun,
  getEvolutionChoicesForWave,
  MUTATORS,
  RELICS,
} from '../content/cultivarsAndRelics';
import {
  extractPlayerContextPatchFromMessage,
  parsePlayerContextFromSearch,
} from '../services/context';
import {
  CarnivorasLeaderboard,
  sanitizeSubmitPayload,
  validateRunSanity,
} from '../services/leaderboard';
import { computeStereoPanFromWorldX } from './audio';
import { stepEnemyBehavior } from './enemyAi';
import { createMicrogame, MicrogameFeedbackEvent, stepMicrogame } from './microgames';
import { BugEntity, CapturePlantSource, VenusTrap } from './types';
import { getCaptureBurstProfile, VfxPool } from './vfxPool';
import {
  applyRadialDeadzone,
  computeGamepadMagneticAssist,
  GamepadController,
  GamepadLike,
  pickSpatialFocusCandidate,
} from './gamepad';
import { lookupBotanyTooltip, tokenizeBotanyText } from '../ui/BotanyRichText';
import {
  advanceAuraMeter,
  aggregateModifiers,
  BASE_AURA_DURATION,
  buildLeaderboardPayload,
  calculateCatchScore,
  computeAdaptiveSpawnDelay,
  computeEcosystemBonus,
  computeMultiCatchBonus,
  computeSynergyBonus,
  createSeededRng,
  getDailySeedKey,
  NECTAR_LURE_COOLDOWN,
  NECTAR_LURE_DURATION,
  NECTAR_LURE_RADIUS,
  predictSlingshotPitcherHit,
  preserveSurvivingEnemiesForNextWave,
  resolveDropCollection,
  resolveVenusSnap,
} from './rules';

test('jokes.ts contains at least 80 entries across all 7 required categories', () => {
  assert.ok(ALL_JOKES.length >= 80, `Expected >= 80 jokes, got ${ALL_JOKES.length}`);
  const categories = ['ar2000', 'ar2010', 'intl2000', 'intl2010', 'actual', 'tucuman', 'botanica'] as const;
  for (const cat of categories) {
    assert.ok(JOKES_BY_CATEGORY[cat].length >= 10, `Category ${cat} should have at least 10 jokes`);
  }
});

test('waves.ts has exactly 20 waves across 4 seasons with 4 seasonal bosses and 4 thematic mini-bosses', () => {
  assert.equal(WAVES.length, 20);
  const seasonalBosses = WAVES.filter((w) => Boolean(w.boss) && !w.isMiniBoss);
  const miniBosses = WAVES.filter((w) => Boolean(w.boss) && Boolean(w.isMiniBoss));
  assert.equal(seasonalBosses.length, 4);
  assert.deepEqual(
    seasonalBosses.map((w) => w.wave),
    [5, 10, 15, 20]
  );
  assert.equal(miniBosses.length, 4);
  assert.deepEqual(
    miniBosses.map((w) => w.wave),
    [3, 8, 13, 18]
  );
  for (const w of miniBosses) {
    assert.ok(w.boss && isMiniBossKind(w.boss), `Wave ${w.wave} boss should be recognized as mini-boss`);
  }
  for (const w of seasonalBosses) {
    assert.ok(w.boss && !isMiniBossKind(w.boss), `Wave ${w.wave} boss should be a full seasonal boss`);
  }
  assert.equal(WAVES[0].season, 'primavera');
  assert.equal(WAVES[5].season, 'verano');
  assert.equal(WAVES[10].season, 'otono');
  assert.equal(WAVES[15].season, 'invierno');
});

test('Venus flytrap requires 2 trigger-hair touches to catch and blackens after 4 closes', () => {
  // Closing with only 1 touch fails as empty_snap and still consumes durability
  const earlySnap = resolveVenusSnap({ state: 'open', triggerTouches: 1, durability: 4 }, true);
  assert.equal(earlySnap.outcome, 'empty_snap');
  assert.equal(earlySnap.nextDurability, 3);
  assert.equal(earlySnap.blackened, false);

  // Closing with 2 touches and bug inside succeeds
  const goodSnap = resolveVenusSnap({ state: 'open', triggerTouches: 2, durability: 2 }, true);
  assert.equal(goodSnap.outcome, 'caught');
  assert.equal(goodSnap.nextState, 'digesting');
  assert.equal(goodSnap.nextDurability, 1);

  // Final 4th close (durability 1 -> 0) marks blackened
  const finalSnap = resolveVenusSnap({ state: 'open', triggerTouches: 0, durability: 1 }, false);
  assert.equal(finalSnap.outcome, 'empty_snap');
  assert.equal(finalSnap.nextDurability, 0);
  assert.equal(finalSnap.blackened, true);
  assert.equal(finalSnap.nextState, 'blackened');

  // Dormant traps ignore clicks
  const dormantSnap = resolveVenusSnap({ state: 'dormant', triggerTouches: 2, durability: 4 }, true);
  assert.equal(dormantSnap.outcome, 'ignored');
});

test('Water drops follow real botany: rain/distilled add water, tap water damages HP', () => {
  const mod = aggregateModifiers('ranita_tucu', []);
  const rain = resolveDropCollection('rain', mod);
  assert.ok(rain.waterDelta > 18, 'Ranita Tucu should boost rain water gain');
  assert.equal(rain.hpDelta, 0);
  assert.equal(rain.isHarmful, false);

  const distilled = resolveDropCollection('distilled', mod);
  assert.ok(distilled.waterDelta > rain.waterDelta);
  assert.equal(distilled.isHarmful, false);

  const tap = resolveDropCollection('tap', mod);
  assert.equal(tap.isHarmful, true);
  assert.ok(tap.hpDelta < 0, 'Tap water should damage HP due to minerals');
  assert.ok(tap.waterDelta < 0);
});

test('Aura mode activates at 100 and doubles catch score', () => {
  const charge1 = advanceAuraMeter({
    currentAura: 85,
    auraActive: false,
    gain: 20,
    auraChargeMult: 1,
    auraDurationBonus: 2,
  });
  assert.equal(charge1.triggeredNow, true);
  assert.equal(charge1.aura, 100);
  assert.equal(charge1.auraDuration, BASE_AURA_DURATION + 2);

  const normalScore = calculateCatchScore({
    basePoints: 100,
    combo: 0,
    auraActive: false,
    difficulty: 'normal',
    scoreMult: 1,
    sunLevel: 50,
  });
  const auraScore = calculateCatchScore({
    basePoints: 100,
    combo: 0,
    auraActive: true,
    difficulty: 'normal',
    scoreMult: 1,
    sunLevel: 50,
  });
  assert.equal(auraScore, normalScore * 2);
});

test('Meme cards roll 3 distinct options and stack modifiers cleanly', () => {
  const choices = rollMemeCards([], 3);
  assert.equal(choices.length, 3);
  const uniqueIds = new Set(choices.map((c) => c.id));
  assert.equal(uniqueIds.size, 3);

  const maiame = MEME_CARDS.find((c) => c.id === 'vivero_maiameee')!;
  const mods = aggregateModifiers('lagartija_chango', [maiame]);
  assert.ok(mods.scoreMult > 1.3);
  assert.equal(mods.auraDurationBonus, 2);
  assert.equal(mods.venusDurabilityBonus, 1);
});

test('Leaderboard payload matches exact 10-field API contract without playerName', () => {
  const payload = buildLeaderboardPayload({
    score: 4321.8,
    previousHighScore: 3000,
    maxCombo: 14,
    wave: 25, // should clamp to 20
    victory: true,
    elapsedSec: 512.345,
    enemiesDefeated: 120,
    damageTaken: 3,
    petId: 'lagartija_chango',
    difficulty: 'hard',
  });

  assert.deepEqual(Object.keys(payload).sort(), [
    'damageTaken',
    'difficulty',
    'elapsedSec',
    'enemiesDefeated',
    'highScore',
    'levelReached',
    'maxCombo',
    'petId',
    'score',
    'victory',
  ]);
  assert.equal(payload.score, 4322);
  assert.equal(payload.highScore, 4322);
  assert.equal(payload.levelReached, 20);
  assert.equal(payload.petId, 'lagartija_chango');
  assert.equal('playerName' in payload, false);
});

test('URL context parser extracts player, role, isAdmin, and JSON adminProps safely', () => {
  const ctx = parsePlayerContextFromSearch(
    '?player=Facu&role=owner&isAdmin=true&adminProps=%7B%22debug%22%3Atrue%7D&autostart=1'
  );
  assert.equal(ctx.playerName, 'Facu');
  assert.equal(ctx.role, 'owner');
  assert.equal(ctx.isAdmin, true);
  assert.deepEqual(ctx.adminProps, { debug: true });
  assert.equal(ctx.autostart, true);

  const regular = parsePlayerContextFromSearch('?player=Chango');
  assert.equal(regular.isAdmin, false);
  assert.equal(regular.adminProps, null);
});

test('Plant synergies boost score and Aura when combining Drosera with Venus or Sarracenia', () => {
  const baseSyn = computeSynergyBonus({
    catchMethod: 'venus',
    wasSlowedByDrosera: true,
    ownedCardIds: [],
  });
  assert.equal(baseSyn.scoreMult, 1.5);
  assert.ok(baseSyn.label?.includes('DROSERA + VENUS'));

  const cardSyn = computeSynergyBonus({
    catchMethod: 'venus',
    wasSlowedByDrosera: true,
    ownedCardIds: ['never_gonna_fly', 'los_estimuladores'],
  });
  assert.equal(cardSyn.scoreMult, 1.75);
  assert.equal(cardSyn.auraBonus, 14);
});

test('CarnivorasLeaderboard handles 401, 429 Retry-After, and 404 fallback per exact API contract', async () => {
  const originalFetch = globalThis.fetch;
  const service = new CarnivorasLeaderboard();
  const samplePayload = buildLeaderboardPayload({
    score: 2500,
    previousHighScore: 2500,
    maxCombo: 9,
    wave: 5,
    victory: false,
    elapsedSec: 120,
    enemiesDefeated: 42,
    damageTaken: 2,
    petId: 'ranita_tucu',
    difficulty: 'normal',
  });

  try {
    // 1. 401 Unauthorized -> exact login prompt
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      assert.equal(init?.credentials, 'include');
      if (init?.body) {
        const parsed = JSON.parse(String(init.body));
        assert.equal('playerName' in parsed, false);
      }
      return new Response(null, { status: 401 });
    }) as typeof fetch;

    const r401 = await service.submitScore(samplePayload);
    assert.equal(r401.ok, false);
    assert.equal(r401.message, 'Iniciá sesión con Google en la web para entrar al ranking');

    // 2. 429 Too Many Requests -> Retry-After read
    globalThis.fetch = (async () =>
      new Response(null, { status: 429, headers: { 'Retry-After': '15' } })) as typeof fetch;

    const r429 = await service.submitScore(samplePayload);
    assert.equal(r429.ok, false);
    assert.equal(r429.retryAfterSec, 15);
    assert.ok(r429.message?.includes('Esperá unos segundos'));

    // 3. 404 Not Found -> graceful fallback to LocalLeaderboard
    globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch;

    const r404 = await service.getTopScores(10);
    assert.equal(r404.mode, 'local');
    assert.equal(r404.notice, 'Ranking local (sin conexión)');
    assert.ok(r404.scores.length > 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Slingshot velocity math scales with power multiplier and clamps cleanly', async () => {
  const { computeSlingshotVelocity } = await import('./rules');
  const normal = computeSlingshotVelocity(500, 300, 450, 340, 1);
  assert.equal(normal.vx, 260);
  assert.equal(normal.vy, -208);

  const boosted = computeSlingshotVelocity(500, 300, 450, 340, 1.5);
  assert.equal(Math.round(boosted.vx), 390);
  assert.equal(Math.round(boosted.vy), -312);

  // Extreme drag clamps identically for both aim preview and launch physics
  const clamped = computeSlingshotVelocity(500, 300, 0, 900, 2);
  assert.equal(clamped.vx, 720);
  assert.equal(clamped.vy, -680);
});

test('postMessage context validator rejects cross-origin and non-parent admin escalation', () => {
  const valid = extractPlayerContextPatchFromMessage({
    eventOrigin: 'https://carnivorastucuman.com.ar',
    expectedOrigin: 'https://carnivorastucuman.com.ar',
    isFromExpectedSource: true,
    data: {
      type: 'CARNIVORAS_PLAYER_CONTEXT',
      playerName: 'Facu',
      role: 'owner',
      isAdmin: true,
      adminProps: { debug: true },
    },
  });
  assert.deepEqual(valid, {
    playerName: 'Facu',
    role: 'owner',
    isAdmin: true,
    adminProps: { debug: true },
  });

  // Cross-origin spoofing attempt must be rejected
  const crossOrigin = extractPlayerContextPatchFromMessage({
    eventOrigin: 'https://evil.example',
    expectedOrigin: 'https://carnivorastucuman.com.ar',
    isFromExpectedSource: true,
    data: { type: 'CARNIVORAS_PLAYER_CONTEXT', isAdmin: true },
  });
  assert.equal(crossOrigin, null);

  // Non-parent window source must be rejected
  const wrongSource = extractPlayerContextPatchFromMessage({
    eventOrigin: 'https://carnivorastucuman.com.ar',
    expectedOrigin: 'https://carnivorastucuman.com.ar',
    isFromExpectedSource: false,
    data: { type: 'CARNIVORAS_PLAYER_CONTEXT', isAdmin: true },
  });
  assert.equal(wrongSource, null);

  // Unrelated message type must be ignored
  const wrongType = extractPlayerContextPatchFromMessage({
    eventOrigin: 'https://carnivorastucuman.com.ar',
    expectedOrigin: 'https://carnivorastucuman.com.ar',
    isFromExpectedSource: true,
    data: { type: 'OTHER_EVENT', isAdmin: true },
  });
  assert.equal(wrongType, null);
});

test('sanitizeSubmitPayload clamps extreme, NaN, and oversized values safely', () => {
  const sanitized = sanitizeSubmitPayload({
    score: Number.NaN,
    highScore: -50,
    maxCombo: Number.POSITIVE_INFINITY,
    levelReached: 99,
    victory: true,
    elapsedSec: -12.345,
    enemiesDefeated: -5,
    damageTaken: Number.NaN,
    petId: 'a'.repeat(80),
    difficulty: 'pesadilla' as unknown as 'normal',
  });
  assert.equal(sanitized.score, 0);
  assert.equal(sanitized.highScore, 0);
  assert.equal(sanitized.maxCombo, 0);
  assert.equal(sanitized.levelReached, 20);
  assert.equal(sanitized.elapsedSec, 0);
  assert.equal(sanitized.enemiesDefeated, 0);
  assert.equal(sanitized.damageTaken, 0);
  assert.equal(sanitized.petId.length, 40);
  assert.equal(sanitized.difficulty, 'normal');
});

test('All 5 microgames instantiate cleanly and emit feedback at real target coordinates', () => {
  const seenIds = new Set<string>();
  const emptyInput = {
    pointerX: 500,
    pointerY: 300,
    justClicked: false,
    keyLeft: false,
    keyRight: false,
    keyActionJustPressed: false,
  };

  for (let i = 0; i < 5; i++) {
    const mg = createMicrogame(i);
    seenIds.add(mg.id);
    assert.ok(mg.title.length > 0);
    assert.ok(mg.timeLeft > 4);
    assert.ok(mg.items.length > 0);
  }
  assert.equal(seenIds.size, 5);

  // Flappy Mosca: spacebar emits 'flap' at player position, hitting floor fails
  const flappy = createMicrogame(1);
  assert.equal(flappy.id, 'flappy_mosca');
  const flappyEvents: MicrogameFeedbackEvent[] = [];
  stepMicrogame(
    flappy,
    0.05,
    { ...emptyInput, keyActionJustPressed: true },
    (ev) => flappyEvents.push(ev),
    (ev) => flappyEvents.push(ev)
  );
  assert.equal(flappyEvents[0]?.kind, 'flap');
  assert.equal(flappyEvents[0]?.x, flappy.playerX);

  // Bailando por un Insecto: hitting a note near targetX emits PERFECTO at targetX=270
  const rhythm = createMicrogame(2);
  assert.equal(rhythm.id, 'bailando_insecto');
  rhythm.items[0].x = 275;
  const rhythmEvents: MicrogameFeedbackEvent[] = [];
  stepMicrogame(
    rhythm,
    0.016,
    { ...emptyInput, keyActionJustPressed: true },
    (ev) => rhythmEvents.push(ev),
    (ev) => rhythmEvents.push(ev)
  );
  assert.equal(rhythmEvents[0]?.kind, 'perfect');
  assert.equal(rhythmEvents[0]?.x, 270);
  assert.equal(rhythm.progress, 1);

  // Atrapalas a Todas: clicking a bug emits feedback at that bug's exact coords
  const catchAll = createMicrogame(4);
  assert.equal(catchAll.id, 'atrapalas_todas');
  const firstBug = catchAll.items[0];
  const catchEvents: MicrogameFeedbackEvent[] = [];
  stepMicrogame(
    catchAll,
    0.016,
    { ...emptyInput, pointerX: firstBug.x, pointerY: firstBug.y, justClicked: true },
    (ev) => catchEvents.push(ev),
    (ev) => catchEvents.push(ev)
  );
  assert.equal(catchEvents[0]?.kind, 'good');
  assert.ok(Math.abs((catchEvents[0]?.x ?? 0) - firstBug.x) < 12);
});

test('Each of the 4 seasonal bosses executes its distinct special ability during patrol', () => {
  const traps: VenusTrap[] = [
    {
      id: 0,
      x: 360,
      y: 440,
      radius: 42,
      state: 'open',
      stateTimer: 0,
      maxStateTimer: 1,
      durability: 4,
      maxDurability: 4,
      triggerTouches: 0,
      triggerResetTimer: 0,
      snapAnim: 0,
      squash: 0,
      flashTimer: 0,
      hoveredBugId: null,
    },
    {
      id: 1,
      x: 640,
      y: 440,
      radius: 42,
      state: 'open',
      stateTimer: 0,
      maxStateTimer: 1,
      durability: 4,
      maxDurability: 4,
      triggerTouches: 0,
      triggerResetTimer: 0,
      snapAnim: 0,
      squash: 0,
      flashTimer: 0,
      hoveredBugId: null,
    },
  ];

  const makeBoss = (kind: BugEntity['kind'], hp: number, maxHp: number): BugEntity => ({
    id: 99,
    kind,
    policy: 'boss',
    x: 500,
    y: 170,
    vx: 0,
    vy: 0,
    radius: 36,
    hp,
    maxHp,
    speed: 95,
    age: 1.0,
    phase: 0,
    targetTrapId: 0,
    touchCooldown: 0,
    slowedFactor: 1,
    stickyTimer: 0,
    flung: false,
    flungAge: 0,
    dying: false,
    deathTimer: 0,
    hitFlash: 0,
    squash: 0,
    attackTelegraph: 0,
    points: 900,
    bossName: 'Test Boss',
    specialCooldown: 0.01,
    trail: [],
  });

  // 1. Summer Boss (45°C) spawns scorching tap water drop
  let tapDrops = 0;
  stepEnemyBehavior(makeBoss('boss_tabano_45', 8, 10), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {
      tapDrops += 1;
    },
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
  });
  assert.equal(tapDrops, 1);

  // 2. Autumn Boss wakes substrate gnats
  let gnatsWoken = 0;
  stepEnemyBehavior(makeBoss('boss_audrina', 10, 14), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {
      gnatsWoken += 1;
    },
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
  });
  assert.equal(gnatsWoken, 1);

  // 3. Winter Boss summons scout minions
  let minionsSpawned = 0;
  stepEnemyBehavior(makeBoss('boss_moscalero', 12, 18), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {
      minionsSpawned += 1;
    },
    onBossSpecialCue: () => {},
  });
  assert.equal(minionsSpawned, 1);

  // 4. Spring Boss triggers Rockstar feint cue when enraged (<= 50% HP)
  let cueLabel = '';
  stepEnemyBehavior(makeBoss('boss_mosquito_feo', 3, 8), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: (_x, _y, label) => {
      cueLabel = label;
    },
  });
  assert.ok(cueLabel.includes('FINTA'));
});

test('Meme cards are balanced (4 cards per plant) and daily seeded RNG produces identical rolls', () => {
  const plants: PlantType[] = ['venus', 'drosera', 'sarracenia', 'nepenthes', 'pinguicula'];
  for (const p of plants) {
    const count = MEME_CARDS.filter((c) => c.plantFocus === p).length;
    assert.equal(count, 4, `Expected exactly 4 cards for ${p}, got ${count}`);
  }
  assert.ok(Object.keys(CARD_SYNERGY_PARTNERS).length >= 6);

  const seed = getDailySeedKey(new Date('2026-10-15T12:00:00Z'));
  assert.equal(seed, '2026-10-15');
  const rollA = rollMemeCards([], 3, createSeededRng(seed)).map((c) => c.id);
  const rollB = rollMemeCards([], 3, createSeededRng(seed)).map((c) => c.id);
  assert.deepEqual(rollA, rollB);
});

test('All 4 cross-plant synergies trigger cleanly in computeSynergyBonus', () => {
  const sarrAura = computeSynergyBonus({
    catchMethod: 'sarracenia',
    wasSlowedByDrosera: false,
    ownedCardIds: ['jarro_turbo_aura'],
    auraActive: true,
  });
  assert.equal(sarrAura.scoreMult, 1.65);
  assert.ok(sarrAura.label?.includes('SARRACENIA + AURA'));

  const sarrDros = computeSynergyBonus({
    catchMethod: 'sarracenia',
    wasSlowedByDrosera: true,
    ownedCardIds: [],
    auraActive: false,
  });
  assert.equal(sarrDros.scoreMult, 1.4);
  assert.equal(sarrDros.auraBonus, 15);

  const pingDros = computeSynergyBonus({
    catchMethod: 'pinguicula',
    wasSlowedByDrosera: false,
    ownedCardIds: ['rocio_pinguicula'],
    hasActiveMucilage: true,
  });
  assert.equal(pingDros.scoreMult, 1.65);
  assert.ok(pingDros.label?.includes('PINGUICULA + DROSERA'));
});

test('Achievements (20), Herbario (13 with care cards & mini-bosses), and contextual defeat humor are complete', () => {
  assert.equal(ACHIEVEMENTS.length, 20);
  const achIds = new Set(ACHIEVEMENTS.map((a) => a.id));
  assert.equal(achIds.size, 20);
  assert.ok(achIds.has('cazador_minijefes'));
  assert.ok(achIds.has('cultivador_indoor'));
  assert.ok(achIds.has('sol_exterior'));
  assert.ok(achIds.has('botanico_sabio'));

  assert.equal(HERBARIO_ENTRIES.length, 13);
  const plants = HERBARIO_ENTRIES.filter((e) => e.group === 'planta');
  const miniBosses = HERBARIO_ENTRIES.filter((e) => e.group === 'minijefe');
  const bosses = HERBARIO_ENTRIES.filter((e) => e.group === 'jefe');
  assert.equal(plants.length, 5);
  assert.equal(miniBosses.length, 4);
  assert.equal(bosses.length, 4);
  for (const plant of plants) {
    assert.ok(plant.careStats, `Plant ${plant.id} should include careStats`);
    assert.ok(plant.careStats.light.length > 3);
    assert.ok(plant.careStats.water.length > 3);
    assert.ok(plant.careStats.dormancy.length > 3);
    assert.ok(plant.careStats.careLevel.length > 3);
  }

  const tapJoke = getContextualDefeatJoke('tap_water');
  const winterJoke = getContextualDefeatJoke('winter_cold');
  const summerJoke = getContextualDefeatJoke('summer_heat');
  assert.ok(tapJoke.text.toLowerCase().includes('canilla'));
  assert.ok(winterJoke.text.toLowerCase().includes('invierno'));
  assert.ok(summerJoke.text.length > 10);
});

test('Spatial stereo panning clamps safely to [-0.65, +0.65]', () => {
  assert.equal(computeStereoPanFromWorldX(500), 0);
  assert.equal(computeStereoPanFromWorldX(0), -0.65);
  assert.equal(computeStereoPanFromWorldX(1000), 0.65);
  assert.equal(computeStereoPanFromWorldX(-999), -0.65);
  assert.equal(computeStereoPanFromWorldX(9999), 0.65);
});

test('Production Admin hardening blocks URL ?isAdmin=true when allowUrlAdmin is false', () => {
  const prodCtx = parsePlayerContextFromSearch('?player=Visitante&isAdmin=true&adminProps=%7B%22a%22%3A1%7D', false);
  assert.equal(prodCtx.playerName, 'Visitante');
  assert.equal(prodCtx.isAdmin, false);
  assert.equal(prodCtx.adminProps, null);
});

test('validateRunSanity rejects impossible scores and CarnivorasLeaderboard queues offline failures', async () => {
  const impossible = buildLeaderboardPayload({
    score: 999999,
    previousHighScore: 999999,
    maxCombo: 99,
    wave: 1,
    victory: true,
    elapsedSec: 2,
    enemiesDefeated: 1,
    damageTaken: 0,
    petId: 'ranita_tucu',
    difficulty: 'normal',
  });
  assert.equal(validateRunSanity(impossible).ok, false);

  const legit = buildLeaderboardPayload({
    score: 3200,
    previousHighScore: 3200,
    maxCombo: 8,
    wave: 5,
    victory: false,
    elapsedSec: 95,
    enemiesDefeated: 40,
    damageTaken: 3,
    petId: 'ranita_tucu',
    difficulty: 'normal',
  });
  assert.equal(validateRunSanity(legit).ok, true);

  const originalFetch = globalThis.fetch;
  const service = new CarnivorasLeaderboard();
  try {
    globalThis.fetch = (async () => {
      throw new Error('Network offline');
    }) as typeof fetch;

    const res = await service.submitScore(legit);
    assert.equal(res.ok, true);
    assert.equal(res.mode, 'local');
    assert.equal(res.queuedPending, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test('VfxPool.spawnCaptureBurst spawns multi-layered plant-specific bursts and directional pitcher fountains', () => {
  const sources: CapturePlantSource[] = [
    'venus',
    'drosera',
    'sarracenia',
    'nepenthes',
    'pinguicula',
    'companion',
  ];

  for (const source of sources) {
    const pool = new VfxPool();
    const profile = getCaptureBurstProfile(source);
    const spawned = pool.spawnCaptureBurst({
      x: 420,
      y: 310,
      source,
      combo: 2,
      auraActive: false,
      isBoss: false,
      reducedMotion: false,
    });

    const activeParticles = pool.particles.filter((p) => p.active);
    const activeRings = pool.impactRings.filter((r) => r.active);
    assert.equal(spawned, activeParticles.length);
    assert.ok(activeParticles.length >= 20, `${source} should spawn a rich multi-layer burst`);
    assert.equal(activeRings.length, 2, `${source} should spawn double staggered shockwave rings`);
    assert.equal(activeRings[0].color, profile.ringPrimary);
    assert.equal(activeRings[1].color, profile.ringSecondary);
    assert.ok(activeRings[1].delay > 0, `${source} secondary ring should be staggered`);

    const shapes = new Set(activeParticles.map((p) => p.shape));
    assert.ok(shapes.has('ring_flash'), `${source} should spawn epicenter starburst flash`);
    assert.ok(shapes.has('nectar'), `${source} should spawn nectar globules`);
    assert.ok(shapes.has('spark'), `${source} should spawn high-speed sparks`);
    assert.ok(shapes.has('leaf'), `${source} should spawn botanical leaf/petal shards`);
    assert.ok(shapes.has('wing_fleck'), `${source} should spawn iridescent wing flecks`);
    assert.ok(shapes.has('star'), `${source} should spawn celebratory shimmer stars`);

    assert.ok(
      activeParticles.some((p) => p.delay > 0),
      `${source} should stagger secondary shimmer particles`
    );

    if (profile.upwardFountain) {
      const nectar = activeParticles.filter((p) => p.shape === 'nectar');
      assert.ok(
        nectar.every((p) => p.vy < 0),
        `${source} pitcher fountain should launch all nectar droplets upward`
      );
    }
  }

  // Boss + Aura + Combo scaling spawns a larger celebratory burst while staying inside pool bounds
  const normalPool = new VfxPool();
  const baseCount = normalPool.spawnCaptureBurst({ x: 500, y: 300, source: 'venus', combo: 1 });
  const epicPool = new VfxPool();
  const epicCount = epicPool.spawnCaptureBurst({
    x: 500,
    y: 300,
    source: 'venus',
    combo: 8,
    auraActive: true,
    isBoss: true,
  });
  assert.ok(epicCount > baseCount, 'Boss + Aura + Combo burst should scale up particle intensity');
});

test('VfxPool.spawnCaptureBurst honors reducedMotion and recycles all particles and rings without leaks', () => {
  const calmPool = new VfxPool();
  const calmCount = calmPool.spawnCaptureBurst({
    x: 500,
    y: 300,
    source: 'pinguicula',
    combo: 10,
    auraActive: true,
    reducedMotion: true,
  });
  assert.equal(calmPool.impactRings.filter((r) => r.active).length, 1);
  assert.ok(calmCount <= 10, 'reducedMotion should keep particle count calm');
  assert.equal(
    calmPool.particles.filter((p) => p.active && p.delay > 0).length,
    0,
    'reducedMotion should avoid staggered secondary pops'
  );

  // Full simulation lifecycle: delayed stars activate after >0.1s and everything recycles cleanly
  const simPool = new VfxPool();
  simPool.spawnCaptureBurst({ x: 400, y: 320, source: 'sarracenia', combo: 6 });
  assert.ok(simPool.particles.some((p) => p.active && p.delay > 0));

  for (let i = 0; i < 8; i++) {
    simPool.update(0.02, i * 0.02, false);
  }
  assert.equal(
    simPool.particles.filter((p) => p.active && p.delay > 0).length,
    0,
    'All delayed particles should have activated after 160ms'
  );

  for (let i = 0; i < 120; i++) {
    simPool.update(0.02, 0.2 + i * 0.02, false);
  }
  assert.equal(simPool.particles.filter((p) => p.active).length, 0);
  assert.equal(simPool.impactRings.filter((r) => r.active).length, 0);
});

test('predictSlingshotPitcherHit detects Sarracenia pitcher dunks accurately vs misses', () => {
  const pitchers = [
    { id: 0, x: 102, y: 382, mouthRadius: 46 },
    { id: 1, x: 898, y: 382, mouthRadius: 46 },
  ];

  // Aimed from (520, 290) toward right pitcher mouth (898, 366) over ~0.7s flight time
  const hitRight = predictSlingshotPitcherHit(520, 290, 416, 304, 1, pitchers, 20);
  assert.equal(hitRight.hitPitcherId, 1);
  assert.ok(hitRight.hitT > 0.1 && hitRight.hitT < 1.5);

  // Aimed straight upward with zero horizontal pull -> misses both side pitchers
  const missCenter = predictSlingshotPitcherHit(500, 260, 500, 320, 1, pitchers, 20);
  assert.equal(missCenter.hitPitcherId, null);
});

test('computeMultiCatchBonus, Nepenthes synergies, and computeAdaptiveSpawnDelay work deterministically', () => {
  assert.equal(computeMultiCatchBonus(1).label, null);
  assert.equal(computeMultiCatchBonus(1).scoreMult, 1);

  const dbl = computeMultiCatchBonus(2);
  assert.ok(dbl.label?.includes('DOBLE'));
  assert.equal(dbl.scoreMult, 1.35);
  assert.equal(dbl.auraBonus, 10);

  const trp = computeMultiCatchBonus(3);
  assert.ok(trp.label?.includes('TRIPLE'));
  assert.equal(trp.scoreMult, 1.7);
  assert.equal(trp.auraBonus, 16);

  // Nepenthes synergies
  const nepSticky = computeSynergyBonus({
    catchMethod: 'nepenthes',
    wasSlowedByDrosera: true,
    ownedCardIds: [],
  });
  assert.equal(nepSticky.scoreMult, 1.45);
  assert.ok(nepSticky.label?.includes('NÉCTAR PEGAJOSO'));

  const nepAura = computeSynergyBonus({
    catchMethod: 'nepenthes',
    wasSlowedByDrosera: false,
    ownedCardIds: [],
    auraActive: true,
  });
  assert.equal(nepAura.scoreMult, 1.35);
  assert.ok(nepAura.label?.includes('JARRO MAGNÉTICO'));

  // Adaptive spawn pacing removes dead air only when arena is empty and kills remain
  assert.equal(computeAdaptiveSpawnDelay(2.4, 0, 5), 0.42);
  assert.equal(computeAdaptiveSpawnDelay(0.2, 0, 5), 0.2);
  assert.equal(computeAdaptiveSpawnDelay(2.4, 2, 5), 2.4);
  assert.equal(computeAdaptiveSpawnDelay(2.4, 0, 0), 2.4);
});

test('Enemy AI enforces attack token pool, safe nyan_fly escape, and one-shot Boss Phase 2 enrage', () => {
  const traps: VenusTrap[] = [
    {
      id: 0,
      x: 500,
      y: 440,
      radius: 42,
      state: 'open',
      stateTimer: 0,
      maxStateTimer: 1,
      durability: 4,
      maxDurability: 4,
      triggerTouches: 0,
      triggerResetTimer: 0,
      snapAnim: 0,
      squash: 0,
      flashTimer: 0,
      hoveredBugId: null,
    },
  ];

  const baseBug = (overrides: Partial<BugEntity>): BugEntity => ({
    id: 1,
    kind: 'mosca_comun',
    policy: 'hover_venus',
    x: 500,
    y: 390,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 1,
    maxHp: 1,
    speed: 90,
    age: 9.5,
    phase: 0,
    targetTrapId: 0,
    touchCooldown: 0,
    slowedFactor: 1,
    stickyTimer: 0,
    flung: false,
    flungAge: 0,
    dying: false,
    deathTimer: 0,
    hitFlash: 0,
    squash: 0,
    attackTelegraph: 0,
    points: 100,
    specialCooldown: 4,
    trail: [],
    ...overrides,
  });

  // 1. Attack token pool caps simultaneous threats
  const cappedBug = baseBug({ age: 10 });
  stepEnemyBehavior(
    cappedBug,
    0.1,
    1,
    traps,
    'PLAYING',
    {
      onDamageGreenhouse: () => {},
      onBossSpawnTapDrop: () => {},
      onBossWakeSoilGnat: () => {},
      onBossSpawnMinion: () => {},
      onBossSpecialCue: () => {},
    },
    { activeThreatCount: 2, maxSimultaneousThreats: 2 }
  );
  assert.equal(cappedBug.attackTelegraph, 0, 'Bug should wait when attack token pool is full');

  // 2. Nyan Fly escapes cleanly after 11s without damaging greenhouse
  let hpDamaged = 0;
  let bonusEscaped = 0;
  const nyan = baseBug({ kind: 'nyan_fly', policy: 'sine_cruiser', age: 11.2, y: 180 });
  stepEnemyBehavior(nyan, 0.1, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {
      hpDamaged += 1;
    },
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
    onBonusBugEscaped: () => {
      bonusEscaped += 1;
    },
  });
  assert.equal(hpDamaged, 0);
  assert.equal(bonusEscaped, 1);

  // 3. Boss Phase 2 enrage triggers exactly once at <= 50% HP
  let phase2Count = 0;
  const boss = baseBug({
    kind: 'boss_tabano_45',
    policy: 'boss',
    hp: 5,
    maxHp: 10,
    y: 170,
    age: 2,
  });
  const cbs = {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
    onBossPhase2: () => {
      phase2Count += 1;
    },
  };
  stepEnemyBehavior(boss, 0.05, 1, traps, 'PLAYING', cbs);
  stepEnemyBehavior(boss, 0.05, 1, traps, 'PLAYING', cbs);
  assert.equal(phase2Count, 1);
  assert.equal(boss.enragedTriggered, true);
});

test('Cultivar evolutions unlock at seasonal boss waves 5, 10, and 15 with 2 choices each', () => {
  assert.equal(CULTIVARS.length, 6);
  const wave5 = getEvolutionChoicesForWave(5);
  assert.equal(wave5.length, 2);
  assert.ok(wave5.every((c) => c.plant === 'venus'));

  const wave10 = getEvolutionChoicesForWave(10);
  assert.equal(wave10.length, 2);
  assert.ok(wave10.every((c) => c.plant === 'drosera'));

  const wave15 = getEvolutionChoicesForWave(15);
  assert.equal(wave15.length, 2);
  assert.ok(wave15.every((c) => c.plant === 'sarracenia'));

  assert.equal(getEvolutionChoicesForWave(1).length, 0);
  assert.equal(getEvolutionChoicesForWave(20).length, 0);
});

test('Relic unlocks and challenge mutator stacking compute deterministically', () => {
  assert.equal(RELICS.length, 6);
  assert.equal(RELICS.filter((r) => r.starterUnlocked).length, 2);
  assert.equal(MUTATORS.length, 4);

  assert.deepEqual(
    evaluateRelicUnlocksForRun({ waveReached: 3, enemiesDefeated: 12, maxCombo: 4, victory: false }),
    []
  );
  assert.deepEqual(
    evaluateRelicUnlocksForRun({ waveReached: 5, enemiesDefeated: 15, maxCombo: 5, victory: false }),
    ['lupa_botanica']
  );
  assert.deepEqual(
    evaluateRelicUnlocksForRun({ waveReached: 12, enemiesDefeated: 90, maxCombo: 9, victory: false }).sort(),
    ['bandeja_termica', 'campana_vidrio', 'lupa_botanica']
  );
  assert.equal(
    evaluateRelicUnlocksForRun({ waveReached: 20, enemiesDefeated: 180, maxCombo: 12, victory: true }).length,
    4
  );

  const summary = computeMutatorSummary([
    'viento_zonda',
    'sequia_45c',
    'viento_zonda', // duplicate should be ignored
  ]);
  assert.equal(summary.scoreMult, 1.55);
  assert.equal(summary.waterDrainMult, 1.45);
  assert.equal(summary.enemySpeedMult, 1);
  assert.equal(summary.venusDurabilityPenalty, 0);
  assert.equal(summary.windAccelX, 175);

  const allMutators = computeMutatorSummary([
    'viento_zonda',
    'sequia_45c',
    'plaga_turbo',
    'trampas_fragiles',
  ]);
  assert.equal(allMutators.scoreMult, 2);
  assert.equal(allMutators.venusDurabilityPenalty, 1);
  assert.equal(allMutators.enemySpeedMult, 1.22);
});

test('aggregateModifiers merges Relic, Cultivar, and Mutator bonuses and Zonda wind deflects slingshot arcs', () => {
  const mods = aggregateModifiers('ranita_tucu', [], {
    relicId: 'sustrato_turba_premium',
    cultivars: {
      venus: 'dionaea_b52',
      drosera: 'drosera_capensis_alba',
    },
    mutators: ['viento_zonda', 'sequia_45c', 'trampas_fragiles'],
  });

  // Venus durability: +1 (sustrato) + 2 (B52) - 1 (trampas_fragiles) = +2
  assert.equal(mods.venusDurabilityBonus, 2);
  assert.equal(mods.venusRadiusBonus, 10);
  assert.ok(mods.droseraRadiusMult > 1.3);
  assert.ok(mods.scoreMult > 1.7);

  // Viento Zonda lateral acceleration shifts a straight-up toss into the right pitcher
  const pitchers = [
    { id: 0, x: 102, y: 382, mouthRadius: 46 },
    { id: 1, x: 898, y: 382, mouthRadius: 46 },
  ];
  const calmMiss = predictSlingshotPitcherHit(780, 260, 780, 300, 1, pitchers, 20, 0);
  assert.equal(calmMiss.hitPitcherId, null);

  const zondaHit = predictSlingshotPitcherHit(780, 260, 780, 300, 1, pitchers, 20, 175);
  assert.equal(zondaHit.hitPitcherId, 1);
});

test('preserveSurvivingEnemiesForNextWave keeps live bugs intact, filters corpses/OOB, and prevents instant hits', () => {
  const mkBug = (overrides: Partial<BugEntity>): BugEntity => ({
    id: 1,
    kind: 'mosca_comun',
    policy: 'hover_venus',
    x: 420,
    y: 260,
    vx: 35,
    vy: -12,
    radius: 20,
    hp: 2,
    maxHp: 2,
    speed: 90,
    age: 3.5,
    phase: 0.4,
    targetTrapId: 1,
    touchCooldown: 0,
    slowedFactor: 0.5,
    stickyTimer: 1.2,
    flung: false,
    flungAge: 0,
    dying: false,
    deathTimer: 0,
    hitFlash: 0,
    squash: 0,
    attackTelegraph: 0.85,
    points: 100,
    specialCooldown: 4,
    trail: [],
    ...overrides,
  });

  const liveThreat = mkBug({ id: 10, x: 420, y: 260, hp: 2, attackTelegraph: 0.85 });
  const liveCalm = mkBug({ id: 11, x: 640, y: 210, hp: 1, attackTelegraph: 0.1 });
  const dyingCorpse = mkBug({ id: 12, dying: true, deathTimer: 0.2 });
  const flungOob = mkBug({ id: 13, flung: true, x: 1180, y: -120 });

  const preserved = preserveSurvivingEnemiesForNextWave([liveThreat, liveCalm, dyingCorpse, flungOob]);
  assert.equal(preserved.length, 2);
  assert.deepEqual(
    preserved.map((b) => b.id),
    [10, 11]
  );
  // Exact position, velocity, HP, and sticky status preserved
  assert.equal(preserved[0].x, 420);
  assert.equal(preserved[0].y, 260);
  assert.equal(preserved[0].hp, 2);
  assert.equal(preserved[0].stickyTimer, 1.2);
  // Imminent attack telegraph clamped <= 0.35 so closing card modal never causes unfair instant damage
  assert.equal(preserved[0].attackTelegraph, 0.35);
  assert.equal(preserved[1].attackTelegraph, 0.1);
});

test('botany.ts challenges, myths, non-repeating picker, and botanical ranks are complete and valid', () => {
  assert.ok(VERIFIED_BOTANY_FACTS.length >= 16);
  assert.ok(BOTANY_CHALLENGES.length >= 15);
  assert.equal(BOTANY_MYTHS.length, 8);
  assert.ok(BOTANY_BONUS_REWARD.score > 0 && BOTANY_BONUS_REWARD.water > 0 && BOTANY_BONUS_REWARD.aura > 0);

  const challengeIds = new Set<string>();
  for (const ch of BOTANY_CHALLENGES) {
    assert.ok(!challengeIds.has(ch.id), `Duplicate challenge id: ${ch.id}`);
    challengeIds.add(ch.id);
    assert.equal(ch.options.length, 3);
    assert.ok(ch.correctIndex === 0 || ch.correctIndex === 1 || ch.correctIndex === 2);
    assert.ok(ch.question.length > 15);
    assert.ok(ch.explanation.length > 20);
  }

  // Non-repeating picker exhausts all unique challenges before recycling
  const used: string[] = [];
  const rng = createSeededRng('botany-quiz-seed');
  for (let i = 0; i < BOTANY_CHALLENGES.length; i++) {
    const picked = pickBotanyChallenge(used, rng);
    assert.ok(!used.includes(picked.id), 'pickBotanyChallenge must not repeat before exhausting pool');
    used.push(picked.id);
  }
  const recycled = pickBotanyChallenge(used, rng);
  assert.ok(challengeIds.has(recycled.id), 'pickBotanyChallenge should recycle cleanly once exhausted');

  // Botanical rank progression
  assert.equal(getBotanicalRank(0, 0).title, 'Visitante del Vivero');
  assert.equal(getBotanicalRank(1, 3).title, 'Aprendiz de Vivero');
  assert.equal(getBotanicalRank(3, 4).title, 'Cultivador Experimentado');
  assert.equal(getBotanicalRank(6, 7).title, 'Maestro Botánico de Tucumán');
});

test('Scientific accuracy & ATP content guard rejects known myths and inaccuracies across all content modules', () => {
  const factualCopy: string[] = [
    ...ALL_JOKES.map((j) => j.text),
    ...MEME_CARDS.flatMap((c) => [c.name, c.subtitle, c.description, c.botanicalNote]),
    ...CULTIVARS.flatMap((c) => [c.name, c.tagline, c.description, c.botanicalNote]),
    ...RELICS.flatMap((r) => [r.name, r.tagline, r.description, r.unlockHint]),
    ...MUTATORS.flatMap((m) => [m.name, m.description]),
    ...HERBARIO_ENTRIES.flatMap((h) => [h.title, h.scientificOrSeason, h.summary, h.careTip]),
    ...VERIFIED_BOTANY_FACTS.map((f) => f.text),
    ...BOTANY_CHALLENGES.flatMap((q) => [q.options[q.correctIndex], q.explanation]),
    ...BOTANY_MYTHS.map((m) => m.science),
    ...SCENARIOS.flatMap((s) => [s.name, s.tagline, s.mechanicSummary, s.botanicalNote, s.easyTip]),
    ...Object.values(GUIDE_TIPS).flatMap((g) => [g.title, g.body, g.controlHint ?? '']),
    ...MEME_CARDS.flatMap((c) => {
      const syn = getCardSynergyInfo(c);
      return [syn.pairLabel, syn.easyWhyAndHow];
    }),
  ];

  const allCopyIncludingPrompts: string[] = [
    ...factualCopy,
    ...BOTANY_CHALLENGES.flatMap((q) => [q.question, ...q.options]),
    ...BOTANY_MYTHS.map((m) => m.myth),
  ];

  const bannedFactualPhrases = [
    'aire acondicionado',
    'aturde insectos al instante',
    'campana de vidrio',
    'bandeja térmica',
    'de raíz a cilios',
    'flores amarillas en el sustrato',
    '15 a 20 segundos',
  ];

  for (const text of factualCopy) {
    const lower = text.toLowerCase();
    for (const banned of bannedFactualPhrases) {
      assert.ok(
        !lower.includes(banned),
        `Banned myth or inaccurate claim "${banned}" found in factual content: "${text}"`
      );
    }
  }

  for (const text of allCopyIncludingPrompts) {
    assert.ok(
      !text.toLowerCase().includes('al pedo'),
      `Non-ATP slang found in content: "${text}"`
    );
  }
});

test('GamepadController handles radial deadzone, rising/falling edges, twin-stick, nav repeat, and disconnect', () => {
  // Radial deadzone (0.14) suppresses drift and NaN safely while unlocking responsive micro-aim
  assert.deepEqual(applyRadialDeadzone(0.09, -0.09), { x: 0, y: 0 });
  assert.deepEqual(applyRadialDeadzone(Number.NaN, Number.POSITIVE_INFINITY), { x: 0, y: 0 });
  const microAim = applyRadialDeadzone(0.22, 0);
  assert.ok(microAim.x > 0 && microAim.x < 0.12, 'Subtle tilt above 0.14 should provide fine micro-aim');
  const fullRight = applyRadialDeadzone(1, 0);
  assert.ok(Math.abs(fullRight.x - 1) < 1e-6 && fullRight.y === 0);
  const gentleTilt = applyRadialDeadzone(0.6, 0);
  assert.ok(gentleTilt.x > 0 && gentleTilt.x < 0.6, 'Hybrid curve should preserve fine aim');

  const mkPad = (
    overrides: Partial<{
      connected: boolean;
      axes: number[];
      pressed: number[];
    }> = {}
  ): GamepadLike => {
    const pressedSet = new Set(overrides.pressed ?? []);
    return {
      id: 'Xbox Wireless Controller (Standard)',
      connected: overrides.connected ?? true,
      axes: overrides.axes ?? [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, (_, idx) => ({
        pressed: pressedSet.has(idx),
        value: pressedSet.has(idx) ? 1 : 0,
      })),
    };
  };

  const ctrl = new GamepadController();

  // Frame 1: A (0), B (1), RB (5), RT (7), D-Down (13), right stick tilted
  const s1 = ctrl.poll(0.016, [mkPad({ pressed: [0, 1, 5, 7, 13], axes: [0, 0, 0.85, -0.5] })]);
  assert.equal(s1.connected, true);
  assert.equal(s1.aPressed, true);
  assert.equal(s1.bPressed, true);
  assert.equal(s1.rbPressed, true);
  assert.equal(s1.rtPressed, true);
  assert.equal(s1.rtHeld, true);
  assert.equal(s1.navDown, true);
  assert.ok(s1.rightX > 0.5 && s1.rightY < -0.2);
  assert.equal(s1.anyActivity, true);

  // Frame 2 (held): rising edges clear, held stays true, navDown waits for initial delay
  const s2 = ctrl.poll(0.1, [mkPad({ pressed: [0, 7, 13] })]);
  assert.equal(s2.aPressed, false);
  assert.equal(s2.aHeld, true);
  assert.equal(s2.rtHeld, true);
  assert.equal(s2.navDown, false);

  // Frame 3 (after > 0.34s hold): navDown auto-repeats
  const s3 = ctrl.poll(0.26, [mkPad({ pressed: [0, 7, 13] })]);
  assert.equal(s3.navDown, true);

  // Frame 4 (release A & RT): falling release edges fire once
  const s4 = ctrl.poll(0.016, [mkPad({ pressed: [] })]);
  assert.equal(s4.aReleased, true);
  assert.equal(s4.rtReleased, true);
  assert.equal(s4.aHeld, false);

  // Disconnect resets edge memory cleanly
  const s5 = ctrl.poll(0.016, []);
  assert.equal(s5.connected, false);
  const s6 = ctrl.poll(0.016, [mkPad({ pressed: [9] })]);
  assert.equal(s6.connected, true);
  assert.equal(s6.startPressed, true);
});

test('Ecosystem combo rewards chaining distinct carnivorous species and Nectar Lure constants are valid', () => {
  assert.ok(NECTAR_LURE_COOLDOWN > 0);
  assert.ok(NECTAR_LURE_DURATION > 0);
  assert.ok(NECTAR_LURE_RADIUS >= 150);

  // Single plant repeated gives no ecosystem tier bonus
  const r1 = computeEcosystemBonus([], 'venus');
  assert.equal(r1.bonus.distinctCount, 1);
  assert.equal(r1.bonus.scoreMult, 1);
  assert.equal(r1.bonus.label, null);

  const r1Repeat = computeEcosystemBonus(r1.nextPlants, 'venus');
  assert.equal(r1Repeat.bonus.distinctCount, 1);
  assert.equal(r1Repeat.bonus.scoreMult, 1);

  // Companion preserves chain without inflating distinct species count
  const rComp = computeEcosystemBonus(r1Repeat.nextPlants, 'companion');
  assert.equal(rComp.bonus.distinctCount, 1);
  assert.deepEqual(rComp.nextPlants, ['venus']);

  // 2 distinct species -> ECOSISTEMA x2
  const r2 = computeEcosystemBonus(rComp.nextPlants, 'drosera');
  assert.equal(r2.bonus.distinctCount, 2);
  assert.equal(r2.bonus.scoreMult, 1.15);
  assert.equal(r2.bonus.auraBonus, 6);
  assert.ok(r2.bonus.label?.includes('x2'));

  // 3 distinct species -> ECOSISTEMA x3 + water bonus
  const r3 = computeEcosystemBonus(r2.nextPlants, 'sarracenia');
  assert.equal(r3.bonus.distinctCount, 3);
  assert.equal(r3.bonus.scoreMult, 1.3);
  assert.equal(r3.bonus.auraBonus, 10);
  assert.equal(r3.bonus.waterBonus, 4);

  // 4+ distinct species -> ECOSISTEMA x4
  const r4 = computeEcosystemBonus(r3.nextPlants, 'nepenthes');
  assert.equal(r4.bonus.distinctCount, 4);
  assert.equal(r4.bonus.scoreMult, 1.45);
  assert.equal(r4.bonus.auraBonus, 14);
  assert.equal(r4.bonus.waterBonus, 6);
  assert.ok(r4.bonus.label?.includes('ECOSISTEMA x4'));
});

test('computeGamepadMagneticAssist pulls smoothly toward highest-priority nearby targets and ignores far ones', () => {
  // Empty targets returns unchanged cursor
  const empty = computeGamepadMagneticAssist(400, 300, [], 1 / 60);
  assert.deepEqual(empty, { x: 400, y: 300, lockedKind: null });

  // Distant target outside magnetic radius does not pull cursor
  const far = computeGamepadMagneticAssist(
    200,
    200,
    [{ x: 500, y: 500, radius: 90, priority: 4, kind: 'drop' }],
    1 / 60
  );
  assert.deepEqual(far, { x: 200, y: 200, lockedKind: null });

  // High-priority beneficial rain drop wins over a slightly closer regular bug
  const prioritized = computeGamepadMagneticAssist(
    300,
    300,
    [
      { x: 325, y: 300, radius: 82, priority: 2, kind: 'bug' },
      { x: 350, y: 300, radius: 96, priority: 4, kind: 'drop' },
    ],
    1 / 60
  );
  assert.equal(prioritized.lockedKind, 'drop');
  assert.ok(prioritized.x > 300 && prioritized.x < 350, 'Pull should glide smoothly without teleporting');
  assert.equal(prioritized.y, 300);
});

test('tokenizeBotanyText preserves exact text, tags all 7 semantic families + stats, and guards Spanish boundaries', () => {
  const sample =
    'Usá agua destilada y mucho sol para la fotosíntesis. Nunca uses agua de canilla ni abono. La Venus necesita 2 toques en 20 a 30 segundos, Drosera usa mucílago pegajoso, Sarracenia hace latencia invernal y +30% de Aura.';
  const segs = tokenizeBotanyText(sample);

  // Lossless reconstruction
  assert.equal(segs.map((s) => s.text).join(''), sample);

  const kinds = new Set(segs.map((s) => s.kind));
  assert.ok(kinds.has('water'), 'Should detect water');
  assert.ok(kinds.has('sun'), 'Should detect sun');
  assert.ok(kinds.has('danger'), 'Should detect danger');
  assert.ok(kinds.has('nature'), 'Should detect nature');
  assert.ok(kinds.has('mucilage'), 'Should detect mucilage');
  assert.ok(kinds.has('winter'), 'Should detect winter');
  assert.ok(kinds.has('aura'), 'Should detect aura');
  assert.ok(kinds.has('stat'), 'Should detect numeric stats');

  // Word-boundary safety: "solución" must NOT match "sol"
  const boundarySegs = tokenizeBotanyText('La solución salina no es abono.');
  const sunHits = boundarySegs.filter((s) => s.kind === 'sun');
  assert.equal(sunHits.length, 0, '"solución" must not falsely trigger the "sol" highlight');

  // Icon deduplication: repeating the same category only puts showIcon=true on the first hit
  const dupSegs = tokenizeBotanyText('Agua de lluvia y agua destilada ayudan al agua pura.');
  const waterWithIcon = dupSegs.filter((s) => s.kind === 'water' && s.showIcon);
  assert.equal(waterWithIcon.length, 1, 'Only the first water highlight per block should render a pictogram');

  // Lossless across every real botany fact & myth explanation in the game
  for (const fact of VERIFIED_BOTANY_FACTS) {
    const out = tokenizeBotanyText(fact.text);
    assert.equal(out.map((s) => s.text).join(''), fact.text);
  }
  for (const myth of BOTANY_MYTHS) {
    const out = tokenizeBotanyText(myth.science);
    assert.equal(out.map((s) => s.text).join(''), myth.science);
  }
});

test('lookupBotanyTooltip returns scientifically accurate 1-line mini-fichas for key terms and kind fallbacks', () => {
  const cases: Array<
    [string, 'water' | 'sun' | 'danger' | 'nature' | 'mucilage' | 'winter' | 'aura', string]
  > = [
    ['agua destilada', 'water', 'mineral'],
    ['agua de canilla', 'danger', 'sales'],
    ['pelos sensores', 'nature', '2 toques'],
    ['mucílago', 'mucilage', 'curvan'],
    ['latencia invernal', 'winter', 'descans'],
    ['carne', 'danger', 'pudren'],
    ['abono', 'danger', 'quema'],
    ['fotosíntesis', 'sun', 'luz'],
  ];

  for (const [term, kind, expectedFragment] of cases) {
    const entry = lookupBotanyTooltip(term, kind);
    assert.ok(entry.title.length > 0, `Tooltip title missing for ${term}`);
    assert.ok(
      entry.summary.toLowerCase().includes(expectedFragment),
      `Tooltip for "${term}" should include "${expectedFragment}", got "${entry.summary}"`
    );
    assert.ok(!entry.summary.toLowerCase().includes('al pedo'), `Non-ATP slang in tooltip for ${term}`);
  }

  // Fallback for arbitrary unknown term of a semantic kind still returns a valid explanation
  const fallback = lookupBotanyTooltip('Aura', 'aura');
  assert.ok(fallback.title.length > 0 && fallback.summary.length > 10);
});

test('pickSpatialFocusCandidate navigates 2D menu grids accurately and GamepadController supports multi-slot & POV D-pad', () => {
  // Title menu layout: [0: Play full-width], [1: Herbario, 2: Ranking, 3: Logros], [4: Lectura fácil, 5: Daltonismo]
  const rects = [
    { left: 20, top: 100, width: 300, height: 54 }, // 0: Play
    { left: 20, top: 170, width: 92, height: 48 },  // 1: Herbario
    { left: 124, top: 170, width: 92, height: 48 }, // 2: Ranking
    { left: 228, top: 170, width: 92, height: 48 }, // 3: Logros
    { left: 20, top: 234, width: 130, height: 40 }, // 4: Lectura fácil
    { left: 162, top: 234, width: 130, height: 40 }, // 5: Daltonismo
  ];

  // From Play -> Down lands on Ranking (center-aligned below Play)
  assert.equal(pickSpatialFocusCandidate(0, rects, 'down'), 2);
  // From Ranking -> Left goes to Herbario, Right goes to Logros
  assert.equal(pickSpatialFocusCandidate(2, rects, 'left'), 1);
  assert.equal(pickSpatialFocusCandidate(2, rects, 'right'), 3);
  // From Herbario -> Down goes straight to Lectura fácil
  assert.equal(pickSpatialFocusCandidate(1, rects, 'down'), 4);
  // From Lectura fácil -> Right goes to Daltonismo, Up goes to Herbario
  assert.equal(pickSpatialFocusCandidate(4, rects, 'right'), 5);
  assert.equal(pickSpatialFocusCandidate(4, rects, 'up'), 1);

  // Multi-slot active pad selection: idle virtual pad at index 0, active real pad at index 1
  const idlePad: GamepadLike = {
    id: 'Virtual Idle Device',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  };
  const realPad: GamepadLike = {
    id: 'Real Bluetooth Pad',
    connected: true,
    mapping: '',
    // Non-standard DirectInput D-pad via axes[7] = +1 (Down) & moderate left stick tilt
    axes: [0, 0.58, 0, 0, 0, 0, 0, 1],
    buttons: Array.from({ length: 12 }, () => ({ pressed: false, value: 0 })),
  };

  const ctrl = new GamepadController();
  const snap = ctrl.poll(0.016, [idlePad, realPad]);
  assert.equal(snap.connected, true);
  assert.equal(snap.name, 'Real Bluetooth Pad');
  assert.equal(snap.navDown, true);

  // Sequential Right traversal with same-row matching visits EVERY control without dead ends
  const visited = new Set<number>([0]);
  let cursor = 0;
  for (let step = 0; step < rects.length; step++) {
    cursor = pickSpatialFocusCandidate(cursor, rects, 'right', true);
    visited.add(cursor);
  }
  assert.equal(visited.size, rects.length, 'Right traversal should reach every menu button');

  // allowWrap=false returns -1 at zone boundaries so zone-aware moveDomFocus transitions cleanly to header/footer
  assert.equal(pickSpatialFocusCandidate(0, rects, 'up', false), -1);
  assert.equal(pickSpatialFocusCandidate(4, rects, 'down', false), -1);
});

test('Scenarios registry exposes 3 distinct, extensible cultivation environments with real botanical mechanics', () => {
  assert.ok(SCENARIOS.length >= 3);
  assert.equal(DEFAULT_SCENARIO_ID, 'invernadero');
  assert.equal(isValidScenarioId('invernadero'), true);
  assert.equal(isValidScenarioId('indoor'), true);
  assert.equal(isValidScenarioId('exterior'), true);
  assert.equal(isValidScenarioId('marte'), false);

  const classic = getScenarioById('invernadero');
  const indoor = getScenarioById('indoor');
  const exterior = getScenarioById('exterior');

  assert.equal(classic.mechanics.waterDrainMult, 1);
  assert.equal(classic.mechanics.naturalRainEnabled, true);
  assert.equal(classic.mechanics.artificialLight, false);

  // Indoor LED: constant grow-light floor, faster Aura, no natural rain, more soil gnats
  assert.equal(indoor.mechanics.artificialLight, true);
  assert.ok(indoor.mechanics.minSunLevel >= 70);
  assert.ok(indoor.mechanics.auraChargeMult > 1);
  assert.equal(indoor.mechanics.naturalRainEnabled, false);
  assert.ok(indoor.mechanics.gnatSpawnMult > 1.15);

  // Exterior: full sun + more rain + faster evaporation + ambient breeze + score bonus
  assert.equal(exterior.mechanics.artificialLight, false);
  assert.ok(exterior.mechanics.sunGainMult > 1.2);
  assert.ok(exterior.mechanics.waterDrainMult > 1.15);
  assert.ok(exterior.mechanics.ambientWindAccelX > 0);
  assert.ok(exterior.mechanics.scoreMult > 1);
});

test('All 4 thematic mini-bosses execute unique behaviors via stepEnemyBehavior', () => {
  const traps: VenusTrap[] = [
    {
      id: 0,
      x: 380,
      y: 440,
      radius: 42,
      state: 'open',
      stateTimer: 0,
      maxStateTimer: 1,
      durability: 4,
      maxDurability: 4,
      triggerTouches: 0,
      triggerResetTimer: 0,
      snapAnim: 0,
      squash: 0,
      flashTimer: 0,
      hoveredBugId: null,
    },
  ];

  const makeMini = (kind: BugEntity['kind']): BugEntity => ({
    id: 201,
    kind,
    policy: 'boss',
    x: 500,
    y: 165,
    vx: 110,
    vy: 0,
    radius: 29,
    hp: 3,
    maxHp: 4,
    speed: 112,
    age: 1.5,
    phase: 0,
    targetTrapId: 0,
    touchCooldown: 0,
    slowedFactor: 1,
    stickyTimer: 0,
    flung: false,
    flungAge: 0,
    dying: false,
    deathTimer: 0,
    hitFlash: 0,
    squash: 0,
    attackTelegraph: 0,
    points: 340,
    bossName: 'Mini Test',
    specialCooldown: 0.01,
    trail: [],
  });

  // 1. Primavera: Moscón del Polen emits dash cue
  let cue = '';
  stepEnemyBehavior(makeMini('mini_moscon_polen'), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: (_x, _y, label) => {
      cue = label;
    },
  });
  assert.ok(cue.length > 0);

  // 2. Verano: Avispa de la Siesta drops scorching tap water
  let tapDrops = 0;
  stepEnemyBehavior(makeMini('mini_avispa_siesta'), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {
      tapDrops += 1;
    },
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
  });
  assert.equal(tapDrops, 1);

  // 3. Otoño: Polilla del Sustrato wakes a soil gnat
  let gnats = 0;
  stepEnemyBehavior(makeMini('mini_polilla_sustrato'), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {
      gnats += 1;
    },
    onBossSpawnMinion: () => {},
    onBossSpecialCue: () => {},
  });
  assert.equal(gnats, 1);

  // 4. Invierno: Tabanito de la Escarcha summons a scout minion
  let minions = 0;
  stepEnemyBehavior(makeMini('mini_tabanito_escarcha'), 0.05, 1, traps, 'PLAYING', {
    onDamageGreenhouse: () => {},
    onBossSpawnTapDrop: () => {},
    onBossWakeSoilGnat: () => {},
    onBossSpawnMinion: () => {
      minions += 1;
    },
    onBossSpecialCue: () => {},
  });
  assert.equal(minions, 1);
});

test('Card synergy explanations and stat chips cover every upgrade card and Guides cover every section & mechanic', () => {
  for (const card of MEME_CARDS) {
    const syn = getCardSynergyInfo(card);
    assert.ok(syn.plants.length >= 1, `Card ${card.id} should list at least 1 synergy partner`);
    assert.ok(syn.pairLabel.length > 5, `Card ${card.id} should have a clear synergy headline`);
    assert.ok(syn.easyWhyAndHow.length > 15, `Card ${card.id} should have an Easy-mode explanation`);
    const chips = getCardEffectChips(card);
    assert.ok(chips.length >= 1, `Card ${card.id} should expose scannable stat chips`);
  }

  const requiredTopics: GuideTopicId[] = [
    'section_title',
    'section_setup',
    'section_quiz',
    'section_cards',
    'section_evolution',
    'section_herbario',
    'section_achievements',
    'section_leaderboard',
    'mech_venus',
    'mech_drosera',
    'mech_sarracenia',
    'mech_nepenthes',
    'mech_pinguicula',
    'mech_nectar',
    'mech_aura',
    'mech_miniboss',
    'mech_dormancy',
    'mech_scenario_indoor',
    'mech_scenario_exterior',
  ];
  for (const id of requiredTopics) {
    const tip = GUIDE_TIPS[id];
    assert.ok(tip, `Missing guide topic: ${id}`);
    assert.ok(tip.title.length > 3 && tip.body.length > 15);
  }
});

test('Wave Missions create valid objectives across waves and advance/complete/fail cleanly', () => {
  // Wave 1 is always clean_venus; wave 2 is always pure_water_catch
  const m1 = createWaveMission(1, { hasSoilGnats: false });
  assert.equal(m1.id, 'clean_venus');
  assert.equal(m1.completed, false);
  assert.equal(m1.failed, false);

  // Failing clean_venus on empty snap prevents later completion
  const failedM1 = advanceWaveMission(m1, { type: 'venus_empty_snap' });
  assert.equal(failedM1.completedNow, false);
  assert.equal(failedM1.next?.failed, true);
  const afterClearFailed = advanceWaveMission(failedM1.next, { type: 'wave_cleared' });
  assert.equal(afterClearFailed.completedNow, false);
  assert.equal(afterClearFailed.next?.completed, false);

  // Clean wave clear completes clean_venus exactly once
  const clearedM1 = advanceWaveMission(m1, { type: 'wave_cleared' });
  assert.equal(clearedM1.completedNow, true);
  assert.equal(clearedM1.next?.completed, true);
  const clearedTwice = advanceWaveMission(clearedM1.next, { type: 'wave_cleared' });
  assert.equal(clearedTwice.completedNow, false);

  // Wave 2 pure_water_catch completes on 2nd pure drop
  const m2 = createWaveMission(2, { hasSoilGnats: false });
  assert.equal(m2.id, 'pure_water_catch');
  const step1 = advanceWaveMission(m2, { type: 'pure_water_collected' });
  assert.equal(step1.completedNow, false);
  assert.equal(step1.next?.progress, 1);
  const step2 = advanceWaveMission(step1.next, { type: 'pure_water_collected' });
  assert.equal(step2.completedNow, true);
  assert.equal(step2.next?.progress, 2);
  assert.equal(step2.next?.completed, true);

  // Deterministic pool sweep verifies all 6 mission kinds and their progress triggers
  const kindsSeen = new Set<string>();
  const sampleValues = [0.01, 0.2, 0.38, 0.55, 0.72, 0.92];
  for (const val of sampleValues) {
    const m = createWaveMission(10, { hasSoilGnats: true, rng: () => val });
    kindsSeen.add(m.id);
    if (m.id === 'drosera_synergy') {
      const a = advanceWaveMission(m, { type: 'drosera_synergy_catch' });
      const b = advanceWaveMission(a.next, { type: 'drosera_synergy_catch' });
      assert.equal(b.completedNow, true);
    } else if (m.id === 'sarracenia_dunk') {
      const a = advanceWaveMission(m, { type: 'sarracenia_dunk' });
      const b = advanceWaveMission(a.next, { type: 'sarracenia_dunk' });
      assert.equal(b.completedNow, true);
    } else if (m.id === 'ecosystem_chain') {
      assert.equal(m.target, 3);
      const a = advanceWaveMission(m, { type: 'ecosystem_count', value: 3 });
      assert.equal(a.completedNow, true);
    } else if (m.id === 'pinguicula_guard') {
      const a = advanceWaveMission(m, { type: 'pinguicula_slap' });
      const b = advanceWaveMission(a.next, { type: 'pinguicula_slap' });
      assert.equal(b.completedNow, true);
    }
  }
  assert.equal(kindsSeen.size, 6, 'All 6 wave mission kinds should be reachable');
});



