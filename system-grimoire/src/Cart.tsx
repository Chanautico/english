import { Check, ExternalLink, Link2, Minus, PackageCheck, Plus, RotateCcw, Search, ShoppingCart, Undo2, X } from 'lucide-react';
import { useState } from 'react';
import { addToCart, checkout, deleteShopping, saveShopping, setLink, setQty, unbuyShopping } from './actions';
import { CATALOG_CATEGORIES, CATEGORY, googleShopping, mercadoLivre, safeUrl, searchCatalog, suits, type Category } from './catalog';
import { money, moneyInput, parseMoney, shortDate } from './format';
import { PRIORITIES, SHOP_CATEGORIES, type ShoppingItem, type State } from './schema';
import { tell } from './store';
import { ask, Chip, Empty, FormModal, IconBtn, Modal, RowActions, Section, Tabs, type Field } from './ui';

const PRIORITY = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const WHO = { masculino: 'Masculino', feminino: 'Feminino', unissex: 'Unissex' };
const sum = (list: ShoppingItem[]) => list.reduce((t, x) => t + x.cost * x.qty, 0);
const units = (list: ShoppingItem[]) => list.reduce((t, x) => t + x.qty, 0);
const byPriority = (a: ShoppingItem, b: ShoppingItem) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);

function StoreLinks({ query }: { query: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <a className="btn btn-line !px-3 text-sm" href={mercadoLivre(query)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} className="shrink-0" />Pesquisar no Mercado Livre</a>
      <a className="btn btn-line !px-3 text-sm" href={googleShopping(query)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} className="shrink-0" />Pesquisar no Google Shopping</a>
    </div>
  );
}

