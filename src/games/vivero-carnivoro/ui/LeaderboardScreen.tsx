import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Trophy, RefreshCw, CloudUpload } from 'lucide-react';
import {
  Difficulty,
  LeaderboardFetchResult,
  LeaderboardService,
  SubmitScorePayload,
} from '../services/leaderboard';
import { SectionGuideBar } from './SectionGuideBar';

interface LeaderboardScreenProps {
  service: LeaderboardService;
  playerName: string | null;
  onBack: () => void;
}

const DIFF_LABELS: Record<Difficulty, string> = {
  easy: 'Fácil',
  normal: 'Normal',
  hard: 'Difícil',
};

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  service,
  playerName,
  onBack,
}) => {
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);
  const [pending, setPending] = useState<SubmitScorePayload | null>(() => service.getPendingScore());
  const [data, setData] = useState<LeaderboardFetchResult | null>(null);
  const personalBest = service.getPersonalBest();
  const backBtnRef = useRef<HTMLButtonElement | null>(null);

  const load = async () => {
    setLoading(true);
    const res = await service.getTopScores(10);
    setData(res);
    setPending(service.getPendingScore());
    setLoading(false);
  };

  const handleRetryPending = async () => {
    if (retrying) return;
    setRetrying(true);
    const res = await service.retryPendingScore(playerName || 'Vos (Local)');
    setRetrying(false);
    setPending(service.getPendingScore());
    if (res) {
      setRetryFeedback(res.message ?? null);
      if (res.ok) {
        void load();
      }
    }
  };

  useEffect(() => {
    void load();
  }, [service]);

  useEffect(() => {
    backBtnRef.current?.focus();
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
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#1A1B1E]/75 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ranking-heading"
    >
      <div className="cartoon-panel w-full max-w-2xl p-5 sm:p-7 my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1A1B1E]/15 pb-3">
          <div>
            <h2 id="ranking-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#164E32]">
              Ranking Top 10
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#4A2545]">
              Carnívoras Tucumán · Mejor marca personal:{' '}
              <span className="font-mono-num font-bold text-[#1A1B1E]">
                {personalBest.toLocaleString('es-AR')} pts
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={load}
              aria-label="Actualizar ranking"
              className="cartoon-btn w-11 h-11 flex items-center justify-center bg-[#FFFDF7] text-[#1A1B1E]"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              ref={backBtnRef}
              type="button"
              onClick={onBack}
              className="cartoon-btn px-4 min-h-[44px] text-sm bg-[#F2E4C4] text-[#1A1B1E] flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver
            </button>
          </div>
        </div>

        <SectionGuideBar topic="section_leaderboard" className="mt-3" />

        {pending && (
          <div className="mt-3 rounded-xl border-2 border-[#1A1B1E] bg-[#E0F2FE] px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#0C4A6E] flex flex-wrap items-center justify-between gap-2">
            <span>
              Tenés un puntaje offline pendiente ({pending.score.toLocaleString('es-AR')} pts ·
              Oleada {pending.levelReached}).
            </span>
            <button
              type="button"
              onClick={handleRetryPending}
              disabled={retrying}
              className="cartoon-btn px-3 min-h-[44px] text-xs bg-[#FFE066] text-[#1A1B1E] flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              <CloudUpload className="w-4 h-4" />
              {retrying ? 'Enviando...' : 'Reenviar ahora'}
            </button>
          </div>
        )}

        {retryFeedback && (
          <div className="mt-2 rounded-xl border-2 border-[#1A1B1E] bg-[#DCFCE7] px-3.5 py-2 text-xs font-bold text-[#164E32]">
            {retryFeedback}
          </div>
        )}

        {data?.notice && (
          <div className="mt-3 rounded-xl border-2 border-[#1A1B1E] bg-[#FEF3C7] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#78350F]">
            {data.notice}
          </div>
        )}

        <div className="mt-4 overflow-x-auto flex-1">
          {loading ? (
            <div className="py-10 text-center font-display text-lg font-bold text-[#4A2545]">
              Cargando posiciones del vivero...
            </div>
          ) : !data || data.scores.length === 0 ? (
            <div className="py-10 text-center text-sm font-bold text-[#4A4A52]">
              Todavía no hay puntajes registrados. ¡Sé el primero en defender el vivero!
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-[#1A1B1E] text-xs font-bold text-[#4A2545]">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Jugador</th>
                  <th className="py-2 pr-2 text-right">Puntaje</th>
                  <th className="py-2 pr-2 text-center">Oleada</th>
                  <th className="py-2 pr-2 text-center">Dif.</th>
                  <th className="py-2 text-center">Vic.</th>
                </tr>
              </thead>
              <tbody>
                {data.scores.map((row, idx) => {
                  const isMine =
                    row.isPersonal ||
                    (playerName && row.playerName.toLowerCase() === playerName.toLowerCase()) ||
                    (personalBest > 0 && row.score === personalBest);
                  return (
                    <tr
                      key={row.scoreId}
                      className={`border-b border-[#1A1B1E]/15 ${
                        isMine ? 'bg-[#DCFCE7] font-bold' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-2 font-mono-num font-bold text-[#4A2545]">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-2 font-bold text-[#1A1B1E] max-w-[160px] truncate">
                        {row.playerName}
                        {isMine && (
                          <span className="ml-1.5 text-xs font-bold text-[#164E32]">(Vos)</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-2 text-right font-mono-num font-bold text-[#164E32]">
                        {row.score.toLocaleString('es-AR')}
                      </td>
                      <td className="py-2.5 pr-2 text-center font-mono-num text-xs font-bold">
                        {row.levelReached}/20
                      </td>
                      <td className="py-2.5 pr-2 text-center text-xs font-bold text-[#4A4A52]">
                        {DIFF_LABELS[row.difficulty] ?? row.difficulty}
                      </td>
                      <td className="py-2.5 text-center">
                        {row.victory ? (
                          <Trophy
                            className="w-4 h-4 text-[#D97706] inline-block"
                            aria-label="Victoria completa"
                          />
                        ) : (
                          <span className="text-xs text-[#71717A]" aria-label="Sin victoria">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
