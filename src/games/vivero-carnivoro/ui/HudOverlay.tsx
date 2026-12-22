import React from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Shield,
  FastForward,
  Sparkles,
  Gamepad2,
  Droplets,
  Zap,
  Target,
  CheckCircle2,
} from 'lucide-react';
import { PlantType } from '../content/cards';
import { EvolutionPlant, getCultivarById } from '../content/cultivarsAndRelics';
import { GuideTopicId } from '../content/guides';
import { getScenarioById } from '../content/scenarios';
import { HudSnapshot } from '../game/types';
import { CultivarIconSvg, HeartPipSvg, PlantIconSvg, SunIconSvg, WaterDropSvg } from './ArtIcons';
import { BotanyRichText } from './BotanyRichText';
import { MechanicCoachToast } from './SectionGuideBar';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isAdmin: boolean;
  coachTopic?: GuideTopicId | null;
  onDismissCoach?: () => void;
  onSelectPlant: (p: PlantType) => void;
  onDeployNectar: () => void;
  onActivateAura: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onSkipTutorial: () => void;
  onAdminSkipWave: () => void;
  onAdminToggleInvincible: () => void;
  onAdminUnlockCard: () => void;
  onAdminMicrogame: () => void;
}

const PLANT_SLOTS: Array<{
  id: PlantType;
  keyLabel: string;
  name: string;
  shortName: string;
  clue: string;
}> = [
  { id: 'venus', keyLabel: '1', name: 'Venus', shortName: 'Venus', clue: '2 toques' },
  { id: 'drosera', keyLabel: '2', name: 'Drosera', shortName: 'Drosera', clue: 'Arrastrá' },
  { id: 'sarracenia', keyLabel: '3', name: 'Sarracenia', shortName: 'Sarrac.', clue: 'Honda' },
  { id: 'nepenthes', keyLabel: '4', name: 'Nepenthes', shortName: 'Nepent.', clue: 'Atrapar' },
  { id: 'pinguicula', keyLabel: '5', name: 'Pinguicula', shortName: 'Pingui.', clue: 'Reflejos' },
];

