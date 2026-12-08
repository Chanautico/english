import type { Module } from './types';
import { tab } from '../music/tokens';

// Desenhos da pentatônica de Lá menor (corda/casa)
const PENTA = {
  s1: '6/5 6/8 5/5 5/7 4/5 4/7 3/5 3/7 2/5 2/8 1/5 1/8',
  s2: '6/8 6/10 5/7 5/10 4/7 4/10 3/7 3/9 2/8 2/10 1/8 1/10',
  s3: '6/10 6/12 5/10 5/12 4/10 4/12 3/9 3/12 2/10 2/13 1/10 1/12',
  s4: '6/12 6/15 5/12 5/15 4/12 4/14 3/12 3/14 2/13 2/15 1/12 1/15',
  s5: '6/3 6/5 5/3 5/5 4/2 4/5 3/2 3/5 2/3 2/5 1/3 1/5',
};
const A_DORIAN = '6/5 6/7 6/8 5/5 5/7 5/9 4/5 4/7 4/9 3/5 3/7 3/9 2/7 2/8 2/10 1/7 1/8 1/10';
const A_MIXO = '6/5 6/7 5/4 5/5 5/7 4/4 4/5 4/7 3/4 3/6 3/7 2/5 2/7 2/8 1/5 1/7';
const E_PHRYG = '6/0 6/1 6/3 5/0 5/2 5/3 4/0 4/2 4/3 3/0 3/2 2/0 2/1 2/3 1/0 1/1 1/3';
const C_MAJOR = '6/3 6/5 5/2 5/3 5/5 4/2 4/3 4/5 3/2 3/4 3/5 2/3 2/5 2/6 1/3 1/5 1/7 1/8';

