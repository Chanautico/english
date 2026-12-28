import { useMemo, type CSSProperties } from 'react';

/** Gerador determinístico: a árvore nasce igual em toda abertura. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function growTree() {
  const rand = rng(77);
  const layers: string[] = ['', '', '', '', '', '', ''];
  const leaves: [number, number, number][] = [];
  const grow = (x: number, y: number, angle: number, len: number, depth: number) => {
    const bend = (rand() - 0.5) * 0.5;
    const mx = x + Math.cos(angle + bend) * len * 0.5, my = y + Math.sin(angle + bend) * len * 0.5;
    const ex = x + Math.cos(angle) * len, ey = y + Math.sin(angle) * len;
    layers[depth] += `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (depth >= 4) for (let i = 0; i < 2; i++) leaves.push([ex + (rand() - 0.5) * 34, ey + (rand() - 0.5) * 26, 0.7 + rand() * 1.5]);
    if (depth === layers.length - 1) return;
    const n = depth < 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = depth === 0 ? 1.5 : 1.05;
      grow(ex, ey, angle + ((i / (n - 1)) - 0.5) * spread + (rand() - 0.5) * 0.35, len * (0.7 + rand() * 0.16), depth + 1);
    }
  };
  grow(250, 372, -Math.PI / 2, 104, 0);
  // acende da copa mais próxima do tronco para fora
  leaves.sort((a, b) => Math.hypot(a[0] - 250, a[1] - 230) - Math.hypot(b[0] - 250, b[1] - 230));
  return { layers, leaves };
}
const dot = ([x, y, r]: [number, number, number]) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

/** O jogador diante da Árvore Dourada. A copa acende conforme o XP do nível atual. */
export function Hero({ progress, className }: { progress: number; className?: string }) {
  const { layers, leaves } = useMemo(growTree, []);
  const lit = Math.round(leaves.length * progress);
  return (
    <svg viewBox="0 -50 500 550" preserveAspectRatio="xMidYMax slice" className={className} role="img"
      aria-label={`Cavaleiro de capa diante de uma árvore dourada, ${Math.round(progress * 100)}% acesa`}>
      <defs>
        <radialGradient id="h-glow" cx=".5" cy=".45" r=".5"><stop offset="0" stopColor="#ffd970" stopOpacity=".5" /><stop offset=".45" stopColor="#d4af37" stopOpacity=".17" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" /></radialGradient>
        <linearGradient id="h-far" x2="0" y2="1"><stop offset="0" stopColor="#3a3323" /><stop offset="1" stopColor="#1a1922" /></linearGradient>
        <linearGradient id="h-mid" x2="0" y2="1"><stop offset="0" stopColor="#1d1b20" /><stop offset="1" stopColor="#0c0c12" /></linearGradient>
        <linearGradient id="h-cloak" x2="1"><stop offset="0" stopColor="#0b0b11" /><stop offset=".5" stopColor="#1b1a22" /><stop offset="1" stopColor="#08080d" /></linearGradient>
        <linearGradient id="h-steel" x2="1"><stop offset="0" stopColor="#f3e3ae" /><stop offset=".5" stopColor="#8d8671" /><stop offset="1" stopColor="#3b3a40" /></linearGradient>
      </defs>
      <ellipse cx="250" cy="215" rx="290" ry="270" fill="url(#h-glow)" />
      {/* ruínas distantes */}
      <path fill="url(#h-far)" d="M-20 400V330h16v-14h8v14h12v-62l14-26 14 26v40h20v-22h8v22h10v-52l11-24 11 24v84l60 26V430H-20zM520 400V318h-14v-16h-8v16h-14v-70l-14-30-14 30v56h-18v-24l-10-20-10 20v44h-22v-14h-8v14l-46 32V430H520z" />
      {/* árvore */}
      <g fill="none" stroke="#ffdf86" strokeLinecap="round">
        <path d="M250 268C243 320 238 360 214 398M250 268C257 320 262 360 288 398M250 280V398M246 300C232 350 214 376 184 396M254 300C268 350 286 376 316 396" strokeWidth="7" strokeOpacity=".75" />
        {layers.map((d, i) => <path key={i} d={d} strokeWidth={[11, 6.5, 4, 2.4, 1.5, 0.9, 0.6][i]} strokeOpacity={[1, 0.95, 0.85, 0.7, 0.55, 0.45, 0.35][i]} />)}
      </g>
      <path fill="#8b7332" fillOpacity=".5" d={leaves.slice(lit).map(dot).join('')} />
      <path fill="#ffe9a8" d={leaves.slice(0, lit).map(dot).join('')} />
      {/* colinas */}
      <path fill="url(#h-mid)" d="M-20 412C60 384 120 396 180 392S320 380 380 394 470 392 520 408V520H-20z" />
      <path fill="#d4af37" fillOpacity=".35" d="M120 394C180 392 210 390 250 388S330 384 380 394C330 389 290 390 250 392S180 395 120 394z" />
      <path fill="#0a0a0f" d="M-20 452C70 424 160 446 250 432S430 436 520 446V520H-20z" />
      {/* lápides e espadas fincadas */}
      <g fill="#0a0a0f"><path d="M74 440v-24q8-9 16 0v24zM396 440v-20q9-10 18 0v20zM132 440l-2-40h-6v-3h6v-9h3v9h6v3h-6l2 40zM350 438l5-34-6-1 .5-3 6 1 1.5-9 3 .5-1.500 9 6 1-.5 3-6-1-5 34z" /></g>
      {/* cavaleiro, de costas */}
      <path fill="url(#h-steel)" d="M203 366l5 0 1 96-3.500 10-3.500-10zM192 362h27v5h-27zM203 340h5v23h-5z" />
      <circle cx="205.500" cy="338" r="4" fill="#d4af37" />
      <path fill="url(#h-cloak)" d="M250 312c-12 0-18 10-18 22 0 6 1 9 3 12-16 5-24 14-27 30-4 27-7 60-16 96 12 4 20-3 28 1s16 4 26 0 18 4 28 0 18 3 30-2c-10-34-12-68-17-94-3-17-10-26-27-31 2-3 3-7 3-12 0-12-3-22-13-22z" />
      <path fill="none" stroke="#e7c766" strokeWidth="1.600" strokeLinecap="round" strokeOpacity=".9" d="M235 325c3-9 8-13 15-13s12 5 13 18M264 346c16 5 24 14 27 31 5 26 7 58 16 90M235 346c-14 4-23 12-26 26" />
      <path fill="none" stroke="#34313a" strokeWidth="1.500" d="M240 362c-3 34-6 70-14 106M254 360c0 36 0 72 2 112M268 364c4 34 8 70 18 104" />
      <path fill="#0b0b11" d="M213 372c-8 1-14-4-13-12l12-2 8 8z" />
    </svg>
  );
}

