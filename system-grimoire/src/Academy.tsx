import { ChevronDown, ExternalLink, ListPlus, Pencil, Play, Search, ShoppingCart, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { saveRoutine, saveVideo, setCareProfile, setSkinType } from './actions';
import type { Category } from './catalog';
import { SKIN_TYPES, type State } from './schema';
import { guide, SKIN, youtubeId, youtubeSearch, youtubeWatch, type Step } from './skincare';
import { tell, toast } from './store';
import { ask, Chip, FormModal, Modal, Section, Tabs } from './ui';

export function Academy({ s, onProducts }: { s: State; onProducts: (category: Category, query: string) => void }) {
  const { profile, skin, videos } = s.alchemy.care;
  const [open, setOpen] = useState<string | null>('limpeza');
  const [watching, setWatching] = useState<Step | null>(null);
  const [editing, setEditing] = useState<Step | null>(null);
  const video = (st: Step) => videos[`${profile}-${st.id}`];

  return (
    <Section tone="gold" className="lg:col-span-2" title="Academia de Alquimia" note="Guias e vídeos para montar sua rotina de skincare do zero, na ordem certa.">
      <div className="mx-auto max-w-md">
        <Tabs<'masculino' | 'feminino' | ''> label="Perfil de skincare" value={profile ?? ''} onChange={(v) => v && tell(setCareProfile(v))} options={[['masculino', 'Perfil Masculino'], ['feminino', 'Perfil Feminino']]} />
      </div>
      {!profile ? <p className="py-6 text-center text-soft">Escolha um perfil para abrir os cinco passos.</p> : (
        <div key={profile} className="page-in">
          <div className="my-4 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Tipo de pele">
            <span className="text-sm text-soft">Minha pele é</span>
            {SKIN_TYPES.map((k) => <Chip key={k} on={skin === k} onClick={() => tell(setSkinType(skin === k ? null : k))}>{SKIN[k]}</Chip>)}
          </div>
          {!skin && <p className="mx-auto mb-4 max-w-xl text-center text-sm text-soft">Não sabe? Lave o rosto e espere uma hora sem passar nada. Brilhou inteiro: oleosa. Só testa e nariz: mista. Repuxou: seca.</p>}

          <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {guide(profile, skin).map((st, i) => {
              const v = video(st);
              const added = s.alchemy.routine.some((r) => r.name.toLowerCase() === st.routine.name.toLowerCase());
              return (
                <li key={st.id} className={`inner flex flex-col ${i < 3 ? 'xl:col-span-2' : 'xl:col-span-3'} ${i === 4 ? 'sm:col-span-2 xl:col-span-3' : ''}`}>
                  <button className="flex min-h-14 w-full items-center gap-3 px-4 pt-3 pb-2 text-left sm:pointer-events-none" aria-expanded={open === st.id} onClick={() => setOpen(open === st.id ? null : st.id)}>
                    <span className="grid size-9 shrink-0 rotate-45 place-items-center border border-gold bg-gold/10"><b className="-rotate-45 font-title text-gold">{i + 1}</b></span>
                    <span className="ml-1 flex-1 font-title text-lg leading-tight font-semibold text-gold">{st.title}</span>
                    {v && <Star size={17} className="shrink-0 fill-gold text-gold" aria-label="Com vídeo favorito" />}
                    <ChevronDown size={18} className={`shrink-0 text-soft transition-transform sm:hidden ${open === st.id ? 'rotate-180' : ''}`} />
                  </button>
                  <div className={`flex flex-1 flex-col px-4 pb-4 ${open === st.id ? '' : 'max-sm:hidden'}`}>
                    <p className="leading-snug">{st.how}</p>
                    <p className="mt-2 mb-4 text-[15px] leading-snug text-soft"><b className="text-system">{skin ? `Pele ${skin}: ` : 'Qual usar: '}</b>{st.pick}</p>
                    <div className="mt-auto grid gap-2">
                      {v ? (
                        <div className="flex gap-2">
                          <button className="btn btn-gold min-w-0 flex-1" onClick={() => setWatching(st)}><Play size={17} className="shrink-0 fill-current" />Ver Vídeo-Guia</button>
                          <a className="btn btn-line !px-3" href={youtubeSearch(st.search)} target="_blank" rel="noopener noreferrer" aria-label={`Buscar outro tutorial de ${st.title} no YouTube`}><Search size={17} /></a>
                          <button className="btn btn-line !px-3" aria-label={`Editar vídeo de ${st.title}`} onClick={() => setEditing(st)}><Pencil size={17} /></button>
                        </div>
                      ) : (
                        <>
                          <a className="btn btn-rim" href={youtubeSearch(st.search)} target="_blank" rel="noopener noreferrer"><Search size={17} className="shrink-0" />Buscar Tutorial no YouTube</a>
                          <button className="btn btn-line text-sm" onClick={() => setEditing(st)}><Star size={16} />Salvar vídeo favorito</button>
                        </>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <button className="btn btn-line !px-2 text-sm" onClick={() => onProducts(st.products.category, st.products.query)}><ShoppingCart size={16} className="shrink-0" />Ver produtos</button>
                        <button className="btn btn-line !px-2 text-sm" disabled={added} onClick={() => { const e = saveRoutine(null, st.routine); if (e) tell(e); else toast(`${st.routine.name} entrou na sua rotina`, 'good'); }}><ListPlus size={16} className="shrink-0" />{added ? 'Na rotina' : 'Pôr na rotina'}</button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-center text-sm text-soft">Guia geral, não substitui consulta. Ardeu ou descamou, pare de usar. Na gravidez, com acne forte ou pele sensibilizada, fale com um dermatologista antes de usar ácidos.</p>
        </div>
      )}

      {watching && video(watching) && <Player title={video(watching).title || watching.title} id={video(watching).id} onClose={() => setWatching(null)} />}
      {editing && profile && (
        <FormModal title={`Vídeo: ${editing.title}`} submit="Salvar vídeo" onClose={() => setEditing(null)}
          initial={{ url: video(editing) ? youtubeWatch(video(editing).id) : '', title: video(editing)?.title ?? '' }}
          fields={[
            { key: 'url', label: 'Link do YouTube', hint: 'No YouTube, toque em Compartilhar, Copiar link, e cole aqui.' },
            { key: 'title', label: 'Nome (opcional)', optional: true },
          ]}
          onSubmit={(f) => {
            const id = youtubeId(f.url);
            return id ? saveVideo(`${profile}-${editing.id}`, { id, title: f.title }) : 'Não reconheci esse link. Cole o endereço de um vídeo do YouTube.';
          }}>
          {video(editing) && <button type="button" className="btn btn-red mt-4 w-full" onClick={() => {
            const key = `${profile}-${editing.id}`;
            setEditing(null);
            ask({ title: 'Remover vídeo?', text: 'O passo volta a mostrar a busca no YouTube.', confirm: 'Remover', run: () => tell(saveVideo(key, null)) });
          }}><Trash2 size={17} />Remover vídeo favorito</button>}
        </FormModal>
      )}
    </Section>
  );
}

/** O YouTube recusa o player quando a página está dentro de outra ou aberta como arquivo. */
const canEmbed = () => window.top === window.self && location.protocol.startsWith('http');

function Player({ title, id, onClose }: { title: string; id: string; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose} className="player">
      <div className="grid aspect-video w-full place-items-center border border-gold/50 bg-black">
        {canEmbed()
          ? <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`} title={title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          : <p className="px-6 text-center text-soft">Nesta visualização o player não abre aqui dentro. No site hospedado ele toca nesta janela.</p>}
      </div>
      <a className={`btn mt-4 w-full ${canEmbed() ? 'btn-line' : 'btn-gold'}`} href={youtubeWatch(id)} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} />Abrir no YouTube</a>
    </Modal>
  );
}
