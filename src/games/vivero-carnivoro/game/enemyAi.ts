import { EnemyKind } from '../content/waves';
import { WORLD_W } from './rules';
import { BugEntity, ScreenMode, VenusTrap } from './types';

export interface EnemyStepCallbacks {
  onDamageGreenhouse: (amount: number, reason: string) => void;
  onBossSpawnTapDrop: (x: number) => void;
  onBossWakeSoilGnat: () => void;
  onBossSpawnMinion: (kind: EnemyKind, x: number, y: number) => void;
  onBossSpecialCue: (x: number, y: number, label: string, color: string) => void;
  onBossPhase2?: (boss: BugEntity) => void;
  onBonusBugEscaped?: (bug: BugEntity) => void;
}

export interface EnemyStepOptions {
  /** Number of regular enemies already in final attack telegraph this frame (attack token pool). */
  activeThreatCount?: number;
  maxSimultaneousThreats?: number;
}

export function pickTargetTrap(bug: BugEntity, traps: VenusTrap[]): VenusTrap | null {
  const openTraps = traps.filter((t) => t.state === 'open');
  const pool = openTraps.length > 0 ? openTraps : traps;
  if (pool.length === 0) return null;
  if (bug.targetTrapId !== null) {
    const existing = pool.find((t) => t.id === bug.targetTrapId);
    if (existing) return existing;
  }
  const chosen = pool[bug.id % pool.length] ?? null;
  bug.targetTrapId = chosen ? chosen.id : null;
  return chosen;
}

/**
 * Advances movement and attack AI for a single active (non-flung, non-dying) bug or seasonal boss.
 * Returns true if the bug should be removed from the arena (e.g., escaped or kamikaze collision).
 */
