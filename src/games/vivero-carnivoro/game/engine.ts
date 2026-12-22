import { recordCompanionPlayed, unlockAchievement } from '../content/achievements';
import {
  BOTANY_BONUS_REWARD,
  BotanyChallenge,
  pickBotanyChallenge,
} from '../content/botany';
import { MemeCard, MEME_CARDS, PlantType, rollMemeCards } from '../content/cards';
import { CompanionId, getCompanionById } from '../content/companions';
import {
  ActiveCultivars,
  computeMutatorSummary,
  CultivarDefinition,
  CultivarId,
  evaluateRelicUnlocksForRun,
  getEvolutionChoicesForWave,
  getRelicById,
  MutatorId,
  MutatorSummary,
  RelicId,
  unlockRelicsAndPersist,
} from '../content/cultivarsAndRelics';
import { unlockHerbarioEntry } from '../content/herbario';
import {
  DefeatCause,
  getContextualDefeatJoke,
  getRandomBotanicalTip,
  getRandomJoke,
} from '../content/jokes';
import {
  advanceWaveMission,
  createWaveMission,
  WaveMissionEvent,
  WaveMissionState,
} from '../content/missions';
import { DEFAULT_SCENARIO_ID, getScenarioById, ScenarioId } from '../content/scenarios';
import { EnemyKind, getWaveDefinition, isMiniBossKind, SEASONS, SeasonId } from '../content/waves';
import { Difficulty } from '../services/leaderboard';
import { GameAudio } from './audio';
import { stepEnemyBehavior } from './enemyAi';
import {
  computeGamepadMagneticAssist,
  createEmptyGamepadSnapshot,
  cycleActiveDialogTab,
  ensureMenuGamepadFocus,
  focusDefaultMenuControl,
  GamepadController,
  GamepadSnapshot,
  getActiveMenuScope,
  hasOpenMenuDialog,
  MagneticTarget,
  moveDomFocus,
  scrollActiveMenu,
} from './gamepad';
import { createMicrogame, MicrogameFeedbackEvent, stepMicrogame } from './microgames';
import { CompanionMood } from './renderEntities';
import { computeViewportTransform, renderGameFrame, ViewportTransform } from './renderer';
import {
  advanceAuraMeter,
  aggregateModifiers,
  BASE_AURA_DURATION,
  BASE_VENUS_DURABILITY,
  buildLeaderboardPayload,
  calculateCatchScore,
  COMBO_DECAY_WINDOW,
  computeAdaptiveSpawnDelay,
  computeEcosystemBonus,
  computeMultiCatchBonus,
  computeSlingshotVelocity,
  computeSunFactor,
  computeSynergyBonus,
  createSeededRng,
  DIFFICULTY_CONFIG,
  FIXED_DT,
  getWaveSeasonSpeed,
  MAX_WAVE,
  NECTAR_LURE_COOLDOWN,
  NECTAR_LURE_DURATION,
  NECTAR_LURE_RADIUS,
  preserveSurvivingEnemiesForNextWave,
  resolveDropCollection,
  resolveVenusSnap,
  SARRACENIA_QUICK_COOLDOWN,
  SLINGSHOT_GRAVITY,
  WORLD_H,
  WORLD_W,
} from './rules';
import {
  clearRunCheckpoint,
  loadUxPreferences,
  recordDailyBestScore,
  RunCheckpoint,
  saveRunCheckpoint,
  saveUxPreferences,
  UxPreferences,
} from './runCheckpoint';
import { getTutorialStepText } from './tutorialController';
import {
  AggregatedModifiers,
  BugEntity,
  CapturePlantSource,
  DropKind,
  EndRunSnapshot,
  EnemyPolicy,
  HudSnapshot,
  MicrogameRuntime,
  MucilageZone,
  NectarLure,
  NepenthesCatcher,
  ParticleShape,
  PinguiculaSpot,
  ResourceDrop,
  SarraceniaPitcher,
  ScreenMode,
  SlingshotState,
  VenusTrap,
} from './types';
import { VfxPool } from './vfxPool';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunFinished: (result: EndRunSnapshot) => void;
  onAchievementUnlocked: (id: string) => void;
  onHerbarioUnlocked?: (id: string) => void;
}

