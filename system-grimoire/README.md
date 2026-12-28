# SYSTEM // GRIMOIRE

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
| `src/store.ts` | Estado, `localStorage` (`system_grimoire_v1`) e backup. É o ponto a trocar para usar Supabase |
| `src/seed.ts` | Dados de exemplo e "Começar do zero" |
| `src/tabs/` | As quatro abas |

## Hospedar e instalar no iPhone

- **Vercel:** importe o repositório e defina *Root Directory* como `system-grimoire`. O resto é detectado sozinho.
- **Render (Static Site):** *Root Directory* `system-grimoire`, *Build Command* `npm install && npm run build`, *Publish Directory* `dist`.
- No iPhone, abra o site no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Ele abre em tela cheia e funciona sem internet.
- Os dados ficam presos ao endereço do site. Para trazer o progresso de outro lugar, exporte o backup lá e importe aqui.

## Conteúdo editável

- Sugestões de refeição e ingredientes: `src/meals.ts` (valores aproximados).
- Focos da criação de personagem e modelos de Boss: `src/journey.ts`.

- Textos, buscas e ordem dos passos de skincare: `src/skincare.ts`. Os vídeos favoritos são salvos por perfil e `id` do passo, então não renomeie os `id`.
- Fechar todos os passos visíveis de um turno paga o bônus de Ouro uma vez por dia (`TURN_BONUS` em `src/rules.ts`).
- Produtos do carrinho: `src/catalog.ts`. Os preços são estimativas de dezembro de 2026; atualize à mão quando precisar.

## Mudar o formato dos dados

Todo campo novo em `src/schema.ts` entra com `.default()`. O teste com `src/fixtures/save-v1-original.json`, um save real da primeira versão, garante que dados antigos continuam abrindo.

## Regras que vale conhecer

- Próximo nível geral: `nível * 150` XP. Atributos: `nível * 100`. Subir de nível dá `novo nível * 25` de Ouro.
- Desmarcar devolve exatamente o que foi pago. Se o Ouro já foi gasto, o Sistema recusa.
- O dia vira às 04:00 (configurável). Sem check-in até lá, o dia é encerrado sozinho.
- Obrigatória pendente, ou dia inteiro sem abrir o app, zera o streak e abre a Zona de Penalidade.
- A árvore da aba Status acende conforme o XP do nível atual.
- A partir das 18h, obrigatórias em aberto mostram o aviso de risco no topo de Missões.
- Animações são só CSS (`src/index.css`) e respeitam "reduzir movimento" do aparelho.
- Modo Descanso, ou nenhuma missão ativa, congela o streak. Missões pausadas não contam para nada.
- Resetar ou importar guarda uma cópia do estado anterior, que as Configurações deixam restaurar.
- Aportes saem do saldo, mas não contam como gasto. Só dinheiro novo no cofre dá XP.
- Valores em dinheiro são guardados em centavos.
