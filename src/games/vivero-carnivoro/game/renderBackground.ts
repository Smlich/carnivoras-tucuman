import { ScenarioId } from '../content/scenarios';
import { SEASONS, SeasonId } from '../content/waves';
import { DISPLAY_FONT, INK, roundRectPath } from './renderEntities';
import { WORLD_W } from './rules';

interface BackdropCache {
  canvas: HTMLCanvasElement | null;
  key: string;
}

interface BenchCache {
  canvas: HTMLCanvasElement | null;
  key: string;
}

interface FrostCache {
  canvas: HTMLCanvasElement | null;
  key: string;
}

const backdropCache: BackdropCache = { canvas: null, key: '' };
const benchCache: BenchCache = { canvas: null, key: '' };
const frostCache: FrostCache = { canvas: null, key: '' };

const IS_HEADLESS =
  typeof navigator !== 'undefined' && /HeadlessChrome/i.test(navigator.userAgent || '');

function getOffscreenCtx(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return canvas.getContext('2d', { willReadFrequently: IS_HEADLESS });
}

function ensureCanvas(
  existing: HTMLCanvasElement | null,
  w: number,
  h: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = existing ?? document.createElement('canvas');
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

/**
 * Draws the full-bleed hand-painted Tucumán conservatory backdrop:
 * - Multi-stop atmospheric sky + dusk/night overlay
 * - 4 depth layers of Cerro San Javier & Yungas jungle canopy (with pink Lapacho patches in spring)
 * - Arched Victorian greenhouse timber/iron mullions, warm hanging conservatory lanterns, macramé baskets
 * - Warm cedar wainscoting wall grounded seamlessly to the potting bench horizon
 * Offscreen-cached so static layers cost a single blit per frame!
 */
export function drawCachedParallaxBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  benchHorizonY: number,
  seasonId: SeasonId,
  dayPhase: number,
  time: number,
  reducedMotion: boolean,
  scenarioId: ScenarioId = 'invernadero'
): void {
  const horizonY = Math.round(Math.max(h * 0.52, Math.min(h * 0.9, benchHorizonY)));
  const dayBucket = scenarioId === 'indoor' ? 0 : Math.round(dayPhase * 36);
  const nightBlend =
    scenarioId === 'indoor' ? 0 : Math.max(0, -Math.sin(dayPhase * Math.PI * 2)) * 0.54;
  const key = `v3|${scenarioId}|${w}x${h}|${horizonY}|${seasonId}|${dayBucket}`;

  if (backdropCache.key !== key || !backdropCache.canvas) {
    const off = ensureCanvas(backdropCache.canvas, Math.max(1, w), Math.max(1, h));
    if (off) {
      const octx = getOffscreenCtx(off);
      if (octx) {
        octx.clearRect(0, 0, w, h);
        if (scenarioId === 'indoor') {
          renderStaticIndoorBackdrop(octx, w, h, horizonY, seasonId);
        } else if (scenarioId === 'exterior') {
          renderStaticExteriorBackdrop(octx, w, h, horizonY, seasonId, nightBlend);
        } else {
          renderStaticBackdrop(octx, w, h, horizonY, seasonId, nightBlend);
        }
        backdropCache.canvas = off;
        backdropCache.key = key;
      }
    }
  }

  if (backdropCache.canvas) {
    ctx.drawImage(backdropCache.canvas, 0, 0);
  } else if (scenarioId === 'indoor') {
    renderStaticIndoorBackdrop(ctx, w, h, horizonY, seasonId);
  } else if (scenarioId === 'exterior') {
    renderStaticExteriorBackdrop(ctx, w, h, horizonY, seasonId, nightBlend);
  } else {
    renderStaticBackdrop(ctx, w, h, horizonY, seasonId, nightBlend);
  }

  // Indoor grow-room dynamic full-spectrum LED pulse (no clouds/sun/stars!)
  if (scenarioId === 'indoor') {
    drawDynamicIndoorLeds(ctx, w, horizonY, time, reducedMotion);
    return;
  }

  // Twinkling Tucumán stars at night
  if (nightBlend > 0.05) {
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 197 + 43) % 100) * 0.01 * w;
      const sy = ((i * 89 + 19) % 44) * 0.01 * horizonY;
      const tw = 0.5 + 0.5 * Math.sin(time * 3.2 + i * 1.9);
      const r = 1.0 + tw * 1.3;
      ctx.fillStyle = `rgba(255, 250, 232, ${(nightBlend * (0.65 + tw * 0.65)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 5 === 0 && tw > 0.72) {
        ctx.strokeStyle = `rgba(255, 244, 196, ${(nightBlend * 0.7).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 4.5, sy);
        ctx.lineTo(sx + 4.5, sy);
        ctx.moveTo(sx, sy - 4.5);
        ctx.lineTo(sx, sy + 4.5);
        ctx.stroke();
      }
    }
  }

  drawCelestialBody(ctx, w, horizonY, dayPhase, time, reducedMotion);

  // Sculpted painterly cumulus clouds drifting gently across sky
  const drift = reducedMotion ? 0 : (time * (scenarioId === 'exterior' ? 14 : 10)) % (w + 340);
  drawPainterlyCloud(
    ctx,
    ((w * 0.14 + drift) % (w + 320)) - 160,
    horizonY * 0.23,
    1.12,
    nightBlend,
    seasonId
  );
  drawPainterlyCloud(
    ctx,
    ((w * 0.58 + drift * 0.58) % (w + 320)) - 160,
    horizonY * 0.34,
    0.86,
    nightBlend,
    seasonId
  );
  drawPainterlyCloud(
    ctx,
    ((w * 0.85 + drift * 0.36) % (w + 320)) - 160,
    horizonY * 0.17,
    0.68,
    nightBlend,
    seasonId
  );

  // Dynamic swaying foreground botanical corner framing, warm lanterns & seasonal props
  if (scenarioId === 'exterior') {
    drawDynamicExteriorProps(ctx, w, horizonY, seasonId, time, reducedMotion);
  } else {
    drawDynamicConservatoryProps(ctx, w, horizonY, seasonId, nightBlend, time, reducedMotion);
  }
}

function renderStaticBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  seasonId: SeasonId,
  nightBlend: number
): void {
  const season = SEASONS[seasonId];

  // 1. Rich multi-stop atmospheric Tucumán sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(0.45, season.skyMid);
  sky.addColorStop(0.84, season.skyBottom);
  sky.addColorStop(1, '#FFF3D6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizon atmospheric glow band
  const horizonGlow = ctx.createLinearGradient(0, horizonY * 0.62, 0, horizonY);
  horizonGlow.addColorStop(0, 'rgba(255, 240, 200, 0)');
  horizonGlow.addColorStop(1, seasonId === 'invierno' ? 'rgba(224, 242, 254, 0.32)' : 'rgba(255, 232, 182, 0.35)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, horizonY * 0.62, w, horizonY * 0.38);

  if (nightBlend > 0.03) {
    const nightGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    nightGrad.addColorStop(0, `rgba(16, 12, 34, ${(nightBlend * 1.15).toFixed(3)})`);
    nightGrad.addColorStop(1, `rgba(38, 22, 56, ${(nightBlend * 0.72).toFixed(3)})`);
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, w, horizonY + 12);
  }

  // 2. Layer A: Distant Tucumán Sierras / Aconquija purple silhouette
  const farPeakGrad = ctx.createLinearGradient(0, horizonY * 0.44, 0, horizonY);
  farPeakGrad.addColorStop(0, season.mountainFar);
  farPeakGrad.addColorStop(0.65, season.skyBottom);
  farPeakGrad.addColorStop(1, season.mountainFar);
  ctx.fillStyle = farPeakGrad;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.bezierCurveTo(w * 0.1, horizonY * 0.56, w * 0.24, horizonY * 0.52, w * 0.38, horizonY * 0.68);
  ctx.bezierCurveTo(w * 0.52, horizonY * 0.45, w * 0.68, horizonY * 0.5, w * 0.82, horizonY * 0.67);
  ctx.bezierCurveTo(w * 0.91, horizonY * 0.58, w * 0.97, horizonY * 0.64, w + 20, horizonY * 0.78);
  ctx.lineTo(w + 20, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  // Soft sunlit ridge rim light on far sierra
  ctx.strokeStyle = 'rgba(255, 248, 230, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.bezierCurveTo(w * 0.1, horizonY * 0.56, w * 0.24, horizonY * 0.52, w * 0.38, horizonY * 0.68);
  ctx.bezierCurveTo(w * 0.52, horizonY * 0.45, w * 0.68, horizonY * 0.5, w * 0.82, horizonY * 0.67);
  ctx.bezierCurveTo(w * 0.91, horizonY * 0.58, w * 0.97, horizonY * 0.64, w + 20, horizonY * 0.78);
  ctx.stroke();

  // Warm Yunga valley mist veil between mountain ranges
  const valleyMist = ctx.createLinearGradient(0, horizonY * 0.58, 0, horizonY);
  valleyMist.addColorStop(0, 'rgba(255, 248, 234, 0)');
  valleyMist.addColorStop(0.75, 'rgba(255, 248, 234, 0.28)');
  valleyMist.addColorStop(1, 'rgba(255, 248, 234, 0.38)');
  ctx.fillStyle = valleyMist;
  ctx.fillRect(0, horizonY * 0.58, w, horizonY * 0.42);

  // 3. Layer B: Mid-ground Cerro San Javier rolling green slopes with scalloped jungle tree crowns
  const midSlopeGrad = ctx.createLinearGradient(0, horizonY * 0.64, 0, horizonY);
  midSlopeGrad.addColorStop(0, season.mountainNear);
  midSlopeGrad.addColorStop(0.6, '#234935');
  midSlopeGrad.addColorStop(1, '#142F22');
  ctx.fillStyle = midSlopeGrad;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.quadraticCurveTo(w * 0.22, horizonY * 0.67, w * 0.48, horizonY * 0.82);
  ctx.quadraticCurveTo(w * 0.76, horizonY * 0.64, w + 20, horizonY * 0.84);
  ctx.lineTo(w + 20, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  // Scalloped Yungas forest canopy crowns hugging the hillside + seasonal Lapacho/Autumn foliage accents!
  const treeCount = Math.max(18, Math.round(w / 54));
  for (let i = 0; i <= treeCount; i++) {
    const t = i / treeCount;
    const tx = -12 + t * (w + 24);
    // Approximate hillside height at t
    const hillY =
      t < 0.48
        ? horizonY * (0.98 - Math.sin((t / 0.48) * Math.PI) * 0.2 + (t / 0.48) * -0.14)
        : horizonY * (0.82 - Math.sin(((t - 0.48) / 0.52) * Math.PI) * 0.14 + ((t - 0.48) / 0.52) * 0.04);
    const crownR = 16 + ((i * 37) % 14);
    const isAccentTree = i % 5 === 2;
    if (isAccentTree && seasonId === 'primavera') {
      ctx.fillStyle = 'rgba(236, 114, 168, 0.58)'; // Blooming pink Tucumán Lapacho trees!
    } else if (isAccentTree && seasonId === 'otono') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.55)'; // Warm golden autumn canopy
    } else if (isAccentTree && seasonId === 'invierno') {
      ctx.fillStyle = 'rgba(100, 145, 165, 0.46)';
    } else {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 68, 48, 0.72)' : 'rgba(20, 52, 36, 0.78)';
    }
    ctx.beginPath();
    ctx.arc(tx, hillY + 4, crownR, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
  }

  // Sunlit emerald rim stroke along near jungle hillside
  ctx.strokeStyle =
    seasonId === 'otono'
      ? 'rgba(251, 191, 36, 0.22)'
      : seasonId === 'invierno'
        ? 'rgba(186, 230, 253, 0.22)'
        : 'rgba(134, 239, 172, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.quadraticCurveTo(w * 0.22, horizonY * 0.67, w * 0.48, horizonY * 0.82);
  ctx.quadraticCurveTo(w * 0.76, horizonY * 0.64, w + 20, horizonY * 0.84);
  ctx.stroke();

  // 4. Layer C: Soft silhouetted outdoor garden ferns & tropical monsteras right outside the glass panes
  ctx.fillStyle = 'rgba(18, 46, 33, 0.44)';
  for (let i = 0; i < 12; i++) {
    const fx = (i / 11) * w;
    const fh = 26 + ((i * 29) % 34);
    ctx.beginPath();
    ctx.ellipse(fx, horizonY - 4, 24, fh * 0.45, ((i % 3) - 1) * 0.35, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // 5. Volumetric golden conservatory sunbeams streaming diagonally through glass roof
  if (nightBlend < 0.28) {
    const rayAlpha = seasonId === 'verano' ? 0.11 : 0.085;
    for (let i = 0; i < 4; i++) {
      const rx = w * (0.08 + i * 0.27);
      const rayGrad = ctx.createLinearGradient(rx, 0, rx - w * 0.1, horizonY);
      rayGrad.addColorStop(0, `rgba(255, 248, 210, ${(rayAlpha * 1.4).toFixed(3)})`);
      rayGrad.addColorStop(0.65, `rgba(255, 244, 196, ${rayAlpha.toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(255, 244, 196, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + w * 0.085, 0);
      ctx.lineTo(rx - w * 0.05, horizonY);
      ctx.lineTo(rx - w * 0.16, horizonY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. Architectural Conservatory Glasshouse Frame (Victorian arched iron & warm cedar mullions)
  const cols = w < 640 ? 3 : 5;
  const topTransomY = horizonY * 0.16;

  // Vertical glass mullions with warm shadow + cream glass reflection highlight
  for (let i = 1; i < cols; i++) {
    const gx = Math.round((w / cols) * i);
    // Dark cedar structural frame
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.36)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, horizonY);
    ctx.stroke();
    // Sunlit warm cream inner mullion bevel
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.36)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx - 1.5, 0);
    ctx.lineTo(gx - 1.5, horizonY);
    ctx.stroke();

    // Decorative Victorian conservatory iron arch spandrels between bays
    const prevX = Math.round((w / cols) * (i - 1));
    const midX = (prevX + gx) * 0.5;
    const span = gx - prevX;
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(midX, topTransomY + span * 0.24, span * 0.48, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }
  // Last bay arch
  {
    const prevX = Math.round((w / cols) * (cols - 1));
    const midX = (prevX + w) * 0.5;
    const span = w - prevX;
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(midX, topTransomY + span * 0.24, span * 0.48, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }

  // Horizontal transom beam
  ctx.strokeStyle = 'rgba(42, 26, 18, 0.34)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, topTransomY);
  ctx.lineTo(w, topTransomY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.34)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, topTransomY - 1.5);
  ctx.lineTo(w, topTransomY - 1.5);
  ctx.stroke();

  // Diagonal crisp glass reflections + subtle condensation beads on panes
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sx = w * (0.11 + i * 0.34);
    ctx.beginPath();
    ctx.moveTo(sx, horizonY * 0.22);
    ctx.lineTo(sx + 54, horizonY * 0.37);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + 18, horizonY * 0.21);
    ctx.lineTo(sx + 56, horizonY * 0.31);
    ctx.stroke();
    ctx.lineWidth = 10;
  }

  // Corner carved cedar conservatory rafters with brass bolts
  const rafterGrad = ctx.createLinearGradient(0, 0, 0, 110);
  rafterGrad.addColorStop(0, '#6B3E24');
  rafterGrad.addColorStop(0.55, '#4A2917');
  rafterGrad.addColorStop(1, '#2D170C');
  const rLen = Math.min(200, w * 0.22);

  for (const isRight of [false, true]) {
    ctx.fillStyle = rafterGrad;
    ctx.strokeStyle = 'rgba(26, 18, 16, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (!isRight) {
      ctx.moveTo(0, 0);
      ctx.lineTo(rLen, 0);
      ctx.lineTo(0, rLen * 0.56);
    } else {
      ctx.moveTo(w, 0);
      ctx.lineTo(w - rLen, 0);
      ctx.lineTo(w, rLen * 0.56);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass corner rivet on timber brace
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.arc(isRight ? w - rLen * 0.22 : rLen * 0.22, rLen * 0.14, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Cozy distant nursery windowsill props (water bottle, stacked pots, misty atomizer silhouette)
  ctx.fillStyle = 'rgba(30, 50, 42, 0.26)';
  const lx = w * 0.075;
  const ly = horizonY - 10;
  roundRectPath(ctx, lx - 18, ly - 34, 34, 34, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(lx + 14, ly - 18);
  ctx.lineTo(lx + 38, ly - 32);
  ctx.lineTo(lx + 41, ly - 26);
  ctx.lineTo(lx + 14, ly - 10);
  ctx.closePath();
  ctx.fill();

  const rx = w * 0.915;
  roundRectPath(ctx, rx - 16, ly - 42, 32, 42, 7);
  ctx.fill();
  roundRectPath(ctx, rx - 8, ly - 50, 16, 9, 3);
  ctx.fill();
  for (const offset of [-50, -28]) {
    ctx.beginPath();
    ctx.moveTo(rx + offset - 9, ly - 20);
    ctx.lineTo(rx + offset + 9, ly - 20);
    ctx.lineTo(rx + offset + 6, ly);
    ctx.lineTo(rx + offset - 6, ly);
    ctx.closePath();
    ctx.fill();
  }

  // 8. Lower greenhouse warm cedar wainscoting interior wall with realistic plank seams & top sill rail
  const floorGrad = ctx.createLinearGradient(0, horizonY - 4, 0, h);
  floorGrad.addColorStop(0, '#6B4631');
  floorGrad.addColorStop(0.16, '#4F3222');
  floorGrad.addColorStop(0.55, '#382218');
  floorGrad.addColorStop(1, '#21130D');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY - 4, w, h - horizonY + 8);

  const plankStep = Math.max(46, Math.round(w / 15));
  for (let px = plankStep; px < w; px += plankStep) {
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px, horizonY);
    ctx.lineTo(px, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 224, 185, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 2, horizonY);
    ctx.lineTo(px + 2, h);
    ctx.stroke();
  }

  // Beveled cedar sill ledge separating glass from wainscoting
  const sillGrad = ctx.createLinearGradient(0, horizonY - 12, 0, horizonY + 2);
  sillGrad.addColorStop(0, '#A46A42');
  sillGrad.addColorStop(0.5, '#784A2C');
  sillGrad.addColorStop(1, '#4C2C19');
  ctx.fillStyle = sillGrad;
  ctx.fillRect(0, horizonY - 11, w, 13);
  ctx.strokeStyle = 'rgba(24, 18, 16, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 11);
  ctx.lineTo(w, horizonY - 11);
  ctx.moveTo(0, horizonY + 2);
  ctx.lineTo(w, horizonY + 2);
  ctx.stroke();
}

/**
 * Scenario 2: Cultivo Indoor con luces artificiales LED Full-Spectrum.
 * Clean modern indoor shelf room, anodized LED light bar, soft horticultural light cones,
 * wall hygrometer/timer display, and wood-slate interior wall.
 */
function renderStaticIndoorBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  seasonId: SeasonId
): void {
  // 1. Cozy botanical studio wall (soft warm slate-plum gradient illuminated by grow lights)
  const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  wallGrad.addColorStop(0, '#1F1A2E');
  wallGrad.addColorStop(0.38, '#2D2440');
  wallGrad.addColorStop(0.78, '#3B2F52');
  wallGrad.addColorStop(1, '#2B223C');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative interior acoustic wood slats on left & right wall flanks
  const slatZoneW = Math.min(180, w * 0.17);
  for (const side of [0, 1]) {
    const startX = side === 0 ? 0 : w - slatZoneW;
    ctx.fillStyle = 'rgba(138, 86, 46, 0.24)';
    ctx.fillRect(startX, 0, slatZoneW, horizonY);
    for (let sx = startX + 8; sx < startX + slatZoneW; sx += 16) {
      ctx.fillStyle = 'rgba(184, 118, 66, 0.22)';
      ctx.fillRect(sx, 0, 8, horizonY);
      ctx.fillStyle = 'rgba(18, 12, 24, 0.34)';
      ctx.fillRect(sx + 8, 0, 3, horizonY);
    }
  }

  // 2. Matte-black steel grow-rack uprights & horizontal wire shelf rail
  const rackLeft = Math.max(24, w * 0.08);
  const rackRight = Math.min(w - 24, w * 0.92);
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  for (const px of [rackLeft, rackRight - 14]) {
    ctx.fillRect(px, 0, 14, horizonY);
    ctx.strokeRect(px, 0, 14, horizonY);
    // Shelf perforation holes
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    for (let py = 36; py < horizonY - 24; py += 28) {
      ctx.beginPath();
      ctx.arc(px + 7, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#18181B';
  }

  // Background mid-height propagation shelf with tiny specimen jars & hygrometer
  const shelfY = Math.round(horizonY * 0.56);
  ctx.fillStyle = '#27272A';
  ctx.fillRect(rackLeft + 14, shelfY, rackRight - rackLeft - 28, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(rackLeft + 14, shelfY, rackRight - rackLeft - 28, 2);

  // Wall-mounted digital grow-light timer & hygrometer panel (right side of indoor rack)
  const panelW = Math.min(170, w * 0.22);
  const panelH = 54;
  const panelX = Math.min(rackRight - panelW - 26, w * 0.72);
  const panelY = Math.max(76, horizonY * 0.27);
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  roundRectPath(ctx, panelX + 7, panelY + 7, panelW - 14, panelH - 14, 6);
  ctx.fill();

  ctx.fillStyle = '#E879F9';
  ctx.font = `800 10px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LED FULL-SPECTRUM · 16h', panelX + 13, panelY + 19);
  ctx.fillStyle = '#38BDF8';
  ctx.font = `800 11px ${DISPLAY_FONT}`;
  const indoorTemp = seasonId === 'verano' ? '26°C' : seasonId === 'invierno' ? '21°C' : '24°C';
  ctx.fillText(`${indoorTemp} · 65% HR · 0 ppm`, panelX + 13, panelY + 36);

  // Small decorative glass misting bottle & mini pots on mid shelf
  ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  roundRectPath(ctx, rackLeft + 34, shelfY - 34, 22, 34, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  roundRectPath(ctx, rackLeft + 40, shelfY - 42, 10, 9, 2);
  ctx.fill();
  for (let p = 0; p < 3; p++) {
    const px = rackLeft + 84 + p * 36;
    ctx.fillStyle = 'rgba(180, 83, 9, 0.48)';
    roundRectPath(ctx, px, shelfY - 22, 22, 22, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
    ctx.beginPath();
    ctx.arc(px + 11, shelfY - 26, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Suspended Full-Spectrum Horticultural LED Grow-Light Fixture across top
  const barW = Math.min(w * 0.72, rackRight - rackLeft - 44);
  const barX = (w - barW) * 0.5;
  const barY = Math.max(48, horizonY * 0.13);

  // Steel suspension cables
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(barX + 36, 0);
  ctx.lineTo(barX + 36, barY);
  ctx.moveTo(barX + barW - 36, 0);
  ctx.lineTo(barX + barW - 36, barY);
  ctx.stroke();

  // Soft horticultural full-spectrum light cone washing downward onto plants!
  const coneGrad = ctx.createLinearGradient(0, barY + 14, 0, horizonY);
  coneGrad.addColorStop(0, 'rgba(244, 180, 255, 0.28)');
  coneGrad.addColorStop(0.35, 'rgba(255, 240, 245, 0.16)');
  coneGrad.addColorStop(0.75, 'rgba(232, 195, 255, 0.08)');
  coneGrad.addColorStop(1, 'rgba(232, 195, 255, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(barX + 8, barY + 14);
  ctx.lineTo(barX + barW - 8, barY + 14);
  ctx.lineTo(Math.min(w, barX + barW + w * 0.12), horizonY);
  ctx.lineTo(Math.max(0, barX - w * 0.12), horizonY);
  ctx.closePath();
  ctx.fill();

  // Aluminum heatsink housing
  const barGrad = ctx.createLinearGradient(0, barY, 0, barY + 18);
  barGrad.addColorStop(0, '#52525B');
  barGrad.addColorStop(0.5, '#27272A');
  barGrad.addColorStop(1, '#18181B');
  ctx.fillStyle = barGrad;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2.6;
  roundRectPath(ctx, barX, barY, barW, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Glowing diode strip (alternating full-spectrum warm white, red 660nm, blue 450nm)
  const diodeCount = Math.max(10, Math.floor(barW / 32));
  for (let i = 0; i < diodeCount; i++) {
    const dx = barX + 18 + (i / Math.max(1, diodeCount - 1)) * (barW - 36);
    ctx.fillStyle =
      i % 4 === 0 ? '#F472B6' : i % 4 === 2 ? '#A78BFA' : '#FEF9C3';
    ctx.beginPath();
    ctx.arc(dx, barY + 15, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Lower studio dark walnut-slate wall grounded to bench horizon
  const lowerGrad = ctx.createLinearGradient(0, horizonY - 4, 0, h);
  lowerGrad.addColorStop(0, '#372D44');
  lowerGrad.addColorStop(0.35, '#261E31');
  lowerGrad.addColorStop(1, '#15101C');
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, horizonY - 4, w, h - horizonY + 8);

  // Brushed aluminum wall trim rail
  ctx.fillStyle = '#52525B';
  ctx.fillRect(0, horizonY - 8, w, 9);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(0, horizonY - 8, w, 2);
}

function drawDynamicIndoorLeds(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  time: number,
  reducedMotion: boolean
): void {
  const pulse = reducedMotion ? 0.08 : 0.065 + Math.sin(time * 2.2) * 0.02;
  const barW = Math.min(w * 0.72, w * 0.84 - 44);
  const barX = (w - barW) * 0.5;
  const barY = Math.max(48, horizonY * 0.13);

  ctx.save();
  ctx.fillStyle = `rgba(244, 180, 255, ${pulse.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, barY + 26, barW * 0.48, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Scenario 3: Patio Exterior al Sol Pleno (open-air Tucumán backyard terrace).
 * Wide open sky with Cerro San Javier, warm terracotta brick patio wall, overhead wooden pergola beams,
 * and NO glass roof or mullions!
 */
function renderStaticExteriorBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  seasonId: SeasonId,
  nightBlend: number
): void {
  const season = SEASONS[seasonId];

  // 1. Wide open vibrant Tucumán outdoor sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(0.5, season.skyMid);
  sky.addColorStop(0.88, season.skyBottom);
  sky.addColorStop(1, '#FFF7DF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  if (nightBlend > 0.03) {
    const nightGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    nightGrad.addColorStop(0, `rgba(14, 15, 38, ${(nightBlend * 1.15).toFixed(3)})`);
    nightGrad.addColorStop(1, `rgba(38, 25, 62, ${(nightBlend * 0.7).toFixed(3)})`);
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, w, horizonY + 12);
  }

  // 2. Open-view Cerro San Javier & Aconquija mountain silhouette
  const farPeakGrad = ctx.createLinearGradient(0, horizonY * 0.42, 0, horizonY);
  farPeakGrad.addColorStop(0, season.mountainFar);
  farPeakGrad.addColorStop(1, season.skyBottom);
  ctx.fillStyle = farPeakGrad;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.bezierCurveTo(w * 0.12, horizonY * 0.54, w * 0.28, horizonY * 0.5, w * 0.42, horizonY * 0.66);
  ctx.bezierCurveTo(w * 0.58, horizonY * 0.44, w * 0.74, horizonY * 0.5, w * 0.88, horizonY * 0.66);
  ctx.lineTo(w + 20, horizonY * 0.76);
  ctx.lineTo(w + 20, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  const nearGrad = ctx.createLinearGradient(0, horizonY * 0.66, 0, horizonY);
  nearGrad.addColorStop(0, season.mountainNear);
  nearGrad.addColorStop(1, '#193827');
  ctx.fillStyle = nearGrad;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY);
  ctx.quadraticCurveTo(w * 0.25, horizonY * 0.68, w * 0.52, horizonY * 0.8);
  ctx.quadraticCurveTo(w * 0.78, horizonY * 0.65, w + 20, horizonY * 0.82);
  ctx.lineTo(w + 20, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  // 3. Sunlit Tucumán patio brick garden wall behind the outdoor potting bench
  const wallTopY = Math.round(horizonY - 56);
  const brickGrad = ctx.createLinearGradient(0, wallTopY, 0, horizonY);
  brickGrad.addColorStop(0, '#C86D4B');
  brickGrad.addColorStop(0.55, '#A75234');
  brickGrad.addColorStop(1, '#7D3922');
  ctx.fillStyle = brickGrad;
  ctx.fillRect(0, wallTopY, w, 62);

  // Subtle brick mortar grid lines
  ctx.strokeStyle = 'rgba(255, 240, 218, 0.22)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 3; row++) {
    const ry = wallTopY + 14 + row * 18;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();
    const offset = row % 2 === 0 ? 0 : 28;
    for (let bx = offset; bx < w; bx += 56) {
      ctx.beginPath();
      ctx.moveTo(bx, ry - 18);
      ctx.lineTo(bx, ry);
      ctx.stroke();
    }
  }
  // Stone coping cap on top of patio brick wall
  ctx.fillStyle = '#E7D7BE';
  ctx.fillRect(0, wallTopY - 8, w, 10);
  ctx.strokeStyle = 'rgba(30, 20, 16, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, wallTopY - 8);
  ctx.lineTo(w, wallTopY - 8);
  ctx.moveTo(0, wallTopY + 2);
  ctx.lineTo(w, wallTopY + 2);
  ctx.stroke();

  // 4. Open-air wooden pergola cross-beam & sunlit slats at the very top edge (no glass!)
  const beamH = 14;
  const beamGrad = ctx.createLinearGradient(0, 0, 0, beamH + 8);
  beamGrad.addColorStop(0, '#854D27');
  beamGrad.addColorStop(1, '#4A2711');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, w, beamH);
  // Subtle diagonal pergola rafter tips along top
  for (let rx = 40; rx < w; rx += 95) {
    ctx.fillStyle = '#6B3B1B';
    roundRectPath(ctx, rx, beamH - 2, 16, 12, 3);
    ctx.fill();
  }

  // 5. Lower outdoor patio flagstone/terracotta background below horizon
  const patioGrad = ctx.createLinearGradient(0, horizonY - 4, 0, h);
  patioGrad.addColorStop(0, '#784830');
  patioGrad.addColorStop(0.5, '#523020');
  patioGrad.addColorStop(1, '#311B12');
  ctx.fillStyle = patioGrad;
  ctx.fillRect(0, horizonY - 4, w, h - horizonY + 8);
}

function drawDynamicExteriorProps(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  seasonId: SeasonId,
  time: number,
  reducedMotion: boolean
): void {
  // Breeze-swaying pergola bougainvillea / vine shoots in upper corners
  ctx.save();
  const sway = reducedMotion ? 0 : Math.sin(time * 2.1) * 5.5;
  const vineColor =
    seasonId === 'otono'
      ? 'rgba(180, 83, 9, 0.62)'
      : seasonId === 'invierno'
        ? 'rgba(51, 92, 103, 0.56)'
        : 'rgba(22, 101, 52, 0.64)';
  const blossomColor =
    seasonId === 'primavera'
      ? 'rgba(236, 72, 153, 0.85)'
      : seasonId === 'verano'
        ? 'rgba(249, 115, 22, 0.82)'
        : seasonId === 'otono'
          ? 'rgba(245, 158, 11, 0.78)'
          : null;

  for (const side of [-1, 1]) {
    const baseX = side === -1 ? 18 : w - 18;
    for (let i = 0; i < 4; i++) {
      const fx = baseX + side * (i * 22);
      const fy = 16 + i * 14;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(side * (0.4 - i * 0.1) + sway * 0.018);
      ctx.fillStyle = vineColor;
      ctx.beginPath();
      ctx.ellipse(0, 12, 15, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (blossomColor && i % 2 === 1) {
        ctx.fillStyle = blossomColor;
        ctx.beginPath();
        ctx.arc(side * 4, 10, 4.2, 0, Math.PI * 2);
        ctx.arc(side * -3, 14, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawCelestialBody(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  dayPhase: number,
  time: number,
  reducedMotion: boolean
): void {
  const orbitAngle = dayPhase * Math.PI * 2;
  const isDay = Math.sin(orbitAngle) >= -0.05;

  if (isDay) {
    const sunX = w * 0.5 - Math.cos(orbitAngle) * (w * 0.34);
    const sunY = horizonY * 0.51 - Math.sin(orbitAngle) * (horizonY * 0.33);

    // Layered luminous golden atmosphere bloom (zero per-frame gradient allocation!)
    ctx.fillStyle = 'rgba(255, 220, 110, 0.09)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 148, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 232, 136, 0.16)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 186, 0.24)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fill();

    // Gently rotating Tucumán Sol de Mayo inspired radiant corona petals
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(reducedMotion ? 0 : time * 0.08);
    ctx.fillStyle = 'rgba(255, 246, 195, 0.32)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const len = i % 2 === 0 ? 64 : 52;
      ctx.beginPath();
      ctx.moveTo(-5.5, -36);
      ctx.lineTo(0, -len);
      ctx.lineTo(5.5, -36);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sculpted sunlit disc with warm amber rim
    ctx.fillStyle = '#FFD84D';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF9D6';
    ctx.beginPath();
    ctx.arc(sunX - 5, sunY - 6, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sunX - 9, sunY - 10, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const moonX = w * 0.5 + Math.cos(orbitAngle) * (w * 0.33);
    const moonY = horizonY * 0.45 + Math.sin(orbitAngle) * (horizonY * 0.27);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.1)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 246, 227, 0.18)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FDF6E3';
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft lunar craters
    ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.beginPath();
    ctx.arc(moonX - 7, moonY - 5, 5.5, 0, Math.PI * 2);
    ctx.arc(moonX + 8, moonY + 4, 4, 0, Math.PI * 2);
    ctx.arc(moonX - 2, moonY + 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPainterlyCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  nightBlend: number,
  seasonId: SeasonId
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shaded cloud belly (warm lavender-rose or cool slate at night)
  const bellyColor =
    nightBlend > 0.2
      ? 'rgba(148, 163, 184, 0.38)'
      : seasonId === 'otono'
        ? 'rgba(251, 207, 178, 0.72)'
        : 'rgba(226, 214, 234, 0.68)';

  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.arc(0, 3, 22, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(24, -7, 27, Math.PI, Math.PI * 2);
  ctx.arc(54, 1, 21, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  // Sunlit puffy cream cloud crown
  ctx.fillStyle =
    nightBlend > 0.2 ? 'rgba(226, 232, 240, 0.52)' : 'rgba(255, 252, 244, 0.9)';
  ctx.beginPath();
  ctx.arc(2, -1, 19, Math.PI * 0.55, Math.PI * 1.55);
  ctx.arc(24, -12, 25, Math.PI * 0.95, Math.PI * 2.05);
  ctx.arc(52, -3, 18, Math.PI * 1.45, Math.PI * 0.48);
  ctx.closePath();
  ctx.fill();

  // Crisp top sunlit rim
  ctx.strokeStyle =
    nightBlend > 0.2 ? 'rgba(241, 245, 249, 0.22)' : 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(24, -12, 24.5, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  ctx.restore();
}

/**
 * Living Tucumán conservatory corner framing:
 * - Layered swaying fern fronds & trailing vines
 * - Primavera: clusters of Tucumán pink Lapacho blossoms
 * - Verano 45°C: brass-cage spinning greenhouse ventilation fan
 * - Otoño: warm golden-russet trailing leaves
 * - Invierno: frosted evergreen branches
 * - Warm brass conservatory lanterns glowing gently at dusk/night!
 */
function drawDynamicConservatoryProps(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  seasonId: SeasonId,
  nightBlend: number,
  time: number,
  reducedMotion: boolean
): void {
  ctx.save();
  const sway = reducedMotion ? 0 : Math.sin(time * 1.4) * 3.5;
  const leafDark =
    seasonId === 'otono'
      ? 'rgba(154, 52, 18, 0.58)'
      : seasonId === 'invierno'
        ? 'rgba(30, 64, 82, 0.52)'
        : 'rgba(20, 68, 42, 0.58)';
  const leafLight =
    seasonId === 'otono'
      ? 'rgba(234, 88, 12, 0.52)'
      : seasonId === 'invierno'
        ? 'rgba(71, 118, 140, 0.45)'
        : 'rgba(52, 138, 76, 0.52)';

  for (const side of [-1, 1]) {
    const baseX = side === -1 ? 14 : w - 14;
    for (let f = 0; f < 5; f++) {
      const fx = baseX + side * (f * 17);
      const fy = 18 + f * 17;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(side * (0.48 - f * 0.12) + sway * 0.013);
      ctx.fillStyle = f % 2 === 0 ? leafDark : leafLight;
      ctx.beginPath();
      ctx.ellipse(0, 14, 18 - f * 1.8, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle center leaf vein
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, 24);
      ctx.stroke();
      ctx.restore();

      // Primavera: iconic 5-petal pink Tucumán Lapacho blossoms tucked in corner canopy
      if (seasonId === 'primavera' && f % 2 === 0) {
        const bx = fx + side * 6;
        const by = fy + 11;
        ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(a) * 4.2, by + Math.sin(a) * 4.2, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Warm hanging brass conservatory lantern on upper-left bay (soft golden glow when night falls)
  if (w >= 640) {
    const lx = w * 0.085;
    const ly = Math.min(118, horizonY * 0.24);
    const lSway = reducedMotion ? 0 : Math.sin(time * 1.1) * 0.04;
    ctx.save();
    ctx.translate(lx, 0);
    ctx.rotate(lSway);
    // Iron chain
    ctx.strokeStyle = 'rgba(30, 24, 28, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, ly - 16);
    ctx.stroke();
    // Warm glow halo (stronger at dusk/night!)
    const glowAlpha = 0.1 + nightBlend * 0.45;
    ctx.fillStyle = `rgba(255, 224, 120, ${glowAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, ly, 34, 0, Math.PI * 2);
    ctx.fill();
    // Brass lantern cap & glass cage
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, ly - 10);
    ctx.lineTo(0, ly - 18);
    ctx.lineTo(12, ly - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = nightBlend > 0.12 ? 'rgba(254, 240, 138, 0.88)' : 'rgba(255, 250, 232, 0.48)';
    roundRectPath(ctx, -9, ly - 10, 18, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    roundRectPath(ctx, -11, ly + 11, 22, 5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Verano 45°C: Brass-caged spinning greenhouse ventilation fan on upper right glass frame
  if (seasonId === 'verano' && w >= 520) {
    const fanX = w - 70;
    const fanY = Math.min(126, horizonY * 0.25);
    ctx.save();
    ctx.translate(fanX, fanY);
    // Mounting strut
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, -54);
    ctx.stroke();

    // Outer brass safety ring
    ctx.fillStyle = 'rgba(30, 24, 28, 0.14)';
    ctx.strokeStyle = 'rgba(253, 246, 227, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(reducedMotion ? 0 : time * 8.2);
    ctx.fillStyle = 'rgba(253, 246, 227, 0.34)';
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(12, 0, 11, 4.8, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Cached winter frosted glass corners with delicate ice crystal filigree — zero per-frame gradient!
 */
export function drawCachedWinterFrost(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const key = `v2|${w}x${h}`;
  if (frostCache.key !== key || !frostCache.canvas) {
    const off = ensureCanvas(frostCache.canvas, Math.max(1, w), Math.max(1, h));
    if (off) {
      const octx = getOffscreenCtx(off);
      if (octx) {
        octx.clearRect(0, 0, w, h);
        const cornerR = Math.min(w, h) * 0.26;
        const corners = [
          [0, 0],
          [w, 0],
          [0, h],
          [w, h],
        ];
        for (const [cx, cy] of corners) {
          const g = octx.createRadialGradient(cx, cy, 4, cx, cy, cornerR);
          g.addColorStop(0, 'rgba(224, 242, 254, 0.36)');
          g.addColorStop(0.55, 'rgba(186, 230, 253, 0.14)');
          g.addColorStop(1, 'rgba(186, 230, 253, 0)');
          octx.fillStyle = g;
          octx.beginPath();
          octx.arc(cx, cy, cornerR, 0, Math.PI * 2);
          octx.fill();
        }
        frostCache.canvas = off;
        frostCache.key = key;
      }
    }
  }
  if (frostCache.canvas) {
    ctx.drawImage(frostCache.canvas, 0, 0);
  }
}

/**
 * Offscreen-cached handcrafted Tucumán cedar potting bench + crystalline distilled water tray
 * + richly illustrated lower supply shelf (5L Agua Destilada bidón, stitched Turba Sphagnum sack,
 * nested glazed terracotta pots, vintage copper-emerald watering can, plus a cozy Tucumán mate!).
 */
export function drawCachedGreenhouseBench(
  ctx: CanvasRenderingContext2D,
  seasonId: SeasonId,
  time: number,
  scenarioId: ScenarioId = 'invernadero'
): void {
  const isWinter = seasonId === 'invierno';
  const key = `v3|${scenarioId}|${isWinter ? 'winter' : 'normal'}`;

  if (benchCache.key !== key || !benchCache.canvas) {
    const off = ensureCanvas(benchCache.canvas, WORLD_W, 1060);
    if (off) {
      const octx = getOffscreenCtx(off);
      if (octx) {
        octx.clearRect(0, 0, WORLD_W, 1060);
        renderStaticBench(octx, isWinter, scenarioId);
        benchCache.canvas = off;
        benchCache.key = key;
      }
    }
  }

  if (benchCache.canvas) {
    ctx.drawImage(benchCache.canvas, 0, 0);
  } else {
    renderStaticBench(ctx, isWinter, scenarioId);
  }

  // Animated water caustic shimmer ripples inside distilled tray
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const rx = 215 + i * 130 + Math.sin(time * 2.1 + i * 1.6) * 16;
    ctx.beginPath();
    ctx.moveTo(rx, 507);
    ctx.lineTo(rx + 26, 507);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.beginPath();
    ctx.moveTo(rx + 12, 513);
    ctx.lineTo(rx + 28, 513);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  }
  ctx.restore();
}

function renderStaticBench(
  ctx: CanvasRenderingContext2D,
  isWinter: boolean,
  scenarioId: ScenarioId = 'invernadero'
): void {
  ctx.save();

  // Sturdy cedar bench legs with wood-grain bevels extending cleanly below playfield
  const legGrad = ctx.createLinearGradient(0, 595, 0, 820);
  legGrad.addColorStop(0, '#8A522C');
  legGrad.addColorStop(0.5, '#6B3D1F');
  legGrad.addColorStop(1, '#442411');
  ctx.fillStyle = legGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  for (const lx of [66, WORLD_W - 108]) {
    ctx.fillRect(lx, 595, 42, 460);
    ctx.strokeRect(lx, 595, 42, 460);
    // Highlight bevel strip on leg
    ctx.fillStyle = 'rgba(255, 224, 182, 0.14)';
    ctx.fillRect(lx + 4, 598, 9, 454);
    ctx.fillStyle = legGrad;
  }

  // Lower supply shelf with richly detailed botanical nursery props
  drawLowerBenchSupplyShelf(ctx);

  // Drop shadow directly under bench apron
  ctx.fillStyle = 'rgba(18, 11, 8, 0.44)';
  ctx.fillRect(58, 604, WORLD_W - 116, 16);

  // Main handcrafted cedar potting bench body
  const tableGrad = ctx.createLinearGradient(0, 486, 0, 608);
  tableGrad.addColorStop(0, '#ECC08E');
  tableGrad.addColorStop(0.16, '#D99F64');
  tableGrad.addColorStop(0.56, '#BC7C45');
  tableGrad.addColorStop(0.84, '#9B5F30');
  tableGrad.addColorStop(1, '#7D4822');
  ctx.fillStyle = tableGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  roundRectPath(ctx, 18, 486, WORLD_W - 36, 122, 16);
  ctx.fill();
  ctx.stroke();

  // Top sunlit beveled table edge highlight
  ctx.fillStyle = 'rgba(255, 248, 232, 0.42)';
  roundRectPath(ctx, 25, 491, WORLD_W - 50, 14, 7);
  ctx.fill();

  // Horizontal cedar plank grooves & subtle wood knots
  ctx.strokeStyle = 'rgba(84, 46, 20, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(22, 526);
  ctx.lineTo(WORLD_W - 22, 526);
  ctx.moveTo(22, 566);
  ctx.lineTo(WORLD_W - 22, 566);
  ctx.stroke();

  // Warm sunlit groove highlight right beneath each plank seam
  ctx.strokeStyle = 'rgba(255, 234, 200, 0.26)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(24, 528.5);
  ctx.lineTo(WORLD_W - 24, 528.5);
  ctx.moveTo(24, 568.5);
  ctx.lineTo(WORLD_W - 24, 568.5);
  ctx.stroke();

  // Subtle organic wood grain knots on table apron
  ctx.strokeStyle = 'rgba(92, 50, 22, 0.34)';
  ctx.lineWidth = 1.6;
  for (const [kx, ky] of [
    [136, 546],
    [325, 586],
    [712, 548],
    [864, 585],
  ]) {
    ctx.beginPath();
    ctx.ellipse(kx, ky, 15, 4.5, 0.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(kx + 2, ky, 6, 2, 0.05, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Brass corner reinforcement L-brackets on front bench corners
  for (const [bx, dir] of [
    [26, 1],
    [WORLD_W - 26, -1],
  ] as const) {
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, dir === 1 ? bx : bx - 22, 576, 22, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(dir === 1 ? bx + 11 : bx - 11, 587, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Recessed glazed distilled-water tray with submerged quartz pebbles!
  ctx.fillStyle = '#0C4A6E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  roundRectPath(ctx, 182, 500, 636, 20, 10);
  ctx.fill();
  ctx.stroke();

  const waterGrad = ctx.createLinearGradient(185, 501, 185, 519);
  waterGrad.addColorStop(0, '#BAE6FD');
  waterGrad.addColorStop(0.42, '#38BDF8');
  waterGrad.addColorStop(1, '#0284C7');
  ctx.fillStyle = waterGrad;
  roundRectPath(ctx, 185, 502, 630, 16, 8);
  ctx.fill();

  // Submerged pale river pebbles inside tray
  ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
  for (let p = 0; p < 12; p++) {
    ctx.beginPath();
    ctx.ellipse(215 + p * 52, 514, 7 + (p % 3) * 2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cozy Tucumán wooden mate cup + silver bombilla sitting on the far-right bench edge!
  ctx.save();
  ctx.translate(932, 558);
  ctx.fillStyle = 'rgba(26, 20, 16, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Silver bombilla straw
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(3, -8);
  ctx.lineTo(13, -24);
  ctx.stroke();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Mate calabash body
  const mateGrad = ctx.createRadialGradient(-4, -2, 2, 0, 0, 16);
  mateGrad.addColorStop(0, '#D97706');
  mateGrad.addColorStop(0.65, '#92400E');
  mateGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = mateGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Silver rim & green yerba mound
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.ellipse(0, -10, 10.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4D7C0F';
  ctx.beginPath();
  ctx.ellipse(0, -10, 7.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Enameled parchment & brass-riveted nursery nameplate on front apron
  ctx.fillStyle = 'rgba(26, 20, 16, 0.35)';
  roundRectPath(ctx, 360, 577, 280, 29, 9);
  ctx.fill();

  const plateGrad = ctx.createLinearGradient(0, 574, 0, 602);
  plateGrad.addColorStop(0, '#FFFDF5');
  plateGrad.addColorStop(1, '#F2E2BD');
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, 360, 574, 280, 28, 9);
  ctx.fill();
  ctx.stroke();

  // Inner delicate green border inside plaque
  ctx.strokeStyle = 'rgba(22, 78, 50, 0.35)';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, 365, 578, 270, 20, 6);
  ctx.stroke();

  // Brass rivets
  for (const rx of [375, 625]) {
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx, 588, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = scenarioId === 'indoor' ? '#6D28D9' : '#164E32';
  ctx.font = `800 12px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const plateLabel =
    scenarioId === 'indoor'
      ? 'CULTIVO INDOOR · LED FULL-SPECTRUM'
      : scenarioId === 'exterior'
        ? isWinter
          ? 'PATIO EXTERIOR · LATENCIA'
          : 'PATIO EXTERIOR · SOL PLENO'
        : isWinter
          ? 'CARNÍVORAS TUCUMÁN · LATENCIA'
          : 'CARNÍVORAS TUCUMÁN · VIVERO';
  ctx.fillText(plateLabel, 500, 588.5);
  ctx.restore();
}

function drawLowerBenchSupplyShelf(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Shelf plank with highlight bevel
  const shelfGrad = ctx.createLinearGradient(0, 718, 0, 744);
  shelfGrad.addColorStop(0, '#B97A45');
  shelfGrad.addColorStop(0.3, '#9A5F32');
  shelfGrad.addColorStop(1, '#6E3F1E');
  ctx.fillStyle = shelfGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.fillRect(106, 718, WORLD_W - 212, 26);
  ctx.strokeRect(106, 718, WORLD_W - 212, 26);

  ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
  ctx.fillRect(108, 720, WORLD_W - 216, 5);

  // Soft cast shadows beneath shelf items
  ctx.fillStyle = 'rgba(20, 12, 8, 0.32)';
  for (const [sx, sw] of [
    [210, 42],
    [365, 48],
    [580, 36],
    [760, 42],
  ]) {
    ctx.beginPath();
    ctx.ellipse(sx, 720, sw, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // PROP 1 (Left): Ribbed 5L Translucent Blue "AGUA DESTILADA" Bidón with water meniscus
  ctx.save();
  ctx.translate(210, 718);
  const jugGrad = ctx.createLinearGradient(-34, -84, 34, 0);
  jugGrad.addColorStop(0, '#E0F2FE');
  jugGrad.addColorStop(0.35, '#7DD3FC');
  jugGrad.addColorStop(0.7, '#38BDF8');
  jugGrad.addColorStop(1, '#0369A1');
  ctx.fillStyle = jugGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, -35, -84, 70, 84, 13);
  ctx.fill();
  ctx.stroke();

  // Horizontal bottle ribs + specular reflection strip
  ctx.strokeStyle = 'rgba(3, 105, 161, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-30, -64);
  ctx.lineTo(30, -64);
  ctx.moveTo(-30, -18);
  ctx.lineTo(30, -18);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  roundRectPath(ctx, -26, -78, 9, 68, 4);
  ctx.fill();

  // Molded side handle cutout
  ctx.fillStyle = '#382218';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, 18, -74, 10, 24, 4);
  ctx.fill();
  ctx.stroke();

  // Blue screw cap
  ctx.fillStyle = '#1D4ED8';
  roundRectPath(ctx, -13, -96, 26, 13, 4);
  ctx.fill();
  ctx.stroke();

  // Label
  ctx.fillStyle = '#FFFDF5';
  roundRectPath(ctx, -28, -56, 52, 30, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0369A1';
  ctx.font = `800 10px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('AGUA', -2, -43);
  ctx.fillText('DESTILADA', -2, -32);
  ctx.restore();

  // PROP 2 (Left-Center): Stitched Burlap Sack of "TURBA SPHAGNUM" with green moss peeking out
  ctx.save();
  ctx.translate(365, 718);
  // Green sphagnum tuft peeking out of tie top
  ctx.fillStyle = '#65A30D';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-8, -74, 9, 0, Math.PI * 2);
  ctx.arc(4, -77, 10, 0, Math.PI * 2);
  ctx.arc(12, -72, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const sackGrad = ctx.createLinearGradient(-44, -68, 44, 0);
  sackGrad.addColorStop(0, '#E3C396');
  sackGrad.addColorStop(0.55, '#C49A64');
  sackGrad.addColorStop(1, '#8C643B');
  ctx.fillStyle = sackGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.quadraticCurveTo(-50, -32, -32, -62);
  ctx.lineTo(-16, -72);
  ctx.lineTo(16, -72);
  ctx.lineTo(32, -62);
  ctx.quadraticCurveTo(50, -32, 36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle woven burlap cross-hatch lines
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.16)';
  ctx.lineWidth = 1.5;
  for (let y = -48; y <= -10; y += 12) {
    ctx.beginPath();
    ctx.moveTo(-34, y);
    ctx.lineTo(34, y);
    ctx.stroke();
  }
  // Jute rope tie
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -59);
  ctx.lineTo(22, -59);
  ctx.stroke();

  ctx.fillStyle = '#451A03';
  ctx.font = `800 11px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TURBA', 0, -32);
  ctx.fillText('SPHAGNUM', 0, -18);
  ctx.restore();

  // PROP 3 (Right-Center): Stack of nested artisanal terracotta pots with painted glaze band
  ctx.save();
  ctx.translate(580, 718);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let p = 0; p < 3; p++) {
    const py = -p * 18;
    const pGrad = ctx.createLinearGradient(-28, py, 28, py);
    pGrad.addColorStop(0, '#9E4222');
    pGrad.addColorStop(0.4, p % 2 === 0 ? '#E26D42' : '#D45F36');
    pGrad.addColorStop(1, '#85351A');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(-28, py - 32);
    ctx.lineTo(28, py - 32);
    ctx.lineTo(21, py);
    ctx.lineTo(-21, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F28B60';
    roundRectPath(ctx, -32, py - 38, 64, 9, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // PROP 4 (Right): Classic Emerald & Brass Nursery Watering Can
  ctx.save();
  ctx.translate(760, 718);
  ctx.fillStyle = '#2B7A4B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.lineTo(-65, -63);
  ctx.lineTo(-57, -71);
  ctx.lineTo(-22, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass rose sprinkler head
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(-65, -69, 12, 7.5, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Handle
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(24, -38, 22, -Math.PI * 0.7, Math.PI * 0.45);
  ctx.stroke();
  ctx.strokeStyle = '#3E9A5A';
  ctx.lineWidth = 3.8;
  ctx.stroke();

  const canGrad = ctx.createLinearGradient(-32, 0, 32, 0);
  canGrad.addColorStop(0, '#14532D');
  canGrad.addColorStop(0.38, '#4ADE80');
  canGrad.addColorStop(0.75, '#16A34A');
  canGrad.addColorStop(1, '#14532D');
  ctx.fillStyle = canGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, -32, -56, 60, 56, 10);
  ctx.fill();
  ctx.stroke();

  // Glossy enamel highlight strip on watering can
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  roundRectPath(ctx, -18, -48, 8, 40, 4);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
