import { MicrogameId, MicrogameRuntime } from './types';
import { WORLD_H, WORLD_W } from './rules';

export interface MicrogameFeedbackEvent {
  x: number;
  y: number;
  kind: 'good' | 'perfect' | 'flap' | 'bad';
  label?: string;
}

const MICROGAME_ORDER: MicrogameId[] = [
  'balde_destilada',
  'flappy_mosca',
  'bailando_insecto',
  'corralito_moscas',
  'atrapalas_todas',
];

export function createMicrogame(index: number): MicrogameRuntime {
  const id = MICROGAME_ORDER[index % MICROGAME_ORDER.length];

  if (id === 'flappy_mosca') {
    return {
      id,
      title: '¡FLAPPY MOSCA!',
      instruction: 'Tocá / Espacio para volar entre las hojas sin chocar',
      timeLeft: 5.5,
      duration: 5.5,
      goal: 1,
      progress: 0,
      failed: false,
      won: false,
      finished: false,
      finishHoldTimer: 0,
      playerX: 240,
      playerY: 290,
      playerVy: 0,
      beatTimer: 0,
      items: [
        { id: 1, x: 560, y: 170, vx: -220, vy: 0, r: 52, good: false, hit: false },
        { id: 2, x: 560, y: 455, vx: -220, vy: 0, r: 52, good: false, hit: false },
        { id: 3, x: 840, y: 205, vx: -220, vy: 0, r: 52, good: false, hit: false },
        { id: 4, x: 840, y: 490, vx: -220, vy: 0, r: 52, good: false, hit: false },
      ],
    };
  }

  if (id === 'bailando_insecto') {
    return {
      id,
      title: 'BAILANDO POR UN INSECTO',
      instruction: 'Tocá / Espacio cuando las notas lleguen al círculo dorado',
      timeLeft: 5.5,
      duration: 5.5,
      goal: 4,
      progress: 0,
      failed: false,
      won: false,
      finished: false,
      finishHoldTimer: 0,
      playerX: 500,
      playerY: 420,
      playerVy: 0,
      beatTimer: 0,
      items: [0, 1, 2, 3, 4].map((i) => ({
        id: i + 1,
        x: 880 + i * 165,
        y: 320,
        vx: -230,
        vy: 0,
        r: 28,
        good: true,
        hit: false,
      })),
    };
  }

  if (id === 'corralito_moscas') {
    return {
      id,
      title: 'CORRALITO DE MOSCAS',
      instruction: 'Tocá cada mosca para meterla en el corral del medio (4)',
      timeLeft: 5.5,
      duration: 5.5,
      goal: 4,
      progress: 0,
      failed: false,
      won: false,
      finished: false,
      finishHoldTimer: 0,
      playerX: 500,
      playerY: 310,
      playerVy: 0,
      beatTimer: 0,
      corralBox: { x: 370, y: 210, w: 260, h: 200 },
      items: [0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2;
        return {
          id: i + 1,
          x: 500 + Math.cos(angle) * 280,
          y: 310 + Math.sin(angle) * 185,
          vx: Math.cos(angle + 1.4) * 85,
          vy: Math.sin(angle + 1.4) * 85,
          r: 28,
          good: true,
          hit: false,
        };
      }),
    };
  }

  if (id === 'atrapalas_todas') {
    return {
      id,
      title: '¡ATRAPALAS A TODAS!',
      instruction: 'Hacé clic / tocá o apretá Espacio en las 5 moscas rápidas',
      timeLeft: 5.5,
      duration: 5.5,
      goal: 5,
      progress: 0,
      failed: false,
      won: false,
      finished: false,
      finishHoldTimer: 0,
      playerX: 500,
      playerY: 310,
      playerVy: 0,
      beatTimer: 0,
      items: [0, 1, 2, 3, 4, 5].map((i) => ({
        id: i + 1,
        x: 180 + (i % 3) * 300 + (Math.random() - 0.5) * 70,
        y: 190 + Math.floor(i / 3) * 210 + (Math.random() - 0.5) * 50,
        vx: (Math.random() > 0.5 ? 1 : -1) * (110 + i * 12),
        vy: (Math.random() > 0.5 ? 1 : -1) * (85 + i * 10),
        r: 30,
        good: true,
        hit: false,
      })),
    };
  }

  // Default: Desafío del Balde de Agua Destilada
  return {
    id: 'balde_destilada',
    title: 'BALDE DE AGUA DESTILADA',
    instruction: 'Mové el balde (mouse / ← →): juntá 4 gotas azules, esquivá la canilla',
    timeLeft: 5.5,
    duration: 5.5,
    goal: 4,
    progress: 0,
    failed: false,
    won: false,
    finished: false,
    finishHoldTimer: 0,
    playerX: 500,
    playerY: 490,
    playerVy: 0,
    beatTimer: 0,
    items: [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      id: i + 1,
      x: 170 + ((i * 143) % 660),
      y: 60 - i * 85,
      vx: 0,
      vy: 195 + (i % 3) * 28,
      r: 22,
      good: i !== 2 && i !== 5,
      hit: false,
    })),
  };
}

