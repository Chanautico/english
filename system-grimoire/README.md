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

## Regras que vale conhecer

- Próximo nível geral: `nível * 150` XP. Atributos: `nível * 100`. Subir de nível dá `novo nível * 25` de Ouro.
- Desmarcar devolve exatamente o que foi pago. Se o Ouro já foi gasto, o Sistema recusa.
- O dia vira às 04:00 (configurável). Sem check-in até lá, o dia é encerrado sozinho.
- Obrigatória pendente, ou dia inteiro sem abrir o app, zera o streak e abre a Zona de Penalidade.
- A árvore da aba Status acende conforme o XP do nível atual.
- A partir das 18h, obrigatórias em aberto mostram o aviso de risco no topo de Missões.
- Animações são só CSS (`src/index.css`) e respeitam "reduzir movimento" do aparelho.
- Aportes saem do saldo, mas não contam como gasto. Só dinheiro novo no cofre dá XP.
- Valores em dinheiro são guardados em centavos.
