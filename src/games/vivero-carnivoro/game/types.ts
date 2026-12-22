import { BotanyChallenge } from '../content/botany';
import { CardEffect, MemeCard, PlantType } from '../content/cards';
import { CompanionId } from '../content/companions';
import {
  ActiveCultivars,
  CultivarDefinition,
  MutatorId,
  RelicId,
} from '../content/cultivarsAndRelics';
import { DefeatCause } from '../content/jokes';
import { WaveMissionState } from '../content/missions';
import { ScenarioId } from '../content/scenarios';
import { EnemyKind, SeasonId } from '../content/waves';
import { Difficulty, SubmitScorePayload } from '../services/leaderboard';

export type ScreenMode =
  | 'TITLE'
  | 'SETUP'
  | 'TUTORIAL'
  | 'PLAYING'
  | 'BOTANY_QUIZ'
  | 'CARD_CHOICE'
  | 'EVOLUTION_CHOICE'
  | 'MICROGAME'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'LEADERBOARD';

export type VenusState = 'open' | 'closing' | 'digesting' | 'empty_closed' | 'blackened' | 'dormant';

export interface VenusTrap {
  id: number;
  x: number;
  y: number;
  radius: number;
  state: VenusState;
  stateTimer: number;
  maxStateTimer: number;
  durability: number;
  maxDurability: number;
  triggerTouches: number; // 0, 1, or 2 (real botany: needs 2 touches!)
  triggerResetTimer: number;
  snapAnim: number; // 0 = wide open, 1 = shut tight
  squash: number; // spring impulse for squash & stretch
  flashTimer: number;
  hoveredBugId: number | null;
  snapBufferTimer?: number; // 140ms early-click input buffer when at 1/2 touches
  readyGraceTimer?: number; // 140ms coyote window after bug exits a 2/2 trap
}

export interface MucilageZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  curlPhase: number;
  spawnPop: number; // 0..1 spring scale-in
}

export interface NectarLure {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  pulsePhase: number;
}

export interface SarraceniaPitcher {
  id: number;
  side: 'left' | 'right';
  x: number;
  y: number;
  mouthRadius: number;
  swallowAnim: number;
}

export interface NepenthesCatcher {
  x: number;
  y: number;
  targetX: number;
  width: number;
  height: number;
  swayAngle: number;
  swayVel: number;
  catchFlash: number;
  squash: number;
}

export interface PinguiculaSpot {
  id: number;
  x: number;
  y: number;
  gnatActive: boolean;
  gnatTimer: number;
  gnatMaxTime: number;
  gnatTelegraph: number; // >0 = rustling soil warning before pop
  hitFlash: number;
  squash: number;
}

export type EnemyPolicy = 'hover_venus' | 'kamikaze' | 'zigzag' | 'sine_cruiser' | 'glider' | 'boss';

export interface TrailPoint {
  x: number;
  y: number;
}

export interface BugEntity {
  id: number;
  kind: EnemyKind;
  policy: EnemyPolicy;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  age: number;
  phase: number;
  targetTrapId: number | null;
  touchCooldown: number;
  slowedFactor: number;
  stickyTimer: number;
  flung: boolean; // true when launched by Sarracenia slingshot
  flungAge: number;
  manualSlingshot?: boolean; // true when aimed manually with pointer (earns skill bonus)
  dying: boolean;
  deathTimer: number;
  hitFlash: number;
  squash: number;
  attackTelegraph: number;
  points: number;
  bossName?: string;
  specialCooldown?: number;
  enragedTriggered?: boolean;
  trail: TrailPoint[];
}

export type DropKind = 'rain' | 'distilled' | 'tap' | 'milanga';

export interface ResourceDrop {
  id: number;
  kind: DropKind;
  x: number;
  y: number;
  vy: number;
  radius: number;
  age: number;
  collected: boolean;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type ParticleShape =
  | 'circle'
  | 'star'
  | 'spark'
  | 'droplet'
  | 'leaf'
  | 'nectar'
  | 'ring_flash'
  | 'wing_fleck';

export type CapturePlantSource =
  | 'venus'
  | 'drosera'
  | 'sarracenia'
  | 'nepenthes'
  | 'pinguicula'
  | 'companion';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  delay: number;
  gravity: number;
  drag: number;
  shape: ParticleShape;
  rotation: number;
  vRot: number;
  glow: boolean;
}

export interface ImpactRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  delay: number;
  lineWidth: number;
}

export interface PollenMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

export interface SlingshotState {
  active: boolean;
  bugId: number | null;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  powerMult: number;
}