// ============================ INTERMEDIÁRIO (Módulos 3–5) ============================
export const GUITAR_INTERMEDIATE: Module[] = [
  {
    id: 'g-m3', index: 3, title: 'Pestanas e ritmo',
    goal: 'Tocar pestanas nas formas E e A, batidas sincopadas e abafamentos.',
    lessons: [
      {
        id: 'g3-1', title: 'Pestana forma E: o Fá', summary: 'O "chefão" dos iniciantes.', minutes: 9, xp: 50,
        steps: [
          { type: 'text', title: 'Como fazer a pestana', body: 'O **indicador** deita sobre as 6 cordas na casa 1, usando a **lateral** do dedo (mais firme), bem perto do traste. O **polegar** fica atrás do braço, na altura do dedo médio. A força vem do **peso do braço** puxando para trás — não de esmagar com o polegar. Os dedos 2, 3 e 4 fazem o desenho do Mi maior por cima.', tip: 'Dor no polegar = força demais. Relaxe e puxe com o braço.' },
          { type: 'chords', title: 'Forma E: maior e menor', body: 'O mesmo desenho anda pelo braço: na casa 3 vira Sol. Tire o dedo 2 e o acorde vira menor.', chords: ['F', 'Fm', 'G3'] },
          { type: 'check', title: 'Teste corda por corda', items: ['Corda 6 soa limpa', 'Cordas 2 e 1 (só o indicador) soam', 'Corda 3 (dedo 2) não está abafada', 'Polegar relaxado atrás do braço'] },
          { type: 'strum', title: 'C – F – G – C', body: 'Troque para o Fá sem tirar a mão toda do braço.', chords: ['C', 'F', 'G', 'C'], pattern: '↓ ↓ ↓ ↓', bpm: 60 },
        ],
      },
      {
        id: 'g3-2', title: 'Pestana forma A', summary: 'Si menor, Si♭ e Dó na casa 3.', minutes: 9, xp: 50,
        steps: [
          { type: 'text', title: 'Fundamental na corda 5', body: 'Na forma A, a pestana fica na corda 5 e **a corda 6 não toca**. Si menor (Bm) usa o desenho do Lá menor por cima da pestana na casa 2. Na forma maior, os dedos 2, 3 e 4 ficam lado a lado na casa seguinte.' },
          { type: 'chords', title: 'Os desenhos', body: 'Toque em cada diagrama para ouvir.', chords: ['Bm', 'Bb', 'C-A'] },
          { type: 'strum', title: 'G – Bm – C – D', body: 'Progressão com pestana no meio.', chords: ['G', 'Bm', 'C', 'D'], pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', bpm: 70 },
        ],
      },
      {
        id: 'g3-3', title: 'Batidas sincopadas', summary: 'Acentos no contratempo.', minutes: 8, xp: 50,
        steps: [
          { type: 'text', title: 'Síncope', body: 'Síncope é **acentuar o contratempo** (o "e" entre os números). A mão direita continua indo e voltando sempre; você escolhe quando ela encosta nas cordas. No reggae/ska, só os contratempos soam (↑).' },
          { type: 'strum', title: 'Pop sincopado: Am – F – C – G', body: 'Padrão "↓ · ↓ ↑ · ↑ ↓ ↑" com o acento no ↑ do tempo 2.', chords: ['Am', 'F', 'C', 'G'], pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', bpm: 80 },
          { type: 'strum', title: 'Contratempo (skank)', body: 'Só os ↑, curtos e secos (abafe logo depois com a mão esquerda).', chords: ['C', 'Am', 'F', 'G'], pattern: '· ↑ · ↑ · ↑ · ↑', bpm: 90 },
        ],
      },
      {
        id: 'g3-4', title: 'Abafamento e palm mute', summary: 'O "tchug" do rock.', minutes: 8, xp: 50,
        steps: [
          { type: 'text', title: 'Duas formas de abafar', body: '**Palm mute (PM)**: a lateral da palma direita encosta nas cordas, bem em cima da ponte. Mais para dentro = mais abafado. **Abafamento da mão esquerda**: alivie a pressão dos dedos sem tirá-los das cordas para um som percussivo.' },
          { type: 'practice', title: 'Galope em palm mute', body: 'Mi solto abafado em colcheias, depois Sol e Lá.', notes: tab('6/0:0.5:D:pm 6/0:0.5:D:pm 6/0:0.5:D:pm 6/0:0.5:D:pm 6/3:0.5:D:pm 6/3:0.5:D:pm 6/5:0.5:D:pm 6/5:0.5:D:pm 6/0:0.5:D:pm 6/0:0.5:D:pm 6/0:0.5:D:pm 6/0:0.5:D:pm 6/3:1:D 6/5:1:D'), bpm: 100, meter: '4/4' },
          { type: 'strum', title: 'Power chords abafados', body: 'Só ↓, palm mute leve.', chords: ['E5', 'G5', 'A5', 'C5'], pattern: '↓ ↓ ↓ ↓ ↓ ↓ ↓ ↓', bpm: 100 },
        ],
      },
    ],
  },
  {
    id: 'g-m4', index: 4, title: 'Técnicas de expressão',
    goal: 'Hammer-on, pull-off, slides, bends e vibrato.',
    lessons: [
      {
        id: 'g4-1', title: 'Hammer-on e pull-off', summary: 'Notas sem palhetar.', minutes: 9, xp: 55,
        steps: [
          { type: 'text', title: 'Ligados', body: '**Hammer-on (h)**: palhete só a primeira nota e "martele" o dedo de cima na casa, com a ponta e rápido. **Pull-off (p)**: com o dedo de baixo já posicionado, puxe o dedo de cima **para baixo**, beliscando a corda. A nota ligada não é palhetada.' },
          { type: 'practice', title: 'h e p nas cordas 3, 2 e 1', body: 'Na tablatura, "h" e "p" aparecem em amarelo.', notes: tab('3/5:1:D 3/7:1:h 3/7:1:D 3/5:1:p 2/5:1:D 2/8:1:h 2/8:1:D 2/5:1:p 1/5:1:D 1/8:1:h 1/8:1:D 1/5:1:p 1/5:4:D'), bpm: 66, meter: '4/4' },
        ],
      },
      {
        id: 'g4-2', title: 'Slides', summary: 'Deslizando entre casas.', minutes: 7, xp: 50,
        steps: [
          { type: 'text', title: 'Deslizar sem perder o som', body: 'Palhete a nota e deslize o dedo **mantendo a pressão** até a casa de destino. Olhe para a casa de chegada antes de sair. Na tab: "/" sobe, "\\" desce.' },
          { type: 'practice', title: 'Slides na pentatônica', body: 'Deslize do 5 para o 7 e de volta.', notes: tab('4/5:1:D 4/7:1:s 3/5:1:D 3/7:1:s 3/7:1:D 3/5:1:s 4/7:1:D 4/5:1:s 4/5:4:D'), bpm: 66, meter: '4/4' },
        ],
      },
      {
        id: 'g4-3', title: 'Bends', summary: 'Esticar a corda até a nota certa.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'Técnica', body: 'Nas cordas 1 a 3, **empurre a corda para cima** com o dedo 3, ajudado pelos dedos 1 e 2 na mesma corda. O movimento vem do **giro do pulso** (como abrir uma maçaneta), não só do dedo. Bend de **1 tom** = soar igual à casa 2 acima.', tip: 'Bend desafinado é o erro nº 1 de guitarristas. O gráfico abaixo mostra exatamente onde você chegou.' },
          { type: 'hold', title: 'Bend de 1 tom: Ré → Mi', body: 'Corda 3, casa 7 (Ré). Suba até soar **Mi** (a nota da casa 9) e segure 1,5 s no alvo.', note: 'E4', from: 'D4', seconds: 1.5 },
          { type: 'hold', title: 'Bend de 1 tom: Lá → Si', body: 'Corda 2, casa 10 (Lá). Suba até **Si** e segure.', note: 'B4', from: 'A4', seconds: 1.5 },
        ],
      },
      {
        id: 'g4-4', title: 'Vibrato na guitarra', summary: 'Pequenos bends regulares.', minutes: 7, xp: 55,
        steps: [
          { type: 'text', title: 'Como fazer', body: 'Vibrato na guitarra = **pequenos bends repetidos**. Apoie a base do indicador no braço como pivô e gire o pulso (estilo B.B. King). Regularidade vale mais que largura.' },
          { type: 'hold', title: 'Vibrato no Sol (corda 2, casa 8)', body: '3 segundos de vibrato regular: 4–7 oscilações por segundo.', note: 'G4', seconds: 3, vibrato: true },
        ],
      },
    ],
  },
  {
    id: 'g-m5', index: 5, title: 'Pentatônica e tablatura fluente',
    goal: 'Os 5 desenhos da pentatônica, licks e o primeiro improviso.',
    lessons: [
      {
        id: 'g5-1', title: 'Pentatônica de Lá menor', summary: 'O desenho 1, na casa 5.', minutes: 9, xp: 55,
        steps: [
          { type: 'text', title: 'Cinco notas', body: 'A pentatônica menor de Lá tem só 5 notas: **Lá, Dó, Ré, Mi, Sol**. O **desenho 1** começa na casa 5 da corda 6: dois dedos por corda (1 e 4 nas cordas 6, 2 e 1; 1 e 3 nas cordas do meio).' },
          { type: 'scale', title: 'Desenho 1', body: 'Toque nas setas para ouvir subindo e descendo.', positions: PENTA.s1, root: 'A' },
          { type: 'practice', title: 'Subindo e descendo', body: 'Palhetada alternada, uma nota por tempo.', notes: tab('6/5 6/8 5/5 5/7 4/5 4/7 3/5 3/7 2/5 2/8 1/5 1/8 1/8 1/5 2/8 2/5 3/7 3/5 4/7 4/5 5/7 5/5 6/8 6/5:4'), bpm: 72, meter: '4/4' },
        ],
      },
      {
        id: 'g5-2', title: 'Os 5 desenhos', summary: 'O braço inteiro conectado.', minutes: 10, xp: 60,
        steps: [
          { type: 'text', title: 'Quebra-cabeça', body: 'Os 5 desenhos se **encaixam**: as notas da direita de um são as da esquerda do próximo. Depois do desenho 5, o ciclo recomeça (o desenho 1 se repete 12 casas acima). Aprenda um por semana, sempre achando as tônicas (R).' },
          { type: 'scale', title: 'Desenho 2 (casas 7–10)', body: 'Conecta com o desenho 1.', positions: PENTA.s2, root: 'A' },
          { type: 'scale', title: 'Desenho 3 (casas 9–13)', body: 'Tônica na corda 5, casa 12.', positions: PENTA.s3, root: 'A' },
          { type: 'scale', title: 'Desenho 4 (casas 12–15)', body: 'O mesmo desenho existe na região aberta (casas 0–3).', positions: PENTA.s4, root: 'A' },
          { type: 'scale', title: 'Desenho 5 (casas 2–5)', body: 'Liga a região aberta ao desenho 1.', positions: PENTA.s5, root: 'A' },
        ],
      },
      {
        id: 'g5-3', title: 'Licks e leitura rápida', summary: 'Frases prontas e leitura de tab.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'Lendo rápido', body: 'Leia a tab em **blocos**: agrupe as notas de cada corda, olhe um compasso à frente e repare nos símbolos (h, p, /, b). Um **lick** é uma frase curta que você guarda e reutiliza.' },
          { type: 'practice', title: 'Lick 1 (descendo)', body: 'Clássico da pentatônica.', notes: tab('1/8:0.5:D 1/5:0.5:U 2/8:0.5:D 2/5:0.5:U 3/7:0.5:D 3/5:0.5:U 4/7:1:D 4/5:0.5:D 4/7:0.5:U 5/5:2:D'), bpm: 72, meter: '4/4' },
          { type: 'practice', title: 'Lick 2 (com ligados)', body: 'Hammer-on e pull-off no desenho 1.', notes: tab('3/5:0.5:D 3/7:0.5:h 2/5:0.5:D 2/8:0.5:h 1/5:0.5:D 1/8:0.5:h 1/8:0.5:D 1/5:0.5:p 2/8:1:D 2/5:1:p 3/7:2:D'), bpm: 72, meter: '4/4' },
        ],
      },
      {
        id: 'g5-4', title: 'Improvise: blues em Lá', summary: '12 compassos para soltar a mão.', minutes: 10, xp: 70,
        steps: [
          { type: 'text', title: 'Regras do improviso', body: '1) Use só as notas do desenho 1. 2) Comece com **poucas notas** e deixe espaço (respire!). 3) Termine frases na **tônica** (Lá). 4) Repita uma ideia e varie no final. Não existe nota errada na pentatônica — só escolhas.' },
          { type: 'jam', title: 'Blues de 12 compassos em Lá', body: 'A base toca A7 – D7 – E7. Improvise por 2 voltas para concluir.', chords: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], bpm: 96, beatsPerChord: 4, pattern: '↓ · ↓ ↑ ↓ · ↓ ↑', positions: PENTA.s1 },
        ],
      },
    ],
  },
];

