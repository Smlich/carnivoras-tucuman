import { SeasonId } from '../content/waves';
import { WORLD_W } from './rules';

const MUTE_STORAGE_KEY = 'vivero_carnivoro_muted_v1';
const AUDIO_PREFS_STORAGE_KEY = 'vivero_carnivoro_audio_prefs_v1';

export type MusicMode = 'normal' | 'boss' | 'aura';

export type SfxName =
  | 'snap_hit'
  | 'snap_empty'
  | 'trigger_hair'
  | 'mucilage'
  | 'sling_release'
  | 'pitcher_dunk'
  | 'nepenthes_catch'
  | 'pinguicula_slap'
  | 'water_good'
  | 'water_bad'
  | 'aura_start'
  | 'hurt'
  | 'wave_clear'
  | 'card_pick'
  | 'boss_alert'
  | 'micro_win'
  | 'micro_lose'
  | 'flap'
  | 'click';

// 4 Original seasonal motifs (zero copyrighted melodies)
const SEASON_THEMES: Record<
  SeasonId,
  {
    melody: number[];
    bass: number[];
    leadWave: OscillatorType;
    leadGain: number;
    hatFreq: number;
  }
> = {
  // Primavera: bright joyful C-major pentatonic
  primavera: {
    melody: [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0,
      440.0, 523.25, 659.25, 523.25, 783.99, 659.25, 587.33, 523.25,
      587.33, 659.25, 587.33, 523.25, 440.0, 0, 392.0, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0,
      130.81, 0, 164.81, 0, 196.0, 0, 146.83, 0,
      110.0, 0, 164.81, 0, 130.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    ],
    leadWave: 'square',
    leadGain: 0.026,
    hatFreq: 4200,
  },
  // Verano Tucumano (45 °C): energetic syncopated Mixolydian groove
  verano: {
    melody: [
      587.33, 0, 739.99, 880.0, 0, 783.99, 739.99, 587.33,
      659.25, 739.99, 880.0, 0, 1046.5, 880.0, 739.99, 0,
      587.33, 659.25, 739.99, 0, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 739.99, 587.33, 0, 440.0, 0,
    ],
    bass: [
      146.83, 0, 146.83, 220.0, 0, 196.0, 146.83, 0,
      130.81, 0, 196.0, 0, 146.83, 0, 220.0, 196.0,
      146.83, 0, 146.83, 220.0, 0, 196.0, 164.81, 0,
      130.81, 146.83, 196.0, 0, 146.83, 0, 220.0, 0,
    ],
    leadWave: 'square',
    leadGain: 0.027,
    hatFreq: 5100,
  },
  // Otoño: warm mellow A-minor / Dorian breeze
  otono: {
    melody: [
      440.0, 523.25, 659.25, 0, 587.33, 523.25, 493.88, 0,
      440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 440.0,
      392.0, 493.88, 587.33, 0, 523.25, 493.88, 440.0, 0,
      329.63, 392.0, 440.0, 523.25, 440.0, 0, 0, 0,
    ],
    bass: [
      110.0, 0, 164.81, 0, 130.81, 0, 164.81, 0,
      110.0, 0, 146.83, 0, 164.81, 0, 130.81, 0,
      98.0, 0, 146.83, 0, 110.0, 0, 164.81, 0,
      130.81, 0, 146.83, 0, 110.0, 0, 164.81, 0,
    ],
    leadWave: 'triangle',
    leadGain: 0.036,
    hatFreq: 3400,
  },
  // Invierno (Latencia): crisp crystalline bell-like high motif
  invierno: {
    melody: [
      659.25, 0, 783.99, 0, 987.77, 783.99, 659.25, 0,
      587.33, 0, 739.99, 0, 880.0, 739.99, 587.33, 0,
      523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
      493.88, 0, 587.33, 659.25, 493.88, 0, 0, 0,
    ],
    bass: [
      164.81, 0, 0, 196.0, 164.81, 0, 123.47, 0,
      146.83, 0, 0, 185.0, 146.83, 0, 110.0, 0,
      130.81, 0, 0, 164.81, 130.81, 0, 98.0, 0,
      123.47, 0, 146.83, 0, 164.81, 0, 0, 0,
    ],
    leadWave: 'sine',
    leadGain: 0.038,
    hatFreq: 6000,
  },
};

// Tense minor boss motif
const BOSS_MELODY_NOTES = [
  329.63, 0, 349.23, 392.0, 440.0, 0, 392.0, 349.23,
  329.63, 293.66, 329.63, 0, 493.88, 440.0, 392.0, 329.63,
];

