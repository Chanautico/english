import { useCallback, useEffect, useRef, useState } from 'react';

type Sentinel = { release: () => Promise<void>; released: boolean; addEventListener: (e: 'release', f: () => void) => void };

/** Screen Wake Lock API: mantém a tela ligada enquanto o aluno toca. Reativa ao voltar para a aba. */
export function useWakeLock(enabled: boolean) {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinel = useRef<Sentinel | null>(null);

  const request = useCallback(async () => {
    if (!supported) return;
    try {
      const s = (await (navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock.request('screen'));
      sentinel.current = s;
      setActive(true);
      setError(null);
      s.addEventListener('release', () => setActive(false));
    } catch (e) {
      setActive(false);
      setError((e as Error).message || 'Não foi possível manter a tela ligada.');
    }
  }, [supported]);

  useEffect(() => {
    if (!enabled) {
      sentinel.current?.release().catch(() => {});
      sentinel.current = null;
      setActive(false);
      return;
    }
    request();
    const onVis = () => {
      if (document.visibilityState === 'visible' && enabled && (!sentinel.current || sentinel.current.released)) request();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [enabled, request]);

  return { supported, active, error };
}
