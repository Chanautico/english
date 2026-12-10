import { useState } from 'react';
import { useStore } from '../store/store';
import type { Song, Track } from '../data/types';
import { LEVEL_LABEL } from '../data/songs';
import { NotePractice } from '../components/NotePractice';
import { Btn, Card, Chip, Icon, Term } from '../components/ui';

export function SongScreen({ song, track, onBack, onEdit }: { song: Song; track: Track; onBack: () => void; onEdit?: () => void }) {
  const { s, recordSong, award } = useStore();
  const stat = s.songStats[song.id];
  const [showTips, setShowTips] = useState(!stat);
  const initialTempo = !stat || stat.best < 0.8 ? 50 : 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Btn variant="ghost" onClick={onBack} aria-label="Voltar" className="px-2"><Icon name="back" /></Btn>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight truncate">{song.title}</h1>
          <div className="text-sm text-mute truncate">{song.source}</div>
        </div>
        {onEdit && <Btn variant="soft" onClick={onEdit} aria-label="Editar música"><Icon name="edit" size={18} /></Btn>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip>{LEVEL_LABEL[song.level]}</Chip>
        <Chip>{song.meter === '6/8' ? <Term k="seisoito">6/8</Term> : song.meter}</Chip>
        <Chip>{song.key}</Chip>
        <Chip>♩ = {song.bpm}</Chip>
        {stat?.mastered && <Chip className="text-warn border-warn/50"><Icon name="star" size={12} /> Dominada</Chip>}
      </div>

      {song.approx && (
        <div className="rounded-2xl border border-warn/50 bg-warn/10 p-3 text-[15px] flex gap-2">
          <Icon name="info" className="shrink-0 text-warn mt-0.5" />
          <span><strong>Melodia aproximada.</strong> Este arranjo foi escrito de ouvido/memória. Compare com a música original e, se alguma nota soar diferente, ajuste importando sua versão em ABC no editor.</span>
        </div>
      )}

      <Card className="!p-0 overflow-hidden">
        <button onClick={() => setShowTips((v) => !v)} className="w-full min-h-12 px-4 flex items-center justify-between text-left" aria-expanded={showTips}>
          <span className="font-semibold">Foco: {song.focus}</span>
          <span className={`transition ${showTips ? 'rotate-90' : ''}`}><Icon name="next" size={18} /></span>
        </button>
        {showTips && (
          <ul className="px-4 pb-4 space-y-2 text-[15.5px] text-ink/90 list-disc pl-8">
            {song.tips.map((t, i) => <li key={i}>{t}</li>)}
            {song.custom ? null : <li className="text-mute list-none -ml-4 text-sm">Trecho-tema curto em arranjo simplificado para estudo.</li>}
          </ul>
        )}
      </Card>

      <NotePractice
        notes={song.notes}
        bpm={song.bpm}
        meter={song.meter}
        track={track}
        full
        sections={song.sections}
        initialTempo={initialTempo}
        pickup={song.pickup ?? 0}
        keySig={song.keySig ?? 0}
        onComplete={(acc, tempo, mode) => {
          if (mode === 'listen') return;
          recordSong(song.id, acc, tempo);
          if (song.id === 'hes-a-pirate' && acc >= 0.9 && tempo >= 100) award('pirata', 'Capitão do navio (He\'s a Pirate a 100%)');
          if (song.id === 'binks-sake' && acc >= 0.9 && tempo >= 100) award('binks', 'Bando do Chapéu de Palha (Binks\' Sake a 100%)');
        }}
      />
    </div>
  );
}
