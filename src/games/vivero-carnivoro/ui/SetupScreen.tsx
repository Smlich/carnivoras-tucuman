import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Flame,
  GraduationCap,
  Home,
  Lightbulb,
  Lock,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react';
import { COMPANIONS, CompanionId } from '../content/companions';
import {
  computeMutatorSummary,
  MUTATORS,
  MutatorId,
  RELICS,
  RelicId,
} from '../content/cultivarsAndRelics';
import { getScenarioById, SCENARIOS, ScenarioId } from '../content/scenarios';
import { Difficulty } from '../services/leaderboard';
import { DIFFICULTY_CONFIG } from '../game/rules';
import { CompanionIconSvg } from './ArtIcons';
import { BotanyRichText } from './BotanyRichText';
import { SectionGuideBar } from './SectionGuideBar';

interface SetupScreenProps {
  difficulty: Difficulty;
  scenarioId: ScenarioId;
  companionId: CompanionId;
  selectedRelicId: RelicId | null;
  unlockedRelics: RelicId[];
  selectedMutators: MutatorId[];
  withTutorial: boolean;
  dailyMode: boolean;
  dailySeedKey: string;
  dailyBest: number;
  onChangeDifficulty: (d: Difficulty) => void;
  onChangeScenario: (s: ScenarioId) => void;
  onChangeCompanion: (c: CompanionId) => void;
  onChangeRelic: (r: RelicId | null) => void;
  onToggleMutator: (m: MutatorId) => void;
  onToggleTutorial: (v: boolean) => void;
  onToggleDailyMode: (v: boolean) => void;
  onBack: () => void;
  onLaunch: () => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

const SCENARIO_ICON: Record<ScenarioId, React.ReactNode> = {
  invernadero: <Home className="w-4 h-4 text-[#15803D] shrink-0" />,
  indoor: <Lightbulb className="w-4 h-4 text-[#9333EA] shrink-0" />,
  exterior: <Sun className="w-4 h-4 text-[#D97706] shrink-0" />,
};

export const SetupScreen: React.FC<SetupScreenProps> = ({
  difficulty,
  scenarioId,
  companionId,
  selectedRelicId,
  unlockedRelics,
  selectedMutators,
  withTutorial,
  dailyMode,
  dailySeedKey,
  dailyBest,
  onChangeDifficulty,
  onChangeScenario,
  onChangeCompanion,
  onChangeRelic,
  onToggleMutator,
  onToggleTutorial,
  onToggleDailyMode,
  onBack,
  onLaunch,
}) => {
  const launchBtnRef = useRef<HTMLButtonElement | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeScenario = getScenarioById(scenarioId);
  const mutatorSummary = computeMutatorSummary(selectedMutators);
  const totalScoreMult = Number(
    (
      DIFFICULTY_CONFIG[difficulty].scoreMult *
      mutatorSummary.scoreMult *
      activeScenario.mechanics.scoreMult
    ).toFixed(2)
  );
  const activeRelic = RELICS.find((r) => r.id === selectedRelicId) ?? null;

  useEffect(() => {
    launchBtnRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prepará tu Partida"
      className="fixed inset-0 z-20 flex items-end sm:items-center justify-center pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] px-2.5 sm:p-5 bg-[#120D14]/75"
    >
      <main className="cartoon-panel w-full max-w-3xl max-h-[94dvh] flex flex-col overflow-hidden">
        {/* Sticky Mobile-First Header */}
        <header
          data-menu-zone="header"
          className="px-4 py-3 sm:px-5 sm:py-3.5 border-b-2 border-[#1A151C]/12 flex items-center justify-between gap-3 shrink-0 bg-[#FFFEFA]"
        >
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[#164E32] leading-tight truncate">
              Prepará tu Partida
            </h1>
            <p className="text-xs text-[#524A5C] font-semibold">
              Elegí dificultad, escenario de cultivo y compañero.
            </p>
          </div>
          <button
            type="button"
            data-testid="setup-back-btn"
            onClick={onBack}
            className="cartoon-btn px-3.5 min-h-[44px] text-xs sm:text-sm bg-[#FAF4E6] hover:bg-[#EFE6D2] text-[#1A151C] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
        </header>

        {/* Scrollable Core Body */}
        <div data-menu-zone="body" className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          <SectionGuideBar topic="section_setup" />

          {/* 1. Difficulty selector: always 3 clean equal columns */}
          <section aria-labelledby="diff-heading">
            <h2 id="diff-heading" className="font-display text-sm sm:text-base font-bold text-[#1A151C] mb-2">
              1. Dificultad
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((d) => {
                const cfg = DIFFICULTY_CONFIG[d];
                const selected = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    data-testid={`diff-btn-${d}`}
                    onClick={() => onChangeDifficulty(d)}
                    aria-pressed={selected}
                    className={`cartoon-btn px-2.5 py-2.5 min-h-[56px] text-center sm:text-left transition-colors ${
                      selected
                        ? 'bg-[#DCFCE7] ring-2 ring-[#15803D] text-[#14291A]'
                        : 'bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C]'
                    }`}
                  >
                    <div className="font-display text-xs sm:text-base font-bold leading-tight">
                      {cfg.label}
                    </div>
                    <div className="font-mono-num text-[10px] sm:text-xs font-bold text-[#524A5C] mt-0.5">
                      {cfg.startingHp} ♥ · x{cfg.scoreMult.toFixed(1)}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Extensible Scenario selector (Invernadero, Indoor LED, Patio Exterior) */}
          <section aria-labelledby="scenario-heading">
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <h2 id="scenario-heading" className="font-display text-sm sm:text-base font-bold text-[#1A151C]">
                2. Escenario de Cultivo
              </h2>
              <span className="text-[11px] font-bold text-[#5E3A87]">
                Cada ambiente cambia el clima y las mecánicas
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SCENARIOS.map((sc) => {
                const selected = scenarioId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    data-testid={`scenario-btn-${sc.id}`}
                    aria-pressed={selected}
                    onClick={() => onChangeScenario(sc.id)}
                    className={`cartoon-btn px-3 py-2.5 text-left flex flex-col justify-between gap-1.5 min-h-[82px] transition-colors ${
                      selected
                        ? 'bg-[#F3E8FF] ring-2 ring-[#7E22CE] text-[#1A151C]'
                        : 'bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold leading-tight">
                          {SCENARIO_ICON[sc.id]}
                          <span>{sc.shortName}</span>
                        </span>
                        <span
                          className="text-[10px] font-display font-extrabold px-1.5 py-0.5 rounded border border-[#1A151C]/25 bg-[#FFFFFF]"
                          style={{ color: sc.accentColor }}
                        >
                          {sc.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-[#241F2B] leading-snug">
                        <BotanyRichText text={sc.mechanicSummary} withIcons={false} interactive={false} />
                      </p>
                    </div>
                    {difficulty === 'easy' && (
                      <div
                        data-testid={`scenario-easy-tip-${sc.id}`}
                        className="rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/45 px-2 py-1 text-[10px] font-semibold text-[#78350F] leading-snug"
                      >
                        <span className="font-display font-bold">Consejo Fácil: </span>
                        {sc.easyTip}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Companion selector: crisp horizontal cards on mobile, 3-col on sm+ */}
          <section aria-labelledby="comp-heading">
            <h2 id="comp-heading" className="font-display text-sm sm:text-base font-bold text-[#1A151C] mb-2">
              3. Compañero del Vivero
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {COMPANIONS.map((c) => {
                const selected = companionId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeCompanion(c.id)}
                    aria-pressed={selected}
                    className={`cartoon-btn px-3 py-2.5 text-left flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1.5 min-h-[64px] ${
                      selected
                        ? 'bg-[#FFF6CC] ring-2 ring-[#B45309] text-[#1A151C]'
                        : 'bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C]'
                    }`}
                  >
                    <div className="flex items-center gap-2 shrink-0 sm:w-full">
                      <CompanionIconSvg id={c.id} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0 sm:flex-1">
                        <div className="font-display text-sm font-bold leading-tight">{c.name}</div>
                        <div className="text-[11px] font-semibold text-[#5E3A87] leading-tight">
                          {c.tagline}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#241F2B] leading-snug flex-1">
                      <BotanyRichText text={c.bonusLabel} interactive={false} />
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Quick Mode Switches (Tutorial + Daily Challenge) — full-card buttons for crisp touch & joystick focus */}
          <section aria-label="Modos rápidos" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={withTutorial}
              data-testid="tutorial-checkbox"
              onClick={() => onToggleTutorial(!withTutorial)}
              className={`reading-sheet px-3 py-2 min-h-[48px] w-full flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                withTutorial
                  ? '!bg-[#ECFDF5] !border-[#15803D]'
                  : 'hover:bg-[#FAF4E6]'
              }`}
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1A151C]">
                <GraduationCap className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>Tutorial interactivo (60 s)</span>
              </span>
              <span
                aria-hidden="true"
                className={`px-2 py-0.5 rounded-md border-2 font-display text-[11px] font-bold shrink-0 ${
                  withTutorial
                    ? 'bg-[#15803D] border-[#14532D] text-[#FFFFFF]'
                    : 'bg-[#FAF4E6] border-[#1A151C]/25 text-[#524A5C]'
                }`}
              >
                {withTutorial ? 'SÍ' : 'NO'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={dailyMode}
              data-testid="daily-mode-toggle"
              onClick={() => onToggleDailyMode(!dailyMode)}
              className={`reading-sheet px-3 py-2 min-h-[48px] w-full flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                dailyMode
                  ? '!bg-[#F3E8FF] !border-[#6D28D9]'
                  : 'hover:bg-[#FAF4E6]'
              }`}
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1A151C] min-w-0">
                <Calendar className="w-4 h-4 text-[#6D28D9] shrink-0" />
                <span className="truncate">
                  Desafío Diario ({dailySeedKey})
                  {dailyBest > 0 ? ` · ${dailyBest.toLocaleString('es-AR')}` : ''}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`px-2 py-0.5 rounded-md border-2 font-display text-[11px] font-bold shrink-0 ${
                  dailyMode
                    ? 'bg-[#6D28D9] border-[#4C1D95] text-[#FFFFFF]'
                    : 'bg-[#FAF4E6] border-[#1A151C]/25 text-[#524A5C]'
                }`}
              >
                {dailyMode ? 'SÍ' : 'NO'}
              </span>
            </button>
          </section>

          {/* 4. Collapsible Advanced Options (Relics & Mutators) — keeps menu clean & uncluttered! */}
          <section className="rounded-2xl border-2 border-[#1A151C]/20 bg-[#FAF4E6]/70 overflow-hidden">
            <button
              type="button"
              data-testid="setup-advanced-toggle"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-3.5 py-2.5 min-h-[48px] flex items-center justify-between gap-2 text-left bg-[#FFFEFA] hover:bg-[#FAF4E6] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-[#B45309] shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold text-[#1A151C]">
                    Personalizar Reliquia y Desafíos (opcional)
                  </div>
                  <div className="text-[11px] font-semibold text-[#524A5C] truncate">
                    Reliquia: {activeRelic ? activeRelic.name : 'Ninguna'} · {selectedMutators.length} mutadores
                  </div>
                </div>
              </div>
              {showAdvanced ? (
                <ChevronUp className="w-5 h-5 text-[#524A5C] shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#524A5C] shrink-0" />
              )}
            </button>

            {showAdvanced && (
              <div className="p-3.5 space-y-3.5 border-t border-[#1A151C]/12">
                {/* Permanent Greenhouse Relics */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[#1A151C] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>Reliquia del Vivero ({unlockedRelics.length}/{RELICS.length})</span>
                    </h3>
                    {selectedRelicId && (
                      <button
                        type="button"
                        onClick={() => onChangeRelic(null)}
                        className="text-xs font-bold text-[#6D28D9] underline hover:text-[#1A151C] cursor-pointer"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {RELICS.map((relic) => {
                      const unlocked = unlockedRelics.includes(relic.id);
                      const selected = selectedRelicId === relic.id;
                      return (
                        <button
                          key={relic.id}
                          type="button"
                          disabled={!unlocked}
                          data-testid={`relic-btn-${relic.id}`}
                          aria-pressed={selected}
                          onClick={() => onChangeRelic(selected ? null : relic.id)}
                          className={`cartoon-btn px-2.5 py-2 text-left flex flex-col justify-between gap-1 ${
                            !unlocked
                              ? 'bg-[#E9E2D2] text-[#5C5852] opacity-80 cursor-not-allowed'
                              : selected
                                ? 'bg-[#ECFDF5] text-[#1A151C] ring-2 ring-[#15803D]'
                                : 'bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5 w-full">
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold leading-tight flex items-center gap-1.5">
                                <span
                                  className="inline-block w-2.5 h-2.5 rounded-full border border-[#1A151C] shrink-0"
                                  style={{ backgroundColor: unlocked ? relic.accentColor : '#94A3B8' }}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{relic.name}</span>
                              </div>
                            </div>
                            {!unlocked ? (
                              <Lock className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                            ) : selected ? (
                              <span className="text-[10px] font-bold text-[#15803D] shrink-0">✓</span>
                            ) : null}
                          </div>
                          <p className="text-[11px] font-semibold leading-snug text-[#241F2B]">
                            {unlocked ? (
                              <BotanyRichText text={relic.description} withIcons={false} interactive={false} />
                            ) : (
                              relic.unlockHint
                            )}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Challenge Mutators */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[#1A151C] flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#B91C1C]" />
                      <span>Mutadores de desafío</span>
                    </h3>
                    {selectedMutators.length > 0 && (
                      <span
                        data-testid="mutator-bonus-summary"
                        className="font-mono-num text-xs font-bold text-[#B91C1C]"
                      >
                        +{Math.round(mutatorSummary.scoreBonus * 100)}% pts (x{totalScoreMult})
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MUTATORS.map((m) => {
                      const active = selectedMutators.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`mutator-btn-${m.id}`}
                          aria-pressed={active}
                          onClick={() => onToggleMutator(m.id)}
                          className={`cartoon-btn px-2.5 py-2 text-left flex flex-col gap-0.5 ${
                            active
                              ? 'bg-[#FEF2F2] text-[#1A151C] ring-2 ring-[#B91C1C]'
                              : 'bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span className="font-display text-xs font-bold">{m.name}</span>
                            <span
                              className={`font-mono-num text-[11px] font-extrabold ${
                                active ? 'text-[#B91C1C]' : 'text-[#B45309]'
                              }`}
                            >
                              {m.badge}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-[#241F2B] leading-snug">
                            <BotanyRichText text={m.description} withIcons={false} interactive={false} />
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Launch Bar: always 1 thumb-tap away */}
        <footer
          data-menu-zone="footer"
          className="px-4 py-3 sm:px-5 border-t-2 border-[#1A151C]/12 bg-[#FFFEFA] shrink-0"
        >
          <button
            ref={launchBtnRef}
            type="button"
            data-start="true"
            data-testid="launch-run-btn"
            onClick={onLaunch}
            className="cartoon-btn w-full px-5 py-3 min-h-[52px] text-base sm:text-lg bg-gradient-to-b from-[#82E87F] via-[#55C258] to-[#34963A] hover:from-[#92F08E] hover:to-[#3EA645] text-[#0E2414] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current shrink-0" />
            {dailyMode
              ? '¡Jugar Desafío Diario!'
              : selectedMutators.length > 0
                ? `¡Defender el Vivero! (x${totalScoreMult})`
                : '¡Defender el Vivero!'}
          </button>
        </footer>
      </main>
    </div>
  );
};
