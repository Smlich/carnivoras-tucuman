import React from 'react';

/**
 * Semantic Botanical Rich-Text Engine ("Lenguaje RPG Escolar")
 * Turns verified Spanish botanical & gameplay copy into scannable, color-coded
 * phrases paired with crisp inline vector pictograms (never relying on color alone).
 *
 * Pure tokenizer `tokenizeBotanyText` is decoupled from React so it can be unit-tested
 * in Node and guarantees 100% exact character preservation with zero text loss.
 */

export type BotanySemanticKind =
  | 'plain'
  | 'water'
  | 'danger'
  | 'sun'
  | 'nature'
  | 'mucilage'
  | 'aura'
  | 'winter'
  | 'stat';

export interface RichTextSegment {
  text: string;
  kind: BotanySemanticKind;
  showIcon: boolean;
}

interface SemanticRule {
  kind: Exclude<BotanySemanticKind, 'plain'>;
  pattern: string;
}

// Ordered from most specific multi-word phrases to shorter single-word keywords.
// Every keyword maps to a consistent botanical/gameplay color + pictogram.
const SEMANTIC_RULES: SemanticRule[] = [
  // Danger / Tap water / Myths / Penalties (Red)
  { kind: 'danger', pattern: 'agua de canilla' },
  { kind: 'danger', pattern: 'sales minerales' },
  { kind: 'danger', pattern: 'minerales acumulados' },
  { kind: 'danger', pattern: 'nunca alimentarlas con carne' },
  { kind: 'danger', pattern: 'sin abono ni fertilizantes' },
  { kind: 'danger', pattern: 'sin abono' },
  { kind: 'danger', pattern: 'ennegrecerse' },
  { kind: 'danger', pattern: 'ennegrece' },
  { kind: 'danger', pattern: 'cierre en vacío' },
  { kind: 'danger', pattern: 'cerrar en vacío' },
  { kind: 'danger', pattern: 'en vacío' },
  { kind: 'danger', pattern: 'daño' },
  { kind: 'danger', pattern: 'tóxic[oa]s?' },
  { kind: 'danger', pattern: 'queman las raíces' },
  { kind: 'danger', pattern: 'carne picada' },
  { kind: 'danger', pattern: 'fertilizantes?' },
  { kind: 'danger', pattern: 'abono' },

  // Pure Water / Rain / Distilled / Hydration (Azure Blue)
  { kind: 'water', pattern: 'agua destilada' },
  { kind: 'water', pattern: 'agua de lluvia' },
  { kind: 'water', pattern: 'agua pura' },
  { kind: 'water', pattern: 'bandeja con agua' },
  { kind: 'water', pattern: 'riego por bandeja' },
  { kind: 'water', pattern: 'humedad ambiental' },
  { kind: 'water', pattern: 'humedad' },
  { kind: 'water', pattern: 'lluvia' },
  { kind: 'water', pattern: 'destilada' },
  { kind: 'water', pattern: '\\+?\\d+%?\\s*de\\s*agua' },
  { kind: 'water', pattern: '\\+\\d+%?\\s*agua' },

  // Sun / Photosynthesis / Nectar / Energy / Gold (Warm Amber)
  { kind: 'sun', pattern: 'pulso de fotosíntesis' },
  { kind: 'sun', pattern: 'néctar señuelo' },
  { kind: 'sun', pattern: 'néctar extrafloral' },
  { kind: 'sun', pattern: 'fotosíntesis' },
  { kind: 'sun', pattern: 'luz solar' },
  { kind: 'sun', pattern: 'mucho sol' },
  { kind: 'sun', pattern: 'sol directo' },
  { kind: 'sun', pattern: 'néctar' },
  { kind: 'sun', pattern: 'sol' },

  // Mucilage / Sticky / Slow / Drosera / Pinguicula (Berry Rose)
  { kind: 'mucilage', pattern: 'gotas de mucílago' },
  { kind: 'mucilage', pattern: 'hojas pegajosas' },
  { kind: 'mucilage', pattern: 'tentáculos' },
  { kind: 'mucilage', pattern: 'mucílago' },
  { kind: 'mucilage', pattern: 'pegajos[oa]s?' },
  { kind: 'mucilage', pattern: 'mosquitos de la tierra' },
  { kind: 'mucilage', pattern: 'sciáridos' },
  { kind: 'mucilage', pattern: 'drosera' },
  { kind: 'mucilage', pattern: 'pinguicula' },

  // Aura / Synergy / Combo / Pitchers / Traps (Royal Violet)
  { kind: 'aura', pattern: 'modo neo-penthes' },
  { kind: 'aura', pattern: 'combo ecosistema' },
  { kind: 'aura', pattern: 'pelos sensores' },
  { kind: 'aura', pattern: 'jarros? colgantes?' },
  { kind: 'aura', pattern: 'jarros? verticales?' },
  { kind: 'aura', pattern: 'líquido digestivo' },
  { kind: 'aura', pattern: 'sinergias?' },
  { kind: 'aura', pattern: 'sarracenia' },
  { kind: 'aura', pattern: 'nepenthes' },
  { kind: 'aura', pattern: 'aura' },
  { kind: 'aura', pattern: 'combos?' },

  // Winter / Dormancy / Climate (Deep Teal)
  { kind: 'winter', pattern: 'latencia invernal' },
  { kind: 'winter', pattern: 'latencia' },
  { kind: 'winter', pattern: 'invierno' },
  { kind: 'winter', pattern: 'viento zonda' },
  { kind: 'winter', pattern: 'clima subtropical' },

  // Nature / Venus / Botany / Healing / Hearts (Botanical Emerald)
  { kind: 'nature', pattern: 'venus atrapamoscas' },
  { kind: 'nature', pattern: 'dionaea muscipula' },
  { kind: 'nature', pattern: 'dionaea' },
  { kind: 'nature', pattern: 'venus' },
  { kind: 'nature', pattern: 'coraz(?:ón|ones)' },
  { kind: 'nature', pattern: 'trampas?' },
  { kind: 'nature', pattern: 'digerir|digiere|digestión' },
  { kind: 'nature', pattern: 'turba rubia|musgo sphagnum|perlita' },

  // Key scientific & gameplay numbers (Tabular Stat Highlight)
  { kind: 'stat', pattern: '20\\s*a\\s*30\\s*segundos' },
  { kind: 'stat', pattern: '5\\s*a\\s*12\\s*días' },
  { kind: 'stat', pattern: '3\\s*a\\s*5\\s*(?:veces|cierres)' },
  { kind: 'stat', pattern: '2\\s*toques' },
  { kind: 'stat', pattern: '[+\\-]\\d+(?:[.,]\\d+)?%?(?:\\s*(?:pts|seg|s|cierres?|coraz(?:ón|ones)))?' },
  { kind: 'stat', pattern: '\\d+(?:[.,]\\d+)?%' },
  { kind: 'stat', pattern: 'x\\d+(?:[.,]\\d+)?(?:\\s*pts)?' },
  { kind: 'stat', pattern: '\\d+\\s*°C' },
];

