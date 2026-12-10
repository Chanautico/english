import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SeqNote, Track } from '../data/types';
import type { Meter } from '../audio/metronome';
import { noteInfo, withBows, type NoteInfo } from '../music/songTools';
import { analyzeFreq, freqToMidi, midiToFreq, parseNote, violinFingering } from '../music/theory';
import { Staff, TabStrip } from './Notation';
import { getCtx, unlockAudio } from '../audio/engine';
import { click, createBus, playTone } from '../audio/synth';
import type { PitchResult } from '../audio/pitch';
import { usePitch } from '../hooks/usePitch';
import { useStore, usePracticeTimer } from '../store/store';
import { ViolinBoard, GuitarBoard, type VMark, type GMark } from './Boards';
import { Btn, Chip, Icon } from './ui';

type Mode = 'idle' | 'listen' | 'follow' | 'tempo';
type Res = 'hit' | 'miss' | undefined;

interface Props {
  notes: SeqNote[];
  bpm: number;
  meter: Meter;
  track: Track;
  full?: boolean;
  sections?: { name: string; start: number; end: number }[];
  initialTempo?: number;
  pickup?: number;
  keySig?: number;
  onComplete?: (accuracy: number, tempoPct: number, mode: 'follow' | 'tempo' | 'listen') => void;
}

interface Sched { i: number; start: number; end: number }

const MIC_LATENCY = 0.07;

