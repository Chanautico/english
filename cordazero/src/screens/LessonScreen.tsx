import { useEffect, useRef, useState } from 'react';
import type { Lesson, Step, Track } from '../data/types';
import { useStore } from '../store/store';
import { Btn, Card, Icon, Progress, RichText } from '../components/ui';
import { Tuner } from '../components/Tuner';
import { MetronomeWidget } from '../components/MetronomeWidget';
import { NotePractice } from '../components/NotePractice';
import { ViolinBoard, GuitarBoard, ChordDiagram } from '../components/Boards';
import { noteInfo, parseToken } from '../music/songTools';
import { CHORDS, chordFreqs, midiToFreq, parseNote } from '../music/theory';
import { getCtx, unlockAudio } from '../audio/engine';
import { createBus, playTone, strum } from '../audio/synth';
import { StaffStep, StaffQuizStep, HoldStep, DynamicsStep, ScaleStep, JamStep } from '../components/AdvancedSteps';

export function LessonScreen({ lesson, track, onExit, onNext }: { lesson: Lesson; track: Track; onExit: () => void; onNext?: () => void }) {
  const { completeLesson, s } = useStore();
  const [i, setI] = useState(0);
  const [ok, setOk] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const step = lesson.steps[i];
  const gated = step.type === 'quiz';
  const canGo = !gated || ok[i];

  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); window.scrollTo({ top: 0 }); }, [i, finished]);

  const next = () => {
    if (i < lesson.steps.length - 1) setI(i + 1);
    else {
      completeLesson(lesson.id, lesson.xp);
      setFinished(true);
    }
  };

  if (finished) {
    return (
      <div ref={top} className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4 py-10">
        <div className="w-24 h-24 rounded-full bg-ok text-ebony grid place-items-center"><Icon name="check" size={52} /></div>
        <h2 className="text-3xl font-extrabold">Lição concluída!</h2>
        <p className="text-mute text-lg">{lesson.title}</p>
        <div className="text-2xl font-bold text-[var(--acc)]">+{lesson.xp} XP</div>
        <p className="text-mute">Ofensiva: {s.streak.count} dia{s.streak.count === 1 ? '' : 's'}</p>
        <div className="flex gap-2 flex-wrap justify-center mt-2">
          <Btn onClick={onExit}>Voltar à trilha</Btn>
          {onNext && <Btn variant="primary" onClick={onNext}>Próxima lição <Icon name="next" size={18} /></Btn>}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="space-y-4 scroll-mt-24">
      <div className="flex items-center gap-2">
        <Btn variant="ghost" onClick={onExit} aria-label="Sair da lição" className="px-2"><Icon name="x" /></Btn>
        <Progress value={(i + 1) / lesson.steps.length} className="flex-1" />
        <span className="text-sm text-mute tabular-nums w-12 text-right">{i + 1}/{lesson.steps.length}</span>
      </div>
      <div>
        <div className="text-sm text-mute">{lesson.title}</div>
      </div>

      <StepView key={i} step={step} track={track} onOk={() => setOk((o) => (o[i] ? o : { ...o, [i]: true }))} />

      <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-4 z-10 pt-2">
        <div className="flex gap-2 bg-ebony/90 backdrop-blur rounded-2xl p-1">
          {i > 0 && <Btn onClick={() => setI(i - 1)} aria-label="Passo anterior"><Icon name="back" /></Btn>}
          <Btn variant="primary" onClick={next} disabled={!canGo} className="flex-1 min-h-14 text-lg">
            {i === lesson.steps.length - 1 ? 'Concluir lição' : ['practice', 'metronome', 'hold', 'dynamics', 'jam', 'staffquiz'].includes(step.type) && !ok[i] ? 'Continuar (pode voltar depois)' : 'Continuar'}
          </Btn>
        </div>
      </div>
    </div>
  );
}