export function Cart({ s, start }: { s: State; start: { category: Category | null; query: string } }) {
  const { shopping, care } = s.alchemy;
  const [query, setQuery] = useState(start.query);
  const [category, setCategory] = useState<Category | null>(start.category);
  const [mine, setMine] = useState(true);
  /** id null = criar, com o nome já buscado */
  const [form, setForm] = useState<{ item: ShoppingItem | null; name: string } | null>(null);
  const [paying, setPaying] = useState<string[] | null>(null);
  const [view, setView] = useState<'carrinho' | 'adquiridos'>('carrinho');
  const [group, setGroup] = useState<Category | null>(null);

  const typed = query.trim();
  const personal = !!(care.profile || care.skin);
  const found = searchCatalog(typed, category);
  // Quem digita procura algo específico: aí o filtro pessoal não esconde nada.
  const results = !typed && mine ? found.filter((x) => suits(x, care.profile, care.skin)) : found;

  const cart = shopping.filter((x) => !x.bought).sort(byPriority);
  const owned = shopping.filter((x) => x.bought).sort((a, b) => (b.boughtAt ?? '').localeCompare(a.boughtAt ?? ''));
  const groups = SHOP_CATEGORIES.filter((c) => cart.some((x) => x.category === c));
  const active = group && groups.includes(group) ? group : null;
  const shown = active ? cart.filter((x) => x.category === active) : cart;

  return (
    <Section tone="gold" className="scroll-mt-20 lg:col-span-2 lg:scroll-mt-4" title="Carrinho de Alquimia" note="Encontre produtos, compare o preço real e feche a compra.">
      <div id="carrinho-topo" className="scroll-mt-24" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div>
          <div className="relative">
            <Search size={19} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft" />
            <input id="busca-alquimia" type="search" aria-label="Buscar produto" autoComplete="off" enterKeyHint="search" maxLength={100} className="field !min-h-12 !pr-11 !pl-10" placeholder="Buscar: protetor, creatina, CeraVe..." value={query} onChange={(e) => { setQuery(e.target.value); setCategory(null); /* digitar procura no catálogo inteiro */ }} />
            {query && <span className="absolute top-0.5 right-0.5"><IconBtn label="Limpar busca" onClick={() => setQuery('')}><X size={18} /></IconBtn></span>}
          </div>
          <div role="group" aria-label="Categoria do catálogo" className="mt-3 flex flex-wrap gap-2">
            <Chip on={!category} onClick={() => setCategory(null)}>Tudo</Chip>
            {CATALOG_CATEGORIES.map((c) => <Chip key={c} on={category === c} onClick={() => setCategory(category === c ? null : c)}>{CATEGORY[c]}</Chip>)}
          </div>
          {personal && !typed && (
            <label className="mt-2 flex min-h-11 items-center gap-3 text-[15px]">
              <input type="checkbox" className="size-5 accent-[#d4af37]" checked={mine} onChange={(e) => setMine(e.target.checked)} />
              <span>Só o que combina comigo <span className="text-soft">({[care.profile, care.skin && `pele ${care.skin}`].filter(Boolean).join(', ')})</span></span>
            </label>
          )}
          <p className="mt-2 text-sm text-soft" role="status">{results.length} {results.length === 1 ? 'produto' : 'produtos'} no catálogo. Preços são médias estimadas; confira na loja.</p>

          {results.length > 0 && (
            <ul className="mt-1 max-h-[27rem] overflow-y-auto overscroll-contain border-y border-line pr-1">
              {results.map((x) => {
                const inCart = cart.find((i) => i.name === x.name);
                return (
                  <li key={x.name} className="flex items-center gap-2 border-b border-line py-2.5 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug font-medium">{x.name}</p>
                      <p className="mt-0.5 text-sm leading-snug text-soft"><b className="text-ink">~{money(x.price)}</b>, {x.category === 'Suplemento' || x.category === 'Cabelo/Barba' ? '' : `${x.skin.length ? `pele ${x.skin.join(' ou ')}` : 'todas as peles'}, `}{WHO[x.profile].toLowerCase()}</p>
                    </div>
                    <a className="grid size-11 shrink-0 place-items-center text-soft hover:text-ink" href={mercadoLivre(x.name)} target="_blank" rel="noopener noreferrer" aria-label={`Ver preço real de ${x.name} no Mercado Livre`} title="Ver preço real"><ExternalLink size={17} /></a>
                    <button className={`btn shrink-0 !px-3 text-sm ${inCart ? 'btn-line' : 'btn-rim'}`} aria-label={`Adicionar ao Carrinho: ${x.name}`} onClick={() => tell(addToCart({ name: x.name, category: x.category, cost: x.price }))}>
                      {inCart ? <><Check size={16} className="text-gain" key={inCart.qty} />{inCart.qty}</> : <Plus size={17} />}<span className="max-sm:hidden">{inCart ? 'no carrinho' : 'Adicionar'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {typed ? (
            <div className="mt-4 grid gap-2">
              <p className="leading-snug">{results.length ? 'Não é nenhum desses?' : <>Não achei <b>"{typed}"</b> no catálogo.</>} <span className="text-soft">Veja o preço real nas lojas ou adicione você mesmo.</span></p>
              <StoreLinks query={typed} />
              <button className="btn btn-rim" onClick={() => setForm({ item: null, name: typed })}><Plus size={17} />Adicionar item personalizado</button>
            </div>
          ) : <button className="btn btn-line mt-4 w-full text-sm" onClick={() => setForm({ item: null, name: '' })}><Plus size={17} />Adicionar item personalizado</button>}

          {cart.length > 0 && (
            <button className="btn btn-rim mt-3 w-full lg:hidden" onClick={() => { setView('carrinho'); document.getElementById('carrinho')?.scrollIntoView({ behavior: 'smooth' }); }}>
              <ShoppingCart size={18} />Ver carrinho ({units(cart)}): {money(sum(cart))}
            </button>
          )}
        </div>

        <aside id="carrinho" aria-label="Carrinho" className="inner scroll-mt-20 p-4 lg:sticky lg:top-4">
          <Tabs label="Carrinho ou adquiridos" value={view} onChange={setView} options={[['carrinho', `Carrinho (${units(cart)})`], ['adquiridos', `Adquiridos (${owned.length})`]]} />
          {view === 'carrinho' ? (
            <>
              {groups.length > 1 && (
                <div role="group" aria-label="Filtrar carrinho por categoria" className="mt-3 flex flex-wrap gap-2">
                  <Chip on={!active} onClick={() => setGroup(null)}>Todas</Chip>
                  {groups.map((c) => <Chip key={c} on={active === c} onClick={() => setGroup(c)}>{CATEGORY[c]}</Chip>)}
                </div>
              )}
              {cart.length === 0 ? <Empty>Carrinho vazio. Busque um produto e toque em +.</Empty> : (
                <ul className="mt-2 lg:max-h-[25rem] lg:overflow-y-auto">
                  {shown.map((x) => <CartRow key={x.id} x={x} onEdit={() => setForm({ item: x, name: x.name })} onBuy={() => setPaying([x.id])} />)}
                </ul>
              )}
              <div className="mt-3 border-t border-gold/40 pt-3">
                {active && <p className="flex justify-between gap-3 text-soft"><span>Total em {CATEGORY[active]}</span><span>{money(sum(shown))}</span></p>}
                <p className="flex items-baseline justify-between gap-3"><span className="font-title text-gold">Total Geral</span><span key={sum(cart)} className="cart-total font-hud text-2xl font-bold">{money(sum(cart))}</span></p>
                <button className="btn btn-gold mt-3 w-full" disabled={!cart.length} onClick={() => setPaying(shown.map((x) => x.id))}><PackageCheck size={19} className="shrink-0" /><span className="leading-tight">Finalizar Compra<span className="block text-sm font-medium">(Marcar como Comprado)</span></span></button>
              </div>
            </>
          ) : owned.length === 0 ? <Empty>O que você comprar aparece aqui.</Empty> : (
            <ul className="mt-2 max-h-[32rem] overflow-y-auto">
              {owned.map((x) => (
                <li key={x.id} className="border-b border-line py-2.5 last:border-0">
                  <p className="leading-snug font-medium break-words">{x.name}</p>
                  <p className="text-sm text-soft">{x.qty > 1 && `${x.qty} un., `}{money(x.cost * x.qty)}{x.boughtAt && `, em ${shortDate(x.boughtAt)}`}{x.txId && ', na Tesouraria'}</p>
                  <div className="mt-1 flex items-center justify-end">
                    <IconBtn label={`Devolver ${x.name} ao carrinho`} onClick={() => tell(unbuyShopping(x.id))}><Undo2 size={17} /></IconBtn>
                    <RowActions name={x.name} onDelete={() => ask({ title: 'Excluir do histórico?', text: `"${x.name}" some da lista. Uma saída já lançada continua na Tesouraria.`, confirm: 'Excluir', run: () => tell(deleteShopping(x.id)) })} />
                    <button className="btn btn-line !px-3 text-sm" onClick={() => { tell(addToCart(x)); setView('carrinho'); }}><RotateCcw size={16} />Comprar de novo</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {form && <ItemForm item={form.item} name={form.name} category={category} onClose={() => setForm(null)} />}
      {paying && <Checkout s={s} items={cart} initial={paying} onClose={() => setPaying(null)} />}
    </Section>
  );
}

function CartRow({ x, onEdit, onBuy }: { x: ShoppingItem; onEdit: () => void; onBuy: () => void }) {
  const [editing, setEditing] = useState(false);
  const [link, setText] = useState(x.link);
  const [error, setError] = useState(false);
  const url = safeUrl(x.link);
  return (
    <li className="cart-in border-b border-line py-3 last:border-0">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1"><p className="leading-snug font-medium break-words">{x.name}</p><p className="text-sm text-soft">{CATEGORY[x.category]}, prioridade {PRIORITY[x.priority].toLowerCase()}</p></div>
        <span className="-mt-1.5 -mr-2"><RowActions name={x.name} onEdit={onEdit} onDelete={() => tell(deleteShopping(x.id))} /></span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center rounded-xs border border-line" role="group" aria-label={`Quantidade de ${x.name}`}>
          <IconBtn label={`Diminuir ${x.name}`} disabled={x.qty <= 1} onClick={() => tell(setQty(x.id, x.qty - 1))}><Minus size={17} /></IconBtn>
          <b className="min-w-7 text-center font-hud" aria-live="polite">{x.qty}</b>
          <IconBtn label={`Aumentar ${x.name}`} disabled={x.qty >= 99} onClick={() => tell(setQty(x.id, x.qty + 1))}><Plus size={17} /></IconBtn>
        </div>
        <p className="text-right leading-tight"><b className="block font-hud text-lg">{money(x.cost * x.qty)}</b>{x.qty > 1 && <span className="text-sm text-soft">{money(x.cost)} cada</span>}</p>
      </div>
      {editing ? (
        <form className="mt-2" onSubmit={(e) => { e.preventDefault(); const bad = !!setLink(x.id, link); setError(bad); if (!bad) setEditing(false); }}>
          <div className="flex gap-2"><input autoFocus inputMode="url" autoComplete="off" aria-label={`Link da loja para ${x.name}`} className="field min-w-0 flex-1" placeholder="Cole o link da loja" value={link} onChange={(e) => { setText(e.target.value); setError(false); }} /><button className="btn btn-rim !px-3">Salvar</button></div>
          {error && <p role="alert" className="mt-1 text-sm text-[#ff8a8a]">Link inválido. Cole o endereço completo da loja.</p>}
        </form>
      ) : (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-1">
          {url ? <a className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 text-[15px] font-semibold text-system" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} className="shrink-0" /><span className="truncate">{new URL(url).hostname.replace(/^www\./, '')}</span></a>
            : <a className="flex min-h-11 flex-1 items-center gap-1.5 text-[15px] text-soft hover:text-ink" href={mercadoLivre(x.name)} target="_blank" rel="noopener noreferrer"><Search size={16} />Ver preço</a>}
          <button className="flex min-h-11 items-center gap-1.5 px-2 text-[15px] text-soft hover:text-ink" onClick={() => { setText(x.link); setEditing(true); }}><Link2 size={16} />{url ? 'Trocar link' : 'Colar link'}</button>
          <button className="btn btn-line !px-3 text-sm" aria-label={`Comprei ${x.name}`} onClick={onBuy}>Comprei</button>
        </div>
      )}
    </li>
  );
}

function ItemForm({ item, name, category, onClose }: { item: ShoppingItem | null; name: string; category: Category | null; onClose: () => void }) {
  const fields: Field[] = [
    { key: 'name', label: 'Nome' },
    { key: 'cost', label: 'Preço unitário (R$)', type: 'money', half: true },
    { key: 'qty', label: 'Quantidade', type: 'int', half: true },
    { key: 'category', label: 'Categoria', type: 'select', half: true, options: SHOP_CATEGORIES.map((c) => [c, CATEGORY[c]]) },
    { key: 'priority', label: 'Prioridade', type: 'select', half: true, options: PRIORITIES.map((p) => [p, PRIORITY[p]]) },
    { key: 'link', label: 'Link da loja (opcional)', optional: true },
  ];
  return (
    <FormModal title={item ? 'Editar item' : 'Item personalizado'} submit={item ? 'Salvar' : 'Adicionar ao Carrinho'} onClose={onClose} fields={fields}
      initial={{ name, cost: item ? moneyInput(item.cost) : '', qty: String(item?.qty ?? 1), category: item?.category ?? category ?? 'Skincare', priority: item?.priority ?? 'media', link: item?.link ?? '' }}
      onSubmit={(v) => {
        const cost = parseMoney(v.cost);
        const qty = Number(v.qty);
        if (cost === null) return 'Valor inválido. Use algo como 89,90.';
        if (!Number.isInteger(qty) || qty < 1 || qty > 99) return 'A quantidade vai de 1 a 99.';
        const link = v.link ? safeUrl(v.link) : '';
        if (link === null) return 'Link inválido. Cole o endereço completo da loja.';
        return saveShopping(item?.id ?? null, { name: v.name, cost, qty, link, category: v.category as Category, priority: v.priority as ShoppingItem['priority'] });
      }} />
  );
}

function Checkout({ s, items, initial, onClose }: { s: State; items: ShoppingItem[]; initial: string[]; onClose: () => void }) {
  const [picked, setPicked] = useState(new Set(initial));
  /** null = acompanha a soma dos itens marcados */
  const [paid, setPaid] = useState<string | null>(null);
  const [toTreasury, setToTreasury] = useState(s.settings.shoppingToTreasury);
  const [error, setError] = useState<string | null>(null);
  const chosen = items.filter((x) => picked.has(x.id));
  return (
    <Modal title="Finalizar Compra" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const total = paid === null ? sum(chosen) : parseMoney(paid);
        const err = total === null ? 'Valor inválido. Use algo como 189,90.' : checkout(chosen.map((x) => x.id), total, toTreasury);
        if (err) setError(err);
        else onClose();
      }}>
        <p className="text-soft">Desmarque o que você não comprou agora. Ele continua no carrinho.</p>
        <ul className="my-3 max-h-64 overflow-y-auto border-y border-line">
          {items.map((x) => (
            <li key={x.id} className="border-b border-line last:border-0">
              <label className="flex min-h-12 items-center gap-3 py-1.5">
                <input type="checkbox" className="size-5 shrink-0 accent-[#d4af37]" checked={picked.has(x.id)} onChange={() => { setError(null); setPicked((o) => { const n = new Set(o); if (!n.delete(x.id)) n.add(x.id); return n; }); }} />
                <span className="min-w-0 flex-1 leading-snug break-words">{x.name}{x.qty > 1 && <span className="text-soft"> ({x.qty} un.)</span>}</span><span className="shrink-0">{money(x.cost * x.qty)}</span>
              </label>
            </li>
          ))}
        </ul>
        <label htmlFor="pago" className="mb-1 block text-sm font-medium text-soft">Total pago (R$), com frete e descontos</label>
        <input id="pago" className="field font-hud !text-xl font-bold" inputMode="decimal" autoComplete="off" value={paid ?? moneyInput(sum(chosen))} onChange={(e) => { setPaid(e.target.value); setError(null); }} />
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-[#d4af37]" checked={toTreasury} onChange={(e) => setToTreasury(e.target.checked)} />
          <span>Lançar como Saída na Tesouraria<span className="block text-sm text-soft">Desconta do saldo com a data de hoje.</span></span>
        </label>
        {error && <p role="alert" className="mt-3 text-[#ff8a8a]">{error}</p>}
        <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-gold" disabled={!chosen.length}>Marcar como Comprado</button></div>
      </form>
    </Modal>
  );
}