export function stepEnemyBehavior(
  bug: BugEntity,
  dt: number,
  waveSpeed: number,
  traps: VenusTrap[],
  screen: ScreenMode,
  cb: EnemyStepCallbacks,
  opts: EnemyStepOptions = {}
): boolean {
  const moveSpeed = bug.speed * waveSpeed * bug.slowedFactor;
  const maxThreats = opts.maxSimultaneousThreats ?? 2;
  const activeThreats = opts.activeThreatCount ?? 0;
  const canStartFinalThreat = bug.attackTelegraph >= 0.7 || activeThreats < maxThreats;

  if (bug.policy === 'glider') {
    bug.vx = Math.sin(bug.age * 3.5 + bug.phase) * 75 * bug.slowedFactor;
    bug.x += bug.vx * dt;
    bug.y += moveSpeed * 0.85 * dt;
    // Clear descending threat telegraph once the wasp nears the bench
    bug.attackTelegraph = bug.y > 370 ? Math.min(1, (bug.y - 370) / 110) : 0;
    if (bug.y > 495) {
      cb.onDamageGreenhouse(1, '¡Se escapó una avispita!');
      return true;
    }
    return false;
  }

  if (bug.policy === 'kamikaze') {
    const target = pickTargetTrap(bug, traps);
    const tx = target ? target.x : 500;
    const ty = target ? target.y - 40 : 410;
    const dx = tx - bug.x;
    const dy = ty - bug.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 155 && canStartFinalThreat) {
      bug.attackTelegraph = Math.min(1, bug.attackTelegraph + dt * 2.1);
    } else if (dist >= 155) {
      bug.attackTelegraph = Math.max(0, bug.attackTelegraph - dt * 1.6);
    }
    bug.vx = (dx / dist) * moveSpeed * 1.22;
    bug.vy = (dy / dist) * moveSpeed * 1.22;
    bug.x += bug.vx * dt;
    bug.y += bug.vy * dt;

    // Fair collision rule: requires full windup telegraph (>= 0.92), and if a Venus is mid-digest
    // while another open trap exists, bounce upward instead of instant cheap detonation.
    if (dist < 28 && bug.attackTelegraph >= 0.92 && target?.state !== 'open') {
      const otherOpen = traps.find((t) => t.state === 'open' && t.id !== target?.id);
      if (otherOpen) {
        bug.targetTrapId = otherOpen.id;
        bug.y = Math.max(150, bug.y - 85);
        bug.attackTelegraph = 0.2;
        return false;
      }
      cb.onDamageGreenhouse(1, '¡LEEROY MOSQUINS chocó!');
      return true;
    }
    return false;
  }

  if (bug.policy === 'zigzag') {
    const target = pickTargetTrap(bug, traps);
    const tx = target ? target.x : 500;
    const ty = target ? target.y - 42 : 405;
    const dx = tx - bug.x;
    const dy = ty - bug.y;
    const dist = Math.hypot(dx, dy) || 1;
    const beatPulse = 0.6 + Math.abs(Math.sin(bug.age * 5.2)) * 0.9;
    bug.vx = (dx / dist) * moveSpeed * beatPulse + Math.cos(bug.age * 7) * 85;
    bug.vy = (dy / dist) * moveSpeed * beatPulse + Math.sin(bug.age * 7) * 40;
    bug.x += bug.vx * dt;
    bug.y += bug.vy * dt;

    // Fair pressure if left buzzing unchallenged for too long (respects attack token pool)
    if (bug.age > 12.0 && screen === 'PLAYING' && canStartFinalThreat) {
      bug.attackTelegraph = Math.min(1, bug.attackTelegraph + dt * 1.25);
      if (bug.attackTelegraph >= 1 && bug.age > 13.1) {
        cb.onDamageGreenhouse(1, '¡Mosquito Bizarrap picó las hojas!');
        return true;
      }
    }
    return false;
  }

  if (bug.policy === 'sine_cruiser') {
    bug.x += bug.vx * waveSpeed * bug.slowedFactor * dt;
    bug.y = 250 + Math.sin(bug.age * 2.6 + bug.phase) * 135;
    if (bug.x < 75 || bug.x > WORLD_W - 75) bug.vx *= -1;
    // High-value bonus fly: escapes cleanly after 11s if not intercepted (no unfair HP penalty!)
    if (bug.age > 11.0 && screen === 'PLAYING') {
      cb.onBonusBugEscaped?.(bug);
      return true;
    }
    return false;
  }

  if (bug.policy === 'boss') {
    stepUniqueBossBehavior(bug, dt, moveSpeed, traps, cb);
    return false;
  }

  // Default: hover_venus
  const target = pickTargetTrap(bug, traps);
  const tx = target ? target.x + Math.sin(bug.age * 4 + bug.phase) * 18 : 500;
  const ty = target ? target.y - 44 + Math.cos(bug.age * 5 + bug.phase) * 12 : 395;
  const dx = tx - bug.x;
  const dy = ty - bug.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist > 14) {
    bug.vx = (dx / dist) * moveSpeed;
    bug.vy = (dy / dist) * moveSpeed;
    bug.x += bug.vx * dt;
    bug.y += bug.vy * dt;
  } else {
    bug.vx = Math.sin(bug.age * 6 + bug.phase) * 24;
    bug.x += bug.vx * dt;
    bug.y += Math.cos(bug.age * 5 + bug.phase) * 18 * dt;
  }

  // Only escalate to a bite telegraph once near the traps AND within the simultaneous attacker budget
  if (bug.age > 11.2 && dist < 85 && screen === 'PLAYING' && canStartFinalThreat) {
    bug.attackTelegraph = Math.min(1, bug.attackTelegraph + dt * 1.1);
    if (bug.attackTelegraph >= 1 && bug.age > 12.6) {
      cb.onDamageGreenhouse(1, '¡Un bicho mordió las hojas!');
      return true;
    }
  } else if (bug.attackTelegraph > 0 && dist >= 85) {
    bug.attackTelegraph = Math.max(0, bug.attackTelegraph - dt * 1.4);
  }
  return false;
}

/**
 * Distinct combat personalities for the 4 seasonal bosses:
 * 1. boss_mosquito_feo (Spring): Enrages below 50% HP with figure-8 evasive zigzags & quicker feints.
 * 2. boss_tabano_45 (Summer 45°C): Shakes off scorching tap-water mineral drops & high-speed heat dives.
 * 3. boss_audrina (Autumn): Wakes substrate gnats on Pinguicula spots during patrol.
 * 4. boss_moscalero (Winter): Summons scout minions & executes alternating rapid dives.
 */