const BOSS_BASS_NOTES = [
  110.0, 110.0, 130.81, 110.0, 146.83, 110.0, 130.81, 98.0,
  110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0,
];

// Energetic Aura shimmer arpeggio
const AURA_ARP_NOTES = [
  523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5, 1318.5, 1046.5,
  587.33, 783.99, 987.77, 1174.66, 1046.5, 880.0, 783.99, 659.25,
];

// Pentatonic combo scale multipliers for rewarding ascending catch chimes
const COMBO_PITCH_SCALE = [1.0, 1.06, 1.122, 1.189, 1.26, 1.335, 1.414, 1.498, 1.587];

export function computeStereoPanFromWorldX(worldX?: number): number {
  if (typeof worldX !== 'number' || !Number.isFinite(worldX)) return 0;
  const norm = (worldX / WORLD_W) * 2 - 1; // -1 left .. +1 right
  return Math.max(-0.65, Math.min(0.65, Number((norm * 0.65).toFixed(3))));
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterBus: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicVolume = 0.7;
  private sfxVolume = 0.85;
  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIdx = 0;
  private musicPlaying = false;
  private tempoBoost = 1;
  private musicMode: MusicMode = 'normal';
  private season: SeasonId = 'primavera';

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      const rawPrefs = localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs) as { musicVolume?: number; sfxVolume?: number };
        if (typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)) {
          this.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
        }
        if (typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)) {
          this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
        }
      }
    } catch {
      this.muted = false;
    }
  }

  private persistPrefs(): void {
    try {
      localStorage.setItem(
        AUDIO_PREFS_STORAGE_KEY,
        JSON.stringify({
          musicVolume: Number(this.musicVolume.toFixed(2)),
          sfxVolume: Number(this.sfxVolume.toFixed(2)),
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.persistPrefs();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.persistPrefs();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, mute ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
    if (mute) {
      this.pauseMusic();
    } else if (this.musicPlaying) {
      this.unlock();
      this.startMusicLoop();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.buildMasterChain();
        this.buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicPlaying && !this.muted && this.schedulerTimer === null) {
      this.startMusicLoop();
    }
  }

  /**
   * Soft limiter / DynamicsCompressor master bus to prevent clipping when
   * Aura arpeggios, boss alerts, and rapid catches overlap on mobile speakers.
   */
  private buildMasterChain(): void {
    if (!this.ctx) return;
    if (typeof this.ctx.createDynamicsCompressor === 'function') {
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(0.95, this.ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(this.ctx.destination);
      this.masterBus = compressor;
    } else {
      this.masterBus = this.ctx.destination;
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this.noiseBuffer = buffer;
  }

  public setTempoBoost(mult: number): void {
    this.tempoBoost = Math.max(0.75, Math.min(1.45, mult));
  }

  public setMusicMode(mode: MusicMode): void {
    this.musicMode = mode;
  }

  public setSeason(season: SeasonId): void {
    this.season = season;
  }

  public getSeason(): SeasonId {
    return this.season;
  }

  public startMusic(): void {
    this.musicPlaying = true;
    if (this.muted) return;
    const userActivated =
      typeof navigator !== 'undefined' &&
      'userActivation' in navigator &&
      Boolean(
        (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
          ?.hasBeenActive
      );
    if (this.ctx || userActivated) {
      this.unlock();
      this.startMusicLoop();
    }
  }

  public pauseMusic(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.musicMode = 'normal';
    this.stepIdx = 0;
    this.pauseMusic();
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterBus = null;
      this.noiseBuffer = null;
    }
  }

  private getStepDurationSec(): number {
    const modeBoost = this.musicMode === 'aura' ? 1.24 : this.musicMode === 'boss' ? 1.1 : 1.0;
    return Math.max(0.105, Math.min(0.25, 0.185 / (this.tempoBoost * modeBoost)));
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.schedulerTimer !== null) return;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    // Lookahead Web Audio scheduler: accurate timing & live tempo scaling per season/mode
    this.schedulerTimer = window.setInterval(() => {
      if (this.muted || !this.musicPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextNoteTime < now - 0.15) {
        this.nextNoteTime = now + 0.02;
      }

      const lookahead = 0.11;
      while (this.nextNoteTime < now + lookahead) {
        this.scheduleStep(this.stepIdx, this.nextNoteTime);
        this.nextNoteTime += this.getStepDurationSec();
        this.stepIdx = (this.stepIdx + 1) % 32;
      }
    }, 28);
  }

  private scheduleStep(step: number, when: number): void {
    const mv = this.musicVolume;
    if (mv <= 0.005) return;

    if (this.musicMode === 'aura') {
      const arp = AURA_ARP_NOTES[step % AURA_ARP_NOTES.length];
      const bass = SEASON_THEMES.primavera.bass[step % SEASON_THEMES.primavera.bass.length];
      const pan = step % 2 === 0 ? -0.18 : 0.18;
      this.playTone(arp, 0.095, 'triangle', 0.042 * mv, when, undefined, pan);
      if (step % 2 === 0) {
        this.playTone(arp * 0.5, 0.09, 'square', 0.02 * mv, when, undefined, -pan);
      }
      if (bass > 0) {
        this.playTone(bass * 1.12, 0.12, 'triangle', 0.045 * mv, when);
      }
      if (step % 2 === 1) {
        this.playNoiseBurst(0.026, 5200, 0.022 * mv, when);
      }
      return;
    }

    if (this.musicMode === 'boss') {
      const note = BOSS_MELODY_NOTES[step % BOSS_MELODY_NOTES.length];
      const bass = BOSS_BASS_NOTES[step % BOSS_BASS_NOTES.length];
      if (note > 0) {
        this.playTone(note, 0.11, 'sawtooth', 0.024 * mv, when);
      }
      if (bass > 0) {
        this.playTone(bass, 0.13, 'triangle', 0.052 * mv, when);
      }
      if (step % 4 === 2) {
        this.playNoiseBurst(0.042, 1900, 0.032 * mv, when);
      } else if (step % 2 === 1) {
        this.playNoiseBurst(0.024, 4600, 0.016 * mv, when);
      }
      return;
    }

    // Seasonal greenhouse motif
    const theme = SEASON_THEMES[this.season] ?? SEASON_THEMES.primavera;
    const note = theme.melody[step % theme.melody.length];
    const bass = theme.bass[step % theme.bass.length];
    if (note > 0) {
      this.playTone(note, this.season === 'invierno' ? 0.16 : 0.11, theme.leadWave, theme.leadGain * mv, when);
    }
    if (bass > 0) {
      this.playTone(bass, 0.14, 'triangle', 0.044 * mv, when);
    }
    if (step % 2 === 1) {
      const hatVol = this.season === 'invierno' ? 0.012 : 0.019;
      this.playNoiseBurst(0.028, theme.hatFreq, hatVol * mv, when);
    }
  }

  private routeToMaster(node: AudioNode, pan: number, now: number): void {
    if (!this.ctx) return;
    const dest = this.masterBus ?? this.ctx.destination;
    if (Math.abs(pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, pan)), now);
      node.connect(panner);
      panner.connect(dest);
    } else {
      node.connect(dest);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime?: number,
    slideToFreq?: number,
    pan = 0
  ): void {
    if (this.muted || !this.ctx || volume <= 0.0005) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    this.routeToMaster(gain, pan, now);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    volume: number,
    startTime?: number,
    pan = 0
  ): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || volume <= 0.0005) return;
    const now = startTime ?? this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    this.routeToMaster(gain, pan, now);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playSfx(name: SfxName, combo = 0, worldX?: number): void {
    if (this.muted || this.sfxVolume <= 0.005) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const sv = this.sfxVolume;
    const pan = computeStereoPanFromWorldX(worldX);
    const jitter = 0.95 + Math.random() * 0.1;
    const comboMult =
      COMBO_PITCH_SCALE[Math.min(Math.max(0, combo), COMBO_PITCH_SCALE.length - 1)];

    switch (name) {
      case 'trigger_hair':
        this.playTone(720 * jitter, 0.055, 'sine', 0.075 * sv, now, 1020 * jitter, pan);
        break;
      case 'snap_hit':
        this.playNoiseBurst(0.06, 1200, 0.12 * sv, now, pan);
        this.playTone(270 * jitter, 0.08, 'sawtooth', 0.11 * sv, now, 115, pan);
        this.playTone(520 * comboMult, 0.13, 'triangle', 0.1 * sv, now + 0.045, 780 * comboMult, pan);
        break;
      case 'snap_empty':
        this.playNoiseBurst(0.045, 700, 0.08 * sv, now, pan);
        this.playTone(210, 0.11, 'triangle', 0.085 * sv, now, 110, pan);
        this.playTone(145, 0.14, 'square', 0.055 * sv, now + 0.07, 92, pan);
        break;
      case 'mucilage':
        this.playNoiseBurst(0.05, 1900, 0.05 * sv, now, pan);
        this.playTone(340 * jitter, 0.08, 'sine', 0.07 * sv, now, 540 * jitter, pan);
        break;
      case 'sling_release':
        this.playNoiseBurst(0.07, 2600, 0.07 * sv, now, pan);
        this.playTone(250, 0.14, 'triangle', 0.1 * sv, now, 660, pan);
        break;
      case 'pitcher_dunk':
        this.playNoiseBurst(0.07, 1500, 0.08 * sv, now, pan);
        this.playTone(440 * comboMult, 0.08, 'triangle', 0.1 * sv, now, undefined, pan);
        this.playTone(659.25 * comboMult, 0.09, 'square', 0.08 * sv, now + 0.06, undefined, pan);
        this.playTone(880 * comboMult, 0.15, 'triangle', 0.11 * sv, now + 0.12, undefined, pan);
        break;
      case 'nepenthes_catch':
        this.playNoiseBurst(0.045, 2200, 0.06 * sv, now, pan);
        this.playTone(480 * comboMult, 0.11, 'triangle', 0.1 * sv, now, 800 * comboMult, pan);
        break;
      case 'pinguicula_slap':
        this.playNoiseBurst(0.05, 2400, 0.11 * sv, now, pan);
        this.playTone(420 * comboMult, 0.07, 'square', 0.09 * sv, now, 780 * comboMult, pan);
        break;
      case 'water_good':
        this.playTone(620 * jitter, 0.075, 'sine', 0.095 * sv, now, 980 * jitter, pan);
        this.playTone(980 * jitter, 0.11, 'sine', 0.075 * sv, now + 0.055, 1320, pan);
        break;
      case 'water_bad':
        this.playNoiseBurst(0.09, 600, 0.1 * sv, now, pan);
        this.playTone(200, 0.16, 'sawtooth', 0.11 * sv, now, 88, pan);
        this.playTone(145, 0.2, 'sawtooth', 0.09 * sv, now + 0.09, 68, pan);
        break;
      case 'aura_start':
        this.playTone(392, 0.09, 'triangle', 0.1 * sv, now, undefined, -0.25);
        this.playTone(523.25, 0.09, 'square', 0.085 * sv, now + 0.075, undefined, 0.25);
        this.playTone(659.25, 0.11, 'triangle', 0.1 * sv, now + 0.15, undefined, -0.15);
        this.playTone(783.99, 0.14, 'square', 0.09 * sv, now + 0.225, undefined, 0.15);
        this.playTone(1046.5, 0.28, 'triangle', 0.11 * sv, now + 0.3, undefined, 0);
        break;
      case 'hurt':
        this.playNoiseBurst(0.1, 500, 0.13 * sv, now, pan);
        this.playTone(190, 0.16, 'sawtooth', 0.12 * sv, now, 78, pan);
        break;
      case 'wave_clear':
        this.playTone(523.25, 0.1, 'triangle', 0.1 * sv, now);
        this.playTone(659.25, 0.1, 'triangle', 0.1 * sv, now + 0.09);
        this.playTone(783.99, 0.12, 'square', 0.085 * sv, now + 0.18);
        this.playTone(1046.5, 0.24, 'triangle', 0.11 * sv, now + 0.28);
        break;
      case 'boss_alert':
        this.playTone(240, 0.17, 'sawtooth', 0.11 * sv, now, 175);
        this.playTone(240, 0.17, 'sawtooth', 0.11 * sv, now + 0.21, 175);
        break;
      case 'card_pick':
        this.playTone(587.33, 0.08, 'triangle', 0.1 * sv, now);
        this.playTone(880, 0.16, 'triangle', 0.1 * sv, now + 0.075);
        break;
      case 'micro_win':
        this.playTone(523.25, 0.08, 'square', 0.09 * sv, now);
        this.playTone(783.99, 0.08, 'square', 0.09 * sv, now + 0.08);
        this.playTone(1046.5, 0.18, 'triangle', 0.11 * sv, now + 0.16);
        break;
      case 'micro_lose':
        this.playTone(300, 0.12, 'sawtooth', 0.09 * sv, now, 215);
        this.playTone(210, 0.18, 'sawtooth', 0.09 * sv, now + 0.12, 125);
        break;
      case 'flap':
        this.playNoiseBurst(0.032, 3100, 0.055 * sv, now, pan);
        this.playTone(320 * jitter, 0.06, 'sine', 0.07 * sv, now, 540 * jitter, pan);
        break;
      case 'click':
        this.playTone(580, 0.038, 'triangle', 0.06 * sv, now, 720, pan);
        break;
    }
  }
}