function StepView({ step, track, onOk }: { step: Step; track: Track; onOk: () => void }) {
  switch (step.type) {
    case 'text':
      return (
        <Card>
          <h2 className="text-2xl font-bold mb-3">{step.title}</h2>
          <RichText text={step.body} />
          {step.tip && (
            <div className="mt-4 rounded-2xl bg-[var(--acc)]/10 border border-[var(--acc)]/40 p-3 flex gap-2">
              <Icon name="info" className="shrink-0 text-[var(--acc)] mt-0.5" />
              <RichText text={step.tip} className="text-[15.5px]" />
            </div>
          )}
        </Card>
      );
    case 'check':
      return <CheckStep title={step.title} items={step.items} onOk={onOk} />;
    case 'quiz':
      return <QuizStep step={step} onOk={onOk} />;
    case 'listen':
      return <ListenStep step={step} track={track} />;
    case 'tuner':
      return (
        <Card>
          <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
          {step.body && <p className="text-mute mb-3">{step.body}</p>}
          <Tuner track={track} />
        </Card>
      );
    case 'metronome':
      return (
        <Card>
          <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
          <RichText text={step.body} className="mb-3" />
          <MetronomeWidget bpm={step.bpm} meter={step.meter} seconds={step.seconds} onDone={onOk} />
        </Card>
      );
    case 'practice':
      return (
        <Card>
          <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
          <RichText text={step.body} className="mb-3" />
          <NotePractice notes={step.notes} bpm={step.bpm} meter={step.meter} track={track} onComplete={(acc, _t, mode) => { if (mode !== 'listen' && acc >= 0.5) onOk(); }} />
        </Card>
      );
    case 'fingerboard':
      return <BoardStep step={step} track={track} />;
    case 'chords':
      return (
        <Card>
          <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
          <RichText text={step.body} className="mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {step.chords.map((c) => (
              <button key={c} onClick={async () => { await unlockAudio(); strum(chordFreqs(CHORDS[c])); }} className="rounded-2xl bg-panel2 border border-line py-3 hover:border-[var(--acc)] active:scale-[.98]" aria-label={`Ouvir acorde ${c}`}>
                <ChordDiagram name={c} size={100} />
                <div className="text-xs text-mute mt-1 flex items-center justify-center gap-1"><Icon name="volume" size={14} /> ouvir</div>
              </button>
            ))}
          </div>
        </Card>
      );
    case 'strum':
      return <StrumStep step={step} onOk={onOk} />;
    case 'staff':
      return <StaffStep step={step} track={track} />;
    case 'staffquiz':
      return <StaffQuizStep step={step} track={track} onOk={onOk} />;
    case 'hold':
      return <HoldStep step={step} track={track} onOk={onOk} />;
    case 'dynamics':
      return <DynamicsStep step={step} onOk={onOk} />;
    case 'scale':
      return <ScaleStep step={step} />;
    case 'jam':
      return <JamStep step={step} onOk={onOk} />;
  }
}

