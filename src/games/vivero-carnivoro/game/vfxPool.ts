import { WORLD_W } from './rules';
import {
  CapturePlantSource,
  FloatingText,
  ImpactRing,
  Particle,
  ParticleShape,
  PollenMote,
} from './types';

const PARTICLE_POOL_SIZE = 340;
const IMPACT_RING_POOL_SIZE = 36;
const FLOATING_TEXT_POOL_SIZE = 32;
const POLLEN_COUNT = 18;

export interface CaptureBurstOptions {
  x: number;
  y: number;
  source: CapturePlantSource;
  combo?: number;
  auraActive?: boolean;
  isBoss?: boolean;
  reducedMotion?: boolean;
}

export interface CaptureBurstProfile {
  ringPrimary: string;
  ringSecondary: string;
  flashColor: string;
  nectarPalette: string[];
  leafPalette: string[];
  sparkPalette: string[];
  upwardFountain: boolean;
  horizontalSnapBias: boolean;
}

const CAPTURE_BURST_PROFILES: Record<CapturePlantSource, CaptureBurstProfile> = {
  venus: {
    ringPrimary: '#A3E65E',
    ringSecondary: '#FFE066',
    flashColor: '#FFF9C4',
    nectarPalette: ['#E11D48', '#FF5C77', '#FFE066'],
    leafPalette: ['#65C466', '#A3E65E', '#3EA645'],
    sparkPalette: ['#FFE066', '#FFFDF5', '#BEF264'],
    upwardFountain: false,
    horizontalSnapBias: true,
  },
  drosera: {
    ringPrimary: '#FF99AC',
    ringSecondary: '#FFF0F5',
    flashColor: '#FFE5EC',
    nectarPalette: ['#FFFFFF', '#FFD6E0', '#FF7A99', '#FB7185'],
    leafPalette: ['#84CC16', '#F43F5E', '#FDA4AF'],
    sparkPalette: ['#FFFFFF', '#FFE5EC', '#FDE047'],
    upwardFountain: false,
    horizontalSnapBias: false,
  },
  sarracenia: {
    ringPrimary: '#FFE066',
    ringSecondary: '#E03854',
    flashColor: '#FFFBEB',
    nectarPalette: ['#FDE047', '#F59E0B', '#FDE68A', '#E11D48'],
    leafPalette: ['#65C466', '#FFF5F7', '#D93848'],
    sparkPalette: ['#FFE066', '#FFFDF5', '#FCA5A5'],
    upwardFountain: true,
    horizontalSnapBias: false,
  },
  nepenthes: {
    ringPrimary: '#F4B942',
    ringSecondary: '#DC3E46',
    flashColor: '#FEF3C7',
    nectarPalette: ['#F59E0B', '#D9F99D', '#FB923C', '#EF4444'],
    leafPalette: ['#5BC263', '#A3E635', '#F4A261'],
    sparkPalette: ['#FDE047', '#FFFDF5', '#FDBA74'],
    upwardFountain: true,
    horizontalSnapBias: false,
  },
  pinguicula: {
    ringPrimary: '#F49FB6',
    ringSecondary: '#C084FC',
    flashColor: '#FDF4FF',
    nectarPalette: ['#FFFDF5', '#FBCFE8', '#E9D5FF'],
    leafPalette: ['#C084FC', '#F472B6', '#BEF264', '#E879F9'],
    sparkPalette: ['#FFFDF5', '#FFE066', '#F9A8D4'],
    upwardFountain: false,
    horizontalSnapBias: false,
  },
  companion: {
    ringPrimary: '#4ADE80',
    ringSecondary: '#FFE066',
    flashColor: '#ECFDF5',
    nectarPalette: ['#4ADE80', '#86EFAC', '#FFE066'],
    leafPalette: ['#65C466', '#F472B6', '#38BDF8'],
    sparkPalette: ['#FFE066', '#FFFFFF', '#6EE7B7'],
    upwardFountain: false,
    horizontalSnapBias: false,
  },
};

export function getCaptureBurstProfile(source: CapturePlantSource): CaptureBurstProfile {
  return CAPTURE_BURST_PROFILES[source];
}

interface CustomParticleSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  secondaryColor?: string;
  maxLife: number;
  delay?: number;
  gravity: number;
  drag: number;
  shape: ParticleShape;
  rotation?: number;
  vRot?: number;
  glow?: boolean;
}

