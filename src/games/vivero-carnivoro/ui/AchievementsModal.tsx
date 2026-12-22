import React, { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, Lock, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../content/achievements';
import { SectionGuideBar } from './SectionGuideBar';

interface AchievementsModalProps {
  unlockedIds: string[];
  onClose: () => void;
}

type FilterTab = 'all' | 'unlocked' | 'locked';

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ unlockedIds, onClose }) => {
  const [filter, setFilter] = useState<FilterTab>('all');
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

  const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedIds.includes(a.id)).length;
  const pct = Math.round((unlockedCount / Math.max(1, ACHIEVEMENTS.length)) * 100);

  const visible = ACHIEVEMENTS.filter((ach) => {
    const done = unlockedIds.includes(ach.id);
    if (filter === 'unlocked') return done;
    if (filter === 'locked') return !done;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#1A1B1E]/75 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-heading"
    >
      <div className="cartoon-panel w-full max-w-2xl p-5 sm:p-6 my-auto max-h-[90dvh] flex flex-col">
        <header
          data-menu-zone="header"
          className="flex items-center justify-between gap-3 border-b-2 border-[#1A1B1E]/15 pb-3 shrink-0"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-[#D97706] shrink-0" />
              <h2 id="ach-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#164E32] truncate">
                Logros del Vivero
              </h2>
            </div>
            <div className="mt-1.5 flex items-center gap-2.5">
              <div className="flex-1 max-w-[200px] h-2.5 rounded-full bg-[#EFE6D2] border border-[#1A151C]/30 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2B7A4B] to-[#65C466] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#4A2545] font-mono-num">
                {unlockedCount}/{ACHIEVEMENTS.length} ({pct}%)
              </span>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar logros"
            className="cartoon-btn w-11 h-11 flex items-center justify-center bg-[#F2E4C4] text-[#1A1B1E] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div data-menu-zone="body" className="mt-3 space-y-2.5 flex-1 flex flex-col min-h-0">
          <div className="grid grid-cols-3 gap-1.5 shrink-0" role="tablist" aria-label="Filtrar logros">
            {(
              [
                ['all', `Todos (${ACHIEVEMENTS.length})`],
                ['unlocked', `Logrados (${unlockedCount})`],
                ['locked', `Pendientes (${ACHIEVEMENTS.length - unlockedCount})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                data-gamepad-default={id === 'all' ? 'true' : undefined}
                data-testid={`achievements-filter-${id}`}
                onClick={() => setFilter(id)}
                className={`cartoon-btn min-h-[40px] py-1.5 px-2 text-xs font-bold ${
                  filter === id ? 'bg-[#FFE066] text-[#1A151C]' : 'bg-[#FFFEFA] text-[#4A2545]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <SectionGuideBar topic="section_achievements" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1 flex-1">
            {visible.length === 0 ? (
              <div className="col-span-full text-center py-8 text-sm font-bold text-[#524A5C]">
                {filter === 'unlocked'
                  ? 'Todavía no desbloqueaste logros. ¡Jugá tu primera partida para empezar!'
                  : '¡Completaste todos los logros del Vivero! Sos una leyenda botánica.'}
              </div>
            ) : (
              visible.map((ach) => {
                const done = unlockedIds.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    data-testid={`achievement-card-${ach.id}`}
                    className={`rounded-xl border-2 border-[#1A1B1E] p-3 flex items-start gap-2.5 ${
                      done ? 'bg-[#DCFCE7]' : 'bg-[#FFFDF7] opacity-80'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#164E32]" aria-hidden="true" />
                      ) : (
                        <Lock className="w-5 h-5 text-[#71717A]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#1A1B1E] leading-snug">
                        {ach.title}
                      </div>
                      <p className="text-xs font-medium text-[#3F3F46] mt-0.5 leading-snug">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
