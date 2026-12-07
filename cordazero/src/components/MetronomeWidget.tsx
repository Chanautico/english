import { useEffect, useRef, useState } from 'react';
import { Metronome, METERS, type Meter } from '../audio/metronome';
import { unlockAudio } from '../audio/engine';
import { usePracticeTimer } from '../store/store';
import { Btn, Icon } from './ui';

interface Props {
  bpm?: number;
  meter?: Meter;
  lockMeter?: boolean;
  seconds?: number;           // exercício cronometrado
  onDone?: () => void;
  onRunning?: (r: boolean) => void;
}

export function MetronomeWidget({ bpm: initialBpm = 80, meter: initialMeter = '4/4', lockMeter, seconds, onDone, onRunning }: Props) {
  const met = useRef<Metronome | null>(null);
  if (!met.current) met.current = new Metronome();
  const [bpm, setBpm] = useState(initialBpm);
  const [meter, setMeter] = useState<Meter>(initialMeter);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState<{ i: number; k: number } | null>(null);
  const [left, setLeft] = useState(seconds ?? 0);
  const taps = useRef<number[]>([]);
  usePracticeTimer(running);

  useEffect(() => { met.current!.bpm = bpm; }, [bpm]);
  useEffect(() => { met.current!.meter = meter; }, [meter]);
  useEffect(() => {
    const m = met.current!;
    m.onBeat = (e) => setBeat((b) => ({ i: e.index, k: (b?.k ?? 0) + 1 }));
    return () => { m.stop(); m.onBeat = null; };
  }, []);
  useEffect(() => { onRunning?.(running); }, [running, onRunning]);

  useEffect(() => {
    if (!running || !seconds) return;
    const t = window.setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          met.current!.stop();
          setRunning(false);
          onDone?.();
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, seconds, onDone]);

  const toggle = async () => {
    await unlockAudio();
    const m = met.current!;
    if (m.running) { m.stop(); setRunning(false); setBeat(null); }
    else { if (seconds && left === 0) setLeft(seconds); m.start(); setRunning(true); }
  };

  const tap = async () => {
    await unlockAudio();
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    if (taps.current.length >= 2) {
      const d = taps.current.slice(1).map((t, i) => t - taps.current[i]);
      const avg = d.reduce((a, b) => a + b, 0) / d.length;
      setBpm(Math.max(40, Math.min(220, Math.round(60000 / avg))));
    }
  };

  const pulses = METERS[meter].pulses;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2 py-2" aria-hidden="true">
        {Array.from({ length: pulses }, (_, i) => {
          const acc = METERS[meter].accents[i];
          const on = running && beat?.i === i;
          return (
            <div
              key={`${i}-${on ? beat?.k : 'x'}`}
              className={`rounded-full ${on ? 'beat-pop' : ''}`}
              style={{
                width: acc === 2 ? 30 : acc === 1 ? 24 : 18,
                height: acc === 2 ? 30 : acc === 1 ? 24 : 18,
                background: on ? (acc === 2 ? 'var(--acc)' : '#f7f0ea') : '#3d332e',
              }}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-3">
        <Btn onClick={() => setBpm((b) => Math.max(40, b - 1))} aria-label="Diminuir BPM" className="text-2xl w-14 h-14">−</Btn>
        <div className="text-center min-w-28">
          <div className="text-6xl font-extrabold tabular-nums leading-none">{bpm}</div>
          <div className="text-mute text-sm mt-1">BPM</div>
        </div>
        <Btn onClick={() => setBpm((b) => Math.min(220, b + 1))} aria-label="Aumentar BPM" className="text-2xl w-14 h-14">+</Btn>
      </div>
      <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(+e.target.value)} className="w-full" aria-label="BPM" />

      {!lockMeter && (
        <div className="grid grid-cols-4 gap-2">
          {(['4/4', '3/4', '6/8', '2/4'] as Meter[]).map((m) => (
            <Btn key={m} variant={meter === m ? 'primary' : 'soft'} onClick={() => setMeter(m)}>{m}</Btn>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Btn variant={running ? 'danger' : 'primary'} onClick={toggle} className="flex-1 min-h-14 text-lg">
          <Icon name={running ? 'stop' : 'play'} /> {running ? 'Parar' : seconds ? `Iniciar (${left || seconds}s)` : 'Iniciar'}
        </Btn>
        <Btn onClick={tap} className="min-h-14 px-5">Tap</Btn>
      </div>
      {seconds ? <div className="text-center text-mute">{running ? `Faltam ${left}s` : left === 0 ? 'Concluído!' : ''}</div> : null}
    </div>
  );
}
