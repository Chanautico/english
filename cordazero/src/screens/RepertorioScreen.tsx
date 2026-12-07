import { useStore } from '../store/store';
import { LEVEL_LABEL, UPCOMING_SONGS } from '../data/songs';
import type { Level, Song, Track } from '../data/types';
import { Btn, Card, Chip, Icon, Progress } from '../components/ui';

export function RepertorioScreen({ track, openSong, openEditor, switchTrack }: {
  track: Track; openSong: (id: string) => void; openEditor: (id?: string) => void; switchTrack: () => void;
}) {
  const { s, allSongs, isSongUnlocked } = useStore();
  const levels: Level[] = ['facil', 'intermediario', 'avancado'];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl p-5 border border-line bg-gradient-to-br from-[#3a1d12] via-panel to-panel relative overflow-hidden">
        <svg className="absolute right-0 bottom-0 w-48 h-32 opacity-25" viewBox="0 0 200 120" aria-hidden="true">
          <path d="M0 90 Q50 70 100 90 T200 90 V120 H0Z" fill="#f08a4b" />
          <path d="M60 85 L60 20 L110 70 Z" fill="#f7f0ea" />
          <path d="M64 30 L64 85" stroke="#f7f0ea" strokeWidth="3" />
          <path d="M40 88 H130 L120 100 H50Z" fill="#f7f0ea" />
        </svg>
        <div className="relative">
          <div className="text-mute text-sm">Violino · modo especial</div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mt-1">Repertório Anime & Épico</h1>
          <p className="text-ink/85 mt-2 max-w-lg">Trechos-tema arranjados nota por nota, com corda, dedo e arco. Treine em loop a 50%, ouça o arranjo e toque com o microfone validando cada nota.</p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <Btn variant="primary" onClick={() => openEditor()}><Icon name="plus" size={18} /> Importar / criar música</Btn>
          </div>
        </div>
      </section>

      {track !== 'violino' && (
        <Card className="border-[var(--acc)]/50">
          <p className="mb-3">Este repertório foi arranjado para <strong>violino</strong> (corda, dedo e arco). Você pode ouvir e praticar as melodias mesmo assim, mas a digitação mostrada será a de guitarra.</p>
          <Btn onClick={switchTrack}><Icon name="violin" size={18} /> Mudar para a trilha Violino</Btn>
        </Card>
      )}

      {levels.map((lv) => {
        const list = allSongs.filter((sg) => sg.level === lv);
        const upcoming = UPCOMING_SONGS.filter((u) => u.level === lv);
        if (!list.length && !upcoming.length) return null;
        return (
          <section key={lv} className="space-y-3">
            <h2 className="text-xl font-bold">{LEVEL_LABEL[lv]}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((sg) => <SongCard key={sg.id} song={sg} unlocked={isSongUnlocked(sg)} xp={s.xp} stat={s.songStats[sg.id]} onOpen={() => openSong(sg.id)} onEdit={sg.custom ? () => openEditor(sg.id) : undefined} />)}
              {upcoming.map((u) => (
                <div key={u.title} className="rounded-3xl border border-dashed border-line p-4 opacity-75">
                  <div className="flex items-center gap-2 flex-wrap"><span className="font-bold">{u.title}</span><Chip>Em breve</Chip></div>
                  <div className="text-sm text-mute">{u.source} · {u.focus}</div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function SongCard({ song, unlocked, xp, stat, onOpen, onEdit }: {
  song: Song; unlocked: boolean; xp: number; stat?: { plays: number; best: number; mastered?: boolean }; onOpen: () => void; onEdit?: () => void;
}) {
  return (
    <div className={`rounded-3xl border bg-panel p-4 ${unlocked ? 'border-line' : 'border-line opacity-70'}`}>
      <button onClick={onOpen} disabled={!unlocked} className="w-full text-left min-h-12">
        <div className="flex items-start gap-3">
          <div className={`shrink-0 w-12 h-12 rounded-2xl grid place-items-center ${unlocked ? 'bg-[var(--acc)] text-ebony' : 'bg-panel2 text-mute'}`}>
            <Icon name={unlocked ? 'music' : 'lock'} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-lg leading-snug">{song.title}</div>
            <div className="text-sm text-mute">{song.source} · {song.meter} · {song.key}</div>
          </div>
          {stat?.mastered && <span className="text-warn" title="Dominada"><Icon name="star" /></span>}
        </div>
        <p className="text-sm text-ink/80 mt-2">{song.focus}</p>
      </button>
      {!unlocked ? (
        <div className="mt-3">
          <div className="text-xs text-mute mb-1">Desbloqueia com {song.unlockXp} XP ({xp}/{song.unlockXp})</div>
          <Progress value={xp / song.unlockXp} />
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-xs text-mute">{stat ? `Melhor: ${Math.round(stat.best * 100)}% · ${stat.plays}× tocada` : 'Ainda não tocada'}</span>
          {onEdit && <Btn variant="ghost" onClick={onEdit} className="text-sm"><Icon name="edit" size={16} /> Editar</Btn>}
        </div>
      )}
    </div>
  );
}
