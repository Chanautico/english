import { useEffect, useRef, useState } from 'react';
import { listenPitch, MicError } from '../audio/mic';
import type { PitchResult } from '../audio/pitch';

/** Liga o microfone enquanto `on` for verdadeiro e devolve a última leitura. */
export function usePitch(on: boolean, onFrame?: (r: PitchResult | null, rms: number) => void) {
  const [pitch, setPitch] = useState<PitchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef(onFrame);
  cb.current = onFrame;

  useEffect(() => {
    if (!on) { setPitch(null); setReady(false); return; }
    let stop: (() => void) | null = null;
    let cancelled = false;
    setError(null);
    listenPitch((r, rms) => {
      setPitch(r);
      cb.current?.(r, rms);
    })
      .then((s) => {
        if (cancelled) s();
        else { stop = s; setReady(true); }
      })
      .catch((e: unknown) => setError(e instanceof MicError ? e.message : 'Erro ao abrir o microfone.'));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [on]);

  return { pitch, error, ready };
}