export function stepMicrogame(
  mg: MicrogameRuntime,
  dt: number,
  input: {
    pointerX: number;
    pointerY: number;
    justClicked: boolean;
    keyLeft: boolean;
    keyRight: boolean;
    keyActionJustPressed: boolean;
  },
  onGoodFeedback: (ev: MicrogameFeedbackEvent) => void,
  onBadFeedback: (ev: MicrogameFeedbackEvent) => void
): void {
  if (mg.finished) {
    mg.finishHoldTimer += dt;
    return;
  }

  mg.timeLeft = Math.max(0, mg.timeLeft - dt);
  mg.beatTimer += dt;

  if (mg.id === 'balde_destilada') {
    if (input.keyLeft) mg.playerX -= 460 * dt;
    if (input.keyRight) mg.playerX += 460 * dt;
    if (!input.keyLeft && !input.keyRight && input.pointerX > 0) {
      mg.playerX += (input.pointerX - mg.playerX) * Math.min(1, dt * 14);
    }
    mg.playerX = Math.max(110, Math.min(WORLD_W - 110, mg.playerX));

    for (const item of mg.items) {
      if (item.hit) continue;
      item.y += item.vy * dt;
      if (item.y > WORLD_H + 30) {
        item.y = -20;
        item.x = 140 + Math.random() * (WORLD_W - 280);
      }
      const dx = Math.abs(item.x - mg.playerX);
      const dy = Math.abs(item.y - mg.playerY);
      if (dx < 68 && dy < 38) {
        item.hit = true;
        if (item.good) {
          mg.progress += 1;
          onGoodFeedback({ x: item.x, y: mg.playerY - 22, kind: 'good', label: '¡H2O!' });
          if (mg.progress >= mg.goal) {
            mg.won = true;
            mg.finished = true;
          }
        } else {
          mg.failed = true;
          mg.finished = true;
          onBadFeedback({ x: item.x, y: mg.playerY - 22, kind: 'bad', label: '¡Canilla!' });
        }
      }
    }
  } else if (mg.id === 'flappy_mosca') {
    if (input.justClicked || input.keyActionJustPressed) {
      mg.playerVy = -290;
      onGoodFeedback({ x: mg.playerX, y: mg.playerY, kind: 'flap' });
    }
    mg.playerVy += 740 * dt;
    mg.playerY += mg.playerVy * dt;
    if (mg.playerY < 90) {
      mg.playerY = 90;
      mg.playerVy = 0;
    }
    if (mg.playerY > WORLD_H - 90) {
      mg.failed = true;
      mg.finished = true;
      onBadFeedback({ x: mg.playerX, y: mg.playerY, kind: 'bad', label: '¡Pum!' });
      return;
    }

    for (const obs of mg.items) {
      obs.x += obs.vx * dt;
      if (obs.x < -70) obs.x = WORLD_W + 90;
      const dist = Math.hypot(mg.playerX - obs.x, mg.playerY - obs.y);
      if (dist < obs.r + 18) {
        mg.failed = true;
        mg.finished = true;
        onBadFeedback({ x: mg.playerX, y: mg.playerY, kind: 'bad', label: '¡Chocaste!' });
        return;
      }
    }

    if (mg.timeLeft <= 0) {
      mg.progress = 1;
      mg.won = true;
      mg.finished = true;
    }
  } else if (mg.id === 'bailando_insecto') {
    const targetX = 270;
    const targetY = 320;
    for (const note of mg.items) {
      if (note.hit) continue;
      note.x += note.vx * dt;
      if (note.x < 110) {
        note.x = WORLD_W + 90;
      }
    }
    if (input.justClicked || input.keyActionJustPressed) {
      let bestNote = null as (typeof mg.items)[number] | null;
      let bestDist = Infinity;
      for (const note of mg.items) {
        if (note.hit) continue;
        const d = Math.abs(note.x - targetX);
        if (d < bestDist) {
          bestDist = d;
          bestNote = note;
        }
      }
      if (bestNote && bestDist <= 78) {
        bestNote.hit = true;
        mg.progress += 1;
        const isPerfect = bestDist <= 28;
        onGoodFeedback({
          x: targetX,
          y: targetY - 24,
          kind: isPerfect ? 'perfect' : 'good',
          label: isPerfect ? '¡PERFECTO!' : '¡BIEN!',
        });
        if (mg.progress >= mg.goal) {
          mg.won = true;
          mg.finished = true;
        }
      } else {
        onBadFeedback({ x: targetX, y: targetY - 24, kind: 'bad', label: '¡Casi!' });
      }
    }
  } else if (mg.id === 'corralito_moscas') {
    const box = mg.corralBox!;
    for (const bug of mg.items) {
      if (bug.hit) {
        bug.x += bug.vx * 0.4 * dt;
        bug.y += bug.vy * 0.4 * dt;
        if (bug.x < box.x + 25 || bug.x > box.x + box.w - 25) bug.vx *= -1;
        if (bug.y < box.y + 25 || bug.y > box.y + box.h - 25) bug.vy *= -1;
        continue;
      }
      bug.x += bug.vx * dt;
      bug.y += bug.vy * dt;
      if (bug.x < 100 || bug.x > WORLD_W - 100) bug.vx *= -1;
      if (bug.y < 120 || bug.y > WORLD_H - 100) bug.vy *= -1;
    }

    if (input.justClicked || input.keyActionJustPressed) {
      let targetBug = null as (typeof mg.items)[number] | null;
      if (input.keyActionJustPressed) {
        targetBug = mg.items.find((b) => !b.hit) ?? null;
      } else {
        for (const bug of mg.items) {
          if (bug.hit) continue;
          if (Math.hypot(bug.x - input.pointerX, bug.y - input.pointerY) < bug.r + 36) {
            targetBug = bug;
            break;
          }
        }
      }
      if (targetBug) {
        const hitX = targetBug.x;
        const hitY = targetBug.y;
        targetBug.hit = true;
        targetBug.x = box.x + box.w / 2 + (Math.random() - 0.5) * 90;
        targetBug.y = box.y + box.h / 2 + (Math.random() - 0.5) * 70;
        mg.progress += 1;
        onGoodFeedback({ x: hitX, y: hitY, kind: 'good', label: '¡Adentro!' });
        if (mg.progress >= mg.goal) {
          mg.won = true;
          mg.finished = true;
        }
      }
    }
  } else if (mg.id === 'atrapalas_todas') {
    for (const bug of mg.items) {
      if (bug.hit) continue;
      bug.x += bug.vx * dt;
      bug.y += bug.vy * dt;
      if (bug.x < 100 || bug.x > WORLD_W - 100) bug.vx *= -1;
      if (bug.y < 130 || bug.y > WORLD_H - 110) bug.vy *= -1;
    }
    if (input.justClicked || input.keyActionJustPressed) {
      let targetBug = null as (typeof mg.items)[number] | null;
      if (input.keyActionJustPressed) {
        targetBug = mg.items.find((b) => !b.hit) ?? null;
      } else {
        for (const bug of mg.items) {
          if (bug.hit) continue;
          if (Math.hypot(bug.x - input.pointerX, bug.y - input.pointerY) < bug.r + 36) {
            targetBug = bug;
            break;
          }
        }
      }
      if (targetBug) {
        const hitX = targetBug.x;
        const hitY = targetBug.y;
        targetBug.hit = true;
        mg.progress += 1;
        onGoodFeedback({ x: hitX, y: hitY, kind: 'good', label: '¡Atrapada!' });
        if (mg.progress >= mg.goal) {
          mg.won = true;
          mg.finished = true;
        }
      }
    }
  }

  if (mg.timeLeft <= 0 && !mg.finished) {
    mg.won = mg.progress >= mg.goal;
    mg.failed = !mg.won;
    mg.finished = true;
  }
}