export function NotePractice({ notes: raw, bpm, meter, track, full, sections, initialTempo = 100, pickup = 0, keySig = 0, onComplete }: Props) {
  const { s } = useStore();
  const a4 = s.settings.a4;
  const tol = s.settings.tolerance;
  const notes = useMemo(() => withBows(raw), [raw]);
  const infos = useMemo(() => notes.map((n) => noteInfo(n, track)), [notes, track]);
  const playable = useMemo(() => notes.map((n, i) => (n.n === 'r' ? -1 : i)).filter((i) => i >= 0), [notes]);

  const [cur, setCur] = useState(playable[0] ?? 0);
  const [mode, setMode] = useState<Mode>('idle');
  const [tempo, setTempo] = useState(initialTempo);
  const [loop, setLoop] = useState<{ start: number; end: number } | null>(null);
  const [loopOn, setLoopOn] = useState(false);
  const [picking, setPicking] = useState<null | number>(null); // índice inicial ao marcar trecho
  const [results, setResults] = useState<Res[]>([]);
  const [summary, setSummary] = useState<{ acc: number; hits: number; total: number; mode: Mode } | null>(null);
  const [heard, setHeard] = useState<{ name: string; ok: boolean } | null>(null);
  const [countIn, setCountIn] = useState(false);
  const [showScore, setShowScore] = useState(true);

  const micOn = mode === 'follow' || mode === 'tempo';
  usePracticeTimer(mode !== 'idle');

  const run = useRef<{
    mode: Mode; sched: Sched[]; endAt: number; bus: ReturnType<typeof createBus> | null; raf: number;
    stats: Record<number, { good: number; total: number }>;
    follow: { good: number; wrong: number; missed: Set<number>; hits: number };
  } | null>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const curRef = useRef(cur);
  curRef.current = cur;

  const range = useCallback((): [number, number] => {
    if (loopOn && loop) return [loop.start, loop.end];
    return [0, notes.length];
  }, [loopOn, loop, notes.length]);

  // rola a fita de notas para manter a atual visível
  useEffect(() => {
    const el = chipRefs.current[cur];
    const box = el?.parentElement;
    if (el && box) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [cur]);

  const stopAll = useCallback(() => {
    const r = run.current;
    if (r) {
      cancelAnimationFrame(r.raf);
      r.bus?.kill();
    }
    run.current = null;
    setMode('idle');
    setCountIn(false);
  }, []);
  useEffect(() => stopAll, [stopAll]);

  const finish = useCallback((m: Mode) => {
    const r = run.current;
    if (!r) return;
    const [a, b] = range();
    const idx = playable.filter((i) => i >= a && i < b);
    if (m === 'tempo') {
      const res: Res[] = [];
      let hits = 0;
      idx.forEach((i) => {
        const st = r.stats[i];
        const ok = !!st && st.total > 0 && st.good / st.total >= 0.35;
        res[i] = ok ? 'hit' : 'miss';
        if (ok) hits++;
      });
      setResults(res);
      const acc = idx.length ? hits / idx.length : 0;
      setSummary({ acc, hits, total: idx.length, mode: m });
      onComplete?.(acc, tempo, 'tempo');
    } else if (m === 'follow') {
      const total = idx.length;
      const acc = total ? Math.max(0, (total - r.follow.missed.size) / total) : 0;
      setSummary({ acc, hits: total - r.follow.missed.size, total, mode: m });
      onComplete?.(acc, Math.min(tempo, 50), 'follow');
    } else {
      onComplete?.(1, tempo, 'listen');
    }
  }, [range, playable, tempo, onComplete]);

  /** Agenda uma passada (ouvir ou no tempo). */
  const schedulePass = useCallback((m: Mode, withCountIn: boolean) => {
    const c = getCtx();
    const bus = createBus();
    const spb = 60 / (bpm * (tempo / 100));
    const [a, b] = range();
    let t = c.currentTime + 0.12;
    // contagem: 1 compasso
    if (withCountIn) {
      const sub = meter === '6/8' ? 6 : meter === '3/4' ? 3 : meter === '2/4' ? 2 : 4;
      const step = meter === '6/8' ? spb / 2 : spb;
      for (let k = 0; k < sub; k++) click(t + k * step, k === 0 ? 2 : meter === '6/8' && k === 3 ? 1 : 0, bus.node);
      t += sub * step;
      setCountIn(true);
    }
    const sched: Sched[] = [];
    const start = t;
    for (let i = a; i < b; i++) {
      const n = notes[i];
      const dur = n.d * spb;
      sched.push({ i, start: t, end: t + dur });
      if (n.n !== 'r' && (m === 'listen')) {
        const legato = notes[i + 1]?.lig ? 1.0 : 0.94;
        const trP = n.tr ? parseNote(n.tr) : null;
        [n.n, n.n2].forEach((nm, k) => {
          const p = nm ? parseNote(nm) : null;
          if (p) playTone(track, midiToFreq(p.midi, a4), t, dur * (track === 'violino' ? legato : 1), (n.acc ? 0.8 : 0.6) * (n.n2 ? 0.75 : 1), bus.node, k === 0 && trP ? midiToFreq(trP.midi, a4) : undefined);
        });
      }
      t += dur;
    }
    if (m === 'tempo') {
      // pulso do metrônomo durante a passada
      const step = meter === '6/8' ? spb / 2 : spb;
      const per = meter === '6/8' ? 6 : meter === '3/4' ? 3 : meter === '2/4' ? 2 : 4;
      let k = 0;
      for (let x = start; x < t - 1e-3; x += step, k++) click(x, k % per === 0 ? 2 : meter === '6/8' && k % per === 3 ? 1 : 0, bus.node);
    }
    return { sched, endAt: t, bus };
  }, [bpm, tempo, range, meter, notes, track, a4]);

  const tick = useCallback(() => {
    const r = run.current;
    if (!r) return;
    const c = getCtx();
    const now = c.currentTime;
    const first = r.sched[0];
    if (first && now >= first.start) setCountIn(false);
    const hit = r.sched.find((x) => now >= x.start && now < x.end);
    if (hit && hit.i !== curRef.current) setCur(hit.i);
    if (now >= r.endAt) {
      if (loopOn && loop) {
        if (r.mode === 'tempo') finish('tempo');
        r.bus?.kill();
        const next = schedulePass(r.mode, false);
        r.sched = next.sched; r.endAt = next.endAt; r.bus = next.bus; r.stats = {};
      } else {
        finish(r.mode);
        r.bus?.kill();
        run.current = null;
        setMode('idle');
        return;
      }
    }
    r.raf = requestAnimationFrame(tick);
  }, [loopOn, loop, finish, schedulePass]);

  const start = async (m: Mode) => {
    await unlockAudio();
    stopAll();
    setSummary(null);
    setResults([]);
    setHeard(null);
    const [a] = range();
    const firstPlayable = playable.find((i) => i >= a) ?? a;
    if (m === 'follow') {
      setCur(firstPlayable);
      run.current = { mode: m, sched: [], endAt: 0, bus: null, raf: 0, stats: {}, follow: { good: 0, wrong: 0, missed: new Set(), hits: 0 } };
      setMode(m);
      return;
    }
    const p = schedulePass(m, s.settings.countIn || m === 'tempo');
    run.current = { mode: m, ...p, raf: 0, stats: {}, follow: { good: 0, wrong: 0, missed: new Set(), hits: 0 } };
    setMode(m);
    setCur(firstPlayable);
    run.current.raf = requestAnimationFrame(tick);
  };

  // ------ análise do microfone ------
  const matches = (midiF: number, target: number, target2?: number) => {
    const ok1 = (t: number) => {
      const d = (midiF - t) * 100;
      return Math.abs(d) <= tol || Math.abs(Math.abs(d) - 1200) <= tol; // tolera erro de oitava do detector
    };
    return ok1(target) || (target2 !== undefined && ok1(target2)); // corda dupla: vale qualquer das duas
  };

  const onFrame = useCallback((pr: PitchResult | null) => {
    const r = run.current;
    if (!r) return;
    if (!pr) {
      if (r.mode === 'follow') { r.follow.good = Math.max(0, r.follow.good - 1); }
      return;
    }
    const mf = freqToMidi(pr.freq, a4);
    const an = analyzeFreq(pr.freq, a4);
    if (r.mode === 'tempo') {
      const t = getCtx().currentTime - MIC_LATENCY;
      const sc = r.sched.find((x) => t >= x.start + 0.04 && t < x.end);
      if (!sc || notes[sc.i].n === 'r') return;
      const target = infos[sc.i].midi;
      const ok = matches(mf, target, infos[sc.i].midi2);
      const st = (r.stats[sc.i] ??= { good: 0, total: 0 });
      st.total++;
      if (ok) st.good++;
      setHeard({ name: `${an.pt}${an.octave}`, ok });
      setResults((prev) => {
        if (prev[sc.i] === 'hit') return prev;
        if (ok && st.good >= 3) { const n = [...prev]; n[sc.i] = 'hit'; return n; }
        return prev;
      });
      return;
    }
    if (r.mode === 'follow') {
      const i = curRef.current;
      const target = infos[i]?.midi;
      if (target === undefined) return;
      const ok = matches(mf, target, infos[i]?.midi2);
      setHeard({ name: `${an.pt}${an.octave}`, ok });
      if (ok) {
        r.follow.good++;
        r.follow.wrong = 0;
        if (r.follow.good >= 4) {
          r.follow.good = 0;
          setResults((prev) => { const n = [...prev]; n[i] = r.follow.missed.has(i) ? 'miss' : 'hit'; return n; });
          try { navigator.vibrate?.(12); } catch { /* iOS não tem */ }
          const [, b] = range();
          const nextIdx = playable.find((x) => x > i && x < b);
          if (nextIdx === undefined) {
            if (loopOn && loop) {
              const [a] = range();
              setResults([]);
              r.follow.missed = new Set();
              setCur(playable.find((x) => x >= a) ?? a);
            } else {
              finish('follow');
              run.current = null;
              setMode('idle');
            }
          } else setCur(nextIdx);
        }
      } else {
        r.follow.good = 0;
        r.follow.wrong++;
        if (r.follow.wrong === 8) r.follow.missed.add(i);
      }
    }
  }, [a4, notes, infos, range, playable, loopOn, loop, finish, tol]);

  const { error: micError, ready: micReady } = usePitch(micOn, onFrame);
  useEffect(() => { if (micError) stopAll(); }, [micError, stopAll]);

  // ------ interação com a fita de notas ------
  const tapChip = (i: number) => {
    if (picking === -1) { setPicking(i); return; }
    if (picking !== null) {
      const a = Math.min(picking, i), b = Math.max(picking, i) + 1;
      setLoop({ start: a, end: b });
      setLoopOn(true);
      setPicking(null);
      return;
    }
    if (mode !== 'idle') return;
    setCur(i);
    const n = notes[i];
    if (n.n !== 'r') unlockAudio().then(() => {
      playTone(track, midiToFreq(infos[i].midi, a4), 0, 0.9, 0.6);
      if (infos[i].midi2) playTone(track, midiToFreq(infos[i].midi2!, a4), 0, 0.9, 0.5);
    });
  };

  const replayCurrent = async () => {
    await unlockAudio();
    const inf = infos[cur];
    if (!inf.rest) playTone(track, midiToFreq(inf.midi, a4), 0, 1.2, 0.6);
  };

  // ------ visualização ------
  const info: NoteInfo = infos[cur] ?? infos[0];
  const n = notes[cur] ?? notes[0];
  const nextIdx = playable.find((x) => x > cur);
  const nextInfo = nextIdx !== undefined ? infos[nextIdx] : null;
  const bowLabel = n?.b === 'U' ? (track === 'violino' ? 'Empurrar' : 'Para cima') : (track === 'violino' ? 'Puxar' : 'Para baixo');

  const vMarks: VMark[] = [];
  const gMarks: GMark[] = [];
  if (track === 'violino') {
    if (nextInfo && nextInfo.stringIndex >= 0 && nextIdx !== cur) vMarks.push({ stringIndex: nextInfo.stringIndex, semis: nextInfo.semis, finger: nextInfo.finger, active: false });
    if (!info.rest && info.stringIndex >= 0) vMarks.push({ stringIndex: info.stringIndex, semis: info.semis, finger: info.finger, active: true });
    if (!info.rest && info.midi2) {
      const f2 = violinFingering(info.midi2);
      if (f2) vMarks.push({ stringIndex: f2.stringIndex, semis: f2.semis, finger: f2.finger, active: true });
    }
  } else {
    if (nextInfo && nextInfo.stringIndex >= 0) gMarks.push({ stringIndex: nextInfo.stringIndex, fret: nextInfo.fret, active: false });
    if (!info.rest && info.stringIndex >= 0) gMarks.push({ stringIndex: info.stringIndex, fret: info.fret, active: true });
  }

  const effBpm = Math.round(bpm * tempo / 100);
  const done = results.filter((x) => x === 'hit').length;

  return (
    <div className="space-y-4">
      {/* Cartão principal: Nota | Corda | Dedo + arco */}
      <div className="rounded-3xl border border-line bg-ebony p-4 sm:p-5" aria-live="polite">
        <div className="flex items-stretch gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-xs uppercase text-mute tracking-wide">{countIn ? 'Contagem…' : mode === 'follow' ? 'Toque agora' : 'Nota'}</div>
            <div className="text-[clamp(28px,9vw,44px)] font-extrabold leading-tight break-words">
              {info.rest ? 'Pausa' : <>{info.pt}<span className="text-mute text-xl font-semibold ml-1">{info.octave}</span></>}
            </div>
            <div className="text-[clamp(16px,4.6vw,20px)] font-semibold text-ink/90">
              {info.rest ? 'Respire e prepare' : <>{info.stringLabel} <span className="text-mute">|</span> {info.fingerLabel}</>}
            </div>
            {nextInfo && <div className="text-sm text-mute mt-1">Próxima: {nextInfo.pt}{nextInfo.octave} · {nextInfo.stringLabel}</div>}
          </div>
          {!info.rest && (
            <div className="shrink-0 w-24 rounded-2xl bg-panel2 border border-line flex flex-col items-center justify-center" title={bowLabel}>
              <div className={`text-6xl font-black leading-none ${n?.acc ? 'text-[var(--acc)]' : ''}`}>{n?.b === 'U' ? '↑' : '↓'}</div>
              <div className="text-xs text-mute mt-1 text-center">{bowLabel}{n?.acc ? ' · acento' : ''}</div>
            </div>
          )}
        </div>
        <div className="mt-3">
          {track === 'violino' ? <ViolinBoard marks={vMarks} /> : <GuitarBoard marks={gMarks} />}
        </div>
        {showScore && (
          <div className="mt-3">
            {track === 'violino'
              ? <Staff notes={notes} meter={meter} pickup={pickup} keySig={keySig} cur={cur} onTap={mode === 'idle' || picking !== null ? tapChip : undefined} />
              : <TabStrip notes={notes} positions={infos.map((inf) => ({ string: inf.stringIndex >= 0 ? 6 - inf.stringIndex : 1, fret: inf.fret }))} meter={meter} pickup={pickup} cur={cur} onTap={mode === 'idle' || picking !== null ? tapChip : undefined} />}
          </div>
        )}
        <button onClick={() => setShowScore((v) => !v)} className="mt-2 min-h-11 text-sm text-mute underline underline-offset-4">
          {showScore ? `Ocultar ${track === 'violino' ? 'partitura' : 'tablatura'}` : `Mostrar ${track === 'violino' ? 'partitura' : 'tablatura'}`}
        </button>
      </div>

      {/* Fita de notas */}
      <div>
        <div className="flex items-center justify-between mb-1.5 text-sm text-mute">
          <span>{picking === -1 ? 'Toque na PRIMEIRA nota do trecho' : picking !== null ? 'Agora toque na ÚLTIMA nota do trecho' : 'Toque numa nota para ouvir'}</span>
          {results.length > 0 && <span className="text-ok font-semibold">{done} acertos</span>}
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 relative" role="list">
          {notes.map((nt, i) => {
            const inf = infos[i];
            const inLoop = loop && i >= loop.start && i < loop.end;
            const r = results[i];
            return (
              <button
                key={i}
                ref={(el) => { chipRefs.current[i] = el; }}
                role="listitem"
                onClick={() => tapChip(i)}
                className={`shrink-0 min-w-11 min-h-14 px-2 rounded-xl border text-center leading-tight transition
                  ${i === cur ? 'bg-[var(--acc)] text-ebony border-transparent scale-105' : r === 'hit' ? 'bg-ok/20 border-ok/60' : r === 'miss' ? 'bg-bad/20 border-bad/60' : 'bg-panel2 border-line'}
                  ${inLoop && loopOn ? 'ring-2 ring-[var(--acc)]/60' : ''} ${picking === i ? 'ring-2 ring-warn' : ''}`}
                aria-label={inf.rest ? 'Pausa' : `${inf.pt}${inf.octave}, ${inf.stringLabel}, ${inf.fingerLabel}`}
              >
                <div className="text-[13px] font-bold whitespace-nowrap">{inf.rest ? '𝄽' : inf.pt}</div>
                <div className="text-[11px] opacity-80">{inf.rest ? '' : `${nt.lig ? '⌒' : ''}${nt.b === 'U' ? '↑' : '↓'} ${track === 'violino' ? inf.finger : inf.fret}`}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controles */}
      <div className="grid grid-cols-3 gap-2">
        <Btn variant={mode === 'listen' ? 'primary' : 'soft'} onClick={() => (mode === 'listen' ? stopAll() : start('listen'))} className="min-h-14 flex-col gap-0.5 text-sm">
          <Icon name={mode === 'listen' ? 'stop' : 'ear'} /> {mode === 'listen' ? 'Parar' : 'Ouvir'}
        </Btn>
        <Btn variant={mode === 'follow' ? 'primary' : 'soft'} onClick={() => (mode === 'follow' ? stopAll() : start('follow'))} className="min-h-14 flex-col gap-0.5 text-sm">
          <Icon name={mode === 'follow' ? 'stop' : 'mic'} /> {mode === 'follow' ? 'Parar' : 'Siga (mic)'}
        </Btn>
        <Btn variant={mode === 'tempo' ? 'primary' : 'soft'} onClick={() => (mode === 'tempo' ? stopAll() : start('tempo'))} className="min-h-14 flex-col gap-0.5 text-sm">
          <Icon name={mode === 'tempo' ? 'stop' : 'practice'} /> {mode === 'tempo' ? 'Parar' : 'No tempo'}
        </Btn>
      </div>

      {micOn && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-panel2 border border-line px-4 py-3">
          <div className="text-sm">
            {!micReady ? 'Abrindo microfone…' : mode === 'follow' ? 'Toque a nota destacada — o app espera você.' : 'Toque junto com os cliques.'}
          </div>
          <div className={`text-lg font-bold tabular-nums ${heard ? (heard.ok ? 'text-ok' : 'text-bad') : 'text-mute'}`}>{heard ? heard.name : '…'}</div>
        </div>
      )}
      {mode === 'follow' && (
        <Btn variant="ghost" onClick={replayCurrent} className="w-full"><Icon name="volume" size={18} /> Ouvir esta nota</Btn>
      )}
      {micError && <p className="text-bad text-sm bg-bad/10 border border-bad/30 rounded-xl p-3">{micError}</p>}

      {summary && (
        <div className={`rounded-2xl p-4 border ${summary.acc >= 0.8 ? 'bg-ok/10 border-ok/40' : 'bg-warn/10 border-warn/40'}`}>
          <div className="text-lg font-bold">{summary.acc >= 0.9 ? 'Excelente!' : summary.acc >= 0.7 ? 'Muito bem!' : 'Bom começo — repita mais devagar.'}</div>
          <div className="text-mute">Precisão {Math.round(summary.acc * 100)}% · {summary.hits}/{summary.total} notas {summary.mode === 'tempo' ? `a ${tempo}% do tempo` : 'no modo Siga'}</div>
        </div>
      )}

      {/* Tempo */}
      <div className="rounded-2xl bg-panel2 border border-line p-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold">Velocidade {tempo}%</span>
          <span className="text-mute text-sm">♩ = {effBpm} · {meter}</span>
        </div>
        <input type="range" min={25} max={120} step={5} value={tempo} onChange={(e) => setTempo(+e.target.value)} disabled={mode !== 'idle'} className="w-full" aria-label="Velocidade em porcentagem" />
        <div className="grid grid-cols-4 gap-2">
          {[50, 75, 90, 100].map((p) => (
            <Btn key={p} variant={tempo === p ? 'primary' : 'soft'} onClick={() => setTempo(p)} disabled={mode !== 'idle'} className="text-sm px-2">{p}%</Btn>
          ))}
        </div>
      </div>

      {/* Loop / trechos */}
      {full && (
        <div className="rounded-2xl bg-panel2 border border-line p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold flex items-center gap-2"><Icon name="loop" size={18} /> Treino em loop</span>
            <Btn variant={loopOn ? 'primary' : 'soft'} onClick={() => setLoopOn((v) => !v)} disabled={!loop || mode !== 'idle'} className="text-sm" aria-pressed={loopOn}>
              {loopOn ? 'Loop ligado' : 'Loop desligado'}
            </Btn>
          </div>
          {sections && (
            <div className="flex flex-wrap gap-2">
              {sections.map((sec) => (
                <Btn key={sec.name} disabled={mode !== 'idle'}
                  variant={loop?.start === sec.start && loop?.end === sec.end && loopOn ? 'primary' : 'soft'}
                  onClick={() => { setLoop({ start: sec.start, end: sec.end }); setLoopOn(true); setCur(playable.find((x) => x >= sec.start) ?? sec.start); setTempo((t) => (t > 75 ? 50 : t)); }}
                  className="text-sm">
                  {sec.name}
                </Btn>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Btn onClick={() => setPicking(picking === null ? -1 : null)} disabled={mode !== 'idle'} className="flex-1 text-sm">
              {picking !== null ? 'Cancelar seleção' : 'Marcar trecho na fita'}
            </Btn>
            {loop && <Btn variant="ghost" onClick={() => { setLoop(null); setLoopOn(false); }} disabled={mode !== 'idle'} className="text-sm">Limpar</Btn>}
          </div>
          {picking !== null && <p className="text-sm text-warn">{picking === -1 ? 'Toque na primeira nota do trecho na fita acima.' : `Início na nota ${picking + 1}. Agora toque na última nota.`}</p>}
          {loop && <p className="text-sm text-mute">Trecho: notas {loop.start + 1}–{loop.end}. Dica: comece a 50% e só suba quando acertar 3 vezes seguidas.</p>}
        </div>
      )}
    </div>
  );
}
