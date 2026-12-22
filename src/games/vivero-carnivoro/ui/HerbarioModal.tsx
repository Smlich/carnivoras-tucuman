import React, { useEffect, useRef, useState } from 'react';
import { X, BookOpen, Lock, Sparkles, ShieldCheck, Sun, Droplets, Snowflake, Sprout, Flame, MapPin } from 'lucide-react';
import { BOTANY_MYTHS } from '../content/botany';
import { HERBARIO_ENTRIES } from '../content/herbario';
import { SCENARIOS } from '../content/scenarios';
import { PlantIconSvg } from './ArtIcons';
import { BotanyColorLegend, BotanyRichText, SemanticPictogram } from './BotanyRichText';
import { SectionGuideBar } from './SectionGuideBar';

interface HerbarioModalProps {
  unlockedIds: string[];
  onClose: () => void;
}

type HerbarioTab = 'planta' | 'mitos' | 'minijefe' | 'jefe' | 'escenarios';

export const HerbarioModal: React.FC<HerbarioModalProps> = ({ unlockedIds, onClose }) => {
  const [tab, setTab] = useState<HerbarioTab>('planta');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = HERBARIO_ENTRIES.filter((entry) => entry.group === tab);
  const totalUnlocked = HERBARIO_ENTRIES.filter((e) => unlockedIds.includes(e.id)).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-[#120D14]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="herbario-heading"
    >
      <div className="cartoon-panel w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden">
        <header
          data-menu-zone="header"
          className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b-[3px] border-[#1A1B1E] bg-[#2B7A4B] text-[#FDF6E3] shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-6 h-6 text-[#FFE066] shrink-0" />
            <div className="min-w-0">
              <h2 id="herbario-heading" className="font-display text-lg sm:text-xl font-bold leading-tight truncate">
                Herbario de Carnívoras Tucumán
              </h2>
              <div className="text-xs font-semibold text-[#DCFCE7]">
                {totalUnlocked}/{HERBARIO_ENTRIES.length} fichas · {BOTANY_MYTHS.length} mitos · {SCENARIOS.length} ambientes
              </div>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar herbario"
            className="cartoon-btn w-11 h-11 flex items-center justify-center bg-[#FDF6E3] text-[#1A1B1E] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Section Tabs + Color Code Legend */}
        <div
          data-menu-zone="body"
          className="px-4 sm:px-5 pt-3.5 pb-2.5 bg-[#FAF4E6] border-b border-[#1A151C]/10 space-y-2.5 shrink-0"
        >
          <div
            className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
            role="tablist"
            aria-label="Secciones del herbario"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'planta'}
              data-gamepad-default="true"
              data-testid="herbario-tab-planta"
              onClick={() => setTab('planta')}
              className={`cartoon-btn min-h-[42px] py-1.5 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                tab === 'planta' ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              Plantas (5)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mitos'}
              data-testid="herbario-tab-mitos"
              onClick={() => setTab('mitos')}
              className={`cartoon-btn min-h-[42px] py-1.5 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                tab === 'mitos' ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Mitos ({BOTANY_MYTHS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'minijefe'}
              data-testid="herbario-tab-minijefe"
              onClick={() => setTab('minijefe')}
              className={`cartoon-btn min-h-[42px] py-1.5 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                tab === 'minijefe' ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              Mini-Jefes (4)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'jefe'}
              data-testid="herbario-tab-jefe"
              onClick={() => setTab('jefe')}
              className={`cartoon-btn min-h-[42px] py-1.5 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                tab === 'jefe' ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
              }`}
            >
              Jefes (4)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'escenarios'}
              data-testid="herbario-tab-escenarios"
              onClick={() => setTab('escenarios')}
              className={`col-span-2 sm:col-span-1 cartoon-btn min-h-[42px] py-1.5 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                tab === 'escenarios' ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              Ambientes ({SCENARIOS.length})
            </button>
          </div>
          <BotanyColorLegend />
          <SectionGuideBar topic="section_herbario" />
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 gap-3 bg-[#FAF4E6] flex-1">
          {tab === 'mitos' ? (
            BOTANY_MYTHS.map((item) => (
              <article
                key={item.id}
                data-testid={`botany-myth-${item.id}`}
                className="rounded-2xl border-2 border-[#1A151C] p-4 bg-[#FFFEFA] flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#1A151C] leading-snug">
                    <BotanyRichText text={item.myth} withIcons={false} />
                  </h3>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-display font-extrabold text-[#B91C1C]">
                    <SemanticPictogram kind="danger" className="w-3.5 h-3.5" />
                    {item.verdict}
                  </span>
                </div>
                <div className="rounded-xl bg-[#F4FBF6] border border-[#15803D]/25 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#241F2B] leading-relaxed">
                  <span className="font-display font-bold text-[#15803D] mr-1">
                    <SemanticPictogram kind="nature" />
                    Ciencia real:
                  </span>
                  <BotanyRichText text={item.science} />
                </div>
              </article>
            ))
          ) : tab === 'escenarios' ? (
            SCENARIOS.map((sc) => (
              <article
                key={sc.id}
                data-testid={`herbario-scenario-${sc.id}`}
                className="rounded-2xl border-2 border-[#1A151C] p-4 bg-[#FFFEFA] flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#1A151C]">{sc.name}</h3>
                    <div className="text-xs font-semibold text-[#5E3A87]">{sc.tagline}</div>
                  </div>
                  <span
                    className="text-[11px] font-display font-extrabold px-2 py-0.5 rounded-md border border-[#1A151C]/25 bg-[#FAF4E6]"
                    style={{ color: sc.accentColor }}
                  >
                    {sc.badge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#241F2B] leading-relaxed">
                  <BotanyRichText text={sc.mechanicSummary} />
                </p>
                <div className="rounded-xl bg-[#F4FBF6] border border-[#15803D]/25 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#241F2B] leading-relaxed">
                  <span className="font-display font-bold text-[#15803D] mr-1">
                    <SemanticPictogram kind="nature" />
                    Botánica real:
                  </span>
                  <BotanyRichText text={sc.botanicalNote} />
                </div>
              </article>
            ))
          ) : (
            filtered.map((entry) => {
              const unlocked = unlockedIds.includes(entry.id);
              const isMini = entry.group === 'minijefe';
              return (
                <div
                  key={entry.id}
                  data-testid={`herbario-entry-${entry.id}`}
                  className={`rounded-2xl border-2 border-[#1A151C] p-4 flex flex-col gap-2.5 ${
                    unlocked ? 'bg-[#FFFEFA]' : 'bg-[#EFE8D8]/85 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {entry.plantIcon ? (
                        <PlantIconSvg plant={entry.plantIcon} className="w-9 h-9 shrink-0" />
                      ) : (
                        <div
                          className={`w-9 h-9 rounded-full border-2 border-[#1A151C] text-[#FFE066] font-display font-bold flex items-center justify-center text-sm shrink-0 ${
                            isMini ? 'bg-[#B45309]' : 'bg-[#5E3A87]'
                          }`}
                        >
                          {isMini ? '★' : '!'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#1A151C] leading-tight">
                          {unlocked ? entry.title : 'Ficha sin descubrir'}
                        </h3>
                        <div className="text-xs font-bold italic text-[#5E3A87]">
                          {entry.scientificOrSeason}
                        </div>
                      </div>
                    </div>
                    {!unlocked && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#524A5C] shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        Bloqueada
                      </span>
                    )}
                  </div>

                  {unlocked ? (
                    <>
                      {/* Scannable 4-chip real care card for every plant */}
                      {entry.careStats && (
                        <div
                          data-testid={`herbario-carestats-${entry.id}`}
                          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]"
                        >
                          <div className="rounded-lg border border-[#D97706]/35 bg-[#FFFBEB] px-2 py-1.5 font-bold text-[#78350F] flex items-center gap-1.5">
                            <Sun className="w-3.5 h-3.5 shrink-0 text-[#D97706]" />
                            <span className="leading-tight">{entry.careStats.light}</span>
                          </div>
                          <div className="rounded-lg border border-[#0369A1]/35 bg-[#EFF6FF] px-2 py-1.5 font-bold text-[#0C4A6E] flex items-center gap-1.5">
                            <Droplets className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" />
                            <span className="leading-tight">{entry.careStats.water}</span>
                          </div>
                          <div className="rounded-lg border border-[#0E7490]/35 bg-[#ECFEFF] px-2 py-1.5 font-bold text-[#155E75] flex items-center gap-1.5">
                            <Snowflake className="w-3.5 h-3.5 shrink-0 text-[#0891B2]" />
                            <span className="leading-tight">{entry.careStats.dormancy}</span>
                          </div>
                          <div className="rounded-lg border border-[#15803D]/35 bg-[#F0FDF4] px-2 py-1.5 font-bold text-[#14532D] flex items-center gap-1.5">
                            <Sprout className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                            <span className="leading-tight">Cuidado: {entry.careStats.careLevel}</span>
                          </div>
                        </div>
                      )}

                      <p className="text-xs sm:text-sm font-medium text-[#241F2B] leading-relaxed">
                        <BotanyRichText text={entry.summary} />
                      </p>
                      <div className="rounded-xl bg-[#F4FBF6] border border-[#15803D]/25 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#241F2B] leading-relaxed">
                        <span className="font-display font-bold text-[#15803D] mr-1">
                          <SemanticPictogram kind="sun" />
                          {entry.group === 'planta' ? 'Cuidado real en Tucumán:' : 'Estrategia en el vivero:'}
                        </span>
                        <BotanyRichText text={entry.careTip} />
                      </div>
                    </>
                  ) : (
                    <p className="text-xs font-semibold text-[#524A5C]">
                      Cómo desbloquear: {entry.unlockHint}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