export class ViveroGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private loopTimerId: number | null = null;
  private lastFrameMs = 0;
  private accumulator = 0;
  private fpsSamples = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  public readonly audio = new GameAudio();
  private callbacks: EngineCallbacks;
  private reducedMotion = false;
  private vp: ViewportTransform = computeViewportTransform(960, 600);

  // State machine
  private screen: ScreenMode = 'TITLE';
  private screenBeforePause: ScreenMode = 'PLAYING';
  private simTime = 0;
  private runElapsedSec = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private damageFlash = 0;
  private dehydrationTimer = 0;
  private hudEmitTimer = 0;
  private pendingDefeatTimer = 0;
  private pendingDefeat = false;

  // Player run config & accessibility preferences
  private difficulty: Difficulty = 'normal';
  private companionId: CompanionId = 'ranita_tucu';
  private scenarioId: ScenarioId = DEFAULT_SCENARIO_ID;
  private activePlant: PlantType = 'venus';
  private previousHighScore = 0;
  private invincible = false;
  private usedAdminCheats = false;
  private hasFlungOnce = false;
  private uxPrefs: UxPreferences = loadUxPreferences();
  private dailySeed: string | null = null;
  private runRng: () => number = Math.random;
  private waveClearTransitionTimer = 0;
  private easyQuizPracticeBugs = 0;
  private easyQuizRushTimer = 0;

  // Run progression & meters
  private wave = 1;
  private season: SeasonId = 'primavera';
  private waveKills = 0;
  private waveTargetKills = 7;
  private waveEmptySnaps = 0;
  private waveDamageTaken = 0;
  private winterBonusActive = false;
  private totalEmptySnaps = 0;
  private totalEnemiesDefeated = 0;
  private totalDamageTaken = 0;
  private goodWaterCollected = 0;
  private sarraceniaDunks = 0;
  private nepenthesPureWaters = 0;
  private pinguiculaSlaps = 0;
  private miniBossesDefeated = 0;
  private missionsCompleted = 0;
  private waveMission: WaveMissionState | null = null;
  private capturesByPlant: Record<PlantType, number> = {
    venus: 0,
    drosera: 0,
    sarracenia: 0,
    nepenthes: 0,
    pinguicula: 0,
  };
  private lastDamageCause: DefeatCause = 'bugs';
  private companionHappyTimer = 0;
  private hp = 5;
  private maxHp = 5;
  private water = 80;
  private sun = 75;
  private dayPhase = 0.24; // luminous golden-morning Tucumán spring light on Title screen
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboDecayTimer = 0;
  private comboPlants: string[] = [];
  private aura = 0;
  private auraReady = false;
  private auraActive = false;
  private auraTimeLeft = 0;
  private auraPhrase = '';
  private nectarLure: NectarLure | null = null;
  private nectarCooldown = 0;
  private ownedCards: MemeCard[] = [];
  private cardChoices: MemeCard[] = [];
  private activeCultivars: ActiveCultivars = {};
  private evolutionChoices: CultivarDefinition[] = [];
  private activeRelicId: RelicId | null = null;
  private activeMutators: MutatorId[] = [];
  private mutatorSummary: MutatorSummary = computeMutatorSummary([]);
  private mods: AggregatedModifiers = aggregateModifiers('ranita_tucu', []);
  private bannerText = '';
  private bannerTimer = 0;
  private lastUnlockedAchievement: string | null = null;
  private activeBotanyChallenge: BotanyChallenge | null = null;
  private botanyChallengeAnswered = false;
  private usedBotanyChallengeIds: string[] = [];
  private botanyQuizCorrect = 0;
  private botanyQuizAnswered = 0;
  private seenBotanyLessons = new Set<string>();

  // Tutorial state
  private tutorialStep = 0;
  private tutorialTimeLeft = 60;
  private tutorialProgress = 0;

  // Microgame state
  private microgame: MicrogameRuntime | null = null;
  private microgameCounter = 0;

  // Entities & zero-GC pools
  private nextId = 1;
  private traps: VenusTrap[] = [];
  private mucilage: MucilageZone[] = [];
  private sarracenias: SarraceniaPitcher[] = [];
  private nepenthes: NepenthesCatcher = {
    x: 500,
    y: 210,
    targetX: 500,
    width: 84,
    height: 70,
    swayAngle: 0,
    swayVel: 0,
    catchFlash: 0,
    squash: 0,
  };
  private pinguiculas: PinguiculaSpot[] = [];
  private bugs: BugEntity[] = [];
  private drops: ResourceDrop[] = [];
  private readonly vfx = new VfxPool();
  private slingshot: SlingshotState = {
    active: false,
    bugId: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    powerMult: 1,
  };

  // Spawners & timers
  private bugSpawnTimer = 1.2;
  private dropSpawnTimer = 3.5;
  private gnatSpawnTimer = 5.5;
  private companionCatchTimer = 8;
  private companionHop = 0;
  private bossSpawnedForWave = false;
  private mucilagePaintCooldown = 0;
  private sarraceniaQuickCooldown = 0;
  private trailSampleTimer = 0;

  // Input state
  private keysHeld = new Set<string>();
  private pointerDown = false;
  private draggingNepenthesDirectly = false;
  private activePointerId: number | null = null;
  private pointerWorldX = 500;
  private pointerWorldY = 300;
  private hoverTrapId: number | null = null;
  private hoverBugId: number | null = null;
  private microJustClicked = false;
  private microActionJustPressed = false;
  private readonly gamepad = new GamepadController();
  private gamepadSnap: GamepadSnapshot = createEmptyGamepadSnapshot();
  private gamepadCursorActive = false;
  private gamepadSlingshotActive = false;
  private lastGamepadConnected = false;

  // Bound DOM listeners for cleanup
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerCancel: (e: PointerEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundGamepadChange: () => void;
  private boundTouchPrevent: (e: TouchEvent) => void;
  private boundViewportResize: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks, initialHighScore = 0) {
    this.canvas = canvas;
    const isHeadless =
      typeof navigator !== 'undefined' && /HeadlessChrome/i.test(navigator.userAgent || '');
    const context = canvas.getContext('2d', {
      alpha: false,
      willReadFrequently: isHeadless,
    });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.previousHighScore = initialHighScore;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    this.initGreenhouseLayout();
    this.seedAmbientTitleBugs();

    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundPointerCancel = this.onPointerCancel.bind(this);
    this.boundWheel = this.onWheel.bind(this);
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundBlur = () => {
      this.keysHeld.clear();
      this.pointerDown = false;
      this.draggingNepenthesDirectly = false;
      this.releaseCapturedPointer();
      this.slingshot.active = false;
      this.slingshot.bugId = null;
    };
    this.boundGamepadChange = () => {
      this.pollGamepadFrame(0);
    };
    this.boundTouchPrevent = (e: TouchEvent) => {
      // Prevent iPadOS/Android tablet Safari/Chrome from stealing drags for scroll/zoom
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    this.boundViewportResize = () => {
      this.handleResize();
    };

    this.attachListeners();
    this.handleResize();
    this.startLoop();
  }

  private attachListeners(): void {
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    this.canvas.addEventListener('lostpointercapture', this.boundPointerCancel);
    this.canvas.addEventListener('touchstart', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('touchmove', this.boundTouchPrevent, { passive: false });
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerCancel);
    this.canvas.addEventListener('wheel', this.boundWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('gamepadconnected', this.boundGamepadChange);
    window.addEventListener('gamepaddisconnected', this.boundGamepadChange);
    window.addEventListener('orientationchange', this.boundViewportResize);
    window.addEventListener('resize', this.boundViewportResize);
    window.visualViewport?.addEventListener('resize', this.boundViewportResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.loopTimerId !== null) {
      window.clearTimeout(this.loopTimerId);
      this.loopTimerId = null;
    }
    this.audio.dispose();
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    this.canvas.removeEventListener('lostpointercapture', this.boundPointerCancel);
    this.canvas.removeEventListener('touchstart', this.boundTouchPrevent);
    this.canvas.removeEventListener('touchmove', this.boundTouchPrevent);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerCancel);
    this.canvas.removeEventListener('wheel', this.boundWheel);
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('gamepadconnected', this.boundGamepadChange);
    window.removeEventListener('gamepaddisconnected', this.boundGamepadChange);
    window.removeEventListener('orientationchange', this.boundViewportResize);
    window.removeEventListener('resize', this.boundViewportResize);
    window.visualViewport?.removeEventListener('resize', this.boundViewportResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private handleResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || window.innerWidth));
    const cssH = Math.max(240, Math.round(rect.height || window.innerHeight));
    const isTouchCapable =
      cssW < 1024 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    const dpr = Math.min(window.devicePixelRatio || 1, isTouchCapable ? 1.5 : 2);

    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isTwoRowTop = cssW < 1024;
    const topSafe = this.screen === 'TITLE' ? 20 : isTwoRowTop ? 114 : 72;
    const bottomSafe = this.screen === 'TITLE' ? 20 : isTwoRowTop ? 88 : 86;
    this.vp = computeViewportTransform(cssW, cssH, topSafe, bottomSafe);
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.vp.offsetX) / this.vp.scale,
      y: (sy - this.vp.offsetY) / this.vp.scale,
    };
  }

  private clearTransientFx(): void {
    this.vfx.clearTransient();
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.damageFlash = 0;
    this.dehydrationTimer = 0;
    this.companionHop = 0;
    this.hoverTrapId = null;
    this.hoverBugId = null;
    this.slingshot.active = false;
    this.slingshot.bugId = null;
  }

  private initGreenhouseLayout(): void {
    const maxDur = BASE_VENUS_DURABILITY + this.mods.venusDurabilityBonus;
    this.traps = [
      {
        id: 1,
        x: 295,
        y: 446,
        radius: 48,
        state: 'open',
        stateTimer: 0,
        maxStateTimer: 5.2,
        durability: maxDur,
        maxDurability: maxDur,
        triggerTouches: 0,
        triggerResetTimer: 0,
        snapAnim: 0,
        squash: 0,
        flashTimer: 0,
        hoveredBugId: null,
      },
      {
        id: 2,
        x: 500,
        y: 446,
        radius: 48,
        state: 'open',
        stateTimer: 0,
        maxStateTimer: 5.2,
        durability: maxDur,
        maxDurability: maxDur,
        triggerTouches: 0,
        triggerResetTimer: 0,
        snapAnim: 0,
        squash: 0,
        flashTimer: 0,
        hoveredBugId: null,
      },
      {
        id: 3,
        x: 705,
        y: 446,
        radius: 48,
        state: 'open',
        stateTimer: 0,
        maxStateTimer: 5.2,
        durability: maxDur,
        maxDurability: maxDur,
        triggerTouches: 0,
        triggerResetTimer: 0,
        snapAnim: 0,
        squash: 0,
        flashTimer: 0,
        hoveredBugId: null,
      },
    ];

    this.sarracenias = [
      { id: 1, side: 'left', x: 96, y: 372, mouthRadius: 46, swallowAnim: 0 },
      { id: 2, side: 'right', x: 904, y: 372, mouthRadius: 46, swallowAnim: 0 },
    ];

    this.nepenthes = {
      x: 500,
      y: 210,
      targetX: 500,
      width: 84,
      height: 70,
      swayAngle: 0,
      swayVel: 0,
      catchFlash: 0,
      squash: 0,
    };

    this.pinguiculas = [
      { id: 1, x: 220, y: 545, gnatActive: false, gnatTimer: 0, gnatMaxTime: 4, gnatTelegraph: 0, hitFlash: 0, squash: 0 },
      { id: 2, x: 405, y: 545, gnatActive: false, gnatTimer: 0, gnatMaxTime: 4, gnatTelegraph: 0, hitFlash: 0, squash: 0 },
      { id: 3, x: 595, y: 545, gnatActive: false, gnatTimer: 0, gnatMaxTime: 4, gnatTelegraph: 0, hitFlash: 0, squash: 0 },
      { id: 4, x: 780, y: 545, gnatActive: false, gnatTimer: 0, gnatMaxTime: 4, gnatTelegraph: 0, hitFlash: 0, squash: 0 },
    ];
  }

  private seedAmbientTitleBugs(): void {
    this.bugs = [];
    const showcase: Array<{ kind: BugEntity['kind']; x: number; y: number; vx: number }> = [
      { kind: 'mosca_comun', x: 185, y: 342, vx: 56 },
      { kind: 'avispita_caida', x: 355, y: 368, vx: -52 },
      { kind: 'nyan_fly', x: 645, y: 336, vx: 60 },
      { kind: 'mosquito_bizarrap', x: 815, y: 362, vx: -58 },
      { kind: 'mosca_comun', x: 500, y: 382, vx: 46 },
    ];
    for (let i = 0; i < showcase.length; i++) {
      const s = showcase[i];
      this.bugs.push({
        id: this.nextId++,
        kind: s.kind,
        policy: 'sine_cruiser',
        x: s.x,
        y: s.y,
        vx: s.vx,
        vy: 0,
        radius: 17,
        hp: 1,
        maxHp: 1,
        speed: 65,
        age: i * 0.9,
        phase: i * 1.35,
        targetTrapId: null,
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
        points: 50,
        trail: [],
      });
    }
  }

  // ===== PUBLIC CONTROL API FOR REACT SHELL =====

  public setScreen(screen: ScreenMode): void {
    this.screen = screen;
    if (screen === 'TITLE') {
      this.audio.stopMusic();
      this.season = 'primavera';
      this.dayPhase = 0.24;
      this.microgame = null;
      this.waveMission = null;
      this.bannerText = '';
      this.bannerTimer = 0;
      this.clearTransientFx();
      this.initGreenhouseLayout();
      this.seedAmbientTitleBugs();
    }
    this.handleResize();
    this.emitHudSnapshot();
  }

  public getUxPreferences(): UxPreferences {
    return { ...this.uxPrefs };
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.uxPrefs = { ...this.uxPrefs, hapticsEnabled: enabled };
    saveUxPreferences(this.uxPrefs);
    this.emitHudSnapshot();
  }

  public setHighContrast(enabled: boolean): void {
    this.uxPrefs = { ...this.uxPrefs, highContrast: enabled };
    saveUxPreferences(this.uxPrefs);
    this.emitHudSnapshot();
  }

  public setEasyReading(enabled: boolean): void {
    this.uxPrefs = { ...this.uxPrefs, easyReading: enabled };
    saveUxPreferences(this.uxPrefs);
    this.emitHudSnapshot();
  }

  public setScenarioPreview(scenarioId: ScenarioId): void {
    if (this.screen === 'TITLE' || this.screen === 'SETUP') {
      this.scenarioId = scenarioId;
      this.emitHudSnapshot();
    }
  }

  public startNewRun(options: {
    difficulty: Difficulty;
    companionId: CompanionId;
    scenarioId?: ScenarioId;
    withTutorial: boolean;
    highScore?: number;
    dailySeed?: string | null;
    relicId?: RelicId | null;
    mutators?: MutatorId[];
  }): void {
    clearRunCheckpoint();
    this.difficulty = options.difficulty;
    this.companionId = options.companionId;
    this.scenarioId = options.scenarioId ?? DEFAULT_SCENARIO_ID;
    this.dailySeed = options.dailySeed ?? null;
    this.runRng = this.dailySeed ? createSeededRng(this.dailySeed) : Math.random;
    this.waveClearTransitionTimer = 0;
    this.easyQuizPracticeBugs = 0;
    this.easyQuizRushTimer = 0;

    if (typeof options.highScore === 'number') {
      this.previousHighScore = Math.max(this.previousHighScore, options.highScore);
    }

    const playedCompanions = recordCompanionPlayed(this.companionId);
    if (playedCompanions.length >= 3) {
      this.tryUnlockAchievement('trio_companeros');
    }

    this.ownedCards = [];
    this.cardChoices = [];
    this.activeCultivars = {};
    this.evolutionChoices = [];
    this.activeRelicId = options.relicId ?? null;
    this.activeMutators = options.mutators ? [...options.mutators] : [];
    this.mutatorSummary = computeMutatorSummary(this.activeMutators);
    this.refreshModifiers();

    const diffCfg = DIFFICULTY_CONFIG[this.difficulty];
    const relic = getRelicById(this.activeRelicId);
    this.maxHp = diffCfg.startingHp + this.mods.maxHpBonus;
    this.hp = this.maxHp;
    this.water = relic?.startingWater ?? 85;
    this.sun = 80;
    this.dayPhase = 0.2;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboDecayTimer = 0;
    this.comboPlants = [];
    this.aura = 0;
    this.auraReady = false;
    this.auraActive = false;
    this.auraTimeLeft = 0;
    this.auraPhrase = '';
    this.nectarLure = null;
    this.nectarCooldown = 0;
    this.gamepadSlingshotActive = false;
    this.runElapsedSec = 0;
    this.totalEnemiesDefeated = 0;
    this.totalDamageTaken = 0;
    this.goodWaterCollected = 0;
    this.sarraceniaDunks = 0;
    this.nepenthesPureWaters = 0;
    this.pinguiculaSlaps = 0;
    this.miniBossesDefeated = 0;
    this.missionsCompleted = 0;
    this.waveMission = null;
    this.capturesByPlant = {
      venus: 0,
      drosera: 0,
      sarracenia: 0,
      nepenthes: 0,
      pinguicula: 0,
    };
    this.lastDamageCause = 'bugs';
    this.companionHappyTimer = 0;
    this.totalEmptySnaps = 0;
    this.waveEmptySnaps = 0;
    this.waveDamageTaken = 0;
    this.winterBonusActive = false;
    this.pendingDefeat = false;
    this.pendingDefeatTimer = 0;
    this.microgame = null;
    this.microgameCounter = 0;
    this.activePlant = 'venus';
    this.bannerText = '';
    this.bannerTimer = 0;
    this.activeBotanyChallenge = null;
    this.botanyChallengeAnswered = false;
    this.usedBotanyChallengeIds = [];
    this.botanyQuizCorrect = 0;
    this.botanyQuizAnswered = 0;
    this.seenBotanyLessons.clear();
    this.accumulator = 0;
    this.keysHeld.clear();
    this.pointerDown = false;
    this.releaseCapturedPointer();
    this.usedAdminCheats = this.invincible;
    this.hasFlungOnce = false;
    this.mucilage = [];
    this.drops = [];
    this.bugs = [];

    this.clearTransientFx();
    this.initGreenhouseLayout();
    this.audio.setSeason('primavera');
    this.audio.setMusicMode('normal');
    this.audio.startMusic();

    if (options.withTutorial) {
      this.startTutorial();
    } else {
      this.beginWave(1);
    }
  }

  public resumeFromCheckpoint(cp: RunCheckpoint, highScore = 0): void {
    this.difficulty = cp.difficulty;
    this.companionId = cp.companionId;
    this.scenarioId = cp.scenarioId ?? DEFAULT_SCENARIO_ID;
    this.dailySeed = cp.dailySeed;
    this.runRng = this.dailySeed ? createSeededRng(`${this.dailySeed}:w${cp.wave}`) : Math.random;
    this.previousHighScore = Math.max(this.previousHighScore, highScore);
    this.waveClearTransitionTimer = 0;
    this.easyQuizPracticeBugs = 0;
    this.easyQuizRushTimer = 0;

    this.ownedCards = cp.ownedCardIds
      .map((id) => MEME_CARDS.find((c) => c.id === id))
      .filter((c): c is MemeCard => Boolean(c));
    this.cardChoices = [];
    this.activeRelicId = cp.activeRelicId ?? null;
    this.activeMutators = cp.activeMutators ? [...cp.activeMutators] : [];
    this.activeCultivars = cp.activeCultivars ? { ...cp.activeCultivars } : {};
    this.evolutionChoices = [];
    this.mutatorSummary = computeMutatorSummary(this.activeMutators);
    this.refreshModifiers();

    this.maxHp = cp.maxHp;
    this.hp = Math.min(this.maxHp, Math.max(1, cp.hp));
    this.water = cp.water;
    this.sun = cp.sun;
    this.dayPhase = 0.24;
    this.score = cp.score;
    this.combo = 0;
    this.maxCombo = cp.maxCombo;
    this.comboDecayTimer = 0;
    this.comboPlants = [];
    this.aura = 0;
    this.auraReady = false;
    this.auraActive = false;
    this.auraTimeLeft = 0;
    this.auraPhrase = '';
    this.nectarLure = null;
    this.nectarCooldown = 0;
    this.gamepadSlingshotActive = false;
    this.runElapsedSec = cp.elapsedSec;
    this.totalEnemiesDefeated = cp.enemiesDefeated;
    this.totalDamageTaken = cp.damageTaken;
    this.goodWaterCollected = 0;
    this.sarraceniaDunks = 0;
    this.nepenthesPureWaters = 0;
    this.pinguiculaSlaps = 0;
    this.miniBossesDefeated = 0;
    this.missionsCompleted = 0;
    this.waveMission = null;
    this.capturesByPlant = {
      venus: 0,
      drosera: 0,
      sarracenia: 0,
      nepenthes: 0,
      pinguicula: 0,
    };
    this.lastDamageCause = 'bugs';
    this.companionHappyTimer = 0;
    this.totalEmptySnaps = 0;
    this.waveEmptySnaps = 0;
    this.waveDamageTaken = 0;
    this.pendingDefeat = false;
    this.pendingDefeatTimer = 0;
    this.microgame = null;
    this.microgameCounter = Math.floor((cp.wave - 1) / 3);
    this.activePlant = 'venus';
    this.activeBotanyChallenge = null;
    this.botanyChallengeAnswered = false;
    this.usedBotanyChallengeIds = [];
    this.botanyQuizCorrect = 0;
    this.botanyQuizAnswered = 0;
    this.seenBotanyLessons.clear();
    this.accumulator = 0;
    this.keysHeld.clear();
    this.pointerDown = false;
    this.releaseCapturedPointer();
    this.usedAdminCheats = this.invincible;
    this.hasFlungOnce = false;
    this.mucilage = [];
    this.drops = [];
    this.bugs = [];

    this.clearTransientFx();
    this.initGreenhouseLayout();
    this.audio.setMusicMode('normal');
    this.audio.startMusic();
    this.beginWave(cp.wave);
  }

  private startTutorial(): void {
    this.screen = 'TUTORIAL';
    this.season = 'primavera';
    this.wave = 1;
    this.tutorialStep = 0;
    this.tutorialTimeLeft = 60;
    this.tutorialProgress = 0;
    this.waveMission = null;
    this.bugs = [];
    this.drops = [];
    this.mucilage = [];
    this.activePlant = 'venus';
    this.nepenthes.x = 830;
    this.nepenthes.targetX = 830;
    this.spawnBug('mosca_comun', 360, 290, 2);
    this.showBanner('¡Tutorial del Vivero! Esperá 2 toques en la Venus y hacé clic');
    this.handleResize();
    this.emitHudSnapshot();
  }

  public skipTutorial(): void {
    if (this.screen === 'TUTORIAL') {
      this.audio.playSfx('click');
      this.beginWave(1);
    }
  }

  public beginWave(waveNum: number, options?: { preserveEntities?: boolean }): void {
    const preserve = Boolean(options?.preserveEntities);
    this.wave = Math.max(1, Math.min(MAX_WAVE, waveNum));
    const def = getWaveDefinition(this.wave);
    this.season = def.season;
    this.waveKills = 0;
    const extraPracticeBugs = this.easyQuizPracticeBugs;
    this.easyQuizPracticeBugs = 0;
    this.easyQuizRushTimer = extraPracticeBugs > 0 ? 8.0 : 0;
    this.waveTargetKills = def.targetKills + extraPracticeBugs;
    this.waveClearTransitionTimer = 0;
    this.waveEmptySnaps = 0;
    this.waveDamageTaken = 0;
    this.bossSpawnedForWave = false;
    this.waveMission = createWaveMission(this.wave, {
      hasSoilGnats: def.enemies.includes('mosquita_sustrato'),
      rng: this.runRng,
    });
    if (preserve) {
      this.bugs = preserveSurvivingEnemiesForNextWave(this.bugs);
      // Keep active drops and Drosera mucilage zones alive across card choice!
      this.bugSpawnTimer = Math.max(this.bugSpawnTimer, 0.9);
    } else {
      this.bugs = [];
      this.drops = [];
      this.mucilage = [];
      this.bugSpawnTimer = 0.8;
      this.dropSpawnTimer = 3.2;
      this.gnatSpawnTimer = 4.6;
    }
    this.slingshot.active = false;
    this.slingshot.bugId = null;
    this.dehydrationTimer = 0;
    this.screen = 'PLAYING';
    this.applyModifiersToPlants();

    // Real botany: Winter latency puts 2 Venus traps to sleep (dormancy)!
    const isWinter = SEASONS[this.season].dormancyActive;
    this.winterBonusActive = isWinter;
    for (let i = 0; i < this.traps.length; i++) {
      const trap = this.traps[i];
      trap.snapAnim = 0;
      trap.squash = 0;
      if (isWinter && (i === 0 || i === 2)) {
        trap.state = 'dormant';
        trap.triggerTouches = 0;
      } else if (!preserve || trap.state === 'dormant') {
        trap.state = 'open';
        trap.durability = trap.maxDurability;
        trap.triggerTouches = 0;
      } else {
        // Seamless transition: top up durability on active traps without breaking live trigger hairs
        trap.durability = trap.maxDurability;
      }
    }
    if (!preserve) {
      for (const spot of this.pinguiculas) {
        spot.gnatActive = false;
        spot.gnatTelegraph = 0;
        spot.squash = 0;
      }
    }

    if (this.wave === 6) this.tryUnlockAchievement('verano_45');
    if (this.wave === 16) this.tryUnlockAchievement('latencia_pro');

    if (this.wave >= 2 && !this.usedAdminCheats) {
      saveRunCheckpoint({
        wave: this.wave,
        score: Math.round(this.score),
        hp: this.hp,
        maxHp: this.maxHp,
        water: Math.round(this.water),
        sun: Math.round(this.sun),
        maxCombo: this.maxCombo,
        elapsedSec: this.runElapsedSec,
        enemiesDefeated: this.totalEnemiesDefeated,
        damageTaken: this.totalDamageTaken,
        difficulty: this.difficulty,
        companionId: this.companionId,
        scenarioId: this.scenarioId,
        ownedCardIds: this.ownedCards.map((c) => c.id),
        dailySeed: this.dailySeed,
        activeRelicId: this.activeRelicId,
        activeMutators: [...this.activeMutators],
        activeCultivars: { ...this.activeCultivars },
        savedAt: new Date().toISOString(),
      });
    }

    this.audio.setSeason(this.season);
    this.audio.setTempoBoost(SEASONS[this.season].speedMult);
    this.syncMusicMode();
    const scenarioMeta = getScenarioById(this.scenarioId);
    const practiceNote =
      this.easyQuizRushTimer > 0 ? ' · Práctica extra (+2 insectos)' : '';
    this.showBanner(
      `Oleada ${this.wave}/20 · ${SEASONS[this.season].name} (${scenarioMeta.shortName}): ${def.title}${
        this.dailySeed ? ' · Desafío Diario' : ''
      }${practiceNote}`
    );
    if (this.wave === 16) {
      this.showBotanyLessonOnce(
        'winter_dormancy',
        'Dato real: En invierno, Venus y Sarracenia entran en latencia; Nepenthes es tropical y sigue activa.'
      );
    }
    this.handleResize();
    this.emitHudSnapshot();
  }

  public selectPlant(plant: PlantType): void {
    this.activePlant = plant;
    this.slingshot.active = false;
    this.slingshot.bugId = null;
    this.audio.playSfx('click');
    this.emitHudSnapshot();
  }

  public pauseGame(): void {
    if (this.screen === 'PLAYING' || this.screen === 'TUTORIAL' || this.screen === 'MICROGAME') {
      this.screenBeforePause = this.screen;
      this.screen = 'PAUSED';
      this.keysHeld.clear();
      this.pointerDown = false;
      this.slingshot.active = false;
      this.slingshot.bugId = null;
      this.audio.pauseMusic();
      this.emitHudSnapshot();
    }
  }

  public resumeGame(): void {
    if (this.screen === 'PAUSED') {
      this.screen = this.screenBeforePause;
      this.lastFrameMs = performance.now();
      this.accumulator = 0;
      this.audio.startMusic();
      this.emitHudSnapshot();
    }
  }

  public togglePause(): void {
    if (this.screen === 'PAUSED') this.resumeGame();
    else this.pauseGame();
  }

  public deployNectarLure(xOverride?: number, yOverride?: number): boolean {
    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') return false;
    if (this.nectarCooldown > 0) return false;
    const x = Math.max(120, Math.min(WORLD_W - 120, xOverride ?? this.pointerWorldX));
    const y = Math.max(120, Math.min(455, yOverride ?? this.pointerWorldY));
    this.nectarLure = {
      x,
      y,
      radius: NECTAR_LURE_RADIUS,
      life: NECTAR_LURE_DURATION,
      maxLife: NECTAR_LURE_DURATION,
      pulsePhase: 0,
    };
    this.nectarCooldown = NECTAR_LURE_COOLDOWN;
    this.audio.playSfx('water_good', 3, x);
    this.vibrate(20);
    this.spawnImpactRing(x, y, '#F59E0B', 110);
    this.spawnParticles(x, y, '#FFE066', 14, 'nectar');
    this.spawnFloatingText(x, y - 28, '¡NÉCTAR SEÑUELO!', '#FFE066', 1.08);
    this.showBotanyLessonOnce(
      'nectar_lure',
      'Dato real: Venus, Sarracenia y Nepenthes secretan néctar en los bordes de sus trampas para atraer presas.'
    );
    this.emitHudSnapshot();
    return true;
  }

  public activateAuraOverdrive(): boolean {
    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') return false;
    if (!this.auraReady || this.auraActive) return false;
    this.auraReady = false;
    this.auraActive = true;
    this.aura = 100;
    this.auraTimeLeft = BASE_AURA_DURATION + this.mods.auraDurationBonus;
    this.auraPhrase = getRandomJoke({ kind: 'aura' }).text;
    this.audio.playSfx('aura_start');
    this.vibrate([25, 30, 45]);
    this.syncMusicMode();
    this.hitstopTimer = 0.065;
    this.addTrauma(0.45);
    this.spawnImpactRing(500, 310, '#65C466', 240);
    this.spawnImpactRing(500, 310, '#FFE066', 165);
    this.spawnParticles(500, 310, '#65C466', 24, 'star');
    this.spawnFloatingText(500, 250, '¡PULSO DE FOTOSÍNTESIS!', '#65C466', 1.24);
    for (const bug of this.bugs) {
      if (!bug.dying) {
        bug.stickyTimer = Math.max(bug.stickyTimer, 2.0);
        bug.slowedFactor = Math.min(bug.slowedFactor, 0.55);
      }
    }
    this.tryUnlockAchievement('modo_aura');
    this.emitHudSnapshot();
    return true;
  }

  private refreshModifiers(): void {
    this.mods = aggregateModifiers(this.companionId, this.ownedCards, {
      relicId: this.activeRelicId,
      cultivars: this.activeCultivars,
      mutators: this.activeMutators,
    });
  }

  private getActiveWindAccelX(): number {
    const scenarioWind = getScenarioById(this.scenarioId).mechanics.ambientWindAccelX;
    const totalWind = this.mutatorSummary.windAccelX + scenarioWind;
    if (totalWind === 0) return 0;
    // Smooth periodic wind gusts (alternating direction gently over ~14s so players can read & adapt!)
    const gust = Math.sin(this.simTime * 0.45);
    return totalWind * (gust >= 0 ? 0.85 : -0.85);
  }

  public chooseMemeCard(cardId: string): void {
    if (this.screen !== 'CARD_CHOICE') return;
    const picked = this.cardChoices.find((c) => c.id === cardId);
    if (!picked) return;

    this.ownedCards.push(picked);
    this.refreshModifiers();
    this.applyModifiersToPlants();

    if (picked.effect.maxHpBonus) {
      this.maxHp += picked.effect.maxHpBonus;
      this.hp = Math.min(this.maxHp, this.hp + picked.effect.maxHpBonus);
    }
    if (picked.effect.healNow) {
      this.hp = Math.min(this.maxHp, this.hp + picked.effect.healNow);
    }

    this.audio.playSfx('card_pick');
    this.activeBotanyChallenge = null;
    this.botanyChallengeAnswered = false;

    // Real Botanical Cultivar Evolution milestone right after clearing Seasonal Bosses (Waves 5, 10, 15)!
    const evoOptions = getEvolutionChoicesForWave(this.wave);
    if (evoOptions.length > 0 && !this.activeCultivars[evoOptions[0].plant]) {
      this.evolutionChoices = evoOptions;
      this.screen = 'EVOLUTION_CHOICE';
      this.emitHudSnapshot();
      return;
    }

    this.proceedAfterPostWaveChoices();
  }

  public answerBotanyChallenge(optionIndex: number): {
    correct: boolean;
    skipped: boolean;
    explanation: string;
    easyConsequenceApplied: boolean;
  } | null {
    if (
      this.screen !== 'BOTANY_QUIZ' ||
      !this.activeBotanyChallenge ||
      this.botanyChallengeAnswered
    ) {
      return null;
    }
    this.botanyChallengeAnswered = true;
    this.botanyQuizAnswered += 1;
    const correct = optionIndex === this.activeBotanyChallenge.correctIndex;
    let easyConsequenceApplied = false;
    if (correct) {
      this.botanyQuizCorrect += 1;
      this.score += BOTANY_BONUS_REWARD.score;
      this.water = Math.min(100, this.water + BOTANY_BONUS_REWARD.water);
      this.addAuraGain(BOTANY_BONUS_REWARD.aura, 500, 260);
      if (this.botanyQuizCorrect >= 3) {
        this.tryUnlockAchievement('botanico_sabio');
      }
      this.audio.playSfx('wave_clear');
    } else {
      // On Easy difficulty, answering wrong adds +2 extra practice insects in the next wave
      // WITHOUT modifying points, HP, water, nectar, or aura!
      if (this.difficulty === 'easy') {
        this.easyQuizPracticeBugs = 2;
        easyConsequenceApplied = true;
      }
      this.audio.playSfx('click');
    }
    const explanation = this.activeBotanyChallenge.explanation;
    this.emitHudSnapshot();
    return { correct, skipped: false, explanation, easyConsequenceApplied };
  }

  public skipBotanyChallenge(): {
    correct: boolean;
    skipped: boolean;
    explanation: string;
    easyConsequenceApplied: boolean;
  } | null {
    if (
      this.screen !== 'BOTANY_QUIZ' ||
      !this.activeBotanyChallenge ||
      this.botanyChallengeAnswered
    ) {
      return null;
    }
    this.botanyChallengeAnswered = true;
    this.audio.playSfx('click');
    const explanation = this.activeBotanyChallenge.explanation;
    this.emitHudSnapshot();
    return {
      correct: false,
      skipped: true,
      explanation,
      easyConsequenceApplied: false,
    };
  }

  public proceedFromBotanyQuizToCards(): void {
    if (this.screen !== 'BOTANY_QUIZ') return;
    this.audio.playSfx('click');
    this.screen = 'CARD_CHOICE';
    this.emitHudSnapshot();
  }

  public chooseCultivar(cultivarId: CultivarId): void {
    if (this.screen !== 'EVOLUTION_CHOICE') return;
    const picked = this.evolutionChoices.find((c) => c.id === cultivarId);
    if (!picked) return;

    this.activeCultivars = {
      ...this.activeCultivars,
      [picked.plant]: picked.id,
    };
    this.evolutionChoices = [];
    this.refreshModifiers();
    this.applyModifiersToPlants();

    if (picked.effect.maxHpBonus) {
      this.maxHp += picked.effect.maxHpBonus;
      this.hp = Math.min(this.maxHp, this.hp + picked.effect.maxHpBonus);
    }
    if (picked.effect.healNow) {
      this.hp = Math.min(this.maxHp, this.hp + picked.effect.healNow);
    }

    this.audio.playSfx('aura_start');
    this.spawnFloatingText(500, 260, `¡EVOLUCIÓN: ${picked.name}!`, picked.accentColor, 1.25);
    this.proceedAfterPostWaveChoices();
  }

  private proceedAfterPostWaveChoices(): void {
    const prevWaveDef = getWaveDefinition(this.wave);
    if (prevWaveDef.hasMicrogameAfter) {
      this.startMicrogame();
    } else {
      this.beginWave(this.wave + 1, { preserveEntities: true });
    }
  }

  private startMicrogame(): void {
    this.microgame = createMicrogame(this.microgameCounter++);
    this.screen = 'MICROGAME';
    this.keysHeld.clear();
    this.pointerDown = false;
    this.slingshot.active = false;
    this.slingshot.bugId = null;
    this.microJustClicked = false;
    this.microActionJustPressed = false;
    this.audio.playSfx('boss_alert');
    this.emitHudSnapshot();
  }

  // ===== ADMIN DEBUG ACTIONS (ONLY EXPOSED WHEN isAdmin === true) =====

  public adminSkipWave(): void {
    this.usedAdminCheats = true;
    if (this.screen === 'TUTORIAL') {
      this.beginWave(1);
      return;
    }
    if (this.screen === 'BOTANY_QUIZ') {
      this.proceedFromBotanyQuizToCards();
      return;
    }
    if (this.screen === 'CARD_CHOICE') {
      if (this.cardChoices[0]) this.chooseMemeCard(this.cardChoices[0].id);
      return;
    }
    if (this.screen === 'EVOLUTION_CHOICE') {
      if (this.evolutionChoices[0]) this.chooseCultivar(this.evolutionChoices[0].id);
      return;
    }
    if (this.screen === 'MICROGAME') {
      this.microgame = null;
      this.beginWave(this.wave + 1);
      return;
    }
    if (this.screen === 'PLAYING') {
      if (this.waveClearTransitionTimer > 0) {
        this.waveClearTransitionTimer = 0;
        this.openBotanyQuizScreen();
      } else {
        this.completeCurrentWave();
      }
    }
  }

  public adminToggleInvincible(): void {
    this.invincible = !this.invincible;
    if (this.invincible) this.usedAdminCheats = true;
    this.emitHudSnapshot();
  }

  public adminUnlockRandomCard(): void {
    const unowned = MEME_CARDS.filter((c) => !this.ownedCards.some((o) => o.id === c.id));
    if (unowned.length === 0) return;
    this.usedAdminCheats = true;
    const card = unowned[Math.floor(Math.random() * unowned.length)];
    this.ownedCards.push(card);
    this.refreshModifiers();
    this.applyModifiersToPlants();
    this.showBanner(`[Admin] Carta desbloqueada: ${card.name}`);
    this.emitHudSnapshot();
  }

  public adminTriggerMicrogame(): void {
    if (this.screen === 'PLAYING' || this.screen === 'TUTORIAL') {
      this.usedAdminCheats = true;
      this.startMicrogame();
    }
  }

  private applyModifiersToPlants(): void {
    const newMaxDur = Math.max(2, BASE_VENUS_DURABILITY + this.mods.venusDurabilityBonus);
    const newVenusRadius = Math.round(42 + this.mods.venusRadiusBonus);
    for (const trap of this.traps) {
      const diff = newMaxDur - trap.maxDurability;
      trap.maxDurability = newMaxDur;
      trap.radius = newVenusRadius;
      if (diff > 0) trap.durability = Math.min(newMaxDur, trap.durability + diff);
      else if (trap.durability > newMaxDur) trap.durability = newMaxDur;
    }
    for (const p of this.sarracenias) {
      p.mouthRadius = Math.round(46 * (1 + this.mods.sarraceniaCatchRadiusBonus));
    }
    this.nepenthes.width = Math.round(84 * (1 + this.mods.nepenthesWidthBonus));
    this.slingshot.powerMult = this.mods.sarraceniaPowerMult;
  }

  // ===== MAIN LOOP (FIXED TIMESTEP, MONITOR-HZ INDEPENDENT) =====

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const frameStart = performance.now();
      this.rafId = null;

      const rawDt = Math.min(Math.max(0, (now - this.lastFrameMs) / 1000), 0.05);
      this.lastFrameMs = now;

      // Poll Web Gamepad API every visual frame (handles both menu nav & active gameplay!)
      this.pollGamepadFrame(rawDt);

      this.fpsSamples++;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.round(this.fpsSamples / this.fpsTimer);
        this.fpsSamples = 0;
        this.fpsTimer = 0;
      }

      if (this.screen !== 'PAUSED') {
        this.accumulator += rawDt;
        while (this.accumulator >= FIXED_DT) {
          this.fixedUpdate(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }
      }

      this.render();

      const elapsedMs = performance.now() - frameStart;
      if (elapsedMs > 24) {
        this.loopTimerId = window.setTimeout(() => {
          this.loopTimerId = null;
          this.rafId = requestAnimationFrame(tick);
        }, 16);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private fixedUpdate(dt: number): void {
    this.simTime += dt;

    // Trauma & screen-flash decay in real time
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 2.5);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = '';
    }

    // Drift ambient pollen & update pooled VFX even during hitstop
    this.vfx.update(dt, this.simTime, this.reducedMotion);

    // Title / Setup / Leaderboard ambient living conservatory diorama
    if (this.screen === 'TITLE' || this.screen === 'SETUP' || this.screen === 'LEADERBOARD') {
      this.trailSampleTimer += dt;
      const sampleTrail = this.trailSampleTimer >= 0.032;
      if (sampleTrail) this.trailSampleTimer = 0;

      // Occasional joyful little hop from the bench companion so the cover feels alive
      if (!this.reducedMotion) {
        const hopPhase = this.simTime % 4.2;
        this.companionHop = hopPhase < 0.42 ? Math.sin((hopPhase / 0.42) * Math.PI) * 14 : 0;
      } else {
        this.companionHop = 0;
      }

      for (const trap of this.traps) {
        if (trap.squash > 0) trap.squash = Math.max(0, trap.squash - dt * 2.8);
      }

      for (const bug of this.bugs) {
        bug.age += dt;
        bug.x += bug.vx * dt;
        bug.y += Math.sin(bug.age * 2.8 + bug.phase) * 22 * dt;
        bug.y = Math.max(320, Math.min(395, bug.y));
        if (bug.x < 105 || bug.x > WORLD_W - 105) bug.vx *= -1;
        if (sampleTrail && bug.kind === 'nyan_fly') {
          bug.trail.push({ x: bug.x, y: bug.y });
          if (bug.trail.length > 7) bug.trail.shift();
        }
        // Subtle playful Venus trap excitement bounce when an ambient bug buzzes right overhead
        if (!this.reducedMotion) {
          for (const trap of this.traps) {
            if (Math.abs(bug.x - trap.x) < 28 && Math.abs(bug.y - (trap.y - 52)) < 48 && trap.squash <= 0.01) {
              trap.squash = 0.55;
            }
          }
        }
      }
      this.nepenthes.x = 500 + Math.sin(this.simTime * 0.9) * 180;
      this.nepenthes.swayAngle = Math.cos(this.simTime * 0.9) * 0.45;
      return;
    }

    if (
      this.screen === 'BOTANY_QUIZ' ||
      this.screen === 'CARD_CHOICE' ||
      this.screen === 'EVOLUTION_CHOICE' ||
      this.screen === 'GAME_OVER' ||
      this.screen === 'VICTORY'
    ) {
      return;
    }

    // Microgame update
    if (this.screen === 'MICROGAME' && this.microgame) {
      stepMicrogame(
        this.microgame,
        dt,
        {
          pointerX: this.pointerWorldX,
          pointerY: this.pointerWorldY,
          justClicked: this.microJustClicked,
          keyLeft:
            this.keysHeld.has('ArrowLeft') ||
            this.keysHeld.has('KeyA') ||
            this.gamepadSnap.leftX < -0.3 ||
            this.gamepadSnap.navLeft,
          keyRight:
            this.keysHeld.has('ArrowRight') ||
            this.keysHeld.has('KeyD') ||
            this.gamepadSnap.leftX > 0.3 ||
            this.gamepadSnap.navRight,
          keyActionJustPressed: this.microActionJustPressed,
        },
        (ev: MicrogameFeedbackEvent) => {
          if (ev.kind === 'flap') {
            this.audio.playSfx('flap');
            this.vfx.spawnParticles(ev.x - 10, ev.y + 8, '#FDF6E3', 4, 'circle');
          } else {
            this.audio.playSfx('water_good', this.microgame?.progress ?? 0);
            this.vfx.spawnParticles(
              ev.x,
              ev.y,
              ev.kind === 'perfect' ? '#65C466' : '#FFE066',
              ev.kind === 'perfect' ? 11 : 7,
              'star'
            );
            if (ev.label) {
              this.vfx.spawnFloatingText(
                ev.x,
                ev.y - 12,
                ev.label,
                ev.kind === 'perfect' ? '#65C466' : '#FFE066',
                ev.kind === 'perfect' ? 1.15 : 0.98
              );
            }
          }
        },
        (ev: MicrogameFeedbackEvent) => {
          this.audio.playSfx('water_bad');
          this.addTrauma(0.25);
          this.vfx.spawnParticles(ev.x, ev.y, '#FCA5A5', 6, 'spark');
          if (ev.label) {
            this.vfx.spawnFloatingText(ev.x, ev.y - 10, ev.label, '#FCA5A5', 0.96);
          }
        }
      );
      this.microJustClicked = false;
      this.microActionJustPressed = false;

      if (this.microgame.finished && this.microgame.finishHoldTimer === 0) {
        if (this.microgame.won) {
          this.audio.playSfx('micro_win');
          this.score += 350;
          this.water = Math.min(100, this.water + 25);
          this.vfx.spawnImpactRing(WORLD_W / 2, WORLD_H / 2, '#65C466', 140);
          this.vfx.spawnParticles(WORLD_W / 2, WORLD_H / 2, '#FFE066', 18, 'star');
          this.tryUnlockAchievement('micro_maestro');
        } else {
          this.audio.playSfx('micro_lose');
        }
      }

      if (this.microgame.finished && this.microgame.finishHoldTimer >= 1.1) {
        this.microgame = null;
        this.beginWave(this.wave + 1);
      }

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.1) {
        this.hudEmitTimer = 0;
        this.emitHudSnapshot();
      }
      return;
    }

    // Hitstop freeze for heavy tactile impact
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Brief defeat dramatic beat before showing Game Over modal
    if (this.pendingDefeat) {
      this.pendingDefeatTimer -= dt;
      if (this.pendingDefeatTimer <= 0) {
        this.finishRun(false);
      }
      return;
    }

    const timeScale = this.auraActive ? 0.65 : 1.0;
    const simDt = dt * timeScale;

    if (this.screen === 'PLAYING') {
      this.runElapsedSec += dt;
    }

    // Day/night cycle & Sun/Water meters (with Scenario mechanics!)
    const scenarioMech = getScenarioById(this.scenarioId).mechanics;
    if (scenarioMech.artificialLight) {
      this.dayPhase = 0.25;
    } else {
      this.dayPhase = (this.dayPhase + dt * 0.011) % 1;
    }
    const sunFactor = computeSunFactor(this.dayPhase);
    const seasonMeta = SEASONS[this.season];
    const diffCfg = DIFFICULTY_CONFIG[this.difficulty];

    if (this.easyQuizRushTimer > 0) {
      this.easyQuizRushTimer = Math.max(0, this.easyQuizRushTimer - dt);
    }

    // Brief celebration buffer after wave clear so players notice level-up before modal opens
    if (this.screen === 'PLAYING' && this.waveClearTransitionTimer > 0) {
      this.waveClearTransitionTimer = Math.max(0, this.waveClearTransitionTimer - dt);
      if (this.waveClearTransitionTimer <= 0) {
        this.openBotanyQuizScreen();
        return;
      }
    }

    if (this.screen === 'PLAYING' && this.waveClearTransitionTimer <= 0) {
      const drain =
        1.65 *
        seasonMeta.waterDrainMult *
        diffCfg.waterDrainMult *
        this.mutatorSummary.waterDrainMult *
        scenarioMech.waterDrainMult;
      this.water = Math.max(0, this.water - drain * dt);

      const sunTarget = Math.max(scenarioMech.minSunLevel, 35 + sunFactor * 65);
      const sunRate =
        sunTarget > this.sun
          ? 5.5 * scenarioMech.sunGainMult
          : 3.2 * this.mods.sunDecayMult;
      this.sun +=
        Math.sign(sunTarget - this.sun) * Math.min(Math.abs(sunTarget - this.sun), sunRate * dt);
      if (this.sun < scenarioMech.minSunLevel) {
        this.sun = scenarioMech.minSunLevel;
      }

      // Fixed-rate dehydration accumulator (eliminates multi-tick modulo double-damage bug!)
      if (this.water <= 0.1) {
        this.dehydrationTimer += dt;
        if (this.dehydrationTimer >= 3.8) {
          this.dehydrationTimer = 0;
          this.damageGreenhouse(1, '¡Falta agua destilada!');
          this.water = 22;
        }
      } else {
        this.dehydrationTimer = 0;
      }
    }

    // Aura mode countdown
    if (this.auraActive) {
      this.auraTimeLeft -= dt;
      this.aura = Math.max(0, (this.auraTimeLeft / (8 + this.mods.auraDurationBonus)) * 100);
      if (this.auraTimeLeft <= 0) {
        this.auraActive = false;
        this.aura = 0;
        this.auraPhrase = '';
        this.syncMusicMode();
      }
    }

    // Nectar Lure active timer & sunlight-boosted cooldown
    if (this.nectarLure) {
      this.nectarLure.life -= dt;
      this.nectarLure.pulsePhase += dt * 4.5;
      if (this.nectarLure.life <= 0) {
        this.nectarLure = null;
      }
    }
    if (this.nectarCooldown > 0) {
      const sunRechargeMult = this.sun >= 65 ? 1.25 : 1.0;
      this.nectarCooldown = Math.max(0, this.nectarCooldown - dt * sunRechargeMult);
    }

    // Combo decay
    if (this.combo > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.combo = 0;
        this.comboPlants = [];
      }
    }

    // Keyboard & Gamepad twin-stick movement for Nepenthes & Botanical Cursor
    const nepSpeed = 520 * this.mods.nepenthesSpeedMult;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) {
      this.nepenthes.targetX = Math.max(120, this.nepenthes.targetX - nepSpeed * dt);
      this.pointerWorldX = Math.max(80, this.pointerWorldX - 420 * dt);
    }
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) {
      this.nepenthes.targetX = Math.min(WORLD_W - 120, this.nepenthes.targetX + nepSpeed * dt);
      this.pointerWorldX = Math.min(WORLD_W - 80, this.pointerWorldX + 420 * dt);
    }
    if (this.keysHeld.has('ArrowUp')) {
      this.pointerWorldY = Math.max(90, this.pointerWorldY - 380 * dt);
    }
    if (this.keysHeld.has('ArrowDown')) {
      this.pointerWorldY = Math.min(545, this.pointerWorldY + 380 * dt);
    }

    if (this.gamepadSnap.connected) {
      const gp = this.gamepadSnap;
      const stickMag = Math.hypot(gp.leftX, gp.leftY);
      if (stickMag > 0.01) {
        this.pointerWorldX = Math.max(60, Math.min(WORLD_W - 60, this.pointerWorldX + gp.leftX * 780 * dt));
        this.pointerWorldY = Math.max(75, Math.min(560, this.pointerWorldY + gp.leftY * 720 * dt));
        if (this.activePlant === 'nepenthes') {
          this.nepenthes.targetX = Math.max(120, Math.min(WORLD_W - 120, this.pointerWorldX));
        }
      }

      // Gentle magnetic aim-assist when easing onto interactive targets (never fights full-tilt flicks!)
      if (this.gamepadCursorActive && !this.slingshot.active && stickMag < 0.88) {
        const magneticTargets: MagneticTarget[] = [];
        for (const drop of this.drops) {
          if (!drop.collected && drop.kind !== 'tap') {
            magneticTargets.push({
              x: drop.x,
              y: drop.y,
              radius: drop.radius + 78,
              priority: 4,
              kind: 'drop',
            });
          }
        }
        for (const spot of this.pinguiculas) {
          if (spot.gnatActive) {
            magneticTargets.push({
              x: spot.x,
              y: spot.y - 26,
              radius: 96,
              priority: 3.5,
              kind: 'pinguicula',
            });
          }
        }
        for (const trap of this.traps) {
          if (trap.state === 'open' && trap.triggerTouches >= 2) {
            magneticTargets.push({
              x: trap.x,
              y: trap.y - 42,
              radius: 92,
              priority: 3,
              kind: 'venus',
            });
          }
        }
        for (const bug of this.bugs) {
          if (!bug.dying && !bug.flung) {
            magneticTargets.push({
              x: bug.x,
              y: bug.y,
              radius: 82,
              priority: 2,
              kind: 'bug',
            });
          }
        }
        const assisted = computeGamepadMagneticAssist(
          this.pointerWorldX,
          this.pointerWorldY,
          magneticTargets,
          dt
        );
        this.pointerWorldX = Math.max(60, Math.min(WORLD_W - 60, assisted.x));
        this.pointerWorldY = Math.max(75, Math.min(560, assisted.y));
      }

      if (this.gamepadCursorActive) {
        this.updateHoverTargetsAt(this.pointerWorldX, this.pointerWorldY);
      }

      // Right Stick slides Nepenthes independently (twin-stick multitasking!) or aims slingshot!
      if (Math.abs(gp.rightX) > 0.01 || Math.abs(gp.rightY) > 0.01) {
        if (this.slingshot.active && this.gamepadSlingshotActive) {
          this.slingshot.currX = this.slingshot.startX - gp.rightX * 145;
          this.slingshot.currY = this.slingshot.startY - gp.rightY * 145;
        } else {
          this.nepenthes.targetX = Math.max(
            120,
            Math.min(WORLD_W - 120, this.nepenthes.targetX + gp.rightX * nepSpeed * 1.25 * dt)
          );
        }
      } else if (this.slingshot.active && this.gamepadSlingshotActive) {
        // Fallback: Left Stick also aims slingshot when Right Stick is centered
        this.slingshot.currX = this.slingshot.startX - gp.leftX * 145;
        this.slingshot.currY = this.slingshot.startY - gp.leftY * 145;
      }

      // Continuous Drosera painting while holding A (on Drosera) or LT (quick mucilage spray)
      if (
        ((gp.aHeld && this.activePlant === 'drosera') || gp.ltHeld) &&
        this.mucilagePaintCooldown <= 0
      ) {
        this.addMucilageZone(this.pointerWorldX, this.pointerWorldY);
        this.mucilagePaintCooldown = 0.26;
      }
    }

    // Smooth Nepenthes slide & damped pendulum tilt + catch squash decay
    const prevNepX = this.nepenthes.x;
    this.nepenthes.x += (this.nepenthes.targetX - this.nepenthes.x) * Math.min(1, dt * 18);
    const targetSway = Math.max(-1.1, Math.min(1.1, -(this.nepenthes.x - prevNepX) * 0.1));
    this.nepenthes.swayVel += (targetSway - this.nepenthes.swayAngle) * 48 * dt;
    this.nepenthes.swayVel *= Math.pow(0.08, dt);
    this.nepenthes.swayAngle += this.nepenthes.swayVel * dt;
    if (this.nepenthes.catchFlash > 0) this.nepenthes.catchFlash = Math.max(0, this.nepenthes.catchFlash - dt);
    if (this.nepenthes.squash > 0) this.nepenthes.squash = Math.max(0, this.nepenthes.squash - dt * 5.2);

    // Sarracenia swallow animation decay
    for (const s of this.sarracenias) {
      if (s.swallowAnim > 0) s.swallowAnim = Math.max(0, s.swallowAnim - dt * 3.8);
    }

    // Drosera paint & Sarracenia quick-fling cooldowns
    if (this.mucilagePaintCooldown > 0) {
      this.mucilagePaintCooldown = Math.max(0, this.mucilagePaintCooldown - dt);
    }
    if (this.sarraceniaQuickCooldown > 0) {
      this.sarraceniaQuickCooldown = Math.max(0, this.sarraceniaQuickCooldown - dt);
    }
    if (this.pointerDown && this.activePlant === 'drosera' && this.mucilagePaintCooldown <= 0) {
      this.addMucilageZone(this.pointerWorldX, this.pointerWorldY);
      this.mucilagePaintCooldown = 0.2;
    }

    // Update companion passive hop, happy mood & occasional auto-catch
    if (this.companionHop > 0) {
      this.companionHop = Math.max(0, this.companionHop - dt * 2.5);
    }
    if (this.companionHappyTimer > 0) {
      this.companionHappyTimer = Math.max(0, this.companionHappyTimer - dt);
    }
    if (this.screen === 'PLAYING') {
      const comp = getCompanionById(this.companionId);
      this.companionCatchTimer -= dt;
      if (this.companionCatchTimer <= 0) {
        this.companionCatchTimer = comp.passive.autoCatchIntervalSec;
        const target = this.bugs.find((b) => !b.dying && b.policy !== 'boss');
        if (target) {
          this.companionHop = 1;
          this.defeatBug(target, '¡COMPAÑERO!', '#48C774', 1.0, 'companion');
        }
      }
    }

    // Update Venus traps (smooth snapAnim + squash springs)
    this.updateTraps(dt);

    // Update Drosera mucilage zones
    for (let i = this.mucilage.length - 1; i >= 0; i--) {
      const z = this.mucilage[i];
      z.life -= dt;
      z.curlPhase += dt * 3;
      if (z.spawnPop < 1) z.spawnPop = Math.min(1, z.spawnPop + dt * 7);
      if (z.life <= 0) {
        this.mucilage.splice(i, 1);
      }
    }

    // Update Pinguicula soil gnats (with rustling telegraph!)
    this.updatePinguiculas(dt);

    // Update Resource drops
    this.updateDrops(simDt);

    // Update Bugs
    this.updateBugs(simDt);

    // Tutorial or Wave spawners
    if (this.screen === 'TUTORIAL') {
      this.updateTutorial(dt);
    } else if (this.screen === 'PLAYING') {
      this.updateWaveSpawning(dt);
    }

    // Throttled HUD snapshot emit (~12Hz, decoupled from 60Hz canvas loop)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.085) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updateTraps(dt: number): void {
    const regrowMult = this.mods.venusRegrowSpeedMult * (this.sun >= 65 ? 1.2 : 1.0);

    for (const trap of this.traps) {
      if (trap.flashTimer > 0) trap.flashTimer = Math.max(0, trap.flashTimer - dt);
      if (trap.squash > 0) trap.squash = Math.max(0, trap.squash - dt * 5.2);
      if ((trap.snapBufferTimer ?? 0) > 0) {
        trap.snapBufferTimer = Math.max(0, (trap.snapBufferTimer ?? 0) - dt);
      }
      if ((trap.readyGraceTimer ?? 0) > 0) {
        trap.readyGraceTimer = Math.max(0, (trap.readyGraceTimer ?? 0) - dt);
      }

      // Smooth jaw open/close interpolation
      const targetSnap = trap.state === 'open' ? 0 : 1;
      const snapRate = targetSnap > trap.snapAnim ? 22 : 10;
      trap.snapAnim += (targetSnap - trap.snapAnim) * Math.min(1, dt * snapRate);

      if (trap.state === 'open') {
        if (trap.triggerTouches >= 2) {
          const bugStillClose = this.bugs.some(
            (b) => !b.dying && Math.hypot(b.x - trap.x, b.y - (trap.y - 42)) <= trap.radius + b.radius + 16
          );
          if (bugStillClose) {
            trap.readyGraceTimer = 0.14;
          }
          if ((trap.snapBufferTimer ?? 0) > 0 && (bugStillClose || (trap.readyGraceTimer ?? 0) > 0)) {
            trap.snapBufferTimer = 0;
            this.triggerVenusSnap(trap);
            continue;
          }
        }
        if (trap.triggerTouches > 0) {
          trap.triggerResetTimer -= dt;
          if (trap.triggerResetTimer <= 0) {
            trap.triggerTouches = 0;
            trap.hoveredBugId = null;
            trap.readyGraceTimer = 0;
          }
        }
      } else if (trap.state === 'digesting' || trap.state === 'empty_closed') {
        trap.stateTimer -= dt;
        if (trap.stateTimer <= 0) {
          if (trap.durability <= 0) {
            trap.state = 'blackened';
            trap.maxStateTimer = 5.2 / regrowMult;
            trap.stateTimer = trap.maxStateTimer;
            this.spawnFloatingText(trap.x, trap.y - 52, '¡Se ennegreció! Rebrotando...', '#FCA5A5', 0.9);
          } else {
            trap.state = 'open';
            trap.triggerTouches = 0;
            trap.squash = 0.45;
          }
        }
      } else if (trap.state === 'blackened') {
        trap.stateTimer -= dt;
        if (trap.stateTimer <= 0) {
          trap.state = 'open';
          trap.durability = trap.maxDurability;
          trap.triggerTouches = 0;
          trap.snapAnim = 0;
          trap.squash = 0.7;
          this.spawnImpactRing(trap.x, trap.y - 30, '#65C466', 54);
          this.spawnParticles(trap.x, trap.y - 30, '#65C466', 12, 'star');
          this.spawnFloatingText(trap.x, trap.y - 58, '¡Brote nuevo!', '#65C466', 1.0);
        }
      }
    }
  }

  private updatePinguiculas(dt: number): void {
    for (const spot of this.pinguiculas) {
      if (spot.hitFlash > 0) spot.hitFlash = Math.max(0, spot.hitFlash - dt);
      if (spot.squash > 0) spot.squash = Math.max(0, spot.squash - dt * 5.5);

      // Telegraph countdown before gnat pops out
      if (!spot.gnatActive && spot.gnatTelegraph > 0) {
        spot.gnatTelegraph -= dt;
        if (spot.gnatTelegraph <= 0) {
          spot.gnatTelegraph = 0;
          spot.gnatActive = true;
          spot.gnatMaxTime = 4.2 + this.mods.pinguiculaWindowBonus;
          spot.gnatTimer = spot.gnatMaxTime;
          spot.squash = 0.55;
          this.spawnParticles(spot.x, spot.y - 12, '#A16207', 6, 'circle');
        }
      } else if (spot.gnatActive) {
        spot.gnatTimer -= dt;
        if (spot.gnatTimer <= 0) {
          spot.gnatActive = false;
          if (this.screen === 'PLAYING') {
            this.damageGreenhouse(1, '¡Mosquita del sustrato!');
          }
        }
      }
    }

    if (this.screen === 'PLAYING' && this.waveClearTransitionTimer <= 0) {
      const def = getWaveDefinition(this.wave);
      if (def.enemies.includes('mosquita_sustrato')) {
        const scenarioGnatMult = getScenarioById(this.scenarioId).mechanics.gnatSpawnMult;
        this.gnatSpawnTimer -= dt;
        if (this.gnatSpawnTimer <= 0) {
          this.gnatSpawnTimer = Math.max(2.9, (7.2 - this.wave * 0.16) / scenarioGnatMult);
          const freeSpots = this.pinguiculas.filter((s) => !s.gnatActive && s.gnatTelegraph <= 0);
          if (freeSpots.length > 0) {
            const pick = freeSpots[Math.floor(Math.random() * freeSpots.length)];
            pick.gnatTelegraph = 0.55;
          }
        }
      }
    }
  }

  private updateDrops(dt: number): void {
    // Exact Nepenthes mouth opening coordinate (matches drawn peristome rim at nep.y - halfH!)
    const nepMouthY = this.nepenthes.y - this.nepenthes.height * 0.5 + 4;
    const startScreen = this.screen;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      if (this.screen !== startScreen) break;
      if (i >= this.drops.length) continue;
      const d = this.drops[i];
      if (!d) continue;
      if (d.collected) {
        this.drops.splice(i, 1);
        continue;
      }
      d.age += dt;
      d.y += d.vy * dt;
      const windX = this.getActiveWindAccelX();
      if (windX !== 0) {
        d.x = Math.max(85, Math.min(WORLD_W - 85, d.x + windX * 0.28 * dt));
      }

      // Aura Mode ("Modo Neo-penthes") magnetic pull on pure water & milanga drops near Nepenthes!
      if (this.auraActive && d.kind !== 'tap') {
        const pullDx = this.nepenthes.x - d.x;
        const pullDy = nepMouthY - d.y;
        const pullDist = Math.hypot(pullDx, pullDy);
        if (pullDist > 6 && pullDist < 140) {
          const pullStrength = (1 - pullDist / 140) * 260;
          d.x += (pullDx / pullDist) * pullStrength * dt;
          d.y += (pullDy / pullDist) * pullStrength * dt;
        }
      }

      const dx = Math.abs(d.x - this.nepenthes.x);
      const dy = Math.abs(d.y - nepMouthY);
      const catchHalfW = d.kind === 'tap' ? this.nepenthes.width * 0.44 : this.nepenthes.width * 0.58;
      if (dx < catchHalfW && dy < 32) {
        this.nepenthes.squash = 0.6;
        this.nepenthes.catchFlash = 0.18;
        this.collectDrop(d, true);
        const dropIdx = this.drops.indexOf(d);
        if (dropIdx !== -1) this.drops.splice(dropIdx, 1);
        continue;
      }

      if (d.y > WORLD_H + 30) {
        const dropIdx = this.drops.indexOf(d);
        if (dropIdx !== -1) this.drops.splice(dropIdx, 1);
      }
    }
  }

  private updateBugs(dt: number): void {
    const scenarioSpeedMult = getScenarioById(this.scenarioId).mechanics.enemySpeedMult;
    const practiceRushMult = this.easyQuizRushTimer > 0 ? 1.1 : 1.0;
    const waveSpeed =
      getWaveSeasonSpeed(this.wave, this.difficulty, this.mods.enemySlowMult) *
      this.mutatorSummary.enemySpeedMult *
      scenarioSpeedMult *
      practiceRushMult;
    const nepMouthY = this.nepenthes.y - this.nepenthes.height * 0.5 + 4;

    this.trailSampleTimer += dt;
    const sampleTrail = this.trailSampleTimer >= 0.028;
    if (sampleTrail) this.trailSampleTimer = 0;

    const startScreen = this.screen;

    for (let i = this.bugs.length - 1; i >= 0; i--) {
      if (this.screen !== startScreen) break;
      if (i >= this.bugs.length) continue;
      const bug = this.bugs[i];
      if (!bug) continue;
      if (bug.hitFlash > 0) bug.hitFlash = Math.max(0, bug.hitFlash - dt);
      if (bug.squash > 0) bug.squash = Math.max(0, bug.squash - dt * 5.2);

      if (bug.dying) {
        bug.deathTimer -= dt;
        bug.y += 45 * dt;
        if (bug.deathTimer <= 0) {
          const deadIdx = this.bugs.indexOf(bug);
          if (deadIdx !== -1) this.bugs.splice(deadIdx, 1);
        }
        continue;
      }

      bug.age += dt;
      if (bug.touchCooldown > 0) bug.touchCooldown -= dt;

      // Hold bug gently in place while player aims Sarracenia slingshot (fixes rubber-band drift!)
      if (this.slingshot.active && this.slingshot.bugId === bug.id) {
        bug.x = this.slingshot.startX;
        bug.y = this.slingshot.startY;
        continue;
      }

      // Record motion trail for high-speed or stylized archetypes
      if (sampleTrail && (bug.flung || bug.kind === 'nyan_fly' || bug.policy === 'kamikaze' || bug.policy === 'boss')) {
        bug.trail.push({ x: bug.x, y: bug.y });
        if (bug.trail.length > 7) bug.trail.shift();
      }

      // Check Drosera mucilage slowing & sticking
      let inMucilage = false;
      for (const zone of this.mucilage) {
        if (Math.hypot(bug.x - zone.x, bug.y - zone.y) <= zone.radius + bug.radius * 0.5) {
          inMucilage = true;
          break;
        }
      }
      if (inMucilage) {
        if (bug.policy === 'boss') {
          bug.slowedFactor = Math.max(0.5, 0.64 - this.mods.droseraSlowBonus * 0.5);
          bug.stickyTimer += dt;
          if (bug.stickyTimer >= 1.65) {
            bug.stickyTimer = 0;
            this.hitBoss(bug, 1, '¡PEGADO EN MUCÍLAGO!', 'drosera');
          }
        } else {
          bug.slowedFactor = Math.max(0.22, 0.45 - this.mods.droseraSlowBonus);
          bug.stickyTimer += dt;
          if (bug.stickyTimer >= 1.15) {
            this.defeatBug(bug, '¡PEGADO!', '#FF99AC', 1.0, 'drosera');
            continue;
          }
        }
      } else {
        bug.slowedFactor = 1;
        bug.stickyTimer = Math.max(0, bug.stickyTimer - dt * 0.8);
      }

      // Slingshot physics for flung bugs (Sarracenia mechanic + mid-air strike + Zonda wind!)
      if (bug.flung) {
        bug.flungAge += dt;
        bug.vx += this.getActiveWindAccelX() * dt;
        bug.vy += SLINGSHOT_GRAVITY * dt;
        bug.x += bug.vx * dt;
        bug.y += bug.vy * dt;

        // Mid-Air Strike ("¡CHUZA AÉREA!"): a launched bug knocks out other bugs it clips mid-flight!
        for (const other of [...this.bugs]) {
          if (this.screen !== startScreen) break;
          if (other.id === bug.id || other.dying || other.flung || other.policy === 'boss') continue;
          if (Math.hypot(bug.x - other.x, bug.y - other.y) <= bug.radius + other.radius + 8) {
            this.hitstopTimer = 0.032;
            this.addTrauma(0.22);
            this.audio.playSfx('snap_hit', this.combo + 1, other.x);
            this.defeatBug(other, '¡CHUZA AÉREA!', '#FFE066', 1.3, 'sarracenia', other.x, other.y);
          }
        }
        if (this.screen !== startScreen) break;

        // Check Sarracenia pitcher dunk (aligned to rim at pitcher.y - 16)
        let dunked = false;
        for (const pitcher of this.sarracenias) {
          const dist = Math.hypot(bug.x - pitcher.x, bug.y - (pitcher.y - 16));
          if (dist < pitcher.mouthRadius + bug.radius * 0.72) {
            pitcher.swallowAnim = 1;
            this.audio.playSfx('pitcher_dunk', this.combo, pitcher.x);
            this.vibrate(25);
            this.companionHappyTimer = 1.4;
            this.tryUnlockHerbario('sarracenia');
            this.sarraceniaDunks += 1;
            if (this.sarraceniaDunks >= 3) {
              this.tryUnlockAchievement('sarracenia_maestro');
            }
            this.hitstopTimer = 0.04;
            this.addTrauma(0.26);

            if (bug.policy === 'boss') {
              this.hitBoss(bug, 2, '¡GOL AL JARRO!', 'sarracenia', pitcher.x, pitcher.y - 16);
              bug.flung = false;
              bug.manualSlingshot = false;
              bug.trail = [];
            } else {
              const syn = computeSynergyBonus({
                catchMethod: 'sarracenia',
                wasSlowedByDrosera: bug.slowedFactor < 0.85,
                ownedCardIds: this.ownedCards.map((c) => c.id),
                auraActive: this.auraActive,
              });
              if (syn.auraBonus > 0) {
                this.aura = Math.min(100, this.aura + syn.auraBonus);
              }
              const manualBonusMult = bug.manualSlingshot ? 1.25 : 1.0;
              const dunkLabel = syn.label || (bug.manualSlingshot ? '¡TIRO MANUAL!' : '¡GOL DE JARRO!');
              this.defeatBug(
                bug,
                dunkLabel,
                syn.label ? '#65C466' : '#FFE066',
                1.35 * syn.scoreMult * manualBonusMult,
                'sarracenia',
                pitcher.x,
                pitcher.y - 16
              );
            }
            dunked = true;
            break;
          }
        }
        if (dunked) continue;

        if (bug.flungAge > 1.8 || bug.x < -40 || bug.x > WORLD_W + 40 || bug.y > WORLD_H + 40) {
          bug.flung = false;
          bug.manualSlingshot = false;
          bug.trail = [];
          bug.x = Math.max(80, Math.min(WORLD_W - 80, bug.x));
          bug.y = Math.max(90, Math.min(340, bug.y));
        }
        continue;
      }

      // Nectar Lure extrafloral aroma attraction: draws nearby bugs together for multi-snaps & strikes!
      if (this.nectarLure) {
        const lureDx = this.nectarLure.x - bug.x;
        const lureDy = this.nectarLure.y - bug.y;
        const lureDist = Math.hypot(lureDx, lureDy);
        if (lureDist > 12 && lureDist < this.nectarLure.radius) {
          const basePull = bug.policy === 'boss' ? 42 : 175;
          const pullStrength = (1 - lureDist / this.nectarLure.radius) * basePull;
          bug.x += (lureDx / lureDist) * pullStrength * dt;
          bug.y += (lureDy / lureDist) * pullStrength * dt;
        }
      }

      // Aura Mode magnetic pull toward Nepenthes mouth for nearby insects!
      if (this.auraActive && bug.policy !== 'boss') {
        const pullDx = this.nepenthes.x - bug.x;
        const pullDy = nepMouthY - bug.y;
        const pullDist = Math.hypot(pullDx, pullDy);
        if (pullDist > 8 && pullDist < 128) {
          const pullStrength = (1 - pullDist / 128) * 195;
          bug.x += (pullDx / pullDist) * pullStrength * dt;
          bug.y += (pullDy / pullDist) * pullStrength * dt;
        }
      }

      // Check Nepenthes catching falling/swooping bugs aligned with drawn pitcher mouth!
      const nepDx = Math.abs(bug.x - this.nepenthes.x);
      const nepDy = Math.abs(bug.y - nepMouthY);
      if (nepDx < this.nepenthes.width * 0.56 && nepDy < 34 && bug.policy !== 'boss') {
        this.nepenthes.catchFlash = 0.25;
        this.nepenthes.squash = 0.85;
        this.hitstopTimer = 0.032;
        this.companionHappyTimer = 1.0;
        this.tryUnlockHerbario('nepenthes');
        this.audio.playSfx('nepenthes_catch', this.combo, this.nepenthes.x);
        const syn = computeSynergyBonus({
          catchMethod: 'nepenthes',
          wasSlowedByDrosera: bug.slowedFactor < 0.85,
          ownedCardIds: this.ownedCards.map((c) => c.id),
          auraActive: this.auraActive,
        });
        if (syn.auraBonus > 0) {
          this.aura = Math.min(100, this.aura + syn.auraBonus);
        }
        this.defeatBug(
          bug,
          syn.label || '¡AL JARRO!',
          syn.label ? '#65C466' : '#F4B942',
          1.15 * syn.scoreMult,
          'nepenthes',
          this.nepenthes.x,
          nepMouthY
        );
        continue;
      }

      // Movement & special abilities by enemy archetype / unique seasonal boss AI (with attack token pool)
      const activeThreatCount = this.bugs.filter(
        (b) => !b.dying && b.policy !== 'boss' && b.attackTelegraph >= 0.7
      ).length;
      const shouldRemove = stepEnemyBehavior(
        bug,
        dt,
        waveSpeed,
        this.traps,
        this.screen,
        {
          onDamageGreenhouse: (amount, reason) => this.damageGreenhouse(amount, reason),
          onBossSpawnTapDrop: (x) => this.spawnDrop('tap', x),
          onBossWakeSoilGnat: () => {
            const freeSpots = this.pinguiculas.filter((s) => !s.gnatActive && s.gnatTelegraph <= 0);
            if (freeSpots.length > 0) {
              const pick = freeSpots[Math.floor(Math.random() * freeSpots.length)];
              pick.gnatTelegraph = 0.55;
            }
          },
          onBossSpawnMinion: (kind, x, y) => {
            const liveMinions = this.bugs.filter((b) => !b.dying && b.policy !== 'boss').length;
            if (liveMinions < 6) {
              this.spawnBug(kind, x, y);
            }
          },
          onBossSpecialCue: (x, y, label, color) => {
            this.spawnImpactRing(x, y + 36, color, 64);
            this.spawnFloatingText(x, y, label, color, 0.96);
          },
          onBossPhase2: (boss) => {
            this.audio.playSfx('boss_alert');
            this.hitstopTimer = 0.055;
            this.addTrauma(0.38);
            this.spawnImpactRing(boss.x, boss.y, '#C084FC', 120);
            this.spawnFloatingText(boss.x, boss.y - 54, '¡MODO FURIA!', '#E879F9', 1.2);
            this.showBanner(`¡${boss.bossName || 'EL JEFE'} ENTRÓ EN MODO FURIA!`);
          },
          onBonusBugEscaped: (escaped) => {
            this.spawnFloatingText(escaped.x, escaped.y - 14, '¡Se fue Nyan Fly!', '#BAE6FD', 0.88);
          },
        },
        { activeThreatCount, maxSimultaneousThreats: 2 }
      );
      if (this.screen !== startScreen) break;
      if (shouldRemove) {
        const remIdx = this.bugs.indexOf(bug);
        if (remIdx !== -1) this.bugs.splice(remIdx, 1);
        continue;
      }

      // Check Venus trigger hair touches! (Real 2-touch botanical rule + 140ms early-click input buffer!)
      for (const trap of this.traps) {
        if (trap.state !== 'open') continue;
        const dist = Math.hypot(bug.x - trap.x, bug.y - (trap.y - 42));
        if (dist <= trap.radius + bug.radius * 0.48 && bug.touchCooldown <= 0) {
          bug.touchCooldown = 0.68;
          trap.triggerTouches = Math.min(2, trap.triggerTouches + 1);
          trap.triggerResetTimer = 4.5;
          trap.hoveredBugId = bug.id;
          trap.squash = 0.32;
          this.audio.playSfx('trigger_hair', trap.triggerTouches, trap.x);
          this.spawnParticles(trap.x, trap.y - 42, '#FFE066', 5, 'spark');
          if (trap.triggerTouches === 2) {
            trap.readyGraceTimer = 0.16;
            if ((trap.snapBufferTimer ?? 0) > 0) {
              trap.snapBufferTimer = 0;
              this.triggerVenusSnap(trap);
              break;
            }
            this.spawnImpactRing(trap.x, trap.y - 42, '#FFE066', 58);
          }
        }
      }
    }
  }

  private updateTutorial(dt: number): void {
    this.tutorialTimeLeft = Math.max(0, this.tutorialTimeLeft - dt);
    if (this.tutorialTimeLeft <= 0) {
      this.beginWave(1);
      return;
    }

    if (this.tutorialStep === 0) {
      if (this.bugs.filter((b) => !b.dying).length === 0) {
        this.spawnBug('mosca_comun', 360, 290, 2);
      }
    } else if (this.tutorialStep === 1) {
      if (this.drops.length === 0) {
        this.spawnDrop('distilled', 420);
        this.spawnDrop('tap', 640);
      }
    } else if (this.tutorialStep === 2) {
      if (this.bugs.filter((b) => !b.dying).length < 2) {
        this.spawnBug('avispita_caida', 500, 70);
        this.spawnBug('mosca_comun', 300, 140, 1);
      }
    }
  }

  private updateWaveSpawning(dt: number): void {
    if (this.waveClearTransitionTimer > 0) return;

    const def = getWaveDefinition(this.wave);
    const diffCfg = DIFFICULTY_CONFIG[this.difficulty];
    const scenarioMech = getScenarioById(this.scenarioId).mechanics;

    if (def.boss && !this.bossSpawnedForWave && this.waveKills >= Math.floor(def.targetKills * 0.45)) {
      this.bossSpawnedForWave = true;
      const isMini = isMiniBossKind(def.boss);
      this.spawnBoss(def.boss, def.bossName || (isMini ? 'Mini-Jefe del Vivero' : 'Jefe del Vivero'));
      this.audio.playSfx('boss_alert');
      this.addTrauma(isMini ? 0.22 : 0.32);
      this.spawnImpactRing(500, 150, isMini ? '#F59E0B' : '#C084FC', isMini ? 92 : 110);
      this.showBanner(
        `${isMini ? '¡MINI-JEFE!' : '¡JEFE!'} ${def.bossName}: ${def.bossQuote || ''}`
      );
    }

    this.bugSpawnTimer -= dt;
    const liveBugs = this.bugs.filter((b) => !b.dying && b.policy !== 'boss').length;
    this.bugSpawnTimer = computeAdaptiveSpawnDelay(
      this.bugSpawnTimer,
      liveBugs,
      this.waveTargetKills - this.waveKills
    );
    if (this.bugSpawnTimer <= 0 && liveBugs < def.maxConcurrent) {
      this.bugSpawnTimer = def.spawnIntervalSec / diffCfg.spawnRateMult;
      const pool = def.enemies.filter((e) => e !== 'mosquita_sustrato');
      if (pool.length > 0) {
        const kind = pool[Math.floor(Math.random() * pool.length)];
        this.spawnBug(kind);
      }
    }

    this.dropSpawnTimer -= dt;
    if (this.dropSpawnTimer <= 0) {
      this.dropSpawnTimer = (4.2 + Math.random() * 2.4) / scenarioMech.goodDropRateMult;
      const r = Math.random();
      const milangaThreshold = 0.08;
      const tapThreshold = milangaThreshold + scenarioMech.tapDropChance;
      if (r < milangaThreshold) {
        this.spawnDrop('milanga');
      } else if (r < tapThreshold) {
        this.spawnDrop('tap');
      } else if (scenarioMech.naturalRainEnabled && r < tapThreshold + (1 - tapThreshold) * 0.55) {
        this.spawnDrop('rain');
      } else {
        this.spawnDrop('distilled');
      }
    }

    const hasLivingBoss = this.bugs.some((b) => b.policy === 'boss' && !b.dying);
    const bossDone = !def.boss || (this.bossSpawnedForWave && !hasLivingBoss);
    if (this.waveKills >= this.waveTargetKills && bossDone) {
      this.completeCurrentWave();
    }
  }

  private completeCurrentWave(): void {
    if (this.waveClearTransitionTimer > 0) return;
    this.audio.playSfx('wave_clear');

    // Winter dormancy tactical reward: protecting sleeping Venus traps grants +25% bonus!
    if (SEASONS[this.season].dormancyActive) {
      const winterBonus = Math.max(
        150,
        Math.round(this.waveKills * 40 * (this.waveDamageTaken === 0 ? 1.25 : 0.75))
      );
      this.score += winterBonus;
      this.spawnImpactRing(500, 320, '#93C5FD', 110);
      this.spawnParticles(500, 320, '#E0F2FE', 14, 'star');
      this.spawnFloatingText(
        500,
        295,
        this.waveDamageTaken === 0
          ? `¡CALOR DE VIVERO! +25% (+${winterBonus})`
          : `¡LATENCIA PROTEGIDA! +${winterBonus}`,
        '#BAE6FD',
        1.14
      );
    }

    this.notifyWaveMission({ type: 'wave_cleared' });

    if (this.waveEmptySnaps === 0) {
      this.tryUnlockAchievement('botanico_cauto');
    }
    if (this.wave >= 3 && this.scenarioId === 'indoor') {
      this.tryUnlockAchievement('cultivador_indoor');
    }
    if (this.wave >= 3 && this.scenarioId === 'exterior') {
      this.tryUnlockAchievement('sol_exterior');
    }
    if (this.wave === 5) {
      this.tryUnlockAchievement('jefe_primavera');
    }

    if (this.wave >= MAX_WAVE) {
      this.tryUnlockAchievement('vivero_campeon');
      if (this.difficulty === 'hard') {
        this.tryUnlockAchievement('modo_dificil_pro');
      }
      this.finishRun(true);
      return;
    }

    this.cardChoices = rollMemeCards(
      this.ownedCards.map((c) => c.id),
      3,
      this.runRng
    );
    this.activeBotanyChallenge = pickBotanyChallenge(this.usedBotanyChallengeIds, this.runRng);
    this.usedBotanyChallengeIds.push(this.activeBotanyChallenge.id);
    this.botanyChallengeAnswered = false;
    this.keysHeld.clear();
    this.pointerDown = false;
    this.slingshot.active = false;
    this.slingshot.bugId = null;

    // Brief 1.15s celebration transition before opening the standalone Botany Quiz modal
    // so players clearly notice the wave clear and don't accidentally click an option!
    this.waveClearTransitionTimer = 1.15;
    this.spawnImpactRing(500, 290, '#65C466', 170);
    this.spawnParticles(500, 290, '#FFE066', 18, 'star');
    this.showBanner(
      `¡Oleada ${this.wave} superada! Preparando Reto Botánico y Cartas...`,
      1.6
    );
    this.emitHudSnapshot();
  }

  private openBotanyQuizScreen(): void {
    this.waveClearTransitionTimer = 0;
    this.keysHeld.clear();
    this.pointerDown = false;
    this.slingshot.active = false;
    this.slingshot.bugId = null;
    this.screen = this.activeBotanyChallenge ? 'BOTANY_QUIZ' : 'CARD_CHOICE';
    this.emitHudSnapshot();
  }

  private spawnBug(kind: EnemyKind, xOverride?: number, yOverride?: number, trapIdOverride?: number): void {
    const fromLeft = Math.random() > 0.5;
    let policy: EnemyPolicy = 'hover_venus';
    let speed = 82;
    let radius = 19;
    let points = 100;
    let x = xOverride ?? (fromLeft ? 80 + Math.random() * 140 : WORLD_W - 80 - Math.random() * 140);
    let y = yOverride ?? 110 + Math.random() * 120;

    if (kind === 'leeroy_mosquins') {
      policy = 'kamikaze';
      speed = 112;
      radius = 20;
      points = 140;
    } else if (kind === 'mosquito_bizarrap') {
      policy = 'zigzag';
      speed = 92;
      radius = 18;
      points = 125;
    } else if (kind === 'nyan_fly') {
      policy = 'sine_cruiser';
      speed = 105;
      radius = 19;
      points = 160;
      x = fromLeft ? 85 : WORLD_W - 85;
      y = 210;
    } else if (kind === 'avispita_caida') {
      policy = 'glider';
      speed = 76;
      radius = 18;
      points = 115;
      x = 180 + Math.random() * (WORLD_W - 360);
      y = 72;
    }

    this.bugs.push({
      id: this.nextId++,
      kind,
      policy,
      x,
      y,
      vx: fromLeft ? 95 : -95,
      vy: 0,
      radius,
      hp: 1,
      maxHp: 1,
      speed,
      age: 0,
      phase: Math.random() * Math.PI * 2,
      targetTrapId: trapIdOverride ?? null,
      touchCooldown: 0,
      slowedFactor: 1,
      stickyTimer: 0,
      flung: false,
      flungAge: 0,
      dying: false,
      deathTimer: 0,
      hitFlash: 0,
      squash: 0.4,
      attackTelegraph: 0,
      points,
      trail: [],
    });
  }

  private spawnBoss(kind: EnemyKind, bossName: string): void {
    const isMini = isMiniBossKind(kind);
    this.tryUnlockHerbario(kind);
    const maxHp =
      kind === 'mini_moscon_polen'
        ? 3
        : kind === 'mini_avispa_siesta' || kind === 'mini_polilla_sustrato'
          ? 4
          : kind === 'mini_tabanito_escarcha'
            ? 5
            : kind === 'boss_moscalero'
              ? 8
              : kind === 'boss_audrina'
                ? 7
                : kind === 'boss_tabano_45'
                  ? 6
                  : 5;
    this.bugs.push({
      id: this.nextId++,
      kind,
      policy: 'boss',
      x: 500,
      y: 150,
      vx: isMini ? 118 : 110,
      vy: 0,
      radius: isMini ? 29 : 38,
      hp: maxHp,
      maxHp,
      speed: isMini ? 112 : 105,
      age: 0,
      phase: 0,
      targetTrapId: 2,
      touchCooldown: 0,
      slowedFactor: 1,
      stickyTimer: 0,
      flung: false,
      flungAge: 0,
      dying: false,
      deathTimer: 0,
      hitFlash: 0,
      squash: 0.6,
      attackTelegraph: 0,
      points: isMini ? 340 : 600,
      bossName,
      specialCooldown: isMini ? 2.4 : 2.6,
      trail: [],
    });
    this.syncMusicMode();
  }

  private spawnDrop(kind: DropKind, xOverride?: number): void {
    let x = xOverride ?? 170 + Math.random() * (WORLD_W - 340);
    // Fair RNG: never spawn random tap-water hazards directly over a parked Nepenthes
    if (kind === 'tap' && xOverride === undefined && Math.abs(x - this.nepenthes.x) < 92) {
      x = this.nepenthes.x < WORLD_W * 0.5 ? this.nepenthes.x + 125 : this.nepenthes.x - 125;
      x = Math.max(170, Math.min(WORLD_W - 170, x));
    }
    this.drops.push({
      id: this.nextId++,
      kind,
      x,
      y: 55,
      vy: kind === 'milanga' ? 88 : kind === 'tap' ? 105 : 94,
      radius: kind === 'milanga' ? 24 : 18,
      age: 0,
      collected: false,
    });
  }

  // ===== PLAYER ACTIONS =====

  private triggerVenusSnap(trap: VenusTrap): void {
    let bugsInside = this.bugs.filter(
      (b) => !b.dying && Math.hypot(b.x - trap.x, b.y - (trap.y - 42)) <= trap.radius + b.radius + 16
    );

    // Forgiving 140ms coyote window: if a 2/2 bug barely left the rim milliseconds ago, still catch it!
    if (bugsInside.length === 0 && trap.triggerTouches >= 2 && (trap.readyGraceTimer ?? 0) > 0 && trap.hoveredBugId) {
      const graceBug = this.bugs.find(
        (b) =>
          b.id === trap.hoveredBugId &&
          !b.dying &&
          Math.hypot(b.x - trap.x, b.y - (trap.y - 42)) <= trap.radius + b.radius + 42
      );
      if (graceBug) bugsInside = [graceBug];
    }

    const hasBugInside = bugsInside.length > 0;

    // 150ms early-click input buffer: if player clicks at 1/2 touches with a bug right inside,
    // arm the trap briefly so the 2nd hair touch snaps automatically instead of punishing with empty snap!
    if (trap.state === 'open' && trap.triggerTouches === 1 && hasBugInside) {
      trap.snapBufferTimer = 0.15;
      trap.squash = 0.28;
      return;
    }

    const res = resolveVenusSnap(trap, hasBugInside);

    if (res.outcome === 'ignored') return;

    trap.durability = res.nextDurability;
    trap.state = res.nextState;
    trap.flashTimer = 0.14;
    trap.squash = 0.95;
    trap.triggerTouches = 0;
    trap.hoveredBugId = null;
    trap.snapBufferTimer = 0;
    trap.readyGraceTimer = 0;

    if (res.outcome === 'caught') {
      trap.stateTimer = 1.25;
      trap.maxStateTimer = 1.25;
      this.audio.playSfx('snap_hit', this.combo, trap.x);
      this.vibrate(15);
      this.companionHappyTimer = 1.2;
      this.hitstopTimer = bugsInside.length >= 2 ? 0.06 : 0.045;
      this.addTrauma(bugsInside.length >= 2 ? 0.36 : 0.28);

      const multi = computeMultiCatchBonus(bugsInside.length);
      if (multi.auraBonus > 0) {
        this.addAuraGain(multi.auraBonus, trap.x, trap.y - 42);
      }

      for (let idx = 0; idx < bugsInside.length; idx++) {
        const bug = bugsInside[idx];
        if (bug.policy === 'boss') {
          this.hitBoss(bug, 2, '¡ÑAM AL JEFE!', 'venus', trap.x, trap.y - 42);
        } else {
          const syn = computeSynergyBonus({
            catchMethod: 'venus',
            wasSlowedByDrosera: bug.slowedFactor < 0.85,
            ownedCardIds: this.ownedCards.map((c) => c.id),
          });
          if (syn.auraBonus > 0) {
            this.aura = Math.min(100, this.aura + syn.auraBonus);
          }
          const label = (idx === 0 && multi.label) || syn.label || '¡ÑAM!';
          this.defeatBug(
            bug,
            label,
            multi.label || syn.label ? '#65C466' : '#FFE066',
            this.mods.venusScoreMult * syn.scoreMult * multi.scoreMult,
            'venus',
            trap.x,
            trap.y - 42
          );
        }
      }
      this.tryUnlockAchievement('primer_nam');
      this.showBotanyLessonOnce(
        'venus_digest',
        'Dato real: En la vida real, la Venus tarda 5 a 12 días en digerir una presa antes de reabrirse.'
      );

      if (this.screen === 'TUTORIAL' && this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.drops = [];
        this.spawnDrop('distilled', 410);
        this.spawnDrop('tap', 630);
        this.showBanner('¡Genial! Ahora tocá el agua DESTILADA (azul) y evitá la de CANILLA');
      }
    } else {
      const regrowMult = this.mods.venusRegrowSpeedMult * (this.sun >= 65 ? 1.2 : 1.0);
      trap.maxStateTimer = res.blackened ? 5.2 / regrowMult : 0.85;
      trap.stateTimer = trap.maxStateTimer;
      this.waveEmptySnaps += 1;
      this.totalEmptySnaps += 1;
      this.notifyWaveMission({ type: 'venus_empty_snap' });
      this.audio.playSfx('snap_empty', 0, trap.x);
      this.spawnFloatingText(
        trap.x,
        trap.y - 76,
        res.blackened ? '¡Sin energía! Ennegrecida' : '¡En vacío! -1 energía',
        '#FCA5A5',
        0.92
      );
      this.spawnParticles(trap.x, trap.y - 42, '#FCA5A5', 7, 'spark');
      this.showBotanyLessonOnce(
        'empty_snap',
        'Dato real: Cerrar la Venus en vacío gasta energía; cada trampa aguanta solo 3 a 5 cierres.'
      );
    }
  }

  private hitBoss(
    boss: BugEntity,
    dmg: number,
    label: string,
    source: CapturePlantSource = 'venus',
    burstX?: number,
    burstY?: number
  ): void {
    boss.hp -= dmg;
    boss.hitFlash = 0.16;
    boss.squash = 1.0;
    this.hitstopTimer = 0.055;
    this.addTrauma(0.38);
    this.spawnFloatingText(boss.x, boss.y - 48, label, '#FFE066', 1.18);
    if (boss.hp <= 0) {
      const victoryLine =
        boss.kind === 'boss_moscalero'
          ? "¿Qué mirás, mosca? Andá pa'llá"
          : `¡CHAU ${(boss.bossName || 'JEFE').toUpperCase()}!`;
      this.defeatBug(boss, victoryLine, '#65C466', 1.5, source, burstX, burstY);
      this.syncMusicMode();
    } else {
      this.vfx.spawnCaptureBurst({
        x: burstX ?? boss.x,
        y: burstY ?? boss.y,
        source,
        combo: this.combo,
        auraActive: this.auraActive,
        isBoss: true,
        reducedMotion: this.reducedMotion,
      });
    }
  }

  private addAuraGain(gain: number, fxX: number, fxY: number): void {
    if (gain <= 0) return;
    if (this.auraReady && !this.auraActive) {
      // Overflow Aura while holding for tactical timing converts into crisp bonus points!
      this.score += 25;
      return;
    }
    // Full Tucumán Sun (>= 65%) energizes photosynthesis with +15% faster Aura charge!
    const solarBoost = this.sun >= 65 ? 1.15 : 1.0;
    const scenarioAuraMult = getScenarioById(this.scenarioId).mechanics.auraChargeMult;
    const auraRes = advanceAuraMeter({
      currentAura: this.aura,
      auraActive: this.auraActive,
      gain: gain * solarBoost,
      auraChargeMult: this.mods.auraChargeMult * scenarioAuraMult,
      auraDurationBonus: this.mods.auraDurationBonus,
    });
    this.aura = auraRes.aura;
    if (auraRes.triggeredNow) {
      this.auraReady = true;
      this.audio.playSfx('wave_clear');
      this.vibrate([15, 25, 25]);
      this.spawnImpactRing(fxX, fxY, '#FFE066', 110);
      this.spawnFloatingText(500, 235, '¡AURA LISTA! [R / Y]', '#FFE066', 1.18);
      this.emitHudSnapshot();
    }
  }

  private syncMusicMode(): void {
    if (this.auraActive) {
      this.audio.setMusicMode('aura');
      return;
    }
    const hasLivingBoss = this.bugs.some((b) => b.policy === 'boss' && !b.dying);
    this.audio.setMusicMode(hasLivingBoss ? 'boss' : 'normal');
  }

  private defeatBug(
    bug: BugEntity,
    popupText: string,
    color: string,
    plantBonusMult: number,
    source: CapturePlantSource = 'venus',
    burstX?: number,
    burstY?: number
  ): void {
    if (bug.dying) return;
    bug.dying = true;
    bug.deathTimer = 0.32;
    bug.hitFlash = 0.14;
    bug.squash = 0.9;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboDecayTimer = COMBO_DECAY_WINDOW;
    this.waveKills += 1;
    this.totalEnemiesDefeated += 1;
    if (source !== 'companion') {
      this.capturesByPlant[source] = (this.capturesByPlant[source] ?? 0) + 1;
    }

    const eco = computeEcosystemBonus(this.comboPlants, source);
    this.comboPlants = eco.nextPlants;
    if (eco.bonus.waterBonus > 0) {
      this.water = Math.min(100, this.water + eco.bonus.waterBonus);
    }

    if (bug.stickyTimer > 0 && source !== 'drosera') {
      this.notifyWaveMission({ type: 'drosera_synergy_catch' });
    }
    if (source === 'sarracenia') {
      this.notifyWaveMission({ type: 'sarracenia_dunk' });
    }
    this.notifyWaveMission({ type: 'ecosystem_count', value: eco.bonus.distinctCount });
    if (isMiniBossKind(bug.kind)) {
      this.miniBossesDefeated += 1;
      this.tryUnlockAchievement('cazador_minijefes');
    }

    const scenarioScoreMult = getScenarioById(this.scenarioId).mechanics.scoreMult;
    const pts = calculateCatchScore({
      basePoints: bug.points,
      combo: this.combo,
      auraActive: this.auraActive,
      difficulty: this.difficulty,
      scoreMult: this.mods.scoreMult * scenarioScoreMult,
      plantBonusMult: plantBonusMult * eco.bonus.scoreMult,
      sunLevel: this.sun,
    });
    this.score += pts;

    if (eco.bonus.label) {
      this.spawnFloatingText(
        bug.x,
        Math.max(85, bug.y - 54),
        eco.bonus.waterBonus > 0
          ? `${eco.bonus.label} +${eco.bonus.waterBonus} Agua`
          : eco.bonus.label,
        '#86EFAC',
        1.0
      );
    }

    // Bonus Nyan Fly reward: bursts into refreshing pure distilled water (+12%)!
    if (bug.kind === 'nyan_fly') {
      this.water = Math.min(100, this.water + 12);
      this.spawnParticles(bug.x, bug.y, '#38BDF8', 9, 'droplet');
      this.spawnFloatingText(bug.x, bug.y - 46, '¡NYAN BONUS! +12 Agua', '#7DD3FC', 0.95);
    }

    this.addAuraGain((bug.policy === 'boss' ? 35 : 13) + eco.bonus.auraBonus, bug.x, bug.y);

    if (this.combo >= 10) {
      this.tryUnlockAchievement('combo_10');
    }

    if (this.combo > 0 && this.combo % 8 === 0) {
      this.addTrauma(0.32);
      this.spawnImpactRing(bug.x, bug.y, '#FFE066', 90);
    }

    this.vfx.spawnCaptureBurst({
      x: burstX ?? bug.x,
      y: burstY ?? bug.y,
      source,
      combo: this.combo,
      auraActive: this.auraActive,
      isBoss: bug.policy === 'boss',
      reducedMotion: this.reducedMotion,
    });
    this.spawnFloatingText(
      bug.x,
      bug.y - 22,
      `${popupText} +${pts}`,
      color,
      this.combo >= 5 ? 1.15 : 1.04
    );

    if (this.screen === 'TUTORIAL' && this.tutorialStep === 2) {
      this.tutorialProgress += 1;
      if (this.tutorialProgress >= 2) {
        this.showBanner('¡Listo el tutorial, chango! Arranca la Oleada 1');
        this.beginWave(1);
      }
    }
  }

  private collectDrop(drop: ResourceDrop, viaNepenthes = false): void {
    if (drop.collected) return;
    drop.collected = true;
    const res = resolveDropCollection(drop.kind, this.mods);

    // Reward actively catching pure water with the Nepenthes hanging pitcher!
    const nepWaterBonus =
      viaNepenthes && !res.isHarmful && (drop.kind === 'rain' || drop.kind === 'distilled');
    const hasJarroRainCard = this.ownedCards.some((c) => c.id === 'lluvia_de_jarro');
    const waterDelta = nepWaterBonus
      ? Math.round(res.waterDelta * (hasJarroRainCard ? 1.6 : 1.35))
      : res.waterDelta;
    const scoreDelta = nepWaterBonus
      ? res.scoreDelta + (hasJarroRainCard ? 90 : 50)
      : res.scoreDelta;

    this.water = Math.max(0, Math.min(100, this.water + waterDelta));
    if (res.hpDelta > 0) {
      this.hp = Math.min(this.maxHp, this.hp + res.hpDelta);
    } else if (res.hpDelta < 0) {
      this.damageGreenhouse(Math.abs(res.hpDelta), '¡Agua de canilla tiene minerales!');
    }

    if (res.isHarmful) {
      this.audio.playSfx('water_bad', 0, drop.x);
      this.aura = Math.max(0, this.aura + res.auraDelta);
      this.spawnImpactRing(drop.x, drop.y, '#7A8B52', 50);
      this.spawnParticles(drop.x, drop.y, '#7A8B52', 12, 'droplet');
      this.showBotanyLessonOnce(
        'tap_water',
        'Dato real: Los minerales del agua de canilla se acumulan en el sustrato y dañan las raíces.'
      );
    } else {
      this.audio.playSfx('water_good', this.combo, drop.x);
      this.score += scoreDelta;
      this.goodWaterCollected += 1;
      if (drop.kind === 'rain' || drop.kind === 'distilled') {
        this.notifyWaveMission({ type: 'pure_water_collected' });
      }
      if (this.goodWaterCollected >= 10) {
        this.tryUnlockAchievement('agua_pura');
      }
      if (nepWaterBonus) {
        this.tryUnlockHerbario('nepenthes');
        this.nepenthesPureWaters += 1;
        this.companionHappyTimer = 1.0;
        if (this.nepenthesPureWaters >= 3) {
          this.tryUnlockAchievement('nepenthes_puro');
        }
      }
      this.addAuraGain(res.auraDelta, drop.x, drop.y);

      const label =
        drop.kind === 'milanga'
          ? '¡MILANGA COMPLETA! +1 ♥'
          : nepWaterBonus
          ? hasJarroRainCard
            ? `¡SINERGIA JARRO + AGUA! +${waterDelta}`
            : `¡AL JARRO! +${waterDelta} Agua (+50)`
          : `+${waterDelta} Agua Pura`;
      this.spawnImpactRing(drop.x, drop.y, drop.kind === 'milanga' ? '#FFE066' : '#38BDF8', 54);
      this.spawnFloatingText(
        drop.x,
        drop.y - 16,
        label,
        drop.kind === 'milanga' || nepWaterBonus ? '#FFE066' : '#7DD3FC',
        drop.kind === 'milanga' ? 1.15 : 1.0
      );
      this.spawnParticles(
        drop.x,
        drop.y,
        drop.kind === 'milanga' ? '#FFE066' : '#38BDF8',
        11,
        drop.kind === 'milanga' ? 'star' : 'droplet'
      );

      if (this.screen === 'TUTORIAL' && this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.activePlant = 'drosera';
        this.showBanner('¡Crack! Probá Drosera (arrastrá) o Sarracenia (honda) y atrapá 2 bichos');
      }
    }
  }

  private addMucilageZone(x: number, y: number): void {
    const clampedX = Math.max(90, Math.min(WORLD_W - 90, x));
    const clampedY = Math.max(90, Math.min(480, y));
    if (this.mucilage.length >= 7) {
      this.mucilage.shift();
    }
    const sunBonus = this.sun >= 65 ? 1.15 : 1.0;
    const duration = (4.8 + this.mods.droseraDurationBonus) * sunBonus;
    this.mucilage.push({
      id: this.nextId++,
      x: clampedX,
      y: clampedY,
      radius: Math.round(46 * this.mods.droseraRadiusMult),
      life: duration,
      maxLife: duration,
      curlPhase: 0,
      spawnPop: 0.1,
    });
    this.tryUnlockHerbario('drosera');
    this.spawnParticles(clampedX, clampedY, '#FF99AC', 6, 'droplet');
    this.audio.playSfx('mucilage', 0, clampedX);
    this.showBotanyLessonOnce(
      'drosera_mucilage',
      'Dato real: Los tentáculos de Drosera segregan mucílago pegajoso y se curvan sobre la presa.'
    );
  }

  private damageGreenhouse(amount: number, reason: string): void {
    if (this.waveClearTransitionTimer > 0) return;
    if (this.invincible || this.screen === 'TUTORIAL' || this.pendingDefeat) {
      this.spawnFloatingText(
        500,
        220,
        this.invincible ? 'Invencible (Admin)' : reason,
        '#FFE066',
        0.95
      );
      return;
    }
    const lower = reason.toLowerCase();
    if (lower.includes('canilla')) {
      this.lastDamageCause = 'tap_water';
    } else if (lower.includes('agua')) {
      this.lastDamageCause = 'dehydration';
    } else if (this.bugs.some((b) => b.policy === 'boss' && !b.dying)) {
      this.lastDamageCause = 'boss';
    } else if (this.season === 'verano') {
      this.lastDamageCause = 'summer_heat';
    } else if (this.season === 'invierno') {
      this.lastDamageCause = 'winter_cold';
    } else {
      this.lastDamageCause = 'bugs';
    }

    this.hp = Math.max(0, this.hp - amount);
    this.waveDamageTaken += amount;
    this.totalDamageTaken += amount;
    this.combo = 0;
    this.comboPlants = [];
    this.damageFlash = 1.0;
    this.audio.playSfx('hurt');
    this.vibrate([35, 45, 35]);
    this.addTrauma(0.5);
    this.spawnFloatingText(500, 260, reason, '#FCA5A5', 1.15);

    if (this.hp <= 0) {
      this.pendingDefeat = true;
      this.pendingDefeatTimer = 0.55;
    }
  }

  private finishRun(victory: boolean): void {
    clearRunCheckpoint();
    this.pendingDefeat = false;
    this.audio.stopMusic();
    this.audio.playSfx(victory ? 'wave_clear' : 'micro_lose');
    this.screen = victory ? 'VICTORY' : 'GAME_OVER';
    this.keysHeld.clear();
    this.pointerDown = false;
    this.slingshot.active = false;
    this.slingshot.bugId = null;

    const payload = buildLeaderboardPayload({
      score: this.score,
      previousHighScore: this.previousHighScore,
      maxCombo: this.maxCombo,
      wave: this.wave,
      victory,
      elapsedSec: this.runElapsedSec,
      enemiesDefeated: this.totalEnemiesDefeated,
      damageTaken: this.totalDamageTaken,
      petId: this.companionId,
      difficulty: this.difficulty,
    });

    if (this.dailySeed && !this.usedAdminCheats) {
      recordDailyBestScore(this.dailySeed, payload.score);
    }

    this.previousHighScore = Math.max(this.previousHighScore, payload.highScore);

    const earnedRelics = evaluateRelicUnlocksForRun({
      waveReached: this.wave,
      enemiesDefeated: this.totalEnemiesDefeated,
      maxCombo: this.maxCombo,
      victory,
    });
    const newlyUnlockedRelics = this.usedAdminCheats ? [] : unlockRelicsAndPersist(earnedRelics);

    const endSnapshot: EndRunSnapshot = {
      victory,
      payload,
      botanicalTip: getRandomBotanicalTip(),
      memeQuote: victory
        ? getRandomJoke({ kind: 'victory' }).text
        : getContextualDefeatJoke(this.lastDamageCause).text,
      cardsCollected: this.ownedCards.length,
      waterDropsGood: this.goodWaterCollected,
      emptySnaps: this.totalEmptySnaps,
      usedAdminCheats: this.usedAdminCheats,
      dailySeed: this.dailySeed,
      defeatCause: victory ? undefined : this.lastDamageCause,
      newlyUnlockedRelics,
      botanyQuizCorrect: this.botanyQuizCorrect,
      botanyQuizAnswered: this.botanyQuizAnswered,
      scenarioId: this.scenarioId,
      missionsCompleted: this.missionsCompleted,
      miniBossesDefeated: this.miniBossesDefeated,
      capturesByPlant: { ...this.capturesByPlant },
    };

    this.emitHudSnapshot();
    this.callbacks.onRunFinished(endSnapshot);
  }

  // ===== INPUT HANDLERS =====

  private capturePointer(pointerId: number): void {
    try {
      this.canvas.setPointerCapture(pointerId);
      this.activePointerId = pointerId;
    } catch {
      this.activePointerId = null;
    }
  }

  private releaseCapturedPointer(): void {
    if (this.activePointerId !== null) {
      try {
        if (this.canvas.hasPointerCapture(this.activePointerId)) {
          this.canvas.releasePointerCapture(this.activePointerId);
        }
      } catch {
        // ignore if already released
      }
      this.activePointerId = null;
    }
  }

  private onPointerDown(e: PointerEvent): void {
    this.audio.unlock();
    this.gamepadCursorActive = false;
    const isDirectTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const touchPad = isDirectTouch ? 22 : 0;
    const { x, y } = this.screenToWorld(e.clientX, e.clientY);

    if (this.screen === 'MICROGAME') {
      this.pointerWorldX = x;
      this.pointerWorldY = y;
      this.pointerDown = true;
      this.microJustClicked = true;
      return;
    }

    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') return;

    // Multi-touch ergonomics (Phones & Tablets — Android/iPadOS): a second finger can quick-tap drops,
    // Pinguicula gnats, or 2/2 ready Venus traps WITHOUT disrupting an active primary drag!
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) {
      if (isDirectTouch) {
        this.spawnImpactRing(x, y, 'rgba(255, 253, 245, 0.72)', 20);
      }
      for (const drop of this.drops) {
        if (
          !drop.collected &&
          drop.kind !== 'tap' &&
          Math.hypot(drop.x - x, drop.y - y) <= drop.radius + 26 + touchPad
        ) {
          this.collectDrop(drop);
          return;
        }
      }
      for (const spot of this.pinguiculas) {
        if (spot.gnatActive && Math.hypot(spot.x - x, spot.y - 26 - y) <= 54 + touchPad) {
          this.slapPinguiculaSpot(spot);
          return;
        }
      }
      for (const trap of this.traps) {
        if (
          trap.state === 'open' &&
          trap.triggerTouches >= 2 &&
          Math.hypot(trap.x - x, trap.y - 42 - y) <= trap.radius + 20 + touchPad
        ) {
          this.triggerVenusSnap(trap);
          return;
        }
      }
      return;
    }

    this.pointerWorldX = x;
    this.pointerWorldY = y;
    this.pointerDown = true;
    if (isDirectTouch) {
      this.spawnImpactRing(x, y, 'rgba(255, 253, 245, 0.72)', 20);
    }

    // 1. Direct tap on BENEFICIAL falling drops (rain, distilled, milanga) — prioritized over hazards!
    for (const drop of this.drops) {
      if (
        !drop.collected &&
        drop.kind !== 'tap' &&
        Math.hypot(drop.x - x, drop.y - y) <= drop.radius + 26 + touchPad
      ) {
        this.collectDrop(drop);
        return;
      }
    }

    // 2. Direct tap on popping Pinguicula substrate gnats (works from ANY plant tool!)
    const pingRadius = (this.activePlant === 'pinguicula' ? 62 : 48) + touchPad;
    for (const spot of this.pinguiculas) {
      if (spot.gnatActive && Math.hypot(spot.x - x, spot.y - 26 - y) <= pingRadius) {
        this.slapPinguiculaSpot(spot);
        return;
      }
    }

    // 3. Direct tap on a Venus trap (when Venus is active, or tight tap on a 2-touch-ready trap)
    for (const trap of this.traps) {
      const dist = Math.hypot(trap.x - x, trap.y - 42 - y);
      const tightRadius =
        this.activePlant === 'sarracenia' ? trap.radius - 4 : trap.radius + 18 + touchPad;
      if (dist <= tightRadius && (this.activePlant === 'venus' || trap.triggerTouches >= 2)) {
        this.triggerVenusSnap(trap);
        return;
      }
    }

    // 4. Smart direct Nepenthes grab: dragging on the hanging pitcher (or top vine band on touch/tablet) moves it!
    const nearNepPitcher =
      Math.abs(x - this.nepenthes.x) <= this.nepenthes.width * 0.65 + touchPad &&
      Math.abs(y - this.nepenthes.y) <= this.nepenthes.height * 0.62 + touchPad;
    const onTouchVineBand =
      isDirectTouch && y <= 220 && this.activePlant !== 'drosera' && this.activePlant !== 'sarracenia';
    if ((nearNepPitcher || onTouchVineBand) && e.button !== 2 && this.activePlant !== 'drosera') {
      this.draggingNepenthesDirectly = true;
      this.capturePointer(e.pointerId);
      this.nepenthes.targetX = Math.max(120, Math.min(WORLD_W - 120, x));
      return;
    }

    // 5. Active plant tool interactions
    if (this.activePlant === 'drosera' || e.button === 2) {
      this.capturePointer(e.pointerId);
      this.addMucilageZone(x, y);
      this.mucilagePaintCooldown = 0.2;
      return;
    } else if (this.activePlant === 'sarracenia') {
      let closest: BugEntity | null = null;
      let bestDist = 140 + (isDirectTouch ? 38 : 0);
      for (const bug of this.bugs) {
        if (bug.dying) continue;
        const d = Math.hypot(bug.x - x, bug.y - y);
        if (d < bestDist) {
          bestDist = d;
          closest = bug;
        }
      }
      if (closest) {
        this.capturePointer(e.pointerId);
        closest.squash = 0.5;
        this.slingshot = {
          active: true,
          bugId: closest.id,
          startX: closest.x,
          startY: closest.y,
          currX: x,
          currY: y,
          powerMult: this.mods.sarraceniaPowerMult,
        };
        if (!this.hasFlungOnce) {
          this.spawnFloatingText(
            closest.x,
            Math.max(95, closest.y - 42),
            '← Tirá para atrás y soltá al jarro →',
            '#FFE066',
            0.94
          );
        }
        return;
      }
    } else if (this.activePlant === 'nepenthes') {
      this.draggingNepenthesDirectly = true;
      this.capturePointer(e.pointerId);
      this.nepenthes.targetX = Math.max(120, Math.min(WORLD_W - 120, x));
      return;
    } else if (this.activePlant === 'venus') {
      let nearest: VenusTrap | null = null;
      let best = 96 + touchPad;
      for (const trap of this.traps) {
        const d = Math.hypot(trap.x - x, trap.y - 42 - y);
        if (d < best) {
          best = d;
          nearest = trap;
        }
      }
      if (nearest) {
        this.triggerVenusSnap(nearest);
        return;
      }
    }

    // 6. Tap water drop hit-test LAST so players never eat accidental mineral damage behind a valid target!
    for (const drop of this.drops) {
      if (!drop.collected && drop.kind === 'tap' && Math.hypot(drop.x - x, drop.y - y) <= drop.radius + 14) {
        this.collectDrop(drop);
        return;
      }
    }
  }

  private updateHoverTargetsAt(x: number, y: number): void {
    let foundTrap: number | null = null;
    for (const trap of this.traps) {
      if (trap.state === 'open' && Math.hypot(trap.x - x, trap.y - 42 - y) <= trap.radius + 16) {
        foundTrap = trap.id;
        break;
      }
    }
    this.hoverTrapId = foundTrap;

    let foundBug: number | null = null;
    let bestBugD = 90;
    for (const bug of this.bugs) {
      if (bug.dying) continue;
      const d = Math.hypot(bug.x - x, bug.y - y);
      if (d < bestBugD) {
        bestBugD = d;
        foundBug = bug.id;
      }
    }
    this.hoverBugId = foundBug;
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) {
      return;
    }
    this.gamepadCursorActive = false;
    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = x;
    this.pointerWorldY = y;

    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL' && this.screen !== 'MICROGAME') {
      this.hoverTrapId = null;
      this.hoverBugId = null;
      return;
    }

    this.updateHoverTargetsAt(x, y);

    if (this.activePlant === 'nepenthes' || this.draggingNepenthesDirectly) {
      this.nepenthes.targetX = Math.max(120, Math.min(WORLD_W - 120, x));
    }

    if (this.slingshot.active) {
      this.slingshot.currX = x;
      this.slingshot.currY = y;
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) {
      return;
    }
    this.pointerDown = false;
    this.draggingNepenthesDirectly = false;
    this.releaseCapturedPointer();
    if (this.slingshot.active) {
      this.releaseActiveSlingshot();
    }
  }

  private onPointerCancel(): void {
    this.pointerDown = false;
    this.draggingNepenthesDirectly = false;
    this.releaseCapturedPointer();
    this.slingshot.active = false;
    this.slingshot.bugId = null;
  }

  private cyclePlant(delta: 1 | -1): void {
    const order: PlantType[] = ['venus', 'drosera', 'sarracenia', 'nepenthes', 'pinguicula'];
    const idx = order.indexOf(this.activePlant);
    const next = order[(idx + delta + order.length) % order.length];
    this.selectPlant(next);
  }

  private onWheel(e: WheelEvent): void {
    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') return;
    if (Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    this.cyclePlant(e.deltaY > 0 ? 1 : -1);
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    this.keysHeld.add(e.code);

    if (e.code === 'KeyM') {
      this.audio.toggleMute();
      this.emitHudSnapshot();
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (
        this.screen === 'PLAYING' ||
        this.screen === 'TUTORIAL' ||
        this.screen === 'MICROGAME' ||
        this.screen === 'PAUSED'
      ) {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.screen === 'MICROGAME') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.microActionJustPressed = true;
      }
      return;
    }

    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') return;

    if (e.code === 'Tab') {
      e.preventDefault();
      this.cyclePlant(e.shiftKey ? -1 : 1);
    } else if (e.code === 'Digit1') this.selectPlant('venus');
    else if (e.code === 'Digit2') this.selectPlant('drosera');
    else if (e.code === 'Digit3') this.selectPlant('sarracenia');
    else if (e.code === 'Digit4') this.selectPlant('nepenthes');
    else if (e.code === 'Digit5') this.selectPlant('pinguicula');
    else if (e.code === 'KeyQ' && this.traps[0]) this.triggerVenusSnap(this.traps[0]);
    else if (e.code === 'KeyW' && this.traps[1]) this.triggerVenusSnap(this.traps[1]);
    else if (e.code === 'KeyE' && this.traps[2]) this.triggerVenusSnap(this.traps[2]);
    else if (e.code === 'KeyF' && this.pinguiculas[0]?.gnatActive) this.slapPinguiculaSpot(this.pinguiculas[0]);
    else if (e.code === 'KeyG' && this.pinguiculas[1]?.gnatActive) this.slapPinguiculaSpot(this.pinguiculas[1]);
    else if (e.code === 'KeyH' && this.pinguiculas[2]?.gnatActive) this.slapPinguiculaSpot(this.pinguiculas[2]);
    else if (e.code === 'KeyJ' && this.pinguiculas[3]?.gnatActive) this.slapPinguiculaSpot(this.pinguiculas[3]);
    else if (e.code === 'KeyR') {
      this.activateAuraOverdrive();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
      this.deployNectarLure();
    } else if (e.code === 'Space') {
      e.preventDefault();
      this.handleKeyboardSpaceAction();
    }
  }

  private pollGamepadFrame(dt: number): void {
    const gp = this.gamepad.poll(dt);
    this.gamepadSnap = gp;

    if (gp.connected !== this.lastGamepadConnected) {
      this.lastGamepadConnected = gp.connected;
      if (gp.connected) {
        this.gamepadCursorActive = true;
      }
      this.emitHudSnapshot();
    }
    if (!gp.connected) return;
    if (gp.anyActivity) {
      this.gamepadCursorActive = true;
      this.audio.unlock();
    }

    // 1. Microgame gamepad controls
    if (this.screen === 'MICROGAME') {
      if (Math.abs(gp.leftX) > 0.01 || Math.abs(gp.leftY) > 0.01) {
        this.pointerWorldX = Math.max(40, Math.min(WORLD_W - 40, this.pointerWorldX + gp.leftX * 560 * dt));
        this.pointerWorldY = Math.max(50, Math.min(WORLD_H - 40, this.pointerWorldY + gp.leftY * 520 * dt));
      }
      if (gp.aPressed || gp.rtPressed || gp.xPressed) {
        this.microActionJustPressed = true;
        this.microJustClicked = true;
      }
      if (gp.startPressed) {
        this.togglePause();
      }
      return;
    }

    // 2. Active gameplay & tutorial gamepad controls
    if (this.screen === 'PLAYING' || this.screen === 'TUTORIAL') {
      if (gp.startPressed) {
        this.togglePause();
        return;
      }
      if (gp.lbPressed) this.cyclePlant(-1);
      if (gp.rbPressed) this.cyclePlant(1);
      if (gp.navLeft && Math.abs(gp.leftX) < 0.35) this.cyclePlant(-1);
      if (gp.navRight && Math.abs(gp.leftX) < 0.35) this.cyclePlant(1);
      if (gp.navUp && Math.abs(gp.leftY) < 0.35) {
        if (this.auraReady) {
          this.activateAuraOverdrive();
        } else {
          this.deployNectarLure(this.pointerWorldX, this.pointerWorldY);
        }
      }
      if (gp.navDown && Math.abs(gp.leftY) < 0.35) {
        const readyTrap = this.traps.find((t) => t.state === 'open' && t.triggerTouches >= 2);
        if (readyTrap) {
          this.triggerVenusSnap(readyTrap);
        } else {
          let nearest: VenusTrap | null = null;
          let best = 9999;
          for (const t of this.traps) {
            if (t.state !== 'open') continue;
            const d = Math.hypot(t.x - this.pointerWorldX, t.y - 42 - this.pointerWorldY);
            if (d < best) {
              best = d;
              nearest = t;
            }
          }
          if (nearest) this.triggerVenusSnap(nearest);
        }
      }

      if (gp.bPressed) {
        this.deployNectarLure(this.pointerWorldX, this.pointerWorldY);
      }

      if (gp.yPressed) {
        if (this.auraReady) {
          this.activateAuraOverdrive();
        } else {
          // Never telekinetically suck bugs into pitchers — slap a popping Pinguicula gnat under cursor or show Aura cue
          const gnatUnderCursor = this.pinguiculas.find(
            (s) => s.gnatActive && Math.hypot(s.x - this.pointerWorldX, s.y - 26 - this.pointerWorldY) <= 95
          );
          if (gnatUnderCursor) {
            this.slapPinguiculaSpot(gnatUnderCursor);
          } else {
            this.spawnFloatingText(
              this.pointerWorldX,
              Math.max(105, this.pointerWorldY - 32),
              `Aura ${Math.round(this.aura)}%`,
              '#A78BFA',
              0.85
            );
          }
        }
      }

      if (gp.xPressed) {
        // Instant Smart Venus Snap: always snaps any 2/2 ready trap first!
        const readyTrap = this.traps.find((t) => t.state === 'open' && t.triggerTouches >= 2);
        if (readyTrap) {
          this.triggerVenusSnap(readyTrap);
        } else {
          let nearest: VenusTrap | null = null;
          let best = 9999;
          for (const t of this.traps) {
            if (t.state !== 'open') continue;
            const d = Math.hypot(t.x - this.pointerWorldX, t.y - 42 - this.pointerWorldY);
            if (d < best) {
              best = d;
              nearest = t;
            }
          }
          if (nearest) this.triggerVenusSnap(nearest);
        }
      }

      if (gp.aPressed) {
        this.triggerGamepadContextAction();
      }

      if (gp.rtPressed) {
        // Manual Sarracenia slingshot ONLY — grabs a bug near cursor and requires real stick pull to fire!
        if (!this.tryGrabBugForSlingshot(this.pointerWorldX, this.pointerWorldY, true)) {
          this.spawnFloatingText(
            this.pointerWorldX,
            Math.max(105, this.pointerWorldY - 32),
            'Acercá la mira al bicho + RT y apuntá con Stick',
            '#FFE066',
            0.84
          );
        }
      }

      if ((gp.aReleased || gp.rtReleased) && this.slingshot.active && this.gamepadSlingshotActive) {
        this.releaseActiveSlingshot();
        this.gamepadSlingshotActive = false;
      }
      return;
    }

    // 3. Full 2D Spatial DOM Menu / Modal Navigation for Title, Setup, CardChoice, Evolution, Pause, Herbario, EndScreen
    if (gp.startPressed) {
      if (this.screen === 'PAUSED') {
        this.resumeGame();
        return;
      }
      if (this.screen === 'TITLE' && !hasOpenMenuDialog()) {
        const startBtn = document.querySelector<HTMLElement>('[data-start="true"]');
        if (startBtn) {
          startBtn.click();
          return;
        }
      }
      if (this.screen === 'SETUP') {
        const launchBtn = document.querySelector<HTMLElement>('[role="dialog"] [data-start="true"]');
        if (launchBtn) {
          launchBtn.click();
          return;
        }
      }
    }

    // Ensure a clearly highlighted menu control exists inside the topmost active menu/dialog
    if (this.gamepadCursorActive) {
      ensureMenuGamepadFocus();
    }

    let movedFocus = false;
    if (gp.navDown) {
      movedFocus = moveDomFocus('down');
    } else if (gp.navUp) {
      movedFocus = moveDomFocus('up');
    } else if (gp.navRight) {
      movedFocus = moveDomFocus('right');
    } else if (gp.navLeft) {
      movedFocus = moveDomFocus('left');
    }
    if (movedFocus) {
      this.audio.playSfx('click');
    }

    if (gp.lbPressed) {
      if (cycleActiveDialogTab(-1)) this.audio.playSfx('click');
    } else if (gp.rbPressed) {
      if (cycleActiveDialogTab(1)) this.audio.playSfx('click');
    }

    if (Math.abs(gp.rightY) > 0.12) {
      scrollActiveMenu(gp.rightY * 520 * Math.max(0.016, dt));
    }

    if (gp.aPressed) {
      const scope = getActiveMenuScope() ?? document;
      const active =
        scope.querySelector<HTMLElement>('[data-gamepad-focus="1"]') ??
        (document.activeElement as HTMLElement | null);
      if (active && active.tagName !== 'BODY' && active.tagName !== 'CANVAS') {
        active.click();
      } else {
        focusDefaultMenuControl();
      }
    } else if (gp.bPressed) {
      const openTipClose = document.querySelector<HTMLElement>(
        '[data-testid="botany-glossary-tooltip"] button'
      );
      if (openTipClose) {
        openTipClose.click();
      } else if (this.screen === 'PAUSED') {
        this.resumeGame();
      } else {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
      }
    }
  }

  private tryGrabBugForSlingshot(x: number, y: number, viaGamepad: boolean): boolean {
    let closest: BugEntity | null = null;
    let bestDist = viaGamepad ? 145 : 140;
    for (const bug of this.bugs) {
      if (bug.dying || bug.flung) continue;
      const d = Math.hypot(bug.x - x, bug.y - y);
      if (d < bestDist) {
        bestDist = d;
        closest = bug;
      }
    }
    if (!closest) return false;
    closest.squash = 0.5;
    this.gamepadSlingshotActive = viaGamepad;
    // Start with ZERO pre-pull so tapping RT never auto-sucks insects into pitchers!
    this.slingshot = {
      active: true,
      bugId: closest.id,
      startX: closest.x,
      startY: closest.y,
      currX: closest.x,
      currY: closest.y,
      powerMult: this.mods.sarraceniaPowerMult,
    };
    return true;
  }

  private releaseActiveSlingshot(): void {
    if (!this.slingshot.active) return;
    const bug = this.bugs.find((b) => b.id === this.slingshot.bugId && !b.dying);
    if (bug) {
      const pullDist = Math.hypot(
        this.slingshot.startX - this.slingshot.currX,
        this.slingshot.startY - this.slingshot.currY
      );
      if (pullDist > 18) {
        const vel = computeSlingshotVelocity(
          this.slingshot.startX,
          this.slingshot.startY,
          this.slingshot.currX,
          this.slingshot.currY,
          this.mods.sarraceniaPowerMult
        );
        bug.flung = true;
        bug.manualSlingshot = true;
        bug.flungAge = 0;
        bug.vx = vel.vx;
        bug.vy = vel.vy;
        bug.squash = 0.8;
        bug.trail = [{ x: bug.x, y: bug.y }];
        this.hasFlungOnce = true;
        this.spawnParticles(bug.x, bug.y, '#FFE066', 6, 'spark');
        this.audio.playSfx('sling_release', 0, bug.x);
      }
    }
    this.slingshot.active = false;
    this.slingshot.bugId = null;
  }

  private triggerGamepadContextAction(): void {
    const x = this.pointerWorldX;
    const y = this.pointerWorldY;

    // 1. Collect beneficial falling drop under cursor
    for (const drop of this.drops) {
      if (!drop.collected && drop.kind !== 'tap' && Math.hypot(drop.x - x, drop.y - y) <= drop.radius + 58) {
        this.collectDrop(drop);
        return;
      }
    }
    // 2. Slap popping Pinguicula gnat (under cursor or any active gnat when Pinguicula selected)
    for (const spot of this.pinguiculas) {
      if (spot.gnatActive && Math.hypot(spot.x - x, spot.y - 26 - y) <= 86) {
        this.slapPinguiculaSpot(spot);
        return;
      }
    }
    if (this.activePlant === 'pinguicula') {
      const anyGnat = this.pinguiculas.find((s) => s.gnatActive);
      if (anyGnat) {
        this.slapPinguiculaSpot(anyGnat);
        return;
      }
    }
    // 3. Active plant tool
    if (this.activePlant === 'drosera') {
      this.addMucilageZone(x, y);
      this.mucilagePaintCooldown = 0.24;
      return;
    }
    if (this.activePlant === 'sarracenia') {
      if (!this.tryGrabBugForSlingshot(x, y, true)) {
        this.spawnFloatingText(
          x,
          Math.max(105, y - 32),
          'Apuntá al bicho y mantené A/RT + Stick',
          '#FFE066',
          0.84
        );
      }
      return;
    }
    // 4. Smart Venus snap (ready 2/2 trap first, or trap under cursor)
    const readyTrap = this.traps.find((t) => t.state === 'open' && t.triggerTouches >= 2);
    if (readyTrap) {
      this.triggerVenusSnap(readyTrap);
      return;
    }
    for (const trap of this.traps) {
      if (trap.state === 'open' && Math.hypot(trap.x - x, trap.y - 42 - y) <= trap.radius + 36) {
        this.triggerVenusSnap(trap);
        return;
      }
    }
    // Fallback: quick slap any popping gnat or collect nearby water drop
    const fallbackGnat = this.pinguiculas.find((s) => s.gnatActive);
    if (fallbackGnat) this.slapPinguiculaSpot(fallbackGnat);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private handleKeyboardSpaceAction(): void {
    const activeGnat = this.pinguiculas.find((s) => s.gnatActive);
    if (activeGnat && this.activePlant === 'pinguicula') {
      this.slapPinguiculaSpot(activeGnat);
      return;
    }

    if (this.activePlant === 'drosera') {
      this.addMucilageZone(this.pointerWorldX, this.pointerWorldY);
      return;
    }

    if (this.activePlant === 'sarracenia') {
      if (this.sarraceniaQuickCooldown > 0) return;
      const target = this.bugs.find((b) => !b.dying && !b.flung);
      if (target) {
        const pitcher = target.x < 500 ? this.sarracenias[0] : this.sarracenias[1];
        target.flung = true;
        target.manualSlingshot = false;
        target.flungAge = 0;
        target.squash = 0.75;
        target.trail = [{ x: target.x, y: target.y }];
        const flightTime = 0.56;
        target.vx = (pitcher.x - target.x) / flightTime;
        target.vy = (pitcher.y - 18 - target.y - 0.5 * SLINGSHOT_GRAVITY * flightTime * flightTime) / flightTime;
        this.sarraceniaQuickCooldown = SARRACENIA_QUICK_COOLDOWN;
        this.spawnParticles(target.x, target.y, '#FFE066', 6, 'spark');
        this.audio.playSfx('sling_release', 0, target.x);
        return;
      }
    }

    const readyTrap = this.traps.find((t) => t.state === 'open' && t.triggerTouches >= 2);
    if (readyTrap) {
      this.triggerVenusSnap(readyTrap);
    } else if (activeGnat) {
      this.slapPinguiculaSpot(activeGnat);
    } else {
      const openTrap =
        this.traps[1]?.state === 'open'
          ? this.traps[1]
          : this.traps.find((t) => t.state === 'open');
      if (openTrap) this.triggerVenusSnap(openTrap);
    }
  }

  private slapPinguiculaSpot(spot: PinguiculaSpot): void {
    spot.gnatActive = false;
    spot.hitFlash = 0.24;
    spot.squash = 0.95;
    this.hitstopTimer = 0.03;
    this.addTrauma(0.18);
    this.audio.playSfx('pinguicula_slap', this.combo, spot.x);
    this.vibrate(15);
    this.companionHappyTimer = 1.0;
    this.tryUnlockHerbario('pinguicula');
    this.pinguiculaSlaps += 1;
    if (this.pinguiculaSlaps >= 5) {
      this.tryUnlockAchievement('pinguicula_reflejos');
    }
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboDecayTimer = COMBO_DECAY_WINDOW;
    this.waveKills += 1;
    this.totalEnemiesDefeated += 1;
    this.capturesByPlant.pinguicula += 1;

    const eco = computeEcosystemBonus(this.comboPlants, 'pinguicula');
    this.comboPlants = eco.nextPlants;
    if (eco.bonus.waterBonus > 0) {
      this.water = Math.min(100, this.water + eco.bonus.waterBonus);
    }
    this.notifyWaveMission({ type: 'pinguicula_slap' });
    this.notifyWaveMission({ type: 'ecosystem_count', value: eco.bonus.distinctCount });

    const syn = computeSynergyBonus({
      catchMethod: 'pinguicula',
      wasSlowedByDrosera: false,
      ownedCardIds: this.ownedCards.map((c) => c.id),
      hasActiveMucilage: this.mucilage.length > 0,
    });
    const scenarioScoreMult = getScenarioById(this.scenarioId).mechanics.scoreMult;
    const pts = calculateCatchScore({
      basePoints: 110 + this.mods.pinguiculaBonusPoints,
      combo: this.combo,
      auraActive: this.auraActive,
      difficulty: this.difficulty,
      scoreMult: this.mods.scoreMult * scenarioScoreMult,
      plantBonusMult: syn.scoreMult * eco.bonus.scoreMult,
      sunLevel: this.sun,
    });
    this.score += pts;
    this.addAuraGain(13 + syn.auraBonus + eco.bonus.auraBonus, spot.x, spot.y - 24);
    if (eco.bonus.label) {
      this.spawnFloatingText(
        spot.x,
        spot.y - 76,
        eco.bonus.waterBonus > 0
          ? `${eco.bonus.label} +${eco.bonus.waterBonus} Agua`
          : eco.bonus.label,
        '#86EFAC',
        0.96
      );
    }
    if (this.combo >= 10) {
      this.tryUnlockAchievement('combo_10');
    }
    this.vfx.spawnCaptureBurst({
      x: spot.x,
      y: spot.y - 24,
      source: 'pinguicula',
      combo: this.combo,
      auraActive: this.auraActive,
      reducedMotion: this.reducedMotion,
    });
    this.spawnFloatingText(
      spot.x,
      spot.y - 46,
      syn.label ? `${syn.label} +${pts}` : `¡CHAU MOSQUITA! +${pts}`,
      syn.label ? '#65C466' : '#F49FB6',
      0.98
    );
    this.showBotanyLessonOnce(
      'pinguicula_gnat',
      'Dato real: La Pinguicula es ideal contra las mosquitas negras del sustrato (Sciaridae).'
    );
  }

  // ===== ZERO-GC POOLED VFX DELEGATION =====

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: ParticleShape = 'circle'
  ): void {
    this.vfx.spawnParticles(x, y, color, count, shape);
  }

  private spawnImpactRing(x: number, y: number, color: string, maxRadius = 60): void {
    this.vfx.spawnImpactRing(x, y, color, maxRadius);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.vfx.spawnFloatingText(x, y, text, color, scale);
  }

  private addTrauma(amount: number): void {
    if (this.reducedMotion) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.uxPrefs.hapticsEnabled || this.reducedMotion) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported vibrate calls
      }
    }
    const dur = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
    const intensity = dur >= 50 ? 0.65 : dur >= 25 ? 0.42 : 0.25;
    this.gamepad.rumble(Math.min(180, Math.max(35, dur)), intensity, intensity * 0.7, true);
  }

  private showBanner(text: string, durationSec = 3.6): void {
    this.bannerText = text;
    this.bannerTimer = durationSec;
  }

  private showBotanyLessonOnce(key: string, text: string): void {
    if (this.screen !== 'PLAYING' || this.seenBotanyLessons.has(key)) return;
    this.seenBotanyLessons.add(key);
    this.showBanner(text, 4.6);
  }

  private tryUnlockAchievement(id: string): void {
    const res = unlockAchievement(id);
    if (res.unlockedNow) {
      this.lastUnlockedAchievement = id;
      this.callbacks.onAchievementUnlocked(id);
    }
  }

  private tryUnlockHerbario(id: string): void {
    const res = unlockHerbarioEntry(id);
    if (res.unlockedNow) {
      this.callbacks.onHerbarioUnlocked?.(id);
    }
    if (res.all.length >= 6) {
      this.tryUnlockAchievement('herbario_completo');
    }
  }

  private render(): void {
    const shakeMag = this.reducedMotion ? 0 : this.trauma * this.trauma * 16;
    const shakeX = shakeMag ? Math.sin(this.simTime * 71) * shakeMag : 0;
    const shakeY = shakeMag ? Math.cos(this.simTime * 89) * shakeMag : 0;

    const companionMood: CompanionMood = this.auraActive
      ? 'aura'
      : this.drops.some((d) => !d.collected && d.kind === 'tap')
      ? 'alert'
      : this.combo >= 5 || this.companionHappyTimer > 0
      ? 'happy'
      : 'idle';

    renderGameFrame(this.ctx, this.vp, {
      time: this.simTime,
      season: this.season,
      scenarioId: this.scenarioId,
      dayPhase: this.dayPhase,
      auraActive: this.auraActive,
      auraTimeLeft: this.auraTimeLeft,
      damageFlash: this.damageFlash,
      waterLevel: this.water,
      reducedMotion: this.reducedMotion,
      highContrast: this.uxPrefs.highContrast,
      shakeX,
      shakeY,
      activePlant: this.activePlant,
      companionId: this.companionId,
      companionHop: this.companionHop,
      companionMood,
      traps: this.traps,
      mucilage: this.mucilage,
      nectarLure: this.nectarLure,
      sarracenias: this.sarracenias,
      nepenthes: this.nepenthes,
      pinguiculas: this.pinguiculas,
      bugs: this.bugs,
      drops: this.drops,
      particles: this.vfx.particles,
      impactRings: this.vfx.impactRings,
      pollen: this.vfx.pollen,
      floatingTexts: this.vfx.floatingTexts,
      slingshot: this.slingshot,
      windAccelX: this.getActiveWindAccelX(),
      activeCultivars: this.activeCultivars,
      pointerWorldX: this.pointerWorldX,
      pointerWorldY: this.pointerWorldY,
      gamepadCursorActive: this.gamepadCursorActive,
      hoverTrapId: this.hoverTrapId,
      hoverBugId: this.hoverBugId,
      microgame: this.microgame,
      isTitleBackdrop:
        this.screen === 'TITLE' || this.screen === 'SETUP' || this.screen === 'LEADERBOARD',
    });
  }

  private emitHudSnapshot(): void {
    const def = getWaveDefinition(this.wave);
    const seasonMeta = SEASONS[this.season];
    const boss = this.bugs.find((b) => b.policy === 'boss' && !b.dying);
    const tutorialText = this.screen === 'TUTORIAL' ? getTutorialStepText(this.tutorialStep) : '';
    const venusReadyCount = this.traps.filter((t) => t.state === 'open' && t.triggerTouches >= 2).length;
    const pinguiculaAlertCount = this.pinguiculas.filter((s) => s.gnatActive || s.gnatTelegraph > 0).length;
    const comboTimeRatio =
      this.combo > 1 ? Math.max(0, Math.min(1, this.comboDecayTimer / COMBO_DECAY_WINDOW)) : 0;

    this.callbacks.onHudUpdate({
      screen: this.screen,
      wave: this.wave,
      season: this.season,
      seasonName: seasonMeta.name,
      tempLabel: seasonMeta.tempLabel,
      waveTitle: def.title,
      waveKills: this.waveKills,
      waveTargetKills: this.waveTargetKills,
      liveBugCount: this.bugs.filter((b) => !b.dying).length,
      hp: this.hp,
      maxHp: this.maxHp,
      water: Math.round(this.water),
      sun: Math.round(this.sun),
      dayPhase: this.dayPhase,
      score: Math.round(this.score),
      highScore: Math.max(Math.round(this.score), this.previousHighScore),
      combo: this.combo,
      comboTimeRatio,
      maxCombo: this.maxCombo,
      aura: Math.round(this.aura),
      auraReady: this.auraReady,
      auraActive: this.auraActive,
      auraTimeLeft: Number(this.auraTimeLeft.toFixed(1)),
      auraPhrase: this.auraPhrase,
      nectarCooldown: Number(this.nectarCooldown.toFixed(1)),
      nectarCooldownMax: NECTAR_LURE_COOLDOWN,
      nectarActive: Boolean(this.nectarLure),
      ecosystemCount: this.comboPlants.length,
      gamepadConnected: this.gamepadSnap.connected,
      gamepadName: this.gamepadSnap.name,
      activePlant: this.activePlant,
      venusReadyCount,
      pinguiculaAlertCount,
      companionId: this.companionId,
      difficulty: this.difficulty,
      scenarioId: this.scenarioId,
      bossActive: Boolean(boss),
      bossIsMini: Boolean(boss && isMiniBossKind(boss.kind)),
      bossName: boss?.bossName || '',
      bossHp: boss?.hp || 0,
      bossMaxHp: boss?.maxHp || 1,
      waveClearTransition: this.waveClearTransitionTimer > 0,
      ownedCards: [...this.ownedCards],
      cardChoices: [...this.cardChoices],
      activeCultivars: { ...this.activeCultivars },
      evolutionChoices: [...this.evolutionChoices],
      activeRelicId: this.activeRelicId,
      activeMutators: [...this.activeMutators],
      mutatorScoreMult: this.mutatorSummary.scoreMult,
      tutorialStep: this.tutorialStep,
      tutorialText,
      tutorialTimeLeft: Math.ceil(this.tutorialTimeLeft),
      microgameTitle: this.microgame?.title || '',
      microgameInstruction: this.microgame?.instruction || '',
      microgameTimeLeft: this.microgame ? Number(this.microgame.timeLeft.toFixed(1)) : 0,
      microgameProgress: this.microgame?.progress || 0,
      microgameGoal: this.microgame?.goal || 1,
      fps: this.currentFps,
      muted: this.audio.isMuted(),
      invincible: this.invincible,
      dormancyWarning: seasonMeta.dormancyActive,
      winterBonusActive: this.winterBonusActive,
      dailySeed: this.dailySeed,
      highContrast: this.uxPrefs.highContrast,
      bannerText: this.bannerText,
      lastUnlockedAchievement: this.lastUnlockedAchievement,
      botanyChallenge: this.activeBotanyChallenge,
      botanyChallengeAnswered: this.botanyChallengeAnswered,
      botanyQuizCorrect: this.botanyQuizCorrect,
      botanyQuizAnswered: this.botanyQuizAnswered,
      waveMission: this.waveMission ? { ...this.waveMission } : null,
      missionsCompleted: this.missionsCompleted,
    });
  }

  private notifyWaveMission(event: WaveMissionEvent): void {
    if (this.screen !== 'PLAYING' || !this.waveMission) return;
    const res = advanceWaveMission(this.waveMission, event);
    this.waveMission = res.next;
    if (res.completedNow && res.next) {
      this.missionsCompleted += 1;
      this.score += res.next.rewardScore;
      this.water = Math.min(100, this.water + res.next.rewardWater);
      this.addAuraGain(res.next.rewardAura, 500, 175);
      this.audio.playSfx('wave_clear');
      this.spawnImpactRing(500, 195, '#65C466', 92);
      this.spawnParticles(500, 195, '#FFE066', 14, 'star');
      this.spawnFloatingText(
        500,
        170,
        `¡MISIÓN CUMPLIDA! +${res.next.rewardScore} pts · +${res.next.rewardWater} Agua`,
        '#86EFAC',
        1.1
      );
    }
  }
}
