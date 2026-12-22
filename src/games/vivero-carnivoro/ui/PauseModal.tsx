import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Home,
  Volume2,
  VolumeX,
  Sparkles,
  BookOpen,
  Vibrate,
  Eye,
  Gamepad2,
} from 'lucide-react';
import { MemeCard, PlantType } from '../content/cards';
import { PlantIconSvg } from './ArtIcons';
import { BotanyRichText } from './BotanyRichText';
import { resetSeenGuides } from '../content/guides';

interface PauseModalProps {
  wave: number;
  score: number;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  highContrast: boolean;
  easyReading: boolean;
  ownedCards: MemeCard[];
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  onToggleHaptics: (v: boolean) => void;
  onToggleHighContrast: (v: boolean) => void;
  onToggleEasyReading: (v: boolean) => void;
}

const PLANT_GUIDE: Array<{ id: PlantType; key: string; name: string; tip: string }> = [
  { id: 'venus', key: '1', name: 'Venus', tip: 'Esperá 2 toques en los pelos sensores (¡AHORA!) antes de cerrar.' },
  { id: 'drosera', key: '2', name: 'Drosera', tip: 'Arrastrá para pintar mucílago: frena jefes y pega bichos chicos.' },
  { id: 'sarracenia', key: '3', name: 'Sarracenia', tip: 'Agarrá un bicho, tirá para atrás y lanzalo a los jarros laterales.' },
  { id: 'nepenthes', key: '4', name: 'Nepenthes', tip: 'Mové el jarro colgante arriba: atrapa avispitas y da bonus al agua pura.' },
  { id: 'pinguicula', key: '5', name: 'Pinguicula', tip: 'Desde la oleada 2 aplastá las mosquitas que asoman del sustrato.' },
];

