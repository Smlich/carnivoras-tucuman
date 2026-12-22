import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ACHIEVEMENTS, loadUnlockedAchievements } from './content/achievements';
import { PlantType } from './content/cards';
import { CompanionId } from './content/companions';
import {
  loadUnlockedRelics,
  MutatorId,
  RelicId,
} from './content/cultivarsAndRelics';
import { GuideTopicId, loadSeenGuides, markGuideSeen } from './content/guides';
import { HERBARIO_ENTRIES, loadHerbarioUnlocked } from './content/herbario';
import { DEFAULT_SCENARIO_ID, ScenarioId } from './content/scenarios';
import { ViveroGameEngine } from './game/engine';
import { clearGamepadFocusHighlight, ensureMenuGamepadFocus } from './game/gamepad';
import { getDailySeedKey } from './game/rules';
import {
  loadDailyBestScore,
  loadRunCheckpoint,
  loadUxPreferences,
  RunCheckpoint,
} from './game/runCheckpoint';
import { EndRunSnapshot, HudSnapshot, ScreenMode } from './game/types';
import {
  notifyParentGameReady,
  notifyParentScoreSubmitted,
  parsePlayerContextFromSearch,
  PlayerContext,
  subscribeToPlayerContext,
} from './services/context';
import {
  createLeaderboardService,
  Difficulty,
  LeaderboardSubmitResult,
} from './services/leaderboard';
import { AchievementsModal } from './ui/AchievementsModal';
import { BotanyQuizModal } from './ui/BotanyQuizModal';
import { CardChoiceModal } from './ui/CardChoiceModal';
import { EndScreen } from './ui/EndScreen';
import { EvolutionChoiceModal } from './ui/EvolutionChoiceModal';
import { HerbarioModal } from './ui/HerbarioModal';
import { HudOverlay } from './ui/HudOverlay';
import { LeaderboardScreen } from './ui/LeaderboardScreen';
import { PauseModal } from './ui/PauseModal';
import { SetupScreen } from './ui/SetupScreen';
import { TitleScreen } from './ui/TitleScreen';
import { CreatorIntroOverlay } from '../dionaea-strike/components/CreatorIntroOverlay';

const INITIAL_HUD: HudSnapshot = {
  screen: 'TITLE',
  wave: 1,
  season: 'primavera',
  seasonName: 'Primavera',
  tempLabel: '24 °C',
  waveTitle: 'Primeras moscas en la mesada',
  waveKills: 0,
  waveTargetKills: 7,
  liveBugCount: 0,
  hp: 5,
  maxHp: 5,
  water: 85,
  sun: 80,
  dayPhase: 0.42,
  score: 0,
  highScore: 0,
  combo: 0,
  comboTimeRatio: 0,
  maxCombo: 0,
  aura: 0,
  auraReady: false,
  auraActive: false,
  auraTimeLeft: 0,
  auraPhrase: '',
  nectarCooldown: 0,
  nectarCooldownMax: 8.5,
  nectarActive: false,
  ecosystemCount: 0,
  gamepadConnected: false,
  gamepadName: '',
  activePlant: 'venus',
  venusReadyCount: 0,
  pinguiculaAlertCount: 0,
  companionId: 'ranita_tucu',
  difficulty: 'normal',
  scenarioId: DEFAULT_SCENARIO_ID,
  bossActive: false,
  bossIsMini: false,
  bossName: '',
  bossHp: 0,
  bossMaxHp: 1,
  waveClearTransition: false,
  ownedCards: [],
  cardChoices: [],
  activeCultivars: {},
  evolutionChoices: [],
  activeRelicId: null,
  activeMutators: [],
  mutatorScoreMult: 1,
  tutorialStep: 0,
  tutorialText: '',
  tutorialTimeLeft: 60,
  microgameTitle: '',
  microgameInstruction: '',
  microgameTimeLeft: 0,
  microgameProgress: 0,
  microgameGoal: 1,
  fps: 60,
  invincible: false,
  dormancyWarning: false,
  winterBonusActive: false,
  dailySeed: null,
  highContrast: false,
  bannerText: '',
  lastUnlockedAchievement: null,
  muted: false,
  botanyChallenge: null,
  botanyChallengeAnswered: false,
  botanyQuizCorrect: 0,
  botanyQuizAnswered: 0,
  waveMission: null,
  missionsCompleted: 0,
};

