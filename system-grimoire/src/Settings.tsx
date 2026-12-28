import { Copy, Download, RotateCcw, Upload } from 'lucide-react';
import { useState } from 'react';
import { setResetHour, syncDay } from './actions';
import { today } from './format';
import type { State } from './schema';
import { freshStart, seed } from './seed';
import { exportJson, getState, parseBackup, replaceState, tell, toast } from './store';
import { ask, Modal } from './ui';

interface ArtifactHost { use(name: 'downloads'): Promise<{ save(f: { filename: string; data: string }): Promise<unknown> } | null> }

async function download() {
  const filename = `system-grimoire-${today()}.json`;
  const host = (window as { claude?: ArtifactHost }).claude;
  if (host?.use) {
    // Dentro de um artifact do Claude o navegador bloqueia downloads comuns.
    const d = await host.use('downloads');
    if (!d) throw new Error('indisponível');
    await d.save({ filename, data: exportJson() });
    return;
  }
  const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function Settings({ s, onClose }: { s: State; onClose: () => void }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const importText = (raw: string) => {
    let next: State;
    try {
      next = parseBackup(raw);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return;
    }
    onClose();
    ask({
      title: 'Importar backup?', confirm: 'Substituir tudo',
      text: `${next.player.name}, nível ${next.player.level}, dia ${next.day.split('-').reverse().join('/')}. O progresso atual neste aparelho será substituído.`,
      run: () => { replaceState(next); toast('Backup importado', 'good'); syncDay(); },
    });
  };

  return (
    <Modal title="Configurações" onClose={onClose}>
      <h3 className="mt-2 text-base">Backup</h3>
      <p className="mt-1 text-sm text-soft">Tudo fica salvo só neste navegador. Exporte de vez em quando para não perder o progresso.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn btn-gold !px-2" onClick={() => download().then(() => setMsg({ ok: true, text: 'Backup gerado.' }), () => setMsg({ ok: false, text: 'O download não foi feito. Use Copiar JSON.' }))}><Download size={17} />Exportar</button>
        <button className="btn btn-line !px-2" onClick={() => {
          const fail = () => { setText(exportJson()); setMsg({ ok: false, text: 'Não consegui copiar. O JSON está no campo abaixo: selecione e copie.' }); };
          if (!navigator.clipboard) return fail();
          navigator.clipboard.writeText(exportJson()).then(() => setMsg({ ok: true, text: 'JSON copiado.' }), fail);
        }}><Copy size={17} />Copiar JSON</button>
      </div>
      <label className="btn btn-line mt-2 w-full focus-within:outline-2 focus-within:outline-system">
        <Upload size={17} />Importar arquivo
        <input type="file" accept=".json,application/json" className="sr-only" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) importText(await f.text());
        }} />
      </label>
      <label htmlFor="paste" className="mt-4 mb-1 block text-sm font-medium text-soft">Ou cole o JSON aqui</label>
      <textarea id="paste" className="field font-mono" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-line mt-2 w-full" disabled={!text.trim()} onClick={() => importText(text)}>Importar texto</button>
      {msg && <p role="status" className={`mt-3 ${msg.ok ? 'text-gain' : 'text-[#ff8a8a]'}`}>{msg.text}</p>}

      <h3 className="mt-7 text-base">Virada do dia</h3>
      <label htmlFor="reset" className="mt-1 mb-2 block text-sm text-soft">Sem check-in até este horário, o Sistema encerra o dia sozinho.</label>
      <select id="reset" className="field" value={s.settings.resetHour} onChange={(e) => { tell(setResetHour(Number(e.target.value))); syncDay(); }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
      </select>

      <h3 className="mt-7 text-base">Recomeçar</h3>
      <p className="mt-1 text-sm text-soft">Começar do zero mantém suas missões, Bosses, rotina, cofres e prêmios, mas zera níveis, finanças e histórico.</p>
      <div className="mt-3 grid gap-2">
        <button className="btn btn-red" onClick={() => { onClose(); ask({ title: 'Começar do zero?', text: 'Você volta ao nível 1, sem transações nem histórico. Exporte um backup antes se quiser guardar o estado atual.', confirm: 'Zerar progresso', run: () => { replaceState(freshStart(getState())); toast('Sua jornada começa agora', 'gold'); } }); }}><RotateCcw size={17} />Começar do zero</button>
        <button className="btn btn-line" onClick={() => { onClose(); ask({ title: 'Restaurar exemplos?', text: 'Todos os seus dados serão trocados pelos dados de demonstração.', confirm: 'Restaurar', run: () => { replaceState(seed()); toast('Exemplos restaurados'); } }); }}>Restaurar dados de exemplo</button>
      </div>
    </Modal>
  );
}
