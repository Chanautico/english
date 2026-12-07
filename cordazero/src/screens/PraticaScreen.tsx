import { useState } from 'react';
import type { Track } from '../data/types';
import { useStore } from '../store/store';
import { Tuner } from '../components/Tuner';
import { MetronomeWidget } from '../components/MetronomeWidget';
import { Btn, Card, Icon, Term } from '../components/ui';
import { midiToFreq, midiToName, VIOLIN_STRINGS, GUITAR_STRINGS } from '../music/theory';
import { unlockAudio } from '../audio/engine';
import { playTone } from '../audio/synth';

export function PraticaScreen({ track, wake }: { track: Track; wake: { supported: boolean; active: boolean; error: string | null } }) {
  const { s, setSettings } = useStore();
  const [tab, setTab] = useState<'afinador' | 'metronomo' | 'notas'>('afinador');

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Prática livre</h1>

      <Card className="flex items-center gap-3">
        <div className={`shrink-0 w-11 h-11 rounded-2xl grid place-items-center ${wake.active ? 'bg-warn text-ebony' : 'bg-panel2 text-mute'}`}><Icon name="sun" /></div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Tela sempre ligada</div>
          <div className="text-sm text-mute">{!wake.supported ? 'Seu navegador não suporta (iOS 16.4+ / Chrome 84+).' : wake.error ? wake.error : wake.active ? 'Ativa: a tela não vai apagar enquanto você toca.' : 'Desligada.'}</div>
        </div>
        <Btn variant={s.settings.wakeLock ? 'primary' : 'soft'} disabled={!wake.supported} onClick={() => setSettings({ wakeLock: !s.settings.wakeLock })} aria-pressed={s.settings.wakeLock}>
          {s.settings.wakeLock ? 'Ligada' : 'Ligar'}
        </Btn>
      </Card>

      <div className="grid grid-cols-3 gap-2" role="tablist">
        {([['afinador', 'Afinador'], ['metronomo', 'Metrônomo'], ['notas', 'Notas']] as const).map(([k, l]) => (
          <Btn key={k} variant={tab === k ? 'primary' : 'soft'} onClick={() => setTab(k)} role="tab" aria-selected={tab === k}>{l}</Btn>
        ))}
      </div>

      {tab === 'afinador' && <Card><Tuner track={track} /></Card>}
      {tab === 'metronomo' && (
        <Card>
          <MetronomeWidget bpm={80} />
          <p className="text-sm text-mute mt-4">Dica: em <Term k="seisoito">6/8</Term> o metrônomo clica as 6 colcheias, com acento no 1 e no 4. Toque “Tap” no ritmo para descobrir o <Term k="bpm">BPM</Term> de uma música.</p>
        </Card>
      )}
      {tab === 'notas' && <NotesGrid track={track} a4={s.settings.a4} />}
    </div>
  );
}

function NotesGrid({ track, a4 }: { track: Track; a4: number }) {
  const strings = track === 'violino'
    ? VIOLIN_STRINGS.map((x) => ({ label: `Corda ${x.name}`, midi: x.midi, span: 8 }))
    : [...GUITAR_STRINGS].reverse().map((x) => ({ label: `Corda ${x.num} (${x.name})`, midi: x.midi, span: 5 }));
  const play = async (m: number) => { await unlockAudio(); playTone(track, midiToFreq(m, a4), 0, 1.2, 0.6); };
  return (
    <Card className="space-y-4">
      <p className="text-mute text-sm">Toque para ouvir cada nota da {track === 'violino' ? '1ª posição' : 'região aberta (casas 0–4)'}.</p>
      {strings.map((st) => (
        <div key={st.label}>
          <div className="text-sm font-semibold mb-1.5">{st.label}</div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {Array.from({ length: st.span }, (_, k) => {
              const m = st.midi + k;
              const nm = midiToName(m);
              return (
                <button key={k} onClick={() => play(m)} className="shrink-0 min-w-12 min-h-12 rounded-xl bg-panel2 border border-line px-2 active:bg-[var(--acc)] active:text-ebony">
                  <div className="font-bold text-sm">{nm.pt}</div>
                  <div className="text-[10px] text-mute">{track === 'violino' ? (k === 0 ? 'solta' : `+${k}st`) : `casa ${k}`}</div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </Card>
  );
}
