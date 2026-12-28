import { useId } from 'react';
import { ATTR_META } from './meta';
import { attrXpToNext, xpToNext } from './rules';
import { ATTRS, type State } from './schema';

const LEAF = 'M0-20C-8-34-45-46-45-76C-45-101-18-110 0-88C18-110 45-101 45-76C45-46 8-34 0-20Z';
const R = 134;

/** Selo do Grimório: trevo de quatro folhas, uma por atributo, preenchidas pelo XP. O aro dourado é o XP geral. */
export function Sigil({ s, className }: { s: State; className?: string }) {
  const id = useId();
  const pct = s.player.xp / xpToNext(s.player.level);
  const around = 2 * Math.PI * R;
  const label = `Nível ${s.player.level}. ` + ATTRS.map((a) => `${ATTR_META[a].name} nível ${s.attributes[a].level}`).join(', ');
  return (
    <svg viewBox="-160 -160 320 320" className={className} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}c`}><path d={LEAF} /></clipPath>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="110">
          <stop offset="0" stopColor="#00617a" /><stop offset="1" stopColor="#00d4ff" />
        </radialGradient>
        <radialGradient id={`${id}b`}>
          <stop offset="0" stopColor="#d4af37" stopOpacity=".2" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="158" fill={`url(#${id}b)`} />
      {/* marcações rúnicas */}
      {Array.from({ length: 72 }, (_, i) => (
        <path key={i} d={i % 18 === 9 ? 'M0-158l5 8-5 8-5-8z' : i % 6 === 3 ? 'M0-155v10' : 'M0-151v5'}
          transform={`rotate(${i * 5})`} stroke="#d4af37" strokeOpacity=".65" fill={i % 18 === 9 ? '#d4af37' : 'none'} />
      ))}
      <circle r={R} fill="none" stroke="#272735" strokeWidth="6" />
      <circle className="ring-fill" r={R} fill="none" stroke="#d4af37" strokeWidth="6" strokeDasharray={`${around * pct} ${around}`} transform="rotate(-90)" />
      <circle r="125" fill="none" stroke="#d4af37" strokeOpacity=".35" />
      {ATTRS.map((a, i) => {
        const { level, xp } = s.attributes[a];
        const angle = i * 90 + 45;
        const rad = ((angle - 90) * Math.PI) / 180;
        const Icon = ATTR_META[a].icon;
        const x = Math.cos(rad) * 73;
        const y = Math.sin(rad) * 73;
        return (
          <g key={a}>
            <g transform={`rotate(${angle})`}>
              <path d={LEAF} fill="#0e1a22" />
              <g clipPath={`url(#${id}c)`}>
                <circle className="leaf-fill" r={24 + (xp / attrXpToNext(level)) * 82} fill={`url(#${id}g)`} fillOpacity=".62" />
                <path d="M0-20V-88M0-44L-22-62M0-44L22-62" stroke="#d4af37" strokeOpacity=".4" fill="none" />
              </g>
              <path d={LEAF} fill="none" stroke="#d4af37" strokeWidth="2" />
            </g>
            <Icon x={x - 11} y={y - 21} width={22} height={22} color="#fff" />
            <text x={x} y={y + 19} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="600">{level}</text>
          </g>
        );
      })}
      <circle r="32" fill="#0a0a0f" stroke="#d4af37" strokeWidth="2.5" />
      <text y="11" textAnchor="middle" className="font-title" fill="#d4af37" fontSize="31" fontWeight="600">{s.player.level}</text>
    </svg>
  );
}
