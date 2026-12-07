// Metrônomo com agendamento "lookahead" (preciso mesmo com a UI ocupada).
import { getCtx } from './engine';
import { click } from './synth';

export type Meter = '2/4' | '3/4' | '4/4' | '6/8';

export const METERS: Record<Meter, { pulses: number; accents: (0 | 1 | 2)[]; label: string }> = {
  '2/4': { pulses: 2, accents: [2, 0], label: '2/4' },
  '3/4': { pulses: 3, accents: [2, 0, 0], label: '3/4' },
  '4/4': { pulses: 4, accents: [2, 0, 0, 0], label: '4/4' },
  // 6/8: clicamos as 6 colcheias, acento forte no 1 e médio no 4 (duas "batidas" de 3)
  '6/8': { pulses: 6, accents: [2, 0, 0, 1, 0, 0], label: '6/8' },
};

export interface BeatEvent { index: number; time: number; level: 0 | 1 | 2 }

export class Metronome {
  bpm = 80;
  meter: Meter = '4/4';
  muted = false;
  private timer: number | null = null;
  private nextTime = 0;
  private index = 0;
  onBeat: ((e: BeatEvent) => void) | null = null;

  get running() { return this.timer !== null; }

  /** Inicia; `startAt` permite sincronizar com outra programação de áudio. */
  start(startAt?: number) {
    if (this.timer !== null) return;
    const c = getCtx();
    this.index = 0;
    this.nextTime = startAt ?? c.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), 25);
    this.tick();
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private tick() {
    const c = getCtx();
    const info = METERS[this.meter];
    while (this.nextTime < c.currentTime + 0.12) {
      const pos = this.index % info.pulses;
      const level = info.accents[pos];
      if (!this.muted) click(this.nextTime, level);
      const ev = { index: pos, time: this.nextTime, level };
      const delay = Math.max(0, (this.nextTime - c.currentTime) * 1000);
      window.setTimeout(() => this.onBeat?.(ev), delay);
      this.nextTime += 60 / this.bpm;
      this.index++;
    }
  }
}
