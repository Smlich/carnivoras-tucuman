import React, { useEffect, useRef, useState } from 'react';
import { Clock, Sparkles } from 'lucide-react';
import { CultivarDefinition, CultivarId } from '../content/cultivarsAndRelics';
import { CultivarIconSvg } from './ArtIcons';
import { BotanyColorLegend, BotanyRichText, SemanticPictogram } from './BotanyRichText';
import { SectionGuideBar } from './SectionGuideBar';

interface EvolutionChoiceModalProps {
  waveCleared: number;
  choices: CultivarDefinition[];
  onPickCultivar: (id: CultivarId) => void;
}

const SAFETY_LOCK_MS = 950;

export const EvolutionChoiceModal: React.FC<EvolutionChoiceModalProps> = ({
  waveCleared,
  choices,
  onPickCultivar,
}) => {
  const [keysReady, setKeysReady] = useState(false);
  const firstBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setKeysReady(false);
    const timer = window.setTimeout(() => {
      setKeysReady(true);
      firstBtnRef.current?.focus({ preventScroll: true });
    }, SAFETY_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, [waveCleared, choices]);

  useEffect(() => {
    if (!keysReady) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Digit1' && choices[0]) onPickCultivar(choices[0].id);
      if (e.code === 'Digit2' && choices[1]) onPickCultivar(choices[1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, keysReady, onPickCultivar]);

  const plantLabel =
    choices[0]?.plant === 'venus'
      ? 'Venus (Dionaea)'
      : choices[0]?.plant === 'drosera'
        ? 'Drosera'
        : 'Sarracenia';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#1A1B1E]/80 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evolution-heading"
    >
      <div className="cartoon-panel w-full max-w-4xl p-5 sm:p-7 my-auto">
        <div data-menu-zone="header" className="text-center mb-4">
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B45309] mb-1">
            <Sparkles className="w-4 h-4 text-[#D97706]" />
            <span>¡Jefe de Oleada {waveCleared} derrotado · Evolución Botánica!</span>
          </div>
          <h2
            id="evolution-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-[#164E32]"
          >
            Evolucioná tu {plantLabel}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#524A5C] mt-0.5 inline-flex items-center justify-center gap-1.5">
            {keysReady ? (
              'Elegí un cultivar real de Carnívoras Tucumán (clic, teclas 1 / 2 o Joystick A).'
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-[#B45309] animate-spin" />
                <span>Leé con calma... habilitando cultivares en 1 s</span>
              </>
            )}
          </p>
          <BotanyColorLegend className="mt-2" />
          <SectionGuideBar topic="section_evolution" className="mt-2.5 max-w-2xl mx-auto" />
        </div>

        <div data-menu-zone="body" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {choices.map((cultivar, idx) => (
            <button
              key={cultivar.id}
              ref={idx === 0 ? firstBtnRef : undefined}
              type="button"
              disabled={!keysReady}
              data-testid={`cultivar-choice-${cultivar.id}`}
              onClick={() => keysReady && onPickCultivar(cultivar.id)}
              className={`cartoon-btn bg-[#FFFEFA] text-left flex flex-col overflow-hidden p-0 transition-transform ${
                keysReady
                  ? 'hover:bg-[#FAF6EE] hover:-translate-y-1 cursor-pointer'
                  : 'opacity-80 cursor-wait'
              }`}
            >
              <div
                className="px-4 py-2.5 border-b-[3px] border-[#1A151C] flex items-center justify-between gap-2 w-full text-[#FFFDF5]"
                style={{ backgroundColor: cultivar.accentColor }}
              >
                <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide hud-text-stroke-sm">
                  [{idx + 1}] Cultivar Real
                </span>
                <span className="font-mono text-[11px] font-bold bg-[#1A151C]/40 px-2 py-0.5 rounded">
                  {cultivar.scientificName}
                </span>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 w-full">
                <div>
                  <div className="flex items-start gap-3">
                    <div
                      className="w-14 h-14 rounded-xl border-2 border-[#1A151C] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cultivar.accentColor}1E` }}
                    >
                      <CultivarIconSvg cultivar={cultivar.id} className="w-11 h-11" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#1A151C] leading-tight">
                        {cultivar.name}
                      </h3>
                      <div className="text-xs sm:text-sm font-bold text-[#5E3A87] mt-0.5">
                        {cultivar.tagline}
                      </div>
                    </div>
                  </div>

                  <div className="text-sm font-semibold text-[#241F2B] mt-3 leading-relaxed rounded-xl bg-[#FAF6EE] border border-[#1A151C]/15 px-3 py-2.5">
                    <BotanyRichText text={cultivar.description} interactive={false} />
                  </div>

                  <div className="text-xs font-semibold text-[#524A5C] mt-2 leading-relaxed">
                    <span className="font-display font-bold text-[#B45309] mr-1">
                      Aspecto en el vivero:
                    </span>
                    <BotanyRichText text={cultivar.visualNote} withIcons={false} interactive={false} />
                  </div>
                </div>

                <div className="text-xs font-medium text-[#3F3A47] pt-2.5 border-t border-[#1A151C]/12 leading-relaxed">
                  <span className="font-display font-bold text-[#15803D] mr-1">
                    <SemanticPictogram kind="nature" />
                    Dato real:
                  </span>
                  <BotanyRichText text={cultivar.botanicalNote} interactive={false} />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
