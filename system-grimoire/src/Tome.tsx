import type { Attr } from './schema';
import { ATTR_META } from './meta';

const LEATHER: Record<Attr, [string, string]> = {
  vitalidade: ['#1d5b57', '#0b2829'],
  intelecto: ['#2b3f7c', '#111935'],
  fortuna: ['#6b4c1c', '#2c1d0a'],
  disciplina: ['#4b4656', '#1c1a24'],
};
const RAY = 'M0-16L-9-24 0-46 9-24Z';
const SPARK = 'M0-15L-5-22 0-34 5-22Z';

/** Capa de um grimório: estrela-bússola em ouro sobre couro. */
export function Tome({ attr, className }: { attr: Attr; className?: string }) {
  const [light, dark] = LEATHER[attr];
  const Icon = ATTR_META[attr].icon;
  const g = `tome-${attr}`;
  return (
    <svg viewBox="0 0 176 232" className={className} aria-hidden>
      <defs>
        <linearGradient id={g} x2="1" y2="1"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id={`${g}-p`} x2="0" y2="1"><stop offset="0" stopColor="#efe0b6" /><stop offset="1" stopColor="#a08b5b" /></linearGradient>
      </defs>
      <ellipse cx="90" cy="224" rx="78" ry="7" fill="#000" fillOpacity=".5" />
      <path d="M20 16h146v202H20z" fill={dark} />
      <path d="M22 20h139v192H22z" fill={`url(#${g}-p)`} />
      <path d="M158 24v184M154.500 24v184M22 206h138M22 209.500h138" stroke="#6d5c37" strokeOpacity=".6" />
      <path d="M14 6h134q5 0 5 5v187q0 5-5 5H14q-6 0-6-6V12q0-6 6-6z" fill={`url(#${g})`} />
      <path d="M8 12q0-6 6-6h12v197H14q-6 0-6-6z" fill="#000" fillOpacity=".28" />
      <path d="M26 6v197" stroke="#fff" strokeOpacity=".14" />
      <g fill="none" stroke="#d4af37">
        <path d="M8 38h18M8 44h18M8 166h18M8 172h18" strokeWidth="2" />
        <path d="M36 16h107v177H36z" strokeWidth="1.500" />
        <path d="M41 36V21h15M138 36V21h-15M41 173v15h15M138 173v15h-15" strokeWidth="1.500" />
        <circle cx="89.500" cy="104" r="48" /><circle cx="89.500" cy="104" r="51.500" strokeOpacity=".5" strokeDasharray="2 5" />
        <path d="M89.500 32l5 7-5 7-5-7zM89.500 163l5 7-5 7-5-7z" fill="#d4af37" />
      </g>
      <g transform="translate(89.500 104)" fill="#d4af37">
        {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d={RAY} /><path d={SPARK} transform="rotate(45)" fillOpacity=".75" /></g>)}
        <circle r="24" fill="none" stroke="#d4af37" strokeOpacity=".6" />
        <circle r="17" fill={dark} stroke="#d4af37" strokeWidth="2" />
        <Icon x={-10} y={-10} width={20} height={20} color="#ffe9a8" fill="none" />
      </g>
    </svg>
  );
}
