import React from 'react';
import { PlantType } from '../content/cards';
import { CompanionId } from '../content/companions';
import { CultivarId } from '../content/cultivarsAndRelics';

const EMBLEM_FONT =
  "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

export const TitleEmblemSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 252"
    className={className}
    role="img"
    aria-label="VIVERO CARNÍVORO: El Ataque de las Moscas"
  >
    <defs>
      <radialGradient id="crestSunHalo" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="rgba(255, 240, 175, 0.52)" />
        <stop offset="55%" stopColor="rgba(255, 224, 120, 0.16)" />
        <stop offset="100%" stopColor="rgba(255, 224, 120, 0)" />
      </radialGradient>
      <linearGradient id="plaqueBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#359E5E" />
        <stop offset="48%" stopColor="#1D6B3E" />
        <stop offset="100%" stopColor="#0E3820" />
      </linearGradient>
      <linearGradient id="woodBorder" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F0BA82" />
        <stop offset="38%" stopColor="#C97E42" />
        <stop offset="78%" stopColor="#945123" />
        <stop offset="100%" stopColor="#6B3715" />
      </linearGradient>
      <linearGradient id="ribbonGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FF6878" />
        <stop offset="52%" stopColor="#D92D44" />
        <stop offset="100%" stopColor="#941628" />
      </linearGradient>
      <linearGradient id="titleCreamGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#FFF7DC" />
        <stop offset="100%" stopColor="#F4CE74" />
      </linearGradient>
      <linearGradient id="brassRivet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
      <linearGradient id="crestSarrBody" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#3B9B42" />
        <stop offset="60%" stopColor="#86DB6B" />
        <stop offset="90%" stopColor="#F7F4E8" />
        <stop offset="100%" stopColor="#FFFDF5" />
      </linearGradient>
      <linearGradient id="crestNepBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D9F99D" />
        <stop offset="48%" stopColor="#F4A261" />
        <stop offset="100%" stopColor="#C92A3E" />
      </linearGradient>
    </defs>

    {/* Warm radiant golden-hour sun halo behind the nursery crest */}
    <ellipse cx="410" cy="122" rx="390" ry="118" fill="url(#crestSunHalo)" />

    {/* Conservatory wrought-iron botanical arch crown above the crest */}
    <g>
      <path
        d="M 290 54 C 312 10, 508 10, 530 54"
        fill="rgba(255, 250, 232, 0.2)"
        stroke="#1A151C"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M 290 54 C 312 10, 508 10, 530 54"
        fill="none"
        stroke="url(#brassRivet)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Glass mullion ribs inside crown arch */}
      <path
        d="M 354 27 L 368 50 M 410 18 L 410 50 M 466 27 L 452 50"
        stroke="#1A151C"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Small conservatory origin crest medallion at crown apex */}
      <rect
        x="328"
        y="25"
        width="164"
        height="25"
        rx="12.5"
        fill="#1F1624"
        stroke="#1A151C"
        strokeWidth="3.5"
      />
      <rect
        x="331"
        y="28"
        width="158"
        height="19"
        rx="9.5"
        fill="none"
        stroke="rgba(244, 185, 66, 0.45)"
        strokeWidth="1.2"
      />
      <text
        x="410"
        y="41.5"
        textAnchor="middle"
        fontFamily={EMBLEM_FONT}
        fontWeight="800"
        fontSize="11.5"
        fill="#FFE066"
        letterSpacing="1.6"
      >
        CARNÍVORAS TUCUMÁN
      </text>
    </g>

    {/* Lush botanical foliage & flowering Tucumán Lapacho branches framing the crest */}
    <g stroke="#1A151C" strokeWidth="3.8" strokeLinejoin="round">
      {/* Left cascading tropical fronds */}
      <path d="M 88 76 C 46 44, 18 56, 36 86 C 54 90, 74 86, 88 76 Z" fill="#46A94C" />
      <path d="M 82 114 C 34 94, 12 116, 40 136 C 58 136, 74 126, 82 114 Z" fill="#65C466" />
      <path d="M 94 156 C 48 158, 36 184, 68 192 C 84 184, 92 170, 94 156 Z" fill="#32833E" />

      {/* Right cascading tropical fronds */}
      <path d="M 732 76 C 774 44, 802 56, 784 86 C 766 90, 746 86, 732 76 Z" fill="#46A94C" />
      <path d="M 738 114 C 786 94, 808 116, 780 136 C 762 136, 746 126, 738 114 Z" fill="#65C466" />
      <path d="M 726 156 C 772 158, 784 184, 752 192 C 736 184, 728 170, 726 156 Z" fill="#32833E" />

      {/* Miniature anatomical Sarracenia leucophylla trumpet peeking out of top-right shoulder */}
      <g transform="translate(722, 62) rotate(22)">
        <path
          d="M -11 24 C -13 6, -15 -8, -14 -20 L 14 -20 C 15 -8, 13 6, 11 24 Z"
          fill="url(#crestSarrBody)"
          stroke="#1A151C"
          strokeWidth="3.2"
        />
        <path
          d="M 10 -20 C 18 -30, 10 -44, -4 -41 C -16 -39, -18 -27, -8 -23 Z"
          fill="#FFF4F7"
          stroke="#1A151C"
          strokeWidth="3"
        />
        <path d="M -5 -18 L -4 14 M 5 -18 L 4 14 M -9 -32 Q 1 -34 9 -30" fill="none" stroke="#B82840" strokeWidth="1.6" />
        <ellipse cx="0" cy="-20" rx="14.5" ry="4.8" fill="#521424" stroke="#1A151C" strokeWidth="2.8" />
      </g>

      {/* Pink Tucumán Lapacho blossoms tucked into left & right shoulders */}
      <g transform="translate(92, 52)">
        <circle cx="-7" cy="-5" r="7" fill="#F472B6" />
        <circle cx="7" cy="-5" r="7" fill="#F9A8D4" />
        <circle cx="-7" cy="6" r="6.5" fill="#EC4899" />
        <circle cx="7" cy="6" r="6.5" fill="#F472B6" />
        <circle cx="0" cy="0.5" r="4.2" fill="#FDE047" strokeWidth="2.2" />
      </g>
      <g transform="translate(114, 184) scale(0.86)">
        <circle cx="-6.5" cy="-4.5" r="6.5" fill="#F9A8D4" />
        <circle cx="6.5" cy="-4.5" r="6.5" fill="#F472B6" />
        <circle cx="0" cy="6" r="6.5" fill="#EC4899" />
        <circle cx="0" cy="0" r="3.8" fill="#FDE047" strokeWidth="2.2" />
      </g>
      <g transform="translate(734, 152) scale(0.84)">
        <circle cx="-6.5" cy="-4.5" r="6.5" fill="#F472B6" />
        <circle cx="6.5" cy="-4.5" r="6.5" fill="#F9A8D4" />
        <circle cx="0" cy="6" r="6.5" fill="#EC4899" />
        <circle cx="0" cy="0" r="3.8" fill="#FDE047" strokeWidth="2.2" />
      </g>
    </g>

    {/* Grounded deep drop shadow under cedar frame */}
    <path
      d="M 102 60 Q 410 40, 718 60 Q 746 62, 746 90 L 746 154 Q 746 182, 718 184 Q 410 198, 102 184 Q 74 182, 74 154 L 74 90 Q 74 62, 102 60 Z"
      fill="rgba(18, 12, 22, 0.52)"
      transform="translate(0, 12)"
    />

    {/* Sculpted arched-top hand-carved cedar nursery plaque frame */}
    <path
      d="M 102 60 Q 410 40, 718 60 Q 746 62, 746 90 L 746 154 Q 746 182, 718 184 Q 410 198, 102 184 Q 74 182, 74 154 L 74 90 Q 74 62, 102 60 Z"
      fill="url(#woodBorder)"
      stroke="#1A151C"
      strokeWidth="6.8"
      strokeLinejoin="round"
    />
    {/* Warm sunlit bevel highlight along top wood edge */}
    <path
      d="M 106 66 Q 410 47, 714 66"
      fill="none"
      stroke="rgba(255, 246, 222, 0.48)"
      strokeWidth="5"
      strokeLinecap="round"
    />

    {/* Deep enameled botanical emerald inner crest plate */}
    <path
      d="M 114 72 Q 410 54, 706 72 Q 731 74, 731 96 L 731 148 Q 731 170, 706 172 Q 410 184, 114 172 Q 89 170, 89 148 L 89 96 Q 89 74, 114 72 Z"
      fill="url(#plaqueBg)"
      stroke="#1A151C"
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    {/* Fine golden botanical filigree inner hairline */}
    <path
      d="M 122 80 Q 410 64, 698 80 Q 721 82, 721 100 L 721 144 Q 721 162, 698 164 Q 410 175, 122 164 Q 99 162, 99 144 L 99 100 Q 99 82, 122 80 Z"
      fill="none"
      stroke="rgba(255, 232, 148, 0.34)"
      strokeWidth="2"
    />
    {/* Glossy curved enamel reflection across top half */}
    <path
      d="M 124 80 Q 410 64, 696 80 Q 714 82, 714 96 Q 410 86, 106 96 Q 106 82, 124 80 Z"
      fill="rgba(255, 253, 245, 0.16)"
    />

    {/* 4 Hand-hammered brass corner rivets */}
    {[
      [96, 80],
      [724, 80],
      [96, 164],
      [724, 164],
    ].map(([rx, ry], idx) => (
      <circle
        key={idx}
        cx={rx}
        cy={ry}
        r="5.5"
        fill="url(#brassRivet)"
        stroke="#1A151C"
        strokeWidth="2.5"
      />
    ))}

    {/* Miniature hanging anatomical Nepenthes (tendril looping to BASE!) dangling off bottom-right wood frame */}
    <g transform="translate(706, 174) rotate(8)">
      <path
        d="M -4 -8 C 18 4, 24 38, 8 50 C 2 54, -4 52, -6 48"
        fill="none"
        stroke="#1A151C"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M -4 -8 C 18 4, 24 38, 8 50 C 2 54, -4 52, -6 48"
        fill="none"
        stroke="#65C466"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M 3 16 C 6 8, -8 6, -13 11 C -9 15, -1 17, 3 16 Z" fill="#C92A3E" stroke="#1A151C" strokeWidth="2.4" />
      <path
        d="M -14 19 C -15 26, -11 31, -13 37 C -16 45, -11 52, -3 52 C 6 52, 10 45, 7 37 C 6 31, 9 26, 8 19 Z"
        fill="url(#crestNepBody)"
        stroke="#1A151C"
        strokeWidth="2.8"
      />
      <ellipse cx="-3" cy="19" rx="11.5" ry="4.2" fill="#F59E0B" stroke="#1A151C" strokeWidth="2.4" />
      <ellipse cx="-3" cy="19" rx="6.8" ry="2" fill="#4A121D" />
    </g>

    {/* Left hero anatomically accurate Dionaea muscipula (Venus Flytrap) emblem */}
    <g transform="translate(122, 122) rotate(-13) scale(0.92)">
      {/* Winged flat photosynthetic petiole */}
      <path
        d="M -6 22 C -11 16, -9 10, -4 8 L 4 8 C 9 10, 11 16, 6 22 Z"
        fill="#4EA94C"
        stroke="#1A151C"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Slender curving marginal cilia along upper rim */}
      <g fill="none" stroke="#1A151C" strokeWidth="5.2" strokeLinecap="round">
        <path d="M -27 -8 Q -35 -18, -32 -25" />
        <path d="M -17 -15 Q -21 -26, -16 -31" />
        <path d="M -6 -19 Q -7 -30, -3 -34" />
        <path d="M 6 -19 Q 7 -30, 3 -34" />
        <path d="M 17 -15 Q 21 -26, 16 -31" />
        <path d="M 27 -8 Q 35 -18, 32 -25" />
      </g>
      <g fill="none" stroke="#A3EE68" strokeWidth="2.4" strokeLinecap="round">
        <path d="M -27 -8 Q -35 -18, -32 -25" />
        <path d="M -17 -15 Q -21 -26, -16 -31" />
        <path d="M -6 -19 Q -7 -30, -3 -34" />
        <path d="M 6 -19 Q 7 -30, 3 -34" />
        <path d="M 17 -15 Q 21 -26, 16 -31" />
        <path d="M 27 -8 Q 35 -18, 32 -25" />
      </g>
      {/* Bilobed outer trap shell + chartreuse nectar rim band */}
      <path
        d="M -33 3 C -35 -23, 35 -23, 33 3 C 27 17, -27 17, -33 3 Z"
        fill="#62C45B"
        stroke="#1A151C"
        strokeWidth="4.2"
      />
      <ellipse cx="0" cy="-1" rx="28" ry="15" fill="#A3E65E" />
      {/* Crimson inner digestive bowl */}
      <ellipse cx="0" cy="-1" rx="23.5" ry="11.8" fill="#CE253F" stroke="#1A151C" strokeWidth="3.1" />
      <ellipse cx="-8" cy="-5" rx="7.5" ry="2.6" fill="rgba(255,236,240,0.42)" />
      {/* 3 triangularly arranged trichome trigger hairs */}
      <line x1="-10" y1="3" x2="-11" y2="-6" stroke="#FFE066" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="0" y1="5.5" x2="0" y2="-4.5" stroke="#FFE066" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="10" y1="3" x2="11" y2="-6" stroke="#FFE066" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="-10" cy="3.5" r="1.7" fill="#1A151C" />
      <circle cx="0" cy="6" r="1.7" fill="#1A151C" />
      <circle cx="10" cy="3.5" r="1.7" fill="#1A151C" />
    </g>

    {/* Right dynamic 3-tagmata Diptera fly with playful buzzing flight loop */}
    <path
      d="M 668 148 C 652 156, 644 143, 656 132 C 665 123, 676 124, 686 118"
      fill="none"
      stroke="rgba(255, 248, 220, 0.5)"
      strokeWidth="2.2"
      strokeDasharray="4 4"
      strokeLinecap="round"
    />
    <g transform="translate(702, 118) rotate(12) scale(0.92)">
      {/* 6 delicate jointed hexapod legs from thorax */}
      <g fill="none" stroke="#1A151C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M -9 2 L -18 -2 L -23 5" />
        <path d="M -10 7 L -20 9 L -23 16" />
        <path d="M -8 12 L -16 18 L -18 24" />
        <path d="M 9 2 L 18 -2 L 23 5" />
        <path d="M 10 7 L 20 9 L 23 16" />
        <path d="M 8 12 L 16 18 L 18 24" />
      </g>
      {/* Translucent veined mesothoracic wings + tiny yellow clubbed halteres */}
      <g>
        <ellipse cx="-19" cy="-12" rx="16" ry="7.8" fill="rgba(241,245,249,0.92)" stroke="#1A151C" strokeWidth="3.2" transform="rotate(-24 -19 -12)" />
        <path d="M -9 -8 L -28 -15 M -13 -6 L -26 -8" stroke="rgba(71,85,105,0.55)" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="19" cy="-12" rx="16" ry="7.8" fill="rgba(241,245,249,0.92)" stroke="#1A151C" strokeWidth="3.2" transform="rotate(24 19 -12)" />
        <path d="M 9 -8 L 28 -15 M 13 -6 L 26 -8" stroke="rgba(71,85,105,0.55)" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="-11" cy="1" r="2.3" fill="#FDE047" stroke="#1A151C" strokeWidth="1.5" />
        <circle cx="11" cy="1" r="2.3" fill="#FDE047" stroke="#1A151C" strokeWidth="1.5" />
      </g>
      {/* Tagma 3: Segmented iridescent blowfly abdomen */}
      <ellipse cx="0" cy="11" rx="12.5" ry="11.5" fill="#1E4B63" stroke="#1A151C" strokeWidth="3.4" />
      <path d="M -10 10 Q 0 13.5 10 10 M -8.5 15.5 Q 0 18.5 8.5 15.5" fill="none" stroke="rgba(15,23,42,0.7)" strokeWidth="1.8" />
      <ellipse cx="-4" cy="9" rx="4" ry="2.2" fill="rgba(45,212,191,0.5)" />
      {/* Tagma 2: Striped slate thorax */}
      <ellipse cx="0" cy="0" rx="11.5" ry="9.5" fill="#475569" stroke="#1A151C" strokeWidth="3.4" />
      <path d="M -5 -7 L -5 6 M 0 -8 L 0 7 M 5 -7 L 5 6" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      {/* Tagma 1: Head with huge burgundy compound eyes, aristate antennae & labellum */}
      <ellipse cx="0" cy="-10" rx="11" ry="8.5" fill="#334155" stroke="#1A151C" strokeWidth="3" />
      <ellipse cx="-6.8" cy="-10.5" rx="6.2" ry="7.4" fill="#A61D33" stroke="#1A151C" strokeWidth="2.4" />
      <ellipse cx="6.8" cy="-10.5" rx="6.2" ry="7.4" fill="#A61D33" stroke="#1A151C" strokeWidth="2.4" />
      <ellipse cx="-8.2" cy="-13" rx="2.1" ry="3" fill="rgba(255,220,225,0.65)" transform="rotate(-15 -8.2 -13)" />
      <ellipse cx="5.4" cy="-13" rx="2.1" ry="3" fill="rgba(255,220,225,0.65)" transform="rotate(-15 5.4 -13)" />
      <path d="M -2.5 -17 Q -5 -22, -8 -21 M 2.5 -17 Q 5 -22, 8 -21" fill="none" stroke="#1A151C" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="0" cy="-3.5" rx="3.2" ry="2.2" fill="#E11D48" stroke="#1A151C" strokeWidth="1.6" />
    </g>

    {/* Monumental extruded 3D storybook title lettering */}
    <text
      x="410"
      y="140"
      textAnchor="middle"
      fontFamily={EMBLEM_FONT}
      fontWeight="900"
      fontSize="44"
      fill="#1A151C"
      stroke="#1A151C"
      strokeWidth="11"
      paintOrder="stroke fill"
      letterSpacing="0.5"
    >
      VIVERO CARNÍVORO
    </text>
    <text
      x="410"
      y="134"
      textAnchor="middle"
      fontFamily={EMBLEM_FONT}
      fontWeight="900"
      fontSize="44"
      fill="url(#titleCreamGold)"
      stroke="#1A151C"
      strokeWidth="9"
      paintOrder="stroke fill"
      letterSpacing="0.5"
    >
      VIVERO CARNÍVORO
    </text>

    {/* Gently curved folded swallowtail crimson ribbon banner */}
    <g>
      {/* Folded rear tails */}
      <path d="M 164 186 L 222 186 L 222 225 L 164 225 L 182 205.5 Z" fill="#8C1426" stroke="#1A151C" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M 656 186 L 598 186 L 598 225 L 656 225 L 638 205.5 Z" fill="#8C1426" stroke="#1A151C" strokeWidth="4.5" strokeLinejoin="round" />
      {/* Banner drop shadow */}
      <path
        d="M 206 182 Q 410 172, 614 182 Q 626 183, 626 196 L 626 218 Q 626 230, 614 231 Q 410 240, 206 231 Q 194 230, 194 218 L 194 196 Q 194 183, 206 182 Z"
        fill="rgba(20, 14, 22, 0.48)"
      />
      {/* Main crimson sculpted ribbon */}
      <path
        d="M 206 173 Q 410 163, 614 173 Q 626 174, 626 187 L 626 209 Q 626 221, 614 222 Q 410 231, 206 222 Q 194 221, 194 209 L 194 187 Q 194 174, 206 173 Z"
        fill="url(#ribbonGrad)"
        stroke="#1A151C"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      {/* Gloss highlight & golden stitched trim */}
      <path
        d="M 214 180 Q 410 171, 606 180"
        fill="none"
        stroke="rgba(255, 255, 255, 0.28)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <text
        x="410"
        y="206"
        textAnchor="middle"
        fontFamily={EMBLEM_FONT}
        fontWeight="800"
        fontSize="23"
        fill="#FFE57F"
        stroke="#1A151C"
        strokeWidth="5.2"
        paintOrder="stroke fill"
        letterSpacing="0.4"
      >
        El Ataque de las Moscas
      </text>
    </g>
  </svg>
);

