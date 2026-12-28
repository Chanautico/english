import { Copy, Download, RotateCcw, Undo2, Upload } from 'lucide-react';
import { useState } from 'react';
import { renamePlayer, setResetHour, setWaterGoal, syncDay } from './actions';
import { today } from './format';
import type { State } from './schema';
import { blankSlate, freshStart, seed } from './seed';
import { exportJson, getState, parseBackup, previousState, swapState, tell, toast } from './store';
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
  const [name, setName] = useState(s.player.name);
  const [water, setWater] = useState(String(s.alchemy.water.goal));
  const [profile, setProfile] = useState<{ ok: boolean; text: string } | null>(null);
  const [previous] = useState(previousState);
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
      run: () => { swapState(next); toast('Backup importado', 'good'); syncDay(); },
    });
  };

  return (
    <Modal title="Configurações" onClose={onClose}>
      <form className="mt-1" onSubmit={(e) => {
        e.preventDefault();
        const ml = Number(water);
        if (!name.trim()) return setProfile({ ok: false, text: 'Informe o nome do Jogador.' });
        if (!/^\d+$/.test(water) || ml < 250 || ml > 10000) return setProfile({ ok: false, text: 'Escolha uma meta entre 250 e 10.000 ml.' });
        const err = (name.trim() !== s.player.name ? renamePlayer(name.trim()) : null) ?? (ml !== s.alchemy.water.goal ? setWaterGoal(ml) : null);
        setProfile(err ? { ok: false, text: err } : { ok: true, text: 'Perfil salvo.' });
      }}>
        <h3 className="text-base">Jogador</h3>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <div><label htmlFor="set-name" className="mb-1 block text-sm font-medium text-soft">Nome</label><input id="set-name" className="field" autoComplete="off" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setProfile(null); }} /></div>
          <div><label htmlFor="set-water" className="mb-1 block text-sm font-medium text-soft">Meta de água (ml)</label><input id="set-water" className="field" inputMode="numeric" autoComplete="off" value={water} onChange={(e) => { setWater(e.target.value); setProfile(null); }} /></div>
        </div>
        <button className="btn btn-line mt-2 w-full" disabled={name.trim() === s.player.name && water === String(s.alchemy.water.goal)}>Salvar perfil</button>
        {profile && <p role="status" className={`mt-2 ${profile.ok ? 'text-gain' : 'text-[#ff8a8a]'}`}>{profile.text}</p>}
      </form>

      <h3 className="mt-7 text-base">Backup</h3>
      <p className="mt-1 text-sm text-soft">Tudo fica salvo só neste navegador. Exporte de vez em quando para não perder o progresso.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn btn-gold !px-2" onClick={() => download().then(() => setMsg({ ok: true, text: 'Backup gerado.' }), () => setMsg({ ok: false, text: 'O download não foi feito. Use Copiar JSON.' }))}><Download size={17} />Exportar Backup</button>
        <button className="btn btn-line !px-2" onClick={() => {
          const fail = () => { setText(exportJson()); setMsg({ ok: false, text: 'Não consegui copiar. O JSON está no campo abaixo: selecione e copie.' }); };
          if (!navigator.clipboard) return fail();
          navigator.clipboard.writeText(exportJson()).then(() => setMsg({ ok: true, text: 'JSON copiado.' }), fail);
        }}><Copy size={17} />Copiar JSON</button>
      </div>
      <label className="btn btn-line mt-2 w-full focus-within:outline-2 focus-within:outline-system">
        <Upload size={17} />Importar Backup (.json)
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
      <div className="mt-2 grid gap-2">
        <button className="btn btn-red" onClick={() => { onClose(); ask({ title: 'Resetar exemplos?', text: 'Apaga todas as missões, Bosses, rotinas, compras, finanças, cofres, prêmios e histórico. Você começa no nível 1 com tudo vazio, mantendo só o nome, a meta de água, a virada do dia e os seus vídeos de skincare.', confirm: 'Apagar e começar do zero', run: () => { swapState(blankSlate(getState())); location.hash = 'status'; toast('Sua jornada começa agora', 'gold'); } }); }}><RotateCcw size={17} />Resetar Exemplos</button>
        <p className="mb-2 text-sm text-soft">Limpa tudo para você começar no nível 1 com seus dados reais.</p>
        <button className="btn btn-line" onClick={() => { onClose(); ask({ title: 'Zerar só o progresso?', text: 'Níveis, Ouro, finanças e histórico voltam a zero. Missões, Bosses, rotinas, cofres e prêmios continuam cadastrados.', confirm: 'Zerar progresso', run: () => { swapState(freshStart(getState())); toast('Progresso zerado', 'gold'); } }); }}>Zerar só o progresso</button>
        <button className="btn btn-line" onClick={() => { onClose(); ask({ title: 'Carregar exemplos?', text: 'Todos os seus dados serão trocados pelos dados de demonstração.', confirm: 'Carregar', run: () => { swapState(seed()); toast('Exemplos carregados'); } }); }}>Carregar dados de exemplo</button>
        {previous && <button className="btn btn-line" onClick={() => { onClose(); ask({ title: 'Desfazer a última troca?', text: `Volta ao estado de antes do último reset ou importação: ${previous.player.name}, nível ${previous.player.level}. O que há agora fica guardado no lugar dele.`, confirm: 'Voltar', run: () => { swapState(previous); syncDay(); toast('Estado anterior restaurado', 'good'); } }); }}><Undo2 size={17} />Desfazer último reset ou importação</button>}
      </div>
    </Modal>
  );
}
