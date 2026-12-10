// Síntese de referência: timbre de corda friccionada (violino), corda dedilhada (Karplus-Strong) e clique.
import { getCtx, getMaster } from './engine';

export type Timbre = 'violino' | 'guitarra';

export interface Voice { stop: (at?: number) => void }

/** Timbre suave de corda friccionada: 2 dente-de-serra desafinados + filtro + vibrato atrasado. */
export function playBowed(freq: number, when = 0, dur = 1, vel = 0.5, vibrato = true, dest?: AudioNode, trillTo?: number): Voice {
  const c = getCtx();
  const t0 = Math.max(c.currentTime, when || c.currentTime);
  const out = c.createGain();
  out.gain.value = 0;

  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = Math.min(5200, freq * 7);
  lp.Q.value = 0.8;
  const body = c.createBiquadFilter(); // ressonância do corpo
  body.type = 'peaking';
  body.frequency.value = 2600;
  body.gain.value = 4;
  body.Q.value = 1.2;

  const oscs = [-4, 4].map((det) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    o.detune.value = det;
    o.connect(lp);
    return o;
  });

  if (trillTo) {
    // trinado: alterna rapidamente com a nota de cima e termina na nota principal
    const step = 1 / 13;
    const stopAt = t0 + Math.max(step * 2, dur * 0.85);
    let up = false;
    for (let t = t0 + 0.08; t < stopAt; t += step) {
      up = !up;
      oscs.forEach((o) => o.frequency.setValueAtTime(up ? trillTo : freq, t));
    }
    oscs.forEach((o) => o.frequency.setValueAtTime(freq, stopAt));
  } else if (vibrato) {
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 5.6;
    lfoGain.gain.setValueAtTime(0, t0);
    lfoGain.gain.linearRampToValueAtTime(0, t0 + Math.min(0.35, dur * 0.4));
    lfoGain.gain.linearRampToValueAtTime(freq * 0.004, t0 + Math.min(0.7, dur * 0.8));
    lfo.connect(lfoGain);
    oscs.forEach((o) => lfoGain.connect(o.frequency));
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.4);
  }

  lp.connect(body);
  body.connect(out);
  out.connect(dest ?? getMaster());

  const peak = vel * 0.22;
  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(peak, t0 + 0.06);
  out.gain.linearRampToValueAtTime(peak * 0.85, t0 + 0.18);
  const end = t0 + Math.max(0.08, dur);
  out.gain.setValueAtTime(peak * 0.85, end - 0.04);
  out.gain.linearRampToValueAtTime(0, end + 0.12);
  oscs.forEach((o) => {
    o.start(t0);
    o.stop(end + 0.2);
  });

  return {
    stop: (at?: number) => {
      const t = Math.max(c.currentTime, at ?? c.currentTime);
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.08);
      oscs.forEach((o) => {
        try { o.stop(t + 0.1); } catch { /* já parado */ }
      });
    },
  };
}

// Cache de buffers Karplus-Strong (gerados em JS, sem AudioWorklet → compatível com iOS antigo).
const ksCache = new Map<string, AudioBuffer>();
function ksBuffer(freq: number, seconds: number): AudioBuffer {
  const c = getCtx();
  const key = `${freq.toFixed(1)}:${seconds}`;
  const hit = ksCache.get(key);
  if (hit) return hit;
  const sr = c.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = c.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  const period = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  // pré-filtra o ruído para um ataque menos áspero
  for (let i = 1; i < period; i++) ring[i] = 0.6 * ring[i] + 0.4 * ring[i - 1];
  const decay = freq < 130 ? 0.9975 : 0.996;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    data[i] = v;
    ring[idx] = decay * 0.5 * (v + ring[next]);
    idx = next;
  }
  if (ksCache.size > 80) ksCache.clear();
  ksCache.set(key, buf);
  return buf;
}

/** Corda dedilhada (guitarra limpa). */
export function playPlucked(freq: number, when = 0, dur = 1.2, vel = 0.7, dest?: AudioNode): Voice {
  const c = getCtx();
  const t0 = Math.max(c.currentTime, when || c.currentTime);
  const src = c.createBufferSource();
  src.buffer = ksBuffer(freq, 2.6);
  const tone = c.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 3800;
  const g = c.createGain();
  g.gain.value = vel * 0.55;
  src.connect(tone);
  tone.connect(g);
  g.connect(dest ?? getMaster());
  const end = t0 + Math.max(0.15, dur);
  g.gain.setValueAtTime(vel * 0.55, end);
  g.gain.linearRampToValueAtTime(0, end + 0.25);
  src.start(t0);
  src.stop(end + 0.3);
  return {
    stop: (at?: number) => {
      const t = Math.max(c.currentTime, at ?? c.currentTime);
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.06);
      try { src.stop(t + 0.08); } catch { /* ok */ }
    },
  };
}

export function playTone(timbre: Timbre, freq: number, when = 0, dur = 1, vel = 0.6, dest?: AudioNode, trillTo?: number): Voice {
  return timbre === 'violino' ? playBowed(freq, when, dur, vel, true, dest, trillTo) : playPlucked(freq, when, dur + 0.4, vel, dest);
}

/** Acorde rasgueado (↓ grave→agudo, ↑ agudo→grave). */
export function strum(freqs: number[], when = 0, down = true, dur = 1.6, dest?: AudioNode) {
  const c = getCtx();
  const t0 = Math.max(c.currentTime, when || c.currentTime);
  const list = down ? freqs : [...freqs].reverse();
  list.forEach((f, i) => playPlucked(f, t0 + i * 0.022, dur, 0.5, dest));
}

/** Clique do metrônomo: level 2 = tempo 1, 1 = subdivisão acentuada, 0 = normal. */
export function click(when: number, level: 0 | 1 | 2 = 0, dest?: AudioNode) {
  const c = getCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'square';
  o.frequency.value = level === 2 ? 1760 : level === 1 ? 1320 : 980;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(level === 2 ? 0.5 : 0.3, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 600;
  o.connect(hp);
  hp.connect(g);
  g.connect(dest ?? getMaster());
  o.start(when);
  o.stop(when + 0.06);
}

/** Pequenos sons de feedback. */
export function chime(ok = true) {
  const c = getCtx();
  const t = c.currentTime;
  const notes = ok ? [880, 1318.5] : [330, 262];
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.09);
    g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.09 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.25);
    o.connect(g);
    g.connect(getMaster());
    o.start(t + i * 0.09);
    o.stop(t + i * 0.09 + 0.3);
  });
}

/** Barramento descartável: tudo que for agendado nele some ao chamar `kill()`. */
export function createBus() {
  const c = getCtx();
  const g = c.createGain();
  g.connect(getMaster());
  return {
    node: g as AudioNode,
    kill: () => {
      const t = c.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.05);
      window.setTimeout(() => g.disconnect(), 120);
    },
  };
}
