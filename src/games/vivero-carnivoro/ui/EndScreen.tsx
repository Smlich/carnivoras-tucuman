import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  Trophy,
  Send,
  Home,
  ShieldAlert,
  Sparkles,
  GraduationCap,
  Target,
  Award,
  Sun,
} from 'lucide-react';
import { getBotanicalRank } from '../content/botany';
import { PlantType } from '../content/cards';
import { getRelicById } from '../content/cultivarsAndRelics';
import { DEFAULT_SCENARIO_ID, getScenarioById } from '../content/scenarios';
import { EndRunSnapshot } from '../game/types';
import { LeaderboardSubmitResult } from '../services/leaderboard';
import { PlantIconSvg } from './ArtIcons';
import { BotanyRichText, SemanticPictogram } from './BotanyRichText';

interface EndScreenProps {
  result: EndRunSnapshot;
  submitState: 'idle' | 'submitting' | 'done';
  submitResponse: LeaderboardSubmitResult | null;
  onSubmitScore: () => void;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onReturnTitle: () => void;
}

const PLANT_META: Array<{ id: PlantType; label: string; barColor: string }> = [
  { id: 'venus', label: 'Venus', barColor: 'bg-[#DC2626]' },
  { id: 'drosera', label: 'Drosera', barColor: 'bg-[#DB2777]' },
  { id: 'sarracenia', label: 'Sarracenia', barColor: 'bg-[#D97706]' },
  { id: 'nepenthes', label: 'Nepenthes', barColor: 'bg-[#0284C7]' },
  { id: 'pinguicula', label: 'Pinguicula', barColor: 'bg-[#7C3AED]' },
];