const COMBINED_REGEX = new RegExp(
  SEMANTIC_RULES.map((r, i) => `(?<g${i}>${r.pattern})`).join('|'),
  'giu'
);

// Helper to verify word boundaries cleanly with Spanish accented characters
const WORD_CHAR_RE = /[\p{L}\p{N}_]/u;

function hasCleanBoundaries(source: string, start: number, end: number): boolean {
  const firstChar = source[start] ?? '';
  const lastChar = source[end - 1] ?? '';
  const before = start > 0 ? source[start - 1] : '';
  const after = end < source.length ? source[end] : '';

  if (WORD_CHAR_RE.test(firstChar) && before && WORD_CHAR_RE.test(before)) {
    return false;
  }
  if (WORD_CHAR_RE.test(lastChar) && after && WORD_CHAR_RE.test(after)) {
    return false;
  }
  return true;
}

/**
 * Splits any botanical/gameplay sentence into color-coded semantic tokens.
 * Only displays an inline pictogram on the FIRST occurrence of each semantic kind
 * within a sentence so copy stays clean, readable, and never visually noisy.
 */
export function tokenizeBotanyText(input: string): RichTextSegment[] {
  if (!input) return [];

  const segments: RichTextSegment[] = [];
  const seenIconKinds = new Set<BotanySemanticKind>();
  let cursor = 0;

  COMBINED_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = COMBINED_REGEX.exec(input)) !== null) {
    const start = match.index;
    const text = match[0];
    const end = start + text.length;

    if (!hasCleanBoundaries(input, start, end)) {
      continue;
    }

    let matchedKind: Exclude<BotanySemanticKind, 'plain'> = 'stat';
    if (match.groups) {
      for (let i = 0; i < SEMANTIC_RULES.length; i++) {
        if (match.groups[`g${i}`] !== undefined) {
          matchedKind = SEMANTIC_RULES[i].kind;
          break;
        }
      }
    }

    if (start > cursor) {
      segments.push({
        text: input.slice(cursor, start),
        kind: 'plain',
        showIcon: false,
      });
    }

    const shouldShowIcon = matchedKind !== 'stat' && !seenIconKinds.has(matchedKind);
    if (shouldShowIcon) {
      seenIconKinds.add(matchedKind);
    }

    segments.push({
      text,
      kind: matchedKind,
      showIcon: shouldShowIcon,
    });

    cursor = end;
  }

  if (cursor < input.length) {
    segments.push({
      text: input.slice(cursor),
      kind: 'plain',
      showIcon: false,
    });
  }

  return segments;
}

