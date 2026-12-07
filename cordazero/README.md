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

## Testar no celular (deploy gratuito com HTTPS)

- **GitHub Pages (já configurado):** em *Settings → Pages*, escolha *Source: GitHub Actions*. O workflow `.github/workflows/cordazero-pages.yml` publica a cada push na `main` que mexa em `cordazero/` (ou rode manualmente em *Actions*). URL: `https://<usuário>.github.io/<repo>/`.
- **Netlify Drop:** `npm run build` e arraste a pasta `dist/` em app.netlify.com/drop.
- **Vercel:** importe o repositório, *Root Directory* = `cordazero`, framework Vite.

No celular: abra o link no **Safari (iOS)** ou **Chrome (Android)**, toque em qualquer lugar (destrava o áudio), permita o microfone e use **Compartilhar → Adicionar à Tela de Início** para abrir em tela cheia.

## Arquitetura

```
src/
  audio/
    engine.ts      AudioContext único, desbloqueio no 1º toque (iOS/Android), retomada após segundo plano
    synth.ts       corda friccionada (2 serras + filtro + vibrato), corda dedilhada (Karplus-Strong), rasgueado, clique, barramento descartável
    metronome.ts   agendador lookahead (2/4, 3/4, 4/4, 6/8 com acentos 1 e 4)
    pitch.ts       detecção YIN com interpolação parabólica
    mic.ts         getUserMedia com echoCancellation/noiseSuppression/autoGainControl = false, filtro passa-altas, mediana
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

### Adicionar conteúdo
- **Lição:** acrescente um objeto `Lesson` em `src/data/violin.ts` ou `guitar.ts`. Tipos de passo: `text`, `check`, `quiz`, `listen`, `tuner`, `metronome`, `practice`, `fingerboard`, `chords`, `strum`. Termos do glossário: `[[chave]]` ou `[[chave|texto]]`.
- **Música (sem código):** aba Repertório → *Importar / criar música* (ABC ou JSON).
- **Música (no código):** `src/data/songs.ts`, formato compacto `"NOTA:DURAÇÃO[:D|U][!]"`.

As músicas de anime/filme incluídas são **trechos-tema curtos em arranjo simplificado para estudo**.