/** Fogueira em camada própria, no mesmo enquadramento do Hero: só a chama é redesenhada, não a árvore. */
export function Bonfire({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -50 500 550" preserveAspectRatio="xMidYMax slice" aria-hidden className={className}>
      <defs><radialGradient id="f-glow"><stop offset="0" stopColor="#ffd970" stopOpacity=".55" /><stop offset=".4" stopColor="#e0a63a" stopOpacity=".2" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" /></radialGradient></defs>
      <circle className="fire-glow" cx="318" cy="424" r="82" fill="url(#f-glow)" />
      <ellipse cx="318" cy="440" rx="46" ry="11" fill="#ffd970" fillOpacity=".2" />
      <path className="flame flame-slow" d="M318 440c-14-5-16-15-12-25 1 12 6 17 12 25zm0 0c12-4 17-11 16-21-2 10-8 14-16 21z" fill="#f4c65a" />
      <path className="flame" d="M318 440C308 424 326 416 317 398 334 412 330 426 318 440z" fill="#ffe9a8" />
    </svg>
  );
}

/** Brasas subindo e névoa rente ao chão. Só transform e opacity, para rodar leve no celular. */
export function Atmosphere() {
  const embers = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 16 }, () => {
      const size = 1.5 + r() * 2.5;
      const life = 9 + r() * 9;
      return {
        left: `${8 + r() * 84}%`, width: size, height: size, animationDuration: `${life}s`, animationDelay: `${-r() * life}s`,
        '--drift': `${(r() - 0.5) * 70}px`, '--peak': 0.25 + r() * 0.35,
      } as CSSProperties;
    });
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="mist" /><div className="mist mist-back" />
      {embers.map((style, i) => <i key={i} className="ember" style={style} />)}
    </div>
  );
}

export const FlameIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0 overflow-visible">
    <path className="flame flame-slow" d="M12 22c-5 0-8-3.200-8-7.500C4 10 8 8 8.500 3c3 1.500 4.500 4 4.500 6.500 1-.8 1.600-2 1.600-3.500C18 8 20 11 20 14.500 20 18.800 17 22 12 22z" fill="currentColor" />
    <path className="flame" d="M12 21c-2.600 0-4.200-1.700-4.200-4 0-2.600 2.400-3.700 3-6.500 3 1.800 5.400 3.700 5.400 6.500 0 2.300-1.600 4-4.200 4z" fill="#b3400f" fillOpacity=".75" />
  </svg>
);

/** Fundo fixo: céu noturno, brasas e montanhas. */
export function Backdrop() {
  const { stars, embers } = useMemo(() => {
    const r = rng(9);
    const pts = (n: number, y0: number, y1: number, size: number) =>
      Array.from({ length: n }, () => dot([r() * 1400, y0 + r() * (y1 - y0), 0.5 + r() * size])).join('');
    return { stars: pts(110, 0, 560, 0.8), embers: pts(46, 380, 900, 1.6) };
  }, []);
  return (
    <svg aria-hidden viewBox="0 0 1400 900" preserveAspectRatio="xMidYMax slice" className="pointer-events-none fixed inset-0 -z-10 size-full">
      <defs>
        <linearGradient id="b-sky" x2="0" y2="1"><stop offset="0" stopColor="#0a0a0f" /><stop offset=".6" stopColor="#11131d" /><stop offset="1" stopColor="#231e1a" /></linearGradient>
      </defs>
      <path fill="url(#b-sky)" d="M0 0h1400v900H0z" />
      <path fill="#aeb9cf" fillOpacity=".5" d={stars} />
      <path fill="#171820" d="M0 700l110-120 70 60 130-170 90 110 80-60 140 150 120-90 110 80 150-190 100 120 90-70 210 180v200H0z" />
      <path fill="#0f1017" d="M0 790l140-80 120 50 170-100 160 90 190-60 160 70 180-110 280 140v110H0z" />
      <path fill="#d4af37" fillOpacity=".4" d={embers} />
    </svg>
  );
}
