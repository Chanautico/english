import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Step, Track } from '../data/types';
import { useStore, usePracticeTimer } from '../store/store';
import { usePitch } from '../hooks/usePitch';
import type { PitchResult } from '../audio/pitch';
import { getCtx, unlockAudio } from '../audio/engine';
import { click, createBus, playPlucked, playTone, strum } from '../audio/synth';
import { CHORDS, GUITAR_STRINGS, chordFreqs, freqToMidi, midiToFreq, midiToName, parseNote } from '../music/theory';
import { Staff } from './Notation';
import { GuitarBoard, ChordDiagram, type GMark } from './Boards';
import { Btn, Card, Icon, Progress, RichText } from './ui';

type S<T extends Step['type']> = Extract<Step, { type: T }>;

// ---------- Partitura para ouvir ----------
export function StaffStep({ step, track }: { step: S<'staff'>; track: Track }) {
  const { s } = useStore();
  const [cur, setCur] = useState(-1);
  const bus = useRef<ReturnType<typeof createBus> | null>(null);
  const timers = useRef<number[]>([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; bus.current?.kill(); bus.current = null; setCur(-1); };
  useEffect(() => stop, []);
  const play = async () => {
    await unlockAudio();
    stop();
    const c = getCtx();
    bus.current = createBus();
    const spb = 60 / 80;
    let t = c.currentTime + 0.1;
    step.notes.forEach((n, k) => {
      const p = parseNote(n.n);
      if (p) playTone(track, midiToFreq(p.midi, s.settings.a4), t, n.d * spb * 0.92, 0.6, bus.current!.node);
      timers.current.push(window.setTimeout(() => setCur(k), (t - c.currentTime) * 1000));
      t += n.d * spb;
    });
    timers.current.push(window.setTimeout(() => setCur(-1), (t - c.currentTime) * 1000));
  };
  const tap = async (k: number) => {
    await unlockAudio();
    setCur(k);
    const p = parseNote(step.notes[k].n);
    if (p) playTone(track, midiToFreq(p.midi, s.settings.a4), 0, 0.9, 0.6);
  };
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <Staff notes={step.notes} meter={step.meter ?? '4/4'} cur={cur} onTap={tap} bowMarks={false} />
      <p className="text-sm text-mute mt-2">Toque em uma nota da pauta para ouvir.</p>
      <Btn variant="primary" onClick={cur >= 0 ? stop : play} className="w-full min-h-14 text-lg mt-3">
        <Icon name={cur >= 0 ? 'stop' : 'ear'} /> {cur >= 0 ? 'Parar' : 'Ouvir tudo'}
      </Btn>
    </Card>
  );
}