export const SEMANTIC_STYLE_MAP: Record<
  Exclude<BotanySemanticKind, 'plain'>,
  { label: string; textClass: string; underlineClass: string }
> = {
  water: {
    label: 'Agua pura',
    textClass: 'text-[#0369A1] font-extrabold',
    underlineClass: 'decoration-[#38BDF8]/70',
  },
  danger: {
    label: 'Peligro / Mito',
    textClass: 'text-[#B91C1C] font-extrabold',
    underlineClass: 'decoration-[#F87171]/70',
  },
  sun: {
    label: 'Sol y Néctar',
    textClass: 'text-[#B45309] font-extrabold',
    underlineClass: 'decoration-[#F59E0B]/70',
  },
  nature: {
    label: 'Planta y Vida',
    textClass: 'text-[#15803D] font-extrabold',
    underlineClass: 'decoration-[#4ADE80]/75',
  },
  mucilage: {
    label: 'Mucílago',
    textClass: 'text-[#BE185D] font-extrabold',
    underlineClass: 'decoration-[#F472B6]/70',
  },
  aura: {
    label: 'Trampa y Aura',
    textClass: 'text-[#6D28D9] font-extrabold',
    underlineClass: 'decoration-[#A78BFA]/70',
  },
  winter: {
    label: 'Clima y Latencia',
    textClass: 'text-[#0F766E] font-extrabold',
    underlineClass: 'decoration-[#2DD4BF]/70',
  },
  stat: {
    label: 'Dato clave',
    textClass: 'font-mono-num font-extrabold text-[#1E1B24] bg-[#F3E9D2] px-1 rounded',
    underlineClass: '',
  },
};

export const SemanticPictogram: React.FC<{
  kind: Exclude<BotanySemanticKind, 'plain' | 'stat'>;
  className?: string;
}> = ({ kind, className = 'inline-block w-3.5 h-3.5 mr-0.5 align-[-2px] shrink-0' }) => {
  switch (kind) {
    case 'water':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <path
            d="M8 1.5C8 1.5 3 7.2 3 10.4A5 5 0 0 0 13 10.4C13 7.2 8 1.5 8 1.5Z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="6.6" cy="9.8" r="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 'danger':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <path
            d="M8 1.8L14.4 13.4H1.6L8 1.8Z"
            fill="#FEE2E2"
            stroke="#B91C1C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M8 5.8V9.4" stroke="#B91C1C" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="11.5" r="0.95" fill="#B91C1C" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="3.4" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />
          <path
            d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6"
            stroke="#B45309"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'nature':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <path
            d="M3 12.5C3 6.8 7.5 3 13.2 2.8C13 8.5 9.2 13 3.5 13Z"
            fill="#86EFAC"
            stroke="#15803D"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M3.2 12.8L9.6 6.4" stroke="#15803D" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'mucilage':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <circle cx="8" cy="6.4" r="4.2" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.4" />
          <path d="M8 10.6V14.2" stroke="#BE185D" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="6.7" cy="5.2" r="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 'aura':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <path
            d="M8 1.4L9.8 6.2L14.6 8L9.8 9.8L8 14.6L6.2 9.8L1.4 8L6.2 6.2L8 1.4Z"
            fill="#DDD6FE"
            stroke="#6D28D9"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'winter':
      return (
        <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
          <path
            d="M8 1.8V14.2M2.5 5L13.5 11M13.5 5L2.5 11"
            stroke="#0F766E"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="8" cy="8" r="2.1" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.2" />
        </svg>
      );
  }
};