/**
 * Pre-allocated zero-GC visual-effects pool (particles, impact rings, floating texts, pollen motes).
 * Keeps requestAnimationFrame completely free of transient object allocations.
 */
export class VfxPool {
  public readonly particles: Particle[] = [];
  public readonly impactRings: ImpactRing[] = [];
  public readonly floatingTexts: FloatingText[] = [];
  public readonly pollen: PollenMote[] = [];

  constructor() {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#FFE066',
        secondaryColor: '#FFFDF5',
        life: 0,
        maxLife: 1,
        delay: 0,
        gravity: 220,
        drag: 0.96,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
        glow: false,
      });
    }
    for (let i = 0; i < IMPACT_RING_POOL_SIZE; i++) {
      this.impactRings.push({
        active: false,
        x: 0,
        y: 0,
        radius: 10,
        maxRadius: 56,
        color: '#FFE066',
        life: 0,
        maxLife: 0.35,
        delay: 0,
        lineWidth: 5.5,
      });
    }
    for (let i = 0; i < FLOATING_TEXT_POOL_SIZE; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -50,
        text: '',
        color: '#FFE066',
        life: 0,
        maxLife: 1,
        scale: 1,
      });
    }
    for (let i = 0; i < POLLEN_COUNT; i++) {
      this.pollen.push({
        x: (i * 73 + 50) % WORLD_W,
        y: 70 + ((i * 97) % 380),
        vx: 8 + (i % 5) * 3.5,
        vy: -4 + (i % 3) * 3,
        r: 1.8 + (i % 3) * 1.1,
        phase: i * 0.9,
      });
    }
  }

  public clearTransient(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
    for (let i = 0; i < this.impactRings.length; i++) {
      this.impactRings[i].active = false;
    }
    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTexts[i].active = false;
    }
  }

  private allocParticle(spec: CustomParticleSpec): boolean {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = spec.x;
        p.y = spec.y;
        p.vx = spec.vx;
        p.vy = spec.vy;
        p.size = spec.size;
        p.color = spec.color;
        p.secondaryColor = spec.secondaryColor ?? '#FFFDF5';
        p.maxLife = spec.maxLife;
        p.life = spec.maxLife;
        p.delay = spec.delay ?? 0;
        p.gravity = spec.gravity;
        p.drag = spec.drag;
        p.shape = spec.shape;
        p.rotation = spec.rotation ?? Math.random() * Math.PI * 2;
        p.vRot = spec.vRot ?? (Math.random() - 0.5) * 10;
        p.glow = spec.glow ?? false;
        return true;
      }
    }
    return false;
  }

  public spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: ParticleShape = 'circle'
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 185;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd - 70;
        p.size = 4 + Math.random() * 4.5;
        p.color = color;
        p.secondaryColor = '#FFFDF5';
        p.maxLife = 0.34 + Math.random() * 0.3;
        p.life = p.maxLife;
        p.delay = 0;
        p.gravity = shape === 'spark' ? 180 : 300;
        p.drag = shape === 'spark' ? 0.92 : 0.96;
        p.shape = shape;
        p.rotation = Math.random() * Math.PI * 2;
        p.vRot = (Math.random() - 0.5) * 12;
        p.glow = shape === 'star' || shape === 'spark';
        spawned++;
      }
    }
  }

  /**
   * Layered, botanically bespoke capture particle burst when any carnivorous plant catches an insect.
   * Combines: epicenter starburst flash, double shockwave ring, directional nectar droplets,
   * fluttering botanical leaf/petal shards, iridescent wing flecks, and staggered celebratory stars.
   */
  public spawnCaptureBurst(opts: CaptureBurstOptions): number {
    const {
      x,
      y,
      source,
      combo = 1,
      auraActive = false,
      isBoss = false,
      reducedMotion = false,
    } = opts;
    const profile = CAPTURE_BURST_PROFILES[source];
    const intensity =
      (isBoss ? 1.55 : 1.0) * (auraActive ? 1.25 : 1.0) * (combo >= 5 ? 1.2 : 1.0);
    let spawnedCount = 0;

    // 1. Shockwave rings (double staggered ring for normal motion, single soft ring for reduced motion)
    const baseRingR = Math.round((isBoss ? 114 : 74) * (combo >= 5 ? 1.15 : 1.0));
    this.spawnImpactRing(x, y, profile.ringPrimary, baseRingR, 0, 6.8);
    if (!reducedMotion) {
      this.spawnImpactRing(x, y, profile.ringSecondary, Math.round(baseRingR * 1.35), 0.045, 4.2);
    }

    // 2. Crisp epicenter radial starburst flash core
    if (
      this.allocParticle({
        x,
        y,
        vx: 0,
        vy: 0,
        size: isBoss ? 40 : auraActive ? 32 : 26,
        color: profile.flashColor,
        secondaryColor: profile.ringPrimary,
        maxLife: reducedMotion ? 0.18 : 0.23,
        gravity: 0,
        drag: 1,
        shape: 'ring_flash',
        rotation: Math.random() * Math.PI,
        vRot: reducedMotion ? 0 : 3.2,
        glow: true,
      })
    ) {
      spawnedCount++;
    }

    if (reducedMotion) {
      // Calm, accessible botanical sparkle burst
      const calmCount = isBoss ? 10 : 6;
      for (let i = 0; i < calmCount; i++) {
        const a = (i / calmCount) * Math.PI * 2;
        const spd = 56 + (i % 3) * 20;
        if (
          this.allocParticle({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 24,
            size: 5.5 + (i % 2) * 2,
            color: profile.sparkPalette[i % profile.sparkPalette.length],
            maxLife: 0.42,
            gravity: 60,
            drag: 0.92,
            shape: 'star',
            vRot: 0,
            glow: true,
          })
        ) {
          spawnedCount++;
        }
      }
      return spawnedCount;
    }

    // 3. Directional luminous nectar / digestive dew globules (fountain upward for pitcher plants!)
    const nectarCount = Math.round(9 * intensity);
    for (let i = 0; i < nectarCount; i++) {
      let angle: number;
      let spd: number;
      if (profile.upwardFountain) {
        // Volcanic splash erupting boldly above Sarracenia / Nepenthes mouth!
        angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.35;
        spd = 220 + Math.random() * 215;
      } else if (profile.horizontalSnapBias) {
        // High-energy jaw-seam burst spraying outward left & right for Venus snap!
        const side = i % 2 === 0 ? 0 : Math.PI;
        angle = side + (Math.random() - 0.5) * 1.15 - (side === 0 ? 0.28 : -0.28);
        spd = 175 + Math.random() * 200;
      } else {
        angle = (i / nectarCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        spd = 150 + Math.random() * 180;
      }
      const color = profile.nectarPalette[i % profile.nectarPalette.length];
      if (
        this.allocParticle({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - (profile.upwardFountain ? 55 : 70),
          size: 5.2 + Math.random() * 4.4,
          color,
          secondaryColor: '#FFFFFF',
          maxLife: 0.46 + Math.random() * 0.28,
          gravity: source === 'drosera' ? 210 : 390,
          drag: source === 'drosera' ? 0.91 : 0.955,
          shape: 'nectar',
          rotation: angle,
          vRot: 0,
          glow: true,
        })
      ) {
        spawnedCount++;
      }
    }

    // 4. High-speed radial impact sparks (snappy deceleration via strong drag!)
    const sparkCount = Math.round(8 * intensity);
    for (let i = 0; i < sparkCount; i++) {
      const angle = profile.upwardFountain
        ? -Math.PI / 2 + (Math.random() - 0.5) * 1.75
        : (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 250 + Math.random() * 195;
      if (
        this.allocParticle({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 45,
          size: 4.8 + Math.random() * 3.6,
          color: profile.sparkPalette[i % profile.sparkPalette.length],
          maxLife: 0.28 + Math.random() * 0.18,
          gravity: 110,
          drag: 0.88,
          shape: 'spark',
          rotation: angle,
          vRot: 0,
          glow: true,
        })
      ) {
        spawnedCount++;
      }
    }

    // 5. Fluttering botanical leaf / petal shards & translucent insect wing flecks
    const leafCount = Math.round(6 * intensity);
    for (let i = 0; i < leafCount; i++) {
      const angle = profile.upwardFountain
        ? -Math.PI / 2 + (Math.random() - 0.5) * 1.5
        : Math.random() * Math.PI * 2;
      const spd = 115 + Math.random() * 145;
      const isWing = i % 3 === 0;
      if (
        this.allocParticle({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 95,
          size: isWing ? 5.6 + Math.random() * 2.8 : 6.2 + Math.random() * 3.4,
          color: isWing
            ? 'rgba(224, 242, 254, 0.95)'
            : profile.leafPalette[i % profile.leafPalette.length],
          secondaryColor: isWing ? '#FFFFFF' : '#ECFCCB',
          maxLife: 0.6 + Math.random() * 0.34,
          gravity: 165,
          drag: 0.94,
          shape: isWing ? 'wing_fleck' : 'leaf',
          vRot: (Math.random() - 0.5) * 14,
          glow: false,
        })
      ) {
        spawnedCount++;
      }
    }

    // 6. Staggered secondary celebratory star shimmer (pops 45–95ms after initial snap!)
    const starCount = Math.round((combo >= 4 || auraActive ? 7 : 5) * intensity);
    for (let i = 0; i < starCount; i++) {
      const angle = (i / starCount) * Math.PI * 2 + Math.random() * 0.45;
      const dist = 18 + Math.random() * 20;
      const spd = 95 + Math.random() * 115;
      if (
        this.allocParticle({
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 85,
          size: 6.2 + Math.random() * 4.0,
          color: auraActive ? '#65C466' : profile.sparkPalette[i % profile.sparkPalette.length],
          secondaryColor: '#FFFFFF',
          maxLife: 0.44 + Math.random() * 0.25,
          delay: 0.045 + Math.random() * 0.055,
          gravity: 130,
          drag: 0.92,
          shape: 'star',
          vRot: (Math.random() - 0.5) * 9,
          glow: true,
        })
      ) {
        spawnedCount++;
      }
    }

    return spawnedCount;
  }

  public spawnImpactRing(
    x: number,
    y: number,
    color: string,
    maxRadius = 60,
    delay = 0,
    lineWidth = 5.5
  ): void {
    for (let i = 0; i < this.impactRings.length; i++) {
      const ring = this.impactRings[i];
      if (!ring.active) {
        ring.active = true;
        ring.x = x;
        ring.y = y;
        ring.radius = 10;
        ring.maxRadius = maxRadius;
        ring.color = color;
        ring.maxLife = 0.34;
        ring.life = ring.maxLife;
        ring.delay = delay;
        ring.lineWidth = lineWidth;
        return;
      }
    }
  }

  public spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) {
        ft.active = true;
        ft.x = x;
        ft.y = y;
        ft.vy = -46;
        ft.text = text;
        ft.color = color;
        ft.maxLife = 1.15;
        ft.life = ft.maxLife;
        ft.scale = scale;
        return;
      }
    }
  }

  public update(dt: number, simTime: number, reducedMotion: boolean): void {
    if (!reducedMotion) {
      for (let i = 0; i < this.pollen.length; i++) {
        const m = this.pollen[i];
        m.x += m.vx * dt;
        m.y += (m.vy + Math.sin(simTime * 1.4 + m.phase) * 8) * dt;
        if (m.x > WORLD_W + 10) m.x = -10;
        if (m.y < 55) m.y = 465;
        if (m.y > 475) m.y = 65;
      }
    }

    const frameScale = dt * 60;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      if (p.delay > 0) {
        p.delay = Math.max(0, p.delay - dt);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.drag < 1) {
        const damp = Math.pow(p.drag, frameScale);
        p.vx *= damp;
        p.vy *= damp;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'spark' || p.shape === 'nectar') {
        // Align elongated sparks and flying nectar droplets cleanly to their live trajectory
        if (Math.hypot(p.vx, p.vy) > 12) {
          p.rotation = Math.atan2(p.vy, p.vx);
        }
      } else {
        p.rotation += p.vRot * dt;
      }
    }

    for (let i = 0; i < this.impactRings.length; i++) {
      const ring = this.impactRings[i];
      if (!ring.active) continue;
      if (ring.delay > 0) {
        ring.delay = Math.max(0, ring.delay - dt);
        continue;
      }
      ring.life -= dt;
      if (ring.life <= 0) {
        ring.active = false;
      }
    }

    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }
}