// ============================ AVANÇADO (Módulos 6–8) ============================
export const GUITAR_ADVANCED: Module[] = [
  {
    id: 'g-m6', index: 6, title: 'Modos gregos',
    goal: 'Entender o som de cada modo e usá-los em improviso.',
    lessons: [
      {
        id: 'g6-1', title: 'O que são os modos', summary: '7 escalas a partir de uma.', minutes: 9, xp: 60,
        steps: [
          { type: 'text', title: 'Mesmas notas, centro diferente', body: 'Os modos usam as notas da escala de Dó maior, mudando a **nota de repouso**:\n\n**Jônio** (Dó): a escala maior.\n**Dórico** (Ré): menor com 6ª maior — jazzy, funky.\n**Frígio** (Mi): menor com 2ª menor — flamenco, metal.\n**Lídio** (Fá): maior com 4ª aumentada — sonhador, trilha de filme.\n**Mixolídio** (Sol): maior com 7ª menor — rock, blues.\n**Eólio** (Lá): a menor natural.\n**Lócrio** (Si): instável, raro.' },
          { type: 'listen', title: 'Dórico (Ré a Ré)', notes: ['D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4'], gap: 0.4 },
          { type: 'listen', title: 'Frígio (Mi a Mi)', notes: ['E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4'], gap: 0.4 },
          { type: 'listen', title: 'Lídio (Fá a Fá)', notes: ['F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4'], gap: 0.4 },
          { type: 'quiz', q: 'Qual modo é uma escala menor com a 6ª maior?', options: ['Frígio', 'Dórico', 'Lócrio', 'Lídio'], answer: 1, explain: 'Dórico = menor natural com a 6ª elevada. Em Lá dórico, o Fá vira Fá♯.' },
        ],
      },
      {
        id: 'g6-2', title: 'Dórico na prática', summary: 'Am7 – D, o som do funk.', minutes: 10, xp: 65,
        steps: [
          { type: 'scale', title: 'Lá dórico (casa 5)', body: 'É a pentatônica de Lá menor + Si e **Fá♯** (a nota característica).', positions: A_DORIAN, root: 'A' },
          { type: 'jam', title: 'Jam: Am7 – D', body: 'Enfatize o Fá♯ quando a base estiver no D. Improvise 2 voltas.', chords: ['Am7', 'Am7', 'D', 'D'], bpm: 92, beatsPerChord: 4, pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', positions: A_DORIAN },
        ],
      },
      {
        id: 'g6-3', title: 'Mixolídio e Frígio', summary: 'Rock e flamenco.', minutes: 10, xp: 65,
        steps: [
          { type: 'text', title: 'Dois climas opostos', body: '**Mixolídio**: maior com 7ª menor. Em Lá: Lá Si Dó♯ Ré Mi Fá♯ **Sol**. Base típica: A – G.\n\n**Frígio**: menor com 2ª menor. Em Mi: Mi **Fá** Sol Lá Si Dó Ré. Base típica: Em – F (o "semitom do mal").' },
          { type: 'jam', title: 'Lá mixolídio sobre A – G', body: 'Dê destaque ao Sol natural.', chords: ['A', 'A', 'G', 'G'], bpm: 96, beatsPerChord: 4, pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', positions: A_MIXO },
          { type: 'jam', title: 'Mi frígio sobre Em – F', body: 'Use a corda 6 solta como pedal e o Fá como tensão.', chords: ['Em', 'Em', 'F', 'Em'], bpm: 84, beatsPerChord: 4, pattern: '↓ ↓ ↓ ↓ ↓ ↓ ↓ ↓', positions: E_PHRYG },
        ],
      },
    ],
  },
  {
    id: 'g-m7', index: 7, title: 'Técnicas avançadas',
    goal: 'Economy picking, sweep picking, tapping e legato.',
    lessons: [
      {
        id: 'g7-1', title: 'Economy picking', summary: 'Menos movimento, mais velocidade.', minutes: 9, xp: 65,
        steps: [
          { type: 'text', title: 'A regra', body: 'Palhetada alternada, **exceto** ao trocar de corda na mesma direção do movimento: aí a palheta continua o movimento e "cai" na próxima corda. Com 3 notas por corda subindo: ↓ ↑ ↓ | ↓ ↑ ↓ | ↓ ↑ ↓.' },
          { type: 'practice', title: 'Lá menor, 3 notas por corda', body: 'Siga as setas da tablatura.', notes: tab('6/5:0.5:D 6/7:0.5:U 6/8:0.5:D 5/5:0.5:D 5/7:0.5:U 5/8:0.5:D 4/5:0.5:D 4/7:0.5:U 4/9:0.5:D 3/5:0.5:D 3/7:0.5:U 3/9:0.5:D 3/9:2:D'), bpm: 80, meter: '4/4' },
        ],
      },
      {
        id: 'g7-2', title: 'Sweep picking', summary: 'Arpejos varridos.', minutes: 10, xp: 70,
        steps: [
          { type: 'text', title: 'Uma varrida, várias cordas', body: 'A palheta **atravessa** as cordas num único movimento (como um rasgueado em câmera lenta), enquanto a mão esquerda **solta cada nota** logo depois de tocá-la, para não virar acorde. Comece com 3 cordas, muito devagar.' },
          { type: 'practice', title: 'Lá menor em 3 cordas', body: '↓↓↓ subindo, ↑↑ descendo.', notes: tab('3/14:0.5:D 2/13:0.5:D 1/12:0.5:D 2/13:0.5:U 3/14:0.5:U 2/13:0.5:D 1/12:1:D'), bpm: 60, meter: '4/4' },
          { type: 'practice', title: 'Lá menor em 5 cordas', body: 'Fundamental na corda 5, casa 12.', notes: tab('5/12:0.5:D 4/14:0.5:D 3/14:0.5:D 2/13:0.5:D 1/12:0.5:D 1/17:0.5:U 1/12:0.5:U 2/13:0.5:U 3/14:0.5:U 4/14:0.5:U 5/12:1:D'), bpm: 60, meter: '4/4' },
        ],
      },
      {
        id: 'g7-3', title: 'Tapping', summary: 'A mão direita no braço.', minutes: 8, xp: 65,
        steps: [
          { type: 'text', title: 'Como fazer', body: 'Com o indicador ou médio da mão direita, **bata** na casa 12 (T), puxe para baixo como um pull-off até a casa 5 (dedo 1 da mão esquerda) e faça hammer-on na casa 8. Abafe as outras cordas com a palma.' },
          { type: 'practice', title: 'Arpejo de Lá menor em tapping', body: '12 (T) – 5 (p) – 8 (h), repetindo.', notes: tab('1/12:0.5:D:t 1/5:0.5:p 1/8:0.5:h 1/12:0.5:t 1/5:0.5:p 1/8:0.5:h 1/12:0.5:t 1/5:0.5:p 1/8:0.5:h 1/12:0.5:t 1/5:0.5:p 1/8:0.5:h 1/12:2:t'), bpm: 70, meter: '4/4' },
        ],
      },
      {
        id: 'g7-4', title: 'Legato', summary: 'Frases fluidas só com a mão esquerda.', minutes: 8, xp: 65,
        steps: [
          { type: 'text', title: 'Volume igual', body: 'No legato, só a primeira nota de cada corda é palhetada. O desafio é deixar as notas ligadas **com o mesmo volume** da palhetada: dedos firmes, hammer-ons decididos e pull-offs que "beliscam".' },
          { type: 'practice', title: '3 notas por corda em legato', body: 'Subindo com hammer-ons, descendo com pull-offs.', notes: tab('3/5:0.5:D 3/7:0.5:h 3/9:0.5:h 2/5:0.5:D 2/7:0.5:h 2/8:0.5:h 1/5:0.5:D 1/7:0.5:h 1/8:0.5:h 1/7:0.5:p 1/5:0.5:p 2/8:0.5:D 2/7:0.5:p 2/5:0.5:p 3/9:2:D'), bpm: 72, meter: '4/4' },
        ],
      },
    ],
  },
  {
    id: 'g-m8', index: 8, title: 'Harmonia e improviso',
    goal: 'Campo harmônico, CAGED, inversões e improviso sobre progressões.',
    lessons: [
      {
        id: 'g8-1', title: 'Harmonia funcional', summary: 'Por que os acordes combinam.', minutes: 9, xp: 65,
        steps: [
          { type: 'text', title: 'O campo harmônico de Dó', body: 'Montando acordes sobre cada nota de Dó maior: **I C – ii Dm – iii Em – IV F – V G – vi Am – vii° B°**.\n\nCada um tem uma **função**: **Tônica** (I, iii, vi) = repouso. **Subdominante** (ii, IV) = afastamento. **Dominante** (V, vii°) = tensão que pede para voltar à tônica.' },
          { type: 'chords', title: 'Os 7 acordes', body: 'Toque em cada um e sinta a função.', chords: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'] },
          { type: 'strum', title: 'ii – V – I', body: 'A cadência mais importante do jazz e do pop.', chords: ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', bpm: 76 },
          { type: 'quiz', q: 'Em Dó maior, qual acorde tem função de dominante?', options: ['F', 'Am', 'G', 'Dm'], answer: 2, explain: 'G é o V grau: cria tensão que resolve em C.' },
        ],
      },
      {
        id: 'g8-2', title: 'Sistema CAGED', summary: 'O mesmo acorde em 5 lugares.', minutes: 9, xp: 65,
        steps: [
          { type: 'text', title: 'C-A-G-E-D', body: 'Todo acorde maior pode ser tocado com os 5 desenhos abertos **C, A, G, E e D**, deslocados pelo braço. Para Dó: forma C (aberta), forma A (casa 3), forma G (casa 5), forma E (casa 8) e forma D (casa 10). Cada forma "encosta" na seguinte — e cada uma tem uma pentatônica ao redor.' },
          { type: 'chords', title: 'Dó maior em 5 formas', body: 'Toque para comparar: mesmo acorde, timbres diferentes.', chords: ['C-C', 'C-A', 'C-G', 'C-E', 'C-D'] },
        ],
      },
      {
        id: 'g8-3', title: 'Inversões de tríades', summary: 'Mudando a nota do baixo.', minutes: 8, xp: 60,
        steps: [
          { type: 'text', title: 'Três jeitos de empilhar', body: 'Uma tríade tem 3 notas (Dó maior: Dó-Mi-Sol). **Fundamental**: Dó embaixo. **1ª inversão**: Mi embaixo (C/E). **2ª inversão**: Sol embaixo (C/G). Nas cordas 3-2-1 elas sobem pelo braço e são ótimas para "comping" e linhas de baixo.' },
          { type: 'chords', title: 'Dó maior nas cordas 3-2-1', body: 'Do grave ao agudo pelo braço.', chords: ['C-t0', 'C-t1', 'C-t2'] },
        ],
      },
      {
        id: 'g8-4', title: 'Improvisando sobre progressões', summary: 'Pentatônica e escala maior em ação.', minutes: 12, xp: 80,
        steps: [
          { type: 'text', title: 'Mire as notas do acorde', body: 'Improvisar bem é escolher notas que **combinam com o acorde da vez**. Nos tempos fortes, prefira notas do acorde (as terças são as mais "falantes"). Nos tempos fracos, passe pelas outras notas da escala.' },
          { type: 'jam', title: 'Am – F – C – G (pentatônica)', body: 'Desenho 1 de Lá menor. Termine frases no Lá ou no Dó.', chords: ['Am', 'F', 'C', 'G'], bpm: 84, beatsPerChord: 4, pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', positions: PENTA.s1 },
          { type: 'jam', title: 'ii – V – I em Dó (escala maior)', body: 'Sobre Dm7 mire Fá; sobre G7, Si; sobre C7M, Mi.', chords: ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], bpm: 80, beatsPerChord: 4, pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', positions: C_MAJOR },
        ],
      },
    ],
  },
];
