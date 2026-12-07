import type { Phase, SeqNote } from './types';
import { GUITAR_STRINGS, midiToSci } from '../music/theory';

/** "corda/casa[:dur[:D|U]]" → nota. Ex.: "1/3:0.5:D" = corda 1, casa 3, colcheia, palhetada ↓ */
const tab = (s: string, d = 1): SeqNote[] =>
  s.trim().split(/\s+/).map((t) => {
    const [pos, dur, b] = t.split(':');
    const [str, fret] = pos.split('/').map(Number);
    const midi = GUITAR_STRINGS.find((g) => g.num === str)!.midi + fret;
    const x: SeqNote = { n: midiToSci(midi), d: dur ? parseFloat(dur) : d, gs: str, fr: fret };
    if (b === 'D' || b === 'U') x.b = b;
    return x;
  });

export const GUITAR_PHASES: Phase[] = [
  {
    id: 'iniciante',
    title: 'Iniciante',
    modules: [
      {
        id: 'g-m0', index: 0, title: 'Conhecendo a guitarra',
        goal: 'Conhecer as peças, sentar/ficar em pé corretamente e segurar a palheta.',
        lessons: [
          {
            id: 'g0-1', title: 'Anatomia da guitarra', summary: 'Corpo, braço, trastes e captadores.', minutes: 5, xp: 20,
            steps: [
              { type: 'text', title: 'Do corpo à cabeça', body: 'No **corpo** ficam a ponte (onde as cordas se prendem), os [[captador|captadores]], os botões de volume/tonalidade e a chave seletora. O **braço** tem [[traste|trastes]] de metal que dividem as [[casa|casas]], com marcações nas casas 3, 5, 7, 9 e 12. Na **cabeça**, as tarraxas afinam as cordas, que passam pelo [[pestanaNut|nut]].' },
              { type: 'text', title: 'Numeração das cordas', body: 'As cordas são numeradas de baixo para cima quando você olha a guitarra no colo: **corda 1 = Mi agudo** (a mais fina) até **corda 6 = Mi grave** (a mais grossa).', tip: 'Na tablatura a linha de cima é a corda 1 — exatamente o contrário do que você vê olhando para baixo.' },
              { type: 'quiz', q: 'Qual é a corda 6?', options: ['Mi agudo (a mais fina)', 'Mi grave (a mais grossa)', 'Lá', 'Sol'], answer: 1, explain: 'A corda 6 é a mais grossa, o Mi grave (E2).' },
              { type: 'quiz', q: 'Onde pressionar a corda para um som limpo?', options: ['Em cima do traste', 'No meio exato da casa', 'Logo atrás do traste', 'Em qualquer lugar'], answer: 2, explain: 'Logo atrás do traste você precisa de menos força e evita o trastejamento.' },
            ],
          },
          {
            id: 'g0-2', title: 'Postura sentado e em pé', summary: 'Conforto para tocar por horas.', minutes: 5, xp: 20,
            steps: [
              { type: 'text', title: 'Sentado', body: 'Cadeira sem braços, coluna ereta. Apoie a curva da guitarra na perna direita (ou na esquerda, na posição clássica, com um apoio de pé). O braço da guitarra aponta levemente para cima. O antebraço direito descansa na borda do corpo.' },
              { type: 'text', title: 'Em pé', body: 'Use correia. A guitarra deve ficar na **mesma altura** de quando você toca sentado: assim os pulsos não dobram demais. Correia muito longa parece estilosa, mas força o pulso esquerdo.' },
              { type: 'check', title: 'Checklist de postura', items: ['Ombros soltos', 'Pulso esquerdo sem dobrar exageradamente', 'Polegar esquerdo atrás do braço (ou por cima, em acordes)', 'Consigo ver as casas sem me curvar muito', 'Guitarra não escorrega quando solto a mão esquerda'] },
            ],
          },
          {
            id: 'g0-3', title: 'Pega da palheta', summary: 'Firme, mas sem travar.', minutes: 5, xp: 25,
            steps: [
              { type: 'text', title: 'Como segurar', body: 'Dobre o indicador. Coloque a [[palheta]] na lateral da última falange, com a ponta perpendicular ao dedo. Cubra com o polegar reto. Deixe só **2 a 3 mm** de ponta para fora.', tip: 'Comece com palheta média (0,6–0,8 mm): versátil para base e solo.' },
              { type: 'check', title: 'Checklist', items: ['Ponta pequena para fora', 'Polegar reto sobre a palheta', 'Pulso solto (o movimento vem do pulso, não do braço todo)', 'Os outros dedos relaxados'] },
              { type: 'quiz', q: 'Quanto da palheta deve ficar para fora?', options: ['Metade', 'Uns 2–3 mm', 'Nada', '1 cm'], answer: 1, explain: 'Pouca ponta = mais controle e precisão.' },
            ],
          },
        ],
      },
      {
        id: 'g-m1', index: 1, title: 'Afinação, tablatura e dedos',
        goal: 'Afinar, ler tablatura básica e treinar independência dos dedos.',
        lessons: [
          {
            id: 'g1-1', title: 'Afinação padrão', summary: 'E2 A2 D3 G3 B3 E4.', minutes: 6, xp: 30,
            steps: [
              { type: 'listen', title: 'As 6 cordas soltas', body: 'Da 6 à 1: Mi, Lá, Ré, Sol, Si, Mi.', notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'], gap: 1 },
              { type: 'text', title: 'Como afinar', body: 'Toque uma corda solta e observe o afinador. Abaixo (–): aperte a tarraxa. Acima (+): solte. **Dica de ouro:** se passar da nota, desça um pouco abaixo e suba de novo até ela — a corda fica mais estável.' },
              { type: 'tuner', title: 'Afine agora', body: 'Afine da corda 6 para a 1. Depois confira todas de novo (a tensão de uma muda as outras).' },
              { type: 'quiz', q: 'Qual a sequência da afinação padrão (6 → 1)?', options: ['E A D G B E', 'E B G D A E', 'G D A E', 'C G D A E'], answer: 0, explain: 'Mi-Lá-Ré-Sol-Si-Mi. Uma frase: "Eu Adoro Dar Gargalhadas Bem Escandalosas".' },
            ],
          },
          {
            id: 'g1-2', title: 'Lendo tablatura', summary: 'Linhas = cordas, números = casas.', minutes: 5, xp: 25,
            steps: [
              { type: 'text', title: 'O básico', body: 'A [[tablatura]] tem 6 linhas. A de **cima** é a corda 1 (Mi agudo); a de baixo, a corda 6. O número diz a casa: 0 = corda solta, 3 = casa 3. Números empilhados soam juntos (acorde); lado a lado, um depois do outro.\n\n```\ne|---0---1---3---|\nB|---------------|\n```\nAcima: Mi solto, Fá (casa 1) e Sol (casa 3) na corda 1.' },
              { type: 'quiz', q: 'Na tablatura, o número 5 na linha de baixo significa…', options: ['Corda 1, casa 5', 'Corda 6, casa 5', 'Dedo 5', 'Tocar 5 vezes'], answer: 1, explain: 'Linha de baixo = corda 6. O número é a casa.' },
              { type: 'fingerboard', title: 'Veja no braço', body: 'Corda 1: solta (Mi), casa 1 (Fá) e casa 3 (Sol).', notes: ['E4', 'F4', 'G4'] },
            ],
          },
          {
            id: 'g1-3', title: 'Exercício 1-2-3-4', summary: 'Um dedo por casa, a "aranha".', minutes: 7, xp: 40,
            steps: [
              { type: 'text', title: 'Regra de um dedo por casa', body: 'Dedo 1 na casa 1, dedo 2 na casa 2, dedo 3 na 3, dedo 4 na 4. Pressione com a ponta, logo atrás do traste. Mantenha os dedos perto das cordas mesmo quando levantados.', tip: 'Devagar e limpo vence rápido e sujo. Velocidade é consequência.' },
              { type: 'practice', title: '1-2-3-4 na corda 1', body: 'Casas 1, 2, 3, 4 na corda Mi agudo, palhetada alternada ↓↑.', notes: tab('1/1 1/2 1/3 1/4 1/4 1/3 1/2 1/1'), bpm: 60, meter: '4/4' },
              { type: 'practice', title: '1-2-3-4 nas cordas 1 e 2', body: 'Agora desça para a corda 2 (Si) com o mesmo desenho.', notes: tab('1/1 1/2 1/3 1/4 2/1 2/2 2/3 2/4 2/4 2/3 2/2 2/1 1/1 1/2 1/3 1/4'), bpm: 66, meter: '4/4' },
            ],
          },
          {
            id: 'g1-4', title: 'Palhetada alternada', summary: '↓ ↑ ↓ ↑ sempre.', minutes: 6, xp: 35,
            steps: [
              { type: 'text', title: 'O motor da mão direita', body: 'Na [[palhetadaAlternada|palhetada alternada]], tempo = ↓ e contratempo = ↑. Movimento pequeno, vindo do pulso, como sacudir uma gota d\'água da mão. Mire passar só 2–3 mm além da corda.' },
              { type: 'metronome', title: 'Corda 6 solta em colcheias', body: '↓↑ em cada clique (2 notas por batida), na corda 6, sem acelerar. 70 BPM, 1 minuto.', bpm: 70, meter: '4/4', seconds: 60 },
              { type: 'practice', title: 'Mudando de corda sem perder a alternância', body: '2 notas por corda, cordas 3, 2 e 1 soltas e de volta.', notes: tab('3/0:0.5:D 3/0:0.5:U 2/0:0.5:D 2/0:0.5:U 1/0:0.5:D 1/0:0.5:U 2/0:0.5:D 2/0:0.5:U 3/0:1:D'), bpm: 60, meter: '4/4' },
            ],
          },
        ],
      },
      {
        id: 'g-m2', index: 2, title: 'Acordes abertos e power chords',
        goal: 'Tocar Em, Am, C, D, G, E, trocar no tempo e fazer riffs com power chords.',
        lessons: [
          {
            id: 'g2-1', title: 'Em e Am', summary: 'Os dois acordes mais fáceis.', minutes: 6, xp: 35,
            steps: [
              { type: 'chords', title: 'Os desenhos', body: 'Bolinha = dedo (número dentro), 0 = corda solta, X = não tocar. Em usa só 2 dedos; Am é o mesmo desenho uma corda abaixo + dedo 1.', chords: ['Em', 'Am'] },
              { type: 'text', title: 'Som limpo', body: 'Arqueie os dedos para não encostar nas cordas vizinhas. Toque corda por corda, devagar: se alguma estiver abafada, ajuste o dedo. No Am, não toque a corda 6 (X).' },
              { type: 'strum', title: 'Troca Em ↔ Am', body: '4 batidas ↓ em cada acorde. Troque durante a última batida.', chords: ['Em', 'Am'], pattern: '↓ ↓ ↓ ↓', bpm: 60 },
            ],
          },
          {
            id: 'g2-2', title: 'C, D, G e E', summary: 'Completando os acordes abertos.', minutes: 8, xp: 40,
            steps: [
              { type: 'chords', title: 'Quatro acordes essenciais', body: 'C (Dó) e D (Ré) pedem atenção às cordas com X. G (Sol) usa as 6 cordas. E (Mi) é o Em + dedo 1 na corda 3.', chords: ['C', 'D', 'G', 'E'] },
              { type: 'check', title: 'Teste corda por corda', items: ['C: corda 6 sem tocar, corda 1 soando', 'D: só as 4 cordas de cima', 'G: as 6 cordas soando, mindinho ou dedo 3 na corda 1', 'E: dedo 1 na casa 1 da corda 3'] },
              { type: 'strum', title: 'Progressão G – C – D – G', body: 'Uma progressão clássica de milhares de músicas.', chords: ['G', 'C', 'D', 'G'], pattern: '↓ ↓ ↓ ↓', bpm: 66 },
            ],
          },
          {
            id: 'g2-3', title: 'Batida e trocas no tempo', summary: '↓ ↓↑ ↑↓↑', minutes: 7, xp: 40,
            steps: [
              { type: 'text', title: 'A batida "pop"', body: 'Conte "1 e 2 e 3 e 4 e". A mão direita **nunca para**: desce nos números e sobe nos "e". Algumas vezes ela passa sem tocar. Padrão: **↓ · ↓ ↑ · ↑ ↓ ↑** (o "·" é a mão passando sem tocar).', tip: 'Se a troca de acorde atrasar, solte as cordas soltas no último "e" para ganhar tempo: soa natural.' },
              { type: 'strum', title: 'Em – C – G – D com a batida', body: 'Uma volta por acorde. Ouça o exemplo antes.', chords: ['Em', 'C', 'G', 'D'], pattern: '↓ · ↓ ↑ · ↑ ↓ ↑', bpm: 70 },
            ],
          },
          {
            id: 'g2-4', title: 'Power chords', summary: 'O som do rock.', minutes: 8, xp: 50,
            steps: [
              { type: 'chords', title: 'Desenho móvel', body: 'Dedo 1 na [[fundamental]] (corda 6 ou 5), dedos 3 e 4 duas casas acima nas cordas seguintes. O desenho é igual em qualquer casa! Abafe as outras cordas com a lateral do dedo 1.', chords: ['E5', 'A5', 'G5', 'C5'] },
              { type: 'practice', title: 'Riff de fundamentais', body: 'Primeiro só a nota grave de cada power chord (o app ouve melhor uma nota por vez): Mi solto, Sol (6/3), Lá solto, Dó (5/3).', notes: tab('6/0:1:D 6/0:0.5:D 6/0:0.5:D 6/3:1:D 5/0:1:D 5/0:0.5:D 5/0:0.5:D 5/3:1:D 6/0:2:D'), bpm: 80, meter: '4/4' },
              { type: 'strum', title: 'Agora com os acordes', body: 'Só palhetada ↓, colcheias, com a mão direita abafando de leve perto da ponte (palm mute).', chords: ['E5', 'G5', 'A5', 'C5'], pattern: '↓ ↓ ↓ ↓ ↓ ↓ ↓ ↓', bpm: 90 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'intermediario', title: 'Intermediário', modules: [],
    upcoming: [
      { index: 3, title: 'Pestanas e ritmo', topics: 'Barre chords (formas E e A), batidas sincopadas, abafamento' },
      { index: 4, title: 'Técnicas de expressão', topics: 'Bends, hammer-on, pull-off, slides, vibrato na guitarra' },
      { index: 5, title: 'Pentatônica e tablatura fluente', topics: '5 desenhos da pentatônica, licks, leitura rápida de tablatura' },
    ],
  },
  {
    id: 'avancado', title: 'Avançado', modules: [],
    upcoming: [
      { index: 6, title: 'Modos gregos', topics: 'Jônio a Lócrio, sonoridade de cada modo, aplicação em solos' },
      { index: 7, title: 'Técnicas avançadas', topics: 'Sweep picking, economy picking, tapping, legato' },
      { index: 8, title: 'Harmonia e improviso', topics: 'Improvisação sobre progressões, CAGED, inversões, harmonia funcional' },
    ],
  },
];
