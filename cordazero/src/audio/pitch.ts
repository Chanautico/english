// Detecção de frequência fundamental pelo algoritmo YIN (de Cheveigné & Kawahara, 2002).
export interface PitchResult { freq: number; clarity: number; rms: number; raw?: number }

let diff: Float32Array | null = null;

export function detectPitchYIN(
  buf: Float32Array,
  sampleRate: number,
  minFreq = 70,
  maxFreq = 1500,
  threshold = 0.15,
): PitchResult | null {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.008) return null; // silêncio

  const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
  const tauMax = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / minFreq));
  const W = n - tauMax;
  if (!diff || diff.length < tauMax + 1) diff = new Float32Array(tauMax + 1);
  const d = diff;

  // 1) função diferença
  for (let tau = tauMin; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const v = buf[i] - buf[i + tau];
      s += v * v;
    }
    d[tau] = s;
  }
  // 2) diferença média normalizada cumulativa
  let running = 0;
  for (let tau = 1; tau < tauMin; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const v = buf[i] - buf[i + tau];
      s += v * v;
    }
    running += s;
  }
  for (let tau = tauMin; tau <= tauMax; tau++) {
    running += d[tau];
    d[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }
  // 3) primeiro mínimo abaixo do limiar
  let best = -1;
  for (let tau = tauMin + 1; tau < tauMax; tau++) {
    if (d[tau] < threshold) {
      while (tau + 1 < tauMax && d[tau + 1] < d[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    // sem mínimo claro: usa o mínimo global se for razoável
    let minV = 1;
    for (let tau = tauMin; tau <= tauMax; tau++) if (d[tau] < minV) { minV = d[tau]; best = tau; }
    if (minV > 0.35) return null;
  }
  // 4) interpolação parabólica
  let tauF = best;
  if (best > tauMin && best < tauMax) {
    const a = d[best - 1], b = d[best], c = d[best + 1];
    const den = a - 2 * b + c;
    if (den !== 0) tauF = best + (a - c) / (2 * den);
  }
  const freq = sampleRate / tauF;
  if (!isFinite(freq) || freq < minFreq || freq > maxFreq) return null;
  return { freq, clarity: 1 - Math.min(1, d[best]), rms };
}
