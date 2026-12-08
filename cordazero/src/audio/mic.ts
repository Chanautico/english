// Microfone com filtros de voz DESLIGADOS (essencial para som contínuo de violino/guitarra).
import { getCtx, setAudioSession, unlockAudio } from './engine';
import { detectPitchYIN, type PitchResult } from './pitch';

type Sub = (r: PitchResult | null, rms: number) => void;

let stream: MediaStream | null = null;
let analyser: AnalyserNode | null = null;
let source: MediaStreamAudioSourceNode | null = null;
let raf = 0;
let lastRun = 0;
const subs = new Set<Sub>();
let buf: Float32Array<ArrayBuffer> | null = null;
const recent: number[] = [];

export class MicError extends Error {
  constructor(public kind: 'insecure' | 'denied' | 'unsupported' | 'other', msg: string) {
    super(msg);
  }
}

async function open() {
  if (stream) return;
  if (!window.isSecureContext) {
    throw new MicError('insecure', 'O microfone só funciona em HTTPS (ou localhost). Abra o app por um link https://.');
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new MicError('unsupported', 'Este navegador não permite acesso ao microfone aqui. Se estiver dentro de outro app, abra no Safari/Chrome.');
  }
  await unlockAudio();
  setAudioSession('play-and-record');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      },
      video: false,
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      throw new MicError('denied', 'Permissão de microfone negada. Libere nas configurações do navegador (ícone de cadeado) e tente de novo.');
    }
    throw new MicError('other', 'Não foi possível abrir o microfone: ' + ((e as Error)?.message || name));
  }
  const c = getCtx();
  source = c.createMediaStreamSource(stream);
  const hp = c.createBiquadFilter(); // remove ronco de baixa frequência
  hp.type = 'highpass';
  hp.frequency.value = 60;
  analyser = c.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0;
  source.connect(hp);
  hp.connect(analyser); // NÃO conectamos à saída: sem microfonia
  buf = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
  loop();
}

function median(a: number[]) {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

function loop() {
  raf = requestAnimationFrame(loop);
  const now = performance.now();
  if (now - lastRun < 33) return; // ~30 análises/s: leve para celulares
  lastRun = now;
  if (!analyser || !buf) return;
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i += 4) sum += buf[i] * buf[i];
  const level = Math.sqrt(sum / (buf.length / 4));
  // janela de ~43 ms (2048 amostras): boa resolução no tempo (vibrato) e ainda cobre o Mi grave da guitarra
  const r = detectPitchYIN(buf.subarray(buf.length - 2048), getCtx().sampleRate, 70, 1600);
  let out: PitchResult | null = null;
  if (r && r.clarity > 0.8) {
    recent.push(r.freq);
    if (recent.length > 3) recent.shift();
    out = { ...r, freq: median(recent), raw: r.freq };
  } else {
    recent.length = 0;
  }
  subs.forEach((s) => s(out, level));
}

function close() {
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  source?.disconnect();
  stream = null;
  analyser = null;
  source = null;
  setAudioSession('playback');
}

/** Inscreve-se na detecção de altura. Retorna a função de cancelamento. */
export async function listenPitch(fn: Sub): Promise<() => void> {
  subs.add(fn);
  try {
    await open();
  } catch (e) {
    subs.delete(fn);
    throw e;
  }
  return () => {
    subs.delete(fn);
    if (subs.size === 0) close();
  };
}

export function micActive() {
  return !!stream;
}
