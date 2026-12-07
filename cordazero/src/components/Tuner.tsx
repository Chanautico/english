import { useEffect, useRef, useState } from 'react';
import { usePitch } from '../hooks/usePitch';
import { analyzeFreq, freqToMidi, midiToFreq, VIOLIN_STRINGS, GUITAR_STRINGS } from '../music/theory';
import { playTone, type Voice } from '../audio/synth';
import { unlockAudio } from '../audio/engine';
import { useStore, usePracticeTimer } from '../store/store';
import type { Track } from '../data/types';
import { Btn, Icon } from './ui';

export function Tuner({ track, autoStart = false }: { track: Track; autoStart?: boolean }) {
  const { s, award } = useStore();
  const a4 = s.settings.a4;
  const [on, setOn] = useState(autoStart);
  const [mode, setMode] = useState<'corda' | 'cromatico'>('corda');
  const strings = track === 'violino'
    ? VIOLIN_STRINGS.map((x) => ({ label: x.name, sci: x.sci, midi: x.midi }))
    : GUITAR_STRINGS.map((x) => ({ label: `${x.num}·${x.name.split(' ')[0]}`, sci: x.sci, midi: x.midi }));
  const [target, setTarget] = useState(track === 'violino' ? 2 : 0);
  const [ref, setRef] = useState<number | null>(null);
  const voice = useRef<Voice | null>(null);
  const [held, setHeld] = useState<{ freq: number; t: number } | null>(null);
  const inTuneFrames = useRef(0);

  const { pitch, error, ready } = usePitch(on);
  usePracticeTimer(on);

  useEffect(() => {
    if (pitch) setHeld({ freq: pitch.freq, t: performance.now() });
  }, [pitch]);
  // mantém a última leitura visível por 0,8 s (leitura de longe)
  const [, force] = useState(0);
  useEffect(() => {
    if (!held) return;
    const t = window.setTimeout(() => force((x) => x + 1), 850);
    return () => window.clearTimeout(t);
  }, [held]);
  const fresh = held && performance.now() - held.t < 800 ? held : null;

  // modo por corda: escolhe automaticamente a corda mais próxima do som tocado
  useEffect(() => {
    if (!fresh || mode !== 'corda') return;
    const m = freqToMidi(fresh.freq, a4);
    let best = target, bd = Infinity;
    strings.forEach((st, i) => { const d = Math.abs(st.midi - m); if (d < bd) { bd = d; best = i; } });
    if (bd < 2.5 && best !== target) setTarget(best);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh?.freq]);

  let name = '—', octave = '', cents = 0, hz = '';
  if (fresh) {
    const a = analyzeFreq(fresh.freq, a4);
    hz = fresh.freq.toFixed(1) + ' Hz';
    if (mode === 'cromatico') {
      name = a.pt; octave = String(a.octave); cents = a.cents;
    } else {
      const t = strings[target];
      cents = Math.round((freqToMidi(fresh.freq, a4) - t.midi) * 100);
      name = a.pt; octave = String(a.octave);
    }
  }
  const far = mode === 'corda' && Math.abs(cents) > 120;
  const clamped = Math.max(-50, Math.min(50, cents));
  const abs = Math.abs(cents);
  const color = !fresh ? '#bcaea4' : abs <= 5 ? '#4ade80' : abs <= 15 ? '#facc15' : '#f87171';

  useEffect(() => {
    if (fresh && abs <= 5 && !far) {
      inTuneFrames.current++;
      if (inTuneFrames.current === 12) award('afinado', 'Primeira corda afinada!');
    } else inTuneFrames.current = 0;
  });

  const hint = !fresh ? (on ? 'Toque uma corda solta…' : 'Ative o microfone para afinar')
    : far ? `Longe de ${strings[target].label}: confira se é a corda certa`
    : abs <= 5 ? 'Afinado!' : cents < 0 ? 'Baixo: aperte a corda (suba)' : 'Alto: afrouxe a corda (desça)';

  const toggleRef = async (i: number) => {
    await unlockAudio();
    voice.current?.stop();
    if (ref === i) { setRef(null); return; }
    setRef(i);
    setTarget(i);
    voice.current = playTone(track, midiToFreq(strings[i].midi, a4), 0, 2.6, 0.7);
    window.setTimeout(() => setRef((r) => (r === i ? null : r)), 2600);
  };
  useEffect(() => () => voice.current?.stop(), []);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 justify-center" role="tablist">
        {(['corda', 'cromatico'] as const).map((m) => (
          <Btn key={m} variant={mode === m ? 'primary' : 'soft'} onClick={() => setMode(m)} role="tab" aria-selected={mode === m} className="flex-1 max-w-48">
            {m === 'corda' ? 'Por corda' : 'Cromático'}
          </Btn>
        ))}
      </div>

      <div className="rounded-3xl border border-line bg-ebony p-5 text-center select-none" aria-live="polite">
        {mode === 'corda' && <div className="text-mute text-sm mb-1">Alvo: corda {strings[target].label} ({strings[target].sci})</div>}
        <div className="flex items-start justify-center leading-none" style={{ color }}>
          <span className="font-extrabold tracking-tight" style={{ fontSize: 'clamp(72px, 24vw, 140px)' }}>{name}</span>
          <span className="text-3xl font-bold mt-3 ml-1 opacity-80">{octave}</span>
        </div>
        <div className="relative mt-5 mx-auto max-w-md h-14">
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-bad via-ok to-bad opacity-30" />
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-ok/80" />
          {[-50, -25, 25, 50].map((t) => (
            <div key={t} className="absolute top-2 bottom-2 w-px bg-mute/40" style={{ left: `${50 + t}%` }} />
          ))}
          <div className="absolute top-0 bottom-0 w-2 -ml-1 rounded-full transition-[left] duration-100" style={{ left: `${50 + clamped}%`, background: color, opacity: fresh ? 1 : 0.2 }} />
        </div>
        <div className="flex justify-between max-w-md mx-auto text-xs text-mute mt-1"><span>–50</span><span>0</span><span>+50 cents</span></div>
        <div className="mt-3 text-2xl font-bold" style={{ color }}>{fresh && !far ? `${cents > 0 ? '+' : ''}${cents} cents` : ' '}</div>
        <div className="text-lg mt-1">{hint}</div>
        <div className="text-sm text-mute mt-1 h-5">{hz}</div>
      </div>

      {error && <p className="text-bad text-sm bg-bad/10 border border-bad/30 rounded-xl p-3">{error}</p>}

      <Btn variant={on ? 'danger' : 'primary'} className="w-full text-lg min-h-14" onClick={() => setOn((v) => !v)}>
        <Icon name="mic" /> {on ? (ready ? 'Desligar microfone' : 'Abrindo microfone…') : 'Ligar microfone'}
      </Btn>

      <div>
        <div className="text-sm text-mute mb-2 flex items-center gap-2"><Icon name="volume" size={16} /> Som de referência (toque para ouvir)</div>
        <div className={`grid gap-2 ${strings.length === 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-6'}`}>
          {strings.map((st, i) => (
            <button
              key={st.sci}
              onClick={() => toggleRef(i)}
              className={`min-h-14 rounded-2xl border text-center transition ${ref === i ? 'bg-[var(--acc)] text-ebony border-transparent' : target === i && mode === 'corda' ? 'border-[var(--acc)] bg-panel2' : 'border-line bg-panel2'}`}
              aria-label={`Tocar referência da corda ${st.label}`}
            >
              <div className="font-bold">{st.label}</div>
              <div className="text-xs opacity-75">{st.sci}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
