# GRIMOIRE

Gamificação da vida real: missões diárias, Bosses, alquimia (saúde) e tesouraria (finanças e loja).
Projeto independente do app Expo na raiz deste repositório.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, Lucide e Zod.

```bash
npm install
npm run dev      # desenvolvimento, também acessível pela rede local
npm test         # regras do jogo
npm run build    # gera dist/index.html, um arquivo único pronto para hospedar
```

## Estrutura

| Arquivo | Papel |
| --- | --- |
| `src/schema.ts` | Schema Zod do estado e os tipos derivados. Cada lista vira uma tabela no PostgreSQL |
| `src/rules.ts` | Números e cálculos puros: XP, níveis, HP, recompensas, páginas do Grimório |
| `src/actions.ts` | Todas as ações do jogador |
| `src/store.ts` | Estado, `localStorage` (`grimoire_v1`, ou `grimoire_v1_<id>` por conta) e backup. Migra sozinho a chave antiga `system_grimoire_v1` |
| `src/supabase.ts`, `src/session.ts`, `src/sync.ts` | Configuração, login e sincronização com a nuvem |
| `src/seed.ts` | Dados de exemplo e "Começar do zero" |
| `src/tabs/` | As quatro abas |

## Hospedar e instalar no iPhone

- **Vercel:** importe o repositório e defina *Root Directory* como `system-grimoire`. O resto é detectado sozinho.
- **Render (Static Site):** *Root Directory* `system-grimoire`, *Build Command* `npm install && npm run build`, *Publish Directory* `dist`.
- No iPhone, abra o site no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Ele abre em tela cheia e funciona sem internet.
- No Modo Local, os dados ficam presos ao endereço do site. Para trazer o progresso de outro lugar, exporte o backup lá e importe aqui.

## Contas e nuvem (Supabase)

1. Crie um projeto em supabase.com, abra o **SQL Editor**, cole `supabase/schema.sql` e clique em **Run**. Depois faça o mesmo com `supabase/beta.sql` (exclusão de conta e feedback).
2. Copie a **Project URL** e a **publishable key** (`sb_publishable_...`; a `anon` antiga também serve). Nunca use a `secret` nem a `service_role`: o app recusa.
3. Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` na hospedagem (ou em `.env.local`, a partir de `.env.example`) e publique de novo. Elas entram no build, então mudar o valor exige um novo deploy.
4. Em **Authentication > URL Configuration**, ponha o endereço do site em *Site URL* e em *Redirect URLs*. Sem isso, os links de confirmação e de senha levam ao lugar errado.

Sem as variáveis, o app abre direto no Modo Local.

Como a sincronização funciona: o `localStorage` é salvo na hora e a nuvem 1,5 s depois. Cada gravação só vale se a nuvem ainda estiver na versão que o aparelho conhece (`updated_at`). Se dois aparelhos mudaram ao mesmo tempo, o app pergunta qual versão manter e guarda a outra. Ao sair, a cópia da conta é apagada do aparelho se tudo já subiu.

## Conteúdo editável

- Sugestões de refeição e ingredientes: `src/meals.ts` (valores aproximados).
- Focos da criação de personagem e modelos de Boss: `src/journey.ts`.

- Textos, buscas e ordem dos passos de skincare: `src/skincare.ts`. Os vídeos favoritos são salvos por perfil e `id` do passo, então não renomeie os `id`.
- Fechar todos os passos visíveis de um turno paga o bônus de Ouro uma vez por dia (`TURN_BONUS` em `src/rules.ts`).
- Produtos do carrinho: `src/catalog.ts`. Os preços são estimativas de dezembro de 2026; atualize à mão quando precisar.

## Tutorial e instalação

O tour (`src/Tour.tsx`) aparece uma vez por conta e pode ser revisto nas Configurações. Cada parada aponta para um `data-tour` na tela. `src/pwa.ts` detecta o navegador para mostrar só o caminho de instalação que existe nele.

## Mudar o formato dos dados

Todo campo novo em `src/schema.ts` entra com `.default()`. O teste com `src/fixtures/save-v1-original.json`, um save real da primeira versão, garante que dados antigos continuam abrindo. Aumente também `SCHEMA_REV`, para um aparelho com a versão antiga aberta não regravar a nuvem sem os campos novos.

## Regras que vale conhecer

- Próximo nível geral: `nível * 150` XP. Atributos: `nível * 100`. Subir de nível dá `novo nível * 25` de Ouro.
- Desmarcar devolve exatamente o que foi pago. Se o Ouro já foi gasto, o Sistema recusa.
- O dia vira às 04:00 (configurável). Sem check-in até lá, o dia é encerrado sozinho.
- Obrigatória pendente, ou dia inteiro sem abrir o app, zera o streak e abre o Juramento Quebrado.
- A árvore da aba Status acende conforme o XP do nível atual.
- A partir das 18h, obrigatórias em aberto mostram o aviso de risco no topo de Missões.
- Animações são só CSS (`src/index.css`) e respeitam "reduzir movimento" do aparelho.
- Modo Descanso, ou nenhuma missão ativa, congela o streak. Missões pausadas não contam para nada.
- Resetar ou importar guarda uma cópia do estado anterior, que as Configurações deixam restaurar.
- Aportes saem do saldo, mas não contam como gasto. Só dinheiro novo no cofre dá XP.
- Valores em dinheiro são guardados em centavos.

## Microsoft Store

Textos, capturas e artes da ficha ficam em `store/`. O pacote é gerado no PWABuilder a partir do site publicado.
