import { useSiteContent } from '../context/SiteContentContext';
import { isHolidayGarlandEnabled } from './holiday-config.js';

const GARLAND_BULBS = [
  // Arco 1: M0 3 Q150 20 300 3
  { x: 45, capY: 5.3, cy: 11.6, color: 'gold', phase: 'a' },
  { x: 114, capY: 9, cy: 15.3, color: 'ruby', phase: 'b' },
  { x: 186, capY: 9, cy: 15.3, color: 'warm', phase: 'c' },
  { x: 255, capY: 5.3, cy: 11.6, color: 'pine', phase: 'a' },
  // Arco 2: Q450 20 600 3
  { x: 345, capY: 5.3, cy: 11.6, color: 'ruby', phase: 'b' },
  { x: 414, capY: 9, cy: 15.3, color: 'warm', phase: 'c' },
  { x: 486, capY: 9, cy: 15.3, color: 'gold', phase: 'a' },
  { x: 555, capY: 5.3, cy: 11.6, color: 'pine', phase: 'b' },
  // Arco 3: Q750 20 900 3
  { x: 645, capY: 5.3, cy: 11.6, color: 'warm', phase: 'c' },
  { x: 714, capY: 9, cy: 15.3, color: 'gold', phase: 'a' },
  { x: 786, capY: 9, cy: 15.3, color: 'ruby', phase: 'b' },
  { x: 855, capY: 5.3, cy: 11.6, color: 'pine', phase: 'c' },
  // Arco 4: Q1050 20 1200 3
  { x: 945, capY: 5.3, cy: 11.6, color: 'gold', phase: 'a' },
  { x: 1014, capY: 9, cy: 15.3, color: 'ruby', phase: 'b' },
  { x: 1086, capY: 9, cy: 15.3, color: 'warm', phase: 'c' },
  { x: 1155, capY: 5.3, cy: 11.6, color: 'pine', phase: 'a' },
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
          d="M0 3 Q150 20 300 3 Q450 20 600 3 Q750 20 900 3 Q1050 20 1200 3"
          stroke="#16422c"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M0 3.8 Q150 20.8 300 3.8 Q450 20.8 600 3.8 Q750 20.8 900 3.8 Q1050 20.8 1200 3.8"
          stroke="#276944"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <g className="holiday-garland__caps">
          {GARLAND_BULBS.map((bulb) => (
            <rect
              key={'cap-' + bulb.x}
              x={bulb.x - 1.8}
              y={bulb.capY}
              width="3.6"
              height="3.2"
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
            r="3.5"
          />
        ))}
      </svg>
    </div>
  );
}
