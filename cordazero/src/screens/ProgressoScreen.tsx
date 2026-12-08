import { useEffect, useRef, useState } from 'react';
import { getOfflineState, onOfflineState, type OfflineState } from '../offline';
import { parseBackup } from '../store/store';
import { todayStr, useStore } from '../store/store';
import { flatLessons, PHASES } from '../data/curriculum';
import { BUILTIN_SONGS } from '../data/songs';
import { Btn, Card, Icon, Progress } from '../components/ui';

export function ProgressoScreen() {
  const { s, setSettings, reset, allSongs } = useStore();
  const [confirm, setConfirm] = useState(false);
  const level = Math.floor(s.xp / 100) + 1;
  const vl = flatLessons('violino'), gl = flatLessons('guitarra');
  const vDone = vl.filter((l) => s.completed[l.id]).length;
  const gDone = gl.filter((l) => s.completed[l.id]).length;

  const phaseLessons = (t: 'violino' | 'guitarra', k: number) => PHASES[t][k].modules.flatMap((m) => m.lessons);
  const phaseDone = (t: 'violino' | 'guitarra', k: number) => phaseLessons(t, k).every((l) => s.completed[l.id]);

  // últimos 7 dias
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - k));
    const key = todayStr(d);
    return { key, label: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), min: Math.round((s.practice[key] ?? 0) / 60) };
  });
  const maxMin = Math.max(10, ...days.map((d) => d.min));
  const weekMin = days.reduce((a, d) => a + d.min, 0);

  const badges = [
    { id: 'first', label: 'Primeira lição', got: Object.keys(s.completed).length > 0 },
    { id: 'afinado', label: 'Afinou uma corda', got: s.badges.includes('afinado') },
    { id: 'v-ini', label: 'Violino: Iniciante', got: phaseDone('violino', 0) },
    { id: 'v-int', label: 'Violino: Intermediário', got: phaseDone('violino', 1) },
    { id: 'v-adv', label: 'Violino: Avançado', got: phaseDone('violino', 2) },
    { id: 'g-ini', label: 'Guitarra: Iniciante', got: phaseDone('guitarra', 0) },
    { id: 'g-int', label: 'Guitarra: Intermediário', got: phaseDone('guitarra', 1) },
    { id: 'g-adv', label: 'Guitarra: Avançado', got: phaseDone('guitarra', 2) },
    { id: 'st3', label: 'Ofensiva de 3 dias', got: s.streak.best >= 3 },
    { id: 'st7', label: 'Ofensiva de 7 dias', got: s.streak.best >= 7 },
    { id: 'binks', label: "Binks' Sake a 100%", got: s.badges.includes('binks') },
    { id: 'pirata', label: "He's a Pirate a 100%", got: s.badges.includes('pirata') },
    { id: 'xp500', label: '500 XP', got: s.xp >= 500 },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Progresso</h1>

      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center !p-3">
          <div className="text-3xl font-extrabold text-[var(--acc)] tabular-nums">{s.xp}</div>
          <div className="text-xs text-mute">XP · nível {level}</div>
        </Card>
        <Card className="text-center !p-3">
          <div className="text-3xl font-extrabold text-warn tabular-nums flex items-center justify-center gap-1"><Icon name="flame" size={24} />{s.streak.count}</div>
          <div className="text-xs text-mute">dias seguidos (recorde {s.streak.best})</div>
        </Card>
        <Card className="text-center !p-3">
          <div className="text-3xl font-extrabold tabular-nums">{weekMin}</div>
          <div className="text-xs text-mute">min nesta semana</div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-1"><span className="font-semibold">Nível {level}</span><span className="text-sm text-mute">{s.xp % 100}/100 XP</span></div>
        <Progress value={(s.xp % 100) / 100} />
      </Card>

      <Card>
        <h2 className="font-bold mb-3">Minutos de prática (7 dias)</h2>
        <div className="flex items-end gap-2 h-36" role="img" aria-label={`Minutos por dia: ${days.map((d) => `${d.label} ${d.min}`).join(', ')}`}>
          {days.map((d) => (
            <div key={d.key} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span className="text-xs text-mute tabular-nums">{d.min || ''}</span>
              <div className="w-full rounded-t-lg bg-[var(--acc)]" style={{ height: `${(d.min / maxMin) * 100}%`, minHeight: d.min ? 4 : 2, opacity: d.min ? 1 : 0.25 }} />
              <span className={`text-xs ${d.key === todayStr() ? 'text-ink font-bold' : 'text-mute'}`}>{d.label}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-mute mt-2">Conta o tempo com afinador, metrônomo, exercícios ou músicas ativos.</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">Trilhas</h2>
        {(['violino', 'guitarra'] as const).map((t) => (
          <div key={t} className="space-y-2">
            <div className="flex justify-between text-sm font-semibold"><span>{t === 'violino' ? 'Violino' : 'Guitarra'}</span><span className="text-mute">{t === 'violino' ? vDone : gDone}/{t === 'violino' ? vl.length : gl.length} lições</span></div>
            {PHASES[t].map((ph, k) => {
              const ls = phaseLessons(t, k);
              const d = ls.filter((l) => s.completed[l.id]).length;
              return (
                <div key={ph.id}>
                  <div className="flex justify-between text-xs text-mute mb-1"><span>{ph.title}</span><span>{d}/{ls.length}</span></div>
                  <Progress value={ls.length ? d / ls.length : 0} />
                </div>
              );
            })}
          </div>
        ))}
        <div className="text-sm text-mute">Músicas desbloqueadas: {BUILTIN_SONGS.filter((sg) => s.settings.freeMode || s.xp >= sg.unlockXp).length}/{BUILTIN_SONGS.length} · na sua biblioteca: {allSongs.length - BUILTIN_SONGS.length}</div>
      </Card>

      <Card>
        <h2 className="font-bold mb-3">Conquistas</h2>
        <div className="grid grid-cols-3 gap-2">
          {badges.map((b) => (
            <div key={b.id} className={`rounded-2xl border p-2 text-center ${b.got ? 'border-warn/60 bg-warn/10' : 'border-line opacity-50'}`}>
              <div className={b.got ? 'text-warn' : 'text-mute'}><Icon name={b.got ? 'star' : 'lock'} className="mx-auto" /></div>
              <div className="text-[12px] leading-tight mt-1">{b.label}</div>
            </div>
          ))}
        </div>
      </Card>

      <BackupCard />

      <Card className="space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Icon name="settings" size={18} /> Ajustes</h2>
        <Row label={`Lá de referência: ${s.settings.a4} Hz`} hint="Orquestras usam 440–443 Hz.">
          <input type="range" min={430} max={446} value={s.settings.a4} onChange={(e) => setSettings({ a4: +e.target.value })} className="w-full" aria-label="Frequência do Lá" />
        </Row>
        <Row label={`Tolerância dos exercícios: ±${s.settings.tolerance} cents`} hint="Menor = mais exigente. Iniciantes: 35–50.">
          <input type="range" min={15} max={60} step={5} value={s.settings.tolerance} onChange={(e) => setSettings({ tolerance: +e.target.value })} className="w-full" aria-label="Tolerância" />
        </Row>
        <Row label={`Volume dos sons: ${Math.round(s.settings.volume * 100)}%`}>
          <input type="range" min={0} max={1} step={0.05} value={s.settings.volume} onChange={(e) => setSettings({ volume: +e.target.value })} className="w-full" aria-label="Volume" />
        </Row>
        <Toggle label="Contagem de 1 compasso antes de tocar" on={s.settings.countIn} set={(v) => setSettings({ countIn: v })} />
        <Toggle label="Manter a tela ligada" on={s.settings.wakeLock} set={(v) => setSettings({ wakeLock: v })} />
        <Toggle label="Modo livre (desbloquear todas as lições e músicas)" on={s.settings.freeMode} set={(v) => setSettings({ freeMode: v })} />
        {!confirm ? (
          <Btn variant="danger" onClick={() => setConfirm(true)} className="w-full"><Icon name="trash" size={18} /> Apagar todo o progresso</Btn>
        ) : (
          <div className="rounded-2xl border border-bad/40 p-3 space-y-2">
            <p>Isso apaga XP, ofensiva, lições, músicas importadas e ajustes deste aparelho.</p>
            <div className="flex gap-2"><Btn onClick={() => setConfirm(false)} className="flex-1">Cancelar</Btn><Btn variant="danger" onClick={() => { reset(); setConfirm(false); }} className="flex-1">Apagar</Btn></div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div><div className="text-[15px]">{label}</div>{hint && <div className="text-xs text-mute">{hint}</div>}{children}</div>;
}
function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button onClick={() => set(!on)} className="w-full min-h-12 flex items-center justify-between gap-3 text-left" role="switch" aria-checked={on}>
      <span className="text-[15px]">{label}</span>
      <span className={`shrink-0 w-14 h-8 rounded-full p-1 transition ${on ? 'bg-[var(--acc)]' : 'bg-panel2 border border-line'}`}>
        <span className={`block w-6 h-6 rounded-full bg-ink transition ${on ? 'translate-x-6' : ''}`} />
      </span>
    </button>
  );
}

function BackupCard() {
  const { exportData, importData, toast } = useStore();
  const [offline, setOffline] = useState<OfflineState>(getOfflineState());
  const [pending, setPending] = useState<{ raw: string; summary: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => onOfflineState(setOffline), []);

  const fileName = `cordazero-backup-${todayStr()}.json`;

  const save = async () => {
    const text = exportData();
    const file = new File([text], fileName, { type: 'application/json' });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    // iPhone: a folha de compartilhar permite "Salvar em Arquivos", AirDrop, WhatsApp, e-mail…
    if (nav.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Backup do CordaZero' }); return; } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return;
      }
    }
    try {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Backup salvo nos downloads.');
    } catch {
      toast('Não foi possível salvar o arquivo aqui. Use “Copiar como texto”.');
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(exportData()); toast('Backup copiado! Cole em uma nota ou mensagem para guardar.'); }
    catch { toast('Não foi possível copiar neste navegador.'); }
  };

  const check = (raw: string) => {
    const r = parseBackup(raw);
    if (!r.ok) { setError(r.error); setPending(null); return; }
    setError(null);
    setPending({ raw, summary: r.summary });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    check(await f.text());
    if (fileRef.current) fileRef.current.value = '';
  };

  const confirm = () => {
    if (!pending) return;
    const r = importData(pending.raw);
    if (r.ok) { toast(`Backup restaurado: ${r.summary}`, 'unlock'); setPending(null); setPasteOpen(false); setPaste(''); }
    else setError(r.error);
  };

  const offlineText = offline === 'ready' ? 'Pronto: o app abre mesmo sem internet.'
    : offline === 'installing' ? 'Preparando… mantenha a internet ligada por alguns segundos.'
    : offline === 'error' ? 'Indisponível aqui (este link não permite). Funciona no endereço publicado (GitHub Pages).'
    : 'Indisponível neste navegador ou endereço.';

  return (
    <Card className="space-y-4">
      <h2 className="font-bold">Backup e uso offline</h2>
      <div className="flex items-start gap-3">
        <span className={`shrink-0 mt-1 w-3 h-3 rounded-full ${offline === 'ready' ? 'bg-ok' : offline === 'installing' ? 'bg-warn' : 'bg-mute/50'}`} aria-hidden="true" />
        <div><div className="text-[15px] font-semibold">Modo offline</div><div className="text-sm text-mute">{offlineText}</div></div>
      </div>
      <div>
        <div className="text-[15px] font-semibold">Backup do progresso</div>
        <p className="text-sm text-mute">Guarda XP, ofensiva, lições, músicas importadas, estatísticas e ajustes num arquivo. Use para trocar de celular ou se for limpar os dados do navegador.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="primary" onClick={save}><Icon name="copy" size={18} /> Salvar backup</Btn>
        <Btn onClick={() => fileRef.current?.click()}><Icon name="loop" size={18} /> Restaurar</Btn>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json,text/plain" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Arquivo de backup" />
      <div className="flex flex-wrap gap-2">
        <Btn variant="ghost" onClick={copy} className="text-sm">Copiar como texto</Btn>
        <Btn variant="ghost" onClick={() => setPasteOpen((v) => !v)} className="text-sm" aria-expanded={pasteOpen}>Colar backup em texto</Btn>
      </div>
      {pasteOpen && (
        <div className="space-y-2">
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='Cole aqui o texto que começa com {"app":"CordaZero"…' className="w-full min-h-32 rounded-2xl bg-ebony border border-line p-3 font-mono text-[14px] text-ink" aria-label="Texto do backup" />
          <Btn onClick={() => check(paste)} disabled={!paste.trim()} className="w-full">Conferir backup</Btn>
        </div>
      )}
      {error && <p className="text-bad text-sm bg-bad/10 border border-bad/30 rounded-xl p-3">{error}</p>}
      {pending && (
        <div className="rounded-2xl border border-warn/50 bg-warn/10 p-3 space-y-2">
          <p className="text-[15px]">Substituir o progresso atual deste aparelho por este backup?</p>
          <p className="text-sm font-semibold">{pending.summary}</p>
          <div className="flex gap-2">
            <Btn onClick={() => setPending(null)} className="flex-1">Cancelar</Btn>
            <Btn variant="primary" onClick={confirm} className="flex-1">Restaurar</Btn>
          </div>
        </div>
      )}
    </Card>
  );
}