export type MicrogameId =
  | 'flappy_mosca'
  | 'bailando_insecto'
  | 'corralito_moscas'
  | 'balde_destilada'
  | 'atrapalas_todas';

export interface MicrogameRuntime {
  id: MicrogameId;
  title: string;
  instruction: string;
  timeLeft: number;
  duration: number;
  goal: number;
  progress: number;
  failed: boolean;
  won: boolean;
  finished: boolean;
  finishHoldTimer: number;
  // Shared internal state slots for each microgame
  playerX: number;
  playerY: number;
  playerVy: number;
  items: Array<{
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    good: boolean;
    hit: boolean;
    lane?: number;
  }>;
  beatTimer: number;
  corralBox?: { x: number; y: number; w: number; h: number };
}

export interface AggregatedModifiers {
  venusDurabilityBonus: number;
  venusRadiusBonus: number;
  venusRegrowSpeedMult: number;
  venusScoreMult: number;
  droseraRadiusMult: number;
  droseraSlowBonus: number;
  droseraDurationBonus: number;
  sarraceniaPowerMult: number;
  sarraceniaCatchRadiusBonus: number;
  nepenthesSpeedMult: number;
  nepenthesWidthBonus: number;
  pinguiculaWindowBonus: number;
  pinguiculaBonusPoints: number;
  waterGainMult: number;
  tapDamageReduce: number;
  auraChargeMult: number;
  auraDurationBonus: number;
  scoreMult: number;
  maxHpBonus: number;
  sunDecayMult: number;
  enemySlowMult: number;
}

export interface HudSnapshot {
  screen: ScreenMode;
  wave: number;
  season: SeasonId;
  seasonName: string;
  tempLabel: string;
  waveTitle: string;
  waveKills: number;
  waveTargetKills: number;
  liveBugCount: number;
  hp: number;
  maxHp: number;
  water: number; // 0..100
  sun: number; // 0..100
  dayPhase: number; // 0..1 (0.25 noon, 0.75 night)
  score: number;
  highScore: number;
  combo: number;
  comboTimeRatio: number; // 0..1 remaining combo window
  maxCombo: number;
  aura: number; // 0..100
  auraReady: boolean;
  auraActive: boolean;
  auraTimeLeft: number;
  auraPhrase: string;
  nectarCooldown: number; // 0 = ready to deploy
  nectarCooldownMax: number;
  nectarActive: boolean;
  ecosystemCount: number; // distinct plants chained in active combo (0..5)
  gamepadConnected: boolean;
  gamepadName: string;
  activePlant: PlantType;
  venusReadyCount: number;
  pinguiculaAlertCount: number;
  companionId: CompanionId;
  difficulty: Difficulty;
  scenarioId: ScenarioId;
  bossActive: boolean;
  bossIsMini: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  waveClearTransition: boolean;
  ownedCards: MemeCard[];
  cardChoices: MemeCard[];
  activeCultivars: ActiveCultivars;
  evolutionChoices: CultivarDefinition[];
  activeRelicId: RelicId | null;
  activeMutators: MutatorId[];
  mutatorScoreMult: number;
  tutorialStep: number;
  tutorialText: string;
  tutorialTimeLeft: number;
  microgameTitle: string;
  microgameInstruction: string;
  microgameTimeLeft: number;
  microgameProgress: number;
  microgameGoal: number;
  fps: number;
  muted: boolean;
  invincible: boolean;
  dormancyWarning: boolean;
  winterBonusActive: boolean;
  dailySeed: string | null;
  highContrast: boolean;
  bannerText: string;
  lastUnlockedAchievement: string | null;
  botanyChallenge: BotanyChallenge | null;
  botanyChallengeAnswered: boolean;
  botanyQuizCorrect: number;
  botanyQuizAnswered: number;
  waveMission: WaveMissionState | null;
  missionsCompleted: number;
}

export interface EndRunSnapshot {
  victory: boolean;
  payload: SubmitScorePayload;
  botanicalTip: string;
  memeQuote: string;
  cardsCollected: number;
  waterDropsGood: number;
  emptySnaps: number;
  usedAdminCheats: boolean;
  dailySeed: string | null;
  defeatCause?: DefeatCause;
  newlyUnlockedRelics?: RelicId[];
  botanyQuizCorrect?: number;
  botanyQuizAnswered?: number;
  scenarioId?: ScenarioId;
  missionsCompleted?: number;
  miniBossesDefeated?: number;
  capturesByPlant?: Record<PlantType, number>;
}

export type CardEffectKey = keyof CardEffect;
