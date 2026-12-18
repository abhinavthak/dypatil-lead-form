import type { ReactNode } from 'react';

/** Countries offered in the phone field's country code picker, most common first. */
export interface Country {
  iso: CountryIso;
  name: string;
  /** Dial code without "+". */
  dial: string;
  /** Digits in a national mobile number (without the dial code or a leading 0). */
  length: number;
  /** Extra check on the national number, e.g. Indian mobiles start 6–9. */
  pattern?: RegExp;
}

export type CountryIso = 'IN' | 'GB' | 'AE' | 'US' | 'CA' | 'SG' | 'SA' | 'QA' | 'AU' | 'NP' | 'OM' | 'KW';

export const COUNTRIES: Country[] = [
  { iso: 'IN', name: 'India', dial: '91', length: 10, pattern: /^[6-9]/ },
  { iso: 'GB', name: 'United Kingdom', dial: '44', length: 10, pattern: /^7/ },
  { iso: 'AE', name: 'United Arab Emirates', dial: '971', length: 9, pattern: /^5/ },
  { iso: 'US', name: 'United States', dial: '1', length: 10 },
  { iso: 'CA', name: 'Canada', dial: '1', length: 10 },
  { iso: 'SG', name: 'Singapore', dial: '65', length: 8, pattern: /^[89]/ },
  { iso: 'SA', name: 'Saudi Arabia', dial: '966', length: 9, pattern: /^5/ },
  { iso: 'QA', name: 'Qatar', dial: '974', length: 8 },
  { iso: 'AU', name: 'Australia', dial: '61', length: 9, pattern: /^4/ },
  { iso: 'NP', name: 'Nepal', dial: '977', length: 10, pattern: /^9/ },
  { iso: 'OM', name: 'Oman', dial: '968', length: 8 },
  { iso: 'KW', name: 'Kuwait', dial: '965', length: 8 },
];

export const countryOf = (iso: CountryIso) => COUNTRIES.find((c) => c.iso === iso) ?? COUNTRIES[0];

export const isValidPhone = (digits: string, c: Country) => digits.length === c.length && /^\d+$/.test(digits) && (!c.pattern || c.pattern.test(digits));

/** "+91 98765 43210" for India, "+971 501234567" style for the rest. */
export function formatPhone(digits: string, dial = '91') {
  if (dial === '91') return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return `+${dial} ${digits}`;
}

// Simplified flags drawn as SVG (no emoji), 18×12.
const zigzag = (x: number, w: number, teeth: number) => {
  const h = 12 / teeth;
  const pts = [`${x},0`];
  for (let i = 0; i < teeth; i++) pts.push(`${x + w},${i * h + h / 2}`, `${x},${(i + 1) * h}`);
  return pts.join(' ');
};

