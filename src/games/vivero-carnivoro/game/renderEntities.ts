import { CompanionId } from '../content/companions';
import {
  computeSlingshotVelocity,
  predictSlingshotPitcherHit,
  SLINGSHOT_GRAVITY,
  WORLD_H,
  WORLD_W,
} from './rules';
import {
  BugEntity,
  ImpactRing,
  MicrogameRuntime,
  Particle,
  ResourceDrop,
  SarraceniaPitcher,
  SlingshotState,
} from './types';

export const INK = '#1A1B1E';
export const DISPLAY_FONT =
  "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";
export const BODY_FONT =
  "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Keeps canvas labels legible on narrow mobile screens (e.g. 390px where vp.scale ~ 0.37)
 * without inflating desktop typography.
 */
export function readableFontPx(baseWorldPx: number, vpScale: number, minScreenPx = 10.5): number {
  const safeScale = Math.max(0.28, vpScale);
  const boosted = minScreenPx / safeScale;
  return Math.round(Math.min(baseWorldPx * 1.75, Math.max(baseWorldPx, boosted)));
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export type CompanionMood = 'idle' | 'happy' | 'aura' | 'alert';

export function drawCompanion(
  ctx: CanvasRenderingContext2D,
  companionId: CompanionId,
  time: number,
  hop: number,
  mood: CompanionMood = 'idle'
): void {
  ctx.save();
  const x = 182;
  const auraBounce = mood === 'aura' ? Math.abs(Math.sin(time * 9)) * 0.45 : 0;
  const happyBounce = mood === 'happy' ? Math.abs(Math.sin(time * 7)) * 0.28 : 0;
  const effectiveHop = Math.min(1, hop + auraBounce + happyBounce);
  const hopArc = Math.sin(effectiveHop * Math.PI);
  const y = 484 - hopArc * 30;

  // Dynamic shadow on bench shrinks as companion hops
  ctx.fillStyle = 'rgba(26, 27, 30, 0.26)';
  ctx.beginPath();
  ctx.ellipse(x, 496, 26 * (1 - hopArc * 0.35), 6 * (1 - hopArc * 0.35), 0, 0, Math.PI * 2);
  ctx.fill();

  // Aura golden-emerald halo behind companion when Modo Aura is active
  if (mood === 'aura') {
    ctx.fillStyle = 'rgba(101, 196, 102, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, 32 + Math.sin(time * 12) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(x, y);
  const breath = Math.sin(time * 4) * 0.035;
  const sx = 1 - hopArc * 0.12 + breath;
  const sy = 1 + hopArc * 0.16 - breath;
  ctx.scale(sx, sy);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  const blink = mood === 'idle' && time % 4.2 > 4.05;

  if (companionId === 'ranita_tucu') {
    // ANATOMICAL YUNGAS TREE FROG (Phyllomedusa / Hyla — Ranita Tucu)
    // 1. Folded muscular Z-shaped hind legs (femur + tibiofibula + elongated foot with adhesive toe pads)
    const legExtend = hopArc * 9;
    // Far hind leg behind body
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-15, 7 + legExtend * 0.5, 11, 6.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Elongated hind foot + 3 webbed digits with tree-frog adhesive pads (discos adhesivos)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, 11 + legExtend);
    ctx.lineTo(-9, 13 + legExtend);
    ctx.stroke();
    for (const [tx, ty] of [
      [-10, 14],
      [-5, 14.5],
      [-2, 13],
    ]) {
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tx, ty + legExtend, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Arched amphibian torso sloping from pelvis up to distinct snout
    const frogGrad = ctx.createRadialGradient(-4, -8, 3, 0, 0, 28);
    frogGrad.addColorStop(0, '#BBF7D0');
    frogGrad.addColorStop(0.45, '#4ADE80');
    frogGrad.addColorStop(0.84, '#16A34A');
    frogGrad.addColorStop(1, '#14532D');
    ctx.fillStyle = frogGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    // Pelvis -> arched sacral hump -> sloped head -> rounded amphibian snout -> throat vocal sac -> belly
    ctx.moveTo(-21, 6);
    ctx.bezierCurveTo(-22, -7, -6, -15, 8, -12);
    ctx.bezierCurveTo(18, -11, 25, -6, 25, -1);
    ctx.bezierCurveTo(25, 4, 17, 8, 9, 8);
    ctx.bezierCurveTo(-1, 12, -16, 12, -21, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream ventral throat & vocal sac gently pulsing with breath
    const throatPulse = Math.sin(time * 5.2) * 1.1;
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.ellipse(9, 4 + throatPulse * 0.4, 11, 4.8 + throatPulse * 0.3, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Subtle lateral Yungas flank stripe & glossy dorsal highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-6, -7, 8, 2.6, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Anatomical tympanum (amphibian eardrum disc) behind the eye
    ctx.fillStyle = '#166534';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(3.5, -5.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Charming tiny red Tucumán neckerchief scarf tucked neatly at neck!
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(9, 5, 16, 1.5);
    ctx.lineTo(13, 8.5);
    ctx.quadraticCurveTo(6, 7.5, -1, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Near folded muscular Z-shaped hind thigh & calf resting against flank
    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-11, 5 + legExtend * 0.3, 10.5, 5.8, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(-13, 9.5 + legExtend * 0.6, 8.5, 3.6, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Slender articulated amphibian forelimb (upper arm + forearm + splayed adhesive finger pads!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(5, 3);
    ctx.lineTo(9, 9 + legExtend * 0.3);
    ctx.lineTo(14, 13 + legExtend * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#4ADE80';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // 3 tiny adhesive toe pads on forehand
    for (const [fx, fy] of [
      [13, 14],
      [17, 14],
      [19, 12.2],
    ]) {
      ctx.fillStyle = '#86EFAC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(fx, fy + legExtend * 0.4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Wide frog mouth seam & tiny nostril on snout
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24.5, 0.5);
    ctx.quadraticCurveTo(17, 2.5, 10, 0.8);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(21.5, -5.2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Bulging dorsal tree-frog eyes (golden iris + authentic horizontal frog pupil!)
    for (const [ex, ey, er] of [
      [14.5, -13, 5.2], // far eye peeking over snout ridge
      [9.5, -12, 6.2], // near eye
    ]) {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!blink) {
        // Horizontal elliptical amphibian pupil
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex + 1, ey, er * 0.52, er * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 1.2, ey - 1.8, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(ex - er * 0.7, ey);
        ctx.lineTo(ex + er * 0.7, ey);
        ctx.stroke();
      }
    }
  } else if (companionId === 'lagartija_chango') {
    // ANATOMICAL TUCUMÁN LIZARD (Tropidurus / Teius — Lagartija Chango)
    // 1. Long gracefully tapering banded whip-tail curving behind pelvis
    const tailWag = Math.sin(time * 5) * 4.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(-18, 5);
    ctx.bezierCurveTo(-34, 8, -42, -3 + tailWag, -34, -14 + tailWag);
    ctx.stroke();
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.strokeStyle = '#FDBA74';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Far sprawling reptilian limbs (hind + front) behind torso
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(-19, 12);
    ctx.lineTo(-14, 15);
    ctx.moveTo(6, 5);
    ctx.lineTo(12, 11);
    ctx.lineTo(17, 14);
    ctx.stroke();
    ctx.strokeStyle = '#C2410C';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Elongated tapering scaly lizard body + defined neck + wedge-shaped reptile head!
    const lizGrad = ctx.createLinearGradient(-20, -8, 24, 10);
    lizGrad.addColorStop(0, '#C2410C');
    lizGrad.addColorStop(0.42, '#FB923C');
    lizGrad.addColorStop(0.8, '#FDBA74');
    lizGrad.addColorStop(1, '#EA580C');
    ctx.fillStyle = lizGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    // Pelvis -> dorsal spine -> slender neck -> brow ridge -> pointed reptile snout -> jaw -> belly
    ctx.moveTo(-20, 4);
    ctx.bezierCurveTo(-12, -5, 2, -6, 9, -4);
    ctx.quadraticCurveTo(13, -9, 20, -8);
    ctx.lineTo(29, -3);
    ctx.quadraticCurveTo(30, 1, 24, 2.5);
    ctx.quadraticCurveTo(15, 3, 10, 5);
    ctx.bezierCurveTo(1, 10, -13, 10, -20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pale cream ventral scales & subtle terracotta dorsal saddle markings
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.ellipse(-4, 6.2, 13, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(154, 52, 18, 0.58)';
    for (const [dx, dy, rx] of [
      [-11, -1, 3.6],
      [-3, -2, 3.8],
      [4, -1.2, 3.2],
    ]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, 2.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Near sprawling pentadactyl hind leg (thigh + shin + splayed toes) & foreleg!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Hind leg (femur angled up-back, tibia down-forward, toes splayed)
    ctx.moveTo(-11, 5);
    ctx.lineTo(-17, 10);
    ctx.lineTo(-10, 14.5);
    // Foreleg (elbow bent back, forearm forward)
    ctx.moveTo(8, 4.5);
    ctx.lineTo(6, 10.5);
    ctx.lineTo(13, 14.5);
    ctx.stroke();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Splayed slender reptile toes on bench
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    for (const [bx, by] of [
      [-10, 14.5],
      [13, 14.5],
    ]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 5, by + 0.8);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 4, by - 2);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 3.5, by + 2.4);
      ctx.stroke();
    }

    // Reptile ear opening, nostril, mouth seam & bright amber-gold eye under supraorbital ridge
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(13, -2, 1.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(26.2, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(28.5, -1);
    ctx.quadraticCurveTo(22, 1, 16, 0.2);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(19, -5.2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!blink) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(19.6, -5.2, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(18.5, -6.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // ANATOMICAL JUMPING SPIDER (Salticidae — Arañita Tejedora)
    // True arachnid anatomy: 2 distinct tagmata (cephalothorax + opisthosoma/abdomen),
    // 8 jointed legs (4 pairs emerging strictly from cephalothorax!), fuzzy pedipalps,
    // and 4 front-facing jumping-spider eyes (2 huge AME + 2 flanking ALE)!
    // 1. Rear patterned rounded abdomen (opisthosoma) positioned slightly behind/above cephalothorax
    const abdGrad = ctx.createRadialGradient(-4, -12, 2, 0, -9, 16);
    abdGrad.addColorStop(0, '#DDD6FE');
    abdGrad.addColorStop(0.5, '#7C3AED');
    abdGrad.addColorStop(1, '#3B0764');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -10, 14.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle chevron markings on spider abdomen
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -13);
    ctx.lineTo(0, -16);
    ctx.lineTo(6, -13);
    ctx.moveTo(-5, -8.5);
    ctx.lineTo(0, -11);
    ctx.lineTo(5, -8.5);
    ctx.stroke();

    // 2. ALL 8 JOINTED ARACHNID LEGS (4 pairs emerging ONLY from the cephalothorax!)
    const legSpecs: Array<[number, number, number, number, number]> = [
      // [attachY, kneeX, kneeY, footX, footY]
      [-4, 21, -13, 29, 3], // Pair IV (rear)
      [-1, 23, -8, 31, 8], // Pair III
      [2, 22, -3, 28, 12], // Pair II
      [4, 18, 1, 22, 14], // Pair I (front raptorial)
    ];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [-1, 1]) {
      for (let i = 0; i < legSpecs.length; i++) {
        const [ay, kx, ky, fx, fy] = legSpecs[i];
        const step = Math.sin(time * 9 + i * 1.3 + s) * 2;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(s * 8, ay);
        ctx.lineTo(s * kx, ky + step * 0.5);
        ctx.lineTo(s * fx, fy + step);
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#A78BFA' : '#7C3AED';
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }
    }

    // 3. Squared-front jumping-spider cephalothorax (prosoma)
    const cepGrad = ctx.createRadialGradient(-3, -2, 2, 0, 2, 14);
    cepGrad.addColorStop(0, '#C4B5FD');
    cepGrad.addColorStop(0.55, '#6D28D9');
    cepGrad.addColorStop(1, '#2E1065');
    ctx.fillStyle = cepGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -12, -6, 24, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Fuzzy front pedipalps framing iridescent chelicerae!
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2.8, 9, 2.5, 3.6, 0.12, 0, Math.PI * 2);
    ctx.ellipse(2.8, 9, 2.5, 3.6, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DDD6FE';
    ctx.beginPath();
    ctx.ellipse(-7.5, 8.5, 3.4, 4.4, 0.3, 0, Math.PI * 2);
    ctx.ellipse(7.5, 8.5, 3.4, 4.4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Authentic Salticidae eye row: 2 giant forward AME + 2 medium flanking ALE + 2 tiny side eyes
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    // Giant central Anterior Median Eyes (AME)
    ctx.beginPath();
    ctx.arc(-4.2, 1.5, 4.4, 0, Math.PI * 2);
    ctx.arc(4.2, 1.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Flanking Anterior Lateral Eyes (ALE)
    ctx.beginPath();
    ctx.arc(-10.2, 0.8, 2.3, 0, Math.PI * 2);
    ctx.arc(10.2, 0.8, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glossy jumping-spider sky reflections in all 4 front eyes!
    if (!blink) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5.4, 0, 1.5, 0, Math.PI * 2);
      ctx.arc(3, 0, 1.5, 0, Math.PI * 2);
      ctx.arc(-10.8, 0, 0.8, 0, Math.PI * 2);
      ctx.arc(9.6, 0, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(167, 243, 208, 0.6)';
      ctx.beginPath();
      ctx.arc(-3, 3.1, 0.9, 0, Math.PI * 2);
      ctx.arc(5.4, 3.1, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive companion mood bubbles above head
  if (mood === 'alert') {
    const pulse = 1 + Math.sin(time * 16) * 0.12;
    ctx.save();
    ctx.translate(0, -34);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  } else if (mood === 'aura' || mood === 'happy') {
    const sparkleY = -32 - Math.abs(Math.sin(time * 10)) * 5;
    ctx.fillStyle = mood === 'aura' ? '#FFE066' : '#86EFAC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, sparkleY - 8);
    ctx.lineTo(3, sparkleY - 2);
    ctx.lineTo(9, sparkleY);
    ctx.lineTo(3, sparkleY + 2);
    ctx.lineTo(0, sparkleY + 8);
    ctx.lineTo(-3, sparkleY + 2);
    ctx.lineTo(-9, sparkleY);
    ctx.lineTo(-3, sparkleY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawResourceDrop(
  ctx: CanvasRenderingContext2D,
  drop: ResourceDrop,
  time: number,
  vpScale: number,
  highContrast = false
): void {
  ctx.save();
  ctx.translate(drop.x, drop.y);
  const wobble = Math.sin(time * 7 + drop.id) * 0.08;
  ctx.rotate(wobble);

  if (drop.kind === 'milanga') {
    const auraR = 36 + Math.sin(time * 10) * 4;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.82)');
    glow.addColorStop(0.6, 'rgba(245, 158, 11, 0.24)');
    glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Legendary Tucumán "Pan Sanguchero" toasted bun with sesame seeds, frilly lettuce, tomato & crispy milanesa!
    const bunGrad = ctx.createLinearGradient(0, -15, 0, 15);
    bunGrad.addColorStop(0, '#FEF08A');
    bunGrad.addColorStop(0.55, '#F59E0B');
    bunGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = bunGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    roundRectPath(ctx, -27, -15, 54, 30, 13);
    ctx.fill();
    ctx.stroke();

    // Frilly crisp lettuce edge + juicy tomato + golden breaded milanesa layer
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    for (let x = -23; x <= 23; x += 7.5) {
      ctx.arc(x, -3, 4.5, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    roundRectPath(ctx, -18, -7, 36, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    roundRectPath(ctx, -23, 0, 46, 7.5, 3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Sesame seeds on golden top crust
    ctx.fillStyle = '#FFFBEB';
    for (const [sx, sy] of [
      [-14, -10],
      [-4, -11.5],
      [7, -10.5],
      [16, -9.5],
    ]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.3, 1.1, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const fontPx = readableFontPx(13, vpScale, 11);
    ctx.font = `800 ${fontPx}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = INK;
    ctx.strokeText('¡MILANGA!', 0, -24);
    ctx.fillStyle = '#FFE066';
    ctx.fillText('¡MILANGA!', 0, -24);
    ctx.restore();
    return;
  }

  const isTap = drop.kind === 'tap';

  // Trailing splash droplets
  ctx.fillStyle = isTap ? 'rgba(132, 169, 88, 0.3)' : 'rgba(56, 189, 248, 0.34)';
  ctx.beginPath();
  ctx.arc(0, -drop.radius - 11, 4.5, 0, Math.PI * 2);
  ctx.arc(0, -drop.radius - 20, 2.5, 0, Math.PI * 2);
  ctx.fill();

  const dropGrad = ctx.createRadialGradient(-6, 0, 2, 0, 4, drop.radius + 8);
  if (isTap) {
    dropGrad.addColorStop(0, '#D9F99D');
    dropGrad.addColorStop(0.55, '#7A8B52');
    dropGrad.addColorStop(1, '#4D5B30');
  } else if (drop.kind === 'distilled') {
    dropGrad.addColorStop(0, '#F0F9FF');
    dropGrad.addColorStop(0.5, '#38BDF8');
    dropGrad.addColorStop(1, '#0284C7');
  } else {
    dropGrad.addColorStop(0, '#BAE6FD');
    dropGrad.addColorStop(0.5, '#2596F3');
    dropGrad.addColorStop(1, '#1D4ED8');
  }

  ctx.fillStyle = dropGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -drop.radius - 6);
  ctx.bezierCurveTo(
    drop.radius + 4,
    -2,
    drop.radius + 2,
    drop.radius + 4,
    0,
    drop.radius + 4
  );
  ctx.bezierCurveTo(
    -drop.radius - 2,
    drop.radius + 4,
    -drop.radius - 4,
    -2,
    0,
    -drop.radius - 6
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // High-contrast silhouette badges: red mineral X hazard on tap water, 4-point pure sparkle on distilled
  if (isTap) {
    if (highContrast) {
      ctx.strokeStyle = '#FF4D5E';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 2, drop.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(9, 3);
    ctx.lineTo(0, 12);
    ctx.lineTo(-9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.5, -0.5);
    ctx.lineTo(3.5, 6.5);
    ctx.moveTo(3.5, -0.5);
    ctx.lineTo(-3.5, 6.5);
    ctx.stroke();
  } else if (drop.kind === 'distilled') {
    // 4-point pure water sparkle emblem (recognizable without relying on color alone)
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5, -4);
    ctx.lineTo(7, 1);
    ctx.lineTo(12, 3);
    ctx.lineTo(7, 5);
    ctx.lineTo(5, 10);
    ctx.lineTo(3, 5);
    ctx.lineTo(-2, 3);
    ctx.lineTo(3, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Glossy specular shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-6, 1, 3.8, 7, -0.32, 0, Math.PI * 2);
  ctx.fill();

  // Mobile-scaled readable non-hue-only botanical label
  const fontPx = readableFontPx(12, vpScale, 10.5);
  ctx.font = `800 ${fontPx}px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  const label = isTap
    ? 'CANILLA ✕'
    : drop.kind === 'distilled'
      ? highContrast
        ? '★ DESTILADA'
        : 'DESTILADA'
      : highContrast
        ? '● LLUVIA'
        : 'LLUVIA';
  ctx.strokeText(label, 0, drop.radius + fontPx + 6);
  ctx.fillStyle = isTap ? '#FCA5A5' : '#E0F2FE';
  ctx.fillText(label, 0, drop.radius + fontPx + 6);

  ctx.restore();
}

export function drawBug(
  ctx: CanvasRenderingContext2D,
  bug: BugEntity,
  time: number,
  isGrabbed: boolean,
  isHovered: boolean,
  vpScale: number
): void {
  // Motion trail rendered in world space before translating to bug
  if (!bug.dying && bug.trail.length > 1) {
    if (bug.kind === 'nyan_fly') {
      const stripes = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93'];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.6;
      for (let s = 0; s < stripes.length; s++) {
        ctx.strokeStyle = stripes[s];
        ctx.beginPath();
        for (let i = 0; i < bug.trail.length; i++) {
          const pt = bug.trail[i];
          const wy = pt.y - 8 + s * 4 + Math.sin(time * 12 + i) * 1.6;
          if (i === 0) ctx.moveTo(pt.x, wy);
          else ctx.lineTo(pt.x, wy);
        }
        ctx.lineTo(bug.x, bug.y - 8 + s * 4);
        ctx.stroke();
      }
      ctx.restore();
    } else if (bug.flung || bug.policy === 'kamikaze' || bug.policy === 'boss') {
      ctx.save();
      for (let i = 0; i < bug.trail.length; i++) {
        const pt = bug.trail[i];
        const frac = (i + 1) / (bug.trail.length + 1);
        ctx.globalAlpha = frac * 0.34;
        ctx.fillStyle = bug.flung
          ? '#FFE066'
          : bug.kind === 'boss_tabano_45' || bug.kind === 'mini_avispa_siesta'
            ? '#FB923C'
            : bug.kind === 'mini_moscon_polen'
              ? '#FACC15'
              : bug.kind === 'mini_tabanito_escarcha'
                ? '#38BDF8'
                : bug.kind === 'boss_audrina'
                  ? '#4ADE80'
                  : bug.policy === 'kamikaze'
                    ? '#F25F5C'
                    : '#C084FC';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, bug.radius * (0.35 + frac * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  ctx.save();
  const jitterX = isGrabbed ? Math.sin(time * 55) * 2.5 : 0;
  const jitterY = isGrabbed ? Math.cos(time * 62) * 2.5 : 0;
  ctx.translate(bug.x + jitterX, bug.y + jitterY);

  if (bug.dying) {
    const t = Math.max(0, bug.deathTimer / 0.32);
    ctx.globalAlpha = t;
    ctx.scale(1.45 - t * 0.45, 1.45 - t * 0.45);
    ctx.rotate((1 - t) * 4.5);
  } else {
    const tilt = bug.flung
      ? Math.atan2(bug.vy, bug.vx) * 0.25
      : Math.max(-0.22, Math.min(0.22, bug.vx * 0.0014));
    ctx.rotate(tilt);
    const sx = 1 + bug.squash * 0.22 + (isHovered ? 0.06 : 0);
    const sy = 1 - bug.squash * 0.18 + (isHovered ? 0.06 : 0);
    ctx.scale(sx, sy);
  }

  // High-contrast dive / bite attack telegraph ring + urgency fill arc + downward danger chevron
  if (bug.attackTelegraph > 0 && !bug.dying) {
    const urgency = Math.max(0.15, Math.min(1, bug.attackTelegraph));
    const pulseR = bug.radius + 11 + Math.sin(time * (18 + urgency * 12)) * 3;
    ctx.strokeStyle = urgency >= 0.65 ? '#FF3B4E' : '#F97316';
    ctx.fillStyle = urgency >= 0.65 ? 'rgba(255, 59, 78, 0.22)' : 'rgba(249, 115, 22, 0.14)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Countdown progress arc around the threat ring so exact impact timing is readable
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, pulseR + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * urgency);
    ctx.stroke();

    const warnY = -bug.radius - 21 + Math.sin(time * 22) * 3;
    ctx.fillStyle = urgency >= 0.65 ? '#EF4444' : '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, warnY + 10);
    ctx.lineTo(10, warnY - 6);
    ctx.lineTo(-10, warnY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 11px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, warnY);
  }

  const panicked = isGrabbed || bug.flung || bug.slowedFactor < 0.85;

  if (bug.policy === 'boss') {
    drawUniqueBoss(ctx, bug, time, panicked, vpScale);
  } else {
    drawDistinctRegularBug(ctx, bug, time, panicked);
  }

  // Mucilage sticky coating halo (soft glossy rose drops)
  if (bug.slowedFactor < 0.85) {
    ctx.strokeStyle = 'rgba(255, 153, 172, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, bug.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Anatomically accurate insect wings attached cleanly to the mesothorax (with optional hindwing pair for Hymenoptera).
 */
function drawBugWings(
  ctx: CanvasRenderingContext2D,
  r: number,
  time: number,
  phase: number,
  wingTint = 'rgba(248, 250, 252, 0.86)',
  narrow = false,
  anchorY = -r * 0.25,
  fourWings = false
): void {
  const flap = Math.sin(time * 42 + phase) * 0.44;
  const rx = r * (narrow ? 0.92 : 0.78);
  const ry = r * (narrow ? 0.22 : 0.34);

  for (const side of [-1, 1]) {
    if (fourWings) {
      // Smaller translucent hindwing pair (Hymenoptera: wasps!)
      ctx.save();
      ctx.translate(side * r * 0.14, anchorY + r * 0.14);
      ctx.rotate(side * (0.85 - flap * 0.82));
      ctx.fillStyle = wingTint;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(side * rx * 0.56, -ry * 0.2, rx * 0.66, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(side * r * 0.16, anchorY);
    ctx.rotate(side * (0.42 - flap));

    // Iridescent motion-blur ghost wing
    ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
    ctx.beginPath();
    ctx.ellipse(side * rx * 0.78, -ry * 0.55, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main translucent veined insect wing anchored to thorax
    ctx.fillStyle = wingTint;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * rx * 0.4, -ry * 1.4, side * rx * 1.45, -ry * 1.05, side * rx * 1.52, -ry * 0.1);
    ctx.bezierCurveTo(side * rx * 1.42, ry * 0.78, side * rx * 0.55, ry * 0.68, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Costal leading-edge margin & branching anatomical radial/cubital wing veins
    ctx.strokeStyle = 'rgba(26, 27, 30, 0.38)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * rx * 0.72, -ry * 0.55, side * rx * 1.42, -ry * 0.12);
    ctx.moveTo(side * rx * 0.32, -ry * 0.14);
    ctx.lineTo(side * rx * 1.2, ry * 0.18);
    ctx.moveTo(side * rx * 0.68, -ry * 0.24);
    ctx.lineTo(side * rx * 1.08, -ry * 0.52);
    ctx.stroke();

    // Iridescent specular wing sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(side * rx * 0.66, -ry * 0.42, rx * 0.38, ry * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws 6 jointed hexapod legs (3 pairs: forelegs, midlegs, hindlegs) emerging STRICTLY from the thorax!
 */
function drawHexapodLegs(
  ctx: CanvasRenderingContext2D,
  r: number,
  thoraxY: number,
  style: 'fly' | 'wasp' | 'mosquito' | 'armored',
  time: number,
  phase: number
): void {
  const wiggle = Math.sin(time * 18 + phase) * 0.08;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = style === 'mosquito' ? 1.8 : style === 'armored' ? 2.6 : 2;

  for (const s of [-1, 1]) {
    if (style === 'mosquito') {
      // 3 pairs of ultra-long spindly black-and-white banded Aedes mosquito legs!
      const pairs: Array<[number, number, number, number, number]> = [
        [-r * 0.12, s * r * 0.68, -r * 0.08, s * r * 0.58, r * 0.68],
        [r * 0.04, s * r * 0.92, r * 0.22, s * r * 0.74, r * 1.12],
        [r * 0.18, s * r * 1.12, r * 0.55, s * r * 0.96, r * 1.48],
      ];
      for (let i = 0; i < pairs.length; i++) {
        const [ay, kx, ky, fx, fy] = pairs[i];
        const j = Math.sin(time * 14 + i + phase) * 2.2;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.2, thoraxY + ay);
        ctx.lineTo(kx, thoraxY + ky + j * 0.4);
        ctx.lineTo(fx, thoraxY + fy + j);
        ctx.stroke();
        // Signature white Aedes leg bands!
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([2.5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (style === 'wasp') {
      // 3 pairs of long yellow-and-black dangling wasp legs
      const pairs: Array<[number, number, number, number, number]> = [
        [-r * 0.12, s * r * 0.56, r * 0.05, s * r * 0.44, r * 0.45],
        [r * 0.02, s * r * 0.72, r * 0.34, s * r * 0.58, r * 0.78],
        [r * 0.14, s * r * 0.82, r * 0.64, s * r * 0.66, r * 1.16],
      ];
      for (const [ay, kx, ky, fx, fy] of pairs) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.24, thoraxY + ay);
        ctx.lineTo(kx, thoraxY + ky + wiggle * r);
        ctx.lineTo(fx, thoraxY + fy + wiggle * r);
        ctx.stroke();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    } else if (style === 'armored') {
      // 3 pairs of strong raptorial clawed legs tucked forward/down for charging!
      const pairs: Array<[number, number, number, number, number]> = [
        [-r * 0.18, s * r * 0.78, -r * 0.12, s * r * 0.52, r * 0.34],
        [r * 0.02, s * r * 0.88, r * 0.24, s * r * 0.64, r * 0.68],
        [r * 0.22, s * r * 0.84, r * 0.58, s * r * 0.6, r * 0.96],
      ];
      for (const [ay, kx, ky, fx, fy] of pairs) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.32, thoraxY + ay);
        ctx.lineTo(kx, thoraxY + ky);
        ctx.lineTo(fx, thoraxY + fy);
        ctx.stroke();
        ctx.strokeStyle = '#9F1239';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else {
      // 3 pairs of articulated Diptera housefly legs (coxa -> femur -> tibia -> tarsus)
      const pairs: Array<[number, number, number, number, number]> = [
        [-r * 0.14, s * r * 0.64, -r * 0.06, s * r * 0.48, r * 0.36],
        [r * 0.02, s * r * 0.78, r * 0.26, s * r * 0.62, r * 0.64],
        [r * 0.16, s * r * 0.74, r * 0.56, s * r * 0.54, r * 0.94],
      ];
      for (const [ay, kx, ky, fx, fy] of pairs) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.26, thoraxY + ay);
        ctx.lineTo(kx, thoraxY + ky + wiggle * r);
        ctx.lineTo(fx, thoraxY + fy + wiggle * r);
        ctx.stroke();
      }
    }
  }
}

/**
 * Anatomically grounded multifaceted compound eyes with expressive specular & optional panicked/angry brow.
 */
function drawCompoundEyes(
  ctx: CanvasRenderingContext2D,
  headY: number,
  ex: number,
  erX: number,
  erY: number,
  panicked: boolean,
  angry: boolean,
  baseColor: string,
  highlightColor: string
): void {
  const scale = panicked ? 1.18 : 1.0;
  const rx = erX * scale;
  const ry = erY * scale;

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * ex, headY);
    ctx.rotate(s * 0.18);
    const eGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, 0.8, 0, 0, Math.max(rx, ry) * 1.15);
    eGrad.addColorStop(0, highlightColor);
    eGrad.addColorStop(0.55, baseColor);
    eGrad.addColorStop(1, '#1E1B24');
    ctx.fillStyle = eGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle ommatidia facet cross-hatch highlight + lively eye glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.5, -ry * 0.25);
    ctx.lineTo(rx * 0.5, ry * 0.25);
    ctx.moveTo(-rx * 0.4, ry * 0.35);
    ctx.lineTo(rx * 0.4, -ry * 0.35);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.28, -ry * 0.34, Math.max(1.2, rx * 0.28), Math.max(1, ry * 0.18), -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (angry && !panicked) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-ex - rx * 0.85, headY - ry * 0.95);
    ctx.lineTo(-ex + rx * 0.65, headY - ry * 0.35);
    ctx.moveTo(ex + rx * 0.85, headY - ry * 0.95);
    ctx.lineTo(ex - rx * 0.65, headY - ry * 0.35);
    ctx.stroke();
  }
}

function drawDistinctRegularBug(
  ctx: CanvasRenderingContext2D,
  bug: BugEntity,
  time: number,
  panicked: boolean
): void {
  const r = bug.radius;
  const hit = bug.hitFlash > 0;

  if (bug.kind === 'avispita_caida') {
    // ANATOMICAL PAPER WASP (Hymenoptera: Vespidae — Avispita)
    // 4 translucent smoky wings (fore + hind), 6 jointed yellow-black legs, domed thorax,
    // pinched narrow waist (petiole), 5-segmented pointed gaster with real stinger, elbowed antennae!
    drawBugWings(ctx, r * 0.95, time, bug.phase, 'rgba(254, 243, 199, 0.8)', true, -r * 0.22, true);
    drawHexapodLegs(ctx, r, -r * 0.15, 'wasp', time, bug.phase);

    // Retractable pointed rear stinger
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-2.6, r * 0.94);
    ctx.lineTo(0, r * 1.32);
    ctx.lineTo(2.6, r * 0.94);
    ctx.closePath();
    ctx.fill();

    // Pointed teardrop gaster (abdomen) with clean 5-tergite yellow & black bands
    const gasGrad = ctx.createLinearGradient(-r * 0.55, r * 0.1, r * 0.55, r * 0.95);
    gasGrad.addColorStop(0, hit ? '#FFFFFF' : '#FEF08A');
    gasGrad.addColorStop(0.6, hit ? '#FDE047' : '#FACC15');
    gasGrad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = gasGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.12);
    ctx.bezierCurveTo(-r * 0.64, r * 0.18, -r * 0.62, r * 0.72, 0, r * 1.02);
    ctx.bezierCurveTo(r * 0.62, r * 0.72, r * 0.64, r * 0.18, 0, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!hit) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = INK;
      ctx.fillRect(-r, r * 0.24, r * 2, r * 0.14);
      ctx.fillRect(-r, r * 0.5, r * 2, r * 0.14);
      ctx.fillRect(-r, r * 0.76, r * 2, r * 0.14);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Narrow wasp waist (petiole) linking thorax to gaster!
    ctx.fillStyle = INK;
    ctx.fillRect(-3.2, r * 0.02, 6.4, r * 0.16);

    // Domed muscular black-and-yellow mesothorax
    ctx.fillStyle = hit ? '#FFFFFF' : '#1F2937';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.2, r * 0.5, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!hit) {
      // Yellow pronotum shoulder stripes
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -r * 0.24, r * 0.36, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // Distinct triangular wasp head + mandibles + geniculate (elbowed) antennae
    ctx.fillStyle = hit ? '#FFFFFF' : '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.62);
    ctx.quadraticCurveTo(0, -r * 0.88, r * 0.44, -r * 0.62);
    ctx.lineTo(0, -r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Elbowed (geniculate) wasp antennae
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -r * 0.74);
    ctx.lineTo(-10, -r * 1.06);
    ctx.lineTo(-19, -r * 0.94);
    ctx.moveTo(4, -r * 0.74);
    ctx.lineTo(10, -r * 1.06);
    ctx.lineTo(19, -r * 0.94);
    ctx.stroke();

    drawCompoundEyes(ctx, -r * 0.62, r * 0.3, r * 0.16, r * 0.22, panicked, true, '#27272A', '#71717A');
    return;
  }

  if (bug.kind === 'mosquito_bizarrap') {
    // ANATOMICAL AEDES AEGYPTI TIGER MOSQUITO (Culicidae — Tucumán DJ Mosquito!)
    // Narrow scale-fringed wings, 6 ultra-long white-banded spindly legs, slender banded abdomen,
    // humped dark thorax with signature white Aedes lyre marking + headphones, feathered antennae + needle proboscis!
    drawBugWings(ctx, r * 1.02, time, bug.phase, 'rgba(224, 242, 254, 0.78)', true, -r * 0.28, false);
    drawHexapodLegs(ctx, r, -r * 0.16, 'mosquito', time, bug.phase);

    // Slender elongated 6-segmented white-banded Aedes abdomen
    const abdGrad = ctx.createLinearGradient(-r * 0.25, r * 0.05, r * 0.25, r * 1.08);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#334155');
    abdGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.52, r * 0.28, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!hit) {
      // Signature white Aedes abdominal bands
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      for (const by of [r * 0.28, r * 0.5, r * 0.72]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, by);
        ctx.lineTo(r * 0.22, by);
        ctx.stroke();
      }
    }

    // Humped Culicidae thorax + white lyre mark + studio DJ headphones
    const mGrad = ctx.createRadialGradient(-3, -r * 0.24, 2, 0, -r * 0.18, r * 0.55);
    mGrad.addColorStop(0, hit ? '#FFFFFF' : '#60A5FA');
    mGrad.addColorStop(1, hit ? '#FEF08A' : '#1E3A8A');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.44, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Miniature Aedes white lyre dorsal lines
    if (!hit) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -r * 0.16, r * 0.22, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // Distinct small spherical mosquito head + needle piercing proboscis + feathered antennae!
    ctx.fillStyle = hit ? '#FFFFFF' : '#1E293B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.56, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Long slender piercing stylet proboscis projecting downward/forward
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.34);
    ctx.lineTo(0, r * 0.52);
    ctx.stroke();

    // Plumose (feathered) male mosquito antennae
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 3, -r * 0.72);
      ctx.quadraticCurveTo(s * 11, -r * 1.04, s * 17, -r * 0.92);
      ctx.stroke();
    }

    // Studio headphones + dark producer shades + flat-brim cap
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -r * 0.52, -r * 0.68, 5.5, 11, 2.5);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, r * 0.52 - 5.5, -r * 0.68, 5.5, 11, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#09090B';
    roundRectPath(ctx, -r * 0.34, -r * 0.66, r * 0.31, 6.5, 2);
    ctx.fill();
    roundRectPath(ctx, r * 0.03, -r * 0.66, r * 0.31, 6.5, 2);
    ctx.fill();

    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.7, r * 0.38, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-r * 0.1, -r * 0.76, r * 0.68, 4.2);
    ctx.strokeRect(-r * 0.1, -r * 0.76, r * 0.68, 4.2);
    return;
  }

  if (bug.kind === 'leeroy_mosquins') {
    // ANATOMICAL ROBBER FLY / ARMORED CHARGER (Asilidae — Leeroy Mosquins!)
    // Strong swept wings, 6 muscular raptorial legs, tapered armored segmented abdomen,
    // broad domed crimson thorax, huge head with compound eyes & fluttering golden battle headband!
    drawBugWings(ctx, r * 1.06, time, bug.phase, 'rgba(254, 226, 226, 0.85)', false, -r * 0.22, false);
    drawHexapodLegs(ctx, r, -r * 0.08, 'armored', time, bug.phase);

    // Streaming golden headband tails behind head
    const wave = Math.sin(time * 24 + bug.phase) * 5;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.52, -r * 0.58);
    ctx.quadraticCurveTo(r * 1.12, -r * 0.74 + wave, r * 1.48, -r * 0.42 - wave * 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Tapered segmented crimson-bronze robber-fly abdomen
    const abdGrad = ctx.createLinearGradient(0, r * 0.05, 0, r * 1.02);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#E11D48');
    abdGrad.addColorStop(1, '#4C0519');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * 0.05);
    ctx.bezierCurveTo(-r * 0.54, r * 0.55, -r * 0.3, r * 0.92, 0, r * 1.04);
    ctx.bezierCurveTo(r * 0.3, r * 0.92, r * 0.54, r * 0.55, r * 0.48, r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Abdominal chitin segment plates
    ctx.strokeStyle = 'rgba(26, 27, 30, 0.55)';
    ctx.lineWidth = 1.6;
    for (const sy of [r * 0.32, r * 0.56, r * 0.78]) {
      const hw = r * (0.44 - (sy / r) * 0.26);
      ctx.beginPath();
      ctx.moveTo(-hw, sy);
      ctx.quadraticCurveTo(0, sy + 3, hw, sy);
      ctx.stroke();
    }

    // Muscular domed crimson thorax (mesothorax)
    const cGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.22, 2, 0, -r * 0.14, r * 0.75);
    cGrad.addColorStop(0, hit ? '#FFFFFF' : '#FF758F');
    cGrad.addColorStop(0.55, hit ? '#FEF08A' : '#E11D48');
    cGrad.addColorStop(1, '#881337');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.14, r * 0.66, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Broad armored head + golden battle headband + robber-fly compound eyes + mandibles!
    ctx.fillStyle = hit ? '#FFFFFF' : '#BE123C';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.56, r * 0.56, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-r * 0.54, -r * 0.74, r * 1.08, 5.5);
    ctx.strokeRect(-r * 0.54, -r * 0.74, r * 1.08, 5.5);

    drawCompoundEyes(ctx, -r * 0.54, r * 0.34, r * 0.22, r * 0.24, panicked, true, '#B91C1C', '#FCA5A5');

    // Fierce robber-fly mandibular proboscis / gritted battle jaw
    ctx.fillStyle = '#FDF6E3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -r * 0.22, -r * 0.32, r * 0.44, r * 0.18, 2.5);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (bug.kind === 'nyan_fly') {
    // ANATOMICAL HOVERFLY (Syrphidae) CARRYING ICONIC STRAWBERRY BISCUIT CARAPACE!
    drawBugWings(ctx, r * 0.98, time, bug.phase, 'rgba(253, 242, 248, 0.9)', false, -r * 0.25, false);
    drawHexapodLegs(ctx, r * 0.9, -r * 0.08, 'fly', time, bug.phase);

    // Hoverfly abdomen disguised as a crisp frosted strawberry Pop-Tart carapace
    ctx.fillStyle = hit ? '#FFFFFF' : '#F6C270';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    roundRectPath(ctx, -r * 0.72, -r * 0.14, r * 1.44, r * 1.08, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hit ? '#FEF08A' : '#F472B6';
    roundRectPath(ctx, -r * 0.54, 0, r * 1.08, r * 0.78, 4.5);
    ctx.fill();
    if (!hit) {
      for (const [sx, sy, col] of [
        [-r * 0.3, r * 0.2, '#FFE066'],
        [r * 0.3, r * 0.24, '#38BDF8'],
        [-r * 0.24, r * 0.56, '#86EFAC'],
        [r * 0.28, r * 0.52, '#FFFFFF'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distinct hoverfly thorax & head with huge compound eyes + short antennae
    ctx.fillStyle = hit ? '#FFFFFF' : '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.26, r * 0.48, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -r * 0.58, r * 0.44, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCompoundEyes(ctx, -r * 0.58, r * 0.26, r * 0.2, r * 0.22, panicked, false, '#9D174D', '#F9A8D4');
    return;
  }

  // DEFAULT: mosca_comun — ANATOMICAL HOUSEFLY / BLOWFLY (Diptera: Musca domestica / Calliphora)
  // 1 pair of veined translucent wings + tiny yellow clubbed halteres (balancines!),
  // 6 jointed legs attached strictly to thorax, 4-striped gray thorax, iridescent segmented blue-green abdomen,
  // distinct head with huge burgundy compound eyes, short aristate antennae & sponging proboscis!
  drawBugWings(ctx, r * 1.05, time, bug.phase, 'rgba(240, 249, 255, 0.86)', false, -r * 0.2, false);
  drawHexapodLegs(ctx, r, -r * 0.14, 'fly', time, bug.phase);

  // Tiny club-shaped Diptera halteres (balancines) right behind wing base!
  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.36, -r * 0.02);
    ctx.lineTo(s * r * 0.56, r * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * r * 0.58, r * 0.09, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 1. Segmented iridescent metallic teal-blue Diptera abdomen (opisthosoma)
  const abdGrad = ctx.createRadialGradient(-r * 0.2, r * 0.32, 2, 0, r * 0.44, r * 0.72);
  abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#5EEAD4');
  abdGrad.addColorStop(0.45, hit ? '#FEF08A' : '#1E5B63');
  abdGrad.addColorStop(0.85, '#1E293B');
  abdGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = abdGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.58, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!hit) {
    // Crisp abdominal tergite segment lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.32);
    ctx.quadraticCurveTo(0, r * 0.42, r * 0.5, r * 0.32);
    ctx.moveTo(-r * 0.44, r * 0.58);
    ctx.quadraticCurveTo(0, r * 0.68, r * 0.44, r * 0.58);
    ctx.stroke();
    // Specular metallic sheen on abdomen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, r * 0.22, r * 0.2, r * 0.1, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Domed gray-slate mesothorax with classic Musca domestica 4 longitudinal dorsal stripes!
  const thxGrad = ctx.createRadialGradient(-r * 0.18, -r * 0.26, 2, 0, -r * 0.16, r * 0.6);
  thxGrad.addColorStop(0, hit ? '#FFFFFF' : '#94A3B8');
  thxGrad.addColorStop(0.55, hit ? '#FEF08A' : '#475569');
  thxGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = thxGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.16, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!hit) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 1.6;
    for (const sx of [-r * 0.24, -r * 0.08, r * 0.08, r * 0.24]) {
      ctx.beginPath();
      ctx.moveTo(sx, -r * 0.44);
      ctx.lineTo(sx, r * 0.1);
      ctx.stroke();
    }
  }

  // 3. Distinct hemispherical head + huge burgundy-red compound eyes + short aristate antennae + sponging labellum!
  ctx.fillStyle = hit ? '#FFFFFF' : '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.56, r * 0.46, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Short aristate Diptera antennae
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-r * 0.08, -r * 0.78);
  ctx.lineTo(-r * 0.22, -r * 0.98);
  ctx.moveTo(r * 0.08, -r * 0.78);
  ctx.lineTo(r * 0.22, -r * 0.98);
  ctx.stroke();

  // Huge red-burgundy multifaceted compound eyes occupying most of the head!
  drawCompoundEyes(ctx, -r * 0.56, r * 0.25, r * 0.22, r * 0.26, panicked, false, '#9F1239', '#FB7185');

  // Sponging mouthpart labellum (probóscide esponjosa) tucked below head
  ctx.fillStyle = panicked ? '#F25F5C' : '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.28, r * 0.12, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawUniqueBoss(
  ctx: CanvasRenderingContext2D,
  bug: BugEntity,
  time: number,
  panicked: boolean,
  vpScale: number
): void {
  const r = bug.radius;
  const hit = bug.hitFlash > 0;

  if (bug.kind === 'mini_moscon_polen') {
    // SPRING MINI-BOSS: "Moscón del Polen" — Plump fuzzy emerald-gold blowfly dusted with golden pollen!
    drawBugWings(ctx, r * 1.15, time, bug.phase, 'rgba(254, 249, 195, 0.88)', false, -r * 0.2, false);
    drawHexapodLegs(ctx, r * 0.95, -r * 0.08, 'fly', time, bug.phase);

    // Golden pollen halo dots trailing on abdomen
    const abdGrad = ctx.createRadialGradient(-4, r * 0.2, 2, 0, r * 0.34, r * 0.78);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#FEF08A');
    abdGrad.addColorStop(0.55, hit ? '#FDE047' : '#CA8A04');
    abdGrad.addColorStop(1, '#713F12');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.36, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fuzzy pollen clumps on thorax & abdomen
    ctx.fillStyle = '#FDE047';
    for (const [px, py, pr] of [
      [-r * 0.38, r * 0.28, 4.2],
      [r * 0.36, r * 0.32, 3.8],
      [0, r * 0.58, 4.4],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iridescent spring-emerald thorax
    const thGrad = ctx.createRadialGradient(-3, -r * 0.2, 2, 0, -r * 0.16, r * 0.6);
    thGrad.addColorStop(0, hit ? '#FFFFFF' : '#86EFAC');
    thGrad.addColorStop(0.6, '#15803D');
    thGrad.addColorStop(1, '#14532D');
    ctx.fillStyle = thGrad;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.56, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head + bright orange-amber compound eyes + mini spring flower crest
    ctx.fillStyle = '#14532D';
    ctx.beginPath();
    ctx.arc(0, -r * 0.54, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCompoundEyes(ctx, -r * 0.56, r * 0.25, r * 0.19, r * 0.23, panicked, true, '#B45309', '#FDE047');

    // Mini pink lapacho petal crest on top of head
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(-6, -r * 0.94, 5.2, 0, Math.PI * 2);
    ctx.arc(6, -r * 0.94, 5.2, 0, Math.PI * 2);
    ctx.arc(0, -r * 1.04, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -r * 0.95, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (bug.kind === 'mini_avispa_siesta') {
    // SUMMER MINI-BOSS: "Avispa de la Siesta" — Sleek fierce amber-striped summer wasp with 4 wings!
    drawBugWings(ctx, r * 1.15, time, bug.phase, 'rgba(254, 215, 170, 0.88)', true, -r * 0.2, true);
    drawHexapodLegs(ctx, r * 0.98, -r * 0.14, 'wasp', time, bug.phase);

    // Rear stinger
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-3.2, r * 0.88);
    ctx.lineTo(0, r * 1.26);
    ctx.lineTo(3.2, r * 0.88);
    ctx.closePath();
    ctx.fill();

    // Striped amber-orange pointed gaster
    const gasGrad = ctx.createLinearGradient(-r * 0.5, 0, r * 0.5, r);
    gasGrad.addColorStop(0, hit ? '#FFFFFF' : '#FDE047');
    gasGrad.addColorStop(0.5, '#F97316');
    gasGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = gasGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.08);
    ctx.bezierCurveTo(-r * 0.66, r * 0.2, -r * 0.6, r * 0.72, 0, r * 0.96);
    ctx.bezierCurveTo(r * 0.6, r * 0.72, r * 0.66, r * 0.2, 0, r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!hit) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = INK;
      ctx.fillRect(-r, r * 0.26, r * 2, r * 0.14);
      ctx.fillRect(-r, r * 0.54, r * 2, r * 0.14);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Muscular dark thorax + terracotta shoulders
    ctx.fillStyle = hit ? '#FFFFFF' : '#27272A';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.2, r * 0.54, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Triangular wasp head + red siesta headband
    ctx.fillStyle = hit ? '#FFFFFF' : '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.62);
    ctx.quadraticCurveTo(0, -r * 0.92, r * 0.46, -r * 0.62);
    ctx.lineTo(0, -r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    roundRectPath(ctx, -r * 0.44, -r * 0.82, r * 0.88, 7, 3);
    ctx.fill();
    ctx.stroke();

    drawCompoundEyes(ctx, -r * 0.6, r * 0.28, r * 0.17, r * 0.21, panicked, true, '#7C2D12', '#FDBA74');
    return;
  }

  if (bug.kind === 'mini_polilla_sustrato') {
    // AUTUMN MINI-BOSS: "Polilla del Sustrato" — Velvety violet-ochre moth with scalloped eyespot wings!
    const wingFlap = Math.sin(time * 24 + bug.phase) * 0.28;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.2, -r * 0.12);
      ctx.rotate(side * (0.18 - wingFlap));
      const wGrad = ctx.createLinearGradient(0, -r * 0.6, side * r * 1.45, r * 0.6);
      wGrad.addColorStop(0, hit ? '#FFFFFF' : '#7E22CE');
      wGrad.addColorStop(0.55, '#B45309');
      wGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.2);
      ctx.bezierCurveTo(side * r * 0.8, -r * 0.95, side * r * 1.55, -r * 0.45, side * r * 1.38, r * 0.15);
      ctx.bezierCurveTo(side * r * 1.2, r * 0.72, side * r * 0.45, r * 0.78, 0, r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iconic moth eyespot pattern
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(side * r * 0.86, -r * 0.08, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4C1D95';
      ctx.beginPath();
      ctx.arc(side * r * 0.86, -r * 0.08, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Velvety fuzzy moth body
    const bodyGrad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.85);
    bodyGrad.addColorStop(0, hit ? '#FFFFFF' : '#581C87');
    bodyGrad.addColorStop(0.5, '#7E22CE');
    bodyGrad.addColorStop(1, '#3B0764');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.12, r * 0.42, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Feathered comb-like moth antennae
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -r * 0.56);
    ctx.quadraticCurveTo(-18, -r * 1.04, -24, -r * 0.9);
    ctx.moveTo(5, -r * 0.56);
    ctx.quadraticCurveTo(18, -r * 1.04, 24, -r * 0.9);
    ctx.stroke();

    drawCompoundEyes(ctx, -r * 0.44, r * 0.22, r * 0.16, r * 0.18, panicked, false, '#D97706', '#FEF08A');
    return;
  }

  if (bug.kind === 'mini_tabanito_escarcha') {
    // WINTER MINI-BOSS: "Tabanito de la Escarcha" — Icy cobalt-silver frosted horsefly!
    drawBugWings(ctx, r * 1.15, time, bug.phase, 'rgba(186, 230, 253, 0.88)', false, -r * 0.18, false);
    drawHexapodLegs(ctx, r * 0.95, -r * 0.1, 'armored', time, bug.phase);

    // Frosted triangular horsefly abdomen
    const abdGrad = ctx.createLinearGradient(0, 0, 0, r * 0.95);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#7DD3FC');
    abdGrad.addColorStop(0.55, '#0284C7');
    abdGrad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, 0);
    ctx.bezierCurveTo(-r * 0.65, r * 0.52, -r * 0.34, r * 0.85, 0, r * 0.98);
    ctx.bezierCurveTo(r * 0.34, r * 0.85, r * 0.65, r * 0.52, r * 0.68, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Silver-blue armored thorax
    ctx.fillStyle = hit ? '#FFFFFF' : '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.68, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crystalline frost crown
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(-16, -r * 0.72);
    ctx.lineTo(-10, -r * 1.18);
    ctx.lineTo(-2, -r * 0.84);
    ctx.lineTo(0, -r * 1.28);
    ctx.lineTo(2, -r * 0.84);
    ctx.lineTo(10, -r * 1.18);
    ctx.lineTo(16, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide head + shimmering cyan frost compound eyes
    ctx.fillStyle = '#0C4A6E';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.52, r * 0.64, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCompoundEyes(ctx, -r * 0.52, r * 0.3, r * 0.24, r * 0.2, panicked, true, '#0369A1', '#BAE6FD');
    return;
  }

  if (bug.kind === 'boss_mosquito_feo') {
    // SPRING BOSS: "Mosquito Feo" — Anatomically grounded giant rockstar Culicidae mosquito!
    drawBugWings(ctx, r * 1.18, time, bug.phase, 'rgba(233, 213, 255, 0.85)', true, -r * 0.26, false);
    drawHexapodLegs(ctx, r * 1.05, -r * 0.14, 'mosquito', time, bug.phase);

    // Long curved segmented purple-banded mosquito abdomen
    const abdGrad = ctx.createLinearGradient(0, 0, 0, r * 1.18);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#9333EA');
    abdGrad.addColorStop(1, '#3B0764');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.52, r * 0.4, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!hit) {
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 2.6;
      for (const by of [r * 0.24, r * 0.5, r * 0.76]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.32, by);
        ctx.lineTo(r * 0.32, by);
        ctx.stroke();
      }
    }

    // Humped purple-teal boss thorax
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.22, 4, 0, -r * 0.16, r * 0.75);
    g.addColorStop(0, hit ? '#FFFFFF' : '#C084FC');
    g.addColorStop(0.55, hit ? '#FEF08A' : '#7E22CE');
    g.addColorStop(1, '#3B0764');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.62, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Distinct mosquito head + dramatic striped needle proboscis + plumose feathered antennae!
    ctx.fillStyle = hit ? '#FFFFFF' : '#581C87';
    ctx.beginPath();
    ctx.arc(0, -r * 0.6, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Giant striped piercing proboscis projecting downward from mouthparts
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-5.5, -r * 0.28);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(5.5, -r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spiky teal rockstar pompadour crest + feathered mosquito antennae
    ctx.fillStyle = '#2DD4BF';
    ctx.beginPath();
    ctx.moveTo(-18, -r * 0.92);
    ctx.lineTo(-26, -r * 1.42);
    ctx.lineTo(-6, -r * 1.12);
    ctx.lineTo(6, -r * 1.54);
    ctx.lineTo(14, -r * 1.08);
    ctx.lineTo(26, -r * 1.32);
    ctx.lineTo(18, -r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Quirky crooked rockstar sunglasses over mosquito head
    ctx.save();
    ctx.translate(0, -r * 0.62);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#EC4899';
    roundRectPath(ctx, -r * 0.56, -9, r * 0.48, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    roundRectPath(ctx, r * 0.08, -7, r * 0.48, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, -1);
    ctx.lineTo(r * 0.08, 0);
    ctx.stroke();
    ctx.restore();
  } else if (bug.kind === 'boss_tabano_45') {
    // SUMMER BOSS: "El Tábano de los 45 °C" — Anatomically grounded giant Tabanus horsefly!
    // Pulsing 45°C solar heat aura
    ctx.save();
    const heatPulse = 1 + Math.sin(time * 9) * 0.08;
    const heatGrad = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.65 * heatPulse);
    heatGrad.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
    heatGrad.addColorStop(0.65, 'rgba(239, 68, 68, 0.22)');
    heatGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = heatGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65 * heatPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawBugWings(ctx, r * 1.2, time, bug.phase, 'rgba(254, 215, 170, 0.88)', false, -r * 0.18, false);
    drawHexapodLegs(ctx, r * 0.98, -r * 0.12, 'armored', time, bug.phase);

    // Broad flattened triangular segmented Tabanidae horsefly abdomen with "45°C" dorsal marking
    const abdGrad = ctx.createLinearGradient(0, 0, 0, r * 1.05);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#F97316');
    abdGrad.addColorStop(0.55, '#DC2626');
    abdGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.76, r * 0.02);
    ctx.bezierCurveTo(-r * 0.78, r * 0.56, -r * 0.4, r * 0.92, 0, r * 1.06);
    ctx.bezierCurveTo(r * 0.4, r * 0.92, r * 0.78, r * 0.56, r * 0.76, r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp horsefly abdominal segment chevrons
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
    ctx.lineWidth = 2;
    for (const sy of [r * 0.24, r * 0.52, r * 0.76]) {
      const hw = r * (0.64 - (sy / r) * 0.36);
      ctx.beginPath();
      ctx.moveTo(-hw, sy);
      ctx.lineTo(0, sy + 7);
      ctx.lineTo(hw, sy);
      ctx.stroke();
    }

    // Robust striped horsefly thorax
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.22, 4, 0, -r * 0.16, r * 0.88);
    g.addColorStop(0, hit ? '#FFFFFF' : '#FDE047');
    g.addColorStop(0.5, hit ? '#FEF08A' : '#F97316');
    g.addColorStop(1, '#991B1B');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.78, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wide Tabanidae head dominated by massive horizontally-banded iridescent compound eyes + gold aviator frames!
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.56, r * 0.76, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Solar flame crown crest
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-22, -r * 0.84);
    ctx.lineTo(-14, -r * 1.28);
    ctx.lineTo(-4, -r * 0.96);
    ctx.lineTo(0, -r * 1.4);
    ctx.lineTo(4, -r * 0.96);
    ctx.lineTo(14, -r * 1.28);
    ctx.lineTo(22, -r * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giant horsefly horizontally-striped iridescent green-gold eyes framed like aviator shades!
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#064E3B';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(s * r * 0.36, -r * 0.56, r * 0.34, r * 0.26, s * -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Signature Tabanus horizontal iridescent green/orange optical bands!
      ctx.fillStyle = '#34D399';
      ctx.fillRect(s * r * 0.36 - r * 0.24, -r * 0.62, r * 0.48, 3.2);
      ctx.fillStyle = '#FB923C';
      ctx.fillRect(s * r * 0.36 - r * 0.22, -r * 0.52, r * 0.44, 3.2);
    }

    // "45°C" badge on thorax/abdomen
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.font = `800 14px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeText('45°C', 0, r * 0.48);
    ctx.fillText('45°C', 0, r * 0.48);
  } else if (bug.kind === 'boss_audrina') {
    // AUTUMN BOSS: "Audrina: ¡Alimentame!" — Anatomically grounded monstrous Dionaea × Nepenthes botanical pod!
    // Coiled climbing woody vine stalk with clasping tendrils beneath calyx
    const vineWag = Math.sin(time * 5) * 7;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.6);
    ctx.quadraticCurveTo(vineWag, r * 1.05, -vineWag * 0.7, r * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Pointed veined botanical calyx sepals radiating around pod base
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.sin(time * 3 + i) * 0.08;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = i % 2 === 0 ? '#4ADE80' : '#16A34A';
      ctx.beginPath();
      ctx.moveTo(r * 0.55, 0);
      ctx.bezierCurveTo(r * 0.88, -r * 0.26, r * 1.18, -r * 0.16, r * 1.35, 0);
      ctx.bezierCurveTo(r * 1.18, r * 0.16, r * 0.88, r * 0.26, r * 0.55, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ribbed spotted botanical pod bulb (bilobed giant carnivorous head)
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 5, 0, 0, r * 1.15);
    g.addColorStop(0, hit ? '#FFFFFF' : '#86EFAC');
    g.addColorStop(0.58, hit ? '#FEF08A' : '#22C55E');
    g.addColorStop(1, '#14532D');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.06, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Organic leaf-rib venation across outer green pod
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.42)';
    ctx.lineWidth = 2;
    for (const rx of [-r * 0.45, 0, r * 0.45]) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.6, -r * 0.82);
      ctx.quadraticCurveTo(rx * 1.1, 0, rx * 0.55, r * 0.82);
      ctx.stroke();
    }

    // Chomp mouth with botanical rolled crimson peristome lips & curling Dionaea cilia teeth!
    const chomp = 0.72 + Math.abs(Math.sin(time * 6)) * 0.35;
    ctx.fillStyle = '#881337';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.76, r * 0.44 * chomp, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rolled lip rim
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.76, r * 0.44 * chomp, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Slender curving botanical cilia-fangs along upper & lower jaw margins
    ctx.fillStyle = '#DCFCE7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      const tx = i * 9;
      ctx.beginPath();
      ctx.moveTo(tx - 3.2, r * 0.16 - r * 0.36 * chomp);
      ctx.lineTo(tx, r * 0.16 - r * 0.1 * chomp);
      ctx.lineTo(tx + 3.2, r * 0.16 - r * 0.36 * chomp);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawCompoundEyes(ctx, -r * 0.36, r * 0.34, r * 0.2, r * 0.22, panicked, true, '#CA8A04', '#FEF08A');
  } else {
    // WINTER FINAL BOSS: "Moscalero Moscalá" — Anatomically grounded Supreme Imperial Goliath Blowfly!
    // Billowing royal crimson mantle draped cleanly from thoracic pronotum
    const capeWave = Math.sin(time * 7) * 8;
    ctx.fillStyle = '#BE123C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.3);
    ctx.quadraticCurveTo(-r * 1.45, r * 0.45, -r * 1.25 + capeWave, r * 1.25);
    ctx.quadraticCurveTo(0, r * 1.05, r * 1.25 - capeWave, r * 1.25);
    ctx.quadraticCurveTo(r * 1.45, r * 0.45, r * 0.65, -r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Orbiting royal golden energy ring
    ctx.save();
    ctx.rotate(time * 1.8);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawBugWings(ctx, r * 1.25, time, bug.phase, 'rgba(253, 230, 138, 0.86)', false, -r * 0.22, true);
    drawHexapodLegs(ctx, r * 1.04, -r * 0.1, 'armored', time, bug.phase);

    // 1. Royal segmented iridescent obsidian-violet abdomen
    const abdGrad = ctx.createRadialGradient(-r * 0.15, r * 0.35, 3, 0, r * 0.45, r * 0.85);
    abdGrad.addColorStop(0, hit ? '#FFFFFF' : '#9333EA');
    abdGrad.addColorStop(0.55, '#3B0764');
    abdGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = abdGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.44, r * 0.72, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden abdominal tergite trim bands
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.5, r * 0.58, r * 0.34);
    ctx.moveTo(-r * 0.48, r * 0.64);
    ctx.quadraticCurveTo(0, r * 0.78, r * 0.48, r * 0.64);
    ctx.stroke();

    // 2. Royal armored obsidian-violet thorax with golden dorsal stripes
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.22, 4, 0, -r * 0.16, r * 0.8);
    g.addColorStop(0, hit ? '#FFFFFF' : '#A855F7');
    g.addColorStop(0.55, hit ? '#FEF08A' : '#4C1D95');
    g.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.72, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Distinct sovereign head + giant golden-rimmed compound eyes + Imperial Crown!
    ctx.fillStyle = '#3B0764';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.58, r * 0.58, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCompoundEyes(ctx, -r * 0.58, r * 0.32, r * 0.24, r * 0.26, panicked, true, '#B45309', '#FEF08A');

    // Jeweled Imperial Crown seated cleanly on head
    const crownGrad = ctx.createLinearGradient(0, -r - 26, 0, -r * 0.82);
    crownGrad.addColorStop(0, '#FEF08A');
    crownGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = crownGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-24, -r * 0.82);
    ctx.lineTo(-19, -r - 22);
    ctx.lineTo(-7, -r * 0.94);
    ctx.lineTo(0, -r - 30);
    ctx.lineTo(7, -r * 0.94);
    ctx.lineTo(19, -r - 22);
    ctx.lineTo(24, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -r * 1.02, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Shared clean Boss HP Bar floating above head/crown
  const barY = -r - (bug.kind === 'boss_moscalero' ? 46 : 40);
  const ratio = Math.max(0, bug.hp / Math.max(1, bug.maxHp));
  ctx.fillStyle = INK;
  roundRectPath(ctx, -46, barY, 92, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#F25F5C';
  roundRectPath(ctx, -44, barY + 2, 88 * ratio, 8, 4);
  ctx.fill();

  if (bug.bossName) {
    const fpx = readableFontPx(12, vpScale, 10.5);
    ctx.font = `800 ${fpx}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = INK;
    ctx.strokeText(bug.bossName, 0, barY - 7);
    ctx.fillStyle = '#FFE066';
    ctx.fillText(bug.bossName, 0, barY - 7);
  }
}

export function drawSlingshotAim(
  ctx: CanvasRenderingContext2D,
  sling: SlingshotState,
  time: number,
  pitchers?: SarraceniaPitcher[],
  windAccelX = 0
): void {
  const { vx, vy, speed } = computeSlingshotVelocity(
    sling.startX,
    sling.startY,
    sling.currX,
    sling.currY,
    sling.powerMult
  );

  const prediction =
    pitchers && pitchers.length > 0
      ? predictSlingshotPitcherHit(
          sling.startX,
          sling.startY,
          sling.currX,
          sling.currY,
          sling.powerMult,
          pitchers,
          19,
          windAccelX
        )
      : { hitPitcherId: null, hitX: 0, hitY: 0, hitT: 0 };
  const locked = prediction.hitPitcherId !== null;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sling.startX, sling.startY);
  ctx.lineTo(sling.currX, sling.currY);
  ctx.stroke();

  ctx.strokeStyle = locked ? '#4ADE80' : speed > 500 ? '#F97316' : '#FFE066';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  ctx.fillStyle = locked ? '#4ADE80' : '#FFE066';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sling.currX, sling.currY, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  let lastX = sling.startX;
  let lastY = sling.startY;
  const maxStepTime = locked ? Math.max(0.2, prediction.hitT) : 0.78;
  const dotCount = 12;
  for (let i = 1; i <= dotCount; i++) {
    const t = (i / dotCount) * maxStepTime;
    const px = sling.startX + vx * t + 0.5 * windAccelX * t * t;
    const py = sling.startY + vy * t + 0.5 * SLINGSHOT_GRAVITY * t * t;
    lastX = px;
    lastY = py;
    const alpha = Math.max(0.28, 1 - (i / dotCount) * 0.65);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = locked
      ? i % 2 === 0
        ? '#4ADE80'
        : '#FFE066'
      : i % 2 === 0
        ? '#FFE066'
        : '#FDF6E3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3.2, 7.4 - i * 0.32), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (locked) {
    const lockR = 16 + Math.sin(time * 22) * 3.5;
    ctx.strokeStyle = '#4ADE80';
    ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(prediction.hitX, prediction.hitY, lockR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp diegetic ¡GOL! callout above locked Sarracenia pitcher mouth
    const targetPitcher = pitchers?.find((p) => p.id === prediction.hitPitcherId);
    const labelX = targetPitcher ? targetPitcher.x : prediction.hitX;
    const labelY = (targetPitcher ? targetPitcher.y - 68 : prediction.hitY - 34) + Math.sin(time * 18) * 3;
    ctx.font = `900 18px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeText('¡GOL! +25%', labelX, labelY);
    ctx.fillStyle = '#4ADE80';
    ctx.fillText('¡GOL! +25%', labelX, labelY);
  } else {
    const r = 10 + Math.sin(time * 16) * 2;
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(lastX, lastY, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawImpactRings(ctx: CanvasRenderingContext2D, rings: ImpactRing[]): void {
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    if (!ring.active || ring.delay > 0) continue;
    const progress = 1 - ring.life / ring.maxLife;
    const alpha = Math.max(0, 1 - progress);
    const easeOut = 1 - (1 - progress) * (1 - progress);
    const r = ring.radius + (ring.maxRadius - ring.radius) * easeOut;
    ctx.save();
    // Subtle dark-ink contrast backing so rings read sharply on sunlit skies
    ctx.globalAlpha = alpha * 0.32;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(3, (ring.lineWidth + 4.5) * alpha);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Soft luminous outer rim halo
    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.2, (ring.lineWidth + 2.4) * alpha);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Primary crisp colored shockwave ring
    ctx.globalAlpha = alpha * 0.96;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = Math.max(1.8, ring.lineWidth * alpha);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.active || p.delay > 0) continue;
    const t = Math.max(0, p.life / p.maxLife);
    const alpha = Math.min(1, t * 1.25);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'ring_flash') {
      // Snappy epicenter capture starburst flash (expands rapidly then vanishes cleanly)
      const expand = 1.5 - t * 0.65;
      const r = p.size * expand;
      ctx.globalAlpha = Math.min(1, t * 1.2);
      const rad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.35);
      rad.addColorStop(0, '#FFFFFF');
      rad.addColorStop(0.42, p.color);
      rad.addColorStop(0.78, p.secondaryColor);
      rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 8-point comic impact starburst core with clean ink + botanical accent rim
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      drawStarPath(ctx, 0, 0, 8, r * 1.0, r * 0.36);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = p.secondaryColor;
      ctx.lineWidth = 1.4;
      drawStarPath(ctx, 0, 0, 8, r * 0.72, r * 0.25);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    const sz = p.size * (0.35 + 0.65 * t);
    ctx.globalAlpha = alpha;

    // Subtle crisp bloom halo behind luminous capture particles
    if (p.glow && sz > 2.2) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 1.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = p.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;

    if (p.shape === 'star') {
      drawStarPath(ctx, 0, 0, 4, sz * 1.45, sz * 0.52);
      ctx.fill();
      ctx.stroke();
      // Crisp bright inner pinpoint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'spark') {
      // Velocity-streaked tapered energy diamond spark
      const speedStretch = Math.min(2.6, 1.35 + Math.hypot(p.vx, p.vy) / 220);
      ctx.beginPath();
      ctx.moveTo(sz * speedStretch, 0);
      ctx.lineTo(0, -sz * 0.42);
      ctx.lineTo(-sz * speedStretch * 0.9, 0);
      ctx.lineTo(0, sz * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.shape === 'nectar') {
      // Glossy botanical nectar / digestive dew globule stretched along its flight arc
      const stretch = Math.min(1.85, 1.05 + Math.hypot(p.vx, p.vy) / 300);
      ctx.beginPath();
      ctx.moveTo(sz * stretch * 1.1, 0);
      ctx.bezierCurveTo(sz * 0.5, -sz * 0.85, -sz * stretch, -sz * 0.72, -sz * stretch * 1.15, 0);
      ctx.bezierCurveTo(-sz * stretch, sz * 0.72, sz * 0.5, sz * 0.85, sz * stretch * 1.1, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Specular highlight bead on nectar droplet
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.beginPath();
      ctx.ellipse(sz * 0.15, -sz * 0.22, sz * 0.42, sz * 0.18, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'leaf') {
      // Fluttering botanical leaf / flower petal shard with central midrib vein
      ctx.beginPath();
      ctx.moveTo(-sz * 1.35, 0);
      ctx.quadraticCurveTo(0, -sz * 0.92, sz * 1.35, 0);
      ctx.quadraticCurveTo(0, sz * 0.92, -sz * 1.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = p.secondaryColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.9, 0);
      ctx.lineTo(sz * 0.9, 0);
      ctx.stroke();
    } else if (p.shape === 'wing_fleck') {
      // Translucent iridescent insect wing shimmer shard
      ctx.strokeStyle = 'rgba(26, 27, 30, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 1.3, sz * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.85, 0);
      ctx.lineTo(sz * 0.85, -sz * 0.12);
      ctx.stroke();
    } else if (p.shape === 'droplet') {
      ctx.beginPath();
      ctx.moveTo(0, -sz * 1.3);
      ctx.quadraticCurveTo(sz, sz * 0.4, 0, sz);
      ctx.quadraticCurveTo(-sz, sz * 0.4, 0, -sz * 1.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, sz, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export function drawMicrogameStage(
  ctx: CanvasRenderingContext2D,
  mg: MicrogameRuntime,
  time: number
): void {
  ctx.save();
  const cardGrad = ctx.createLinearGradient(0, 40, 0, WORLD_H - 40);
  cardGrad.addColorStop(0, '#FFFDF7');
  cardGrad.addColorStop(1, '#F6ECD4');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  roundRectPath(ctx, 40, 40, WORLD_W - 80, WORLD_H - 80, 24);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, 43, 43, WORLD_W - 86, WORLD_H - 86, 21);
  ctx.clip();

  // Subtle decorative greenhouse sunburst watermark inside card
  ctx.fillStyle = 'rgba(244, 185, 66, 0.08)';
  ctx.beginPath();
  ctx.arc(WORLD_W / 2, WORLD_H * 0.56, 240, 0, Math.PI * 2);
  ctx.fill();

  // Countdown bar across top
  const pct = Math.max(0, mg.timeLeft / mg.duration);
  ctx.fillStyle = '#E5D7B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, 72, 66, WORLD_W - 144, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pct > 0.35 ? '#48C774' : '#F25F5C';
  roundRectPath(ctx, 72, 66, Math.max(12, (WORLD_W - 144) * pct), 18, 9);
  ctx.fill();

  // Title + instruction
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4A2545';
  ctx.font = `800 32px ${DISPLAY_FONT}`;
  ctx.fillText(mg.title, WORLD_W / 2, 122);
  ctx.fillStyle = '#3A3A40';
  ctx.font = `700 17px ${BODY_FONT}`;
  ctx.fillText(mg.instruction, WORLD_W / 2, 152);

  if (mg.id === 'balde_destilada') {
    // Cozy rainclouds along upper inner stage
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(170 + i * 220, 178, 36, 0, Math.PI * 2);
      ctx.arc(205 + i * 220, 174, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const item of mg.items) {
      if (item.hit) continue;
      ctx.save();
      ctx.translate(item.x, item.y);
      const dg = ctx.createRadialGradient(-4, 0, 2, 0, 3, item.r + 6);
      if (item.good) {
        dg.addColorStop(0, '#E0F2FE');
        dg.addColorStop(0.55, '#38BDF8');
        dg.addColorStop(1, '#0284C7');
      } else {
        dg.addColorStop(0, '#D9F99D');
        dg.addColorStop(0.55, '#7A8B52');
        dg.addColorStop(1, '#4D5B30');
      }
      ctx.fillStyle = dg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -item.r - 5);
      ctx.bezierCurveTo(item.r + 3, 0, item.r, item.r + 3, 0, item.r + 3);
      ctx.bezierCurveTo(-item.r, item.r + 3, -item.r - 3, 0, 0, -item.r - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.ellipse(-5, 0, 3, 5.5, -0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FDF6E3';
      ctx.font = `800 12px ${DISPLAY_FONT}`;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeText(item.good ? 'H2O' : '✕', 0, 6);
      ctx.fillText(item.good ? 'H2O' : '✕', 0, 6);
      ctx.restore();
    }

    // Illustrated trapezoidal nursery bucket with arched wire handle & sloshing water!
    const bx = mg.playerX;
    const by = mg.playerY;
    ctx.save();
    ctx.translate(bx, by);

    // Wire handle arch
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -24, 52, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Inner water level inside bucket rim
    const fillFrac = Math.min(1, mg.progress / Math.max(1, mg.goal));
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(0, -22 + (1 - fillFrac) * 6, 54, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapered bucket body
    const buckGrad = ctx.createLinearGradient(-58, 0, 58, 0);
    buckGrad.addColorStop(0, '#B45309');
    buckGrad.addColorStop(0.35, '#FDE047');
    buckGrad.addColorStop(0.7, '#F59E0B');
    buckGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = buckGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-58, -24);
    ctx.lineTo(58, -24);
    ctx.lineTo(44, 30);
    ctx.lineTo(-44, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rolled bucket rim lip
    ctx.fillStyle = '#FEF08A';
    roundRectPath(ctx, -63, -30, 126, 11, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `800 14px ${DISPLAY_FONT}`;
    ctx.fillText('DESTILADA', 0, 10);
    ctx.restore();
  } else if (mg.id === 'flappy_mosca') {
    // Illustrated Venus trap-head & vine stalk obstacles instead of plain circles!
    for (const obs of mg.items) {
      ctx.save();
      // Connecting thorny vine stem from top or bottom
      const fromTop = obs.y < WORLD_H * 0.48;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(obs.x, fromTop ? 160 : WORLD_H - 42);
      ctx.lineTo(obs.x, obs.y);
      ctx.stroke();
      ctx.strokeStyle = '#3E8E52';
      ctx.lineWidth = 8;
      ctx.stroke();

      // Menacing Venus trap bulb at obstacle hitbox
      ctx.translate(obs.x, obs.y);
      const leafGrad = ctx.createRadialGradient(-10, -10, 6, 0, 0, obs.r);
      leafGrad.addColorStop(0, '#7CE068');
      leafGrad.addColorStop(0.65, '#3E9A48');
      leafGrad.addColorStop(1, '#14532D');
      ctx.fillStyle = leafGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, obs.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crimson mouth + cilia teeth facing the incoming fly
      ctx.fillStyle = '#C82B3E';
      ctx.beginPath();
      ctx.ellipse(-obs.r * 0.25, 0, obs.r * 0.45, obs.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FDF6E3';
      ctx.lineWidth = 2.6;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        ctx.moveTo(-obs.r * 0.55, t * 10);
        ctx.lineTo(-obs.r * 0.92, t * 11);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Expressive flapping fly player with speed lines
    ctx.save();
    ctx.translate(mg.playerX, mg.playerY);
    ctx.rotate(Math.max(-0.45, Math.min(0.45, mg.playerVy * 0.0014)));
    const wing = Math.sin(time * 38) * 0.48;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-8, -16 + wing * 6, 15, 7.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 22);
    pGrad.addColorStop(0, '#FF758F');
    pGrad.addColorStop(1, '#BE123C');
    ctx.fillStyle = pGrad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDF6E3';
    ctx.beginPath();
    ctx.arc(7, -5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(9, -5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (mg.id === 'bailando_insecto') {
    // Illustrated TV dance-floor stage with sweeping spotlights & musical staff!
    const sway = Math.sin(time * 3.5) * 45;
    ctx.fillStyle = 'rgba(244, 185, 66, 0.16)';
    ctx.beginPath();
    ctx.moveTo(270, 158);
    ctx.lineTo(175 + sway * 0.25, 495);
    ctx.lineTo(365 + sway * 0.25, 495);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(192, 132, 252, 0.12)';
    ctx.beginPath();
    ctx.moveTo(730, 158);
    ctx.lineTo(610 - sway * 0.35, 495);
    ctx.lineTo(820 - sway * 0.35, 495);
    ctx.closePath();
    ctx.fill();

    // Musical staff lines across stage
    ctx.strokeStyle = 'rgba(138, 82, 41, 0.35)';
    ctx.lineWidth = 2;
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.moveTo(110, 320 + s * 16);
      ctx.lineTo(890, 320 + s * 16);
      ctx.stroke();
    }

    // Center rhythm bar
    ctx.strokeStyle = '#C98A55';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(115, 320);
    ctx.lineTo(885, 320);
    ctx.stroke();

    // Pulsing golden beat target ring
    const beatPulse = Math.sin(time * 12) * 3.5;
    ctx.fillStyle = 'rgba(244, 185, 66, 0.35)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(270, 320, 44 + beatPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(270, 320, 33 + beatPulse * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    for (const note of mg.items) {
      if (note.hit) continue;
      ctx.save();
      ctx.translate(note.x, note.y);
      const bob = Math.sin(time * 14 + note.id) * 4;
      ctx.translate(0, bob);
      // Tiny dancing wings on beat note
      ctx.fillStyle = '#FDF6E3';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-12, -note.r * 0.78, 10, 5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(12, -note.r * 0.78, 10, 5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const ng = ctx.createRadialGradient(-6, -6, 3, 0, 0, note.r);
      ng.addColorStop(0, '#C084FC');
      ng.addColorStop(1, '#581C87');
      ctx.fillStyle = ng;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, note.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.font = `800 22px ${DISPLAY_FONT}`;
      ctx.fillText('♪', 0, 8);
      ctx.restore();
    }
  } else if (mg.id === 'corralito_moscas') {
    const box = mg.corralBox!;
    // Lush clover-green paddock floor
    const grassGrad = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
    grassGrad.addColorStop(0, '#DCFCE7');
    grassGrad.addColorStop(1, '#BBF7D0');
    ctx.fillStyle = grassGrad;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 16);
    ctx.fill();

    // Wooden post-and-rail fence framing the corral!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.stroke();
    ctx.strokeStyle = '#B4723D';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Fence corner posts
    const posts = [
      [box.x, box.y],
      [box.x + box.w, box.y],
      [box.x, box.y + box.h],
      [box.x + box.w, box.y + box.h],
      [box.x + box.w / 2, box.y],
      [box.x + box.w / 2, box.y + box.h],
    ];
    for (const [px, py] of posts) {
      ctx.fillStyle = '#9A5B2C';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      roundRectPath(ctx, px - 8, py - 10, 16, 20, 4);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#164E32';
    ctx.font = `800 16px ${DISPLAY_FONT}`;
    ctx.fillText('CORRAL DEL VIVERO', box.x + box.w / 2, box.y + 28);

    for (const bug of mg.items) {
      ctx.save();
      ctx.translate(bug.x, bug.y);
      const r = bug.r;
      drawHexapodLegs(ctx, r * 0.85, -r * 0.05, 'fly', time, bug.id);
      drawBugWings(ctx, r * 0.9, time, bug.id, 'rgba(241, 245, 249, 0.88)', false, -r * 0.14);
      // Segmented abdomen
      ctx.fillStyle = bug.hit ? '#16A34A' : '#9F1239';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.32, r * 0.52, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Striped thorax
      ctx.fillStyle = bug.hit ? '#4ADE80' : '#E11D48';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.06, r * 0.46, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head + multifaceted compound eyes
      ctx.fillStyle = bug.hit ? '#22C55E' : '#BE123C';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.44, r * 0.42, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCompoundEyes(
        ctx,
        -r * 0.46,
        r * 0.28,
        r * 0.24,
        r * 0.28,
        !bug.hit,
        false,
        bug.hit ? '#065F46' : '#881337',
        bug.hit ? '#6EE7B7' : '#FDA4AF'
      );
      ctx.restore();
    }
  } else if (mg.id === 'atrapalas_todas') {
    for (const bug of mg.items) {
      if (bug.hit) continue;
      ctx.save();
      ctx.translate(bug.x, bug.y);
      const r = bug.r;
      // Catch target reticle ring
      ctx.strokeStyle = 'rgba(242, 95, 92, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 8 + Math.sin(time * 12 + bug.id) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      drawHexapodLegs(ctx, r * 0.9, -r * 0.05, 'fly', time, bug.id);
      drawBugWings(ctx, r * 0.95, time, bug.id, 'rgba(241, 245, 249, 0.9)', false, -r * 0.14);

      // Segmented iridescent blowfly abdomen
      const abGrad = ctx.createRadialGradient(-r * 0.15, r * 0.2, 2, 0, r * 0.32, r * 0.65);
      abGrad.addColorStop(0, '#8B5CF6');
      abGrad.addColorStop(1, '#3B1839');
      ctx.fillStyle = abGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.34, r * 0.56, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thorax
      ctx.fillStyle = '#581C87';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.08, r * 0.5, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head + compound eyes
      ctx.fillStyle = '#4C1D95';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.48, r * 0.44, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCompoundEyes(ctx, -r * 0.5, r * 0.3, r * 0.26, r * 0.3, true, false, '#A61D33', '#FCA5A5');
      ctx.restore();
    }
  }

  // Result stamp if finished
  if (mg.finished) {
    ctx.fillStyle = mg.won ? '#2B7A4B' : '#D93848';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    roundRectPath(ctx, 280, 258, 440, 98, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDF6E3';
    ctx.font = `800 32px ${DISPLAY_FONT}`;
    ctx.fillText(mg.won ? '¡GANASTE! +350 PTS' : '¡CASI! A SEGUIR', WORLD_W / 2, 316);
  }

  ctx.restore();
  ctx.restore();
}