interface BotanyGlossaryEntry {
  match: RegExp;
  title: string;
  summary: string;
}

const BOTANY_GLOSSARY: BotanyGlossaryEntry[] = [
  {
    match: /agua\s+de\s+canilla|canilla|sales?\s+minerales?|minerales/i,
    title: 'Agua de canilla y sales minerales',
    summary: 'El agua común trae cal y sales que se acumulan en el sustrato y queman las raíces sensibles.',
  },
  {
    match: /agua\s+(?:destilada|de\s+lluvia|pura|blanda)|destilada|lluvia|ósmosis|humedad/i,
    title: 'Agua pura (destilada o lluvia)',
    summary: 'Sin minerales ni sales (< 50 ppm): es la única agua segura para regar cualquier planta carnívora.',
  },
  {
    match: /abono|fertilizante/i,
    title: 'Sin abono ni fertilizantes',
    summary: 'Evolucionaron en suelos pobres en nutrientes; el abono les quema las raíces.',
  },
  {
    match: /carne|jamón|queso/i,
    title: 'Nunca alimentar con carne',
    summary: 'La grasa y la sal pudren la trampa. Solo digieren insectos chicos vivos o recién cazados.',
  },
  {
    match: /pelos?\s+sensores?|cerrar\s+en\s+vacío|cierres?\s+en\s+vacío/i,
    title: 'Pelos sensores de la Venus',
    summary: 'Necesitan 2 toques en 20 a 30 segundos para cerrarse; cerrar en vacío les gasta energía.',
  },
  {
    match: /venus|dionaea/i,
    title: 'Venus atrapamoscas (Dionaea muscipula)',
    summary: 'Cada trampa cierra de 3 a 5 veces antes de ennegrecerse, digiere en 5 a 12 días y hace latencia invernal.',
  },
  {
    match: /mucílago|drosera|tentáculos?|pegajos/i,
    title: 'Drosera y mucílago pegajoso',
    summary: 'Sus tentáculos producen gotas brillantes de mucílago que atrapan al insecto y se curvan sobre él.',
  },
  {
    match: /pinguicula|sciáridos?|mosquitos?\s+de\s+la\s+tierra/i,
    title: 'Pinguicula (grasilla)',
    summary: 'Hojas suaves y pegajosas, súper efectivas contra los mosquitos chicos del sustrato (sciáridos).',
  },
  {
    match: /sarracenia|jarros?\s+verticales?/i,
    title: 'Sarracenia (jarros de Norteamérica)',
    summary: 'Jarros verticales que atraen con néctar y hacen caer insectos adentro. Ama el sol y hace latencia invernal.',
  },
  {
    match: /nepenthes|jarros?\s+colgantes?|líquido\s+digestivo/i,
    title: 'Nepenthes (tropical)',
    summary: 'Jarros colgantes con líquido digestivo en el fondo. No tiene latencia invernal y le encanta la humedad.',
  },
  {
    match: /latencia|invierno/i,
    title: 'Latencia invernal',
    summary: 'Descanso natural de Venus y Sarracenia en invierno: bajan el ritmo para volver con más fuerza en primavera.',
  },
  {
    match: /fotosíntesis|sol|luz/i,
    title: 'Sol y fotosíntesis',
    summary: 'Su energía principal viene de la luz del sol; los insectos solo funcionan como suplemento mineral.',
  },
  {
    match: /néctar/i,
    title: 'Néctar extrafloral',
    summary: 'Glándulas reales en los bordes de trampas y jarros que segregan néctar dulce para atraer insectos.',
  },
  {
    match: /turba|sphagnum|perlita/i,
    title: 'Sustrato ácido y pobre',
    summary: 'Turba rubia o musgo sphagnum sin fertilizantes: retiene humedad pura sin aportar sales dañinas.',
  },
];

