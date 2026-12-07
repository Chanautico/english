import { useMemo, useState } from 'react';
import { useStore } from '../store/store';
import type { Level, SeqNote, Song, Track } from '../data/types';
import type { Meter } from '../audio/metronome';
import { parseABC, toABC } from '../music/abc';
import { validateSongJson } from '../music/songTools';
import { NotePractice } from '../components/NotePractice';
import { Btn, Card, Icon, Sheet } from '../components/ui';

const ABC_EXAMPLE = `X:1
T:Minha música de anime
M:6/8
L:1/8
Q:1/4=120
K:D
% v = arco para baixo (puxar) · u = arco para cima (empurrar) · L = acento
A | vLd2 ue vd2 uf | Le2 d c2 A | d2 f a2 f | e3 z2 |]`;

const JSON_EXAMPLE = `[
  {"n":"A4","d":0.5,"b":"U"},
  {"n":"D5","d":1,"b":"D","acc":true},
  {"n":"E5","d":0.5,"b":"U"},
  {"n":"F#5","d":1.5},
  {"n":"r","d":1.5}
]`;

export function EditorScreen({ editId, track, onBack, onSaved }: { editId?: string; track: Track; onBack: () => void; onSaved: (id: string) => void }) {
  const { s, saveCustomSong, deleteCustomSong, toast } = useStore();
  const existing = s.customSongs.find((c) => c.id === editId);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [source, setSource] = useState(existing?.source ?? '');
  const [level, setLevel] = useState<Level>(existing?.level ?? 'facil');
  const [fmt, setFmt] = useState<'abc' | 'json'>('abc');
  const [text, setText] = useState(existing ? toABC(existing.title, existing.meter, existing.bpm, existing.notes) : ABC_EXAMPLE);
  const [bpmOverride, setBpm] = useState<number | null>(existing?.bpm ?? null);
  const [meterOverride, setMeter] = useState<Meter | null>(existing?.meter ?? null);
  const [preview, setPreview] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [help, setHelp] = useState(false);

  const parsed = useMemo((): { notes: SeqNote[]; meter?: Meter; bpm?: number; title?: string; key?: string; error?: string; warnings: string[] } => {
    if (fmt === 'abc') {
      const r = parseABC(text);
      return { ...r, error: r.notes.length ? undefined : r.warnings[0] };
    }
    try {
      const raw = JSON.parse(text);
      const v = validateSongJson(raw);
      if (v.error) return { notes: [], error: v.error, warnings: [] };
      return { notes: v.notes!, meter: v.song?.meter, bpm: v.song?.bpm, title: v.song?.title, warnings: [] };
    } catch (e) {
      return { notes: [], error: 'JSON inválido: ' + (e as Error).message, warnings: [] };
    }
  }, [text, fmt]);

  const meter: Meter = meterOverride ?? parsed.meter ?? '4/4';
  const bpm = bpmOverride ?? parsed.bpm ?? 90;
  const finalTitle = title || parsed.title || 'Música sem título';

  const switchFmt = (f: 'abc' | 'json') => {
    if (f === fmt) return;
    if (parsed.notes.length) {
      setText(f === 'json' ? JSON.stringify(parsed.notes, null, 0).replace(/\},\{/g, '},\n{') : toABC(finalTitle, meter, bpm, parsed.notes));
    } else setText(f === 'json' ? JSON_EXAMPLE : ABC_EXAMPLE);
    setFmt(f);
  };

  const save = () => {
    if (!parsed.notes.length) return;
    const id = existing?.id ?? `custom-${Date.now().toString(36)}`;
    const song: Song = {
      id, title: finalTitle, source: source || 'Minha biblioteca', level, bpm, meter,
      key: parsed.key ? `Tom ${parsed.key}` : '—',
      focus: 'Arranjo importado pelo usuário',
      tips: ['Comece a 50% em loop e suba aos poucos.', 'Confira as arcadas: use v (↓) e u (↑) no ABC para definir cada uma.'],
      unlockXp: 0, notes: parsed.notes, custom: true,
    };
    saveCustomSong(song);
    toast('Música salva no seu repertório!', 'unlock');
    onSaved(id);
  };

  const copyJson = async () => {
    const data = JSON.stringify({ title: finalTitle, source, level, bpm, meter, notes: parsed.notes });
    try { await navigator.clipboard.writeText(data); toast('JSON copiado!'); } catch { toast('Não foi possível copiar neste navegador.'); }
  };

  const field = 'w-full min-h-12 rounded-2xl bg-panel2 border border-line px-4 text-ink placeholder:text-mute/70';

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Btn variant="ghost" onClick={onBack} aria-label="Voltar" className="px-2"><Icon name="back" /></Btn>
        <h1 className="text-2xl font-extrabold flex-1">{existing ? 'Editar música' : 'Importar / criar música'}</h1>
        <Btn variant="ghost" onClick={() => setHelp(true)} aria-label="Ajuda do formato"><Icon name="info" /></Btn>
      </div>

      <Card className="space-y-3">
        <label className="block">
          <span className="text-sm text-mute">Título</span>
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={parsed.title || 'Ex.: Tema de abertura'} />
        </label>
        <label className="block">
          <span className="text-sm text-mute">Anime / origem</span>
          <input className={field} value={source} onChange={(e) => setSource(e.target.value)} placeholder="Ex.: Naruto" />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="text-sm text-mute">Nível</span>
            <select className={field + ' px-2'} value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              <option value="facil">Fácil</option><option value="intermediario">Interm.</option><option value="avancado">Avançado</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-mute">BPM ♩</span>
            <input className={field + ' px-2'} type="number" inputMode="numeric" min={30} max={260} value={bpm} onChange={(e) => setBpm(Math.max(30, Math.min(260, +e.target.value || 90)))} />
          </label>
          <label className="block">
            <span className="text-sm text-mute">Compasso</span>
            <select className={field + ' px-2'} value={meter} onChange={(e) => setMeter(e.target.value as Meter)}>
              {['4/4', '3/4', '6/8', '2/4'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-2" role="tablist">
          <Btn variant={fmt === 'abc' ? 'primary' : 'soft'} onClick={() => switchFmt('abc')} role="tab" aria-selected={fmt === 'abc'}>Notação ABC</Btn>
          <Btn variant={fmt === 'json' ? 'primary' : 'soft'} onClick={() => switchFmt('json')} role="tab" aria-selected={fmt === 'json'}>JSON</Btn>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="w-full min-h-56 rounded-2xl bg-ebony border border-line p-3 font-mono text-[15px] leading-relaxed text-ink"
          aria-label="Notas da música"
        />
        <div className={`rounded-2xl p-3 text-sm ${parsed.error ? 'bg-bad/10 text-bad border border-bad/30' : 'bg-ok/10 text-ok border border-ok/30'}`}>
          {parsed.error ?? `${parsed.notes.length} notas reconhecidas${parsed.key ? ` · tom ${parsed.key}` : ''}.`}
          {parsed.warnings.filter((w) => w !== parsed.error).map((w, i) => <div key={i} className="text-warn">{w}</div>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setPreview((v) => !v)} disabled={!parsed.notes.length}><Icon name="ear" size={18} /> {preview ? 'Fechar prévia' : 'Testar'}</Btn>
          <Btn onClick={copyJson} disabled={!parsed.notes.length}><Icon name="copy" size={18} /> Copiar JSON</Btn>
          <Btn variant="primary" onClick={save} disabled={!parsed.notes.length} className="flex-1"><Icon name="check" size={18} /> Salvar</Btn>
        </div>
      </Card>

      {preview && parsed.notes.length > 0 && (
        <Card><NotePractice notes={parsed.notes} bpm={bpm} meter={meter} track={track} full /></Card>
      )}

      {existing && (
        <Card>
          {!confirmDel ? (
            <Btn variant="danger" onClick={() => setConfirmDel(true)} className="w-full"><Icon name="trash" size={18} /> Excluir música</Btn>
          ) : (
            <div className="space-y-2">
              <p>Excluir “{existing.title}” do seu repertório? Isso não pode ser desfeito.</p>
              <div className="flex gap-2">
                <Btn onClick={() => setConfirmDel(false)} className="flex-1">Cancelar</Btn>
                <Btn variant="danger" onClick={() => { deleteCustomSong(existing.id); onBack(); }} className="flex-1">Excluir</Btn>
              </div>
            </div>
          )}
        </Card>
      )}

      <Sheet open={help} onClose={() => setHelp(false)} title="Formatos aceitos">
        <div className="space-y-3 text-[15px] leading-relaxed">
          <p><strong>ABC</strong> (o mais prático): letras = notas. <code>C D E F G A B</code> = oitava do Dó central (C4); minúsculas <code>c d e…</code> = oitava acima (C5); <code>'</code> sobe e <code>,</code> desce uma oitava.</p>
          <p>Duração em relação ao <code>L:</code> (padrão 1/8 = colcheia): <code>A2</code> = dobro, <code>A/</code> = metade, <code>A3/2</code> = pontuada. <code>z</code> = pausa. <code>^F</code> = Fá#, <code>_B</code> = Si♭. <code>K:D</code> aplica a armadura (Ré maior: Fá# e Dó#).</p>
          <p>Arco: <code>v</code> antes da nota = ↓ puxar, <code>u</code> = ↑ empurrar. <code>L</code> = acento. Sem marcação, o app alterna ↓↑ sozinho.</p>
          <p><strong>JSON</strong>: lista de <code>{`{"n":"F#4","d":1,"b":"D"}`}</code>, onde <code>d</code> é a duração em semínimas (colcheia = 0.5) e <code>"r"</code> é pausa. Opcional: <code>"acc":true</code>, <code>"vs":0–3</code> (forçar corda do violino).</p>
          <p className="text-mute">Use arranjos de partituras que você tem direito de usar. As músicas ficam salvas só neste aparelho; use “Copiar JSON” para fazer backup ou compartilhar.</p>
        </div>
      </Sheet>
    </div>
  );
}
