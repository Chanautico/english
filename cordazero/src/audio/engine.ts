// Núcleo do Web Audio: um único AudioContext compartilhado + desbloqueio para iOS/Android.
type AC = typeof AudioContext;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let unlocked = false;
const listeners = new Set<(ok: boolean) => void>();

export function getCtx(): AudioContext {
  if (!ctx) {
    const Ctor: AC = window.AudioContext || (window as unknown as { webkitAudioContext: AC }).webkitAudioContext;
    ctx = new Ctor({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  return ctx;
}

export function getMaster(): GainNode {
  getCtx();
  return master!;
}

export function setMasterVolume(v: number) {
  getMaster().gain.value = Math.max(0, Math.min(1, v));
}

export function isAudioUnlocked() {
  return unlocked && ctx?.state === 'running';
}

export function onUnlockChange(fn: (ok: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * iOS 17+: a "Audio Session API" decide como o Safari trata o som.
 * 'playback' faz o Web Audio tocar mesmo com a chave do iPhone no modo silencioso;
 * 'play-and-record' é usado enquanto o microfone está aberto.
 */
export function setAudioSession(type: 'playback' | 'play-and-record' | 'auto') {
  const nav = navigator as unknown as { audioSession?: { type: string } };
  try { if (nav.audioSession) nav.audioSession.type = type; } catch { /* sem suporte */ }
}

/** Deve ser chamado dentro de um gesto do usuário (toque/clique). */
export async function unlockAudio(): Promise<boolean> {
  const c = getCtx();
  if (!unlocked) setAudioSession('playback');
  try {
    if (c.state !== 'running') await c.resume();
    // Buffer silencioso: exigência histórica do Safari iOS para "acordar" a saída de áudio.
    const b = c.createBuffer(1, 1, 22050);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(c.destination);
    s.start(0);
  } catch {
    /* ignora: tentaremos de novo no próximo toque */
  }
  const ok = c.state === 'running';
  if (ok !== unlocked) {
    unlocked = ok;
    listeners.forEach((l) => l(ok));
  }
  return ok;
}

/** Instala ouvintes globais: o primeiro toque em qualquer lugar destrava o áudio. */
export function installAudioUnlock() {
  const events = ['pointerdown', 'touchend', 'keydown', 'click'];
  const handler = () => {
    unlockAudio().then((ok) => {
      if (ok) events.forEach((e) => document.removeEventListener(e, handler, true));
    });
  };
  events.forEach((e) => document.addEventListener(e, handler, true));
  // iOS suspende/"interrompe" o contexto ao ir para segundo plano: retomamos ao voltar.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      events.forEach((e) => document.addEventListener(e, handler, true));
    }
  });
}