const KIND_FALLBACK_TOOLTIP: Record<
  Exclude<BotanySemanticKind, 'plain' | 'stat'>,
  { title: string; summary: string }
> = {
  water: {
    title: 'Agua pura y humedad',
    summary: 'Regá siempre con agua de lluvia, destilada o de ósmosis para cuidar las raíces.',
  },
  danger: {
    title: '¡Cuidado botánico!',
    summary: 'Evitá agua de canilla, abono, carne humana y cierres en vacío.',
  },
  sun: {
    title: 'Energía solar y néctar',
    summary: 'Mucha luz potencia la fotosíntesis y el néctar que atrae a las presas.',
  },
  nature: {
    title: 'Botánica viva',
    summary: 'Cada especie carnívora evolucionó un mecanismo propio para conseguir nutrientes.',
  },
  mucilage: {
    title: 'Trampa adhesiva',
    summary: 'Gotas de mucílago pegajoso que inmovilizan insectos chicos sin gastar cierre rápido.',
  },
  aura: {
    title: 'Trampas de caída y combos',
    summary: 'Combinar distintas especies carnívoras multiplica puntos, agua y carga de Aura.',
  },
  winter: {
    title: 'Clima y estaciones',
    summary: 'Tucumán alterna veranos muy calurosos y húmedos con inviernos templados y secos.',
  },
};

export function lookupBotanyTooltip(
  term: string,
  kind: Exclude<BotanySemanticKind, 'plain' | 'stat'>
): { title: string; summary: string } {
  for (const entry of BOTANY_GLOSSARY) {
    if (entry.match.test(term)) {
      return { title: entry.title, summary: entry.summary };
    }
  }
  return KIND_FALLBACK_TOOLTIP[kind];
}

interface BotanyRichTextProps {
  text: string;
  className?: string;
  /** When false, hides inline pictograms while keeping semantic colors (e.g. ultra-tight spaces) */
  withIcons?: boolean;
  /** When true (default), tapping/clicking a highlighted keyword opens a verified 1-line mini-ficha. Set false inside <button> cards. */
  interactive?: boolean;
}

