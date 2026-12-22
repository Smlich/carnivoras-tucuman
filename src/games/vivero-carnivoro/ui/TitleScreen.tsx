import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Trophy,
  Award,
  BookOpen,
  Play,
  PlayCircle,
  Gamepad2,
  Eye,
  Type,
} from 'lucide-react';
import { RunCheckpoint } from '../game/runCheckpoint';
import { TitleEmblemSvg } from './ArtIcons';
import { SectionGuideBar } from './SectionGuideBar';

interface TitleScreenProps {
  playerName: string | null;
  personalBest: number;
  unlockedCount: number;
  totalAchievements: number;
  herbarioCount: number;
  herbarioTotal: number;
  checkpoint: RunCheckpoint | null;
  muted: boolean;
  highContrast: boolean;
  easyReading: boolean;
  gamepadConnected?: boolean;
  onToggleMute: () => void;
  onToggleHighContrast: (v: boolean) => void;
  onToggleEasyReading: (v: boolean) => void;
  onStartSetup: () => void;
  onResumeCheckpoint: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenHerbario: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  personalBest,
  unlockedCount,
  totalAchievements,
  herbarioCount,
  herbarioTotal,
  checkpoint,
  muted,
  highContrast,
  easyReading,
  gamepadConnected = false,
  onToggleMute,
  onToggleHighContrast,
  onToggleEasyReading,
  onStartSetup,
  onResumeCheckpoint,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenHerbario,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (reduced || coarse) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setTilt({ x: nx * 5, y: ny * 3 });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(0.85rem,env(safe-area-inset-left))] pr-[max(0.85rem,env(safe-area-inset-right))] sm:px-6 sm:pt-5 pointer-events-none ${
        gamepadConnected
          ? 'pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-11'
          : 'pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-5'
      }`}
    >
      {/* Top quiet utility bar: single clean brand plaque + sound button */}
      <header
        data-menu-zone="header"
        className="flex items-center justify-between gap-3 w-full max-w-5xl mx-auto"
      >
        <div className="pointer-events-auto hud-plaque-dark px-3.5 py-1.5 text-xs sm:text-sm font-display font-bold text-[#FFFDF5] whitespace-nowrap truncate max-w-[68%]">
          Carnívoras Tucumán
          {playerName ? ` · ${playerName}` : ''}
        </div>

        <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
          {gamepadConnected && (
            <span
              data-testid="title-gamepad-badge"
              className="inline-flex items-center gap-1.5 hud-plaque-dark px-2.5 h-11 text-xs font-display font-bold text-[#86EFAC]"
            >
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Mando listo</span>
            </span>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="cartoon-btn w-11 h-11 flex items-center justify-center bg-[#FFFEFA] text-[#1A151C]"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Open upper-sky hero emblem leaving the animated Tucumán greenhouse bench visible */}
      <div className="flex flex-col items-center justify-center w-full max-w-[340px] sm:max-w-[520px] md:max-w-[580px] mx-auto my-auto pt-1 pb-2">
        <div
          className="w-full px-1 transition-transform duration-200 ease-out"
          style={{ transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)` }}
        >
          <div className="animate-float-slow">
            <TitleEmblemSvg className="w-full h-auto drop-shadow-[0_10px_18px_rgba(20,14,26,0.3)]" />
          </div>
        </div>
      </div>

      {/* Mobile-first Thumb-Zone Menu Deck: ultra-legible luminous paper card with clear hierarchy */}
      <section
        aria-label="Menú principal"
        data-menu-zone="body"
        className="pointer-events-auto w-full max-w-md sm:max-w-lg mx-auto cartoon-panel p-3 sm:p-4"
      >
        {/* Tier 1: Primary Play CTA (+ Continue when checkpoint exists) */}
        <div className={checkpoint ? 'grid grid-cols-1 sm:grid-cols-2 gap-2' : 'flex flex-col'}>
          <button
            type="button"
            data-start="true"
            onClick={onStartSetup}
            className="cartoon-btn title-cta-primary w-full px-5 py-3 min-h-[54px] text-lg sm:text-xl bg-gradient-to-b from-[#82E87F] via-[#55C258] to-[#34963A] hover:from-[#92F08E] hover:to-[#3EA645] text-[#0E2414] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="relative z-10 w-5 h-5 fill-[#0E2414] stroke-[#0E2414] shrink-0" />
            <span className="relative z-10">¡Jugar Ahora!</span>
          </button>

          {checkpoint && (
            <button
              type="button"
              onClick={onResumeCheckpoint}
              className="cartoon-btn w-full px-4 py-3 min-h-[54px] text-sm sm:text-base bg-gradient-to-b from-[#FFF2A6] via-[#FFE066] to-[#E5B432] hover:from-[#FFF7C2] hover:to-[#ECBF42] text-[#1A151C] flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <PlayCircle className="w-5 h-5 text-[#164E32] shrink-0" />
              <span>Continuar · Ol. {checkpoint.wave}</span>
            </button>
          )}
        </div>

        {/* Tier 2: Crisp 3-column secondary actions */}
        <nav
          aria-label="Secciones del vivero"
          className="mt-2.5 grid grid-cols-3 gap-2"
        >
          <button
            type="button"
            onClick={onOpenHerbario}
            className="cartoon-btn px-2 py-2 min-h-[48px] bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#15803D] shrink-0" />
            <span className="text-xs sm:text-sm font-bold leading-none">Herbario</span>
            <span className="font-mono-num text-[10px] sm:text-xs font-bold text-[#15803D] leading-none">
              {herbarioCount}/{herbarioTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="cartoon-btn px-2 py-2 min-h-[48px] bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#B45309] shrink-0" />
            <span className="text-xs sm:text-sm font-bold leading-none">Ranking</span>
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="cartoon-btn px-2 py-2 min-h-[48px] bg-[#FFFEFA] hover:bg-[#FAF4E6] text-[#1A151C] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap"
          >
            <Award className="w-4 h-4 text-[#6D28D9] shrink-0" />
            <span className="text-xs sm:text-sm font-bold leading-none">Logros</span>
            <span className="font-mono-num text-[10px] sm:text-xs font-bold text-[#6D28D9] leading-none">
              {unlockedCount}/{totalAchievements}
            </span>
          </button>
        </nav>

        {/* Tier 3: Quiet accessibility & record strip (mobile-first legible without clutter) */}
        <div className="mt-2.5 pt-2 border-t border-[#1A151C]/12 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="title-easy-reading-btn"
              aria-pressed={easyReading}
              onClick={() => onToggleEasyReading(!easyReading)}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border-2 font-bold transition-colors cursor-pointer ${
                easyReading
                  ? 'bg-[#E0F2FE] border-[#0369A1] text-[#0369A1]'
                  : 'bg-[#FFFEFA] border-[#1A151C]/20 text-[#3F3A47] hover:bg-[#FAF4E6]'
              }`}
            >
              <Type className="w-3.5 h-3.5 shrink-0" />
              <span>Lectura fácil</span>
            </button>

            <button
              type="button"
              data-testid="title-colorblind-btn"
              aria-pressed={highContrast}
              onClick={() => onToggleHighContrast(!highContrast)}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border-2 font-bold transition-colors cursor-pointer ${
                highContrast
                  ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                  : 'bg-[#FFFEFA] border-[#1A151C]/20 text-[#3F3A47] hover:bg-[#FAF4E6]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Daltonismo</span>
            </button>
          </div>

          <span className="font-mono-num font-bold text-[#524A5C] whitespace-nowrap">
            {personalBest > 0 ? `Récord: ${personalBest.toLocaleString('es-AR')} pts` : '20 oleadas · 4 estaciones'}
          </span>
        </div>

        <SectionGuideBar topic="section_title" compact className="mt-2 w-full" />
      </section>
    </div>
  );
};