export const PlantIconSvg: React.FC<{ plant: PlantType; className?: string }> = ({
  plant,
  className = 'w-7 h-7',
}) => {
  if (plant === 'venus') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* Flat winged petiole */}
        <path d="M14 33 C12 29, 13.5 26, 16 25 L20 25 C22.5 26, 24 29, 22 33 Z" fill="#4BA84B" stroke="#1A151C" strokeWidth="2" strokeLinejoin="round" />
        {/* Slender curving marginal cilia */}
        <g fill="none" stroke="#1A151C" strokeWidth="3.1" strokeLinecap="round">
          <path d="M7 13 Q4 8, 6 5" />
          <path d="M12.5 9.5 Q11.5 4.5, 13.5 3" />
          <path d="M18 8.5 Q18 3.5, 19.5 2.5" />
          <path d="M23.5 9.5 Q24.5 4.5, 22.5 3" />
          <path d="M29 13 Q32 8, 30 5" />
        </g>
        <g fill="none" stroke="#A3E65E" strokeWidth="1.4" strokeLinecap="round">
          <path d="M7 13 Q4 8, 6 5" />
          <path d="M12.5 9.5 Q11.5 4.5, 13.5 3" />
          <path d="M18 8.5 Q18 3.5, 19.5 2.5" />
          <path d="M23.5 9.5 Q24.5 4.5, 22.5 3" />
          <path d="M29 13 Q32 8, 30 5" />
        </g>
        {/* Bilobed trap + lime nectar marginal rim + crimson digestive bowl */}
        <path d="M 4.5 19.5 C 3.5 7, 32.5 7, 31.5 19.5 C 28 27, 8 27, 4.5 19.5 Z" fill="#5BC25B" stroke="#1A151C" strokeWidth="2.4" />
        <ellipse cx="18" cy="17.8" rx="11.5" ry="7.4" fill="#A3E65E" />
        <ellipse cx="18" cy="17.8" rx="9.3" ry="5.6" fill="#D1253E" stroke="#1A151C" strokeWidth="1.9" />
        <ellipse cx="14.5" cy="15.7" rx="3" ry="1.1" fill="rgba(255,235,240,0.45)" />
        {/* 3 triangular trigger trichomes */}
        <line x1="14" y1="19.8" x2="13.5" y2="15.2" stroke="#FFE066" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="18" y1="21" x2="18" y2="15.8" stroke="#FFE066" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="22" y1="19.8" x2="22.5" y2="15.2" stroke="#FFE066" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (plant === 'drosera') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* 6 spatulate sundew leaves radiating from central rosette */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 18 18)`}>
            {/* Narrow green petiole widening to crimson-blushed spoon blade */}
            <path d="M18 18 L17.2 12 C14.6 10.5, 14.8 6.5, 18 6 C21.2 6.5, 21.4 10.5, 18.8 12 Z" fill="#65C458" stroke="#1A151C" strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="18" cy="8.8" rx="2.4" ry="2.2" fill="#DC263F" />
            {/* Stalked glandular tentacles with clear refractive dew droplets */}
            <line x1="15.8" y1="7.8" x2="13.2" y2="5.4" stroke="#B91C3C" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="18" y1="6.4" x2="18" y2="3.2" stroke="#B91C3C" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="20.2" y1="7.8" x2="22.8" y2="5.4" stroke="#B91C3C" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="13.2" cy="5.2" r="1.45" fill="#FDE8EE" stroke="#1A151C" strokeWidth="0.9" />
            <circle cx="18" cy="3" r="1.6" fill="#FFFFFF" stroke="#1A151C" strokeWidth="0.9" />
            <circle cx="22.8" cy="5.2" r="1.45" fill="#FDE8EE" stroke="#1A151C" strokeWidth="0.9" />
          </g>
        ))}
        <circle cx="18" cy="18" r="3.4" fill="#84CC16" stroke="#1A151C" strokeWidth="1.6" />
      </svg>
    );
  }
  if (plant === 'sarracenia') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="sarrIconTube" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#46A649" />
            <stop offset="56%" stopColor="#86D96B" />
            <stop offset="86%" stopColor="#F5F3E6" />
            <stop offset="100%" stopColor="#FFFDF5" />
          </linearGradient>
        </defs>
        {/* Seamlessly attached undulating ruffled operculum hood */}
        <path
          d="M11 11.5 C9 5, 16 2.5, 22.5 4.2 C28.5 5.6, 29 10.5, 24.5 11.8 C20.5 12.8, 14 12.4, 11 11.5 Z"
          fill="#FFF8EC"
          stroke="#1A151C"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M14 5.8 Q19 7.8 25.5 6.8 M13 9 Q18.5 10 24 9.2" fill="none" stroke="#C82846" strokeWidth="1.3" strokeLinecap="round" />
        {/* Tapered trumpet pitcher with ventral wing */}
        <path
          d="M14.2 33 C13.2 26, 11 18, 9.8 12.5 L25.6 12.5 C24.4 18, 22.4 26, 21.4 33 Z"
          fill="url(#sarrIconTube)"
          stroke="#1A151C"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Ventral wing (ala ventral) & reticulated crimson venation */}
        <path d="M18 13 L18 32" stroke="#36873C" strokeWidth="2" />
        <path d="M13 13.5 L15 28 M22.5 13.5 L20.5 28 M11.5 16.5 Q18 18.5 24 16.5 M12.8 21.5 Q18 23 23 21.5" fill="none" stroke="#C82846" strokeWidth="1.15" strokeLinecap="round" />
        {/* Rolled nectar peristome collar */}
        <ellipse cx="17.7" cy="12.5" rx="8.1" ry="2.8" fill="#521626" stroke="#1A151C" strokeWidth="2.1" />
        <path d="M10.4 13 Q17.7 16 25 13" fill="none" stroke="#E03854" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (plant === 'nepenthes') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="nepIconBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6E870" />
            <stop offset="48%" stopColor="#EA8C4C" />
            <stop offset="100%" stopColor="#C93342" />
          </linearGradient>
        </defs>
        {/* Lanceolate leaf tip + tendril (zarcillo) looping down to attach at BASE of pitcher */}
        <path d="M2 7 C5.5 3.5, 11 3.5, 14 7.5 C10 9.5, 5.5 9.5, 2 7 Z" fill="#4BA84B" stroke="#1A151C" strokeWidth="1.7" />
        <path d="M12.5 7.2 C7.5 11.5, 5 26, 11.5 31.5 C14 33.4, 17 33, 18.5 31.2" fill="none" stroke="#1A151C" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M12.5 7.2 C7.5 11.5, 5 26, 11.5 31.5 C14 33.4, 17 33, 18.5 31.2" fill="none" stroke="#65C458" strokeWidth="1.6" strokeLinecap="round" />
        {/* Rear-hinged lid + tiny nectar spur */}
        <path d="M25 10.5 C26 5.5, 18 4.2, 15 7.2 C16.8 9.2, 21.8 10.6, 25 10.5 Z" fill="#C93342" stroke="#1A151C" strokeWidth="2" strokeLinejoin="round" />
        <path d="M25.5 10.8 L28 9.5" stroke="#1A151C" strokeWidth="1.6" strokeLinecap="round" />
        {/* Ventricose hourglass pitcher body (flared upper, waist constriction, swollen belly) */}
        <path
          d="M13 12.2 C12.5 16, 14.5 18.5, 14 21.5 C12.5 26.5, 14.8 32, 20.5 32 C26.5 32, 28.5 26.5, 27 21.5 C26.5 18.5, 28 16, 27.5 12.2 Z"
          fill="url(#nepIconBody)"
          stroke="#1A151C"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Anterior fringed wing + crimson mottling */}
        <path d="M17.5 14.5 C16.5 20, 16.8 25.5, 18.2 29.5" fill="none" stroke="#7A1D28" strokeWidth="1.4" strokeDasharray="2 1.8" />
        <ellipse cx="23.2" cy="24.5" rx="1.9" ry="2.8" fill="rgba(122,20,38,0.42)" />
        {/* Fluted ribbed peristome collar */}
        <ellipse cx="20.3" cy="12.2" rx="7.6" ry="3" fill="#F59E0B" stroke="#1A151C" strokeWidth="2.1" />
        <ellipse cx="20.3" cy="12.2" rx="4.7" ry="1.5" fill="#4A121D" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="pinguIconLeaf" cx="50%" cy="88%" r="85%">
          <stop offset="0%" stopColor="#BEF264" />
          <stop offset="52%" stopColor="#E9D5A1" />
          <stop offset="100%" stopColor="#EC6B9E" />
        </radialGradient>
      </defs>
      {/* Outer tier of 6 fleshy obovate-spatulate spoon leaves */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <g key={`o-${deg}`} transform={`rotate(${deg} 18 18)`}>
          <path
            d="M18 18 C14 14, 12.8 6.5, 18 3.6 C23.2 6.5, 22 14, 18 18 Z"
            fill="url(#pinguIconLeaf)"
            stroke="#1A151C"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line x1="18" y1="16" x2="18" y2="8.5" stroke="rgba(255,253,245,0.65)" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ))}
      {/* Inner tier of 5 offset young rosette leaves */}
      {[30, 102, 174, 246, 318].map((deg) => (
        <path
          key={`i-${deg}`}
          d="M18 18 C15.8 15.2, 15.2 10.8, 18 9.2 C20.8 10.8, 20.2 15.2, 18 18 Z"
          fill="#C4EE72"
          stroke="#1A151C"
          strokeWidth="1.5"
          transform={`rotate(${deg} 18 18)`}
        />
      ))}
      <circle cx="18" cy="18" r="2.5" fill="#ECFCCB" stroke="#1A151C" strokeWidth="1.4" />
    </svg>
  );
};

export const CultivarIconSvg: React.FC<{ cultivar: CultivarId; className?: string }> = ({
  cultivar,
  className = 'w-9 h-9',
}) => {
  if (cultivar === 'dionaea_b52') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* Broad fleshy winged petiole (B52 giant clone) */}
        <path
          d="M12.5 34 C9.5 29.5, 11.5 25.5, 15 24.5 L21 24.5 C24.5 25.5, 26.5 29.5, 23.5 34 Z"
          fill="#4CA844"
          stroke="#1A151C"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* 7 extra-long sturdy curved golden-lime guard cilia */}
        <g fill="none" stroke="#1A151C" strokeWidth="3.2" strokeLinecap="round">
          <path d="M5.5 14.5 Q1.8 8.5, 4.2 4.5" />
          <path d="M9.5 10.5 Q7.2 4.2, 9.8 2" />
          <path d="M13.8 8.2 Q13.2 2.5, 15.2 1.2" />
          <path d="M18 7.5 Q18 2, 19.4 1" />
          <path d="M22.2 8.2 Q22.8 2.5, 20.8 1.2" />
          <path d="M26.5 10.5 Q28.8 4.2, 26.2 2" />
          <path d="M30.5 14.5 Q34.2 8.5, 31.8 4.5" />
        </g>
        <g fill="none" stroke="#E2FA7C" strokeWidth="1.5" strokeLinecap="round">
          <path d="M5.5 14.5 Q1.8 8.5, 4.2 4.5" />
          <path d="M9.5 10.5 Q7.2 4.2, 9.8 2" />
          <path d="M13.8 8.2 Q13.2 2.5, 15.2 1.2" />
          <path d="M18 7.5 Q18 2, 19.4 1" />
          <path d="M22.2 8.2 Q22.8 2.5, 20.8 1.2" />
          <path d="M26.5 10.5 Q28.8 4.2, 26.2 2" />
          <path d="M30.5 14.5 Q34.2 8.5, 31.8 4.5" />
        </g>
        {/* Monumental XL bilobed jaw + vivid chartreuse collar + deep maroon interior */}
        <path
          d="M 3 19.5 C 2 5.5, 34 5.5, 33 19.5 C 29 28, 7 28, 3 19.5 Z"
          fill="#56BD4A"
          stroke="#1A151C"
          strokeWidth="2.4"
        />
        <ellipse cx="18" cy="17.6" rx="13" ry="8.4" fill="#D4F762" />
        <ellipse cx="18" cy="17.8" rx="10.4" ry="6.2" fill="#881337" stroke="#1A151C" strokeWidth="1.9" />
        <ellipse cx="14.2" cy="15.4" rx="3.4" ry="1.2" fill="rgba(255,215,230,0.45)" />
        {/* Longer luminous golden trigger trichomes */}
        <line x1="13.4" y1="20.4" x2="12.6" y2="14.6" stroke="#FEF08A" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="18" y1="21.8" x2="18" y2="15.2" stroke="#FEF08A" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="22.6" y1="20.4" x2="23.4" y2="14.6" stroke="#FEF08A" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (cultivar === 'dionaea_red_dragon') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* Full anthocyanin wine-burgundy winged petiole (zero green!) */}
        <path
          d="M13.5 33.5 C11.5 29, 13 26, 15.5 25 L20.5 25 C23 26, 24.5 29, 22.5 33.5 Z"
          fill="#7C1838"
          stroke="#1A151C"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Carmine-crimson marginal guard cilia */}
        <g fill="none" stroke="#1A151C" strokeWidth="3.1" strokeLinecap="round">
          <path d="M6.8 13.5 Q3.8 8.2, 5.8 4.8" />
          <path d="M12.2 9.5 Q11.2 4.5, 13.2 2.8" />
          <path d="M18 8.4 Q18 3.2, 19.4 2.2" />
          <path d="M23.8 9.5 Q24.8 4.5, 22.8 2.8" />
          <path d="M29.2 13.5 Q32.2 8.2, 30.2 4.8" />
        </g>
        <g fill="none" stroke="#F43F5E" strokeWidth="1.45" strokeLinecap="round">
          <path d="M6.8 13.5 Q3.8 8.2, 5.8 4.8" />
          <path d="M12.2 9.5 Q11.2 4.5, 13.2 2.8" />
          <path d="M18 8.4 Q18 3.2, 19.4 2.2" />
          <path d="M23.8 9.5 Q24.8 4.5, 22.8 2.8" />
          <path d="M29.2 13.5 Q32.2 8.2, 30.2 4.8" />
        </g>
        {/* Deep wine-crimson outer shell + plum rim + velvety oxblood digestive bowl */}
        <path
          d="M 4.5 19.5 C 3.5 7, 32.5 7, 31.5 19.5 C 28 27.2, 8 27.2, 4.5 19.5 Z"
          fill="#9F1239"
          stroke="#1A151C"
          strokeWidth="2.4"
        />
        <ellipse cx="18" cy="17.8" rx="11.6" ry="7.4" fill="#BE185D" />
        <ellipse cx="18" cy="17.8" rx="9.3" ry="5.6" fill="#4C0519" stroke="#1A151C" strokeWidth="1.9" />
        <path d="M11.5 17.5 Q18 15 24.5 17.5" fill="none" stroke="rgba(244,114,182,0.5)" strokeWidth="1.2" />
        {/* Champagne-gold trigger trichomes */}
        <line x1="14" y1="19.8" x2="13.5" y2="15.2" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="18" y1="21" x2="18" y2="15.8" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="22" y1="19.8" x2="22.5" y2="15.2" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (cultivar === 'drosera_capensis_alba') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* 6 long linear-oblong strap-shaped albino lime-mint ribbon leaves (zero red!) */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 18 18)`}>
            <path
              d="M16.9 18 L16.2 5.4 C16.3 3.6, 19.7 3.6, 19.8 5.4 L19.1 18 Z"
              fill="#86EFAC"
              stroke="#1A151C"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <line x1="18" y1="16.5" x2="18" y2="5.8" stroke="#DCFCE7" strokeWidth="1.1" />
            {/* Pale ivory tentacles + crystal-clear cyan-white refractive dew beads */}
            <line x1="16.3" y1="10.2" x2="13.8" y2="8.8" stroke="#ECFDF5" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="19.7" y1="10.2" x2="22.2" y2="8.8" stroke="#ECFDF5" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="16.4" y1="6.4" x2="14" y2="4.4" stroke="#ECFDF5" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="19.6" y1="6.4" x2="22" y2="4.4" stroke="#ECFDF5" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="18" y1="4.4" x2="18" y2="2" stroke="#ECFDF5" strokeWidth="1.1" strokeLinecap="round" />
            <circle cx="13.8" cy="8.7" r="1.25" fill="#E0F2FE" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="22.2" cy="8.7" r="1.25" fill="#E0F2FE" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="14" cy="4.3" r="1.3" fill="#FFFFFF" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="22" cy="4.3" r="1.3" fill="#FFFFFF" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="18" cy="2" r="1.45" fill="#FFFFFF" stroke="#1A151C" strokeWidth="0.85" />
          </g>
        ))}
        {/* Pale mint coiled circinate vernation heart */}
        <circle cx="18" cy="18" r="3.6" fill="#BEF264" stroke="#1A151C" strokeWidth="1.6" />
        <path d="M16.8 18 A1.4 1.4 0 1 1 19.3 18.6" fill="none" stroke="#166534" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (cultivar === 'drosera_binata') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        {/* 4 dichotomous staghorn Y-forked coppery-olive fronds with golden honey dew */}
        {[35, 125, 215, 305].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 18 18)`}>
            {/* Stem + Y-fork outline */}
            <path
              d="M18 18 L18 11.5 M18 11.5 Q14.5 8.5, 11.8 4.2 M18 11.5 Q21.5 8.5, 24.2 4.2"
              fill="none"
              stroke="#1A151C"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18 18 L18 11.5 M18 11.5 Q14.5 8.5, 11.8 4.2 M18 11.5 Q21.5 8.5, 24.2 4.2"
              fill="none"
              stroke="#B45309"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Amber tentacles + glowing golden-honey dew droplets */}
            <circle cx="14.5" cy="8.2" r="1.25" fill="#FDE047" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="21.5" cy="8.2" r="1.25" fill="#FDE047" stroke="#1A151C" strokeWidth="0.85" />
            <circle cx="11.5" cy="4" r="1.5" fill="#FEF08A" stroke="#1A151C" strokeWidth="0.9" />
            <circle cx="24.5" cy="4" r="1.5" fill="#FEF08A" stroke="#1A151C" strokeWidth="0.9" />
          </g>
        ))}
        {/* Coppery coiled crozier center */}
        <circle cx="18" cy="18" r="3.4" fill="#D97706" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="18" cy="18" r="1.2" fill="#FEF3C7" />
      </svg>
    );
  }

  if (cultivar === 'sarracenia_leucophylla_tarnok') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="tarnokIconTube" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#4D9C48" />
            <stop offset="35%" stopColor="#A7E08E" />
            <stop offset="68%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFF5F8" />
          </linearGradient>
        </defs>
        {/* Arching flower scape + signature sterile double-petaled crimson mutant flower */}
        <path
          d="M17 31 C22 25, 27 14, 27.5 16.5"
          fill="none"
          stroke="#1A151C"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M17 31 C22 25, 27 14, 27.5 16.5"
          fill="none"
          stroke="#65A30D"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <g transform="translate(27.8, 19.5)">
          <circle cx="0" cy="0" r="6.2" fill="#9F1239" stroke="#1A151C" strokeWidth="1.8" />
          <circle cx="-2.2" cy="-2" r="2.6" fill="#F43F5E" />
          <circle cx="2.3" cy="-1.8" r="2.6" fill="#FB7185" />
          <circle cx="0" cy="2.3" r="2.7" fill="#E11D48" />
          <circle cx="0" cy="0" r="2.3" fill="#FDA4AF" stroke="#881337" strokeWidth="0.9" />
          <circle cx="0" cy="0" r="1" fill="#BEF264" />
        </g>

        {/* Tall snowy-white ruffled operculum hood with bold ruby netting */}
        <path
          d="M7.5 11.5 C5 4.5, 11.5 1.8, 17.5 3.6 C22.5 5, 22.8 10, 18.8 11.6 C15.2 12.6, 10.2 12.4, 7.5 11.5 Z"
          fill="#FFFFFF"
          stroke="#1A151C"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M9.5 5.4 Q14 7.5 19.5 6.4 M8.8 8.8 Q13.8 9.8 18.8 8.8" fill="none" stroke="#BE123C" strokeWidth="1.35" strokeLinecap="round" />
        {/* Snowy-white upper pitcher trumpet */}
        <path
          d="M10.4 33 C9.6 26, 7.8 18, 6.8 12.4 L19.6 12.4 C18.6 18, 17 26, 16.2 33 Z"
          fill="url(#tarnokIconTube)"
          stroke="#1A151C"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M9.5 13.5 L11.2 27.5 M16.8 13.5 L15.2 27.5 M8.5 16.8 Q13.2 18.6 18 16.8 M9.4 21.5 Q13.2 23 17.2 21.5" fill="none" stroke="#BE123C" strokeWidth="1.1" strokeLinecap="round" />
        {/* Glossy magenta-burgundy rolled peristome */}
        <ellipse cx="13.2" cy="12.4" rx="6.6" ry="2.4" fill="#500724" stroke="#1A151C" strokeWidth="1.9" />
        <path d="M7.2 12.8 Q13.2 15.5 19.2 12.8" fill="none" stroke="#DB2777" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // sarracenia_flava_rugelii — Golden-chartreuse trumpet + flat parasol hood + iconic burgundy cut-throat blotch
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rugeliiIconTube" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#65A30D" />
          <stop offset="48%" stopColor="#BEF264" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>
      {/* Broad flat-arched horizontal golden parasol operculum */}
      <path
        d="M8.5 10.5 C7.5 4.8, 15.5 3.4, 24 4.2 C29.5 4.8, 30.2 9.4, 25.5 10.8 C21 11.8, 12.5 11.6, 8.5 10.5 Z"
        fill="#FEF08A"
        stroke="#1A151C"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M12.5 7.4 Q19 6.6 25.5 7.6" fill="none" stroke="#A3E635" strokeWidth="1.4" strokeLinecap="round" />
      {/* Wide-throated golden-chartreuse trumpet (clean vein-free yellow body) */}
      <path
        d="M13.6 33 C12.5 26, 10.2 18, 9 12.2 L26.8 12.2 C25.6 18, 23.2 26, 22 33 Z"
        fill="url(#rugeliiIconTube)"
        stroke="#1A151C"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      {/* Lime-olive ventral wing */}
      <path d="M17.8 15.5 L17.8 32" stroke="#65A30D" strokeWidth="2" strokeLinecap="round" />
      {/* Rolled golden peristome lip */}
      <ellipse cx="17.9" cy="12.2" rx="9" ry="3" fill="#4C0519" stroke="#1A151C" strokeWidth="2.1" />
      {/* ICONIC velvety blood-burgundy "cut-throat" blotch right below throat column */}
      <path
        d="M13.2 12.6 Q17.9 19.8 22.6 12.6 Q17.9 14.4 13.2 12.6 Z"
        fill="#881337"
        stroke="#4C0519"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M9.6 12.7 Q17.9 15.6 26.2 12.7" fill="none" stroke="#EAB308" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const CompanionIconSvg: React.FC<{ id: CompanionId; className?: string }> = ({
  id,
  className = 'w-14 h-14',
}) => {
  if (id === 'ranita_tucu') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Folded muscular Z-shaped amphibian hind legs with adhesive toe pads */}
        <path d="M15 47 C6 45, 7 34, 15 35 C12 43, 18 48, 22 50" fill="#2FA852" stroke="#1A151C" strokeWidth="3" strokeLinejoin="round" />
        <path d="M49 47 C58 45, 57 34, 49 35 C52 43, 46 48, 42 50" fill="#2FA852" stroke="#1A151C" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="10" cy="51" r="2.4" fill="#6EE787" stroke="#1A151C" strokeWidth="1.8" />
        <circle cx="15" cy="53" r="2.4" fill="#6EE787" stroke="#1A151C" strokeWidth="1.8" />
        <circle cx="54" cy="51" r="2.4" fill="#6EE787" stroke="#1A151C" strokeWidth="1.8" />
        <circle cx="49" cy="53" r="2.4" fill="#6EE787" stroke="#1A151C" strokeWidth="1.8" />
        {/* Amphibian torso + sloped snout */}
        <path
          d="M15 42 C13 28, 22 21, 32 21 C42 21, 51 28, 49 42 C48 51, 40 53, 32 53 C24 53, 16 51, 15 42 Z"
          fill="#4ADE80"
          stroke="#1A151C"
          strokeWidth="3.2"
        />
        {/* Vocal sac throat & Tucumán crimson neckerchief scarf */}
        <ellipse cx="32" cy="46.5" rx="11.5" ry="5.2" fill="#ECFDF5" />
        <path d="M19 42.5 Q32 48.5 45 42.5 L42 47.5 Q32 52 22 47.5 Z" fill="#E11D48" stroke="#1A151C" strokeWidth="2.1" strokeLinejoin="round" />
        {/* Circular tympanum (eardrum discs) + nostrils + wide amphibian mouth */}
        <circle cx="18.5" cy="34.5" r="3" fill="#2B8E4A" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="45.5" cy="34.5" r="3" fill="#2B8E4A" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="28.5" cy="32.5" r="1.2" fill="#1A151C" />
        <circle cx="35.5" cy="32.5" r="1.2" fill="#1A151C" />
        <path d="M21 37 Q32 41.5 43 37" fill="none" stroke="#1A151C" strokeWidth="2.3" strokeLinecap="round" />
        {/* Articulated forelimbs with adhesive toe pads */}
        <path d="M22 45 L19 54 M42 45 L45 54" stroke="#1A151C" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M22 45 L19 54 M42 45 L45 54" stroke="#4ADE80" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="17" cy="55" r="2.2" fill="#86EFAC" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="21" cy="55.5" r="2.2" fill="#86EFAC" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="43" cy="55.5" r="2.2" fill="#86EFAC" stroke="#1A151C" strokeWidth="1.6" />
        <circle cx="47" cy="55" r="2.2" fill="#86EFAC" stroke="#1A151C" strokeWidth="1.6" />
        {/* Dorsal golden-irised amphibian eyes with authentic horizontal pupils */}
        <circle cx="22.5" cy="21" r="7.5" fill="#FBBF24" stroke="#1A151C" strokeWidth="2.8" />
        <circle cx="41.5" cy="21" r="7.5" fill="#FBBF24" stroke="#1A151C" strokeWidth="2.8" />
        <ellipse cx="22.8" cy="21.2" rx="4.6" ry="2.2" fill="#1A151C" />
        <ellipse cx="41.2" cy="21.2" rx="4.6" ry="2.2" fill="#1A151C" />
        <circle cx="20.5" cy="19" r="1.7" fill="#FFFFFF" />
        <circle cx="39.5" cy="19" r="1.7" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id === 'lagartija_chango') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Tapering banded whip-tail */}
        <path d="M18 42 C7 42, 4 30, 12 22 C15 19, 18 19, 17 22" fill="none" stroke="#1A151C" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M18 42 C7 42, 4 30, 12 22 C15 19, 18 19, 17 22" fill="none" stroke="#F97316" strokeWidth="3.8" strokeLinecap="round" />
        <path d="M8 34 L11 33 M8.5 27 L11.5 27.5" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
        {/* 4 sprawling pentadactyl limbs with splayed toes */}
        <g fill="none" stroke="#1A151C" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 44 L17 51 L13 53 M17 51 L18 55" />
          <path d="M36 44 L40 51 L45 53 M40 51 L39 55" />
        </g>
        <g fill="none" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 44 L17 51 L13 53 M17 51 L18 55" />
          <path d="M36 44 L40 51 L45 53 M40 51 L39 55" />
        </g>
        {/* Elongated tapering scaled torso + distinct neck */}
        <path
          d="M17 42 C18 33, 28 31, 39 33 C43 34, 44 43, 38 45 C29 47, 19 46, 17 42 Z"
          fill="#FB923C"
          stroke="#1A151C"
          strokeWidth="3"
        />
        <ellipse cx="29" cy="43" rx="9" ry="2.6" fill="#FEF3C7" />
        {/* Dorsal dark scale bands */}
        <path d="M23 35 Q25 38 23 40 M29 34 Q31 37.5 29 40 M35 35 Q36.5 38 35 40" fill="none" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
        {/* Wedge-shaped reptile head with supraorbital ridge, ear opening & golden iris */}
        <path
          d="M36 33 C39 25, 48 24, 58 31.5 C59.5 33, 58.5 36.5, 55 38 C48 40, 41 40, 36 37 Z"
          fill="#FB923C"
          stroke="#1A151C"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="40.5" cy="35" r="1.8" fill="#7C2D12" />
        <circle cx="54.2" cy="32" r="1.1" fill="#1A151C" />
        <circle cx="46.5" cy="30.5" r="4.8" fill="#FDE047" stroke="#1A151C" strokeWidth="2.3" />
        <circle cx="47.2" cy="30.5" r="2.2" fill="#1A151C" />
        <circle cx="45.8" cy="29.3" r="1" fill="#FFFFFF" />
        <path d="M43 37.2 Q50 38.5 56.5 35.2" fill="none" stroke="#1A151C" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Tagma 2: Rear chevron-patterned opisthosoma (abdomen) */}
      <ellipse cx="32" cy="24" rx="13.5" ry="11.5" fill="#5B21B6" stroke="#1A151C" strokeWidth="3.1" />
      <path d="M25 22 L32 18 L39 22 M26.5 27.5 L32 24 L37.5 27.5" fill="none" stroke="#C4B5FD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* All 8 jointed arachnid legs (4 pairs emerging strictly from cephalothorax) */}
      <g fill="none" stroke="#1A151C" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        {/* Left legs 1–4 */}
        <path d="M21 34 L12 22 L7 28" />
        <path d="M20 37 L9 32 L5 40" />
        <path d="M20 40 L9 43 L6 52" />
        <path d="M22 43 L14 52 L14 58" />
        {/* Right legs 1–4 */}
        <path d="M43 34 L52 22 L57 28" />
        <path d="M44 37 L55 32 L59 40" />
        <path d="M44 40 L55 43 L58 52" />
        <path d="M42 43 L50 52 L50 58" />
      </g>
      <g fill="none" stroke="#8B5CF6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 34 L12 22 L7 28" />
        <path d="M20 37 L9 32 L5 40" />
        <path d="M20 40 L9 43 L6 52" />
        <path d="M22 43 L14 52 L14 58" />
        <path d="M43 34 L52 22 L57 28" />
        <path d="M44 37 L55 32 L59 40" />
        <path d="M44 40 L55 43 L58 52" />
        <path d="M42 43 L50 52 L50 58" />
      </g>
      {/* Tagma 1: Squared Salticidae cephalothorax (prosoma) */}
      <rect x="19" y="29" width="26" height="19" rx="8.5" fill="#7C3AED" stroke="#1A151C" strokeWidth="3.2" />
      {/* Iridescent teal chelicerae + fuzzy pedipalps */}
      <ellipse cx="29.5" cy="48.5" rx="2.8" ry="3.6" fill="#14B8A6" stroke="#1A151C" strokeWidth="2" />
      <ellipse cx="34.5" cy="48.5" rx="2.8" ry="3.6" fill="#14B8A6" stroke="#1A151C" strokeWidth="2" />
      <path d="M23 44 C20 48, 22 52, 26 51" fill="none" stroke="#DDD6FE" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M41 44 C44 48, 42 52, 38 51" fill="none" stroke="#DDD6FE" strokeWidth="3.4" strokeLinecap="round" />
      {/* Authentic Salticidae 4-eye front row: 2 giant AME + 2 flanking ALE */}
      <circle cx="27" cy="39" r="5" fill="#1A151C" stroke="#DDD6FE" strokeWidth="1.4" />
      <circle cx="37" cy="39" r="5" fill="#1A151C" stroke="#DDD6FE" strokeWidth="1.4" />
      <circle cx="20.8" cy="39.5" r="2.7" fill="#1A151C" stroke="#DDD6FE" strokeWidth="1.1" />
      <circle cx="43.2" cy="39.5" r="2.7" fill="#1A151C" stroke="#DDD6FE" strokeWidth="1.1" />
      {/* Glossy ocular reflections */}
      <circle cx="25.4" cy="37.4" r="1.7" fill="#FFFFFF" />
      <circle cx="35.4" cy="37.4" r="1.7" fill="#FFFFFF" />
      <circle cx="28.6" cy="40.5" r="0.8" fill="#67E8F9" />
      <circle cx="38.6" cy="40.5" r="0.8" fill="#67E8F9" />
      <circle cx="20" cy="38.6" r="0.9" fill="#FFFFFF" />
      <circle cx="42.4" cy="38.6" r="0.9" fill="#FFFFFF" />
    </svg>
  );
};

export const HeartPipSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      d="M12 20.5s-7.5-4.7-9.2-9C1.5 8.1 3.7 4.5 7.2 4.5c2 0 3.7 1.1 4.8 2.8 1.1-1.7 2.8-2.8 4.8-2.8 3.5 0 5.7 3.6 4.4 7-1.7 4.3-9.2 9-9.2 9z"
      fill={filled ? '#F25060' : '#352230'}
      stroke="#1A151C"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {filled && (
      <ellipse cx="7.8" cy="8.8" rx="2.1" ry="1.3" fill="rgba(255,255,255,0.62)" transform="rotate(-32 7.8 8.8)" />
    )}
  </svg>
);

export const WaterDropSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3 C12 3 5 11.2 5 15.2 A7 7 0 0 0 19 15.2 C19 11.2 12 3 12 3 Z"
      fill="#38BDF8"
      stroke="#1A151C"
      strokeWidth="2.4"
    />
    <ellipse cx="9.6" cy="14.5" rx="1.6" ry="3.2" fill="rgba(255,255,255,0.72)" transform="rotate(-16 9.6 14.5)" />
  </svg>
);

export const SunIconSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="5.6" fill="#FFE066" stroke="#1A151C" strokeWidth="2.4" />
    <circle cx="10.4" cy="10.4" r="1.8" fill="#FFFDF5" />
    <path
      d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"
      stroke="#FFE066"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);
