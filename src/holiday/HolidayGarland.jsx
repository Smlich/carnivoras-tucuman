import { useSiteContent } from '../context/SiteContentContext';
import { isHolidayGarlandEnabled } from './holiday-config.js';

const GARLAND_BULBS = [
  // Onda sinusoidal suave y(x) = 8.5 - 4.5 * cos(2*pi*x/300)
  { x: 45, capY: 5.5, cy: 11.0, color: 'gold', phase: 'a' },
  { x: 114, capY: 11.4, cy: 16.9, color: 'ruby', phase: 'b' },
  { x: 186, capY: 11.4, cy: 16.9, color: 'warm', phase: 'c' },
  { x: 255, capY: 5.5, cy: 11.0, color: 'pine', phase: 'a' },
  { x: 345, capY: 5.5, cy: 11.0, color: 'ruby', phase: 'b' },
  { x: 414, capY: 11.4, cy: 16.9, color: 'warm', phase: 'c' },
  { x: 486, capY: 11.4, cy: 16.9, color: 'gold', phase: 'a' },
  { x: 555, capY: 5.5, cy: 11.0, color: 'pine', phase: 'b' },
  { x: 645, capY: 5.5, cy: 11.0, color: 'warm', phase: 'c' },
  { x: 714, capY: 11.4, cy: 16.9, color: 'gold', phase: 'a' },
  { x: 786, capY: 11.4, cy: 16.9, color: 'ruby', phase: 'b' },
  { x: 855, capY: 5.5, cy: 11.0, color: 'pine', phase: 'c' },
  { x: 945, capY: 5.5, cy: 11.0, color: 'gold', phase: 'a' },
  { x: 1014, capY: 11.4, cy: 16.9, color: 'ruby', phase: 'b' },
  { x: 1086, capY: 11.4, cy: 16.9, color: 'warm', phase: 'c' },
  { x: 1155, capY: 5.5, cy: 11.0, color: 'pine', phase: 'a' },
];

export default function HolidayGarland({ variant = 'header' }) {
  const { settings } = useSiteContent();
  if (!isHolidayGarlandEnabled(settings)) {
    return null;
  }

  return (
    <div
      className={'holiday-garland holiday-garland--' + variant}
      data-holiday-only=""
      aria-hidden="true"
    >
      <svg
        className="holiday-garland__svg"
        viewBox="0 0 1200 26"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <path
          className="holiday-garland__cord"
          d="M0 4 C55 4 95 13 150 13 C205 13 245 4 300 4 C355 4 395 13 450 13 C505 13 545 4 600 4 C655 4 695 13 750 13 C805 13 845 4 900 4 C955 4 995 13 1050 13 C1105 13 1145 4 1200 4"
          stroke="#16422c"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M0 4.8 C55 4.8 95 13.8 150 13.8 C205 13.8 245 4.8 300 4.8 C355 4.8 395 13.8 450 13.8 C505 13.8 545 4.8 600 4.8 C655 4.8 695 13.8 750 13.8 C805 13.8 845 4.8 900 4.8 C955 4.8 995 13.8 1050 13.8 C1105 13.8 1145 4.8 1200 4.8"
          stroke="#276944"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <g className="holiday-garland__caps">
          {GARLAND_BULBS.map((bulb) => (
            <rect
              key={'cap-' + bulb.x}
              x={bulb.x - 1.6}
              y={bulb.capY}
              width="3.2"
              height="3.0"
              rx="0.9"
              fill="#234d36"
            />
          ))}
        </g>
        {GARLAND_BULBS.map((bulb) => (
          <circle
            key={'bulb-' + bulb.x}
            className={'holiday-bulb holiday-bulb--' + bulb.color + ' holiday-bulb--' + bulb.phase}
            cx={bulb.x}
            cy={bulb.cy}
            r="3.1"
          />
        ))}
      </svg>
    </div>
  );
}
