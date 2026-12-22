import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, Lightbulb, X } from 'lucide-react';
import { GUIDE_TIPS, GuideTopicId, loadSeenGuides, markGuideSeen } from '../content/guides';
import { BotanyRichText } from './BotanyRichText';

interface SectionGuideBarProps {
  topic: GuideTopicId;
  /** Compact mode renders as a small "?" button that expands cleanly on demand */
  compact?: boolean;
  className?: string;
}

/**
 * Guía contextual breve y no intrusiva para cada pantalla o menú.
 * - Se abre automáticamente la primera vez que el jugador entra a la sección.
 * - Al tocar "Entendido" (o cerrar), se guarda como vista en localStorage y queda solo un discreto botón "?".
 * - Nunca bloquea la pantalla ni roba foco del flujo principal.
 */
export const SectionGuideBar: React.FC<SectionGuideBarProps> = ({
  topic,
  compact = false,
  className = '',
}) => {
  const tip = GUIDE_TIPS[topic];
  const [open, setOpen] = useState<boolean>(() => {
    if (compact) return false;
    return !loadSeenGuides().includes(topic);
  });

  useEffect(() => {
    if (compact) {
      setOpen(false);
    } else {
      setOpen(!loadSeenGuides().includes(topic));
    }
  }, [compact, topic]);

  if (!tip) return null;

  const handleDismiss = () => {
    markGuideSeen(topic);
    setOpen(false);
  };

  if (!open) {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <button
          type="button"
          data-testid={`guide-toggle-${topic}`}
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-label={`Ver guía: ${tip.title}`}
          className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A151C]/25 bg-[#FFFEFA] hover:bg-[#FFF9E6] px-2.5 min-h-[34px] text-[11px] sm:text-xs font-display font-bold text-[#164E32] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
          <span>Guía</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      data-testid={`section-guide-${topic}`}
      aria-label={`Guía rápida: ${tip.title}`}
      className={`rounded-xl border-2 border-[#15803D]/55 bg-[#F0FDF4] px-3 py-2 text-left flex items-start justify-between gap-2.5 shadow-[0_2px_0_rgba(21,128,61,0.18)] ${className}`}
    >
      <div className="flex items-start gap-2 min-w-0">
        <Lightbulb className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 text-[11px] sm:text-xs leading-snug text-[#1E1B24]">
          <span className="font-display font-bold text-[#14532D] mr-1.5">{tip.title}:</span>
          <span className="font-semibold">
            <BotanyRichText text={tip.body} withIcons={false} interactive={false} />
          </span>
          {tip.controlHint && (
            <div className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-[#5E3A87]">
              {tip.controlHint}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        data-testid={`guide-dismiss-${topic}`}
        onClick={handleDismiss}
        aria-label={`Entendido, ocultar guía ${tip.title}`}
        className="inline-flex items-center gap-1 rounded-lg border-2 border-[#15803D] bg-[#FFFFFF] hover:bg-[#DCFCE7] px-2 min-h-[30px] text-[10px] sm:text-[11px] font-display font-bold text-[#14532D] shrink-0 cursor-pointer"
      >
        <Check className="w-3 h-3 shrink-0" />
        <span className="hidden sm:inline">Entendido</span>
      </button>
    </aside>
  );
};

interface MechanicCoachToastProps {
  topic: GuideTopicId | null;
  onDismiss: () => void;
}

/**
 * Píldora flotante NO BLOQUEANTE durante la partida para presentar cada mecánica
 * la primera vez que aparece (nunca pausa el juego ni estorba el centro de la arena).
 */
export const MechanicCoachToast: React.FC<MechanicCoachToastProps> = ({ topic, onDismiss }) => {
  if (!topic) return null;
  const tip = GUIDE_TIPS[topic];
  if (!tip) return null;

  return (
    <div
      data-testid={`mechanic-coach-${topic}`}
      role="status"
      aria-live="polite"
      className="pointer-events-auto max-w-md rounded-xl border-[2.5px] border-[#1A151C] bg-[#FFFEFA]/96 px-3 py-2 shadow-[0_3px_0_#1A151C] flex items-start gap-2 text-left"
    >
      <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-[11px] sm:text-xs leading-snug text-[#1E1B24]">
        <div className="font-display font-bold text-[#164E32]">{tip.title}</div>
        <div className="font-semibold mt-0.5">
          <BotanyRichText text={tip.body} withIcons={false} interactive={false} />
        </div>
        {tip.controlHint && (
          <div className="mt-0.5 text-[10px] font-bold text-[#5E3A87]">{tip.controlHint}</div>
        )}
      </div>
      <button
        type="button"
        tabIndex={-1}
        data-testid="mechanic-coach-close"
        onClick={(e) => {
          e.currentTarget.blur();
          onDismiss();
        }}
        aria-label="Cerrar consejo"
        className="w-7 h-7 rounded-lg border border-[#1A151C]/25 bg-[#FAF4E6] hover:bg-[#EFE6D2] flex items-center justify-center text-[#1A151C] shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
