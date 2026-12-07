import type { Lesson, Phase, Track } from './types';
import { VIOLIN_PHASES } from './violin';
import { GUITAR_PHASES } from './guitar';

export const PHASES: Record<Track, Phase[]> = { violino: VIOLIN_PHASES, guitarra: GUITAR_PHASES };

export function flatLessons(track: Track): (Lesson & { moduleIndex: number; moduleTitle: string })[] {
  return PHASES[track].flatMap((p) => p.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleIndex: m.index, moduleTitle: m.title }))));
}

export function findLesson(id: string) {
  for (const t of ['violino', 'guitarra'] as Track[]) {
    const l = flatLessons(t).find((x) => x.id === id);
    if (l) return { lesson: l, track: t };
  }
  return null;
}
