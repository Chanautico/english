import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
export type Platform = 'installed' | 'inapp' | 'ios-safari' | 'ios-other' | 'android' | 'desktop';

/** Onde o app está aberto, para mostrar só o caminho de instalação que existe ali. */
export function detect(ua: string, touch: number, standalone: boolean): Platform {
  if (standalone) return 'installed';
  // iPad se apresenta como Mac, mas tem toque.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  const app = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Twitter|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//i.test(ua);
  if (ios) return app || !/Safari\//.test(ua) ? 'inapp' : /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua) ? 'ios-other' : 'ios-safari';
  if (/Android/.test(ua)) return app || /; wv\)/.test(ua) ? 'inapp' : 'android';
  return 'desktop';
}

let event: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
if (typeof window !== 'undefined') {
  // O Chrome oferece a instalação uma vez, logo ao abrir: guarda para usar no botão.
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); event = e as InstallEvent; emit(); });
  addEventListener('appinstalled', () => { event = null; installed = true; emit(); });
}
export const usePrompt = () => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, () => event);
export const platform = () =>
  detect(navigator.userAgent, navigator.maxTouchPoints, installed || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
export async function promptInstall() {
  const e = event;
  if (!e) return;
  event = null;
  await e.prompt();
  await e.userChoice;
  emit();
}
