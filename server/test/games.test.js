import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { toPublicGameScore } from '../src/schemas/game-runtime-schemas.js';
import { sanitizePublicGamesPreview } from '../src/utils/game-visibility.js';
import { startTestServer } from './helpers/http.js';

function createFakeAuth(sessionData) {
  return {
    handler: async () => new Response(null, { status: 404 }),
    api: { getSession: async () => sessionData },
  };
}

test('los juegos responden 503 mientras la autenticación no esté configurada', async (context) => {
  const origin = await startTestServer(createApp(), context);
  const response = await fetch(`${origin}/api/games`);

  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).error.code, 'AUTH_NOT_CONFIGURED');
});

test('los juegos exigen una sesión iniciada', async (context) => {
  const app = createApp({ auth: createFakeAuth(null), authProviders: ['google'] });
  const origin = await startTestServer(app, context);
  const response = await fetch(`${origin}/api/games`);

  assert.equal(response.status, 401);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).error.code, 'AUTH_REQUIRED');
});

test('una sesión válida desbloquea la lista de juegos', async (context) => {
  const app = createApp({
    auth: createFakeAuth({ user: { name: 'Ana' }, session: { id: 'session-1' } }),
    authProviders: ['google'],
  });
  const origin = await startTestServer(app, context);
  const response = await fetch(`${origin}/api/games`);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.meta.unlocked, true);
  assert.equal(result.meta.playerName, 'Ana');
  assert.ok(result.data.length >= 2);
  assert.deepEqual(
    result.data.map((game) => game.slug),
    ['dionaea-strike', 'vivero-carnivoro'],
  );
  assert.equal(result.data[0].coverImage, '/images/games/dionaea-strike-menu.webp');
  assert.ok(result.data[0].coverAlt.length > 0);
  assert.equal(result.data[1].coverImage, '/images/games/vivero-carnivoro-menu.webp');
  assert.ok(result.data[1].coverAlt.length > 0);
});

test('sanitizePublicGamesPreview completa coverImage y coverAlt por defecto en juegos heredados', () => {
  const preview = sanitizePublicGamesPreview([
    {
      slug: 'dionaea-strike',
      title: 'Dionaea Strike',
      description: 'Arcade aéreo.',
      status: 'playable',
      embedUrl: '/jugar-dionaea.html',
    },
    {
      slug: 'vivero-carnivoro',
      title: 'Vivero Carnívoro',
      description: 'Defendé tu vivero.',
      status: 'playable',
      embedUrl: '/jugar-vivero.html',
    },
  ]);

  assert.equal(preview[0].coverImage, '/images/games/dionaea-strike-menu.webp');
  assert.ok(preview[0].coverAlt.includes('Dionaea Strike'));
  assert.equal(preview[1].coverImage, '/images/games/vivero-carnivoro-menu.webp');
  assert.ok(preview[1].coverAlt.includes('Vivero Carnívoro'));
});

