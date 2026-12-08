import { PHASES, flatLessons } from '../data/curriculum';
import { useStore } from '../store/store';
import type { Track } from '../data/types';
import { Card, Chip, Icon, Progress } from '../components/ui';

export function TrilhaScreen({ track, openLesson }: { track: Track; openLesson: (id: string) => void }) {
  const { s } = useStore();
  const all = flatLessons(track);
  const doneCount = all.filter((l) => s.completed[l.id]).length;
  const nextLesson = all.find((l) => !s.completed[l.id]);
  const unlocked = (id: string) => {
    if (s.settings.freeMode) return true;
    const i = all.findIndex((l) => l.id === id);
    return i === 0 || !!s.completed[all[i - 1].id];
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl p-5 border border-line bg-gradient-to-br from-panel2 to-panel relative overflow-hidden">
        <div className="absolute -right-8 -bottom-10 opacity-15 text-[var(--acc)]" aria-hidden="true">
          <Icon name={track === 'violino' ? 'violin' : 'guitar'} size={180} />
        </div>
        <div className="relative">
          <div className="text-mute text-sm">Trilha {track === 'violino' ? 'Violino' : 'Guitarra'}</div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mt-1">
            {doneCount === 0 ? 'Do zero, um passo por vez.' : doneCount === all.length ? 'Trilha completa: do zero ao avançado!' : `${doneCount} de ${all.length} lições`}
          </h1>
          <Progress value={doneCount / all.length} className="mt-4 max-w-md" />
          {nextLesson && (
            <button onClick={() => openLesson(nextLesson.id)} className="mt-4 min-h-12 px-5 rounded-2xl bg-[var(--acc)] text-ebony font-bold inline-flex items-center gap-2 active:scale-[.97]">
              <Icon name="play" size={18} /> {doneCount === 0 ? 'Começar' : 'Continuar'}: {nextLesson.title}
            </button>
          )}
        </div>
      </section>

      {PHASES[track].map((phase) => (
        <section key={phase.id} className="space-y-3">
          <h2 className="text-xl font-bold flex items-center gap-2">
            {phase.title}
            <span className="text-mute text-sm font-normal">Módulos {phase.id === 'iniciante' ? '0–2' : phase.id === 'intermediario' ? '3–5' : '6–8'}</span>
          </h2>

          {phase.modules.map((m) => {
            const done = m.lessons.filter((l) => s.completed[l.id]).length;
            return (
              <Card key={m.id}>
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-12 h-12 rounded-2xl grid place-items-center font-extrabold text-xl bg-panel2 border border-line text-[var(--acc)]">{m.index}</div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold leading-snug">{m.title}</h3>
                    <p className="text-sm text-mute">{m.goal}</p>
                    <Progress value={done / m.lessons.length} className="mt-2" />
                  </div>
                </div>
                <ol className="mt-3 divide-y divide-line">
                  {m.lessons.map((l) => {
                    const isDone = !!s.completed[l.id];
                    const open = unlocked(l.id);
                    const isNext = nextLesson?.id === l.id;
                    return (
                      <li key={l.id}>
                        <button
                          disabled={!open}
                          onClick={() => openLesson(l.id)}
                          className="w-full min-h-14 py-2.5 flex items-center gap-3 text-left disabled:opacity-45"
                        >
                          <span className={`shrink-0 w-9 h-9 rounded-full grid place-items-center ${isDone ? 'bg-ok text-ebony' : isNext ? 'bg-[var(--acc)] text-ebony' : 'bg-panel2 border border-line text-mute'}`}>
                            <Icon name={isDone ? 'check' : open ? 'play' : 'lock'} size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold leading-snug">{l.title}</span>
                            <span className="block text-sm text-mute truncate">{l.summary}</span>
                          </span>
                          <span className="shrink-0 text-xs text-mute text-right">{l.minutes} min<br />+{l.xp} XP</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </Card>
            );
          })}

          {phase.upcoming?.map((u) => (
            <div key={u.index} className="rounded-3xl border border-dashed border-line p-4 flex items-start gap-3 opacity-80">
              <div className="shrink-0 w-12 h-12 rounded-2xl grid place-items-center font-extrabold text-xl bg-panel text-mute">{u.index}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><h3 className="font-bold">{u.title}</h3><Chip>Em breve</Chip></div>
                <p className="text-sm text-mute">{u.topics}</p>
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