function CheckStep({ title, items, onOk }: { title: string; items: string[]; onOk: () => void }) {
  const [done, setDone] = useState<boolean[]>(items.map(() => false));
  useEffect(() => { if (done.every(Boolean)) onOk(); }, [done, onOk]);
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-3">{title}</h2>
      <ul className="space-y-2">
        {items.map((it, k) => (
          <li key={k}>
            <button onClick={() => setDone((d) => d.map((x, j) => (j === k ? !x : x)))} className={`w-full min-h-12 text-left flex items-center gap-3 rounded-2xl border px-3 py-2 ${done[k] ? 'border-ok/60 bg-ok/10' : 'border-line bg-panel2'}`} aria-pressed={done[k]}>
              <span className={`shrink-0 w-7 h-7 rounded-lg grid place-items-center ${done[k] ? 'bg-ok text-ebony' : 'border-2 border-line'}`}>{done[k] && <Icon name="check" size={16} />}</span>
              <span className="text-[16px]">{it}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function QuizStep({ step, onOk }: { step: Extract<Step, { type: 'quiz' }>; onOk: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const right = pick === step.answer;
  return (
    <Card>
      <div className="text-sm text-mute mb-1">Pergunta rápida</div>
      <h2 className="text-xl font-bold mb-4">{step.q}</h2>
      <div className="space-y-2">
        {step.options.map((o, k) => {
          const state = pick === null ? '' : k === step.answer && right ? 'border-ok bg-ok/15' : k === pick ? 'border-bad bg-bad/15' : 'opacity-70';
          return (
            <button key={k} disabled={right} onClick={() => { setPick(k); if (k === step.answer) onOk(); }} className={`w-full min-h-12 text-left rounded-2xl border border-line bg-panel2 px-4 py-3 text-[16px] ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <div className={`mt-4 rounded-2xl p-3 ${right ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad'}`}>
          <strong>{right ? 'Isso!' : 'Ainda não — tente de novo.'}</strong>
          {right && <p className="text-ink/90 mt-1">{step.explain}</p>}
        </div>
      )}
    </Card>
  );
}

function ListenStep({ step, track }: { step: Extract<Step, { type: 'listen' }>; track: Track }) {
  const { s } = useStore();
  const [cur, setCur] = useState(-1);
  const timers = useRef<number[]>([]);
  const bus = useRef<ReturnType<typeof createBus> | null>(null);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; bus.current?.kill(); bus.current = null; setCur(-1); };
  useEffect(() => stop, []);
  const play = async () => {
    await unlockAudio();
    stop();
    const c = getCtx();
    bus.current = createBus();
    const gap = step.gap ?? 0.7;
    const t0 = c.currentTime + 0.1;
    step.notes.forEach((n, k) => {
      const p = parseNote(parseToken(n).n);
      if (!p) return;
      playTone(track, midiToFreq(p.midi, s.settings.a4), t0 + k * gap, gap * 0.92, 0.6, bus.current!.node);
      timers.current.push(window.setTimeout(() => setCur(k), (0.1 + k * gap) * 1000));
    });
    timers.current.push(window.setTimeout(() => setCur(-1), (0.1 + step.notes.length * gap) * 1000));
  };
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      {step.body && <p className="text-mute mb-3">{step.body}</p>}
      <div className="flex flex-wrap gap-2 my-4">
        {step.notes.map((n, k) => {
          const inf = noteInfo(parseToken(n), track);
          return (
            <div key={k} className={`rounded-xl px-3 py-2 border text-center min-w-16 ${cur === k ? 'bg-[var(--acc)] text-ebony border-transparent' : 'bg-panel2 border-line'}`}>
              <div className="font-bold">{inf.pt}<span className="text-xs opacity-70">{inf.octave}</span></div>
              <div className="text-[11px] opacity-80">{track === 'violino' ? inf.fingerLabel.replace('Corda solta', 'solta') : inf.stringLabel.replace('Corda ', 'C')}</div>
            </div>
          );
        })}
      </div>
      <Btn variant="primary" onClick={cur >= 0 ? stop : play} className="w-full min-h-14 text-lg">
        <Icon name={cur >= 0 ? 'stop' : 'ear'} /> {cur >= 0 ? 'Parar' : 'Ouvir'}
      </Btn>
    </Card>
  );
}

function BoardStep({ step, track }: { step: Extract<Step, { type: 'fingerboard' }>; track: Track }) {
  const { s } = useStore();
  const [active, setActive] = useState(-1);
  const infos = step.notes.map((n) => noteInfo(parseToken(n), track));
  const tap = async (k: number) => {
    await unlockAudio();
    setActive(k);
    playTone(track, midiToFreq(infos[k].midi, s.settings.a4), 0, 1, 0.6);
  };
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="rounded-2xl bg-ebony border border-line p-2">
        {track === 'violino'
          ? <ViolinBoard marks={infos.map((inf, k) => ({ stringIndex: inf.stringIndex, semis: inf.semis, finger: inf.finger, active: k === active ? true : undefined }))} />
          : <GuitarBoard marks={infos.map((inf, k) => ({ stringIndex: inf.stringIndex, fret: inf.fret, active: k === active ? true : undefined }))} />}
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {infos.map((inf, k) => (
          <button key={k} onClick={() => tap(k)} className={`min-h-12 rounded-xl px-3 border text-left ${active === k ? 'bg-[var(--acc)] text-ebony border-transparent' : 'bg-panel2 border-line'}`}>
            <div className="font-bold leading-tight">{inf.pt}</div>
            <div className="text-[11px] opacity-80">{track === 'violino' ? `${inf.stringLabel.replace('Corda ', '')} · ${inf.fingerLabel}` : `${inf.stringLabel.replace('Corda ', 'C')} · ${inf.fingerLabel}`}</div>
          </button>
        ))}
      </div>
    </Card>
  );
}

function StrumStep({ step, onOk }: { step: Extract<Step, { type: 'strum' }>; onOk: () => void }) {
  const [cur, setCur] = useState<{ c: number; t: number } | null>(null);
  const timers = useRef<number[]>([]);
  const bus = useRef<ReturnType<typeof createBus> | null>(null);
  const tokens = step.pattern.split(/\s+/);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; bus.current?.kill(); bus.current = null; setCur(null); };
  useEffect(() => stop, []);
  const play = async () => {
    await unlockAudio();
    stop();
    const c = getCtx();
    bus.current = createBus();
    const spb = 60 / step.bpm;
    const tokDur = (4 * spb) / tokens.length;
    let t = c.currentTime + 0.15;
    step.chords.forEach((ch, ci) => {
      const f = chordFreqs(CHORDS[ch]);
      tokens.forEach((tk, ti) => {
        const when = t;
        if (tk !== '·') strum(f, when, tk === '↓', tokDur * 1.6, bus.current!.node);
        timers.current.push(window.setTimeout(() => setCur({ c: ci, t: ti }), (when - c.currentTime) * 1000));
        t += tokDur;
      });
    });
    timers.current.push(window.setTimeout(() => setCur(null), (t - c.currentTime) * 1000));
  };
  return (
    <Card>
      <h2 className="text-2xl font-bold mb-1">{step.title}</h2>
      <RichText text={step.body} className="mb-3" />
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {step.chords.map((ch, ci) => (
          <div key={ci} className={`shrink-0 rounded-2xl border p-1 ${cur?.c === ci ? 'border-[var(--acc)] bg-panel2' : 'border-line'}`}>
            <ChordDiagram name={ch} size={78} />
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-ebony border border-line p-3">
        <div className="text-sm text-mute mb-2">Padrão de batida (· = mão passa sem tocar)</div>
        <div className="flex justify-between gap-1">
          {tokens.map((tk, ti) => (
            <div key={ti} className={`flex-1 text-center text-3xl font-black rounded-xl py-2 ${cur?.t === ti ? 'bg-[var(--acc)] text-ebony' : tk === '·' ? 'text-mute/50' : ''}`}>{tk}</div>
          ))}
        </div>
      </div>
      <Btn variant="primary" onClick={cur ? stop : play} className="w-full min-h-14 text-lg mt-3">
        <Icon name={cur ? 'stop' : 'ear'} /> {cur ? 'Parar' : `Ouvir exemplo (${step.bpm} BPM)`}
      </Btn>
      <div className="mt-5 border-t border-line pt-4">
        <div className="font-semibold mb-2">Agora você: pratique com o metrônomo</div>
        <MetronomeWidget bpm={step.bpm} meter="4/4" lockMeter seconds={60} onDone={onOk} />
      </div>
    </Card>
  );
}