const FLAGS: Record<CountryIso, ReactNode> = {
  IN: (
    <>
      <rect width="18" height="4" fill="#FF9933" />
      <rect y="4" width="18" height="4" fill="#fff" />
      <rect y="8" width="18" height="4" fill="#138808" />
      <circle cx="9" cy="6" r="1.5" fill="none" stroke="#000080" strokeWidth="0.55" />
    </>
  ),
  GB: (
    <>
      <rect width="18" height="12" fill="#012169" />
      <path d="M0 0L18 12M18 0L0 12" stroke="#fff" strokeWidth="2.4" />
      <path d="M0 0L18 12M18 0L0 12" stroke="#C8102E" strokeWidth="0.9" />
      <path d="M9 0V12M0 6H18" stroke="#fff" strokeWidth="3.6" />
      <path d="M9 0V12M0 6H18" stroke="#C8102E" strokeWidth="2" />
    </>
  ),
  AE: (
    <>
      <rect x="4" width="14" height="4" fill="#00732F" />
      <rect x="4" y="4" width="14" height="4" fill="#fff" />
      <rect x="4" y="8" width="14" height="4" fill="#000" />
      <rect width="4.5" height="12" fill="#FF0000" />
    </>
  ),
  US: (
    <>
      <rect width="18" height="12" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 12) / 13} width="18" height={12 / 13} fill="#B22234" />
      ))}
      <rect width="7.6" height={(12 * 7) / 13} fill="#3C3B6E" />
    </>
  ),
  CA: (
    <>
      <rect width="18" height="12" fill="#fff" />
      <rect width="4.5" height="12" fill="#D52B1E" />
      <rect x="13.5" width="4.5" height="12" fill="#D52B1E" />
      <polygon
        fill="#D52B1E"
        points="9,2.4 9.7,3.8 10.6,3.4 10.2,5.6 11.5,4.6 11.8,5.4 12.8,5.2 12.4,6.4 13,6.8 11,8.3 11.2,9 9.3,8.8 9.3,10.4 8.7,10.4 8.7,8.8 6.8,9 7,8.3 5,6.8 5.6,6.4 5.2,5.2 6.2,5.4 6.5,4.6 7.8,5.6 7.4,3.4 8.3,3.8"
      />
    </>
  ),
  SG: (
    <>
      <rect width="18" height="6" fill="#EF3340" />
      <rect y="6" width="18" height="6" fill="#fff" />
      <circle cx="4" cy="3" r="2.1" fill="#fff" />
      <circle cx="4.8" cy="3" r="1.9" fill="#EF3340" />
      {[
        [6.6, 1.7],
        [7.6, 2.5],
        [7.2, 3.8],
        [6, 3.8],
        [5.6, 2.5],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="0.38" fill="#fff" />
      ))}
    </>
  ),
  SA: (
    <>
      <rect width="18" height="12" fill="#006C35" />
      <rect x="4" y="3.6" width="10" height="1.3" rx="0.65" fill="#fff" />
      <rect x="5.5" y="5.6" width="7" height="0.9" rx="0.45" fill="#fff" />
      <rect x="4.5" y="7.8" width="9" height="0.6" fill="#fff" />
      <rect x="12.9" y="7.3" width="0.6" height="1.5" fill="#fff" />
    </>
  ),
  QA: (
    <>
      <rect width="18" height="12" fill="#8A1538" />
      <polygon fill="#fff" points={`0,0 ${zigzag(5, 1.8, 9)} 0,12`} />
    </>
  ),
  AU: (
    <>
      <rect width="18" height="12" fill="#012169" />
      <path d="M0 0L9 6M9 0L0 6" stroke="#fff" strokeWidth="1.2" />
      <path d="M4.5 0V6M0 3H9" stroke="#fff" strokeWidth="1.8" />
      <path d="M4.5 0V6M0 3H9" stroke="#C8102E" strokeWidth="1" />
      <circle cx="4.5" cy="9.2" r="1" fill="#fff" />
      <circle cx="13.5" cy="2.6" r="0.55" fill="#fff" />
      <circle cx="11.6" cy="5.6" r="0.55" fill="#fff" />
      <circle cx="15.6" cy="5" r="0.55" fill="#fff" />
      <circle cx="13.5" cy="9.6" r="0.55" fill="#fff" />
    </>
  ),
  NP: (
    <>
      <rect width="18" height="12" fill="#fff" />
      <path d="M4 0.6L13 6H7L13 11.4H4Z" fill="#DC143C" stroke="#003893" strokeWidth="0.8" strokeLinejoin="round" />
      <circle cx="6.4" cy="4" r="0.8" fill="#fff" />
      <circle cx="6.4" cy="8.8" r="1" fill="#fff" />
    </>
  ),
  OM: (
    <>
      <rect width="18" height="12" fill="#DB161B" />
      <rect x="5" width="13" height="4" fill="#fff" />
      <rect x="5" y="8" width="13" height="4" fill="#008000" />
    </>
  ),
  KW: (
    <>
      <rect width="18" height="4" fill="#007A3D" />
      <rect y="4" width="18" height="4" fill="#fff" />
      <rect y="8" width="18" height="4" fill="#CE1126" />
      <polygon points="0,0 5,4 5,8 0,12" fill="#000" />
    </>
  ),
};

export function Flag({ iso }: { iso: CountryIso }) {
  return (
    <svg className="lf-flagsvg" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
      <clipPath id={`lf-flag-${iso}`}>
        <rect width="18" height="12" rx="1.8" />
      </clipPath>
      <g clipPath={`url(#lf-flag-${iso})`}>{FLAGS[iso]}</g>
      <rect x="0.25" y="0.25" width="17.5" height="11.5" rx="1.6" fill="none" stroke="rgba(0,0,0,.12)" strokeWidth="0.5" />
    </svg>
  );
}
