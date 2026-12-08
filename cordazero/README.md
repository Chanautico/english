# CordaZero 🎻🎸

App web **mobile-first** para aprender **Violino** e **Guitarra** do zero ao avançado, em português.
React 19 + Tailwind CSS 4 + Vite, sem backend: tudo roda no navegador (Web Audio API) e o progresso fica no `localStorage`.

## Rodar

```bash
cd cordazero
npm install
npm run dev          # http://localhost:5173 (e o IP da rede local)
npm run build        # dist/ para deploy estático
npm run build:single # dist-single/index.html autocontido (1 arquivo)
npm run typecheck
```

> O **microfone só funciona em HTTPS** (ou `localhost`). Pelo IP da rede local (`http://192.168…`) o celular bloqueia o microfone — use um deploy HTTPS (abaixo) ou um túnel (`npx localtunnel --port 5173`, `cloudflared tunnel --url http://localhost:5173`).

## Publicar (grátis, com HTTPS — microfone funciona no iPhone)

```bash
npm run publish   # gera ../docs/cordazero/ (index.html único + ícones + manifest)
```

Depois faça commit e push. A pasta `docs/cordazero/` é servida de duas formas:

- **GitHub Pages (link fixo):** no GitHub, *Settings → Pages → Build and deployment → Source: Deploy from a branch*, escolha o branch publicado e a pasta **`/docs`**. Endereço: `https://<usuário>.github.io/<repo>/cordazero/`.
- **Link instantâneo por commit (sem configurar nada):** `https://rawcdn.githack.com/<usuário>/<repo>/<hash-do-commit>/docs/cordazero/index.html` (cada commit gera um link novo e permanente).

No iPhone: abra no **Safari**, toque na tela (destrava o áudio), permita o microfone e use **Compartilhar → Adicionar à Tela de Início**.

### Offline e backup
- **Offline:** `public/sw.js` (service worker) guarda o app no aparelho na primeira visita; depois ele abre sem internet. A página é buscada na rede primeiro (para receber atualizações) e cai para o cache quando offline. Ao mudar o `sw.js`, troque `CACHE` (`cordazero-v1` → `v2`).
- **Backup:** *Progresso → Backup e uso offline*. "Salvar backup" abre a folha de compartilhar do iPhone (Salvar em Arquivos, AirDrop, WhatsApp…) ou baixa um `.json`; "Restaurar" lê o arquivo, mostra um resumo e só substitui depois de confirmar. Também dá para copiar/colar como texto.
Se não sair som, confira o volume e desative o modo silencioso (no iOS 17+ o app já pede ao Safari para tocar mesmo no silencioso).

## Arquitetura

```
src/
  audio/
    engine.ts      AudioContext único, desbloqueio no 1º toque (iOS/Android), retomada após segundo plano
    synth.ts       corda friccionada (2 serras + filtro + vibrato), corda dedilhada (Karplus-Strong), rasgueado, clique, barramento descartável
    metronome.ts   agendador lookahead (2/4, 3/4, 4/4, 6/8 com acentos 1 e 4)
    pitch.ts       detecção YIN com interpolação parabólica (janela de ~43 ms)
    mic.ts         getUserMedia com echoCancellation/noiseSuppression/autoGainControl = false, passa-altas, mediana, nível RMS
  music/
    theory.ts      nomes em PT (Dó, Ré#, Si♭), frequências, digitação do violino (1ª posição) e guitarra, acordes
    abc.ts         leitor/gerador de Notação ABC (armadura, acidentes, oitavas, durações, arco v/u, acento L)
    songTools.ts   arcadas automáticas, info Nota|Corda|Dedo, validação de JSON
  data/            currículo (violin.ts, guitar.ts), repertório (songs.ts), glossário, tipos
  store/store.tsx  estado persistente: XP, ofensiva, lições, músicas desbloqueadas, estatísticas, ajustes
  hooks/           useWakeLock (Screen Wake Lock API), usePitch
  components/      Tuner, MetronomeWidget, NotePractice (player/validador), Boards (espelho, braço, acordes), ui
  screens/         Trilha, Lição, Repertório, Música, Editor, Prática Livre, Progresso
```

### Como a validação por microfone funciona
- **Siga:** o app espera você acertar cada nota (±35 cents por padrão, ajustável) por ~130 ms antes de avançar. Tolera erros de oitava do detector.
- **No tempo:** metrônomo + contagem de 1 compasso; cada nota é aprovada se ≥35% das leituras na janela dela estiverem afinadas (com compensação de ~70 ms de latência).

### Conteúdo
- **Violino** (`data/violin.ts` + `data/violinMore.ts`) e **Guitarra** (`data/guitar.ts` + `data/guitarMore.ts`): módulos 0–8, 70 lições.
- Tipos de passo: `text`, `check`, `quiz`, `listen`, `tuner`, `metronome`, `practice`, `fingerboard`, `chords`, `strum`, `staff` (partitura), `staffquiz` (jogo de leitura), `hold` (nota longa / vibrato / bend com gráfico de afinação), `dynamics` (desafio p/f/crescendo pelo microfone), `scale` (desenhos no braço), `jam` (base para improvisar). Termos do glossário: `[[chave]]` ou `[[chave|texto]]`.
- Notação compacta das notas: ver `music/tokens.ts` (`"F#5:1:D!@2.1.5"` = Fá♯5, 1 tempo, arco ↓, acento, corda Lá, dedo 1, 5ª posição; `"D4+A4:2"` = corda dupla; `"~E5"` = ligada; guitarra `"3/7:0.5:U:h"`).
- **Música (sem código):** aba Repertório → *Importar / criar música* (ABC ou JSON).
- **Música (no código):** `src/data/songs.ts` (seções de loop calculadas por número de compassos).

As músicas de anime/filme incluídas são **trechos-tema curtos em arranjo simplificado para estudo**. As marcadas com `approx: true` foram escritas de memória, sem conferência com partitura: o app avisa o aluno para comparar de ouvido e corrigir pelo editor.
