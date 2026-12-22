import { PlantType } from '../content/cards';
import { CompanionId } from '../content/companions';
import { ActiveCultivars, CultivarId } from '../content/cultivarsAndRelics';
import { ScenarioId } from '../content/scenarios';
import { SeasonId } from '../content/waves';
import {
  drawCachedGreenhouseBench,
  drawCachedParallaxBackdrop,
  drawCachedWinterFrost,
} from './renderBackground';
import {
  CompanionMood,
  DISPLAY_FONT,
  drawBug,
  drawCompanion,
  drawImpactRings,
  drawMicrogameStage,
  drawParticles,
  drawResourceDrop,
  drawSlingshotAim,
  INK,
  readableFontPx,
  roundRectPath,
} from './renderEntities';
import { WORLD_H, WORLD_W } from './rules';
import {
  BugEntity,
  FloatingText,
  ImpactRing,
  MicrogameRuntime,
  MucilageZone,
  NectarLure,
  NepenthesCatcher,
  Particle,
  PinguiculaSpot,
  PollenMote,
  ResourceDrop,
  SarraceniaPitcher,
  SlingshotState,
  VenusTrap,
} from './types';

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export interface RenderState {
  time: number;
  season: SeasonId;
  scenarioId: ScenarioId;
  dayPhase: number;
  auraActive: boolean;
  auraTimeLeft: number;
  damageFlash: number;
  waterLevel: number;
  reducedMotion: boolean;
  highContrast: boolean;
  shakeX: number;
  shakeY: number;
  activePlant: PlantType;
  companionId: CompanionId;
  companionHop: number;
  companionMood: CompanionMood;
  traps: VenusTrap[];
  mucilage: MucilageZone[];
  sarracenias: SarraceniaPitcher[];
  nepenthes: NepenthesCatcher;
  pinguiculas: PinguiculaSpot[];
  bugs: BugEntity[];
  drops: ResourceDrop[];
  particles: Particle[];
  impactRings: ImpactRing[];
  pollen: PollenMote[];
  floatingTexts: FloatingText[];
  slingshot: SlingshotState;
  windAccelX?: number;
  activeCultivars?: ActiveCultivars;
  pointerWorldX: number;
  pointerWorldY: number;
  hoverTrapId: number | null;
  hoverBugId: number | null;
  microgame: MicrogameRuntime | null;
  nectarLure?: NectarLure | null;
  gamepadCursorActive?: boolean;
  isTitleBackdrop: boolean;
}