function stepUniqueBossBehavior(
  bug: BugEntity,
  dt: number,
  moveSpeed: number,
  traps: VenusTrap[],
  cb: EnemyStepCallbacks
): void {
  const isMini =
    bug.kind === 'mini_moscon_polen' ||
    bug.kind === 'mini_avispa_siesta' ||
    bug.kind === 'mini_polilla_sustrato' ||
    bug.kind === 'mini_tabanito_escarcha';

  const enraged = !isMini && bug.hp <= Math.ceil(bug.maxHp * 0.5);
  if (enraged && !bug.enragedTriggered) {
    bug.enragedTriggered = true;
    cb.onBossPhase2?.(bug);
  }
  bug.specialCooldown = (bug.specialCooldown ?? 2.8) - dt;

  // Cycle timing varies slightly per boss / mini-boss archetype
  const cycleLen = isMini
    ? 6.1
    : bug.kind === 'boss_tabano_45'
      ? 5.6
      : bug.kind === 'boss_moscalero'
      ? 5.9
      : bug.kind === 'boss_mosquito_feo' && enraged
      ? 5.4
      : 6.4;
  const patrolEnd = cycleLen * 0.56;
  const telegraphEnd = cycleLen * 0.72;
  const diveCycle = bug.age % cycleLen;

  if (diveCycle < patrolEnd) {
    bug.attackTelegraph = 0;

    if (bug.kind === 'mini_moscon_polen') {
      // Spring Mini-Boss: nimble pollen figure-8 patrol + trap feint
      const targetX = 500 + Math.sin(bug.age * 1.85) * 265;
      const targetY = 185 + Math.sin(bug.age * 3.7) * 38;
      bug.vx = (targetX - bug.x) * 2.9;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.8) * bug.slowedFactor;
      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = 4.2;
        const openTraps = traps.filter((t) => t.state === 'open');
        if (openTraps.length > 0) {
          bug.targetTrapId = openTraps[Math.floor(Math.random() * openTraps.length)].id;
        }
        cb.onBossSpecialCue(bug.x, bug.y - 40, '¡NUBE DE POLEN!', '#FACC15');
      }
      return;
    }

    if (bug.kind === 'mini_avispa_siesta') {
      // Summer Mini-Boss: fast swooping glide + shakes off 1 tap-water drop
      const targetX = 500 + Math.sin(bug.age * 1.95) * 300;
      const targetY = 160 + Math.cos(bug.age * 3.1) * 34;
      bug.vx = (targetX - bug.x) * 3.1;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.9) * bug.slowedFactor;
      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = 4.3;
        cb.onBossSpawnTapDrop(Math.max(165, Math.min(WORLD_W - 165, bug.x)));
        cb.onBossSpecialCue(bug.x, bug.y - 40, '¡SIESTA TUCUMANA!', '#FB923C');
      }
      return;
    }

    if (bug.kind === 'mini_polilla_sustrato') {
      // Autumn Mini-Boss: swooping moth arcs + wakes 1 soil gnat on Pinguicula
      const targetX = 500 + Math.sin(bug.age * 1.35) * 275;
      const targetY = 192 + Math.sin(bug.age * 2.5) * 42;
      bug.vx = (targetX - bug.x) * 2.5;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.5) * bug.slowedFactor;
      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = 4.5;
        cb.onBossWakeSoilGnat();
        cb.onBossSpecialCue(bug.x, bug.y - 40, '¡POLILLA AL SUSTRATO!', '#C084FC');
      }
      return;
    }

    if (bug.kind === 'mini_tabanito_escarcha') {
      // Winter Mini-Boss: brisk horizontal frost patrol + summons 1 scout fly
      const targetX = 500 + Math.sin(bug.age * 1.75) * 310;
      const targetY = 166 + Math.cos(bug.age * 2.8) * 32;
      bug.vx = (targetX - bug.x) * 3.0;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.8) * bug.slowedFactor;
      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = 4.8;
        cb.onBossSpawnMinion('mosca_comun', Math.max(160, Math.min(WORLD_W - 160, bug.x)), bug.y + 30);
        cb.onBossSpecialCue(bug.x, bug.y - 40, '¡ESCARCHA RÁPIDA!', '#38BDF8');
      }
      return;
    }

    if (bug.kind === 'boss_mosquito_feo') {
      // Rockstar Mosquito: snappy figure-8 zigzag when below 50% HP
      const freq = enraged ? 2.15 : 1.35;
      const ampX = enraged ? 310 : 270;
      const targetX = 500 + Math.sin(bug.age * freq) * ampX;
      const targetY = 178 + Math.sin(bug.age * freq * 2) * (enraged ? 52 : 34);
      bug.vx = (targetX - bug.x) * (enraged ? 3.4 : 2.5);
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * (enraged ? 3.2 : 2.5)) * bug.slowedFactor;

      if (enraged && bug.specialCooldown <= 0) {
        bug.specialCooldown = 3.6;
        // Shift target trap to keep player reading Venus timing
        const openTraps = traps.filter((t) => t.state === 'open');
        if (openTraps.length > 0) {
          bug.targetTrapId = openTraps[Math.floor(Math.random() * openTraps.length)].id;
        }
        cb.onBossSpecialCue(bug.x, bug.y - 46, '¡FINTA ROCKSTAR!', '#C084FC');
      }
    } else if (bug.kind === 'boss_tabano_45') {
      // Summer 45°C Horsefly: wide sweeping heat patrol + drops scorching tap water!
      const targetX = 500 + Math.sin(bug.age * 1.65) * 325;
      const targetY = 152 + Math.cos(bug.age * 2.6) * 30;
      bug.vx = (targetX - bug.x) * 3.0;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.8) * bug.slowedFactor;

      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = enraged ? 2.7 : 3.4;
        cb.onBossSpawnTapDrop(Math.max(160, Math.min(WORLD_W - 160, bug.x)));
        cb.onBossSpecialCue(bug.x, bug.y - 46, '¡45 °C! ¡CANILLA!', '#FB923C');
      }
    } else if (bug.kind === 'boss_audrina') {
      // Autumn Substrate Queen: graceful wave patrol + wakes Pinguicula gnats!
      const targetX = 500 + Math.sin(bug.age * 1.15) * 285;
      const targetY = 190 + Math.sin(bug.age * 2.2) * 44;
      bug.vx = (targetX - bug.x) * 2.4;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.4) * bug.slowedFactor;

      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = enraged ? 3.2 : 4.0;
        cb.onBossWakeSoilGnat();
        cb.onBossSpecialCue(bug.x, bug.y - 46, '¡DESPERTÓ MOSQUITAS!', '#F49FB6');
      }
    } else {
      // Winter Moscalero Moscalá: commanding sweep + summons scout minions!
      const targetX = 500 + Math.sin(bug.age * 1.45) * 300;
      const targetY = 165 + Math.cos(bug.age * 2.4) * 38;
      bug.vx = (targetX - bug.x) * 2.8;
      bug.x += bug.vx * dt * bug.slowedFactor;
      bug.y += (targetY - bug.y) * Math.min(1, dt * 2.7) * bug.slowedFactor;

      if (bug.specialCooldown <= 0) {
        bug.specialCooldown = enraged ? 3.5 : 4.4;
        const minionKind: EnemyKind = Math.random() > 0.45 ? 'avispita_caida' : 'mosca_comun';
        cb.onBossSpawnMinion(minionKind, Math.max(150, Math.min(WORLD_W - 150, bug.x)), bug.y + 34);
        cb.onBossSpecialCue(bug.x, bug.y - 46, '¡AL ATAQUE, MUCHACHOS!', '#38BDF8');
      }
    }
    return;
  }

  if (diveCycle < telegraphEnd) {
    bug.attackTelegraph = 1;
    bug.y -= 16 * dt;
    return;
  }

  // Active dive phase toward target trap
  const target = pickTargetTrap(bug, traps);
  const tx = target ? target.x : 500;
  const ty = target ? target.y - 44 : 400;
  const dx = tx - bug.x;
  const dy = ty - bug.y;
  const dist = Math.hypot(dx, dy) || 1;
  const diveMult =
    bug.kind === 'boss_tabano_45' ? 1.65 : bug.kind === 'boss_moscalero' ? 1.58 : 1.45;
  bug.vx = (dx / dist) * moveSpeed * diveMult;
  bug.vy = (dy / dist) * moveSpeed * diveMult;
  bug.x += bug.vx * dt;
  bug.y += bug.vy * dt;

  if (dist < 32 && diveCycle > cycleLen - 0.35) {
    cb.onDamageGreenhouse(1, `¡${bug.bossName || 'El Jefe'} mordió el vivero!`);
    bug.y = 165;
    bug.attackTelegraph = 0;
  }
}