export const EndScreen: React.FC<EndScreenProps> = ({
  result,
  submitState,
  submitResponse,
  onSubmitScore,
  onPlayAgain,
  onOpenLeaderboard,
  onReturnTitle,
}) => {
  const { victory, payload, botanicalTip, memeQuote, cardsCollected, usedAdminCheats } = result;
  const playAgainRef = useRef<HTMLButtonElement | null>(null);
  const [retryCountdown, setRetryCountdown] = useState(0);

  const scenario = getScenarioById(result.scenarioId ?? DEFAULT_SCENARIO_ID);
  const capturesByPlant = result.capturesByPlant;
  const plantBreakdown = capturesByPlant
    ? PLANT_META.map((p) => ({
        ...p,
        count: capturesByPlant[p.id] ?? 0,
      }))
    : [];
  const totalPlantCaptures = plantBreakdown.reduce((acc, p) => acc + p.count, 0);
  const maxPlantCaptures = Math.max(1, ...plantBreakdown.map((p) => p.count));
  const mvpPlant =
    totalPlantCaptures > 0
      ? [...plantBreakdown].sort((a, b) => b.count - a.count)[0]
      : null;

  useEffect(() => {
    playAgainRef.current?.focus();
  }, []);

  // Live 1-second countdown when backend returns 429 Too Many Requests with Retry-After
  useEffect(() => {
    if (submitResponse?.statusCode === 429 && !submitResponse.ok) {
      const secs = Math.max(1, Math.ceil(submitResponse.retryAfterSec ?? 10));
      setRetryCountdown(secs);
      const id = window.setInterval(() => {
        setRetryCountdown((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }
    setRetryCountdown(0);
    return undefined;
  }, [submitResponse]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#1A1B1E]/78 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-heading"
    >
      <div
        data-menu-zone="body"
        className="cartoon-panel w-full max-w-xl p-5 sm:p-7 my-auto max-h-[94vh] overflow-y-auto"
      >
        <div className="text-center">
          <h2
            id="end-heading"
            className={`font-display text-3xl sm:text-4xl font-bold ${
              victory ? 'text-[#164E32]' : 'text-[#D93848]'
            }`}
          >
            {victory ? '¡VIVERO VICTORIOSO!' : '¡Fin de la Temporada!'}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
            <span
              data-testid="end-scenario-badge"
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1B1E] bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-display font-bold text-[#3730A3]"
            >
              <Sun className="w-3.5 h-3.5" />
              {scenario.shortName}
            </span>
            {result.dailySeed && (
              <span className="inline-block rounded-lg border-2 border-[#1A1B1E] bg-[#FFE066] px-2.5 py-0.5 text-xs font-display font-bold text-[#1A1B1E]">
                Desafío Diario · {result.dailySeed}
              </span>
            )}
            {(result.missionsCompleted ?? 0) > 0 && (
              <span
                data-testid="end-missions-badge"
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1B1E] bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-display font-bold text-[#14532D]"
              >
                <Target className="w-3.5 h-3.5" />
                {result.missionsCompleted}{' '}
                {result.missionsCompleted === 1 ? 'misión' : 'misiones'}
              </span>
            )}
            {(result.miniBossesDefeated ?? 0) > 0 && (
              <span
                data-testid="end-miniboss-badge"
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1B1E] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-display font-bold text-[#9A3412]"
              >
                <Award className="w-3.5 h-3.5" />
                {result.miniBossesDefeated}{' '}
                {result.miniBossesDefeated === 1 ? 'mini-jefe' : 'mini-jefes'}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-bold text-[#4A2545]">“{memeQuote}”</p>
        </div>

        {/* Core run stats */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="bg-[#FFFDF7] border-2 border-[#1A1B1E] rounded-xl p-2.5">
            <div className="text-xs font-bold text-[#4A4A52]">Puntaje</div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#164E32]">
              {payload.score.toLocaleString('es-AR')}
            </div>
          </div>
          <div className="bg-[#FFFDF7] border-2 border-[#1A1B1E] rounded-xl p-2.5">
            <div className="text-xs font-bold text-[#4A4A52]">Oleada</div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#4A2545]">
              {payload.levelReached}/20
            </div>
          </div>
          <div className="bg-[#FFFDF7] border-2 border-[#1A1B1E] rounded-xl p-2.5">
            <div className="text-xs font-bold text-[#4A4A52]">Combo máx.</div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#D97706]">
              x{payload.maxCombo}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-bold text-[#4A4A52] font-mono-num">
          <span>Mejor marca: {payload.highScore.toLocaleString('es-AR')}</span>
          <span aria-hidden="true">·</span>
          <span>Insectos: {payload.enemiesDefeated}</span>
          <span aria-hidden="true">·</span>
          <span>Cartas: {cardsCollected}</span>
          <span aria-hidden="true">·</span>
          <span>Tiempo: {Math.round(payload.elapsedSec)}s</span>
        </div>

        {/* Capturas por Planta (MVP del Vivero) */}
        {totalPlantCaptures > 0 && (
          <div
            data-testid="end-plant-mvp-card"
            className="mt-4 bg-[#FFFDF7] border-2 border-[#1A1B1E] rounded-xl p-3 text-left"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="font-display text-xs sm:text-sm font-bold text-[#1A1B1E]">
                Capturas por Planta
              </span>
              {mvpPlant && (
                <span className="text-[11px] font-display font-bold px-2 py-0.5 rounded-md bg-[#FFE066] text-[#1A1B1E] border border-[#1A1B1E]/25">
                  MVP: {mvpPlant.label} ({mvpPlant.count})
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {plantBreakdown.map((p) => {
                const pct = Math.round((p.count / maxPlantCaptures) * 100);
                return (
                  <div key={p.id} className="flex items-center gap-2">
                    <PlantIconSvg plant={p.id} className="w-5 h-5 shrink-0" />
                    <span className="w-20 text-[11px] sm:text-xs font-bold text-[#241F2B] truncate">
                      {p.label}
                    </span>
                    <div className="flex-1 h-2.5 bg-[#E7E5E4] rounded-full overflow-hidden border border-[#1A1B1E]/20">
                      <div
                        className={`h-full rounded-full ${p.barColor}`}
                        style={{ width: `${p.count > 0 ? Math.max(8, pct) : 0}%` }}
                      />
                    </div>
                    <span className="w-7 text-right font-mono-num text-xs font-bold text-[#1A1B1E]">
                      {p.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Newly unlocked Greenhouse Relics celebration */}
        {result.newlyUnlockedRelics && result.newlyUnlockedRelics.length > 0 && (
          <div className="mt-4 bg-[#FEF3C7] border-2 border-[#1A1B1E] rounded-xl p-3 text-left">
            <div className="font-display text-sm font-bold text-[#9A3412] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D97706]" />
              <span>¡Nueva Reliquia del Vivero desbloqueada!</span>
            </div>
            <p className="mt-1 text-xs sm:text-sm font-bold text-[#1A1B1E]">
              {result.newlyUnlockedRelics
                .map((id) => getRelicById(id)?.name ?? id)
                .join(' · ')}
            </p>
          </div>
        )}

        {/* Real botanical tip + earned Rango Botánico */}
        <div className="mt-4 bg-[#FFFEFA] border-2 border-[#1A151C] rounded-xl p-3.5 text-left">
          {(() => {
            const rank = getBotanicalRank(
              result.botanyQuizCorrect ?? 0,
              result.botanyQuizAnswered ?? 0
            );
            return (
              <div className="mb-2.5 pb-2 border-b border-[#1A151C]/12 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold text-[#15803D]">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Rango Botánico: {rank.title}</span>
                </div>
                <span className="text-[11px] font-semibold text-[#524A5C]">
                  {rank.subtitle}
                </span>
              </div>
            );
          })()}
          <div className="font-display text-xs sm:text-sm font-bold text-[#15803D]">
            <SemanticPictogram kind="nature" />
            Tip botánico verificado · Carnívoras Tucumán
          </div>
          <p className="mt-1 text-xs sm:text-sm font-semibold text-[#241F2B] leading-relaxed">
            <BotanyRichText text={botanicalTip} />
          </p>
        </div>

        {/* Leaderboard submission status & button */}
        <div className="mt-4">
          {usedAdminCheats ? (
            <div className="rounded-xl border-2 border-[#1A1B1E] bg-[#FEF3C7] text-[#78350F] px-3.5 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Partida en modo pruebas (Admin): el envío al ranking oficial está desactivado.
              </span>
            </div>
          ) : submitResponse ? (
            <div
              className={`rounded-xl border-2 border-[#1A1B1E] px-3.5 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
                submitResponse.ok ? 'bg-[#DCFCE7] text-[#164E32]' : 'bg-[#FEF3C7] text-[#78350F]'
              }`}
            >
              <div>
                <div>{submitResponse.message}</div>
                {submitResponse.queuedPending && (
                  <div className="text-[11px] font-semibold mt-0.5">
                    También podés reenviarlo más tarde desde la pantalla de Ranking.
                  </div>
                )}
              </div>
              {!submitResponse.ok && (
                <button
                  type="button"
                  onClick={onSubmitScore}
                  disabled={submitState === 'submitting' || retryCountdown > 0}
                  className="cartoon-btn px-3 min-h-[44px] text-xs bg-[#FFE066] text-[#1A1B1E] whitespace-nowrap disabled:opacity-60"
                >
                  {retryCountdown > 0 ? `Reintentar (${retryCountdown}s)` : 'Reintentar'}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSubmitScore}
              disabled={submitState === 'submitting'}
              className="cartoon-btn w-full min-h-[48px] px-4 text-base bg-[#FFE066] hover:bg-[#F7D348] text-[#1A1B1E] flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {submitState === 'submitting' ? 'Enviando puntaje...' : 'Enviar al Ranking'}
            </button>
          )}
        </div>

        {/* Action buttons */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            ref={playAgainRef}
            type="button"
            data-start="true"
            data-gamepad-default="true"
            onClick={onPlayAgain}
            className="cartoon-btn py-3 px-4 text-base bg-[#65C466] hover:bg-[#52B553] text-[#1A1B1E] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Jugar de nuevo
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="cartoon-btn py-3 px-4 text-base bg-[#FFFDF7] text-[#1A1B1E] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#D97706]" />
            Ranking
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="cartoon-btn py-3 px-4 text-base bg-[#F2E4C4] text-[#1A1B1E] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Inicio
          </button>
        </div>
      </div>
    </div>
  );
};
