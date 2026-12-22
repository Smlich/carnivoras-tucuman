import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Link2, Sparkles } from 'lucide-react';
import {
  CARD_SYNERGY_PARTNERS,
  CardRarity,
  getCardEffectChips,
  getCardSynergyInfo,
  MemeCard,
} from '../content/cards';
import { Difficulty } from '../services/leaderboard';
import { PlantIconSvg } from './ArtIcons';
import { BotanyColorLegend, BotanyRichText, SemanticPictogram } from './BotanyRichText';
import { SectionGuideBar } from './SectionGuideBar';

interface CardChoiceModalProps {
  waveCleared: number;
  difficulty: Difficulty;
  cards: MemeCard[];
  ownedCardIds: string[];
  onPickCard: (cardId: string) => void;
}

const SAFETY_LOCK_MS = 950;

const RARITY_STYLES: Record<
  CardRarity,
  {
    label: string;
    bg: string;
    headerBg: string;
    headerText: string;
    medallionBg: string;
    ringAccent: string;
    stars: string;
  }
> = {
  comun: {
    label: 'Común',
    bg: 'bg-[#FFFEFA]',
    headerBg: 'bg-gradient-to-r from-[#1D5B34] via-[#2F7D32] to-[#1D5B34]',
    headerText: 'text-[#FFFEFA]',
    medallionBg: 'bg-[#F0F7F0]',
    ringAccent: 'border-[#2F7D32]/25',
    stars: '★',
  },
  rara: {
    label: 'Rara',
    bg: 'bg-[#FFFEFA]',
    headerBg: 'bg-gradient-to-r from-[#4B2D6D] via-[#5E3A87] to-[#4B2D6D]',
    headerText: 'text-[#FFFEFA]',
    medallionBg: 'bg-[#F5F0FA]',
    ringAccent: 'border-[#5E3A87]/28',
    stars: '★★',
  },
  legendaria: {
    label: 'Legendaria',
    bg: 'bg-[#FFFEFA]',
    headerBg: 'bg-gradient-to-r from-[#B45309] via-[#EAB308] to-[#B45309]',
    headerText: 'text-[#1A151C]',
    medallionBg: 'bg-[#FEF9E7]',
    ringAccent: 'border-[#D97706]/35',
    stars: '★★★',
  },
};

const CHIP_STYLES: Record<'nature' | 'water' | 'aura' | 'sun' | 'stat', string> = {
  nature: 'bg-[#DCFCE7] border-[#15803D]/45 text-[#14532D]',
  water: 'bg-[#E0F2FE] border-[#0369A1]/45 text-[#0C4A6E]',
  aura: 'bg-[#F3E8FF] border-[#6D28D9]/45 text-[#4C1D95]',
  sun: 'bg-[#FEF3C7] border-[#B45309]/45 text-[#78350F]',
  stat: 'bg-[#FAF4E6] border-[#1A151C]/25 text-[#1A151C]',
};

const ViveroCrestSvg: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
    <circle cx="20" cy="20" r="16" fill="#2B7A4B" stroke="#1A1B1E" strokeWidth="2.5" />
    <path
      d="M12 24 C12 15 20 10 20 10 C20 10 28 15 28 24 C28 28 24 30 20 30 C16 30 12 28 12 24 Z"
      fill="#65C466"
      stroke="#1A1B1E"
      strokeWidth="2.2"
    />
    <path d="M20 12 L20 28" stroke="#164E32" strokeWidth="2" strokeLinecap="round" />
    <circle cx="20" cy="18" r="3" fill="#FFE066" stroke="#1A1B1E" strokeWidth="1.6" />
  </svg>
);