export const HudOverlay: React.FC<HudOverlayProps> = React.memo(({
  hud,
  muted,
  isAdmin,
  coachTopic = null,
  onDismissCoach,
  onSelectPlant,
  onDeployNectar,
  onActivateAura,
  onTogglePause,
  onToggleMute,
  onSkipTutorial,
  onAdminSkipWave,
  onAdminToggleInvincible,
  onAdminUnlockCard,
  onAdminMicrogame,
}) => {
  const showPlayChrome = hud.screen === 'PLAYING' || hud.screen === 'TUTORIAL';
  const isDaytime = Math.sin(hud.dayPhase * Math.PI * 2) >= 0;
  const sunBonusActive = hud.sun >= 65;
  const hc = hud.highContrast;
  const activeScenario = getScenarioById(hud.scenarioId);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:p-3">
      {/* TOP BAR: Unified responsive DOM (2 breathable rows on phones & portrait tablets <1024px, 1 row on lg+) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5 lg:gap-2">
        {/* ROW 1 (dissolves on lg+ via lg:contents): Vitality/Water/Sun + Mute/Pause */}
        <div className="flex items-center justify-between gap-1.5 w-full lg:contents">
          {/* CLUSTER 1 (Row 1 Left / Desktop Left): Vitality + Water + Sun */}
          <div
            className={`lg:order-1 flex items-center gap-1.5 sm:gap-2.5 hud-plaque-dark ${
              hc ? '!border-[#FFE066]' : ''
            } px-2 sm:px-3 py-1 sm:py-1.5 flex-1 lg:flex-initial lg:shrink-0 justify-between sm:justify-start min-w-0`}
          >
            {/* Health pips (compact numeric pill on narrow mobile when maxHp > 5 so Water & Sun never clip) */}
            <div className="flex items-center gap-[1px] sm:gap-0.5 shrink-0" aria-label={`Salud ${hud.hp} de ${hud.maxHp}`}>
              {hud.maxHp > 5 ? (
                <>
                  <span className="flex sm:hidden items-center gap-1 font-mono-num text-xs font-bold text-[#FCA5A5]">
                    <HeartPipSvg filled={hud.hp > 0} />
                    <span>
                      {hud.hp}/{hud.maxHp}
                    </span>
                  </span>
                  <span className="hidden sm:flex items-center gap-0.5">
                    {Array.from({ length: hud.maxHp }).map((_, i) => (
                      <HeartPipSvg key={i} filled={i < hud.hp} />
                    ))}
                  </span>
                </>
              ) : (
                Array.from({ length: hud.maxHp }).map((_, i) => (
                  <HeartPipSvg key={i} filled={i < hud.hp} />
                ))
              )}
            </div>

            <span className="text-[#F4B942]/35 font-bold shrink-0" aria-hidden="true">|</span>

            {/* Water meter */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" aria-label={`Agua destilada ${hud.water}%`}>
              <WaterDropSvg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <div
                className={`relative w-6 sm:w-20 h-2.5 sm:h-3 bg-[#120D14] rounded-full overflow-hidden border shrink-0 shadow-[inset_0_2px_3px_rgba(0,0,0,0.6)] ${
                  hc ? 'border-[#FFFFFF]' : 'border-[#FDF6E3]/30'
                }`}
              >
                <div
                  className={`h-full w-full origin-left transition-transform duration-150 ${
                    hud.water < 25
                      ? 'bg-gradient-to-b from-[#FF8B88] via-[#F25F5C] to-[#C83735]'
                      : hc
                        ? 'bg-[#60A5FA]'
                        : 'bg-gradient-to-b from-[#8CE3FF] via-[#38BDF8] to-[#0284C7]'
                  }`}
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.water / 100))})`,
                    backgroundImage: hc
                      ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.35) 4px, rgba(255,255,255,0.35) 8px)'
                      : undefined,
                  }}
                />
                <div className="pointer-events-none absolute inset-x-1 top-[1px] h-[2px] rounded-full bg-white/40" />
              </div>
              <span
                className={`font-mono-num text-[10px] sm:text-xs font-bold shrink-0 whitespace-nowrap ${
                  hud.water < 25 ? 'text-[#FCA5A5]' : 'text-[#E0F2FE]'
                }`}
              >
                {hc && <span className="hidden sm:inline">H2O </span>}
                {hud.water}%
              </span>
            </div>

            <span className="text-[#F4B942]/35 font-bold shrink-0" aria-hidden="true">|</span>

            {/* Compact Sun / Day-Night bonus cue */}
            <div
              className="flex items-center gap-1 shrink-0"
              aria-label={`Sol ${hud.sun}% (${isDaytime ? 'Día' : 'Noche'}${sunBonusActive ? ', bonus +15%' : ''})`}
            >
              <SunIconSvg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <div
                className={`relative hidden md:block w-12 h-3 bg-[#120D14] rounded-full overflow-hidden border shadow-[inset_0_2px_3px_rgba(0,0,0,0.6)] ${
                  hc ? 'border-[#FFFFFF]' : 'border-[#FDF6E3]/30'
                }`}
              >
                <div
                  className="h-full w-full origin-left bg-gradient-to-b from-[#FFF5A8] via-[#FFE066] to-[#E5A31A] transition-transform duration-200"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.sun / 100))})` }}
                />
                <div className="pointer-events-none absolute inset-x-1 top-[1px] h-[2px] rounded-full bg-white/45" />
              </div>
              <span
                className={`font-mono-num text-[10px] sm:text-[11px] font-bold whitespace-nowrap ${
                  sunBonusActive ? 'text-[#FFE066]' : 'text-[#CBD5E1]'
                }`}
              >
                {sunBonusActive ? (
                  <>
                    <span className="hidden xl:inline">Fotosíntesis </span>+15%
                  </>
                ) : isDaytime ? (
                  'Día'
                ) : (
                  'Noche'
                )}
              </span>
            </div>
          </div>

          {/* CLUSTER 4 (Row 1 Right / Desktop Far Right): Optional Mando badge + Mute & Pause >= 44x44px */}
          <div className="lg:order-4 flex items-center gap-1.5 shrink-0">
            {hud.gamepadConnected && (
              <div
                data-testid="hud-gamepad-badge"
                title={hud.gamepadName || 'Joystick conectado'}
                className="hidden sm:flex items-center gap-1 hud-plaque-dark px-2.5 h-11 text-[11px] font-display font-bold text-[#86EFAC]"
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline">Mando</span>
              </div>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="pointer-events-auto cartoon-btn w-11 h-11 flex items-center justify-center bg-[#FDF6E3] text-[#1A1B1E]"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label="Pausar juego"
              className="pointer-events-auto cartoon-btn w-11 h-11 flex items-center justify-center bg-[#FDF6E3] text-[#1A1B1E]"
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ROW 2 (dissolves on lg+ via lg:contents): Wave/Season + Score/Aura */}
        <div className="flex items-center justify-between gap-1.5 w-full lg:contents">
          {/* CLUSTER 2 (Row 2 Left / Desktop Center): Season / Wave progress */}
          <div className="lg:order-2 flex items-center hud-plaque-cream px-2.5 sm:px-3.5 py-1 sm:py-1.5 lg:mx-auto min-w-0 flex-1 lg:flex-initial">
            <div className="text-left leading-tight min-w-0">
              <div className="font-display text-[11px] sm:text-sm font-bold text-[#164E32] truncate">
                {hud.screen === 'TUTORIAL'
                  ? `Tutorial · ${hud.tutorialTimeLeft}s`
                  : `Oleada ${hud.wave}/20 · ${hud.seasonName} (${hud.tempLabel})`}
              </div>
              {hud.screen === 'PLAYING' && (
                <div className="text-[10px] sm:text-[11px] font-bold text-[#4A2545] font-mono-num truncate">
                  Capturas: {hud.waveKills}/{hud.waveTargetKills}
                  {hud.scenarioId !== 'invernadero' ? ` · ${activeScenario.shortName}` : ''}
                  {hud.ownedCards.length > 0 ? ` · ${hud.ownedCards.length} cartas` : ''}
                  {hud.activeMutators.length > 0 ? ` · Mut. x${hud.mutatorScoreMult}` : ''}
                  {hud.dormancyWarning ? ' · Latencia (+25%)' : ''}
                  {hud.dailySeed ? ' · Diario' : ''}
                </div>
              )}
            </div>
          </div>

          {/* CLUSTER 3 (Row 2 Right / Desktop Right): Score, Combo, Aura */}
          <div
            className={`lg:order-3 hud-plaque-dark ${
              hc ? '!border-[#FFE066]' : ''
            } px-2.5 sm:px-3 py-1 text-right shrink-0`}
          >
            <div className="flex items-baseline justify-end gap-1.5 sm:gap-2">
              <span
                className="font-mono-num text-sm sm:text-xl font-bold text-[#FFE066] leading-none"
                data-testid="hud-score"
              >
                {hud.score.toLocaleString('es-AR')}
              </span>
              {hud.combo > 1 && (
                <div className="flex flex-col items-end gap-0.5">
                  <div className="flex items-center gap-1">
                    {hud.ecosystemCount >= 2 && (
                      <span
                        data-testid="hud-ecosystem"
                        title="Combo Ecosistema: encadená distintas especies carnívoras para bonus de puntos, Aura y Agua"
                        className="px-1.5 py-0.5 rounded bg-[#164E32] border border-[#65C466] text-[#86EFAC] font-display text-[9px] sm:text-[10px] font-bold leading-none"
                      >
                        Eco x{hud.ecosystemCount}
                      </span>
                    )}
                    <span
                      className={`font-display text-[11px] sm:text-xs font-bold leading-none ${
                        hud.comboTimeRatio < 0.3 ? 'text-[#F97316]' : 'text-[#65C466]'
                      }`}
                    >
                      x{hud.combo}
                    </span>
                  </div>
                  <div
                    className="w-8 sm:w-10 h-1 bg-[#120D14] rounded-full overflow-hidden border border-[#FDF6E3]/25"
                    aria-label={`Tiempo de combo ${Math.round(hud.comboTimeRatio * 100)}%`}
                  >
                    <div
                      className={`h-full w-full origin-left transition-transform duration-75 ${
                        hud.comboTimeRatio < 0.3 ? 'bg-[#F97316]' : 'bg-[#65C466]'
                      }`}
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, hud.comboTimeRatio))})`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
            {/* Aura meter OR on-demand Aura Overdrive trigger */}
            {hud.auraReady && !hud.auraActive ? (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-aura-trigger"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onActivateAura();
                }}
                aria-label="Activar Pulso de Fotosíntesis (tecla R o botón Y)"
                className="pointer-events-auto mt-1 w-full cartoon-btn px-2 py-0.5 min-h-[28px] bg-gradient-to-r from-[#86EFAC] via-[#FFE066] to-[#86EFAC] text-[#14291A] text-[10px] sm:text-xs font-display font-black flex items-center justify-center gap-1 animate-pulse"
              >
                <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>¡AURA! [R/Y]</span>
              </button>
            ) : (
              <div className="mt-0.5 sm:mt-1 flex items-center justify-end gap-1.5">
                <span className="text-[9px] sm:text-[10px] font-display font-bold text-[#FDF6E3]">
                  {hud.auraActive ? `AURA ${hud.auraTimeLeft}s` : 'AURA'}
                </span>
                <div
                  className={`relative w-12 sm:w-20 h-2 bg-[#120D14] rounded-full overflow-hidden border shadow-[inset_0_1px_2px_rgba(0,0,0,0.65)] ${
                    hc ? 'border-[#FFFFFF]' : 'border-[#FDF6E3]/25'
                  }`}
                >
                  <div
                    className={`h-full w-full origin-left transition-transform duration-150 ${
                      hud.auraActive
                        ? 'bg-gradient-to-b from-[#9BF09C] via-[#65C466] to-[#3B963E]'
                        : 'bg-gradient-to-b from-[#FFE68C] via-[#F4B942] to-[#CC8A18]'
                    }`}
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.aura / 100))})`,
                      backgroundImage: hc
                        ? 'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(0,0,0,0.3) 4px, rgba(0,0,0,0.3) 8px)'
                        : undefined,
                    }}
                  />
                  <div className="pointer-events-none absolute inset-x-1 top-[0.5px] h-[1.5px] rounded-full bg-white/40" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CONTEXTUAL BANNERS (Aura / Boss / Wave / Tutorial) — aria-live for accessibility */}
      <div className="flex flex-col items-center gap-1.5 mt-1" aria-live="polite">
        {hud.auraActive && (
          <div className="bg-gradient-to-r from-[#13422A] via-[#1E6B42] to-[#13422A] text-[#FFE066] border-[3px] border-[#1A1B1E] rounded-xl px-4 py-1.5 shadow-[0_3px_0_#1A1B1E,inset_0_1px_0_rgba(255,224,102,0.35)] font-display font-bold text-sm sm:text-base text-center">
            MODO NEO-PENTHES (x2 PTS) · {hud.auraPhrase}
          </div>
        )}

        {hud.bossActive && (
          <div
            data-testid={hud.bossIsMini ? 'hud-miniboss-bar' : 'hud-boss-bar'}
            className={`text-[#FDF6E3] border-[3px] border-[#1A1B1E] rounded-xl px-4 py-1.5 shadow-[0_3px_0_#1A1B1E,inset_0_1px_0_rgba(255,224,102,0.28)] flex items-center gap-3 ${
              hud.bossIsMini
                ? 'bg-gradient-to-r from-[#5A2D0C] via-[#7C3F14] to-[#5A2D0C]'
                : 'bg-gradient-to-r from-[#3D1D39] via-[#572B52] to-[#3D1D39]'
            }`}
          >
            <span className="font-display font-bold text-xs sm:text-sm text-[#FFE066]">
              {hud.bossIsMini ? `MINI-JEFE: ${hud.bossName}` : `JEFE: ${hud.bossName}`}
            </span>
            <div className="relative w-28 sm:w-40 h-3 bg-[#140D15] rounded-full overflow-hidden border border-[#FFE066]/40">
              <div
                className={
                  hud.bossIsMini
                    ? 'h-full bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#B45309]'
                    : 'h-full bg-gradient-to-b from-[#FF8C89] via-[#F25F5C] to-[#BA2D2A]'
                }
                style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
              />
              <div className="pointer-events-none absolute inset-x-1 top-[1px] h-[2px] rounded-full bg-white/35" />
            </div>
          </div>
        )}

        {hud.screen === 'TUTORIAL' && (
          <div className="pointer-events-auto bg-[#FFFEFA] border-[3px] border-[#1A1B1E] rounded-xl px-3.5 py-2 shadow-[0_4px_0_#1A1B1E] flex flex-wrap items-center justify-center gap-3 max-w-2xl">
            <span className="text-xs sm:text-sm font-semibold text-[#1A1B1E] leading-snug">
              <BotanyRichText text={hud.tutorialText} />
            </span>
            <button
              type="button"
              onClick={onSkipTutorial}
              className="cartoon-btn px-3.5 py-2 min-h-[44px] text-xs bg-[#FFE066] text-[#1A1B1E] whitespace-nowrap"
            >
              Saltar tutorial
            </button>
          </div>
        )}

        {hud.bannerText && hud.screen === 'PLAYING' && !hud.auraActive && (
          <div
            data-testid={hud.waveClearTransition ? 'wave-clear-banner' : 'hud-banner'}
            className={`border-2 border-[#1A1B1E] rounded-xl px-3.5 py-1.5 shadow-[0_3px_0_#1A1B1E] text-xs sm:text-sm font-semibold text-center max-w-2xl ${
              hud.waveClearTransition
                ? 'bg-[#DCFCE7] text-[#14532D] font-display font-bold'
                : 'bg-[#FFFEFA]/95 text-[#1A1B1E]'
            }`}
          >
            <BotanyRichText text={hud.bannerText} />
          </div>
        )}

        {hud.screen === 'PLAYING' && !hud.waveClearTransition && coachTopic && onDismissCoach && (
          <MechanicCoachToast topic={coachTopic} onDismiss={onDismissCoach} />
        )}

        {hud.screen === 'PLAYING' &&
          hud.waveMission &&
          !hud.waveMission.failed &&
          !hud.waveClearTransition &&
          !coachTopic && (
            <div
              data-testid="hud-wave-mission"
              title={hud.waveMission.title}
              className={`border-2 border-[#1A1B1E] rounded-full px-3 py-1 shadow-[0_2px_0_#1A1B1E] flex items-center gap-2 text-[11px] sm:text-xs font-bold max-w-[94vw] ${
                hud.waveMission.completed
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'bg-[#1D1624]/90 text-[#FDF6E3]'
              }`}
            >
              {hud.waveMission.completed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              ) : (
                <Target className="w-3.5 h-3.5 text-[#FFE066] shrink-0" />
              )}
              <span className="truncate">
                {hud.waveMission.completed
                  ? `¡Misión cumplida! ${hud.waveMission.shortLabel}`
                  : `Misión: ${hud.waveMission.shortLabel}`}
              </span>
              <span
                className={`font-mono-num px-1.5 py-0.5 rounded-md text-[10px] border ${
                  hud.waveMission.completed
                    ? 'bg-[#15803D] text-[#FFFFFF] border-[#14532D]'
                    : 'bg-[#FFE066]/18 text-[#FFE066] border-[#FFE066]/45'
                }`}
              >
                {hud.waveMission.completed
                  ? '✓'
                  : hud.waveMission.id === 'clean_venus'
                    ? '0 fallos'
                    : `${hud.waveMission.progress}/${hud.waveMission.target}`}
              </span>
            </div>
          )}
      </div>

      {/* Spacer keeps central arena >= 85% unobstructed */}
      <div className="flex-1" />

      {/* ADMIN DEBUG PANEL (strictly visible ONLY when isAdmin === true) */}
      {isAdmin && (
        <div
          data-testid="admin-debug-panel"
          className="pointer-events-auto self-end mb-2 bg-[#241926] text-[#FDF6E3] border-[3px] border-[#FFE066] rounded-xl px-3 py-2 shadow-[0_4px_0_#1A1B1E] flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="font-mono-num font-bold text-[#FFE066]">
            ADMIN · {hud.fps} FPS
          </span>
          <button
            type="button"
            onClick={onAdminSkipWave}
            className="cartoon-btn px-3 min-h-[44px] text-xs bg-[#65C466] text-[#1A1B1E] flex items-center gap-1"
          >
            <FastForward className="w-3.5 h-3.5" />
            Saltar oleada
          </button>
          <button
            type="button"
            onClick={onAdminToggleInvincible}
            className={`cartoon-btn px-3 min-h-[44px] text-xs flex items-center gap-1 ${
              hud.invincible ? 'bg-[#FFE066] text-[#1A1B1E]' : 'bg-[#FDF6E3] text-[#1A1B1E]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {hud.invincible ? 'Invencible: SÍ' : 'Invencible: NO'}
          </button>
          <button
            type="button"
            onClick={onAdminUnlockCard}
            className="cartoon-btn px-3 min-h-[44px] text-xs bg-[#F49FB6] text-[#1A1B1E] flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Carta +1
          </button>
          <button
            type="button"
            onClick={onAdminMicrogame}
            className="cartoon-btn px-3 min-h-[44px] text-xs bg-[#38BDF8] text-[#1A1B1E]"
          >
            Microjuego
          </button>
        </div>
      )}

      {/* Subtle contextual hint for Sarracenia & Microgames */}
      {hud.screen === 'MICROGAME' && (
        <div className="mb-1.5 text-center text-[11px] sm:text-xs font-bold text-[#FFFDF5] hud-text-stroke-sm">
          Teclado / Joystick: [Espacio / A] Acción · [Flechas / Stick] Mover · Mouse / Toque directo
        </div>
      )}

      {showPlayChrome && hud.activePlant === 'sarracenia' && (
        <div className="hidden sm:block mb-1 text-center text-xs font-bold text-[#FFFDF5] hud-text-stroke-sm">
          Sarracenia: Arrastrá un bicho (o mantené RT + Stick) y soltá hacia el jarro (+25% tiro manual)
        </div>
      )}

      {/* BOTTOM PLANT DOCK: All 5 carnivorous plants + tactical Néctar Señuelo */}
      {showPlayChrome && (
        <div className="flex justify-center w-full">
          <div
            role="toolbar"
            aria-label="Selector de plantas carnívoras y néctar señuelo"
            className="pointer-events-auto grid grid-cols-6 sm:flex items-center gap-1 sm:gap-2 hud-plaque-dark p-1 sm:p-1.5 w-full sm:w-auto max-w-full"
          >
            {PLANT_SLOTS.map((slot) => {
              const active = hud.activePlant === slot.id;
              const venusAlert = slot.id === 'venus' && hud.venusReadyCount > 0;
              const pingAlert = slot.id === 'pinguicula' && hud.pinguiculaAlertCount > 0;
              const evolvedId =
                slot.id === 'venus' || slot.id === 'drosera' || slot.id === 'sarracenia'
                  ? hud.activeCultivars[slot.id as EvolutionPlant]
                  : undefined;
              const evolvedDef = evolvedId ? getCultivarById(evolvedId) : undefined;
              const subLabel = evolvedDef
                ? evolvedDef.name.replace(/^Dionaea |^Drosera |^Sarracenia /, '').replace(/'/g, '')
                : slot.clue;
              return (
                <button
                  key={slot.id}
                  type="button"
                  tabIndex={-1}
                  aria-pressed={active}
                  aria-label={`[${slot.keyLabel}] ${slot.name} - ${subLabel}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectPlant(slot.id);
                  }}
                  className={`relative cartoon-btn px-1 sm:px-3 py-1.5 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 min-h-[48px] sm:min-h-[44px] min-w-0 ${
                    active
                      ? 'bg-gradient-to-b from-[#FFF29C] via-[#FFE066] to-[#E6B832] text-[#1A1B1E]'
                      : 'bg-gradient-to-b from-[#FFFDF7] to-[#F3E5C2] hover:from-[#FFFFFF] hover:to-[#EBD8AC] text-[#1A1B1E]'
                  }`}
                >
                  {venusAlert && (
                    <span
                      data-testid="venus-ready-badge"
                      className="absolute -top-2 -right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-[#FFE066] text-[#1A1B1E] border-2 border-[#1A1B1E] font-display text-[9px] sm:text-[10px] font-black leading-none shadow-[0_2px_0_#1A1B1E] animate-bounce"
                    >
                      2/2!
                    </span>
                  )}
                  {pingAlert && (
                    <span
                      data-testid="pinguicula-alert-badge"
                      className="absolute -top-2 -right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-[#F43F5E] text-[#FFFFFF] border-2 border-[#1A1B1E] font-display text-[9px] sm:text-[10px] font-black leading-none shadow-[0_2px_0_#1A1B1E] animate-bounce"
                    >
                      !{hud.pinguiculaAlertCount > 1 ? hud.pinguiculaAlertCount : ''}
                    </span>
                  )}
                  {evolvedId ? (
                    <CultivarIconSvg cultivar={evolvedId} className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
                  ) : (
                    <PlantIconSvg plant={slot.id} className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
                  )}
                  <div className="text-center sm:text-left leading-tight min-w-0 max-w-full">
                    <div className="font-display text-[10px] sm:text-xs lg:text-sm font-bold whitespace-nowrap">
                      <span className="hidden lg:inline">[{slot.keyLabel}] </span>
                      <span className="sm:hidden">{slot.shortName}</span>
                      <span className="hidden sm:inline">{slot.name}</span>
                    </div>
                    <div
                      className={`hidden md:block text-[10px] font-bold truncate max-w-[92px] ${
                        evolvedDef ? 'text-[#164E32]' : 'text-[#4A2545]'
                      }`}
                    >
                      {evolvedDef ? `★ ${subLabel}` : subLabel}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Tactical Extrafloral Nectar Lure trigger */}
            {(() => {
              const ready = hud.nectarCooldown <= 0;
              const cdSec = Math.ceil(hud.nectarCooldown);
              const chargeRatio = ready
                ? 1
                : Math.max(0, Math.min(1, 1 - hud.nectarCooldown / Math.max(0.1, hud.nectarCooldownMax)));
              return (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-nectar-btn"
                  disabled={!ready}
                  aria-label={
                    ready
                      ? 'Soltar Néctar Señuelo [Shift o botón B]: atrae insectos hacia tu cursor'
                      : `Néctar Señuelo recargando (${cdSec} segundos)`
                  }
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDeployNectar();
                  }}
                  className={`relative overflow-hidden cartoon-btn px-1 sm:px-3 py-1.5 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-h-[48px] sm:min-h-[44px] min-w-0 ${
                    hud.nectarActive
                      ? 'bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#D97706] text-[#1A1B1E]'
                      : ready
                        ? 'bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:from-[#FEF08A] hover:to-[#EAB308] text-[#1A1B1E]'
                        : 'bg-[#2C2030] text-[#E2D9C8] opacity-85 cursor-not-allowed'
                  }`}
                >
                  {!ready && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#F59E0B]/30 transition-all duration-150"
                      style={{ width: `${Math.round(chargeRatio * 100)}%` }}
                    />
                  )}
                  <Droplets
                    className={`relative z-10 w-5 h-5 sm:w-5 sm:h-5 shrink-0 ${
                      ready || hud.nectarActive ? 'text-[#78350F] fill-[#FFFBEB]' : 'text-[#FCD34D]'
                    }`}
                  />
                  <div className="relative z-10 text-center sm:text-left leading-tight min-w-0 max-w-full">
                    <div className="font-display text-[9.5px] sm:text-xs font-bold truncate">
                      Néctar
                    </div>
                    <div className="text-[8.5px] sm:text-[10px] font-mono-num font-bold truncate">
                      {hud.nectarActive ? (
                        '¡Aroma!'
                      ) : ready ? (
                        <>
                          <span className="sm:hidden">Listo</span>
                          <span className="hidden sm:inline">Shift / B</span>
                        </>
                      ) : (
                        `${cdSec}s`
                      )}
                    </div>
                  </div>
                </button>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
});

HudOverlay.displayName = 'HudOverlay';
