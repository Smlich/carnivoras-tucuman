import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, SkipForward, Sparkles, AlertTriangle } from 'lucide-react';
import { BOTANY_BONUS_REWARD, BotanyChallenge } from '../content/botany';
import { Difficulty } from '../services/leaderboard';
import { BotanyRichText, SemanticPictogram } from './BotanyRichText';
import { SectionGuideBar } from './SectionGuideBar';

export interface BotanyQuizOutcome {
  correct: boolean;
  skipped?: boolean;
  explanation: string;
  easyConsequenceApplied?: boolean;
}

interface BotanyQuizModalProps {
  waveCleared: number;
  difficulty: Difficulty;
  challenge: BotanyChallenge;
  onAnswer: (optionIndex: number) => BotanyQuizOutcome | null;
  onSkip: () => BotanyQuizOutcome | null;
  onContinueToCards: () => void;
}

const SAFETY_LOCK_MS = 950;

/**
 * Ventana independiente para el Reto Botánico opcional entre oleadas.
 * - Incluye bloqueo breve de seguridad (~950 ms) para evitar toques accidentales al subir de nivel.
 * - Permite Responder (A/B/C) o Pasar pregunta (igual muestra la respuesta correcta + explicación).
 * - En dificultad Fácil, errar aplica una consecuencia práctica sin tocar puntos, vidas, agua, néctar ni aura
 *   (+2 insectos extra en la próxima oleada para practicar).
 */
