import type { Phase, SeqNote } from './types';

const seq = (s: string, d = 1): SeqNote[] =>
  s.trim().split(/\s+/).map((t) => {
    const [n, dur, b] = t.split(':');
    const x: SeqNote = { n, d: dur ? parseFloat(dur) : d };
    if (b === 'D' || b === 'U') x.b = b;
    return x;
  });

export const VIOLIN_PHASES: Phase[] = [
  {
    id: 'iniciante',
    title: 'Iniciante',
    modules: [
      {
        id: 'v-m0', index: 0, title: 'Conhecendo o violino',
        goal: 'Saber o nome de cada peça, cuidar do instrumento e montar uma postura sem tensão.',
        lessons: [
          {
            id: 'v0-1', title: 'Anatomia do violino e do arco', summary: 'As peças que você vai ouvir o tempo todo.', minutes: 5, xp: 20,
            steps: [
              { type: 'text', title: 'O corpo', body: 'O violino é uma caixa de ressonância. A vibração da corda passa pelo [[cavalete]] para o tampo, e a [[alma]] leva a vibração para o fundo. As cordas vão do [[estandarte]] até as [[cravelhas]], passando por cima do [[espelho]].', tip: 'Segure sempre pelo braço ou pelas bordas, nunca pelo cavalete.' },
              { type: 'text', title: 'As 4 cordas', body: 'Da mais grossa para a mais fina: **Sol (G3)**, **Ré (D4)**, **Lá (A4)** e **Mi (E5)**. Cada corda está a uma quinta da outra. Os [[microafinador|microafinadores]] fazem ajustes finos.' },
              { type: 'text', title: 'O arco', body: 'O arco tem a vara (madeira), a [[crina]], o [[talao|talão]] (onde fica a mão) e a [[ponta]]. O parafuso no talão estica a crina: antes de tocar, aperte até caber um lápis entre a crina e a vara no meio do arco.' },
              { type: 'quiz', q: 'Qual peça transmite a vibração das cordas para o tampo?', options: ['Espelho', 'Cavalete', 'Cravelha', 'Queixeira'], answer: 1, explain: 'O cavalete apoia as cordas e passa a vibração para o corpo do violino.' },
              { type: 'quiz', q: 'Qual a ordem das cordas, da mais grave para a mais aguda?', options: ['Mi, Lá, Ré, Sol', 'Sol, Ré, Lá, Mi', 'Ré, Sol, Mi, Lá', 'Sol, Lá, Ré, Mi'], answer: 1, explain: 'Sol – Ré – Lá – Mi. Uma frase para lembrar: "Sol Ré Lá Mi" soa como "Só Rela Mi".' },
            ],
          },
          {
            id: 'v0-2', title: 'Breu e cuidados', summary: 'Sem breu, sem som. E como guardar o instrumento.', minutes: 4, xp: 20,
            steps: [
              { type: 'text', title: 'Passando o breu', body: 'Estique a crina. Segure o [[breu]] firme e passe a crina por ele de ponta a ponta, 5 a 8 vezes, com movimentos longos. Arco novo precisa de bem mais na primeira vez (até aparecer um pó branco leve).', tip: 'Pouco breu = som fraco e chiado. Breu demais = som áspero e nuvem branca na corda.' },
              { type: 'check', title: 'Rotina de cuidado (marque o que você já faz)', items: ['Estico a crina só antes de tocar', 'Solto a crina ao guardar (a vara não pode ficar curvada ao contrário)', 'Limpo o pó de breu das cordas e do tampo com um pano seco', 'Guardo longe de sol, calor e umidade (nunca no carro)', 'Confiro se o cavalete está reto, sem inclinar para o espelho'] },
              { type: 'quiz', q: 'Ao terminar de estudar, o que fazer com a crina?', options: ['Deixar esticada para não perder a afinação', 'Soltar a tensão', 'Passar mais breu', 'Molhar com álcool'], answer: 1, explain: 'Soltar a crina protege a curvatura da vara. A afinação do violino não depende do arco.' },
            ],
          },
          {
            id: 'v0-3', title: 'Espaleira e postura sem tensão', summary: 'O violino apoiado, não apertado.', minutes: 6, xp: 25,
            steps: [
              { type: 'text', title: 'A ideia central', body: 'O violino fica **apoiado** entre a clavícula e a mandíbula, com a [[espaleira]] preenchendo o espaço do ombro. O peso da cabeça é suficiente: não aperte o queixo e não levante o ombro.' },
              { type: 'text', title: 'Passo a passo', body: '1) Em pé, pés afastados na largura dos ombros, peso distribuído.\n2) Segure o violino pela lateral com a mão direita e leve-o ao ombro esquerdo, apontando ~45° para a esquerda.\n3) Deixe a mandíbula repousar na [[queixeira]].\n4) O violino fica quase paralelo ao chão, com a voluta um pouco mais alta.\n5) Respire e solte os ombros.' },
              { type: 'check', title: 'Checagem de tensão (faça na frente do espelho)', items: ['Ombros baixos e soltos', 'Consigo girar a cabeça levemente sem o violino cair', 'Não estou prendendo a respiração', 'Joelhos destravados', 'Violino apontando para a esquerda, não para a frente'] },
              { type: 'metronome', title: 'Exercício: 30 segundos de apoio', body: 'Segure o violino só com o queixo/ombro e balance os braços soltos ao lado do corpo por 30 s. Se doer ou cair, ajuste a altura da espaleira.', bpm: 60, meter: '4/4', seconds: 30 },
            ],
          },
          {
            id: 'v0-4', title: 'A pega do arco', summary: 'Mão redonda, polegar dobrado, mindinho curvo.', minutes: 6, xp: 25,
            steps: [
              { type: 'text', title: 'Comece com um lápis', body: 'Antes do arco, pratique com um lápis: polegar **dobrado** tocando o lápis na frente do dedo médio; indicador apoiado na 2ª articulação; anelar e médio caídos naturalmente; mindinho **curvado** apoiado em cima, na pontinha.' },
              { type: 'text', title: 'Passando para o arco', body: 'A ponta do polegar fica no canto entre o [[talao|talão]] e a vara. O dedo médio fica oposto ao polegar. A mão parece estar segurando uma bola pequena. O peso vem do braço, transferido pelo indicador — não de apertar.', tip: 'Se o polegar estiver esticado e duro, a mão inteira trava. Dobra sempre!' },
              { type: 'check', title: 'Checklist da pega', items: ['Polegar dobrado (não esticado)', 'Mindinho curvo, em cima da vara', 'Dedos relaxados, sem dedos brancos de força', 'Pulso solto, sem ficar caído', 'Consigo fazer "aranhas" (mexer os dedos) segurando o arco'] },
              { type: 'quiz', q: 'De onde vem o peso do arco na corda?', options: ['De apertar o polegar', 'Do peso do braço, pelo indicador', 'Do mindinho empurrando', 'Do pulso duro'], answer: 1, explain: 'O braço relaxado "pesa" sobre o arco através do indicador. Apertar só cria tensão e som estrangulado.' },
            ],
          },
        ],
      },
      {
        id: 'v-m1', index: 1, title: 'Afinação e cordas soltas',
        goal: 'Afinar sozinho e tirar um som cheio e reto nas 4 cordas soltas.',
        lessons: [
          {
            id: 'v1-1', title: 'Afinando: Sol, Ré, Lá, Mi', summary: 'Use o afinador e os microafinadores.', minutes: 6, xp: 30,
            steps: [
              { type: 'listen', title: 'Ouça as 4 cordas', body: 'Ouça a referência de cada corda solta. Tente cantar junto.', notes: ['G3', 'D4', 'A4', 'E5'], gap: 1.4 },
              { type: 'text', title: 'Como afinar', body: 'Comece pelo **Lá** (A4 = 440 [[hz|Hz]]). Toque a corda (pizzicato ou com o arco) e olhe o afinador. Ponteiro à esquerda (–) = nota baixa: gire o [[microafinador]] para a direita. À direita (+) = nota alta: gire para a esquerda. Afinado = entre –5 e +5 [[cents]].', tip: 'Cravelha só para ajustes grandes, sempre empurrando-a para dentro enquanto gira, devagar.' },
              { type: 'tuner', title: 'Afine agora', body: 'Toque cada corda solta. O visor fica verde quando estiver afinada.' },
              { type: 'quiz', q: 'O afinador mostra "Lá –18". O que fazer?', options: ['Afrouxar a corda', 'Apertar um pouco a corda', 'Nada, está bom', 'Trocar de corda'], answer: 1, explain: 'Negativo = abaixo da nota. Apertar a corda sobe a afinação.' },
            ],
          },
          {
            id: 'v1-2', title: 'Arcada reta', summary: 'O arco andando em um trilho paralelo ao cavalete.', minutes: 7, xp: 30,
            steps: [
              { type: 'text', title: 'O trilho invisível', body: 'O arco deve ficar **paralelo ao cavalete**, no [[pontoContato|ponto de contato]] entre o fim do espelho e o cavalete. Para isso o cotovelo abre e o antebraço se estende no [[puxar|arco ↓]]; no [[empurrar|arco ↑]] o antebraço volta e o cotovelo fecha.', tip: 'Treine na frente de um espelho: a crina precisa formar uma cruz com a corda.' },
              { type: 'text', title: 'Distribuição do arco', body: 'Use o arco inteiro: 4 tempos para descer do talão à ponta, 4 tempos para subir. Velocidade constante = som constante. O peso diminui naturalmente na ponta: compense com um pouco de pressão do indicador.' },
              { type: 'metronome', title: 'Prática: arcos longos na corda Lá', body: '4 tempos ↓ + 4 tempos ↑, sem parar, a 60 BPM. Ouça: o som não pode chiar nem "sumir" no meio.', bpm: 60, meter: '4/4', seconds: 60 },
            ],
          },
          {
            id: 'v1-3', title: 'Cordas soltas com o microfone', summary: 'O app ouve e confere cada nota.', minutes: 6, xp: 40,
            steps: [
              { type: 'text', title: 'Como funciona', body: 'Ative o microfone. O app mostra qual nota e qual arcada vem a seguir e só avança quando ouvir a nota certa (modo **Siga**). Toque cada nota até ouvir o sinal verde.', tip: 'Celular a 50 cm–1 m, de preferência em uma estante, com o microfone voltado para o violino.' },
              { type: 'practice', title: 'Lá e Ré soltas', body: '4× Lá, 4× Ré, alternando ↓ ↑.', notes: seq('A4 A4 A4 A4 D4 D4 D4 D4'), bpm: 60, meter: '4/4' },
              { type: 'practice', title: 'As 4 cordas', body: 'Sol, Ré, Lá, Mi e volta. Prepare a altura do cotovelo antes de cada nova corda.', notes: seq('G3:2 G3:2 D4:2 D4:2 A4:2 A4:2 E5:2 E5:2 A4:2 A4:2 D4:2 D4:2 G3:4'), bpm: 72, meter: '4/4' },
            ],
          },
          {
            id: 'v1-4', title: 'Mudança de corda limpa', summary: 'Quatro planos de cotovelo.', minutes: 6, xp: 40,
            steps: [
              { type: 'text', title: 'Os 4 planos', body: 'Cada corda tem um "plano" de altura do braço direito: Sol = cotovelo mais alto, Mi = cotovelo mais baixo. A troca acontece **antes** da nota nova, durante a pausa mínima entre as arcadas. Mova o braço todo, não só a mão.' },
              { type: 'practice', title: 'Lá ↔ Mi', body: 'Duas notas em cada corda. Troque o plano já no fim da segunda nota.', notes: seq('A4 A4 E5 E5 A4 A4 E5 E5 A4 A4 D4 D4 A4:2 A4:2'), bpm: 72, meter: '4/4' },
              { type: 'practice', title: 'Cruzando as cordas', body: 'Uma nota por corda: o movimento fica circular e contínuo.', notes: seq('G3 D4 A4 E5 A4 D4 G3 D4 A4 E5 A4 D4 G3:4'), bpm: 66, meter: '4/4' },
            ],
          },
        ],
      },
      {
        id: 'v-m2', index: 2, title: 'Mão esquerda e fitas virtuais',
        goal: 'Posicionar a mão esquerda e tocar os dedos 1, 2, 3 e 4 afinados.',
        lessons: [
          {
            id: 'v2-1', title: 'Forma da mão esquerda', summary: 'Pulso reto, dedos redondos.', minutes: 5, xp: 25,
            steps: [
              { type: 'text', title: 'A moldura', body: 'Polegar solto, na lateral do braço, mais ou menos em frente ao 1º ou 2º dedo. Pulso **reto** (nem dobrado para dentro, nem apoiado no corpo do violino). A base do indicador encosta de leve no braço. Os dedos ficam curvados como se segurassem uma laranja e tocam com a **ponta**.', tip: 'Unhas curtas! Unha comprida impede a ponta do dedo de chegar na corda.' },
              { type: 'check', title: 'Checagem', items: ['Pulso reto', 'Polegar sem apertar', 'Palma longe do braço do violino (cabe um ovo)', 'Dedos curvados tocando com a ponta', 'Cotovelo esquerdo por baixo do violino'] },
              { type: 'fingerboard', title: 'As fitas virtuais na 1ª posição', body: 'As [[fitas]] marcam: 1º dedo (um [[tom]] acima da corda solta), 2º alto, 3º e 4º. A posição do 2º dedo muda: "baixo" (colado no 1º) ou "alto" (colado no 3º).', notes: ['A4', 'B4', 'C#5', 'D5', 'E5'] },
            ],
          },
          {
            id: 'v2-2', title: 'Dedos 1-2-3 na corda Lá', summary: 'Lá, Si, Dó#, Ré.', minutes: 7, xp: 40,
            steps: [
              { type: 'listen', title: 'Ouça o padrão', notes: ['A4', 'B4', 'C#5', 'D5', 'C#5', 'B4', 'A4'], gap: 0.6 },
              { type: 'text', title: 'Padrão "tom – tom – semitom"', body: 'Na corda Lá: 1º dedo = **Si**, 2º alto = **Dó#**, 3º = **Ré**. Entre 2 e 3 os dedos se encostam (é um [[semitom]]). Ao subir, **deixe os dedos anteriores na corda**: isso dá estabilidade e afinação.' },
              { type: 'practice', title: 'Subindo e descendo', body: 'Cada nota com um arco. O app só avança quando a nota estiver afinada (±35 cents).', notes: seq('A4 B4 C#5 D5 D5 C#5 B4 A4'), bpm: 60, meter: '4/4' },
              { type: 'practice', title: 'Mesmo padrão na corda Mi', body: 'Mi, Fá#, Sol#, Lá: a mão é igual, só muda o plano do arco.', notes: seq('E5 F#5 G#5 A5 A5 G#5 F#5 E5'), bpm: 60, meter: '4/4' },
            ],
          },
          {
            id: 'v2-3', title: 'Escala de Ré maior (1 oitava)', summary: 'Sua primeira escala completa.', minutes: 8, xp: 45,
            steps: [
              { type: 'fingerboard', title: 'Mapa da escala', body: 'Corda Ré: Ré, Mi (1), Fá# (2 alto), Sol (3). Depois corda Lá: Lá (solta), Si (1), Dó# (2 alto), Ré (3).', notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'] },
              { type: 'listen', title: 'Ouça a escala', notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'], gap: 0.55 },
              { type: 'practice', title: 'Escala com o microfone', body: 'Suba e desça. Atenção ao Fá# e ao Dó#: 2º dedo ALTO, colado no 3º.', notes: seq('D4 E4 F#4 G4 A4 B4 C#5 D5 D5 C#5 B4 A4 G4 F#4 E4 D4:2'), bpm: 66, meter: '4/4' },
            ],
          },
          {
            id: 'v2-4', title: 'O 4º dedo e a primeira melodia', summary: 'Brilha, Brilha Estrelinha.', minutes: 8, xp: 50,
            steps: [
              { type: 'text', title: 'O mindinho', body: 'O 4º dedo na corda Lá toca **Mi**, a mesma nota da corda Mi solta. Compare as duas: devem soar idênticas. Mantenha o mindinho curvado e a mão girada levemente para ele alcançar sem esticar.', tip: 'No começo, coloque os dedos 1-2-3 junto: eles ajudam a "sustentar" o 4º.' },
              { type: 'practice', title: '4º dedo × corda Mi solta', body: 'Alterne Mi com o 4º dedo (corda Lá) e Mi solto. O som tem que bater igual.', notes: [{ n: 'E5', d: 2, vs: 2 }, { n: 'E5', d: 2, vs: 3 }, { n: 'E5', d: 2, vs: 2 }, { n: 'E5', d: 2, vs: 3 }], bpm: 60, meter: '4/4' },
              { type: 'listen', title: 'Ouça a melodia', notes: ['A4', 'A4', 'E5', 'E5', 'F#5', 'F#5', 'E5'], gap: 0.5 },
              { type: 'practice', title: 'Brilha, Brilha Estrelinha (Lá maior)', body: 'Melodia tradicional (domínio público). Corda Lá e corda Mi.', notes: seq('A4 A4 E5 E5 F#5 F#5 E5:2 D5 D5 C#5 C#5 B4 B4 A4:2 E5 E5 D5 D5 C#5 C#5 B4:2 E5 E5 D5 D5 C#5 C#5 B4:2 A4 A4 E5 E5 F#5 F#5 E5:2 D5 D5 C#5 C#5 B4 B4 A4:2'), bpm: 84, meter: '4/4' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'intermediario', title: 'Intermediário', modules: [],
    upcoming: [
      { index: 3, title: 'Leitura de partitura', topics: 'Pauta, clave de sol, figuras rítmicas, armaduras, leitura à primeira vista' },
      { index: 4, title: 'Golpes de arco e escalas', topics: 'Ligaduras, staccato, detaché, escalas maiores/menores em 1 e 2 oitavas, mudança de corda limpa' },
      { index: 5, title: '3ª posição e vibrato', topics: 'Introdução à 3ª posição, mudanças guiadas, fundamentos do vibrato (pulso e braço)' },
    ],
  },
  {
    id: 'avancado', title: 'Avançado', modules: [],
    upcoming: [
      { index: 6, title: 'Mudanças de posição', topics: '1ª, 3ª e 5ª posições, mudanças com nota-guia, glissando expressivo' },
      { index: 7, title: 'Arco virtuoso', topics: 'Spiccato, golpes rápidos, cordas duplas (double stops), acordes' },
      { index: 8, title: 'Expressão', topics: 'Arpejos em 3 oitavas, vibrato expressivo, dinâmica avançada, fraseado' },
    ],
  },
];