export const BotanyRichText: React.FC<BotanyRichTextProps> = React.memo(
  ({ text, className, withIcons = true, interactive = true }) => {
    const [activeTip, setActiveTip] = React.useState<{
      index: number;
      title: string;
      summary: string;
      kind: Exclude<BotanySemanticKind, 'plain' | 'stat'>;
    } | null>(null);

    React.useEffect(() => {
      if (!activeTip) return;
      const close = () => setActiveTip(null);
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Escape') setActiveTip(null);
      };
      window.addEventListener('pointerdown', close);
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('pointerdown', close);
        window.removeEventListener('keydown', onKey);
      };
    }, [activeTip]);

    const segments = tokenizeBotanyText(text);

    return (
      <span data-botany-text="1" className={className}>
        {segments.map((seg, i) => {
          if (seg.kind === 'plain') {
            return <React.Fragment key={i}>{seg.text}</React.Fragment>;
          }
          const style = SEMANTIC_STYLE_MAP[seg.kind];
          if (seg.kind === 'stat') {
            return (
              <span key={i} data-botany-kind="stat" className={style.textClass}>
                {seg.text}
              </span>
            );
          }

          const semKind = seg.kind;
          const isOpen = activeTip?.index === i;

          if (!interactive) {
            return (
              <span
                key={i}
                data-botany-kind={semKind}
                className={`${style.textClass} underline decoration-2 underline-offset-2 ${style.underlineClass}`}
              >
                {withIcons && (
                  <SemanticPictogram
                    kind={semKind}
                    className={
                      seg.showIcon
                        ? 'inline-block w-3.5 h-3.5 align-[-0.18em] mr-0.5 shrink-0'
                        : 'botany-repeat-icon w-3.5 h-3.5 align-[-0.18em] mr-0.5 shrink-0'
                    }
                  />
                )}
                {seg.text}
              </span>
            );
          }

          const toggleTip = (e: React.SyntheticEvent) => {
            e.stopPropagation();
            if (isOpen) {
              setActiveTip(null);
            } else {
              const tip = lookupBotanyTooltip(seg.text, semKind);
              setActiveTip({ index: i, title: tip.title, summary: tip.summary, kind: semKind });
            }
          };

          return (
            <span key={i} className="relative inline">
              <span
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                data-botany-kind={semKind}
                title="Tocá para ver mini-ficha botánica"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={toggleTip}
                onKeyDown={(e) => {
                  if (e.code === 'Enter' || e.code === 'Space') {
                    e.preventDefault();
                    toggleTip(e);
                  }
                }}
                className={`${style.textClass} underline decoration-2 underline-offset-2 ${style.underlineClass} cursor-help rounded-sm hover:bg-[#FAF4E6] focus-visible:outline-2 focus-visible:outline-[#EAB308]`}
              >
                {withIcons && (
                  <SemanticPictogram
                    kind={semKind}
                    className={
                      seg.showIcon
                        ? 'inline-block w-3.5 h-3.5 align-[-0.18em] mr-0.5 shrink-0'
                        : 'botany-repeat-icon w-3.5 h-3.5 align-[-0.18em] mr-0.5 shrink-0'
                    }
                  />
                )}
                {seg.text}
              </span>
              {isOpen && activeTip && (
                <span
                  role="tooltip"
                  data-testid="botany-glossary-tooltip"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="fixed left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 z-50 w-[min(92vw,360px)] rounded-2xl border-[3px] border-[#1A151C] bg-[#FFFEFA] px-3.5 py-2.5 shadow-[0_6px_0_#1A151C,0_12px_24px_rgba(18,12,22,0.38)] text-left block"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={`font-display text-xs sm:text-sm font-bold flex items-center gap-1 ${style.textClass}`}>
                      <SemanticPictogram kind={activeTip.kind} className="w-4 h-4 shrink-0" />
                      {activeTip.title}
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label="Cerrar mini-ficha"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTip(null);
                      }}
                      className="text-xs font-bold text-[#524A5C] px-1.5 py-0.5 rounded hover:bg-[#FAF4E6] cursor-pointer"
                    >
                      ✕
                    </span>
                  </span>
                  <span className="mt-1 block text-xs sm:text-sm font-semibold text-[#241F2B] leading-snug">
                    {activeTip.summary}
                  </span>
                </span>
              )}
            </span>
          );
        })}
      </span>
    );
  }
);

BotanyRichText.displayName = 'BotanyRichText';

const LEGEND_ITEMS: Array<{
  kind: Exclude<BotanySemanticKind, 'plain' | 'stat'>;
  label: string;
}> = [
  { kind: 'water', label: 'Agua pura' },
  { kind: 'sun', label: 'Sol y néctar' },
  { kind: 'nature', label: 'Planta y vida' },
  { kind: 'mucilage', label: 'Mucílago' },
  { kind: 'aura', label: 'Trampa y Aura' },
  { kind: 'danger', label: 'Peligro / Mito' },
];

/**
 * Quiet unboxed inline color-key legend so school-age players immediately
 * decode the RPG botanical color + pictogram system across cards and Herbario.
 */
export const BotanyColorLegend: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    data-testid="botany-color-legend"
    aria-label="Código visual de colores botánicos (tocá cualquier palabra resaltada para ver su mini-ficha)"
    className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#3F3A47] ${className}`}
  >
    {LEGEND_ITEMS.map((item) => (
      <span key={item.kind} className={`inline-flex items-center gap-0.5 ${SEMANTIC_STYLE_MAP[item.kind].textClass}`}>
        <SemanticPictogram kind={item.kind} className="w-3.5 h-3.5 shrink-0" />
        <span>{item.label}</span>
      </span>
    ))}
  </div>
);