// ---------- Jogo de leitura ----------
export function StaffQuizStep({ step, track, onOk }: { step: S<'staffquiz'>; track: Track; onOk: () => void }) {
  const { s } = useStore();
  const pool = useMemo(() => step.pool.map((n) => ({ n, p: parseNote(n)! })).filter((x) => x.p), [step.pool]);
  const names = useMemo(() => [...new Set(pool.map((x) => x.p.pt))], [pool]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => pool[Math.floor(Math.random() * pool.length)]);
  const [picked, setPicked] = useState<string | null>(null);
  const options = useMemo(() => {
    const others = names.filter((x) => x !== q.p.pt).sort(() => Math.random() - 0.5).slice(0, 3);
    return [...others, q.p.pt].sort(() => Math.random() - 0.5);
  }, [q, names]);
  const done = round >= step.rounds;
  useEffect(() => { if (done && score >= Math.ceil(step.rounds * 0.7)) onOk(); }, [done, score, step.rounds, onOk]);

  const answer = async (opt: string) => {
    if (picked) return;
    setPicked(opt);
    if (opt === q.p.pt) setScore((x) => x + 1);
    await unlockAudio();
    playTone(track, midiToFreq(q.p.midi, s.settings.a4), 0, 0.8, 0.6);
    window.setTimeout(() => {
      setPicked(null);
      setRound((r) => r + 1);
      let nq = q;
      while (pool.length > 1 && nq.n === q.n) nq = pool[Math.floor(Math.random() * pool.length)];
      setQ(nq);
    }, 900);
  };

  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      {step.body && <RichText text={step.body} className="mb-3" />}
      {done ? (
        <div className={`rounded-2xl p-4 ${score >= Math.ceil(step.rounds * 0.7) ? 'bg-ok/10 text-ok' : 'bg-warn/10 text-warn'}`}>
          <div className="text-xl font-bold">{score}/{step.rounds} acertos</div>
          <p className="text-ink/80">{score >= Math.ceil(step.rounds * 0.7) ? 'Ótima leitura!' : 'Faça mais uma rodada: a meta é 70%.'}</p>
          <Btn className="mt-3" onClick={() => { setRound(0); setScore(0); }}>Jogar de novo</Btn>
        </div>
      ) : (
        <>
          <div className="flex justify-between text-sm text-mute mb-2"><span>Rodada {round + 1}/{step.rounds}</span><span>{score} acertos</span></div>
          <div className="max-w-xs mx-auto"><Staff notes={[{ n: 'r', d: 0.5 }, { n: q.n, d: 1 }]} bowMarks={false} /></div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {options.map((o) => (
              <Btn key={o} onClick={() => answer(o)} className={`min-h-14 text-xl font-bold ${picked ? (o === q.p.pt ? '!bg-ok !text-ebony' : o === picked ? '!bg-bad/40' : 'opacity-60') : ''}`}>{o}</Btn>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

// ---------- Nota longa / vibrato / bend com gráfico ----------
interface Sample { t: number; c: number | null }

export function HoldStep({ step, track, onOk }: { step: S<'hold'>; track: Track; onOk: () => void }) {
  const { s } = useStore();
  const target = parseNote(step.note)!;
  const from = step.from ? parseNote(step.from) : null;
  const [on, setOn] = useState(false);
  const [held, setHeld] = useState(0);
  const [best, setBest] = useState(0);
  const [cents, setCents] = useState<number | null>(null);
  const [vib, setVib] = useState<{ rate: number; width: number } | null>(null);
  const [success, setSuccess] = useState(false);
  const buf = useRef<Sample[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const holdStart = useRef<number | null>(null);
  const lastGood = useRef(0);
  usePracticeTimer(on);

  const tolStraight = step.vibrato ? 45 : 20;

  const onFrame = useCallback((r: PitchResult | null) => {
    const now = performance.now() / 1000;
    let c: number | null = null;
    if (r) {
      // leitura bruta (sem mediana) para não achatar a onda do vibrato
      c = (freqToMidi(r.raw ?? r.freq, s.settings.a4) - target.midi) * 100;
      if (Math.abs(c) > 600) c = null; // outra nota
    }
    buf.current.push({ t: now, c });
    while (buf.current.length && now - buf.current[0].t > 5) buf.current.shift();
    setCents(c);
    // tempo segurando a nota (tolera falhas de até 0,25 s)
    if (c !== null && Math.abs(c) <= tolStraight) {
      lastGood.current = now;
      if (holdStart.current === null) holdStart.current = now;
    } else if (now - lastGood.current > 0.25) holdStart.current = null;
    const h = holdStart.current === null ? 0 : now - holdStart.current;
    setHeld(h);
    setBest((b) => Math.max(b, h));
    // análise de vibrato nos últimos 2 s
    const win = buf.current.filter((x) => now - x.t <= 2 && x.c !== null) as { t: number; c: number }[];
    if (win.length > 25) {
      const mean = win.reduce((a, x) => a + x.c, 0) / win.length;
      let cross = 0;
      for (let i = 1; i < win.length; i++) if ((win[i - 1].c - mean) * (win[i].c - mean) < 0) cross++;
      const span = win[win.length - 1].t - win[0].t;
      const sorted = win.map((x) => x.c).sort((a, b) => a - b);
      const width = sorted[Math.floor(sorted.length * 0.92)] - sorted[Math.floor(sorted.length * 0.08)];
      setVib({ rate: span > 0 ? cross / 2 / span : 0, width });
    }
  }, [s.settings.a4, target.midi, tolStraight]);

  const { error, ready } = usePitch(on, onFrame);

  // critério de sucesso
  const vibOk = !step.vibrato || (vib !== null && vib.rate >= 3.5 && vib.rate <= 8 && vib.width >= 12 && vib.width <= 90);
  useEffect(() => {
    if (!success && held >= step.seconds && vibOk) { setSuccess(true); onOk(); }
  }, [held, step.seconds, vibOk, success, onOk]);

  // desenho do gráfico
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = canvas.current;
      if (!cv) return;
      const dpr = window.devicePixelRatio || 1;
      const W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      const g = cv.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const range = from ? 260 : 100;
      const yOf = (c: number) => H / 2 - (c / range) * (H / 2);
      g.fillStyle = 'rgba(74,222,128,.14)';
      g.fillRect(0, yOf(tolStraight), W, yOf(-tolStraight) - yOf(tolStraight));
      g.strokeStyle = 'rgba(74,222,128,.8)';
      g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
      if (from) {
        const fc = (from.midi - target.midi) * 100;
        g.strokeStyle = 'rgba(188,174,164,.5)'; g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(0, yOf(fc)); g.lineTo(W, yOf(fc)); g.stroke(); g.setLineDash([]);
      }
      const now = performance.now() / 1000;
      g.strokeStyle = getComputedStyle(cv).getPropertyValue('--acc').trim() || '#f08a4b';
      g.lineWidth = 2.5;
      g.beginPath();
      let pen = false;
      for (const p of buf.current) {
        const x = W - ((now - p.t) / 5) * W;
        if (p.c === null) { pen = false; continue; }
        const y = Math.max(2, Math.min(H - 2, yOf(p.c)));
        if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
      }
      g.stroke();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [on, from, target.midi, tolStraight]);

  const ref = async () => {
    await unlockAudio();
    playTone(track, midiToFreq(target.midi, s.settings.a4), 0, 2, 0.6);
  };
  const nm = midiToName(target.midi);

  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="flex items-end justify-between gap-2 mb-2">
        <div>
          <div className="text-sm text-mute">{from ? `De ${midiToName(from.midi).pt} até` : 'Alvo'}</div>
          <div className="text-3xl font-extrabold">{nm.pt}<span className="text-mute text-lg ml-1">{nm.octave}</span></div>
        </div>
        <div className={`text-3xl font-extrabold tabular-nums ${cents === null ? 'text-mute' : Math.abs(cents) <= tolStraight ? 'text-ok' : 'text-warn'}`}>
          {cents === null ? '—' : `${cents > 0 ? '+' : ''}${Math.round(cents)}¢`}
        </div>
      </div>
      <canvas ref={canvas} className="w-full h-36 rounded-2xl bg-ebony border border-line" aria-label="Gráfico da afinação nos últimos 5 segundos" />
      <div className="mt-3 space-y-1">
        <div className="flex justify-between text-sm"><span>Segurando: {held.toFixed(1)}s / {step.seconds}s</span><span className="text-mute">recorde {best.toFixed(1)}s</span></div>
        <Progress value={held / step.seconds} />
      </div>
      {step.vibrato && (
        <div className="grid grid-cols-2 gap-2 mt-3 text-center">
          <div className={`rounded-2xl border p-2 ${vib && vib.rate >= 3.5 && vib.rate <= 8 ? 'border-ok/60 bg-ok/10' : 'border-line bg-panel2'}`}>
            <div className="text-xl font-bold tabular-nums">{vib ? vib.rate.toFixed(1) : '—'} Hz</div>
            <div className="text-xs text-mute">velocidade (meta 4–7)</div>
          </div>
          <div className={`rounded-2xl border p-2 ${vib && vib.width >= 12 && vib.width <= 90 ? 'border-ok/60 bg-ok/10' : 'border-line bg-panel2'}`}>
            <div className="text-xl font-bold tabular-nums">{vib ? Math.round(vib.width) : '—'}¢</div>
            <div className="text-xs text-mute">largura (meta 15–60)</div>
          </div>
        </div>
      )}
      {success && <div className="mt-3 rounded-2xl bg-ok/10 border border-ok/40 p-3 font-bold text-ok">Conseguiu! Pode continuar ou repetir para melhorar.</div>}
      {error && <p className="text-bad text-sm bg-bad/10 border border-bad/30 rounded-xl p-3 mt-3">{error}</p>}
      <div className="flex gap-2 mt-3">
        <Btn variant={on ? 'danger' : 'primary'} onClick={() => { buf.current = []; setOn((v) => !v); }} className="flex-1 min-h-14 text-lg">
          <Icon name="mic" /> {on ? (ready ? 'Parar' : 'Abrindo…') : 'Começar'}
        </Btn>
        <Btn onClick={ref} className="min-h-14" aria-label="Ouvir a nota alvo"><Icon name="volume" /></Btn>
      </div>
    </Card>
  );
}

// ---------- Dinâmica (p, f, crescendo) ----------
const db = (x: number) => 20 * Math.log10(Math.max(1e-5, x));

export function DynamicsStep({ step, onOk }: { step: S<'dynamics'>; onOk: () => void }) {
  const phases = [
    { k: 'p', label: 'Piano (p): arco leve, perto do espelho', secs: 3 },
    { k: 'f', label: 'Forte (f): mais peso e mais arco, perto do cavalete', secs: 3 },
    { k: 'cresc', label: 'Crescendo: do pianíssimo ao forte', secs: 4 },
  ] as const;
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState<number>(phases[0].secs);
  const [level, setLevel] = useState(-60);
  const [res, setRes] = useState<{ p?: number; f?: number; crescGain?: number }>({});
  const samples = useRef<number[]>([]);
  const phaseRef = useRef(0);
  phaseRef.current = phase;
  usePracticeTimer(on);

  const onFrame = useCallback((_r: PitchResult | null, rms: number) => {
    setLevel(db(rms));
    samples.current.push(rms);
  }, []);
  const { error, ready } = usePitch(on, onFrame);

  useEffect(() => {
    if (!on || !ready) return;
    samples.current = [];
    const ph = phases[phase];
    setLeft(ph.secs);
    const t = window.setInterval(() => setLeft((l) => l - 1), 1000);
    const end = window.setTimeout(() => {
      window.clearInterval(t);
      const xs = samples.current.filter((x) => x > 0.004);
      const avg = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
      if (ph.k === 'cresc') {
        const n = xs.length, q = Math.max(1, Math.floor(n / 4));
        const first = xs.slice(0, q).reduce((a, b) => a + b, 0) / q;
        const last = xs.slice(-q).reduce((a, b) => a + b, 0) / q;
        setRes((r) => ({ ...r, crescGain: n ? db(last) - db(first) : 0 }));
        setOn(false);
      } else {
        setRes((r) => ({ ...r, [ph.k]: avg }));
        setPhase((p) => p + 1);
      }
    }, ph.secs * 1000);
    return () => { window.clearInterval(t); window.clearTimeout(end); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ready, phase]);

  const contrast = res.p && res.f ? db(res.f) - db(res.p) : null;
  const passed = contrast !== null && contrast >= 6 && (res.crescGain ?? 0) >= 6;
  useEffect(() => { if (passed) onOk(); }, [passed, onOk]);

  const start = () => { setRes({}); setPhase(0); setOn(true); };
  const pct = Math.max(0, Math.min(1, (level + 60) / 60));

  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="h-6 rounded-full bg-ebony border border-line overflow-hidden" aria-label="Volume captado">
        <div className="h-full bg-gradient-to-r from-ok via-warn to-bad transition-[width] duration-75" style={{ width: `${pct * 100}%` }} />
      </div>
      <div className="flex justify-between text-xs text-mute mt-1"><span>pp</span><span>mf</span><span>ff</span></div>
      {on && <div className="mt-3 rounded-2xl bg-panel2 border border-line p-3 text-center"><div className="text-lg font-bold">{phases[Math.min(phase, 2)].label}</div><div className="text-3xl font-extrabold tabular-nums">{ready ? Math.max(0, left) : '…'}</div></div>}
      <div className="grid grid-cols-2 gap-2 mt-3 text-center">
        <div className={`rounded-2xl border p-2 ${contrast !== null && contrast >= 6 ? 'border-ok/60 bg-ok/10' : 'border-line bg-panel2'}`}>
          <div className="text-xl font-bold tabular-nums">{contrast === null ? '—' : `${contrast.toFixed(0)} dB`}</div>
          <div className="text-xs text-mute">contraste p → f (meta 6+)</div>
        </div>
        <div className={`rounded-2xl border p-2 ${(res.crescGain ?? 0) >= 6 ? 'border-ok/60 bg-ok/10' : 'border-line bg-panel2'}`}>
          <div className="text-xl font-bold tabular-nums">{res.crescGain === undefined ? '—' : `${res.crescGain.toFixed(0)} dB`}</div>
          <div className="text-xs text-mute">crescendo (meta 6+)</div>
        </div>
      </div>
      {passed && <div className="mt-3 rounded-2xl bg-ok/10 border border-ok/40 p-3 font-bold text-ok">Contraste de dinâmica aprovado!</div>}
      {error && <p className="text-bad text-sm bg-bad/10 border border-bad/30 rounded-xl p-3 mt-3">{error}</p>}
      <Btn variant={on ? 'danger' : 'primary'} onClick={on ? () => setOn(false) : start} className="w-full min-h-14 text-lg mt-3">
        <Icon name="mic" /> {on ? 'Parar' : res.p ? 'Tentar de novo' : 'Começar desafio'}
      </Btn>
      <p className="text-xs text-mute mt-2">Mantenha o celular parado na mesma distância durante o desafio.</p>
    </Card>
  );
}

// ---------- Escalas no braço da guitarra ----------
export function parsePositions(src: string) {
  return src.trim().split(/\s+/).map((t) => {
    const [str, fret] = t.split('/').map(Number);
    const midi = GUITAR_STRINGS.find((g) => g.num === str)!.midi + fret;
    return { string: str, fret, midi };
  });
}

export function ScaleStep({ step }: { step: S<'scale'> }) {
  const { s } = useStore();
  const pos = useMemo(() => parsePositions(step.positions), [step.positions]);
  const sorted = useMemo(() => [...pos].sort((a, b) => a.midi - b.midi || b.string - a.string), [pos]);
  const rootPc = step.root ? parseNote(step.root + '4')!.midi % 12 : null;
  const [active, setActive] = useState(-1);
  const timers = useRef<number[]>([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; setActive(-1); };
  useEffect(() => stop, []);
  const play = async (dir: 1 | -1) => {
    await unlockAudio();
    stop();
    const seq = dir === 1 ? sorted : [...sorted].reverse();
    const c = getCtx();
    const gap = 0.32;
    seq.forEach((p, k) => {
      playPlucked(midiToFreq(p.midi, s.settings.a4), c.currentTime + 0.05 + k * gap, 0.5, 0.6);
      timers.current.push(window.setTimeout(() => setActive(pos.indexOf(p)), (0.05 + k * gap) * 1000));
    });
    timers.current.push(window.setTimeout(() => setActive(-1), (0.1 + seq.length * gap) * 1000));
  };
  const marks: GMark[] = pos.map((p, i) => ({
    stringIndex: 6 - p.string, fret: p.fret, active: i === active ? true : undefined,
    root: rootPc !== null && p.midi % 12 === rootPc, label: rootPc !== null && p.midi % 12 === rootPc ? 'R' : midiToName(p.midi).pt.replace('#', '♯'),
  }));
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="rounded-2xl bg-ebony border border-line p-2"><GuitarBoard marks={marks} /></div>
      <p className="text-xs text-mute mt-1">R (branco) = tônica. Toque nas notas do desenho, de baixo para cima.</p>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <Btn variant="primary" onClick={() => play(1)}><Icon name="ear" size={18} /> Subindo</Btn>
        <Btn onClick={() => play(-1)}><Icon name="ear" size={18} /> Descendo</Btn>
      </div>
    </Card>
  );
}

// ---------- Base para improvisar (jam) ----------
export function JamStep({ step, onOk }: { step: S<'jam'>; onOk: () => void }) {
  const { s } = useStore();
  const [on, setOn] = useState(false);
  const [cur, setCur] = useState(-1);
  const [loops, setLoops] = useState(0);
  const bus = useRef<ReturnType<typeof createBus> | null>(null);
  const timers = useRef<number[]>([]);
  const nextAt = useRef(0);
  usePracticeTimer(on);
  const tokens = (step.pattern ?? '↓ · ↓ ↑ · ↑ ↓ ↑').split(/\s+/);

  const scheduleCycle = useCallback(() => {
    const c = getCtx();
    const spb = 60 / step.bpm;
    const perChord = step.beatsPerChord * spb;
    const tokDur = (4 * spb) / tokens.length; // o padrão descreve 1 compasso 4/4
    let t = Math.max(nextAt.current, c.currentTime + 0.1);
    step.chords.forEach((ch, ci) => {
      const shape = CHORDS[ch];
      const f = chordFreqs(shape, s.settings.a4);
      const startChord = t;
      // baixo: fundamental (nota mais grave do acorde) no tempo 1
      playPlucked(f[0] / (f[0] > 160 ? 2 : 1), startChord, perChord * 0.9, 0.55, bus.current!.node);
      let x = startChord;
      while (x < startChord + perChord - 1e-3) {
        tokens.forEach((tk) => {
          if (x >= startChord + perChord - 1e-3) return;
          if (tk !== '·') strum(f, x, tk === '↓', tokDur * 1.8, bus.current!.node);
          x += tokDur;
        });
      }
      for (let b = 0; b < step.beatsPerChord; b++) click(startChord + b * spb, b === 0 ? 1 : 0, bus.current!.node);
      timers.current.push(window.setTimeout(() => setCur(ci), (startChord - c.currentTime) * 1000));
      t += perChord;
    });
    nextAt.current = t;
    timers.current.push(window.setTimeout(() => {
      setLoops((l) => l + 1);
      scheduleCycle();
    }, (t - c.currentTime - 0.3) * 1000));
  }, [step.bpm, step.beatsPerChord, step.chords, tokens, s.settings.a4]);

  const toggle = async () => {
    if (on) {
      timers.current.forEach(clearTimeout); timers.current = [];
      bus.current?.kill(); bus.current = null; setOn(false); setCur(-1);
      return;
    }
    await unlockAudio();
    bus.current = createBus();
    nextAt.current = 0;
    setLoops(0);
    setOn(true);
    scheduleCycle();
  };
  useEffect(() => () => { timers.current.forEach(clearTimeout); bus.current?.kill(); }, []);
  useEffect(() => { if (loops >= 2) onOk(); }, [loops, onOk]);

  const marks: GMark[] = step.positions ? parsePositions(step.positions).map((p) => ({ stringIndex: 6 - p.string, fret: p.fret, label: midiToName(p.midi).pt.replace('#', '♯') })) : [];
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {step.chords.map((ch, ci) => (
          <div key={ci} className={`shrink-0 rounded-2xl border p-1 transition ${cur === ci ? 'border-[var(--acc)] bg-panel2 scale-105' : 'border-line'}`}>
            <ChordDiagram name={ch} size={70} />
          </div>
        ))}
      </div>
      {marks.length > 0 && (
        <div className="mt-3">
          <div className="text-sm text-mute mb-1">Notas para improvisar</div>
          <div className="rounded-2xl bg-ebony border border-line p-2"><GuitarBoard marks={marks} /></div>
        </div>
      )}
      <Btn variant={on ? 'danger' : 'primary'} onClick={toggle} className="w-full min-h-14 text-lg mt-3">
        <Icon name={on ? 'stop' : 'play'} /> {on ? `Parar base (volta ${loops + 1})` : `Tocar base (${step.bpm} BPM)`}
      </Btn>
      <p className="text-xs text-mute mt-2">Use fones ou abaixe um pouco o volume para ouvir bem a guitarra.</p>
    </Card>
  );
}