export const PauseModal: React.FC<PauseModalProps> = ({
  wave,
  score,
  muted,
  musicVolume,
  sfxVolume,
  hapticsEnabled,
  highContrast,
  easyReading,
  ownedCards,
  onResume,
  onRestart,
  onTitle,
  onToggleMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleHaptics,
  onToggleHighContrast,
  onToggleEasyReading,
}) => {
  const [tab, setTab] = useState<'controls' | 'deck' | 'guide'>('controls');
  const [guidesReset, setGuidesReset] = useState(false);
  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    resumeBtnRef.current?.focus();
  }, []);

  const hasDroseraCard = ownedCards.some((c) => c.plantFocus === 'drosera');
  const hasVenusCard = ownedCards.some((c) => c.plantFocus === 'venus');
  const hasSarraceniaCard = ownedCards.some((c) => c.plantFocus === 'sarracenia');
  const hasPinguiculaCard = ownedCards.some((c) => c.plantFocus === 'pinguicula');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-[#1A1B1E]/75 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="cartoon-panel w-full max-w-md p-5 sm:p-6 my-auto max-h-[92vh] flex flex-col">
        <div className="text-center">
          <h2 id="pause-title" className="font-display text-2xl sm:text-3xl font-bold text-[#164E32]">
            Vivero en Pausa
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#4A2545] font-mono-num">
            Oleada {wave}/20 · {score.toLocaleString('es-AR')} pts · {ownedCards.length} cartas
          </p>
        </div>

        {/* Compact tab switcher: Menu / Mazo / Guía (>= 44px height) */}
        <div className="mt-3.5 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Secciones de pausa">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'controls'}
            onClick={() => setTab('controls')}
            className={`cartoon-btn min-h-[44px] px-2 text-xs font-bold ${
              tab === 'controls' ? 'bg-[#FFE066] text-[#1A1B1E]' : 'bg-[#FFFDF7] text-[#4A4A52]'
            }`}
          >
            Audio y Menú
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'deck'}
            onClick={() => setTab('deck')}
            className={`cartoon-btn min-h-[44px] px-2 text-xs font-bold flex items-center justify-center gap-1 ${
              tab === 'deck' ? 'bg-[#FFE066] text-[#1A1B1E]' : 'bg-[#FFFDF7] text-[#4A4A52]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Mazo ({ownedCards.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'guide'}
            onClick={() => setTab('guide')}
            className={`cartoon-btn min-h-[44px] px-2 text-xs font-bold flex items-center justify-center gap-1 ${
              tab === 'guide' ? 'bg-[#FFE066] text-[#1A1B1E]' : 'bg-[#FFFDF7] text-[#4A4A52]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Guía y Mando
          </button>
        </div>

        <div className="mt-4 overflow-y-auto flex-1 pr-0.5">
          {tab === 'controls' && (
            <div className="flex flex-col gap-3">
              {/* Separate Music & SFX sliders */}
              <div className="rounded-xl border-2 border-[#1A1B1E] bg-[#FFFDF7] p-3 text-left space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pause-music-vol" className="text-xs font-bold text-[#1A1B1E]">
                    Música ({muted ? 0 : Math.round(musicVolume * 100)}%)
                  </label>
                  <input
                    id="pause-music-vol"
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : Math.round(musicVolume * 100)}
                    onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                    className="w-36 accent-[#2B7A4B] cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pause-sfx-vol" className="text-xs font-bold text-[#1A1B1E]">
                    Efectos ({muted ? 0 : Math.round(sfxVolume * 100)}%)
                  </label>
                  <input
                    id="pause-sfx-vol"
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : Math.round(sfxVolume * 100)}
                    onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                    className="w-36 accent-[#7B3E73] cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="cartoon-btn w-full min-h-[44px] px-3 text-xs bg-[#F2E4C4] text-[#1A1B1E] flex items-center justify-center gap-1.5"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {muted ? 'Todo silenciado (clic para activar)' : 'Silenciar todo [M]'}
                </button>
              </div>

              {/* Accessibility & Haptics toggles */}
              <div className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] px-3 py-1.5 text-left divide-y divide-[#1A151C]/10">
                <label className="flex items-center justify-between gap-2 cursor-pointer min-h-[44px]">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1A151C]">
                    <Eye className="w-4 h-4 text-[#15803D] shrink-0" />
                    Modo Daltonismo (patrones + símbolos)
                  </span>
                  <input
                    type="checkbox"
                    data-testid="toggle-colorblind"
                    checked={highContrast}
                    onChange={(e) => onToggleHighContrast(e.target.checked)}
                    className="w-5 h-5 accent-[#15803D] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer min-h-[44px]">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1A151C]">
                    <BookOpen className="w-4 h-4 text-[#0369A1] shrink-0" />
                    Lectura Fácil (letra más grande)
                  </span>
                  <input
                    type="checkbox"
                    data-testid="toggle-easy-reading"
                    checked={easyReading}
                    onChange={(e) => onToggleEasyReading(e.target.checked)}
                    className="w-5 h-5 accent-[#0369A1] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer min-h-[44px]">
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1A151C]">
                    <Vibrate className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    Vibración (celular y joystick)
                  </span>
                  <input
                    type="checkbox"
                    checked={hapticsEnabled}
                    onChange={(e) => onToggleHaptics(e.target.checked)}
                    className="w-5 h-5 accent-[#6D28D9] cursor-pointer"
                  />
                </label>
              </div>

              <button
                ref={resumeBtnRef}
                type="button"
                data-gamepad-default="true"
                onClick={onResume}
                className="cartoon-btn w-full min-h-[48px] px-5 text-lg bg-[#65C466] hover:bg-[#52B553] text-[#1A1B1E] flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                Continuar
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="cartoon-btn min-h-[44px] px-3 text-sm bg-[#FFE066] text-[#1A1B1E] flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reiniciar
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="cartoon-btn min-h-[44px] px-3 text-sm bg-[#F2E4C4] text-[#1A1B1E] flex items-center justify-center gap-1.5"
                >
                  <Home className="w-4 h-4" />
                  Inicio
                </button>
              </div>
            </div>
          )}

          {tab === 'deck' && (
            <div className="space-y-2.5 text-left">
              {/* Active synergy badges */}
              <div className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] p-3 text-xs space-y-1">
                <div className="font-display font-bold text-[#15803D]">Sinergias de plantas</div>
                <p className="text-[#241F2B] font-semibold leading-snug">
                  • <BotanyRichText text={`Drosera + Venus: x1.5 pts (+Aura) al cerrar sobre un bicho frenado${hasDroseraCard && hasVenusCard ? ' (¡Potenciada!)' : ''}`} withIcons={false} />
                </p>
                <p className="text-[#241F2B] font-semibold leading-snug">
                  • <BotanyRichText text={`Drosera + Sarracenia: x1.4 pts (+15 Aura) al lanzar un bicho frenado${hasDroseraCard && hasSarraceniaCard ? ' (¡Potenciada!)' : ''}`} withIcons={false} />
                </p>
                <p className="text-[#241F2B] font-semibold leading-snug">
                  • <BotanyRichText text="Sarracenia + Aura: x1.35 pts al embocar en Modo Neo-penthes" withIcons={false} />
                </p>
                <p className="text-[#241F2B] font-semibold leading-snug">
                  • <BotanyRichText text={`Pinguicula + Drosera: x1.35 pts al aplastar mosquitos de la tierra con mucílago${hasDroseraCard && hasPinguiculaCard ? ' (¡Potenciada!)' : ''}`} withIcons={false} />
                </p>
              </div>

              {ownedCards.length === 0 ? (
                <div className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] p-4 text-center text-xs font-bold text-[#524A5C]">
                  Todavía no juntaste Cartas. ¡Superá una oleada para elegir tu primera mejora!
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {ownedCards.map((card, i) => (
                    <div
                      key={`${card.id}-${i}`}
                      className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] p-2.5 flex items-start gap-2.5"
                    >
                      {card.plantFocus !== 'vivero' && (
                        <PlantIconSvg plant={card.plantFocus} className="w-6 h-6 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-xs font-bold text-[#1A151C] truncate">
                            {card.name}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-[#5E3A87] shrink-0">
                            {card.rarity}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-[#241F2B] leading-snug mt-0.5">
                          <BotanyRichText text={card.description} withIcons={false} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={onResume}
                className="cartoon-btn w-full min-h-[44px] px-4 text-base bg-[#65C466] text-[#1A1B1E] flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                Volver al vivero
              </button>
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-2 text-left">
              <div
                data-testid="pause-joystick-guide"
                className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] p-2.5 text-[11px] space-y-1.5"
              >
                <div className="font-display text-xs font-bold text-[#15803D] flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  Joystick / Mando, Tablet y Celular
                </div>
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 font-semibold text-[#241F2B] leading-snug">
                  <div><strong>Stick Izq</strong>: Mira magnética / menús</div>
                  <div><strong>Stick Der</strong>: Nepenthes / apuntar honda</div>
                  <div><strong>LB / RB / D-Pad</strong>: Plantas, Néctar y Venus</div>
                  <div><strong>A / Cruz</strong>: Acción / gotas / pintar</div>
                  <div><strong>X / Cuadrado</strong>: Cerrar Venus lista</div>
                  <div><strong>B / Círculo</strong>: Néctar señuelo</div>
                  <div><strong>Y / Triángulo</strong>: Pulso de Aura</div>
                  <div><strong>LT / RT + Stick</strong>: Drosera / Honda manual</div>
                  <div className="col-span-2 pt-1 border-t border-[#1A151C]/10 text-[#524A5C]">
                    <strong>Tablet y celular</strong>: Tocá gotas, mosquitas y Venus 2/2 directo; arrastrá arriba para Nepenthes. ¡Acepta multi-toque y lápiz táctil!
                  </div>
                </div>
              </div>

              {PLANT_GUIDE.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border-2 border-[#1A151C] bg-[#FFFEFA] p-2.5 flex items-start gap-2.5"
                >
                  <PlantIconSvg plant={p.id} className="w-7 h-7 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold text-[#15803D]">
                      [{p.key}] {p.name}
                    </div>
                    <p className="text-[11px] font-semibold text-[#241F2B] leading-snug mt-0.5">
                      <BotanyRichText text={p.tip} />
                    </p>
                  </div>
                </div>
              ))}
              <button
                type="button"
                data-testid="pause-reset-guides-btn"
                onClick={() => {
                  resetSeenGuides();
                  setGuidesReset(true);
                }}
                className="cartoon-btn w-full min-h-[42px] px-3 text-xs bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#164E32] flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {guidesReset
                  ? '¡Guías contextuales reactivadas!'
                  : 'Volver a mostrar guías de cada sección y mecánica'}
              </button>
              <button
                type="button"
                onClick={onResume}
                className="cartoon-btn w-full min-h-[44px] px-4 text-base bg-[#65C466] text-[#1A1B1E] flex items-center justify-center gap-2 mt-1"
              >
                <Play className="w-4 h-4 fill-current" />
                Volver al vivero
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
