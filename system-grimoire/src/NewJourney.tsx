import { Brain, Coins, HeartPulse, Scale, Sword } from 'lucide-react';
import { useState } from 'react';
import { newJourney, PATHS, type Path } from './journey';
import { ATTR_META } from './meta';
import type { CareProfile } from './schema';
import { getState, queueBanners, swapState } from './store';
import { Chip, Modal, Tabs } from './ui';

const ICON = { saude: HeartPulse, financas: Coins, estudos: Brain, equilibrio: Scale };

/** Criação de personagem. Nada é apagado antes do último botão. */
export function NewJourney({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [profile, setProfile] = useState<CareProfile | ''>(getState().alchemy.care.profile ?? '');
  const [water, setWater] = useState('2500');
  const [path, setPath] = useState<Path | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pick = <T,>(set: (v: T) => void) => (v: T) => { setError(null); set(v); };
  return (
    <Modal title="Criação de Personagem" onClose={onClose} className="player">
      <form onSubmit={(e) => {
        e.preventDefault();
        const ml = Number(water);
        if (!name.trim()) return setError('Todo jogador precisa de um nome.');
        if (!profile) return setError('Escolha o perfil de cuidados.');
        if (!/^\d+$/.test(water) || ml < 250 || ml > 10000) return setError('A meta de água vai de 250 a 10.000 ml.');
        if (!path) return setError('Escolha seu foco principal.');
        swapState(newJourney(getState(), { name: name.trim(), profile, water: ml, path }));
        onClose();
        location.hash = 'status';
        window.scrollTo(0, 0);
        queueBanners([{ kind: 'level', title: '[ NOVO JOGADOR ]', text: `Bem-vindo ao Sistema, ${name.trim()}.`, detail: 'Nível 1, Desperto' }]);
      }}>
        <label htmlFor="heroi" className="mb-1 block font-title text-gold">Seu nome ou nickname</label>
        <input id="heroi" className="field !text-lg" autoComplete="off" maxLength={40} placeholder="Como o Sistema deve te chamar?" value={name} onChange={(e) => pick(setName)(e.target.value)} />

        <p className="mt-5 mb-1.5 font-title font-semibold text-gold">Perfil de cuidados</p>
        <Tabs<CareProfile | ''> label="Perfil de cuidados" value={profile} onChange={pick(setProfile)} options={[['masculino', 'Masculino'], ['feminino', 'Feminino']]} />

        <label htmlFor="agua" className="mt-5 mb-1.5 block font-title font-semibold text-gold">Meta de água diária (ml)</label>
        <div className="flex flex-wrap gap-2">
          {['2000', '2500', '3000'].map((n) => <Chip key={n} on={water === n} onClick={() => pick(setWater)(n)}>{Number(n).toLocaleString('pt-BR')}</Chip>)}
          <input id="agua" className="field min-w-24 flex-1" inputMode="numeric" autoComplete="off" value={water} onChange={(e) => pick(setWater)(e.target.value)} />
        </div>

        <p id="foco" className="mt-5 mb-1.5 font-title font-semibold text-gold">Foco principal</p>
        <div role="radiogroup" aria-labelledby="foco" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(PATHS) as Path[]).map((k) => {
            const Icon = ICON[k];
            return (
              <button key={k} type="button" role="radio" aria-checked={path === k} onClick={() => pick(setPath)(k)}
                className={`flex flex-col items-center gap-1 rounded-xs border px-2 py-4 text-center transition-colors ${path === k ? 'border-gold bg-gold/15 shadow-[0_0_18px_rgb(212_175_55/0.3)]' : 'border-line bg-void/70 hover:border-soft/60'}`}>
                <Icon size={28} className={path === k ? 'text-gold' : 'text-system'} /><b className="mt-1 leading-tight">{PATHS[k].label}</b><span className="text-sm leading-snug text-soft">{PATHS[k].text}</span>
              </button>
            );
          })}
        </div>
        {path && (
          <div key={path} className="page-in mt-4 border border-system/40 bg-system/5 p-3">
            <p className="font-hud font-bold text-system">Suas primeiras missões</p>
            <ul className="mt-1">{PATHS[path].quests.map(([q, attr, , must]) => <li key={q} className="flex justify-between gap-3 py-1 leading-snug"><span>{q}</span><span className="shrink-0 text-sm text-soft">{must ? 'Obrigatória' : ATTR_META[attr].name}</span></li>)}</ul>
            <p className="mt-1 text-sm text-soft">Você pode editar, pausar ou trocar qualquer uma depois.</p>
          </div>
        )}
        {error && <p role="alert" className="mt-4 text-[#ff8a8a]">{error}</p>}
        <button className="btn btn-gold btn-grace mt-5 w-full"><Sword size={20} />Começar no Nível 1</button>
        <p className="mt-2 text-center text-sm text-soft">Os dados atuais saem ao tocar aqui. Dá para desfazer nas Configurações.</p>
      </form>
    </Modal>
  );
}