test('POST y GET /api/games/vivero-carnivoro/scores persisten levelReached 20 y petId ranita_tucu', async (context) => {
  const app = createApp({
    auth: createFakeAuth({ user: { name: 'Facu', email: 'facu@example.com' }, session: { id: 'session-vc' } }),
    authProviders: ['google'],
  });
  const origin = await startTestServer(app, context);

  const saveRes = await fetch(`${origin}/api/games/vivero-carnivoro/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      score: 14850,
      highScore: 14850,
      maxCombo: 28,
      levelReached: 20,
      victory: true,
      elapsedSec: 420,
      enemiesDefeated: 185,
      damageTaken: 1,
      petId: 'ranita_tucu',
      difficulty: 'hard',
    }),
  });
  assert.equal(saveRes.status, 201);
  const saveJson = await saveRes.json();
  assert.equal(saveJson.data.levelReached, 20);
  assert.equal(saveJson.data.petId, 'ranita_tucu');
  assert.equal(saveJson.data.victory, true);

  const listRes = await fetch(`${origin}/api/games/vivero-carnivoro/scores?limit=10`);
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.ok, true);
  assert.equal(listJson.scores.length, 1);
  assert.equal(listJson.scores[0].playerName, 'Facu');
  assert.equal(listJson.scores[0].score, 14850);
  assert.equal(listJson.scores[0].levelReached, 20);
  assert.equal(listJson.scores[0].petId, 'ranita_tucu');
});

test('un juego inexistente devuelve un error predecible', async (context) => {
  const app = createApp({
    auth: createFakeAuth({ user: { name: 'Ana' }, session: { id: 'session-1' } }),
    authProviders: ['google'],
  });
  const origin = await startTestServer(app, context);
  const response = await fetch(`${origin}/api/games/juego-inexistente`);

  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'GAME_NOT_FOUND');
});

test('GET /api/games/:slug/scores exige autenticación o auth configurada', async (context) => {
  const unconfiguredOrigin = await startTestServer(createApp(), context);
  const res503 = await fetch(`${unconfiguredOrigin}/api/games/dionaea-strike/scores`);
  assert.equal(res503.status, 503);
  assert.equal(res503.headers.get('cache-control'), 'no-store');
  assert.equal((await res503.json()).error.code, 'AUTH_NOT_CONFIGURED');

  const app = createApp({ auth: createFakeAuth(null), authProviders: ['google'] });
  const origin = await startTestServer(app, context);
  const res401 = await fetch(`${origin}/api/games/dionaea-strike/scores`);
  assert.equal(res401.status, 401);
  assert.equal(res401.headers.get('cache-control'), 'no-store');
  assert.equal((await res401.json()).error.code, 'AUTH_REQUIRED');
});

test('POST y GET /api/games/:slug/scores persisten difficulty y petId tucan, ordenan desempates y omiten PII', async (context) => {
  let activePlayer = { name: 'Ana', email: 'ana.secreto@example.com' };
  const app = createApp({
    auth: {
      handler: async () => new Response(null, { status: 404 }),
      api: {
        getSession: async () => ({ user: activePlayer, session: { id: 'session-scores' } }),
      },
    },
    authProviders: ['google'],
  });
  const origin = await startTestServer(app, context);

  // Invalid difficulty -> 400
  const invalidDiffRes = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: 5000, difficulty: 'impossible' }),
  });
  assert.equal(invalidDiffRes.status, 400);
  assert.equal((await invalidDiffRes.json()).error.code, 'VALIDATION_ERROR');

  // 1) POST with omitted difficulty (defaults to 'normal') & petId 'tucan'
  const rDefault = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      score: 12000,
      highScore: 12000,
      maxCombo: 25,
      levelReached: 5,
      victory: true,
      elapsedSec: 300,
      enemiesDefeated: 80,
      damageTaken: 2,
      petId: 'tucan',
    }),
  });
  assert.equal(rDefault.status, 201);
  const rDefaultJson = await rDefault.json();
  assert.equal(rDefaultJson.data.difficulty, 'normal');
  assert.equal(rDefaultJson.data.petId, 'tucan');

  // 2) POST with equal score (12000) but victory: false -> ranks below victory: true
  activePlayer = { name: 'Beto', email: 'beto.privado@example.com' };
  const rLossTie = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      score: 12000,
      highScore: 12000,
      maxCombo: 40,
      levelReached: 5,
      victory: false,
      elapsedSec: 210,
      enemiesDefeated: 60,
      damageTaken: 5,
      petId: 'roy',
      difficulty: 'easy',
    }),
  });
  assert.equal(rLossTie.status, 201);

  // 3) POST highest score with difficulty: 'hard' and petId: 'tucan'
  activePlayer = { name: 'Carla', email: 'carla.pii@example.com' };
  const rTopHard = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      score: 18500,
      highScore: 18500,
      maxCombo: 52,
      levelReached: 5,
      victory: true,
      elapsedSec: 280,
      enemiesDefeated: 110,
      damageTaken: 1,
      petId: 'tucan',
      difficulty: 'hard',
    }),
  });
  assert.equal(rTopHard.status, 201);

  // 4) POST equal score (12000) & victory: true but lower levelReached (4 vs 5)
  activePlayer = { name: 'Diego', email: 'diego@example.com' };
  const rWinLowLevel = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      score: 12000,
      highScore: 12000,
      maxCombo: 99,
      levelReached: 4,
      victory: true,
      elapsedSec: 180,
      enemiesDefeated: 50,
      damageTaken: 3,
      petId: 'batricio',
      difficulty: 'normal',
    }),
  });
  assert.equal(rWinLowLevel.status, 201);

  // Unknown game slug -> 404
  const notFoundRes = await fetch(`${origin}/api/games/no-existe-slug/scores`);
  assert.equal(notFoundRes.status, 404);
  assert.equal((await notFoundRes.json()).error.code, 'GAME_NOT_FOUND');

  // Invalid limit query -> 400
  const badLimitZero = await fetch(`${origin}/api/games/dionaea-strike/scores?limit=0`);
  assert.equal(badLimitZero.status, 400);
  const badLimitStr = await fetch(`${origin}/api/games/dionaea-strike/scores?limit=abc`);
  assert.equal(badLimitStr.status, 400);

  // GET leaderboard sorted accurately with PII strictly excluded
  const listRes = await fetch(`${origin}/api/games/dionaea-strike/scores?limit=99`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.headers.get('cache-control'), 'no-store');
  const listBody = await listRes.json();
  assert.equal(listBody.ok, true);
  assert.equal(listBody.scores.length, 4);

  assert.deepEqual(
    listBody.scores.map((s) => ({ playerName: s.playerName, score: s.score, difficulty: s.difficulty, petId: s.petId })),
    [
      { playerName: 'Carla', score: 18500, difficulty: 'hard', petId: 'tucan' },
      { playerName: 'Ana', score: 12000, difficulty: 'normal', petId: 'tucan' },
      { playerName: 'Diego', score: 12000, difficulty: 'normal', petId: 'batricio' },
      { playerName: 'Beto', score: 12000, difficulty: 'easy', petId: 'roy' },
    ],
  );

  for (const row of listBody.scores) {
    assert.ok(typeof row.scoreId === 'string' && row.scoreId.startsWith('SCR-'));
    assert.equal('playerEmail' in row, false);
    assert.equal('isAdmin' in row, false);
    assert.equal('_id' in row, false);
    assert.equal('updatedAt' in row, false);
    assert.equal('gameSlug' in row, false);
  }

  // Respects explicit small limit
  const topTwoRes = await fetch(`${origin}/api/games/dionaea-strike/scores?limit=2`);
  assert.equal(topTwoRes.status, 200);
  assert.equal((await topTwoRes.json()).scores.length, 2);
});

test('GET /api/games/:slug/scores clampa limit > 50 a 50 entradas', async (context) => {
  const app = createApp({
    auth: createFakeAuth({ user: { name: 'Ana', email: 'ana@example.com' }, session: { id: 'session-clamp' } }),
    authProviders: ['google'],
  });
  const origin = await startTestServer(app, context);

  for (let i = 0; i < 55; i += 1) {
    const res = await fetch(`${origin}/api/games/dionaea-strike/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: 100 + i, difficulty: 'normal' }),
    });
    assert.equal(res.status, 201);
  }

  const clampedRes = await fetch(`${origin}/api/games/dionaea-strike/scores?limit=100`);
  assert.equal(clampedRes.status, 200);
  const clampedBody = await clampedRes.json();
  assert.equal(clampedBody.scores.length, 50);
  assert.equal(clampedBody.scores[0].score, 154);

  const defaultLimitRes = await fetch(`${origin}/api/games/dionaea-strike/scores`);
  assert.equal(defaultLimitRes.status, 200);
  assert.equal((await defaultLimitRes.json()).scores.length, 10);
});

test('toPublicGameScore normaliza valores numéricos no finitos o corruptos sin producir NaN ni null', () => {
  const sanitized = toPublicGameScore({
    id: 'legacy-bad-1',
    playerName: 'Malformado',
    score: 'bad',
    highScore: Number.NaN,
    maxCombo: Number.POSITIVE_INFINITY,
    levelReached: 'bad-level',
    elapsedSec: '',
    enemiesDefeated: null,
    damageTaken: undefined,
    difficulty: 'nightmare',
    playerEmail: 'secret@example.com',
    isAdmin: true,
  });

  assert.equal(sanitized.scoreId, 'legacy-bad-1');
  assert.equal(sanitized.score, 0);
  assert.equal(sanitized.highScore, 0);
  assert.equal(sanitized.maxCombo, 0);
  assert.equal(sanitized.levelReached, 1);
  assert.equal(sanitized.elapsedSec, 0);
  assert.equal(sanitized.enemiesDefeated, 0);
  assert.equal(sanitized.damageTaken, 0);
  assert.equal(sanitized.difficulty, 'normal');
  assert.equal('playerEmail' in sanitized, false);
  assert.equal('isAdmin' in sanitized, false);
});