export const CardChoiceModal: React.FC<CardChoiceModalProps> = ({
  waveCleared,
  difficulty,
  cards,
  ownedCardIds,
  onPickCard,
}) => {
  const [inputsReady, setInputsReady] = useState(false);
  const firstCardRef = useRef<HTMLButtonElement | null>(null);
  const isEasy = difficulty === 'easy';

  // Safety lock (~950ms) so fast tapping right after wave clear or quiz continue never auto-picks a card
  useEffect(() => {
    setInputsReady(false);
    const timer = window.setTimeout(() => {
      setInputsReady(true);
      firstCardRef.current?.focus({ preventScroll: true });
    }, SAFETY_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, [waveCleared, cards]);

  useEffect(() => {
    if (!inputsReady) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Digit1' && cards[0]) onPickCard(cards[0].id);
      if (e.code === 'Digit2' && cards[1]) onPickCard(cards[1].id);
      if (e.code === 'Digit3' && cards[2]) onPickCard(cards[2].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cards, inputsReady, onPickCard]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-2.5 sm:p-5 bg-[#120D14]/78 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-choice-heading"
    >
      <div className="cartoon-panel w-full max-w-5xl max-h-[95dvh] flex flex-col overflow-hidden my-auto">
        {/* Clean Header */}
        <header
          data-menu-zone="header"
          className="px-4 py-3 sm:px-5 sm:py-3.5 border-b-2 border-[#1A151C]/12 bg-[#FFFEFA] flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="min-w-0">
            <div className="text-xs font-display font-bold text-[#5E3A87]">
              ¡Oleada {waveCleared} superada! · Paso 2 de 2
            </div>
            <h2
              id="card-choice-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#164E32] leading-tight"
            >
              Elegí 1 Carta de Mejora
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {!inputsReady ? (
              <span
                data-testid="cards-safety-lock"
                className="text-xs font-display font-bold text-[#5E3A87] bg-[#F3E8FF] border border-[#6D28D9]/35 rounded-lg px-2.5 py-1"
              >
                Preparando cartas...
              </span>
            ) : (
              <span className="hidden sm:inline text-xs font-semibold text-[#524A5C]">
                Tocá una carta · Teclas 1, 2, 3 · Joystick A
              </span>
            )}
            <SectionGuideBar topic="section_cards" compact />
          </div>
        </header>

        {/* Scrollable Cards Deck */}
        <div data-menu-zone="body" className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
          <BotanyColorLegend />

          <div data-testid="card-choices-grid" className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {cards.map((card, idx) => {
              const style = RARITY_STYLES[card.rarity];
              const partnerIds = CARD_SYNERGY_PARTNERS[card.id] ?? [];
              const hasSynergyPartner = partnerIds.some((id) => ownedCardIds.includes(id));
              const synergy = getCardSynergyInfo(card);
              const chips = getCardEffectChips(card);

              return (
                <button
                  key={card.id}
                  ref={idx === 0 ? firstCardRef : undefined}
                  type="button"
                  disabled={!inputsReady}
                  data-gamepad-default={idx === 0 ? 'true' : undefined}
                  data-testid={`card-choice-${card.id}`}
                  onClick={() => {
                    if (inputsReady) onPickCard(card.id);
                  }}
                  className={`cartoon-btn ${style.bg} text-left flex flex-col overflow-hidden p-0 transition-transform hover:-translate-y-1 disabled:opacity-75 disabled:hover:translate-y-0`}
                >
                  {/* Rarity Header */}
                  <div
                    className={`${style.headerBg} ${style.headerText} px-3.5 py-2 border-b-[3px] border-[#1A1B1E] flex items-center justify-between gap-2 w-full`}
                  >
                    <span className="font-display text-xs font-bold uppercase tracking-wide">
                      [{idx + 1}] {style.label}
                    </span>
                    <span className="text-xs font-bold tracking-widest opacity-90" aria-hidden="true">
                      {style.stars}
                    </span>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 w-full">
                    <div className="space-y-2.5">
                      {/* Title & Plant Icon */}
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-11 h-11 rounded-xl ${style.medallionBg} border-2 border-[#1A1B1E] shadow-[inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center shrink-0`}
                        >
                          {card.plantFocus !== 'vivero' ? (
                            <PlantIconSvg plant={card.plantFocus} className="w-8 h-8" />
                          ) : (
                            <ViveroCrestSvg />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-[#1A1B1E] leading-tight">
                            {card.name}
                          </h3>
                          <div className="text-xs font-bold text-[#6D28D9] mt-0.5 leading-snug">
                            {card.subtitle}
                          </div>
                        </div>
                      </div>

                      {/* Scannable Stat Chips */}
                      {chips.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map((chip) => (
                            <span
                              key={chip.label}
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-display text-[11px] font-bold leading-tight ${CHIP_STYLES[chip.tone]}`}
                            >
                              {chip.label}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Clear Description */}
                      <div
                        className={`text-xs sm:text-sm font-semibold text-[#1E1B24] leading-relaxed rounded-xl bg-[#FAF6EE] border ${style.ringAccent} px-3 py-2`}
                      >
                        <BotanyRichText text={card.description} interactive={false} />
                      </div>

                      {/* Dedicated Plant Synergy Box (ALWAYS shows which plants synergize; Easy mode explains WHY & HOW!) */}
                      <div
                        data-testid={`card-synergy-${card.id}`}
                        className={`rounded-xl border-2 px-3 py-2 space-y-1 ${
                          hasSynergyPartner
                            ? 'bg-[#DCFCE7] border-[#15803D]'
                            : 'bg-[#F5F3FF] border-[#6D28D9]/35'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 font-display text-[11px] font-extrabold text-[#164E32]">
                            <Link2 className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                            <span>Sinergia: {synergy.pairLabel}</span>
                          </span>
                          {hasSynergyPartner && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#15803D] text-[#FFFFFF] px-1.5 py-0.5 font-display text-[10px] font-bold">
                              <Sparkles className="w-3 h-3" />
                              ¡Con tu mazo!
                            </span>
                          )}
                        </div>

                        {/* Visual partner plant icons */}
                        <div className="flex items-center gap-1.5 pt-0.5">
                          {synergy.plants.map((p) =>
                            p === 'aura' ? (
                              <span
                                key={p}
                                className="inline-flex items-center gap-0.5 rounded-md bg-[#EDE9FE] border border-[#6D28D9]/40 px-1.5 py-0.5 text-[10px] font-display font-bold text-[#5B21B6]"
                              >
                                <SemanticPictogram kind="aura" />
                                Aura
                              </span>
                            ) : p === 'agua' ? (
                              <span
                                key={p}
                                className="inline-flex items-center gap-0.5 rounded-md bg-[#E0F2FE] border border-[#0369A1]/40 px-1.5 py-0.5 text-[10px] font-display font-bold text-[#0369A1]"
                              >
                                <SemanticPictogram kind="water" />
                                Agua pura
                              </span>
                            ) : (
                              <span
                                key={p}
                                className="inline-flex items-center gap-1 rounded-md bg-[#FFFEFA] border border-[#1A151C]/20 px-1.5 py-0.5 text-[10px] font-display font-bold text-[#1A151C] capitalize"
                              >
                                <PlantIconSvg plant={p} className="w-4 h-4 shrink-0" />
                                {p}
                              </span>
                            )
                          )}
                        </div>

                        {/* Easy-mode WHY & HOW coaching */}
                        {isEasy && (
                          <div
                            data-testid={`card-easy-synergy-tip-${card.id}`}
                            className="mt-1 pt-1.5 border-t border-[#1A151C]/12 flex items-start gap-1.5 text-[11px] font-semibold text-[#1E1B24] leading-snug"
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-display text-[#92400E]">Cómo aprovecharlo: </strong>
                              <BotanyRichText text={synergy.easyWhyAndHow} withIcons={false} interactive={false} />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Real Botany Note */}
                    <div className="text-[11px] font-medium text-[#3F3A47] pt-2 border-t border-[#1A151C]/12 leading-relaxed">
                      <span className="font-display font-bold text-[#15803D] mr-1">
                        <SemanticPictogram kind="nature" />
                        Dato real:
                      </span>
                      <BotanyRichText text={card.botanicalNote} interactive={false} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