export const BotanyQuizModal: React.FC<BotanyQuizModalProps> = ({
  waveCleared,
  difficulty,
  challenge,
  onAnswer,
  onSkip,
  onContinueToCards,
}) => {
  const [inputsReady, setInputsReady] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<BotanyQuizOutcome | null>(null);
  const firstOptionRef = useRef<HTMLButtonElement | null>(null);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSelectedOption(null);
    setOutcome(null);
    setInputsReady(false);
    const timer = window.setTimeout(() => {
      setInputsReady(true);
      firstOptionRef.current?.focus({ preventScroll: true });
    }, SAFETY_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, [waveCleared, challenge.id]);

  // Focus the Continue button cleanly once the question is answered or skipped
  useEffect(() => {
    if (!outcome) return;
    const raf = window.requestAnimationFrame(() => {
      continueBtnRef.current?.focus({ preventScroll: true });
      if (continueBtnRef.current) {
        const prev = document.querySelectorAll<HTMLElement>('[data-gamepad-focus="1"]');
        prev.forEach((el) => delete el.dataset.gamepadFocus);
        continueBtnRef.current.dataset.gamepadFocus = '1';
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [outcome]);

  const handleChooseOption = (idx: number) => {
    if (!inputsReady || outcome) return;
    const res = onAnswer(idx);
    if (res) {
      setSelectedOption(idx);
      setOutcome(res);
    }
  };

  const handleSkip = () => {
    if (!inputsReady || outcome) return;
    const res = onSkip();
    if (res) {
      setSelectedOption(null);
      setOutcome(res);
    }
  };

  const isEasy = difficulty === 'easy';

  return (
    <div
      data-testid="botany-quiz-modal"
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-2.5 sm:p-5 bg-[#120D14]/78 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="botany-quiz-heading"
    >
      <div className="cartoon-panel w-full max-w-2xl max-h-[94dvh] flex flex-col overflow-hidden my-auto">
        {/* Sticky Header */}
        <header
          data-menu-zone="header"
          className="px-4 py-3 sm:px-5 sm:py-3.5 border-b-2 border-[#1A151C]/12 bg-[#FFFEFA] flex items-center justify-between gap-2 shrink-0"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#5E3A87]">
              <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>¡Oleada {waveCleared} superada! · Paso 1 de 2</span>
            </div>
            <h2
              id="botany-quiz-heading"
              className="font-display text-lg sm:text-2xl font-bold text-[#164E32] leading-tight"
            >
              Reto Botánico (Opcional)
            </h2>
          </div>

          <SectionGuideBar topic="section_quiz" compact />
        </header>

        {/* Scrollable Body */}
        <div data-menu-zone="body" className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {/* Reward & Difficulty rule strip */}
          <div className="rounded-xl border-2 border-[#1A151C]/15 bg-[#FAF6EE] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-bold text-[#1E1B24] font-mono-num">
              <span className="font-display text-[#15803D]">Si acertás:</span>
              <span className="text-[#B45309]">+{BOTANY_BONUS_REWARD.score} pts</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0369A1]">
                <SemanticPictogram kind="water" />+{BOTANY_BONUS_REWARD.water}% Agua
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#6D28D9]">
                <SemanticPictogram kind="aura" />+{BOTANY_BONUS_REWARD.aura}% Aura
              </span>
            </div>
            <span
              data-testid="quiz-rule-badge"
              className={`font-display font-bold text-[11px] px-2 py-0.5 rounded-md border ${
                isEasy
                  ? 'bg-[#FFFBEB] border-[#D97706]/50 text-[#92400E]'
                  : 'bg-[#FFFEFA] border-[#1A151C]/20 text-[#524A5C]'
              }`}
            >
              {isEasy
                ? 'Modo Fácil: si errás, +2 insectos extra para practicar'
                : 'Sin penalización · Podés pasar y aprender'}
            </span>
          </div>

          {/* Question card */}
          <div className="reading-sheet p-3.5 sm:p-4">
            <p className="font-display text-base sm:text-lg font-bold text-[#1A151C] leading-snug">
              <BotanyRichText text={challenge.question} />
            </p>

            {!inputsReady && !outcome && (
              <div
                data-testid="quiz-safety-lock"
                className="mt-2.5 text-xs font-display font-bold text-[#5E3A87]"
              >
                Respirá un segundo... habilitando respuestas para evitar toques accidentales.
              </div>
            )}

            <div className="mt-3.5 space-y-2">
              {challenge.options.map((optionText, idx) => {
                const isResolved = outcome !== null;
                const isCorrectOption = idx === challenge.correctIndex;
                const isSelected = idx === selectedOption;

                let btnStyle =
                  'bg-[#FFFEFA] hover:bg-[#FFF9E6] text-[#1E1B24] border-[#1A151C]/35';
                if (isResolved) {
                  if (isCorrectOption) {
                    btnStyle = 'bg-[#DCFCE7] text-[#14532D] border-[#15803D] ring-2 ring-[#15803D]/40';
                  } else if (isSelected && !isCorrectOption) {
                    btnStyle = 'bg-[#FEF2F2] text-[#991B1B] border-[#B91C1C]';
                  } else {
                    btnStyle = 'bg-[#FAF6EE]/70 text-[#524A5C] border-[#1A151C]/15 opacity-75';
                  }
                }

                return (
                  <button
                    key={idx}
                    ref={idx === 0 ? firstOptionRef : undefined}
                    type="button"
                    data-gamepad-default={idx === 0 && !isResolved ? 'true' : undefined}
                    data-testid={`botany-option-${idx}`}
                    disabled={!inputsReady || isResolved}
                    onClick={() => handleChooseOption(idx)}
                    className={`w-full rounded-xl border-2 px-3.5 py-3 min-h-[48px] text-left text-xs sm:text-sm font-bold leading-snug transition-colors flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${
                      !inputsReady && !isResolved ? 'opacity-65' : ''
                    } ${btnStyle}`}
                  >
                    <span className="font-display text-sm font-extrabold text-[#5E3A87] shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1">
                      <BotanyRichText text={optionText} withIcons={false} interactive={false} />
                    </span>
                    {isResolved && isCorrectOption && (
                      <span className="font-display text-[11px] font-extrabold text-[#15803D] shrink-0">
                        ✓ Correcta
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback banner after answering OR skipping (always reveals correct science!) */}
          {outcome && (
            <div
              data-testid="botany-challenge-feedback"
              role="status"
              className={`rounded-xl border-2 px-3.5 py-3 text-xs sm:text-sm font-semibold leading-relaxed space-y-1.5 ${
                outcome.correct
                  ? 'bg-[#F0FDF4] border-[#15803D] text-[#1E1B24]'
                  : outcome.skipped
                    ? 'bg-[#EFF6FF] border-[#0369A1] text-[#1E1B24]'
                    : 'bg-[#FFFBEB] border-[#D97706] text-[#1E1B24]'
              }`}
            >
              <div className="flex items-start gap-2">
                {outcome.correct ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
                ) : outcome.skipped ? (
                  <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0369A1]" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                )}
                <div>
                  <span
                    className={`font-display font-bold ${
                      outcome.correct
                        ? 'text-[#15803D]'
                        : outcome.skipped
                          ? 'text-[#0369A1]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    {outcome.correct
                      ? `¡Excelente! +${BOTANY_BONUS_REWARD.score} pts · +${BOTANY_BONUS_REWARD.water}% Agua · +${BOTANY_BONUS_REWARD.aura}% Aura. `
                      : outcome.skipped
                        ? `Pasaste la pregunta. La respuesta correcta es la ${String.fromCharCode(65 + challenge.correctIndex)}: `
                        : `¡Casi! La respuesta correcta es la ${String.fromCharCode(65 + challenge.correctIndex)}. `}
                  </span>
                  <BotanyRichText text={outcome.explanation} />
                </div>
              </div>

              {outcome.easyConsequenceApplied && (
                <div
                  data-testid="quiz-easy-consequence"
                  className="rounded-lg bg-[#FEF3C7] border border-[#D97706]/50 px-2.5 py-1.5 text-xs font-bold text-[#92400E]"
                >
                  Práctica extra (Modo Fácil): llegarán +2 insectos adicionales en la próxima oleada con un breve envión inicial (no perdés puntos, vidas, agua, néctar ni aura).
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <footer
          data-menu-zone="footer"
          className="px-4 py-3 sm:px-5 border-t-2 border-[#1A151C]/12 bg-[#FFFEFA] flex flex-wrap items-center justify-between gap-2.5 shrink-0"
        >
          {!outcome ? (
            <>
              <span className="text-xs font-semibold text-[#524A5C]">
                Elegí A, B o C — o pasá para ver la respuesta correcta.
              </span>
              <button
                type="button"
                data-testid="botany-skip-btn"
                disabled={!inputsReady}
                onClick={handleSkip}
                className="cartoon-btn px-4 min-h-[46px] text-xs sm:text-sm bg-[#FAF4E6] hover:bg-[#EFE6D2] text-[#1A151C] flex items-center gap-1.5 disabled:opacity-55 cursor-pointer"
              >
                <SkipForward className="w-4 h-4 shrink-0" />
                <span>Pasar y ver respuesta</span>
              </button>
            </>
          ) : (
            <button
              ref={continueBtnRef}
              type="button"
              data-gamepad-default="true"
              data-testid="botany-continue-cards-btn"
              onClick={onContinueToCards}
              className="cartoon-btn w-full px-5 py-3 min-h-[50px] text-base sm:text-lg bg-gradient-to-b from-[#82E87F] via-[#55C258] to-[#34963A] hover:from-[#92F08E] hover:to-[#3EA645] text-[#0E2414] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continuar a Cartas de Mejora</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
