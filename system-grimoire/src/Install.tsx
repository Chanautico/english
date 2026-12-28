import { Check, Copy, Download, Ellipsis, EllipsisVertical, Share, SquarePlus, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { platform, promptInstall, usePrompt, type Platform } from './pwa';

const STEPS: Partial<Record<Platform, [LucideIcon, ReactNode][]>> = {
  'ios-safari': [
    [Share, <>Toque em <b>Compartilhar</b>, na barra do Safari. Não apareceu? Toque antes nos <b>três pontos</b> ao lado do endereço.</>],
    [SquarePlus, <>Role a lista e toque em <b>Adicionar à Tela de Início</b>. Se não estiver lá, toque em <b>Ver Mais</b>.</>],
    [Check, <>Deixe <b>Abrir como App da Web</b> ligado, se aparecer, e toque em <b>Adicionar</b>.</>],
  ],
  'ios-other': [
    [Share, <>Toque em <b>Compartilhar</b>, perto do endereço do site.</>],
    [SquarePlus, <>Role a lista e toque em <b>Adicionar à Tela de Início</b>. Se não encontrar, abra este site no <b>Safari</b>.</>],
    [Check, <>Toque em <b>Adicionar</b>.</>],
  ],
  android: [
    [EllipsisVertical, <>Abra o menu do navegador, nos <b>três pontos</b>.</>],
    [Download, <>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>. Se não houver, abra este site no <b>Chrome</b>.</>],
    [Check, <>Confirme em <b>Instalar</b>.</>],
  ],
  desktop: [
    [Download, <>No Chrome ou no Edge, clique no ícone de <b>instalar</b> no fim da barra de endereço.</>],
    [Share, <>No celular, abra <b className="break-all">{typeof location === 'undefined' ? '' : location.host}</b> e volte a esta tela para ver o passo a passo dele.</>],
  ],
  inapp: [
    [Ellipsis, <>Você está no navegador de outro aplicativo, e aqui não dá para instalar. Procure <b>Abrir no Safari</b> ou <b>Abrir no Chrome</b> no menu.</>],
    [Copy, <>Ou copie o endereço abaixo e cole no Safari (iPhone) ou no Chrome (Android).</>],
  ],
};

export function InstallGuide() {
  const ready = usePrompt();
  const [copied, setCopied] = useState(false);
  const where = platform();
  if (where === 'installed') return <p className="flex items-center gap-2 text-gain"><Check size={18} />O GRIMOIRE já está instalado neste aparelho.</p>;
  if (ready) return <button className="btn btn-gold w-full" onClick={() => void promptInstall()}><Download size={18} />Instalar o GRIMOIRE</button>;
  return (
    <>
      <ol className="space-y-3">
        {STEPS[where]!.map(([Icon, text], i) => <li key={i} className="flex gap-3 leading-snug"><span className="grid size-8 shrink-0 place-items-center border border-system/50 bg-system/10 text-system"><Icon size={18} /></span><span className="self-center">{text}</span></li>)}
      </ol>
      {where !== 'desktop' && <button className="btn btn-line mt-3 w-full" onClick={() => navigator.clipboard?.writeText(location.origin + location.pathname).then(() => setCopied(true), () => {})}>{copied ? <Check size={17} className="text-gain" /> : <Copy size={17} />}{copied ? 'Endereço copiado' : 'Copiar endereço do site'}</button>}
      {where.startsWith('ios') && <p className="mt-2 text-sm leading-snug text-soft">Abriu este site por um link em outro app? Toque no ícone da bússola para ir ao Safari. No app instalado, entre com a sua conta mais uma vez.</p>}
      <a className="mt-1 inline-flex min-h-11 items-center text-[15px] text-system underline" href="./instalar.html">Ver o tutorial para todos os navegadores</a>
    </>
  );
}