function mapScreenToBodyState(screen: ScreenMode): string {
  if (screen === 'TITLE' || screen === 'SETUP' || screen === 'LEADERBOARD') return 'title';
  if (screen === 'PAUSED') return 'paused';
  if (screen === 'GAME_OVER' || screen === 'VICTORY') return 'gameover';
  return 'playing';
}

function shouldStartWithIntro(skipIntroProp = false): boolean {
  if (skipIntroProp) return false;
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart');
  const skipIntroParam = params.get('skipIntro');
  if (autostart === '1' || autostart === 'true' || skipIntroParam === '1' || skipIntroParam === 'true') {
    return false;
  }
  return true;
}

export interface ViveroCarnivoroGameProps {
  playerName?: string | null;
  isAdmin?: boolean;
  role?: string | null;
  useOnlineLeaderboard?: boolean;
  assetBasePath?: string;
  skipIntro?: boolean;
}

export default function App(props: ViveroCarnivoroGameProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ViveroGameEngine | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const [introOverlayMounted, setIntroOverlayMounted] = useState<boolean>(() =>
    shouldStartWithIntro(props.skipIntro)
  );
  const [introActive, setIntroActive] = useState<boolean>(() =>
    shouldStartWithIntro(props.skipIntro)
  );
  const [introExitRequested, setIntroExitRequested] = useState<boolean>(false);

  const leaderboard = useMemo(
    () => createLeaderboardService({ forceOnline: Boolean(props.useOnlineLeaderboard) }),
    [props.useOnlineLeaderboard],
  );
  const dailySeedKey = useMemo(() => getDailySeedKey(), []);

  const [playerCtx, setPlayerCtx] = useState<PlayerContext>(() =>
    parsePlayerContextFromSearch(typeof window !== 'undefined' ? window.location.search : '')
  );
  const effectivePlayerName = props.playerName !== undefined ? props.playerName : playerCtx.playerName;
  const effectiveIsAdmin = props.isAdmin !== undefined ? Boolean(props.isAdmin) : playerCtx.isAdmin;
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    highScore: leaderboard.getPersonalBest(),
  }));
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [companionId, setCompanionId] = useState<CompanionId>('ranita_tucu');
  const [scenarioId, setScenarioId] = useState<ScenarioId>(DEFAULT_SCENARIO_ID);
  const [unlockedRelics, setUnlockedRelics] = useState<RelicId[]>(() => loadUnlockedRelics());
  const [selectedRelicId, setSelectedRelicId] = useState<RelicId | null>('sustrato_turba_premium');
  const [selectedMutators, setSelectedMutators] = useState<MutatorId[]>([]);
  const [withTutorial, setWithTutorial] = useState<boolean>(true);
  const [dailyMode, setDailyMode] = useState<boolean>(false);
  const [dailyBest, setDailyBest] = useState<number>(() => loadDailyBestScore(dailySeedKey));
  const [checkpoint, setCheckpoint] = useState<RunCheckpoint | null>(() => loadRunCheckpoint());
  const [muted, setMuted] = useState<boolean>(false);
  const [musicVolume, setMusicVolume] = useState<number>(0.6);
  const [sfxVolume, setSfxVolume] = useState<number>(0.8);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => loadUxPreferences().hapticsEnabled);
  const [highContrast, setHighContrast] = useState<boolean>(() => loadUxPreferences().highContrast);
  const [easyReading, setEasyReading] = useState<boolean>(() => loadUxPreferences().easyReading);
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showHerbario, setShowHerbario] = useState<boolean>(false);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() =>
    loadUnlockedAchievements()
  );
  const [herbarioIds, setHerbarioIds] = useState<string[]>(() => loadHerbarioUnlocked());
  const [toastAchievement, setToastAchievement] = useState<string | null>(null);
  const [coachTopic, setCoachTopic] = useState<GuideTopicId | null>(null);
  const coachTimerRef = useRef<number | null>(null);

  const [endRun, setEndRun] = useState<EndRunSnapshot | null>(null);
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'done'>('idle');
  const [submitResponse, setSubmitResponse] = useState<LeaderboardSubmitResult | null>(null);
  const [leaderboardReturnScreen, setLeaderboardReturnScreen] = useState<'TITLE' | 'END'>('TITLE');

  // Mirror state machine & accessibility modes onto DOM roots
  useEffect(() => {
    document.body.dataset.state = introActive ? 'intro' : mapScreenToBodyState(hud.screen);
    document.body.dataset.liveBugs = String(hud.liveBugCount);
    if (hud.screen === 'TITLE') {
      setCheckpoint(loadRunCheckpoint());
      setDailyBest(loadDailyBestScore(dailySeedKey));
    }
  }, [dailySeedKey, hud.liveBugCount, hud.screen, introActive]);

  useEffect(() => {
    document.documentElement.dataset.colorblind = highContrast ? '1' : '0';
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.dataset.easyReading = easyReading ? '1' : '0';
  }, [easyReading]);

  // Clear gamepad focus ring as soon as the player touches or clicks with mouse/touch
  useEffect(() => {
    const onPointerDown = () => clearGamepadFocusHighlight();
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Auto-focus primary control whenever a menu or modal opens while a joystick is connected
  useEffect(() => {
    if (!hud.gamepadConnected) return;
    const isMenuVisible =
      hud.screen === 'TITLE' ||
      hud.screen === 'SETUP' ||
      hud.screen === 'PAUSED' ||
      hud.screen === 'BOTANY_QUIZ' ||
      hud.screen === 'CARD_CHOICE' ||
      hud.screen === 'EVOLUTION_CHOICE' ||
      hud.screen === 'LEADERBOARD' ||
      hud.screen === 'GAME_OVER' ||
      hud.screen === 'VICTORY' ||
      showAchievements ||
      showHerbario;
    if (!isMenuVisible) {
      clearGamepadFocusHighlight();
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      ensureMenuGamepadFocus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hud.gamepadConnected, hud.screen, showAchievements, showHerbario]);

  const showCoachOnce = useCallback((topic: GuideTopicId) => {
    const seen = loadSeenGuides();
    if (seen.includes(topic)) return;
    markGuideSeen(topic);
    setCoachTopic(topic);
    if (coachTimerRef.current !== null) {
      window.clearTimeout(coachTimerRef.current);
    }
    coachTimerRef.current = window.setTimeout(() => {
      setCoachTopic((curr) => (curr === topic ? null : curr));
      coachTimerRef.current = null;
    }, 7500);
  }, []);

  const handleDismissCoach = useCallback(() => {
    if (coachTimerRef.current !== null) {
      window.clearTimeout(coachTimerRef.current);
      coachTimerRef.current = null;
    }
    setCoachTopic(null);
  }, []);

  // Trigger non-intrusive first-time contextual coaching for gameplay mechanics
  useEffect(() => {
    if (hud.screen !== 'PLAYING') {
      if (hud.screen !== 'PAUSED') {
        handleDismissCoach();
      }
      return;
    }
    if (hud.bossActive && hud.bossIsMini) {
      showCoachOnce('mech_miniboss');
      return;
    }
    if (hud.dormancyWarning) {
      showCoachOnce('mech_dormancy');
      return;
    }
    if (hud.auraReady) {
      showCoachOnce('mech_aura');
      return;
    }
    if (hud.scenarioId === 'indoor' && hud.wave === 1) {
      showCoachOnce('mech_scenario_indoor');
      return;
    }
    if (hud.scenarioId === 'exterior' && hud.wave === 1) {
      showCoachOnce('mech_scenario_exterior');
      return;
    }
    if (hud.wave >= 2 && hud.nectarCooldown <= 0 && !hud.nectarActive) {
      showCoachOnce('mech_nectar');
      return;
    }
    const plantGuideMap: Record<PlantType, GuideTopicId> = {
      venus: 'mech_venus',
      drosera: 'mech_drosera',
      sarracenia: 'mech_sarracenia',
      nepenthes: 'mech_nepenthes',
      pinguicula: 'mech_pinguicula',
    };
    showCoachOnce(plantGuideMap[hud.activePlant]);
  }, [
    handleDismissCoach,
    hud.activePlant,
    hud.auraReady,
    hud.bossActive,
    hud.bossIsMini,
    hud.dormancyWarning,
    hud.nectarActive,
    hud.nectarCooldown,
    hud.scenarioId,
    hud.screen,
    hud.wave,
    showCoachOnce,
  ]);

  useEffect(() => {
    return () => {
      if (coachTimerRef.current !== null) {
        window.clearTimeout(coachTimerRef.current);
        coachTimerRef.current = null;
      }
    };
  }, []);

  // Subscribe to parent postMessage context & notify parent iframe ready
  useEffect(() => {
    notifyParentGameReady();
    return subscribeToPlayerContext((patch) => {
      setPlayerCtx((prev) => ({ ...prev, ...patch }));
    });
  }, []);

  // Mount Canvas 2D engine ONCE
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ViveroGameEngine(
      canvas,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
          setMuted(snapshot.muted);
        },
        onRunFinished: (result) => {
          if (!result.usedAdminCheats) {
            leaderboard.recordPersonalBest(result.payload.score);
          }
          setUnlockedRelics(loadUnlockedRelics());
          setCheckpoint(loadRunCheckpoint());
          setDailyBest(loadDailyBestScore(dailySeedKey));
          setEndRun(result);
          setSubmitState('idle');
          setSubmitResponse(null);
        },
        onAchievementUnlocked: (id) => {
          setUnlockedAchievements(loadUnlockedAchievements());
          const found = ACHIEVEMENTS.find((a) => a.id === id);
          if (found) {
            setToastAchievement(found.title);
            if (toastTimeoutRef.current !== null) {
              window.clearTimeout(toastTimeoutRef.current);
            }
            toastTimeoutRef.current = window.setTimeout(() => {
              setToastAchievement(null);
              toastTimeoutRef.current = null;
            }, 3200);
          }
        },
        onHerbarioUnlocked: () => {
          setHerbarioIds(loadHerbarioUnlocked());
        },
      },
      leaderboard.getPersonalBest()
    );

    engineRef.current = engine;
    setMuted(engine.audio.isMuted());
    setMusicVolume(engine.audio.getMusicVolume());
    setSfxVolume(engine.audio.getSfxVolume());
    const prefs = engine.getUxPreferences();
    setHapticsEnabled(prefs.hapticsEnabled);
    setHighContrast(prefs.highContrast);
    setEasyReading(prefs.easyReading);

    // Support ?autostart=1 for instant play
    const initialCtx = parsePlayerContextFromSearch(window.location.search);
    if (initialCtx.autostart) {
      engine.startNewRun({
        difficulty: 'normal',
        companionId: 'ranita_tucu',
        withTutorial: false,
        highScore: leaderboard.getPersonalBest(),
      });
    }

    // Automatic pause when tab loses visibility (visibilitychange)
    const handleVisibility = () => {
      if (document.hidden) {
        engine.pauseGame();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = null;
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, [dailySeedKey, leaderboard]);

  const handleIntroTransitionStart = useCallback(() => {
    engineRef.current?.audio.unlock();
  }, []);

  const handleIntroRevealTitle = useCallback(() => {
    setIntroActive(false);
    engineRef.current?.audio.unlock();
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroOverlayMounted(false);
    setIntroExitRequested(false);
    setIntroActive(false);
  }, []);

  // Title & Intro keyboard handshake
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (introActive || introOverlayMounted) {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
          e.preventDefault();
          setIntroExitRequested(true);
        }
        return;
      }
      if (hud.screen === 'TITLE' && !showAchievements && !showHerbario) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          engineRef.current?.audio.unlock();
          engineRef.current?.setScreen('SETUP');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.screen, introActive, introOverlayMounted, showAchievements, showHerbario]);

  const handleToggleMutator = useCallback((id: MutatorId) => {
    setSelectedMutators((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }, []);

  const handleChangeScenario = useCallback((nextScenario: ScenarioId) => {
    setScenarioId(nextScenario);
    engineRef.current?.setScenarioPreview(nextScenario);
  }, []);

  const handleLaunchRun = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setEndRun(null);
    setSubmitResponse(null);
    setSubmitState('idle');
    setCheckpoint(null);
    engineRef.current?.audio.unlock();
    engineRef.current?.startNewRun({
      difficulty,
      companionId,
      scenarioId,
      withTutorial: dailyMode ? false : withTutorial,
      highScore: leaderboard.getPersonalBest(),
      dailySeed: dailyMode ? dailySeedKey : null,
      relicId: selectedRelicId,
      mutators: selectedMutators,
    });
    canvasRef.current?.focus();
  }, [
    companionId,
    dailyMode,
    dailySeedKey,
    difficulty,
    leaderboard,
    scenarioId,
    selectedMutators,
    selectedRelicId,
    withTutorial,
  ]);

  const handleResumeCheckpoint = useCallback(() => {
    const cp = loadRunCheckpoint();
    if (!cp || !engineRef.current) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setDifficulty(cp.difficulty);
    setCompanionId(cp.companionId);
    setScenarioId(cp.scenarioId ?? DEFAULT_SCENARIO_ID);
    setDailyMode(Boolean(cp.dailySeed));
    setSelectedRelicId(cp.activeRelicId ?? null);
    setSelectedMutators(cp.activeMutators ?? []);
    setEndRun(null);
    setSubmitResponse(null);
    setSubmitState('idle');
    engineRef.current.audio.unlock();
    engineRef.current.resumeFromCheckpoint(cp, leaderboard.getPersonalBest());
    canvasRef.current?.focus();
  }, [leaderboard]);

  const handlePlayAgainDirect = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setEndRun(null);
    setSubmitResponse(null);
    setSubmitState('idle');
    setCheckpoint(null);
    engineRef.current?.audio.unlock();
    engineRef.current?.startNewRun({
      difficulty,
      companionId,
      scenarioId,
      withTutorial: false,
      highScore: leaderboard.getPersonalBest(),
      dailySeed: dailyMode ? dailySeedKey : null,
      relicId: selectedRelicId,
      mutators: selectedMutators,
    });
    canvasRef.current?.focus();
  }, [
    companionId,
    dailyMode,
    dailySeedKey,
    difficulty,
    leaderboard,
    scenarioId,
    selectedMutators,
    selectedRelicId,
  ]);

  const handleSubmitScore = useCallback(async () => {
    if (!endRun || submitState === 'submitting') return;
    setSubmitState('submitting');
    const res = await leaderboard.submitScore(
      endRun.payload,
      effectivePlayerName || 'Vos (Local)'
    );
    if (res.ok) {
      notifyParentScoreSubmitted(endRun.payload, res.mode);
    }
    setSubmitResponse(res);
    setSubmitState('done');
  }, [endRun, leaderboard, effectivePlayerName, submitState]);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    const nextMuted = engineRef.current.audio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleChangeMusicVolume = useCallback((v: number) => {
    setMusicVolume(v);
    engineRef.current?.audio.setMusicVolume(v);
  }, []);

  const handleChangeSfxVolume = useCallback((v: number) => {
    setSfxVolume(v);
    engineRef.current?.audio.setSfxVolume(v);
  }, []);

  const handleToggleHaptics = useCallback((enabled: boolean) => {
    setHapticsEnabled(enabled);
    engineRef.current?.setHapticsEnabled(enabled);
  }, []);

  const handleToggleHighContrast = useCallback((enabled: boolean) => {
    setHighContrast(enabled);
    engineRef.current?.setHighContrast(enabled);
  }, []);

  const handleToggleEasyReading = useCallback((enabled: boolean) => {
    setEasyReading(enabled);
    engineRef.current?.setEasyReading(enabled);
  }, []);

  const handleSelectPlant = useCallback((plant: PlantType) => {
    engineRef.current?.selectPlant(plant);
  }, []);

  const handleDeployNectar = useCallback(() => {
    engineRef.current?.deployNectarLure();
  }, []);

  const handleActivateAura = useCallback(() => {
    engineRef.current?.activateAuraOverdrive();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleSkipTutorial = useCallback(() => {
    engineRef.current?.skipTutorial();
  }, []);

  const handleAdminSkipWave = useCallback(() => {
    engineRef.current?.adminSkipWave();
  }, []);

  const handleAdminToggleInvincible = useCallback(() => {
    engineRef.current?.adminToggleInvincible();
  }, []);

  const handleAdminUnlockCard = useCallback(() => {
    engineRef.current?.adminUnlockRandomCard();
  }, []);

  const handleAdminMicrogame = useCallback(() => {
    engineRef.current?.adminTriggerMicrogame();
  }, []);

  const ownedCardIds = useMemo(() => hud.ownedCards.map((c) => c.id), [hud.ownedCards]);

  const isPlayViewport =
    hud.screen === 'PLAYING' ||
    hud.screen === 'TUTORIAL' ||
    hud.screen === 'MICROGAME' ||
    hud.screen === 'PAUSED';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#4A2545]">
      {/* Isolated Canvas mount sibling so React HUD updates never tear down canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        tabIndex={0}
        aria-label="Área de juego de Vivero Carnívoro"
        className="block w-full h-full touch-none outline-none"
      />

      {/* Achievement toast notification */}
      {toastAchievement && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 cartoon-panel px-4 py-2 text-sm font-display font-bold text-[#164E32] pointer-events-none"
        >
          ¡Logro desbloqueado! {toastAchievement}
        </div>
      )}

      {/* Playing / Tutorial / Microgame HUD */}
      {isPlayViewport && (
        <HudOverlay
          hud={hud}
          muted={muted}
          isAdmin={effectiveIsAdmin}
          coachTopic={coachTopic}
          onDismissCoach={handleDismissCoach}
          onSelectPlant={handleSelectPlant}
          onDeployNectar={handleDeployNectar}
          onActivateAura={handleActivateAura}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onSkipTutorial={handleSkipTutorial}
          onAdminSkipWave={handleAdminSkipWave}
          onAdminToggleInvincible={handleAdminToggleInvincible}
          onAdminUnlockCard={handleAdminUnlockCard}
          onAdminMicrogame={handleAdminMicrogame}
        />
      )}

      {/* Creator Intro Video & Cinematic Transition Curtain */}
      {introOverlayMounted && (
        <CreatorIntroOverlay
          assetBasePath={props.assetBasePath ?? '/'}
          initialMuted={muted}
          volume={musicVolume}
          exitRequested={introExitRequested}
          onTransitionStart={handleIntroTransitionStart}
          onRevealTitle={handleIntroRevealTitle}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Title Screen */}
      {hud.screen === 'TITLE' && !introActive && (
        <TitleScreen
          playerName={effectivePlayerName}
          personalBest={leaderboard.getPersonalBest()}
          unlockedCount={unlockedAchievements.length}
          totalAchievements={ACHIEVEMENTS.length}
          herbarioCount={herbarioIds.length}
          herbarioTotal={HERBARIO_ENTRIES.length}
          checkpoint={checkpoint}
          muted={muted}
          highContrast={highContrast}
          easyReading={easyReading}
          gamepadConnected={hud.gamepadConnected}
          onToggleMute={handleToggleMute}
          onToggleHighContrast={handleToggleHighContrast}
          onToggleEasyReading={handleToggleEasyReading}
          onStartSetup={() => {
            engineRef.current?.audio.unlock();
            engineRef.current?.audio.playSfx('click');
            engineRef.current?.setScenarioPreview(scenarioId);
            engineRef.current?.setScreen('SETUP');
          }}
          onResumeCheckpoint={handleResumeCheckpoint}
          onOpenLeaderboard={() => {
            setLeaderboardReturnScreen('TITLE');
            engineRef.current?.setScreen('LEADERBOARD');
          }}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenHerbario={() => setShowHerbario(true)}
        />
      )}

      {/* Setup Screen (Difficulty, Scenario, Companion, Relics, Mutators & Daily Challenge) */}
      {hud.screen === 'SETUP' && (
        <SetupScreen
          difficulty={difficulty}
          companionId={companionId}
          scenarioId={scenarioId}
          selectedRelicId={selectedRelicId}
          unlockedRelics={unlockedRelics}
          selectedMutators={selectedMutators}
          withTutorial={withTutorial}
          dailyMode={dailyMode}
          dailySeedKey={dailySeedKey}
          dailyBest={dailyBest}
          onChangeDifficulty={setDifficulty}
          onChangeCompanion={setCompanionId}
          onChangeScenario={handleChangeScenario}
          onChangeRelic={setSelectedRelicId}
          onToggleMutator={handleToggleMutator}
          onToggleTutorial={setWithTutorial}
          onToggleDailyMode={setDailyMode}
          onBack={() => engineRef.current?.setScreen('TITLE')}
          onLaunch={handleLaunchRun}
        />
      )}

      {/* Standalone Optional Botany Quiz Modal (Step 1 of 2 between waves) */}
      {hud.screen === 'BOTANY_QUIZ' && hud.botanyChallenge && (
        <BotanyQuizModal
          waveCleared={hud.wave}
          difficulty={hud.difficulty}
          challenge={hud.botanyChallenge}
          onAnswer={(idx) => engineRef.current?.answerBotanyChallenge(idx) ?? null}
          onSkip={() => engineRef.current?.skipBotanyChallenge() ?? null}
          onContinueToCards={() => engineRef.current?.proceedFromBotanyQuizToCards()}
        />
      )}

      {/* Roguelite Upgrade Card Choice (Step 2 of 2 between waves, with explicit Plant Synergies) */}
      {hud.screen === 'CARD_CHOICE' && (
        <CardChoiceModal
          waveCleared={hud.wave}
          difficulty={hud.difficulty}
          cards={hud.cardChoices}
          ownedCardIds={ownedCardIds}
          onPickCard={(id) => engineRef.current?.chooseMemeCard(id)}
        />
      )}

      {/* Botanical Cultivar Evolution Choice (post-Wave 5 / 10 / 15) */}
      {hud.screen === 'EVOLUTION_CHOICE' && hud.evolutionChoices.length > 0 && (
        <EvolutionChoiceModal
          waveCleared={hud.wave}
          choices={hud.evolutionChoices}
          onPickCultivar={(id) => engineRef.current?.chooseCultivar(id)}
        />
      )}

      {/* Pause Modal */}
      {hud.screen === 'PAUSED' && (
        <PauseModal
          wave={hud.wave}
          score={hud.score}
          muted={muted}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          hapticsEnabled={hapticsEnabled}
          highContrast={highContrast}
          easyReading={easyReading}
          ownedCards={hud.ownedCards}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={handlePlayAgainDirect}
          onTitle={() => engineRef.current?.setScreen('TITLE')}
          onToggleMute={handleToggleMute}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleHaptics={handleToggleHaptics}
          onToggleHighContrast={handleToggleHighContrast}
          onToggleEasyReading={handleToggleEasyReading}
        />
      )}

      {/* Victory / Game Over Screen */}
      {(hud.screen === 'GAME_OVER' || hud.screen === 'VICTORY') && endRun && (
        <EndScreen
          result={endRun}
          submitState={submitState}
          submitResponse={submitResponse}
          onSubmitScore={handleSubmitScore}
          onPlayAgain={handlePlayAgainDirect}
          onOpenLeaderboard={() => {
            setLeaderboardReturnScreen('END');
            engineRef.current?.setScreen('LEADERBOARD');
          }}
          onReturnTitle={() => engineRef.current?.setScreen('TITLE')}
        />
      )}

      {/* Leaderboard Screen */}
      {hud.screen === 'LEADERBOARD' && (
        <LeaderboardScreen
          service={leaderboard}
          playerName={effectivePlayerName}
          onBack={() => {
            if (leaderboardReturnScreen === 'END' && endRun) {
              engineRef.current?.setScreen(endRun.victory ? 'VICTORY' : 'GAME_OVER');
            } else {
              engineRef.current?.setScreen('TITLE');
            }
          }}
        />
      )}

      {/* Achievements Modal */}
      {showAchievements && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {/* Herbario Botanical Field Guide Modal */}
      {showHerbario && (
        <HerbarioModal
          unlockedIds={herbarioIds}
          onClose={() => setShowHerbario(false)}
        />
      )}

      {/* Subtle Controller Menu Hint when a Gamepad is active in menus */}
      {hud.gamepadConnected &&
        (!isPlayViewport || hud.screen === 'PAUSED' || showAchievements || showHerbario) && (
          <div
            data-testid="gamepad-menu-hint"
            className="fixed bottom-2 left-1/2 -translate-x-1/2 z-50 pointer-events-none hidden sm:flex items-center gap-2 rounded-full border-2 border-[#1A151C] bg-[#1E1524]/92 px-3.5 py-1 text-[11px] font-display font-bold text-[#FFFDF5] shadow-md whitespace-nowrap"
          >
            <span className="text-[#FACC15]">Stick / Cruceta</span> Mover
            <span className="opacity-45">·</span>
            <span className="text-[#86EFAC]">A</span> Elegir
            <span className="opacity-45">·</span>
            <span className="text-[#FCA5A5]">B</span> Volver
            <span className="opacity-45">·</span>
            <span className="text-[#7DD3FC]">LB / RB</span> Pestañas
          </div>
        )}
    </div>
  );
}
