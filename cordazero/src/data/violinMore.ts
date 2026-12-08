import type { Module } from './types';
import { seq } from '../music/tokens';

// ============================ INTERMEDIÁRIO (Módulos 3–5) ============================
export const VIOLIN_INTERMEDIATE: Module[] = [
  {
    id: 'v-m3', index: 3, title: 'Leitura de partitura',
    goal: 'Ler notas na clave de sol, entender ritmo e armadura e tocar à primeira vista.',
    lessons: [
      {
        id: 'v3-1', title: 'A pauta e a clave de sol', summary: 'Onde mora cada nota.', minutes: 7, xp: 40,
        steps: [
          { type: 'text', title: 'Cinco linhas, quatro espaços', body: 'A **pauta** tem 5 linhas e 4 espaços, contados **de baixo para cima**. A **clave de sol** é aquela espiral: ela começa enrolada na **2ª linha** e diz "aqui é o Sol" (Sol4, o Sol do 3º dedo na corda Ré).\n\n**Linhas** (de baixo para cima): Mi – Sol – Si – Ré – Fá.\n**Espaços**: Fá – Lá – Dó – Mi.', tip: 'Frase para as linhas: "**Mi**nha **Sol**a **Si**gnifica **Ré**s**Fá**s". Os espaços formam "Fá Lá Dó Mi".' },
          { type: 'text', title: 'Abaixo e acima da pauta', body: 'Notas fora da pauta usam **linhas suplementares**. Abaixo: Ré4 fica logo embaixo da 1ª linha (é a corda Ré solta), Dó4 na 1ª linha suplementar, e o **Sol3** (corda Sol solta) fica pendurado abaixo da 2ª suplementar. Acima: Sol5 em cima da pauta, Lá5 na 1ª suplementar.' },
          { type: 'staff', title: 'As 4 cordas soltas na pauta', body: 'Sol3, Ré4, Lá4 e Mi5. Toque em cada nota para ouvir.', notes: seq('G3:2 D4:2 A4:2 E5:2') },
          { type: 'staffquiz', title: 'Jogo: que nota é essa?', body: 'Notas da 1ª posição nas cordas Ré, Lá e Mi. Meta: 7 de 10.', pool: ['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'], rounds: 10 },
          { type: 'quiz', q: 'Em qual linha a clave de sol "marca" a nota Sol?', options: ['1ª linha', '2ª linha', '3ª linha', '4º espaço'], answer: 1, explain: 'A espiral da clave de sol começa na 2ª linha: toda nota nela é Sol.' },
        ],
      },
      {
        id: 'v3-2', title: 'Figuras rítmicas', summary: 'Quanto tempo cada nota dura.', minutes: 8, xp: 45,
        steps: [
          { type: 'text', title: 'As figuras', body: '**Semibreve** (bolinha vazia, sem haste) = 4 tempos.\n**Mínima** (vazia, com haste) = 2 tempos.\n**Semínima** (cheia, com haste) = 1 tempo.\n**Colcheia** (cheia, com bandeirinha) = ½ tempo.\n**Semicolcheia** (duas bandeirinhas) = ¼ de tempo.\n\nO **ponto de aumento** soma metade do valor: semínima pontuada = 1½ tempo. Cada figura tem uma **pausa** de mesma duração.', tip: 'Conte sempre em voz alta: "1 e 2 e 3 e 4 e". As colcheias caem nos números e nos "e".' },
          { type: 'staff', title: 'Veja e ouça', body: 'Semibreve, duas mínimas, quatro semínimas, oito colcheias e um ritmo pontuado — tudo na nota Lá.', notes: seq('A4:4 A4:2 A4:2 A4 A4 A4 A4 A4:0.5 A4:0.5 A4:0.5 A4:0.5 A4:0.5 A4:0.5 A4:0.5 A4:0.5 A4:1.5 A4:0.5 A4:2') },
          { type: 'practice', title: 'Ritmos na corda Lá solta', body: 'Use o modo **No tempo**: o app confere se cada nota começa e dura no lugar certo.', notes: seq('A4:2 A4:2 A4 A4 A4:2 A4:0.5 A4:0.5 A4 A4:2 A4:1.5 A4:0.5 A4:2'), bpm: 72, meter: '4/4' },
          { type: 'quiz', q: 'Quantas colcheias cabem em uma mínima?', options: ['2', '3', '4', '8'], answer: 2, explain: 'Mínima = 2 tempos; colcheia = ½ tempo. 2 ÷ ½ = 4.' },
        ],
      },
      {
        id: 'v3-3', title: 'Armaduras e acidentes', summary: 'Sustenidos, bemóis e bequadros.', minutes: 7, xp: 45,
        steps: [
          { type: 'text', title: 'Os acidentes', body: '**Sustenido (♯)** sobe um [[semitom]]. **Bemol (♭)** desce um semitom. **Bequadro (♮)** cancela os dois.\n\nA **armadura** fica logo depois da clave e vale para a música inteira: Sol maior tem Fá♯; **Ré maior** tem Fá♯ e Dó♯; Lá maior tem Fá♯, Dó♯ e Sol♯; Fá maior tem Si♭.', tip: 'No violino, quase sempre: sustenido = dedo "alto" e bemol = dedo "baixo".' },
          { type: 'staff', title: 'Escala de Ré maior escrita', body: 'Aqui os sustenidos aparecem nas notas para você ver. Numa partitura real, eles ficariam só na armadura.', notes: seq('D4 E4 F#4 G4 A4 B4 C#5 D5:2') },
          { type: 'staffquiz', title: 'Leia com acidentes', body: 'Agora com sustenidos e bemóis. Meta: 6 de 8.', pool: ['F#4', 'C#5', 'G#4', 'Bb4', 'F4', 'C5', 'E4', 'A4', 'Eb5'], rounds: 8 },
          { type: 'quiz', q: 'Na armadura de Ré maior, quais notas são sustenidas?', options: ['Só Fá', 'Fá e Dó', 'Fá, Dó e Sol', 'Si'], answer: 1, explain: 'Ré maior: Fá♯ e Dó♯ — por isso o 2º dedo é "alto" nas cordas Ré e Lá.' },
        ],
      },
      {
        id: 'v3-4', title: 'Leitura à primeira vista', summary: 'Ode à Alegria, lendo a pauta.', minutes: 8, xp: 50,
        steps: [
          { type: 'text', title: 'Antes de tocar, olhe', body: '1) **Armadura** e **compasso**. 2) Procure **padrões**: graus conjuntos (notas vizinhas) e saltos. 3) Marque mentalmente as notas longas. 4) Escolha um andamento lento e **não pare** se errar: a música continua.' },
          { type: 'practice', title: 'Ode à Alegria (Beethoven)', body: 'Domínio público. Ré maior, 4/4. Leia pela **partitura** abaixo do espelho; esconda o espelho com a mão se quiser treinar de verdade.', notes: seq('F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 F#4:1.5 E4:0.5 E4:2 F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 E4:1.5 D4:0.5 D4:2'), bpm: 84, meter: '4/4' },
        ],
      },
    ],
  },
  {
    id: 'v-m4', index: 4, title: 'Golpes de arco e escalas',
    goal: 'Detaché, staccato e ligaduras; escalas maiores e menores em 1 e 2 oitavas; mudança de corda limpa.',
    lessons: [
      {
        id: 'v4-1', title: 'Detaché e staccato', summary: 'Separado contínuo × separado curto.', minutes: 8, xp: 45,
        steps: [
          { type: 'text', title: 'Dois jeitos de separar', body: '**Detaché**: uma nota por arcada, **sem parar o som** entre elas — o arco troca de direção suave, sem acento.\n\n**Staccato**: o arco **para** entre as notas. Cada nota começa com uma pequena "mordida" (pressão do indicador antes de mover) e solta logo em seguida. Use a metade superior do arco.' },
          { type: 'practice', title: 'Detaché em colcheias', body: 'Duas notas iguais por dedo, arco no meio, som contínuo.', notes: seq('A4:0.5 A4:0.5 B4:0.5 B4:0.5 C#5:0.5 C#5:0.5 D5:0.5 D5:0.5 E5:0.5 E5:0.5 D5:0.5 D5:0.5 C#5:0.5 C#5:0.5 B4:0.5 B4:0.5 A4:2'), bpm: 80, meter: '4/4' },
          { type: 'practice', title: 'Staccato', body: 'Nota curta + silêncio. O silêncio também é música!', notes: seq('A4:0.5 r:0.5 B4:0.5 r:0.5 C#5:0.5 r:0.5 D5:0.5 r:0.5 E5:0.5 r:0.5 D5:0.5 r:0.5 C#5:0.5 r:0.5 B4:0.5 r:0.5 A4:2'), bpm: 80, meter: '4/4' },
        ],
      },
      {
        id: 'v4-2', title: 'Ligaduras', summary: 'Várias notas num arco só.', minutes: 8, xp: 50,
        steps: [
          { type: 'text', title: 'Uma arcada, várias notas', body: 'A [[ligadura]] (arco curvo sobre as notas) significa: **mesma arcada**. Quem muda a nota é a mão esquerda; o arco segue liso. Divida o arco: 2 notas ligadas = metade do arco para cada uma.', tip: 'Na fita de notas, "⌒" indica nota ligada à anterior. Na partitura, a curva aparece embaixo.' },
          { type: 'practice', title: 'Ré maior ligada de 2 em 2', body: 'Subindo e descendo: 2 notas por arco.', notes: seq('D4 ~E4 F#4 ~G4 A4 ~B4 C#5 ~D5 D5 ~C#5 B4 ~A4 G4 ~F#4 E4 ~D4'), bpm: 66, meter: '4/4' },
          { type: 'practice', title: '4 notas por arco', body: 'Mais notas no mesmo arco = arco mais lento. Planeje para não faltar arco.', notes: seq('A4:0.5 ~B4:0.5 ~C#5:0.5 ~D5:0.5 E5:0.5 ~D5:0.5 ~C#5:0.5 ~B4:0.5 A4:2'), bpm: 72, meter: '4/4' },
        ],
      },
      {
        id: 'v4-3', title: 'Sol maior em 2 oitavas', summary: 'Da corda Sol à corda Mi.', minutes: 9, xp: 55,
        steps: [
          { type: 'fingerboard', title: 'O mapa', body: 'Atenção ao **2º dedo**: alto nas cordas Sol e Ré (Si, Fá♯), **baixo** nas cordas Lá e Mi (Dó, Sol).', notes: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'] },
          { type: 'listen', title: 'Ouça', notes: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], gap: 0.45 },
          { type: 'practice', title: 'Escala completa', body: 'Uma nota por arco. Depois repita com ligaduras de 2.', notes: seq('G3 A3 B3 C4 D4 E4 F#4 G4 A4 B4 C5 D5 E5 F#5 G5:2 F#5 E5 D5 C5 B4 A4 G4 F#4 E4 D4 C4 B3 A3 G3:2'), bpm: 72, meter: '4/4' },
        ],
      },
      {
        id: 'v4-4', title: 'Escalas menores', summary: 'Natural e harmônica.', minutes: 9, xp: 55,
        steps: [
          { type: 'text', title: 'Três sabores de menor', body: '**Natural**: Lá menor = só notas naturais (Lá Si Dó Ré Mi Fá Sol).\n**Harmônica**: sobe o 7º grau (Sol♯) — o som "épico/oriental" de muitas trilhas.\n**Melódica**: na subida, sobe o 6º e o 7º (Fá♯ e Sol♯); na descida, volta à natural.' },
          { type: 'listen', title: 'Natural × harmônica', body: 'Repare no salto Fá → Sol♯ no fim da segunda.', notes: ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G#5', 'A5'], gap: 0.45 },
          { type: 'practice', title: 'Lá menor harmônica', body: 'Na corda Mi: Fá = dedo 1 baixo, Sol♯ = dedo 2 alto, Lá = dedo 3.', notes: seq('A4 B4 C5 D5 E5 F5 G#5 A5:2 G#5 F5 E5 D5 C5 B4 A4:2'), bpm: 66, meter: '4/4' },
          { type: 'practice', title: 'Ré menor natural', body: 'Fá natural (2 baixo, corda Ré), Si♭ (1 baixo, corda Lá) e Dó natural (2 baixo).', notes: seq('D4 E4 F4 G4 A4 Bb4 C5 D5:2 C5 Bb4 A4 G4 F4 E4 D4:2'), bpm: 66, meter: '4/4' },
        ],
      },
      {
        id: 'v4-5', title: 'Mudança de corda limpa', summary: 'Arpejos e bariolage.', minutes: 8, xp: 55,
        steps: [
          { type: 'text', title: 'Antecipe o plano', body: 'Em notas lentas, o braço inteiro muda de plano **antes** da nova corda. Em notas rápidas, o cruzamento vem do pulso e dos dedos, com o braço já no meio das duas cordas. Movimento mínimo = som limpo.' },
          { type: 'practice', title: 'Arpejo de Ré maior em 2 oitavas', body: 'Ré–Fá♯–Lá subindo pelas 3 cordas.', notes: seq('D4 F#4 A4 D5 F#5 A5:2 F#5 D5 A4 F#4 D4:2'), bpm: 66, meter: '4/4' },
          { type: 'practice', title: 'Bariolage', body: 'Alterne uma nota presa na corda Lá com a corda Mi solta. O braço fica entre as duas cordas; só o pulso balança.', notes: seq('A4:0.5 E5:0.5 A4:0.5 E5:0.5 B4:0.5 E5:0.5 B4:0.5 E5:0.5 C#5:0.5 E5:0.5 C#5:0.5 E5:0.5 D5:0.5 E5:0.5 D5:0.5 E5:0.5 A4:2'), bpm: 72, meter: '4/4' },
        ],
      },
    ],
  },
  {
    id: 'v-m5', index: 5, title: '3ª posição e vibrato',
    goal: 'Tocar na 3ª posição, mudar entre 1ª e 3ª e construir um vibrato regular.',
    lessons: [
      {
        id: 'v5-1', title: 'Entrando na 3ª posição', summary: 'A mão sobe, o desenho é o mesmo.', minutes: 8, xp: 55,
        steps: [
          { type: 'text', title: 'Onde fica', body: 'Na 3ª [[posicao|posição]], o **1º dedo vai onde estava o 3º**. Na corda Lá: Ré (1), Mi (2), Fá♯ (3), Sol (4). A base da mão encosta de leve no "ombro" do violino — é a sua referência tátil. O polegar sobe junto com a mão.', tip: 'Compare: Ré com o 3º dedo na 1ª posição e Ré com o 1º dedo na 3ª devem soar idênticos.' },
          { type: 'fingerboard', title: 'Corda Lá na 3ª posição', body: 'Toque nas notas para ouvir. O espelho se estende para mostrar a região.', notes: ['D5@2.1.3', 'E5@2.2.3', 'F#5@2.3.3', 'G5@2.4.3'] },
          { type: 'practice', title: 'Ré–Mi–Fá♯–Sol na 3ª posição', body: 'Tudo na corda Lá, sem trocar de corda.', notes: seq('D5@2.1.3 E5@2.2.3 F#5@2.3.3 G5@2.4.3 G5@2.4.3 F#5@2.3.3 E5@2.2.3 D5:2@2.1.3'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v5-2', title: 'Mudando de 1ª para 3ª', summary: 'Nota-guia e deslize leve.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'A técnica da nota-guia', body: '1) O dedo que está na corda **desliza** até a nova posição, com pressão leve. 2) O polegar vai junto. 3) No arco, alivie um pouquinho durante o deslize. 4) Chegou? Coloque o dedo novo. Escute: a nota de chegada precisa estar afinada **antes** de seguir.' },
          { type: 'practice', title: 'Deslizes com o 1º dedo', body: 'Si (1, 1ª pos.) ↔ Ré (1, 3ª pos.), depois Dó♯ (2) ↔ Mi (2).', notes: seq('B4@2.1.1 D5@2.1.3 B4@2.1.1 D5@2.1.3 C#5@2.2.1 E5@2.2.3 C#5@2.2.1 E5:2@2.2.3'), bpm: 60, meter: '4/4' },
          { type: 'practice', title: 'Escala com mudança', body: 'Ré maior na corda Lá: 1ª posição até Dó♯, muda para a 3ª no Ré.', notes: seq('A4 B4@2.1.1 C#5@2.2.1 D5@2.1.3 E5@2.2.3 F#5@2.3.3 G5@2.4.3 F#5@2.3.3 E5@2.2.3 D5@2.1.3 C#5@2.2.1 B4@2.1.1 A4:4'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v5-3', title: 'Fundamentos do vibrato', summary: 'Oscilação regular, a partir de baixo.', minutes: 10, xp: 60,
        steps: [
          { type: 'text', title: 'O que é', body: 'Vibrato é uma oscilação **pequena e regular** da afinação: a ponta do dedo **rola para trás** (em direção à voluta) e volta para a nota. A nota "verdadeira" é o ponto mais alto. Pode vir do **pulso** ou do **braço**; o polegar e a base do indicador ficam soltos.', tip: 'Comece sem arco: só o movimento, devagar e largo. Velocidade vem depois.' },
          { type: 'metronome', title: 'Movimento no ritmo', body: 'Sem arco, dedo 3 na corda Lá: 2 oscilações por clique por 20 s, depois 3 por clique, depois 4. Mantenha cada uma igual.', bpm: 60, meter: '4/4', seconds: 60 },
          { type: 'hold', title: 'Vibrato com o gráfico', body: 'Toque **Ré** (dedo 3, corda Lá) com arco longo e faça vibrato. O gráfico deve virar uma onda regular. Metas: 4–7 oscilações por segundo e 15–60 cents de largura, por 4 segundos.', note: 'D5', seconds: 4, vibrato: true },
        ],
      },
      {
        id: 'v5-4', title: 'Som reto e afinação fina', summary: 'Antes do vibrato, a nota tem que estar no lugar.', minutes: 7, xp: 50,
        steps: [
          { type: 'text', title: 'Nota longa = espelho da técnica', body: 'Segurar uma nota **sem vibrato** e sem variar mostra tudo: arco reto, peso constante, dedo firme. Use o gráfico como um espelho: a linha tem que ficar dentro da faixa verde (±20 cents).' },
          { type: 'hold', title: 'Si reto (dedo 1, corda Lá)', body: '5 segundos dentro da faixa.', note: 'B4', seconds: 5 },
          { type: 'hold', title: 'Fá♯ reto (dedo 1, corda Mi)', body: 'Agora na corda Mi, que é mais sensível. 5 segundos.', note: 'F#5', seconds: 5 },
        ],
      },
    ],
  },
];

// ============================ AVANÇADO (Módulos 6–8) ============================
export const VIOLIN_ADVANCED: Module[] = [
  {
    id: 'v-m6', index: 6, title: 'Mudanças de posição',
    goal: 'Dominar 1ª, 3ª e 5ª posições e usar a mudança como expressão.',
    lessons: [
      {
        id: 'v6-1', title: 'A 5ª posição', summary: 'A mão no corpo do violino.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'Lá em cima', body: 'Na 5ª posição o 1º dedo fica uma **sexta** acima da corda solta (corda Lá: **Fá♯**; corda Mi: **Dó♯**). A palma encosta no corpo do violino e o polegar vai para baixo do braço. Os dedos ficam **mais próximos** uns dos outros: as distâncias encurtam conforme sobe.' },
          { type: 'fingerboard', title: '5ª posição: cordas Lá e Mi', body: 'Ré maior nas duas cordas.', notes: ['F#5@2.1.5', 'G5@2.2.5', 'A5@2.3.5', 'B5@2.4.5', 'C#6@3.1.5', 'D6@3.2.5', 'E6@3.3.5', 'F#6@3.4.5'] },
          { type: 'practice', title: 'Ré maior na 5ª posição', body: 'Mão parada na 5ª; mude só de corda.', notes: seq('F#5@2.1.5 G5@2.2.5 A5@2.3.5 B5@2.4.5 C#6@3.1.5 D6@3.2.5 E6@3.3.5 F#6:2@3.4.5 E6@3.3.5 D6@3.2.5 C#6@3.1.5 B5@2.4.5 A5@2.3.5 G5@2.2.5 F#5:2@2.1.5'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v6-2', title: 'Escala numa corda só', summary: '1ª → 3ª → 5ª na corda Lá.', minutes: 9, xp: 65,
        steps: [
          { type: 'text', title: 'Por que treinar assim', body: 'Tocar uma escala inteira numa corda obriga a fazer **duas mudanças** seguidas. É o melhor treino de afinação em posições, e o timbre fica homogêneo (muito usado em melodias de anime para soar "cantado").' },
          { type: 'practice', title: 'Ré maior na corda Lá', body: 'Mudanças nos dedos 1: Ré (3ª) e Fá♯ (5ª).', notes: seq('A4@2.0.1 B4@2.1.1 C#5@2.2.1 D5@2.1.3 E5@2.2.3 F#5@2.1.5 G5@2.2.5 A5:2@2.3.5 G5@2.2.5 F#5@2.1.5 E5@2.2.3 D5@2.1.3 C#5@2.2.1 B4@2.1.1 A4:2@2.0.1'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v6-3', title: 'Mudanças expressivas', summary: 'Portamento com bom gosto.', minutes: 8, xp: 60,
        steps: [
          { type: 'text', title: 'Deslize audível', body: 'O **portamento** é um deslize que se ouve de propósito, como um cantor ligando duas notas. Use em notas longas e saltos emotivos; mais lento = mais dramático. Em passagens rápidas, a mudança deve ser **inaudível**.' },
          { type: 'practice', title: 'Frase cantada na corda Lá', body: 'Deixe os deslizes de Dó♯ → Mi e Fá♯ → Lá se ouvirem, com arco ligado.', notes: seq('A4:2@2.0.1 C#5@2.2.1 ~E5:2@2.2.3 F#5@2.1.5 ~A5:2@2.3.5 F#5@2.1.5 E5@2.2.3 C#5@2.2.1 A4:3@2.0.1'), bpm: 60, meter: '4/4' },
        ],
      },
    ],
  },
  {
    id: 'v-m7', index: 7, title: 'Arco virtuoso',
    goal: 'Spiccato, martelé e golpes rápidos; cordas duplas e acordes.',
    lessons: [
      {
        id: 'v7-1', title: 'Spiccato', summary: 'O arco que salta.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'Deixe o arco quicar', body: 'Use o **ponto de equilíbrio** (perto do meio do arco). Faça um detaché curtinho e vá **aliviando o peso**: o arco começa a sair da corda sozinho. O movimento é mais horizontal que vertical; dedos flexíveis como molas. Velocidade alta ajuda!' },
          { type: 'metronome', title: 'Spiccato na corda Lá solta', body: '4 notas por clique, sem esforço. Se travar, volte para 2 por clique.', bpm: 60, meter: '4/4', seconds: 45 },
          { type: 'practice', title: 'Escala em spiccato', body: 'Colcheias rápidas, cada nota duas vezes.', notes: seq('A4:0.5 A4:0.5 B4:0.5 B4:0.5 C#5:0.5 C#5:0.5 D5:0.5 D5:0.5 E5:0.5 E5:0.5 F#5:0.5 F#5:0.5 G#5:0.5 G#5:0.5 A5:0.5 A5:0.5 A4:2'), bpm: 100, meter: '4/4' },
        ],
      },
      {
        id: 'v7-2', title: 'Martelé e acentos épicos', summary: 'Ataque com mordida.', minutes: 8, xp: 60,
        steps: [
          { type: 'text', title: 'Martelé', body: 'Pressione o arco **antes** de mover ("morda" a corda), solte o arco rápido e pare. Som de marcato, perfeito para temas épicos (pense em Attack on Titan). Recarregue o peso no silêncio entre as notas.' },
          { type: 'practice', title: 'Ritmo de batalha', body: 'Todas as notas com acento (>).', notes: seq('D4:0.5! D4:0.5! r:0.5 D4:0.5! A4:1! r:1 F4:0.5! F4:0.5! r:0.5 F4:0.5! A4:1! r:1 D5:2! A4:2!'), bpm: 100, meter: '4/4' },
        ],
      },
      {
        id: 'v7-3', title: 'Cordas duplas', summary: 'Duas cordas ao mesmo tempo.', minutes: 10, xp: 65,
        steps: [
          { type: 'text', title: 'O ângulo certo', body: 'O arco fica **exatamente entre** os planos das duas cordas, com o peso dividido igualmente. Comece com cordas soltas (quintas justas — devem soar "puras", sem batimento). Depois coloque um dedo numa corda e deixe a outra solta.', tip: 'O microfone aceita qualquer uma das duas notas: foque em fazer as duas soarem iguais.' },
          { type: 'practice', title: 'Uma corda solta como pedal', body: 'Dedos na corda Ré com a corda Lá solta; depois na corda Lá com a Mi solta.', notes: seq('D4+A4:2 E4+A4:2 F#4+A4:2 G4+A4:2 A4+E5:2 B4+E5:2 C#5+E5:2 D5+E5:2 D4+A4:4'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v7-4', title: 'Acordes de 3 e 4 notas', summary: 'Quebrados em 2 + 2.', minutes: 8, xp: 60,
        steps: [
          { type: 'text', title: 'Como tocar', body: 'O arco não toca 4 cordas ao mesmo tempo. Toque as **2 graves** (rápido, perto do talão) e **role** para as **2 agudas**, que sustentam o som. Quase sempre com arco ↓.' },
          { type: 'practice', title: 'Sol, Ré e Sol', body: 'Sol maior (Sol–Ré–Si–Sol) e Ré maior (Ré–Lá–Fá♯). Cada acorde = duas duplas na mesma arcada.', notes: seq('G3+D4:0.5:D ~B4+G5:1.5 D4+A4:0.5:D ~A4+F#5:1.5 G3+D4:0.5:D ~B4+G5:3.5'), bpm: 60, meter: '4/4' },
        ],
      },
    ],
  },
  {
    id: 'v-m8', index: 8, title: 'Expressão',
    goal: 'Arpejos em 3 oitavas, vibrato expressivo, dinâmica e fraseado.',
    lessons: [
      {
        id: 'v8-1', title: 'Arpejo de Sol maior em 3 oitavas', summary: 'Do Sol mais grave ao Sol6.', minutes: 10, xp: 70,
        steps: [
          { type: 'text', title: 'O caminho', body: 'Na 1ª posição você vai até o Si5 (4º dedo na corda Mi). Daí, uma única mudança grande para a **6ª posição**: 1º dedo no Ré6 e 4º dedo no Sol6. Mire a mudança com o ouvido.' },
          { type: 'practice', title: 'Subindo e descendo', body: 'Uma nota por arco. Afine bem o Sol6 (1568 Hz!).', notes: seq('G3@0.0.1 B3@0.2.1 D4@1.0.1 G4@1.3.1 B4@2.1.1 D5@2.3.1 G5@3.2.1 B5@3.4.1 D6@3.1.6 G6:2@3.4.6 D6@3.1.6 B5@3.4.1 G5@3.2.1 D5@2.3.1 B4@2.1.1 G4@1.3.1 D4@1.0.1 B3@0.2.1 G3:2@0.0.1'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'v8-2', title: 'Vibrato expressivo', summary: 'Velocidade e largura com intenção.', minutes: 9, xp: 65,
        steps: [
          { type: 'text', title: 'Vibrato conta uma história', body: '**Lento e largo** = dramático, sombrio. **Rápido e estreito** = brilhante, intenso. Deixe o vibrato **contínuo** entre as notas (não "desligue" na troca de dedo) e experimente começar a nota reta e fazer o vibrato "florescer" no meio.' },
          { type: 'hold', title: 'Lá5 com vibrato (dedo 3, corda Mi)', body: '6 segundos com vibrato regular.', note: 'A5', seconds: 6, vibrato: true },
          { type: 'hold', title: 'Nota longa de 8 segundos', body: 'Ré5 (dedo 3, corda Lá): divida o arco para durar 8 s e mantenha o vibrato vivo até o fim.', note: 'D5', seconds: 8, vibrato: true },
        ],
      },
      {
        id: 'v8-3', title: 'Dinâmica avançada', summary: 'Peso, velocidade e ponto de contato.', minutes: 8, xp: 65,
        steps: [
          { type: 'text', title: 'As 3 alavancas', body: 'O volume depende de **peso**, **velocidade** e **ponto de contato**. *pp*: arco leve, rápido, perto do espelho. *ff*: peso do braço, arco mais lento e perto do cavalete. **Crescendo**: aproxime o arco do cavalete aos poucos enquanto aumenta o peso. *sfz*: um ataque súbito e depois alivia.' },
          { type: 'dynamics', title: 'Desafio de dinâmica', body: 'Toque uma corda solta (ex.: Lá): 3 s **piano**, 3 s **forte** e 4 s de **crescendo**. O app mede o contraste em decibéis.' },
        ],
      },
      {
        id: 'v8-4', title: 'Fraseado: Cânone de Pachelbel', summary: 'Juntar tudo numa melodia.', minutes: 9, xp: 70,
        steps: [
          { type: 'text', title: 'Pense em frases', body: 'Uma frase é uma **respiração**: tem começo, ponto alto e repouso. Escolha a nota mais importante e dirija tudo para ela com crescendo; no fim, diminua. Vibrato nas notas longas, arco generoso.' },
          { type: 'practice', title: 'Cânone em Ré (Pachelbel)', body: 'Domínio público. Mínimas lentas: use arco inteiro, vibrato e um crescendo até o Ré do segundo compasso.', notes: seq('F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2'), bpm: 60, meter: '4/4' },
        ],
      },
    ],
  },
];