export function computeViewportTransform(
  canvasWidth: number,
  canvasHeight: number,
  topSafePx = 68,
  bottomSafePx = 76
): ViewportTransform {
  const usableW = Math.max(240, canvasWidth - 16);
  const usableH = Math.max(200, canvasHeight - topSafePx - bottomSafePx);
  const scale = Math.min(usableW / WORLD_W, usableH / WORLD_H);
  const offsetX = (canvasWidth - WORLD_W * scale) / 2;
  const offsetY = topSafePx + (usableH - WORLD_H * scale) / 2;
  return { scale, offsetX, offsetY, width: canvasWidth, height: canvasHeight };
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  vp: ViewportTransform,
  state: RenderState
): void {
  const { width, height } = vp;
  ctx.save();

  // 1. Offscreen-cached full-bleed Tucumán conservatory backdrop grounded seamlessly to bench horizon
  const benchHorizonY = vp.offsetY + 510 * vp.scale;
  drawCachedParallaxBackdrop(
    ctx,
    width,
    height,
    benchHorizonY,
    state.season,
    state.dayPhase,
    state.time,
    state.reducedMotion,
    state.scenarioId
  );

  // Apply playfield transform + damped trauma camera shake
  ctx.save();
  ctx.translate(vp.offsetX + state.shakeX, vp.offsetY + state.shakeY);
  ctx.scale(vp.scale, vp.scale);

  if (state.microgame) {
    drawMicrogameStage(ctx, state.microgame, state.time);
    drawImpactRings(ctx, state.impactRings);
    drawParticles(ctx, state.particles);
    if (state.gamepadCursorActive) {
      drawGamepadCursor(ctx, state.pointerWorldX, state.pointerWorldY, state.activePlant, state.time);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // 2. Seasonal atmospheric weather particles (lapacho petals, 45°C heat shimmer, autumn leaves, frost, or indoor LED dust)
  drawSeasonalAtmosphere(
    ctx,
    state.pollen,
    state.season,
    state.time,
    state.dayPhase,
    state.reducedMotion,
    state.scenarioId
  );

  // 2b. Active wind streaks (Viento Zonda mutator or Exterior gentle breeze)
  if (!state.isTitleBackdrop && state.windAccelX && Math.abs(state.windAccelX) > 1 && !state.reducedMotion) {
    const dir = state.windAccelX > 0 ? 1 : -1;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const speed = 260 + (i % 3) * 75;
      const rawX = (state.time * speed * dir + i * 165) % (WORLD_W + 220);
      const sx = rawX < -110 ? rawX + WORLD_W + 220 : rawX > WORLD_W + 110 ? rawX - (WORLD_W + 220) : rawX;
      const sy = 95 + i * 44 + Math.sin(state.time * 3 + i) * 10;
      const len = 58 + (i % 3) * 26;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.42)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + dir * len * 0.5, sy - 6, sx + dir * len, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Offscreen-cached handcrafted potting bench, distilled tray & lower supply shelf
  drawCachedGreenhouseBench(ctx, state.season, state.time, state.scenarioId);

  // 4. Dynamic altitude shadows cast on bench by flying bugs & drops
  drawAltitudeShadows(ctx, state.bugs, state.drops);

  // 5. Nepenthes braided tropical vine rail & hanging gourd pitcher (or corner botanical framing on Title screen)
  if (!state.isTitleBackdrop) {
    drawNepenthes(ctx, state.nepenthes, state.activePlant === 'nepenthes', state.time);
    if (state.auraActive) {
      // Visual magnetic nectar vortex showing active Nepenthes Aura pull!
      ctx.save();
      ctx.translate(state.nepenthes.x, state.nepenthes.y - 6);
      const pulse = 0.24 + Math.sin(state.time * 8) * 0.08;
      ctx.strokeStyle = `rgba(74, 222, 128, ${(pulse + 0.32).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -state.time * 52;
      ctx.beginPath();
      ctx.arc(0, 0, 62 + Math.sin(state.time * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 224, 102, ${(pulse + 0.18).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.lineDashOffset = state.time * 42;
      ctx.beginPath();
      ctx.arc(0, 0, 88 + Math.cos(state.time * 5) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  } else {
    drawTitleCornerBotanicals(ctx, state.time, state.reducedMotion);
  }

  // 6. Sarracenia side trumpet pitchers seated in artisanal terracotta pots
  for (const pitcher of state.sarracenias) {
    drawSarracenia(
      ctx,
      pitcher,
      state.activePlant === 'sarracenia',
      state.time,
      state.activeCultivars?.sarracenia
    );
  }

  // 7. Expressive reactive companion perched on bench
  drawCompanion(ctx, state.companionId, state.time, state.companionHop, state.companionMood);

  // 8. Venus Flytrap artisanal pots with lush basal rosettes & sculpted 3/4 hinged clamshell jaws
  for (const trap of state.traps) {
    drawVenusTrap(
      ctx,
      trap,
      state.time,
      !state.isTitleBackdrop && state.activePlant === 'venus',
      state.hoverTrapId === trap.id,
      vp.scale,
      state.activeCultivars?.venus
    );
  }

  // 9. Pinguicula butterwort succulent rosettes anchored in mossy terracotta saucers
  for (const spot of state.pinguiculas) {
    drawPinguiculaSpot(ctx, spot, state.time, state.activePlant === 'pinguicula', vp.scale);
  }

  // 10. Drosera crystalline translucent mucilage gel & sparkling dew pearls
  for (const zone of state.mucilage) {
    drawMucilageZone(ctx, zone, state.time, state.activeCultivars?.drosera);
  }

  // 10b. Extrafloral Nectar Lure aroma beacon (draws insects toward chosen trap/zone)
  if (!state.isTitleBackdrop && state.nectarLure) {
    drawNectarLure(ctx, state.nectarLure, state.time, state.reducedMotion);
  }

  // 11. Falling resource drops (rain, distilled, tap, Sánguche de Milanga)
  for (const drop of state.drops) {
    if (!drop.collected) {
      drawResourceDrop(ctx, drop, state.time, vp.scale, state.highContrast);
    }
  }

  // 12. Distinct Bugs & 4 Showstopper Seasonal Bosses
  for (const bug of state.bugs) {
    const isGrabbed = state.slingshot.active && state.slingshot.bugId === bug.id;
    const isHovered = !state.isTitleBackdrop && state.hoverBugId === bug.id;
    drawBug(ctx, bug, state.time, isGrabbed, isHovered, vp.scale);
  }

  // 13. Sarracenia exact parabolic slingshot aim line with pitcher hit-lock preview & Zonda wind
  if (state.slingshot.active) {
    drawSlingshotAim(ctx, state.slingshot, state.time, state.sarracenias, state.windAccelX ?? 0);
  }

  // 14. Active tool reticle cue for Drosera / Sarracenia
  if (!state.isTitleBackdrop && state.activePlant === 'drosera') {
    const pulse = 1 + Math.sin(state.time * 8) * 0.05;
    ctx.save();
    ctx.translate(state.pointerWorldX, state.pointerWorldY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (!state.isTitleBackdrop && state.activePlant === 'sarracenia' && !state.slingshot.active) {
    const target =
      state.bugs.find((b) => !b.dying && b.id === state.hoverBugId) ||
      state.bugs.find((b) => !b.dying && !b.flung);
    if (target) {
      const pulse = 1 + Math.sin(state.time * 10) * 0.06;
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.94)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, target.radius + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 14b. Crisp botanical crosshair when steering with a Gamepad / Joystick
  if (!state.isTitleBackdrop && state.gamepadCursorActive) {
    drawGamepadCursor(ctx, state.pointerWorldX, state.pointerWorldY, state.activePlant, state.time);
  }

  // 15. Impact shockwave rings + Multi-shape pooled particles
  drawImpactRings(ctx, state.impactRings);
  drawParticles(ctx, state.particles);

  // 16. Floating cartoon text popups with spring pop-in & double ink stroke
  for (let i = 0; i < state.floatingTexts.length; i++) {
    const ft = state.floatingTexts[i];
    if (!ft.active) continue;
    const progress = 1 - ft.life / ft.maxLife;
    const popScale = progress < 0.14 ? 0.62 + (progress / 0.14) * 0.5 : 1.0;
    const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.6));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(ft.x, ft.y);
    ctx.scale(popScale, popScale);
    const fpx = readableFontPx(Math.round(21 * ft.scale), vp.scale, 13);
    ctx.font = `800 ${fpx}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, 0, 2);
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }

  ctx.restore(); // end playfield transform

  // 17. Cached winter frosted glass corners (only in glasshouse Invernadero)
  if (state.season === 'invierno' && state.scenarioId === 'invernadero') {
    drawCachedWinterFrost(ctx, width, height);
  }

  // 18. Aura Mode ("Modo Neo-penthes") radiant emerald-gold framing vignette
  if (state.auraActive) {
    ctx.save();
    const pulse = 0.28 + Math.sin(state.time * 7) * 0.06;
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(34, 197, 94, 0)');
    grad.addColorStop(0.75, `rgba(22, 101, 52, ${(pulse * 0.55).toFixed(3)})`);
    grad.addColorStop(1, `rgba(20, 83, 45, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 19. Greenhouse damage peripheral flash
  if (state.damageFlash > 0.01) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.25,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${(state.damageFlash * 0.45).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 20. Subtle dehydration amber edge warning when distilled water drops critically low (< 20%)
  if (!state.isTitleBackdrop && state.waterLevel < 20) {
    const severity = Math.max(0, Math.min(1, (20 - state.waterLevel) / 20));
    const breath = 0.75 + Math.sin(state.time * 5.2) * 0.25;
    const alpha = severity * 0.34 * breath;
    ctx.save();
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.74
    );
    grad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    grad.addColorStop(1, `rgba(217, 119, 6, ${alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  ctx.restore();
}

function drawSeasonalAtmosphere(
  ctx: CanvasRenderingContext2D,
  pollen: PollenMote[],
  season: SeasonId,
  time: number,
  dayPhase: number,
  reducedMotion: boolean,
  scenarioId: ScenarioId = 'invernadero'
): void {
  const isNight = Math.sin(dayPhase * Math.PI * 2) < 0;
  ctx.save();

  // Indoor grow room: floating soft magenta/warm-white LED dust motes only
  if (scenarioId === 'indoor') {
    for (let i = 0; i < pollen.length; i++) {
      const m = pollen[i];
      const alpha = 0.25 + Math.sin(time * 2.4 + m.phase) * 0.16;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(244, 114, 182, ${alpha.toFixed(2)})`
          : `rgba(254, 249, 195, ${(alpha + 0.08).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Summer Tucumán 45°C subtle rising heat-shimmer lines near horizon
  if (season === 'verano' && !reducedMotion) {
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const hx = 120 + i * 155;
      const rise = (time * 26 + i * 47) % 130;
      const hy = 475 - rise;
      const alpha = Math.sin((rise / 130) * Math.PI) * 0.3;
      ctx.strokeStyle = `rgba(255, 237, 213, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + Math.sin(time * 6 + i) * 9, hy - 14, hx, hy - 28);
      ctx.stroke();
    }
  }

  for (let i = 0; i < pollen.length; i++) {
    const m = pollen[i];
    const alpha = 0.36 + Math.sin(time * 2.2 + m.phase) * 0.22;

    if (season === 'primavera' && i % 2 === 0) {
      // Tumbling pink Tucumán Lapacho blossom petals with soft inner highlight
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(time * 1.4 + m.phase);
      ctx.fillStyle = `rgba(244, 114, 182, ${(alpha + 0.28).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.r * 2.5, m.r * 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(253, 242, 248, ${(alpha + 0.1).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(-m.r * 0.5, -m.r * 0.2, m.r * 1.1, m.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (season === 'otono' && i % 2 === 0) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(time * 1.2 + m.phase);
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(245, 158, 11, ${(alpha + 0.28).toFixed(2)})`
          : `rgba(234, 88, 12, ${(alpha + 0.25).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(-m.r * 2.6, 0);
      ctx.quadraticCurveTo(0, -m.r * 1.9, m.r * 2.6, 0);
      ctx.quadraticCurveTo(0, m.r * 1.9, -m.r * 2.6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (season === 'invierno' && i % 2 === 0) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(time * 0.6 + m.phase);
      ctx.strokeStyle = `rgba(224, 242, 254, ${(alpha + 0.34).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      const r = m.r * 1.85;
      for (let a = 0; a < 3; a++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = isNight
        ? `rgba(186, 230, 253, ${alpha.toFixed(2)})`
        : season === 'verano'
          ? `rgba(253, 224, 71, ${(alpha + 0.16).toFixed(2)})`
          : `rgba(255, 245, 188, ${(alpha + 0.1).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAltitudeShadows(
  ctx: CanvasRenderingContext2D,
  bugs: BugEntity[],
  drops: ResourceDrop[]
): void {
  ctx.save();
  for (const bug of bugs) {
    if (bug.dying || bug.x < 45 || bug.x > WORLD_W - 45) continue;
    const alt = Math.max(0, Math.min(1, (505 - bug.y) / 420));
    const rx = bug.radius * (1.08 - alt * 0.55);
    const ry = Math.max(3, rx * 0.28);
    ctx.fillStyle = `rgba(26, 20, 18, ${(0.26 - alt * 0.14).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(bug.x, 514, Math.max(6, rx), ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of drops) {
    if (d.collected || d.x < 45 || d.x > WORLD_W - 45) continue;
    const alt = Math.max(0, Math.min(1, (505 - d.y) / 450));
    const rx = d.radius * (0.95 - alt * 0.5);
    ctx.fillStyle = `rgba(26, 20, 18, ${(0.22 - alt * 0.12).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(d.x, 514, Math.max(5, rx), Math.max(2.5, rx * 0.25), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Artisanal Tucumán terracotta pot with warm kiln-fired shading, cast rim shadow,
 * subtle emerald-ochre folk trim stripe, specular highlight, and live sphagnum moss tufts!
 */
function drawArtisanalTerracottaPot(
  ctx: CanvasRenderingContext2D,
  topW: number,
  botW: number,
  topY: number,
  botY: number,
  rimH: number,
  showSoilMound: boolean
): void {
  // Grounded contact shadow on bench/tray
  ctx.fillStyle = 'rgba(24, 16, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, botY + 2, botW + 10, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kiln-fired clay body gradient
  const potGrad = ctx.createLinearGradient(-topW, topY, topW, topY);
  potGrad.addColorStop(0, '#8E381B');
  potGrad.addColorStop(0.24, '#D9653B');
  potGrad.addColorStop(0.52, '#E67A4E');
  potGrad.addColorStop(0.82, '#B94B25');
  potGrad.addColorStop(1, '#7A2D14');

  ctx.fillStyle = potGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-topW, topY + rimH * 0.5);
  ctx.lineTo(topW, topY + rimH * 0.5);
  ctx.lineTo(botW, botY);
  ctx.quadraticCurveTo(0, botY + 5, -botW, botY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cast shadow immediately beneath pot rim lip
  ctx.fillStyle = 'rgba(58, 22, 10, 0.36)';
  ctx.beginPath();
  ctx.moveTo(-topW + 1.5, topY + rimH * 0.6);
  ctx.lineTo(topW - 1.5, topY + rimH * 0.6);
  ctx.lineTo(topW - 3.5, topY + rimH + 6);
  ctx.lineTo(-topW + 3.5, topY + rimH + 6);
  ctx.closePath();
  ctx.fill();

  // Hand-painted subtle Andean-Tucumán decorative ceramic trim band near bottom
  const bandY = botY - 12;
  ctx.strokeStyle = 'rgba(253, 246, 227, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-botW - 2, bandY);
  ctx.lineTo(botW + 2, bandY);
  ctx.stroke();

  // Warm clay specular highlight on sunlit left slope
  ctx.fillStyle = 'rgba(255, 244, 226, 0.26)';
  ctx.beginPath();
  ctx.moveTo(-topW * 0.72, topY + rimH + 3);
  ctx.lineTo(-topW * 0.46, topY + rimH + 3);
  ctx.lineTo(-botW * 0.48, botY - 6);
  ctx.lineTo(-botW * 0.72, botY - 6);
  ctx.closePath();
  ctx.fill();

  // Sculpted flared terracotta rim
  const rimGrad = ctx.createLinearGradient(-topW - 6, topY, topW + 6, topY + rimH);
  rimGrad.addColorStop(0, '#C95A32');
  rimGrad.addColorStop(0.32, '#F49468');
  rimGrad.addColorStop(0.75, '#D46137');
  rimGrad.addColorStop(1, '#8C3619');
  ctx.fillStyle = rimGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -topW - 6, topY, (topW + 6) * 2, rimH, 6);
  ctx.fill();
  ctx.stroke();

  // Crisp top rim highlight strip
  ctx.fillStyle = 'rgba(255, 248, 232, 0.34)';
  roundRectPath(ctx, -topW - 2, topY + 2.5, (topW + 2) * 2, 4, 2);
  ctx.fill();

  if (showSoilMound) {
    // Rich dark moist peat + perlite + live green sphagnum moss tufts!
    ctx.fillStyle = '#472B1D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, topY + 1, topW - 4, 9.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Live green sphagnum moss tufts perched along soil edges
    ctx.fillStyle = '#65A30D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (const [mx, my, mr] of [
      [-topW * 0.65, topY + 1, 6.5],
      [topW * 0.64, topY + 1, 6],
    ]) {
      ctx.beginPath();
      ctx.arc(mx, my, mr, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      ctx.stroke();
    }

    // Crisp white perlite grains in peat
    ctx.fillStyle = 'rgba(253, 246, 227, 0.68)';
    ctx.beginPath();
    ctx.arc(-16, topY - 2, 1.9, 0, Math.PI * 2);
    ctx.arc(11, topY - 3, 1.7, 0, Math.PI * 2);
    ctx.arc(22, topY - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVenusTrap(
  ctx: CanvasRenderingContext2D,
  trap: VenusTrap,
  time: number,
  isVenusMode: boolean,
  isHovered: boolean,
  vpScale: number,
  cultivar?: CultivarId
): void {
  const isB52 = cultivar === 'dionaea_b52';
  const isRedDragon = cultivar === 'dionaea_red_dragon';
  ctx.save();
  ctx.translate(trap.x, trap.y);

  // 1. Artisanal Tucumán terracotta pot
  drawArtisanalTerracottaPot(ctx, 42, 32, 12, 66, 16, true);

  // 2. Jeweled durability pips inset on pot front (real 4-snap botanical limit!)
  const pipCount = trap.maxDurability;
  const pipSpan = Math.min(54, pipCount * 13.5);
  for (let i = 0; i < pipCount; i++) {
    const px = -pipSpan / 2 + (pipCount > 1 ? (i / (pipCount - 1)) * pipSpan : 0);
    const active = i < trap.durability;
    ctx.fillStyle = active ? '#22C55E' : '#3B231C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, 44, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (active) {
      ctx.fillStyle = '#BBF7D0';
      ctx.beginPath();
      ctx.arc(px - 1.6, 42.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dormant Venus (Winter latency — real Dionaea short prostrate winter leaves + cloche)
  if (trap.state === 'dormant') {
    const breath = Math.sin(time * 1.8 + trap.id) * 0.04;
    ctx.save();
    ctx.scale(1 + breath, 1 - breath);
    // Low prostrate spatulate winter rosette hugging the peat
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    for (const [ang, len, col] of [
      [-2.75, 25, '#4A6E44'],
      [-0.4, 25, '#4A6E44'],
      [-2.25, 22, '#5F8758'],
      [-0.9, 22, '#5F8758'],
      [-1.57, 16, '#6E9966'],
    ] as const) {
      ctx.save();
      ctx.translate(0, 8);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.35, -7, len * 0.85, -8, len, 0);
      ctx.bezierCurveTo(len * 0.85, 8, len * 0.35, 7, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Translucent glass cloche winter dome
    ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 6, 36, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 6, 30, Math.PI * 1.15, Math.PI * 1.38);
    ctx.stroke();

    const pulseFill = 0.5 + Math.sin(time * 1.4 + trap.id) * 0.12;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRectPath(ctx, -26, -34, 52, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7DD3FC';
    roundRectPath(ctx, -24, -32, Math.max(8, 48 * pulseFill), 4, 2);
    ctx.fill();

    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = INK;
    ctx.font = `800 ${readableFontPx(14, vpScale, 11)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeText('Latencia Zzz', 0, -45 + Math.sin(time * 2.4) * 3);
    ctx.fillText('Latencia Zzz', 0, -45 + Math.sin(time * 2.4) * 3);
    ctx.restore();
    return;
  }

  // Blackened senescing trap + fresh coiled Dionaea shoot unfurling from rhizome
  if (trap.state === 'blackened') {
    // Senesced dark winged petiole & shriveled blackened bilobed trap
    ctx.fillStyle = '#2B2527';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.quadraticCurveTo(-18, 2, -30, 8);
    ctx.quadraticCurveTo(-20, 15, -4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-34, 6, 11, 6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const maxT = Math.max(0.5, trap.maxStateTimer);
    const progress = Math.max(0.08, Math.min(1, 1 - trap.stateTimer / maxT));

    // Emerging young folded Dionaea winged petiole + folded embryonic trap bud (cultivar-aware!)
    ctx.fillStyle = isRedDragon ? '#BE123C' : isB52 ? '#84E16C' : '#7ED957';
    ctx.beginPath();
    ctx.moveTo(-3, 10);
    ctx.quadraticCurveTo(4, -10 * progress, 10 * progress, -26 * progress);
    ctx.quadraticCurveTo(16 * progress, -10 * progress, 5, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isRedDragon ? '#FB7185' : isB52 ? '#BEF264' : '#9BF072';
    ctx.beginPath();
    ctx.ellipse(11 * progress, -29 * progress, 7 * progress + 2, 4.5 * progress + 1.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(26,27,30,0.55)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, -36, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = isRedDragon ? '#FB7185' : '#7ED957';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, -36, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();

    ctx.fillStyle = '#FDF6E3';
    ctx.strokeStyle = INK;
    ctx.font = `800 ${readableFontPx(12, vpScale, 10)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeText('Rebrotando...', 0, -58);
    ctx.fillText('Rebrotando...', 0, -58);
    ctx.restore();
    return;
  }

  // 3. ANATOMICAL DIONAEA MUSCIPULA BASAL ROSETTE OF WINGED PETIOLES (cultivar-specific!)
  // B52: broader fleshy winged petioles + oversized lateral traps with lime-gold cilia
  // Red Dragon (Akai Ryu): full-plant wine-burgundy anthocyanin petioles, rose midribs & crimson side traps
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  const sideTrapScale = isB52 ? 1.22 : 1.0;

  // Back-lateral spreading winged petioles with miniature resting traps
  for (const dir of [-1, 1]) {
    const pGrad = ctx.createLinearGradient(0, 10, dir * 48, -12);
    if (isRedDragon) {
      pGrad.addColorStop(0, '#3B0714');
      pGrad.addColorStop(0.55, '#881337');
      pGrad.addColorStop(1, '#BE123C');
    } else if (isB52) {
      pGrad.addColorStop(0, '#1D5C2B');
      pGrad.addColorStop(0.55, '#4CC258');
      pGrad.addColorStop(1, '#A3E635');
    } else {
      pGrad.addColorStop(0, '#246834');
      pGrad.addColorStop(0.55, '#4BB856');
      pGrad.addColorStop(1, '#7CE068');
    }
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    const wingFlare = isB52 ? -17 : -14;
    ctx.moveTo(dir * 2, 11);
    ctx.bezierCurveTo(dir * 16, -3, dir * 28, wingFlare, dir * 41, -10);
    ctx.quadraticCurveTo(dir * 44, -6, dir * 42, -3);
    ctx.bezierCurveTo(dir * 29, 4, dir * 16, 12, dir * 3, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central midrib vein on winged petiole
    ctx.strokeStyle = isRedDragon
      ? 'rgba(253, 164, 175, 0.72)'
      : isB52
        ? 'rgba(236, 252, 203, 0.78)'
        : 'rgba(220, 252, 231, 0.55)';
    ctx.lineWidth = isB52 ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 5, 11);
    ctx.quadraticCurveTo(dir * 22, -2, dir * 40, -6);
    ctx.stroke();

    // Small resting lateral bilobed trap at tip of side winged petiole
    ctx.save();
    ctx.translate(dir * (isB52 ? 47 : 45), -9);
    ctx.rotate(dir * 0.42);
    ctx.scale(sideTrapScale, sideTrapScale);
    ctx.fillStyle = isRedDragon ? '#881337' : isB52 ? '#65C466' : '#52BC57';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isRedDragon ? '#4C0519' : isB52 ? '#9F1239' : '#C81E38';
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 7.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny marginal cilia along side trap
    ctx.strokeStyle = isRedDragon ? '#E11D48' : isB52 ? '#D9F99D' : INK;
    ctx.lineWidth = isB52 ? 1.6 : 1.3;
    for (let c = -3; c <= 3; c++) {
      ctx.beginPath();
      ctx.moveTo(c * 2.5, -4);
      ctx.lineTo(c * 2.9, isB52 ? -8.4 : -7.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // Lower foreground prostrate winged petioles draping gently over terracotta rim
  for (const dir of [-1, 1]) {
    const fGrad = ctx.createLinearGradient(0, 12, dir * 42, 8);
    if (isRedDragon) {
      fGrad.addColorStop(0, '#4C0519');
      fGrad.addColorStop(0.58, '#9F1239');
      fGrad.addColorStop(1, '#E11D48');
    } else if (isB52) {
      fGrad.addColorStop(0, '#1F632E');
      fGrad.addColorStop(0.58, '#58C45E');
      fGrad.addColorStop(1, '#BEF264');
    } else {
      fGrad.addColorStop(0, '#2A763A');
      fGrad.addColorStop(0.6, '#58C45E');
      fGrad.addColorStop(1, '#8DE874');
    }
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(dir * 3, 12);
    ctx.bezierCurveTo(dir * 16, isB52 ? 0 : 2, dir * 32, isB52 ? 1 : 3, dir * 45, 11);
    ctx.bezierCurveTo(dir * 32, isB52 ? 20 : 18, dir * 16, 17, dir * 3, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = isRedDragon ? 'rgba(253, 164, 175, 0.6)' : 'rgba(220, 252, 231, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 6, 12.5);
    ctx.quadraticCurveTo(dir * 24, 9, dir * 39, 11);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }
  ctx.restore();

  // 4. ANATOMICAL ERECT WINGED PETIOLE (NOT a round pipe stem!)
  // Flared flat green photosynthetic leaf-wing narrowing sharply into the neck beneath the midrib hinge
  const sway = Math.sin(time * 2.5 + trap.id * 1.4) * 3.2;
  ctx.save();
  const petGrad = ctx.createLinearGradient(-15, 10, 15, -32);
  if (isRedDragon) {
    petGrad.addColorStop(0, '#4C0519');
    petGrad.addColorStop(0.45, '#881337');
    petGrad.addColorStop(0.8, '#BE123C');
    petGrad.addColorStop(1, '#6B0F26');
  } else {
    petGrad.addColorStop(0, '#266E35');
    petGrad.addColorStop(0.45, '#52BC57');
    petGrad.addColorStop(0.8, '#84E16C');
    petGrad.addColorStop(1, '#3A9A48');
  }
  ctx.fillStyle = petGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const petHalf = isB52 ? 19 : 15;
  ctx.moveTo(isB52 ? -8 : -6, 12);
  ctx.bezierCurveTo(-petHalf, -4, -petHalf + 1 + sway * 0.5, -20, sway * 0.6 - (isB52 ? 6 : 4.5), -30);
  ctx.lineTo(sway * 0.6 + (isB52 ? 6 : 4.5), -30);
  ctx.bezierCurveTo(petHalf - 1 + sway * 0.5, -20, petHalf, -4, isB52 ? 8 : 6, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Prominent vascular midrib running up the winged petiole into the trap hinge
  ctx.strokeStyle = isRedDragon ? '#FDA4AF' : isB52 ? '#ECFCCB' : '#C9F9B4';
  ctx.lineWidth = isB52 ? 3.2 : 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.quadraticCurveTo(sway * 0.45, -10, sway * 0.6, -29);
  ctx.stroke();
  ctx.restore();

  // Trap head transform at (sway*0.6, -42) — exact gameplay hitbox center preserved!
  ctx.translate(sway * 0.6, -42);

  const chew = trap.state === 'digesting' ? Math.sin(time * 16) * 0.06 : 0;
  const breath = trap.state === 'open' ? Math.sin(time * 3.2 + trap.id) * 0.025 : 0;
  const hoverBoost = isHovered && trap.state === 'open' ? 0.055 : 0;
  const cultivarScale = isB52 ? 1.16 : 1.0;
  const sx = (1 + trap.squash * 0.22 + chew + breath + hoverBoost) * cultivarScale;
  const sy = (1 - trap.squash * 0.18 - chew - breath + hoverBoost) * cultivarScale;

  // Ready-to-snap radiant golden ring when 2 trigger hairs are activated!
  if (trap.state === 'open' && trap.triggerTouches >= 2) {
    const pulse = 1 + Math.sin(time * 18) * 0.09;
    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isRedDragon ? 'rgba(251, 113, 133, 0.26)' : 'rgba(255, 224, 102, 0.24)';
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, trap.radius + 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if ((isVenusMode || isHovered) && trap.state === 'open') {
    ctx.strokeStyle = isHovered ? 'rgba(255, 224, 102, 0.9)' : 'rgba(253, 246, 227, 0.48)';
    ctx.lineWidth = isHovered ? 3 : 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, trap.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.scale(sx, sy);

  // 5. ANATOMICAL BILOBED DIONAEA TRAP (lámina bilobulada + zona marginal + cilios)
  const closedAmount = Math.max(0, Math.min(1, trap.snapAnim));
  const openGap = (1 - closedAmount) * 26;

  // Upper/rear concave semicircular lobe (cultivar-specific outer anatomy!)
  const upperGrad = ctx.createLinearGradient(0, -openGap - 22, 0, 14);
  if (trap.flashTimer > 0) {
    upperGrad.addColorStop(0, '#FFFBEB');
    upperGrad.addColorStop(1, '#FDE047');
  } else if (isRedDragon) {
    upperGrad.addColorStop(0, '#F43F5E');
    upperGrad.addColorStop(0.32, '#9F1239');
    upperGrad.addColorStop(0.76, '#5E0B22');
    upperGrad.addColorStop(1, '#2D0410');
  } else if (isB52) {
    upperGrad.addColorStop(0, '#ECFCCB');
    upperGrad.addColorStop(0.28, '#84CC16');
    upperGrad.addColorStop(0.78, '#2B7A4B');
    upperGrad.addColorStop(1, '#14532D');
  } else {
    upperGrad.addColorStop(0, '#A5F17E');
    upperGrad.addColorStop(0.35, '#62C85B');
    upperGrad.addColorStop(0.82, '#359042');
    upperGrad.addColorStop(1, '#1F5C2C');
  }

  ctx.fillStyle = upperGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-47, 5);
  ctx.bezierCurveTo(-48, -openGap - 22, 48, -openGap - 22, 47, 5);
  ctx.quadraticCurveTo(0, 19, -47, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (closedAmount < 0.78) {
    // Distinct marginal nectar rim band (wide bright chartreuse-gold for B52, deep ruby-carmine for Red Dragon!)
    ctx.fillStyle = isRedDragon ? '#BE123C' : isB52 ? '#D9F99D' : '#97E86B';
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.bezierCurveTo(-42, -openGap - 16, 42, -openGap - 16, 42, 4);
    ctx.bezierCurveTo(36, openGap * 0.56 + 11, -36, openGap * 0.56 + 11, -42, 4);
    ctx.closePath();
    ctx.fill();

    // Deep anthocyanin inner digestive gland surface (superficie adaxial)
    const mouthGrad = ctx.createRadialGradient(0, -openGap * 0.1, 3, 0, 0, 38);
    if (isRedDragon) {
      mouthGrad.addColorStop(0, trap.triggerTouches >= 2 ? '#FB7185' : '#9F1239');
      mouthGrad.addColorStop(0.55, '#59081E');
      mouthGrad.addColorStop(0.88, '#360412');
      mouthGrad.addColorStop(1, '#24020B');
    } else if (isB52) {
      mouthGrad.addColorStop(0, trap.triggerTouches >= 2 ? '#FB7185' : '#DC2626');
      mouthGrad.addColorStop(0.56, '#991B1B');
      mouthGrad.addColorStop(0.88, '#6B1020');
      mouthGrad.addColorStop(1, '#450A0A');
    } else {
      mouthGrad.addColorStop(0, trap.triggerTouches >= 2 ? '#FF6B85' : '#E63950');
      mouthGrad.addColorStop(0.58, '#B81B32');
      mouthGrad.addColorStop(0.88, '#7A1123');
      mouthGrad.addColorStop(1, '#580D1B');
    }
    ctx.fillStyle = mouthGrad;
    ctx.strokeStyle = isRedDragon ? 'rgba(251, 113, 133, 0.55)' : 'rgba(104, 18, 32, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.bezierCurveTo(-36, -openGap - 10, 36, -openGap - 10, 36, 4);
    ctx.bezierCurveTo(30, openGap * 0.52 + 8, -30, openGap * 0.52 + 8, -36, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central curved hinge midrib groove (nervadura central) dividing upper & lower lobes!
    ctx.strokeStyle = isRedDragon ? 'rgba(253, 164, 175, 0.42)' : 'rgba(255, 224, 178, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-34, 4);
    ctx.quadraticCurveTo(0, 11, 34, 4);
    ctx.stroke();

    // Radiating botanical vascular ribs inside crimson lobe
    ctx.strokeStyle = isRedDragon ? 'rgba(251, 113, 133, 0.3)' : 'rgba(255, 186, 196, 0.22)';
    ctx.lineWidth = 1.3;
    for (const rx of [-24, -12, 0, 12, 24]) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, 6);
      ctx.quadraticCurveTo(rx * 0.72, -openGap * 0.35, rx * 0.52, -openGap * 0.72);
      ctx.stroke();
    }

    // Glossy inner digestive nectar highlight
    ctx.fillStyle = isRedDragon ? 'rgba(255, 228, 236, 0.42)' : 'rgba(255, 236, 240, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-14, -openGap * 0.34 - 1, 10, 3.4, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Cultivar-specific marginal cilia: B52 gets 13 elongated sturdy lime-gold teeth, Red Dragon gets carmine-crimson needles!
    drawUpperLobeCilia(ctx, openGap, isB52 ? 13 : 11, cultivar);

    // Real Dionaea trichome trigger hairs (3 triangularly-arranged sensitive bristles on inner lobe!)
    const tReach = isB52 ? 1.2 : 1.0;
    const trichomes: Array<[number, number, number, number]> = [
      [-15, 3, -18.5, 3 - (12 + openGap * 0.14) * tReach],
      [0, -2, 0, -2 - (12 + openGap * 0.18) * tReach],
      [15, 3, 18.5, 3 - (12 + openGap * 0.14) * tReach],
    ];
    for (let i = 0; i < trichomes.length; i++) {
      const [bx, by, tipX, tipY] = trichomes[i];
      const lit = i < trap.triggerTouches;
      ctx.fillStyle = lit ? '#FFE066' : isRedDragon ? '#FB7185' : '#580D1B';
      ctx.beginPath();
      ctx.arc(bx, by, isB52 ? 2.7 : 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = lit ? '#FFE066' : isRedDragon ? '#FDE68A' : '#FFF7E6';
      ctx.lineWidth = lit ? 3.6 : isB52 ? 2.5 : 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      if (lit) {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.38)';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF9C4';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lower/front convex hinged outer lobe (cultivar-specific outer pigmentation!)
    const lipY = openGap * 0.56 + 10;
    const lipGrad = ctx.createLinearGradient(0, 4, 0, lipY + 14);
    if (isRedDragon) {
      lipGrad.addColorStop(0, '#E11D48');
      lipGrad.addColorStop(0.5, '#881337');
      lipGrad.addColorStop(1, '#3B0714');
    } else if (isB52) {
      lipGrad.addColorStop(0, '#D9F99D');
      lipGrad.addColorStop(0.5, '#65C466');
      lipGrad.addColorStop(1, '#1F632E');
    } else {
      lipGrad.addColorStop(0, '#96EB76');
      lipGrad.addColorStop(0.52, '#4EB856');
      lipGrad.addColorStop(1, '#246833');
    }
    ctx.fillStyle = lipGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-46, 5);
    ctx.quadraticCurveTo(0, lipY + 14, 46, 5);
    ctx.quadraticCurveTo(0, lipY - 1, -46, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower rim slender marginal cilia
    drawLowerLipCilia(ctx, lipY, isB52 ? 13 : 11, cultivar);
  } else {
    // Shut tight convex kidney-shaped Dionaea clamshell with cultivar skin & interlocking ciliary cage!
    const shutGrad = ctx.createLinearGradient(0, -18, 0, 22);
    if (isRedDragon) {
      shutGrad.addColorStop(0, '#E11D48');
      shutGrad.addColorStop(0.48, '#881337');
      shutGrad.addColorStop(1, '#3B0714');
    } else if (isB52) {
      shutGrad.addColorStop(0, '#D9F99D');
      shutGrad.addColorStop(0.48, '#65C466');
      shutGrad.addColorStop(1, '#1A5E2B');
    } else {
      shutGrad.addColorStop(0, '#99EC7A');
      shutGrad.addColorStop(0.5, '#4CAE50');
      shutGrad.addColorStop(1, '#236430');
    }
    ctx.fillStyle = shutGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-47, 2);
    ctx.bezierCurveTo(-45, -18, 45, -18, 47, 2);
    ctx.bezierCurveTo(40, 22, -40, 22, -47, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle outer botanical rib striations along the swollen closed lobe
    ctx.strokeStyle = isRedDragon ? 'rgba(59, 7, 20, 0.55)' : 'rgba(26, 76, 36, 0.35)';
    ctx.lineWidth = 1.6;
    for (const rx of [-26, -13, 0, 13, 26]) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, 14);
      ctx.quadraticCurveTo(rx * 0.95, 2, rx, -11);
      ctx.stroke();
    }

    // Interlocking ciliary guard cage protruding cleanly along the upper closed seam
    ctx.lineCap = 'round';
    const cageHalf = isB52 ? 5 : 4;
    const cageStep = isB52 ? 7.6 : 9;
    const cageLen = isB52 ? 14 : 11;
    for (let i = -cageHalf; i <= cageHalf; i++) {
      const tx = i * cageStep;
      const arcY = -10 + Math.abs(i) * 1.25;
      ctx.strokeStyle = INK;
      ctx.lineWidth = isB52 ? 4.2 : 3.8;
      ctx.beginPath();
      ctx.moveTo(tx - 1, arcY + 4);
      ctx.lineTo(tx + 3.5, arcY - cageLen);
      ctx.moveTo(tx + 2, arcY + 4);
      ctx.lineTo(tx - 2.5, arcY - cageLen + 1);
      ctx.stroke();
      ctx.strokeStyle = isRedDragon ? '#FB7185' : isB52 ? '#D9F99D' : '#99EC7A';
      ctx.lineWidth = isB52 ? 2.1 : 1.7;
      ctx.stroke();
    }
  }
  ctx.restore(); // end squash scale

  // Crisp mobile-scaled state callouts above head
  const calloutY = -openGap - 35;
  if (trap.state === 'open' && trap.triggerTouches === 1) {
    ctx.font = `800 ${readableFontPx(14, vpScale, 11)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = INK;
    ctx.strokeText('1/2 pelo', 0, calloutY);
    ctx.fillStyle = '#FFE066';
    ctx.fillText('1/2 pelo', 0, calloutY);
  } else if (trap.state === 'open' && trap.triggerTouches >= 2) {
    const bounce = Math.sin(time * 20) * 3;
    ctx.font = `800 ${readableFontPx(17, vpScale, 13)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = INK;
    ctx.strokeText('¡AHORA! 2/2', 0, calloutY - 4 + bounce);
    ctx.fillStyle = '#FFE066';
    ctx.fillText('¡AHORA! 2/2', 0, calloutY - 4 + bounce);
  } else if (trap.state === 'digesting') {
    ctx.font = `800 ${readableFontPx(13, vpScale, 10.5)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText('Digiriendo...', 0, -28);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText('Digiriendo...', 0, -28);
  }

  ctx.restore();
}

function drawUpperLobeCilia(
  ctx: CanvasRenderingContext2D,
  openGap: number,
  count: number,
  cultivar?: CultivarId
): void {
  const isB52 = cultivar === 'dionaea_b52';
  const isRedDragon = cultivar === 'dionaea_red_dragon';
  ctx.lineCap = 'round';
  const yCtrl = -openGap - 22;
  for (let i = 0; i < count; i++) {
    const t = 0.08 + (i / (count - 1)) * 0.84;
    const u = 1 - t;
    const bx = u * u * u * -47 + 3 * u * u * t * -48 + 3 * u * t * t * 48 + t * t * t * 47;
    const by = u * u * u * 5 + 3 * u * u * t * yCtrl + 3 * u * t * t * yCtrl + t * t * t * 5;
    const fanX = (t - 0.5) * (isB52 ? 17 : 14);
    const len = (isB52 ? 13.5 : 10.5) + Math.sin(t * Math.PI) * (isB52 ? 6 : 4.5);
    const tipX = bx + fanX * 0.72;
    const tipY = by - len;

    ctx.strokeStyle = INK;
    ctx.lineWidth = isB52 ? 4.3 : 3.8;
    ctx.beginPath();
    ctx.moveTo(bx, by + 1);
    ctx.quadraticCurveTo(bx + fanX * 0.2, by - len * 0.55, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = isRedDragon
      ? i % 2 === 0
        ? '#FB7185'
        : '#E11D48'
      : isB52
        ? i % 2 === 0
          ? '#ECFCCB'
          : '#BEF264'
        : i % 2 === 0
          ? '#A5F17E'
          : '#85DE68';
    ctx.lineWidth = isB52 ? 2.2 : 1.9;
    ctx.stroke();
  }
}

function drawLowerLipCilia(
  ctx: CanvasRenderingContext2D,
  lipY: number,
  count: number,
  cultivar?: CultivarId
): void {
  const isB52 = cultivar === 'dionaea_b52';
  const isRedDragon = cultivar === 'dionaea_red_dragon';
  ctx.lineCap = 'round';
  const yCtrl = lipY + 14;
  for (let i = 0; i < count; i++) {
    const t = 0.08 + (i / (count - 1)) * 0.84;
    const u = 1 - t;
    const bx = u * u * -46 + 2 * u * t * 0 + t * t * 46;
    const by = u * u * 5 + 2 * u * t * yCtrl + t * t * 5;
    const fanX = (t - 0.5) * (isB52 ? 15 : 12);
    const len = (isB52 ? 11 : 8.5) + Math.sin(t * Math.PI) * (isB52 ? 4.8 : 3.5);
    const tipX = bx + fanX * 0.68;
    const tipY = by + len;

    ctx.strokeStyle = INK;
    ctx.lineWidth = isB52 ? 4 : 3.5;
    ctx.beginPath();
    ctx.moveTo(bx, by - 1);
    ctx.quadraticCurveTo(bx + fanX * 0.2, by + len * 0.5, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = isRedDragon
      ? i % 2 === 0
        ? '#FB7185'
        : '#E11D48'
      : isB52
        ? i % 2 === 0
          ? '#ECFCCB'
          : '#BEF264'
        : i % 2 === 0
          ? '#A5F17E'
          : '#85DE68';
    ctx.lineWidth = isB52 ? 2 : 1.7;
    ctx.stroke();
  }
}

function drawSarracenia(
  ctx: CanvasRenderingContext2D,
  pitcher: SarraceniaPitcher,
  highlighted: boolean,
  time: number,
  cultivar?: CultivarId
): void {
  const isTarnok = cultivar === 'sarracenia_leucophylla_tarnok';
  const isFlavaRugelii = cultivar === 'sarracenia_flava_rugelii';
  ctx.save();
  ctx.translate(pitcher.x, pitcher.y);
  const dir = pitcher.side === 'left' ? -1 : 1;

  // Animated organic trumpet sway & dunk swallow bounce
  ctx.save();
  const sway = Math.sin(time * 2 + pitcher.id * 2) * 0.025;
  ctx.rotate(sway);
  const scaleBounce = 1 + pitcher.swallowAnim * 0.16;
  ctx.scale(scaleBounce, 1 - pitcher.swallowAnim * 0.1);

  // 1. Clumping companion juvenile trumpets & phyllodia emerging from same rhizome crown!
  for (const [ox, oy, rot, sc] of [
    [-dir * 21, 50, -dir * 0.22, 0.94],
    [dir * 22, 62, dir * 0.26, 0.76],
  ]) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    const babyGrad = ctx.createLinearGradient(0, 62, 0, -10);
    if (isFlavaRugelii) {
      babyGrad.addColorStop(0, '#4D7C0F');
      babyGrad.addColorStop(0.62, '#BEF264');
      babyGrad.addColorStop(1, '#FDE047');
    } else {
      babyGrad.addColorStop(0, '#2F7A38');
      babyGrad.addColorStop(0.62, '#7AD665');
      babyGrad.addColorStop(0.86, '#F4F1E1');
      babyGrad.addColorStop(1, isTarnok ? '#F9A8D4' : '#FCE7F3');
    }
    ctx.fillStyle = babyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-5, 65);
    ctx.bezierCurveTo(-9, 34, -13, 14, -14, -6);
    // Integrated ruffled baby operculum hood rising continuously from rear throat
    ctx.bezierCurveTo(-16, -18, 2, -25, 14, -16);
    ctx.quadraticCurveTo(15, -10, 13, -5);
    ctx.bezierCurveTo(12, 14, 9, 34, 5, 65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson veins on juvenile trumpet (or subtle golden-olive ribs + burgundy throat dot on Flava Rugelii!)
    if (isFlavaRugelii) {
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 56);
      ctx.lineTo(0, -10);
      ctx.stroke();
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.ellipse(0, -10.5, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = isTarnok ? '#BE185D' : '#B82840';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 56);
      ctx.lineTo(0, -14);
      ctx.moveTo(-6, 40);
      ctx.lineTo(-8, -8);
      ctx.moveTo(6, 40);
      ctx.lineTo(8, -8);
      ctx.stroke();
    }

    // Small open baby pitcher orifice
    ctx.fillStyle = '#3D1020';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 11.5, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. ANATOMICAL SARRACENIA TRUMPET BODY + CULTIVAR-SPECIFIC OPERCULUM & SIGNATURE FEATURES
  const hoodGrad = ctx.createLinearGradient(0, -70, 0, -14);
  if (isFlavaRugelii) {
    // Sarracenia flava var. rugelii: luminous golden-chartreuse flat-arched parasol lid!
    hoodGrad.addColorStop(0, '#FEF9C3');
    hoodGrad.addColorStop(0.42, '#FDE047');
    hoodGrad.addColorStop(0.84, '#CA8A04');
    hoodGrad.addColorStop(1, '#7F1D1D');
  } else if (isTarnok) {
    // Sarracenia leucophylla cv. 'Tarnok': pure snow-white frilly hood with magenta-rose blush!
    hoodGrad.addColorStop(0, '#FFFFFF');
    hoodGrad.addColorStop(0.45, '#FDF2F8');
    hoodGrad.addColorStop(0.82, '#F472B6');
    hoodGrad.addColorStop(1, '#9D174D');
  } else {
    hoodGrad.addColorStop(0, '#FFFDF7');
    hoodGrad.addColorStop(0.38, '#F9E6EC');
    hoodGrad.addColorStop(0.76, '#D6455D');
    hoodGrad.addColorStop(1, '#7A1629');
  }
  ctx.fillStyle = hoodGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  if (isFlavaRugelii) {
    // Authentic S. flava broad horizontal parasol lid with pinched rear column
    ctx.moveTo(dir * 26, -15);
    ctx.bezierCurveTo(dir * 27, -32, dir * 38, -46, dir * 28, -56);
    ctx.bezierCurveTo(dir * 12, -66, -dir * 22, -64, -dir * 34, -50);
    ctx.bezierCurveTo(-dir * 38, -44, -dir * 24, -36, -dir * 6, -35);
    ctx.quadraticCurveTo(dir * 10, -34, dir * 14, -15);
  } else if (isTarnok) {
    // Extra-tall, deeply multi-scalloped ruffled white leucophylla hood!
    ctx.moveTo(dir * 31, -14);
    ctx.bezierCurveTo(dir * 38, -36, dir * 38, -60, dir * 18, -69);
    ctx.bezierCurveTo(dir * 10, -75, dir * 2, -66, -dir * 5, -71);
    ctx.bezierCurveTo(-dir * 14, -74, -dir * 23, -64, -dir * 31, -56);
    ctx.bezierCurveTo(-dir * 34, -46, -dir * 24, -36, -dir * 12, -35);
    ctx.quadraticCurveTo(dir * 6, -32, dir * 16, -15);
  } else {
    // Standard Sarracenia leucophylla arching wavy lid
    ctx.moveTo(dir * 31, -14);
    ctx.bezierCurveTo(dir * 36, -34, dir * 34, -56, dir * 16, -64);
    ctx.bezierCurveTo(dir * 7, -69, -dir * 2, -63, -dir * 10, -64);
    ctx.bezierCurveTo(-dir * 20, -64, -dir * 30, -56, -dir * 29, -46);
    ctx.bezierCurveTo(-dir * 28, -38, -dir * 20, -35, -dir * 11, -34);
    ctx.quadraticCurveTo(dir * 6, -32, dir * 16, -15);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isFlavaRugelii) {
    // ICONIC "CUT-THROAT" BLOOD-BURGUNDY THROAT BLOTCH rising visibly under the parasol lid column!
    const blotchGrad = ctx.createRadialGradient(dir * 12, -33, 2, dir * 10, -33, 17);
    blotchGrad.addColorStop(0, '#450A0A');
    blotchGrad.addColorStop(0.65, '#881337');
    blotchGrad.addColorStop(1, 'rgba(136, 19, 55, 0.12)');
    ctx.fillStyle = blotchGrad;
    ctx.beginPath();
    ctx.ellipse(dir * 11, -33, 15.5, 11.5, -dir * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Subtle delicate chartreuse ribs on golden parasol lid (virtually vein-free compared to leucophylla!)
    ctx.strokeStyle = 'rgba(133, 77, 14, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(dir * 18, -32);
    ctx.quadraticCurveTo(dir * 4, -50, -dir * 18, -54);
    ctx.moveTo(dir * 14, -36);
    ctx.quadraticCurveTo(-dir * 2, -46, -dir * 26, -47);
    ctx.stroke();
  } else {
    // Delicate radiating & reticulated crimson-magenta venation framing snowy white areolas on the hood
    ctx.strokeStyle = isTarnok ? '#BE185D' : '#A81F3A';
    ctx.lineWidth = isTarnok ? 1.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(dir * 22, -22);
    ctx.quadraticCurveTo(dir * 22, -46, dir * 10, isTarnok ? -66 : -62);
    ctx.moveTo(dir * 16, -24);
    ctx.quadraticCurveTo(dir * 6, -48, -dir * 8, isTarnok ? -65 : -61);
    ctx.moveTo(dir * 10, -26);
    ctx.quadraticCurveTo(-dir * 6, -44, -dir * 24, -54);
    ctx.moveTo(dir * 4, -29);
    ctx.quadraticCurveTo(-dir * 11, -38, -dir * 26, -43);
    // Cross-netting areola veins
    ctx.moveTo(dir * 19, -40);
    ctx.quadraticCurveTo(dir * 4, -44, -dir * 10, -45);
    ctx.moveTo(dir * 14, -52);
    ctx.quadraticCurveTo(0, -56, -dir * 18, -54);
    ctx.stroke();

    if (isTarnok) {
      // Luminous snow-white translucent fenestration windows between crimson veins!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(dir * 2, -52, 6, 3.6, -dir * 0.2, 0, Math.PI * 2);
      ctx.ellipse(-dir * 13, -49, 5.5, 3.2, dir * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main slender-based, gracefully flaring trumpet tube (Flava Rugelii has a wider golden-lemon throat!)
  const tubeTopW = isFlavaRugelii ? 37 : 34;
  const bodyGrad = ctx.createLinearGradient(0, 112, 0, -18);
  if (isFlavaRugelii) {
    bodyGrad.addColorStop(0, '#4D7C0F');
    bodyGrad.addColorStop(0.28, highlighted ? '#BEF264' : '#A3E635');
    bodyGrad.addColorStop(0.65, '#FACC15');
    bodyGrad.addColorStop(0.9, '#FEF08A');
    bodyGrad.addColorStop(1, '#FEF9C3');
  } else if (isTarnok) {
    bodyGrad.addColorStop(0, '#1E5629');
    bodyGrad.addColorStop(0.26, '#4EAD52');
    bodyGrad.addColorStop(0.54, '#FFFFFF');
    bodyGrad.addColorStop(0.84, '#FFF1F7');
    bodyGrad.addColorStop(1, '#FFFFFF');
  } else {
    bodyGrad.addColorStop(0, '#22592B');
    bodyGrad.addColorStop(0.35, highlighted ? '#62C85B' : '#4BA849');
    bodyGrad.addColorStop(0.68, highlighted ? '#B7F096' : '#96D97C');
    bodyGrad.addColorStop(0.84, '#F5F2E4');
    bodyGrad.addColorStop(1, '#FFFDF7');
  }
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-13, 114);
  ctx.bezierCurveTo(-18, 72, -(tubeTopW - 1), 28, -tubeTopW, -17);
  ctx.lineTo(tubeTopW, -17);
  ctx.bezierCurveTo(tubeTopW - 1, 28, 18, 72, 13, 114);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cylindrical side shading overlay to keep trumpet round and three-dimensional
  const cylShade = ctx.createLinearGradient(-tubeTopW, 0, tubeTopW, 0);
  cylShade.addColorStop(0, 'rgba(20, 48, 24, 0.3)');
  cylShade.addColorStop(0.28, 'rgba(255, 255, 255, 0.18)');
  cylShade.addColorStop(0.74, 'rgba(20, 48, 24, 0.05)');
  cylShade.addColorStop(1, 'rgba(20, 48, 24, 0.34)');
  ctx.fillStyle = cylShade;
  ctx.fill();

  // Cultivar-specific tube venation (Flava Rugelii = clean golden-yellow with subtle chartreuse ribs + neck blotch;
  // Tarnok = bold ruby-rose reticulated veins framing snow-white windows!)
  ctx.save();
  ctx.clip();
  if (isFlavaRugelii) {
    ctx.strokeStyle = 'rgba(101, 163, 13, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 108);
    ctx.bezierCurveTo(-16, 60, -24, 22, -23, -16);
    ctx.moveTo(0, 110);
    ctx.lineTo(0, -16);
    ctx.moveTo(10, 108);
    ctx.bezierCurveTo(16, 60, 24, 22, 23, -16);
    ctx.stroke();
    // Iconic velvety blood-burgundy "cut-throat" throat patch visible right under the golden peristome lip!
    const frontBlotch = ctx.createRadialGradient(dir * 4, -2, 2, dir * 3, 0, 22);
    frontBlotch.addColorStop(0, '#450A0A');
    frontBlotch.addColorStop(0.55, '#881337');
    frontBlotch.addColorStop(0.85, 'rgba(136, 19, 55, 0.65)');
    frontBlotch.addColorStop(1, 'rgba(136, 19, 55, 0)');
    ctx.fillStyle = frontBlotch;
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.quadraticCurveTo(dir * 4, 26, 22, -14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = isTarnok ? '#BE185D' : '#B4233C';
    ctx.lineWidth = isTarnok ? 2.2 : 2;
    ctx.beginPath();
    ctx.moveTo(-9, 108);
    ctx.bezierCurveTo(-14, 62, -23, 22, -22, -16);
    ctx.moveTo(0, 110);
    ctx.lineTo(0, -16);
    ctx.moveTo(9, 108);
    ctx.bezierCurveTo(14, 62, 23, 22, 22, -16);
    ctx.stroke();

    // Reticulated cross-veins framing the snowy white fenestration panes
    ctx.strokeStyle = isTarnok ? 'rgba(190, 24, 93, 0.78)' : 'rgba(180, 35, 60, 0.65)';
    ctx.lineWidth = isTarnok ? 1.6 : 1.4;
    for (const vy of [-6, 6, 18, 32, 48]) {
      const w = 26 - vy * 0.16;
      ctx.beginPath();
      ctx.moveTo(-w, vy);
      ctx.quadraticCurveTo(-w * 0.4, vy + 4, 0, vy - 1);
      ctx.quadraticCurveTo(w * 0.4, vy + 4, w, vy);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Authentic ventral wing (ala ventral) projecting down the front ridge of the trumpet!
  const alaX = -dir * 4;
  ctx.fillStyle = isFlavaRugelii ? '#BEF264' : isTarnok ? '#86EFAC' : '#6AD064';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(alaX, -5);
  ctx.quadraticCurveTo(alaX - dir * 11, 36, alaX - dir * 2, 106);
  ctx.quadraticCurveTo(alaX + dir * 2, 45, alaX, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Open dunk mouth orifice (exact hitbox at pitcher.y - 16) + rolled nectar peristome lip
  const periGrad = ctx.createLinearGradient(-36, -16, 36, -16);
  if (isFlavaRugelii) {
    periGrad.addColorStop(0, '#A16207');
    periGrad.addColorStop(0.28, '#FDE047');
    periGrad.addColorStop(0.72, '#FEF08A');
    periGrad.addColorStop(1, '#7F1D1D');
  } else if (isTarnok) {
    periGrad.addColorStop(0, '#831843');
    periGrad.addColorStop(0.35, '#EC4899');
    periGrad.addColorStop(0.65, '#F9A8D4');
    periGrad.addColorStop(1, '#831843');
  } else {
    periGrad.addColorStop(0, '#9E1D34');
    periGrad.addColorStop(0.35, '#F59E0B');
    periGrad.addColorStop(0.65, '#FDE047');
    periGrad.addColorStop(1, '#9E1D34');
  }
  ctx.fillStyle = periGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -16, pitcher.mouthRadius * 0.84, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Deep velvety throat interior lined with downward-pointing slippery zone
  const throatGrad = ctx.createRadialGradient(0, -16, 2, 0, -16, pitcher.mouthRadius * 0.72);
  throatGrad.addColorStop(0, '#1B070E');
  throatGrad.addColorStop(0.75, '#4A1224');
  throatGrad.addColorStop(1, isFlavaRugelii ? '#7F1D1D' : '#7D1D36');
  ctx.fillStyle = throatGrad;
  ctx.beginPath();
  ctx.ellipse(0, -16, pitcher.mouthRadius * 0.7, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glistening honey nectar droplets secreted right along the rolled peristome lip
  ctx.fillStyle = '#FFF9C4';
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
  ctx.lineWidth = 1.2;
  for (const [dx, dy, dr] of [
    [-18, -7, 2.5],
    [16, -6, 2.4],
    [1, -3, 2.1],
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // ICONIC SIGNATURE OF SARRACENIA LEUCOPHYLLA 'TARNOK': sterile double-petaled crimson mutant flower!
  if (isTarnok) {
    const flSway = Math.sin(time * 2.2 + pitcher.id) * 2.5;
    const fx = -dir * 38 + flSway;
    const fy = -24;
    // Graceful arching crimson-tinted flower scape rising from the rhizome
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * 10, 96);
    ctx.bezierCurveTo(-dir * 42, 48, -dir * 46, -12, fx, fy);
    ctx.stroke();
    ctx.strokeStyle = '#65A30D';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Lush rosette of concentric double crimson-rose mutant petals (the hallmark of cv. 'Tarnok'!)
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(flSway * 0.04);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    // Outer ring: 7 deep burgundy sepaloid petals
    for (let p = 0; p < 7; p++) {
      const pa = (p / 7) * Math.PI * 2;
      ctx.save();
      ctx.rotate(pa);
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.ellipse(9, 0, 7.5, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Middle double ring: 7 ruffled magenta-crimson mutant petals
    for (let p = 0; p < 7; p++) {
      const pa = (p / 7) * Math.PI * 2 + 0.44;
      ctx.save();
      ctx.rotate(pa);
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.ellipse(5.8, 0, 5.8, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Inner pale rose double-rosette center
    ctx.fillStyle = '#FBCFE8';
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (highlighted) {
    const pulse = 0.7 + Math.sin(time * 9) * 0.3;
    ctx.strokeStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -16, pitcher.mouthRadius + 3, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore(); // end sway/bounce so pot stays grounded!

  // Grounded Artisanal Terracotta Pot anchoring the Sarracenia cleanly on the bench!
  drawArtisanalTerracottaPot(ctx, 36, 28, 100, 144, 13, false);

  ctx.restore();
}

function drawTitleCornerBotanicals(
  ctx: CanvasRenderingContext2D,
  time: number,
  reducedMotion: boolean
): void {
  // Decorative tropical Nepenthes corner vines & Lapacho blossoms framing far upper-left & upper-right
  // glass edges while leaving the central title emblem & CTA sky (x: 160..840) completely unobstructed!
  const corners: Array<{ side: -1 | 1; rootX: number; rootY: number }> = [
    { side: -1, rootX: -12, rootY: 36 },
    { side: 1, rootX: WORLD_W + 12, rootY: 36 },
  ];

  for (const { side, rootX, rootY } of corners) {
    const inward = -side; // +1 for left corner, -1 for right corner
    const sway = reducedMotion ? 0 : Math.sin(time * 1.45 + (side === -1 ? 0 : 1.7)) * 0.08;

    ctx.save();
    // Draping woody corner vine branch
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.bezierCurveTo(
      rootX + inward * 68,
      rootY + 26,
      rootX + inward * 108,
      rootY + 62,
      rootX + inward * 138,
      rootY + 46
    );
    ctx.stroke();
    ctx.strokeStyle = '#368443';
    ctx.lineWidth = 4.4;
    ctx.stroke();

    // Lanceolate tropical Nepenthes leaves sprouting along corner branch
    const leaves: Array<[number, number, number, number]> = [
      [rootX + inward * 42, rootY + 18, inward * 0.65, 1.0],
      [rootX + inward * 84, rootY + 42, inward * -0.42, 0.92],
      [rootX + inward * 116, rootY + 52, inward * 0.35, 0.88],
    ];
    for (const [lx, ly, rot, sc] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot + sway * 0.5);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#52B85B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(inward * 14, -10, inward * 32, -9, inward * 44, 0);
      ctx.bezierCurveTo(inward * 32, 9, inward * 14, 10, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#DCFCE7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(inward * 3, 0);
      ctx.lineTo(inward * 39, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Hanging miniature anatomical Nepenthes pitcher (tendril loops down to the BASE!)
    const px = rootX + inward * 88;
    const py = rootY + 128;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sway);

    // Tendril sweeping from leaf tip down around outer flank to the pitcher BASE
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(inward * 30, -76);
    ctx.bezierCurveTo(inward * 46, -24, inward * 36, 46, 0, 38);
    ctx.stroke();
    ctx.strokeStyle = '#65C466';
    ctx.lineWidth = 2.3;
    ctx.stroke();

    // Rear-hinged Nepenthes lid + tiny botanical spur
    ctx.fillStyle = '#C92A3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(inward * 8, -28);
    ctx.bezierCurveTo(inward * 18, -42, -inward * 10, -45, -inward * 20, -32);
    ctx.bezierCurveTo(-inward * 12, -24, inward * 4, -24, inward * 8, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ventricose hourglass pitcher body
    const pGrad = ctx.createLinearGradient(-18, -22, 18, 34);
    pGrad.addColorStop(0, '#D9F99D');
    pGrad.addColorStop(0.45, '#F4A261');
    pGrad.addColorStop(1, '#BE253B');
    ctx.fillStyle = pGrad;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-16, -22);
    ctx.bezierCurveTo(-18, -8, -13, 0, -16, 10);
    ctx.bezierCurveTo(-22, 24, -14, 38, 0, 38);
    ctx.bezierCurveTo(14, 38, 22, 24, 16, 10);
    ctx.bezierCurveTo(13, 0, 18, -8, 16, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fluted peristome collar
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(0, -22, 17, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4A121D';
    ctx.beginPath();
    ctx.ellipse(0, -22, 11.5, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Blooming pink Tucumán Lapacho blossom cluster tucked near corner wood beam
    const bx = rootX + inward * 48;
    const by = rootY + 34;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    for (const [ox, oy, c] of [
      [-6, -5, '#F472B6'],
      [6, -5, '#F9A8D4'],
      [-5, 6, '#EC4899'],
      [5, 6, '#F472B6'],
    ] as Array<[number, number, string]>) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(bx + ox, by + oy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawNepenthes(
  ctx: CanvasRenderingContext2D,
  nep: NepenthesCatcher,
  highlighted: boolean,
  time: number
): void {
  ctx.save();
  // 1. Woody tropical Nepenthes climbing vine rail with broad lanceolate leaves
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(80, 128);
  ctx.quadraticCurveTo(500, 145, 920, 128);
  ctx.stroke();
  ctx.strokeStyle = '#337B40';
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.strokeStyle = '#85E06E';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(84, 126.5);
  ctx.quadraticCurveTo(500, 143, 916, 126.5);
  ctx.stroke();

  // Authentic elongated lanceolate tropical Nepenthes leaves with pale central midribs
  for (let i = 0; i < 6; i++) {
    const lx = 152 + i * 138;
    const ly = 132 + Math.sin((i / 5) * Math.PI) * 5;
    const dir = i % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(lx, ly + 2);
    ctx.rotate(dir * 0.32);
    const leafGrad = ctx.createLinearGradient(0, 0, dir * 32, 0);
    leafGrad.addColorStop(0, '#2C7A3D');
    leafGrad.addColorStop(0.6, '#5BC263');
    leafGrad.addColorStop(1, '#8BE872');
    ctx.fillStyle = leafGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(dir * 10, -8, dir * 24, -7, dir * 34, 1);
    ctx.bezierCurveTo(dir * 24, 9, dir * 10, 8, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#DCFCE7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(dir * 2, 0);
    ctx.lineTo(dir * 30, 1);
    ctx.stroke();
    ctx.restore();
  }

  // 2. ANATOMICAL NEPENTHES LEAF + MIDRIB-EXTENDING TENDRIL LOOPING TO THE BASE OF THE PITCHER!
  // In real botany, a Nepenthes pitcher is a modified leaf-tip: the tendril (zarcillo)
  // extends from the tip of the lanceolate leaf, descends behind the pitcher, and curves
  // UP into the BASE of the pitcher (never hanging from the top lid!).
  const halfW = nep.width * 0.5;
  const halfH = nep.height * 0.5;
  const railY = 136 + Math.sin(Math.max(0, Math.min(1, (nep.x - 80) / 840)) * Math.PI) * 6;

  // Carrying lanceolate leaf right above the hanging pitcher
  ctx.save();
  ctx.translate(nep.x - 28, railY);
  ctx.rotate(0.18);
  ctx.fillStyle = '#4BB856';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(12, -10, 30, -9, 44, 0);
  ctx.bezierCurveTo(30, 9, 12, 10, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#DCFCE7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.lineTo(41, 0);
  ctx.stroke();
  ctx.restore();

  // Coiling botanical tendril descending from the leaf tip, curving cleanly out past the pitcher flank into the BASE!
  const tendrilStartX = nep.x + 15;
  const tendrilStartY = railY + 7;
  const pitcherBaseX = nep.x + nep.swayAngle * 8;
  const pitcherBaseY = nep.y + halfH + 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(tendrilStartX, tendrilStartY);
  ctx.bezierCurveTo(
    nep.x + halfW + 25 + nep.swayAngle * 22,
    nep.y - halfH * 0.22,
    nep.x + halfW + 24 + nep.swayAngle * 14,
    nep.y + halfH + 16,
    pitcherBaseX,
    pitcherBaseY
  );
  ctx.stroke();
  ctx.strokeStyle = '#65C466';
  ctx.lineWidth = 3.1;
  ctx.stroke();

  // Hanging pitcher with inertia pendulum tilt & catch squash
  ctx.translate(nep.x, nep.y);
  ctx.rotate(nep.swayAngle * 0.28);
  const sq = nep.squash;
  ctx.scale(1 + sq * 0.18, 1 - sq * 0.14);

  // 3. ANATOMICAL HINGED HEART-SHAPED OPERCULUM (LID) + TINY BOTANICAL SPUR (ESPOLÓN)
  // Attached at the rear peristome hinge (back-right) arching cleanly over the mouth!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  // Rear hinge neck connecting peristome crest to lid
  ctx.moveTo(halfW * 0.26, -halfH - 4);
  ctx.quadraticCurveTo(halfW * 0.34, -halfH - 14, halfW * 0.14, -halfH - 19);
  ctx.stroke();
  // Tiny botanical spur (espolón) sticking out behind the lid hinge!
  ctx.strokeStyle = '#7A192A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(halfW * 0.28, -halfH - 9);
  ctx.lineTo(halfW * 0.46, -halfH - 13);
  ctx.stroke();

  const lidGrad = ctx.createLinearGradient(-halfW * 0.55, -halfH - 26, halfW * 0.55, -halfH - 10);
  lidGrad.addColorStop(0, '#FFA396');
  lidGrad.addColorStop(0.55, '#D93848');
  lidGrad.addColorStop(1, '#8C1B2F');
  ctx.fillStyle = lidGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.9;
  ctx.beginPath();
  ctx.moveTo(halfW * 0.24, -halfH - 16);
  ctx.bezierCurveTo(halfW * 0.52, -halfH - 30, -halfW * 0.18, -halfH - 34, -halfW * 0.56, -halfH - 20);
  ctx.bezierCurveTo(-halfW * 0.35, -halfH - 11, halfW * 0.08, -halfH - 11, halfW * 0.24, -halfH - 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Midrib vein inside overhanging Nepenthes lid
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(halfW * 0.18, -halfH - 17);
  ctx.quadraticCurveTo(-halfW * 0.12, -halfH - 22, -halfW * 0.46, -halfH - 20);
  ctx.stroke();

  // 4. ANATOMICAL VENTRICOSE / HOURGLASS NEPENTHES PITCHER BODY!
  // Real Nepenthes ventricosa / alata has a flared upper waxy zone, subtle waist constriction (hip),
  // and bulbous lower digestive belly transitioning from chartreuse-green to mottled crimson!
  const bellyGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
  if (nep.catchFlash > 0) {
    bellyGrad.addColorStop(0, '#FFFBEB');
    bellyGrad.addColorStop(1, '#FACC15');
  } else {
    bellyGrad.addColorStop(0, '#D9F99D');
    bellyGrad.addColorStop(0.26, '#F4A261');
    bellyGrad.addColorStop(0.58, '#DC3E46');
    bellyGrad.addColorStop(1, '#78192A');
  }
  ctx.fillStyle = bellyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  // Flared upper throat -> slight waist constriction -> swollen ventricose digestive belly -> tapered base
  ctx.moveTo(-halfW + 3, -halfH);
  ctx.bezierCurveTo(-halfW + 1, -halfH + 14, -halfW + 7, -4, -halfW + 4, 2);
  ctx.bezierCurveTo(-halfW - 9, 16, -halfW - 7, halfH - 4, -halfW * 0.34, halfH + 5);
  ctx.quadraticCurveTo(0, halfH + 11, halfW * 0.34, halfH + 5);
  ctx.bezierCurveTo(halfW + 7, halfH - 4, halfW + 9, 16, halfW - 4, 2);
  ctx.bezierCurveTo(halfW - 7, -4, halfW - 1, -halfH + 14, halfW - 3, -halfH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Natural crimson-mahogany leopard mottling blotches across upper waxy zone
  if (nep.catchFlash <= 0) {
    ctx.fillStyle = 'rgba(136, 19, 55, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-halfW * 0.32, -8, 5.5, 8.5, -0.25, 0, Math.PI * 2);
    ctx.ellipse(halfW * 0.28, -4, 4.5, 7, 0.22, 0, Math.PI * 2);
    ctx.ellipse(0, 14, 6.5, 5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(-halfW * 0.42, 18, 5, 6.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two authentic anterior fringed wings (alas frontales con flecos) descending the front!
  ctx.strokeStyle = 'rgba(26, 27, 30, 0.65)';
  ctx.lineWidth = 1.6;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * halfW * 0.34, -halfH + 11);
    ctx.quadraticCurveTo(s * halfW * 0.42, 6, s * halfW * 0.22, halfH + 3);
    ctx.stroke();
    // Delicate botanical fringe hairs along the anterior wings
    for (let f = 0; f < 5; f++) {
      const fy = -halfH + 17 + f * 9.5;
      const fx = s * (halfW * 0.37 - f * 1.1);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + s * 4.2, fy + 1.5);
      ctx.stroke();
    }
  }

  // Glossy sunlit specular highlight on left ventricose curve
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-halfW * 0.56, 14, 4, 12, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // 5. ANATOMICAL FLUTED / CANDY-STRIPED ROLLED PERISTOME COLLAR (exact catch mouth!)
  const rimGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, -halfH);
  rimGrad.addColorStop(0, '#B45309');
  rimGrad.addColorStop(0.28, '#FEF08A');
  rimGrad.addColorStop(0.55, '#F59E0B');
  rimGrad.addColorStop(0.82, '#DC2626');
  rimGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = rimGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -halfH, halfW + 2, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp parallel peristome ribs radiating around the entire glossy rolled collar
  ctx.strokeStyle = 'rgba(127, 29, 29, 0.62)';
  ctx.lineWidth = 1.8;
  for (let i = -5; i <= 5; i++) {
    const ang = (i / 5.5) * Math.PI * 0.45 + Math.PI * 0.5;
    const ix = Math.cos(ang) * (halfW * 0.72);
    const iy = -halfH + Math.sin(ang) * 6.2;
    const ox = Math.cos(ang) * (halfW + 1.2);
    const oy = -halfH + Math.sin(ang) * 12;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ox, oy);
    ctx.stroke();
  }

  // Inner dark glossy digestive throat
  ctx.fillStyle = '#36111F';
  ctx.beginPath();
  ctx.ellipse(0, -halfH, halfW * 0.72, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (highlighted) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, halfW + 14 + Math.sin(time * 9) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawPinguiculaSpot(
  ctx: CanvasRenderingContext2D,
  spot: PinguiculaSpot,
  time: number,
  highlighted: boolean,
  vpScale: number
): void {
  ctx.save();
  ctx.translate(spot.x, spot.y);

  // Contact shadow beneath low terracotta saucer
  ctx.fillStyle = 'rgba(24, 16, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 41, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Low artisanal terracotta saucer grounding the butterwort on the bench
  const saucerGrad = ctx.createLinearGradient(-38, 4, 38, 4);
  saucerGrad.addColorStop(0, '#8E381B');
  saucerGrad.addColorStop(0.36, '#E26D42');
  saucerGrad.addColorStop(0.75, '#C04F28');
  saucerGrad.addColorStop(1, '#7A2D14');
  ctx.fillStyle = saucerGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-38, 2);
  ctx.lineTo(38, 2);
  ctx.lineTo(29, 21);
  ctx.quadraticCurveTo(0, 25, -29, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flared saucer rim lip
  ctx.fillStyle = '#F28A5E';
  ctx.beginPath();
  ctx.ellipse(0, 2, 40, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mineral-vermiculite Mexican butterwort substrate inside saucer
  ctx.fillStyle = '#472B1D';
  ctx.beginPath();
  ctx.ellipse(0, 1, 33.5, 9.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(253, 246, 227, 0.62)';
  ctx.beginPath();
  ctx.arc(-18, 2, 1.5, 0, Math.PI * 2);
  ctx.arc(18, 1, 1.6, 0, Math.PI * 2);
  ctx.arc(5, 6, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Squash & stretch when slapping a substrate gnat
  ctx.save();
  ctx.translate(0, -1);
  ctx.scale(1 + spot.squash * 0.24, 1 - spot.squash * 0.2);

  // ANATOMICAL PINGUICULA MORANENSIS SUCCULENT BUTTERWORT ROSETTE!
  // Real Pinguicula has fleshy obovate-spatulate leaves with subtly upturned margins,
  // lime-chartreuse bases blushing organically to dusty rose-pink at sunlit tips (NOT alternating candy petals!).
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;

  // Outer tier: 7 broad overlapping fleshy spoon-shaped leaves in spiral phyllotaxis
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 - 0.35 + Math.sin(time * 1.5 + i) * 0.02;
    ctx.save();
    ctx.rotate(ang);
    const leafGrad = ctx.createLinearGradient(0, 0, 31, 0);
    if (spot.hitFlash > 0) {
      leafGrad.addColorStop(0, '#FEF08A');
      leafGrad.addColorStop(1, '#FACC15');
    } else {
      leafGrad.addColorStop(0, '#D9F99D');
      leafGrad.addColorStop(0.45, '#A8DE78');
      leafGrad.addColorStop(0.76, '#E89AB8');
      leafGrad.addColorStop(1, '#D16A95');
    }
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    // True obovate-spatulate butterwort leaf outline (narrow base -> broad rounded fleshy apex)
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(8, -7, 22, -10.5, 29, -4);
    ctx.quadraticCurveTo(32, 0, 29, 4);
    ctx.bezierCurveTo(22, 10.5, 8, 7, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pale recessed central midrib + curled greasy-mucilage margin sheen
    ctx.strokeStyle = 'rgba(236, 252, 203, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(19, -3.2, 5.2, 1.6, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.restore();
  }

  // Inner younger tier: 5 smaller fresh chartreuse-blush succulent leaves forming the tight heart
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + 0.25;
    ctx.save();
    ctx.rotate(ang);
    const innerGrad = ctx.createLinearGradient(0, 0, 17, 0);
    innerGrad.addColorStop(0, '#ECFCCB');
    innerGrad.addColorStop(0.65, '#BEF264');
    innerGrad.addColorStop(1, '#F49FB6');
    ctx.fillStyle = innerGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(5, -4.5, 13, -6, 17, 0);
    ctx.bezierCurveTo(13, 6, 5, 4.5, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Central meristem crown bud
  ctx.fillStyle = '#ECFCCB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ANATOMICAL ZYGOMORPHIC PINGUICULA FLOWER (tall slender scape + 2 upper + 3 lower violet petals + nectar spur!)
  if (!spot.gnatActive && spot.id % 2 === 0) {
    const fSway = Math.sin(time * 2.6 + spot.id) * 2.2;
    const fx = 24 + fSway;
    const fy = -31;

    // Slender tall glandular flower scape rising from rosette center
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(18, -17, fx, fy);
    ctx.stroke();
    ctx.strokeStyle = '#65A30D';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Slender rear nectar spur (espolón) projecting gracefully behind calyx
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(fx - 1, fy + 1);
    ctx.lineTo(fx - 11, fy + 6);
    ctx.stroke();
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Bilabiate orchid-like 5-lobed magenta-violet corolla (2 upper + 3 lower lobes + white throat)
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = '#C026D3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    // 2 upper lobes
    for (const [px, py, rot] of [
      [-4, -4.5, -0.55],
      [4, -4.5, 0.55],
    ]) {
      ctx.beginPath();
      ctx.ellipse(px, py, 3.6, 5.2, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // 3 broader lower lip lobes
    ctx.fillStyle = '#D946EF';
    for (const [px, py, rot] of [
      [-5.5, 2.2, 0.7],
      [0, 5.2, 0],
      [5.5, 2.2, -0.7],
    ]) {
      ctx.beginPath();
      ctx.ellipse(px, py, 3.8, 5.2, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Signature crisp white palatal throat spot
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, 0.4, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  if (highlighted && !spot.gnatActive) {
    ctx.strokeStyle = 'rgba(244, 159, 182, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Rustling soil telegraph right before gnat pops up
  if (!spot.gnatActive && spot.gnatTelegraph > 0) {
    const tremor = Math.sin(time * 42) * 3;
    ctx.fillStyle = '#5A3A28';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(tremor, -8, 16, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 ${readableFontPx(14, vpScale, 11)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.6;
    ctx.strokeText('¡!', tremor, -20);
    ctx.fillStyle = '#FFE066';
    ctx.fillText('¡!', tremor, -20);
  }

  // ANATOMICAL FUNGUS GNAT (Bradysia — mosquita del sustrato!) with countdown urgency arc
  if (spot.gnatActive) {
    const bob = Math.sin(time * 24) * 3;
    const popY = -28 + bob;
    const pct = Math.max(0, Math.min(1, spot.gnatTimer / Math.max(0.5, spot.gnatMaxTime)));

    ctx.strokeStyle = 'rgba(26, 27, 30, 0.55)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, popY, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pct > 0.35 ? '#FFE066' : '#FF4D5E';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, popY, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();

    // 6 slender dangling fungus-gnat legs attached to thorax
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      for (const dy of [0, 3, 6]) {
        ctx.beginPath();
        ctx.moveTo(s * 3, popY + dy - 2);
        ctx.lineTo(s * 9, popY + dy + 4);
        ctx.lineTo(s * 7, popY + dy + 10);
        ctx.stroke();
      }
    }

    // Translucent delicate fungus-gnat wings with Y-vein
    const wf = Math.sin(time * 46) * 0.35;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 3, popY - 3);
      ctx.rotate(s * (-0.35 + wf));
      ctx.beginPath();
      ctx.ellipse(s * 8, -2, 9.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Slender segmented fungus-gnat abdomen + humped thorax + small head
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, popY + 7, 3.6, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, popY - 2, 5.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny gnat head + long curved beaded antennae + compound eyes
    ctx.beginPath();
    ctx.arc(0, popY - 8.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, popY - 12);
    ctx.quadraticCurveTo(-8, popY - 19, -12, popY - 16);
    ctx.moveTo(2, popY - 12);
    ctx.quadraticCurveTo(8, popY - 19, 12, popY - 16);
    ctx.stroke();

    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(-2.4, popY - 8.5, 1.9, 0, Math.PI * 2);
    ctx.arc(2.4, popY - 8.5, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = INK;
    ctx.font = `800 ${readableFontPx(14, vpScale, 11)}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeText('¡TOCÁ!', 0, popY - 30);
    ctx.fillText('¡TOCÁ!', 0, popY - 30);
  }

  ctx.restore();
}

function drawMucilageZone(
  ctx: CanvasRenderingContext2D,
  zone: MucilageZone,
  time: number,
  cultivar?: CultivarId
): void {
  const isAlba = cultivar === 'drosera_capensis_alba';
  const isBinata = cultivar === 'drosera_binata';
  const alpha = Math.max(0.2, Math.min(0.92, zone.life / Math.min(1.4, zone.maxLife)));
  const pop = 0.4 + Math.min(1, zone.spawnPop) * 0.6;
  ctx.save();
  ctx.translate(zone.x, zone.y);
  ctx.scale(pop, pop);
  ctx.globalAlpha = alpha;

  // Translucent sticky sundew area cue matching exact slow-zone radius (cultivar palette!)
  const poolGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, zone.radius);
  if (isAlba) {
    poolGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
    poolGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.18)');
    poolGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
  } else if (isBinata) {
    poolGrad.addColorStop(0, 'rgba(245, 158, 11, 0.34)');
    poolGrad.addColorStop(0.55, 'rgba(251, 191, 36, 0.16)');
    poolGrad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
  } else {
    poolGrad.addColorStop(0, 'rgba(244, 63, 94, 0.34)');
    poolGrad.addColorStop(0.55, 'rgba(251, 113, 133, 0.16)');
    poolGrad.addColorStop(1, 'rgba(244, 63, 94, 0.02)');
  }
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.arc(0, 0, zone.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isAlba
    ? 'rgba(14, 165, 233, 0.45)'
    : isBinata
      ? 'rgba(217, 119, 6, 0.45)'
      : 'rgba(225, 29, 72, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // ANATOMICAL DROSERA ROSETTE (cultivar-specific real botanical geometry!)
  // - Drosera capensis f. alba: long narrow linear-oblong strap ribbons, 0% red pigment, crystal diamond dew
  // - Drosera binata var. dichotoma: slender forked staghorn Y/W double-bifurcated bronze arms with golden honey beads
  const leafCount = isBinata ? 6 : 8;
  const bladeLen = zone.radius * (isAlba ? 0.8 : isBinata ? 0.82 : 0.72);
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2 + zone.curlPhase * 0.16;
    const sway = Math.sin(time * 2.8 + i * 1.4) * 0.05;
    ctx.save();
    ctx.rotate(a + sway);

    const leafGrad = ctx.createLinearGradient(0, 0, bladeLen, 0);
    if (isAlba) {
      leafGrad.addColorStop(0, '#84CC16');
      leafGrad.addColorStop(0.55, '#D9F99D');
      leafGrad.addColorStop(1, '#F0FDF4');
    } else if (isBinata) {
      leafGrad.addColorStop(0, '#4D7C0F');
      leafGrad.addColorStop(0.45, '#84CC16');
      leafGrad.addColorStop(0.8, '#D97706');
      leafGrad.addColorStop(1, '#B45309');
    } else {
      leafGrad.addColorStop(0, '#4D7C0F');
      leafGrad.addColorStop(0.54, '#84CC16');
      leafGrad.addColorStop(0.84, '#DC2626');
      leafGrad.addColorStop(1, '#9F1239');
    }

    ctx.fillStyle = leafGrad;
    ctx.strokeStyle = 'rgba(26, 27, 30, 0.82)';
    ctx.lineWidth = 1.5;

    if (isBinata) {
      // Double-forked staghorn Drosera binata var. dichotoma (Y-fork splitting into secondary staghorn prongs!)
      ctx.beginPath();
      ctx.moveTo(2, -1.5);
      ctx.lineTo(bladeLen * 0.44, -1.8);
      // Upper main fork + outer staghorn sub-branch
      ctx.lineTo(bladeLen * 0.78, -9.5);
      ctx.lineTo(bladeLen * 1.06, -16);
      ctx.lineTo(bladeLen * 1.1, -13.4);
      ctx.lineTo(bladeLen * 0.84, -7.2);
      ctx.lineTo(bladeLen * 1.08, -4.5);
      ctx.lineTo(bladeLen * 1.06, -2.2);
      ctx.lineTo(bladeLen * 0.54, 0);
      // Lower mirror fork + outer staghorn sub-branch
      ctx.lineTo(bladeLen * 1.06, 2.2);
      ctx.lineTo(bladeLen * 1.08, 4.5);
      ctx.lineTo(bladeLen * 0.84, 7.2);
      ctx.lineTo(bladeLen * 1.1, 13.4);
      ctx.lineTo(bladeLen * 1.06, 16);
      ctx.lineTo(bladeLen * 0.78, 9.5);
      ctx.lineTo(bladeLen * 0.44, 1.8);
      ctx.lineTo(2, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isAlba) {
      // Authentic Drosera capensis f. alba: long narrow linear-oblong strap-shaped ribbon leaf!
      ctx.beginPath();
      ctx.moveTo(2, -1.6);
      ctx.lineTo(bladeLen * 0.28, -2.1);
      ctx.bezierCurveTo(bladeLen * 0.52, -4.6, bladeLen * 0.88, -4.4, bladeLen, -1.4);
      ctx.quadraticCurveTo(bladeLen + 3.5, 0, bladeLen, 1.4);
      ctx.bezierCurveTo(bladeLen * 0.88, 4.4, bladeLen * 0.52, 4.6, bladeLen * 0.28, 2.1);
      ctx.lineTo(2, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(2, -1.8);
      ctx.bezierCurveTo(bladeLen * 0.42, -2.2, bladeLen * 0.65, -7.2, bladeLen, 0);
      ctx.bezierCurveTo(bladeLen * 0.65, 7.2, bladeLen * 0.42, 2.2, 2, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const glands: Array<[number, number, number, number]> = isBinata
      ? [
          [bladeLen * 0.66, -6.5, bladeLen * 0.74, -14],
          [bladeLen * 0.94, -13, bladeLen * 1.18, -18],
          [bladeLen * 1.06, -3.5, bladeLen * 1.24, -4.5],
          [bladeLen * 1.06, 3.5, bladeLen * 1.24, 4.5],
          [bladeLen * 0.94, 13, bladeLen * 1.18, 18],
          [bladeLen * 0.66, 6.5, bladeLen * 0.74, 14],
        ]
      : isAlba
        ? [
            [bladeLen * 0.44, -3.4, bladeLen * 0.46, -10],
            [bladeLen * 0.68, -3.9, bladeLen * 0.72, -10.8],
            [bladeLen * 0.92, -3.4, bladeLen * 1.04, -9],
            [bladeLen * 1.01, 0, bladeLen * 1.22, 0],
            [bladeLen * 0.92, 3.4, bladeLen * 1.04, 9],
            [bladeLen * 0.68, 3.9, bladeLen * 0.72, 10.8],
            [bladeLen * 0.44, 3.4, bladeLen * 0.46, 10],
          ]
        : [
            [bladeLen * 0.62, -4.2, bladeLen * 0.72, -10.8],
            [bladeLen * 0.85, -4.8, bladeLen * 1.05, -9],
            [bladeLen * 0.98, 0, bladeLen * 1.22, 0],
            [bladeLen * 0.85, 4.8, bladeLen * 1.05, 9],
            [bladeLen * 0.62, 4.2, bladeLen * 0.72, 10.8],
          ];
    for (const [gx1, gy1, gx2, gy2] of glands) {
      ctx.strokeStyle = isAlba
        ? 'rgba(187, 247, 208, 0.95)'
        : isBinata
          ? 'rgba(217, 119, 6, 0.92)'
          : 'rgba(190, 24, 66, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx1, gy1);
      ctx.lineTo(gx2, gy2);
      ctx.stroke();

      const dewR = isAlba ? 3.5 : 3.2;
      const dewGrad = ctx.createRadialGradient(gx2 - 0.9, gy2 - 0.9, 0.3, gx2, gy2, dewR);
      dewGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      if (isAlba) {
        dewGrad.addColorStop(0.52, 'rgba(224, 242, 254, 0.94)');
        dewGrad.addColorStop(0.88, 'rgba(56, 189, 248, 0.48)');
        dewGrad.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
      } else if (isBinata) {
        dewGrad.addColorStop(0.5, 'rgba(254, 243, 199, 0.92)');
        dewGrad.addColorStop(0.88, 'rgba(245, 158, 11, 0.52)');
        dewGrad.addColorStop(1, 'rgba(245, 158, 11, 0.04)');
      } else {
        dewGrad.addColorStop(0.5, 'rgba(255, 224, 234, 0.82)');
        dewGrad.addColorStop(0.88, 'rgba(244, 63, 94, 0.38)');
        dewGrad.addColorStop(1, 'rgba(244, 63, 94, 0.04)');
      }
      ctx.fillStyle = dewGrad;
      ctx.beginPath();
      ctx.arc(gx2, gy2, dewR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isAlba ? '#38BDF8' : isBinata ? '#D97706' : '#BE123C';
      ctx.beginPath();
      ctx.arc(gx2, gy2, isAlba ? 0.85 : 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Tight central rosette heart with authentic coiled circinate vernation spiral!
  ctx.fillStyle = isAlba ? '#ECFCCB' : isBinata ? '#F59E0B' : '#A3E635';
  ctx.strokeStyle = 'rgba(26, 27, 30, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isAlba || isBinata) {
    ctx.strokeStyle = isAlba ? '#15803D' : '#78350F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 1.65);
    ctx.stroke();
  }

  ctx.restore();
}

function drawNectarLure(
  ctx: CanvasRenderingContext2D,
  lure: NectarLure,
  time: number,
  reducedMotion: boolean
): void {
  const ratio = Math.max(0, Math.min(1, lure.life / Math.max(0.01, lure.maxLife)));
  const fade = Math.min(1, ratio * 3.2);
  ctx.save();
  ctx.translate(lure.x, lure.y);

  // Soft honey-gold scent cloud covering the attraction radius
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, lure.radius);
  glow.addColorStop(0, `rgba(255, 224, 102, ${(0.34 * fade).toFixed(3)})`);
  glow.addColorStop(0.55, `rgba(245, 158, 11, ${(0.14 * fade).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, lure.radius, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed botanical aroma boundary
  ctx.save();
  ctx.strokeStyle = `rgba(245, 158, 11, ${(0.52 * fade).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = reducedMotion ? 0 : -time * 36;
  ctx.beginPath();
  ctx.arc(0, 0, lure.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Concentric expanding fragrance waves
  if (!reducedMotion) {
    for (let i = 0; i < 2; i++) {
      const wavePhase = (lure.pulsePhase * 0.24 + i * 0.5) % 1;
      const r = 20 + wavePhase * (lure.radius - 20);
      const waveAlpha = (1 - wavePhase) * 0.55 * fade;
      ctx.strokeStyle = `rgba(255, 232, 132, ${waveAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.6 * (1 - wavePhase * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Orbiting glistening nectar mist pearls
  for (let i = 0; i < 6; i++) {
    const ang = (reducedMotion ? 0 : time * 1.4) + (i * Math.PI * 2) / 6;
    const dist = 26 + Math.sin(time * 3.5 + i * 1.3) * 5;
    const px = Math.cos(ang) * dist;
    const py = Math.sin(ang) * dist;
    ctx.fillStyle = `rgba(255, 243, 176, ${(0.88 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Duration countdown arc around the central nectar bead
  ctx.strokeStyle = 'rgba(26, 27, 30, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 17.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 17.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();

  // Central teardrop extrafloral nectar bead
  const bob = reducedMotion ? 0 : Math.sin(time * 5.2) * 1.8;
  ctx.translate(0, bob);
  const dropGrad = ctx.createRadialGradient(-3, -4, 1, 0, 1, 13);
  dropGrad.addColorStop(0, '#FFFBEB');
  dropGrad.addColorStop(0.45, '#FDE047');
  dropGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = dropGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.bezierCurveTo(9, -2, 11, 6, 0, 11);
  ctx.bezierCurveTo(-11, 6, -9, -2, 0, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular highlight on nectar drop
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(-3.2, -2.5, 2.2, 3.6, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGamepadCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  activePlant: PlantType,
  time: number
): void {
  const accent =
    activePlant === 'venus'
      ? '#65C466'
      : activePlant === 'drosera'
        ? '#F43F5E'
        : activePlant === 'sarracenia'
          ? '#F59E0B'
          : activePlant === 'nepenthes'
            ? '#38BDF8'
            : '#C084FC';
  const pulse = 1 + Math.sin(time * 7) * 0.06;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  // Crisp dark halo for readability on both bright sky and dark bench
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();

  // Plant-colored inner ring
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();

  // 4 cardinal botanical leaf ticks
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(3.4, -15);
    ctx.lineTo(-3.4, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Center pinpoint
  ctx.fillStyle = '#FFE066';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
