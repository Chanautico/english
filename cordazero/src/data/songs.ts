// Repertório Anime & Épico (violino). Trechos-tema CURTOS em arranjo simplificado para estudo.
// Durações em semínimas (colcheia = 0.5, semínima pontuada = 1.5). Formato das notas: ver music/tokens.ts.
// "approx: true" = melodia escrita de memória, sem conferência com partitura: o app avisa o aluno
// para conferir de ouvido e corrigir no editor, se preciso.
import type { SeqNote, Song } from './types';
import type { Meter } from '../audio/metronome';
import { seq } from '../music/tokens';

const BAR: Record<Meter, number> = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 3 };

/** Divide a música em seções a partir de quantos compassos cada uma tem. */
function sectionsByBars(notes: SeqNote[], meter: Meter, pickup: number, defs: [string, number][]) {
  const starts: number[] = []; // índice da 1ª nota de cada compasso (compasso 0 = anacruse)
  let beats = 0;
  let nextBar = pickup;
  notes.forEach((n, i) => {
    if (beats >= nextBar - 1e-6) { starts.push(i); nextBar += BAR[meter]; }
    beats += n.d;
  });
  const out: { name: string; start: number; end: number }[] = [];
  let bar = 0; // starts[0] = 1º compasso completo (a anacruse entra na 1ª seção)
  defs.forEach(([name, count], k) => {
    const start = k === 0 ? 0 : starts[bar] ?? notes.length;
    bar += count;
    const end = k === defs.length - 1 ? notes.length : starts[bar] ?? notes.length;
    out.push({ name, start, end });
  });
  return out;
}

// ---------- Binks' Sake (One Piece) — Mi♭ maior, 4/4 ----------
// Transcrita da partitura de violino enviada pelo aluno. Introdução com ritornelo já repetida.
// Colcheia pontuada + semicolcheia ligadas na mesma arcada (~). Tercina = 3 notas de 1/3 de tempo.
const T = 1 / 3;
const binksIntro = `
  G4:${T}:D Bb4:${T} Bb4:${T} Bb4:2:tr=C5 C5:0.75 ~Bb4:0.25
  G4:1:D Bb4:2:tr=C5 r:1
  G4:${T}:D Bb4:${T} Bb4:${T} Bb4:2:tr=C5 C5:0.75 ~Bb4:0.25
  G4:1:D Eb4:2:tr=F4 r:1`;
// Parte A: compassos 5–8 e 9–12 (os de cima repetidos com final diferente)
const binksA = `
  Bb4:0.75:D ~G4:0.25 F4:0.75 ~Eb4:0.25 C4:0.75 ~D4:0.25 Eb4:1
  Bb4:0.75:D ~G4:0.25 F4:0.75 ~Eb4:0.25 C4:0.75 ~Eb4:0.25 Bb3:1
  C4:0.75:D ~Eb4:0.25 Bb3:1 C4:0.75 ~D4:0.25 Eb4:0.75 ~Ab4:0.25`;
const binks = seq(`
  ${binksIntro} ${binksIntro}
  ${binksA}
  G4:0.75:D G4:0.25 F4:0.75 ~Eb4:0.25 F4:2:tr=G4
  ${binksA}
  G4:0.75:D ~Eb4:0.25 F4:0.75 F4:0.25 ~Eb4:2:tr=F4
  Bb5:0.75:D ~G5:0.25 F5:0.75 ~Eb5:0.25 C5:0.75 ~D5:0.25 Eb5:1
  Bb5:0.75:D ~G5:0.25 F5:0.75 ~Eb5:0.25 C5:0.75 ~D5:0.25 Bb4:1
  C5:0.75:D ~Eb5:0.25 Bb4:1 C5:0.75 ~D5:0.25 Eb5:0.75 ~Ab5:0.25
  G5:0.75:D G5:0.25 F5:0.75 ~Eb5:0.25 F5:2:tr=G5
  Bb5:0.75:D ~G5:0.25 F5:0.75 ~Eb5:0.25 C5:0.75 ~D5:0.25 Eb5:1
  Bb5:0.75:D ~G5:0.25 F5:0.75 ~Eb5:0.25 C5:0.75 ~Eb5:0.25 Bb4:1
  C5:0.75:D ~Eb5:0.25 Bb4:1 C5:0.75 ~D5:0.25 Eb5:0.75 ~Ab5:0.25
  G5:0.75:D ~Eb5:0.25 F5:0.75 F5:0.25 ~Eb5:2:tr=F5
`);

// ---------- He's a Pirate (Piratas do Caribe) — Ré menor, 6/8 ----------
const pirate = seq(`
  A3:0.5:U C4:0.5:U
  D4:1:D! D4:0.5:U D4:1:D E4:0.5:U
  F4:1:D! F4:0.5:U F4:1:D G4:0.5:U
  E4:1:D! E4:0.5:U D4:1:D C4:0.5:U
  C4:0.5:D D4:1:U! r:0.5 A3:0.5:U C4:0.5:U
  D4:1:D! D4:0.5:U D4:1:D E4:0.5:U
  F4:1:D! F4:0.5:U F4:1:D G4:0.5:U
  E4:1:D! E4:0.5:U D4:1:D C4:0.5:U
  D4:1.5:D! r:0.5 A3:0.5:U C4:0.5:U
  D4:1:D! D4:0.5:U D4:1:D F4:0.5:U
  G4:1:D! G4:0.5:U G4:1:D A4:0.5:U
  Bb4:1:D! Bb4:0.5:U A4:1:D G4:0.5:U
  A4:0.5:D D4:1:U! r:0.5 D4:0.5:U E4:0.5:U
  F4:1:D! F4:0.5:U G4:1:D A4:0.5:U
  D4:1:D! r:0.5 D4:0.5:U F4:0.5:D E4:0.5:U
  E4:1:D! F4:0.5:U D4:1:D E4:0.5:U
  D4:3:D!
`);

// ---------- Sadness and Sorrow (Naruto) — Ré maior, 4/4 lento ----------
const sadness = seq(`
  A4:1:U
  D5:1.5:D ~E5:0.5 F#5:1:U A5:1:D
  G5:1.5:U ~F#5:0.5 E5:2:D
  D5:1.5:U ~E5:0.5 F#5:1:D E5:1:U
  D5:1:D B4:1:U A4:1:D A4:1:U
  D5:1.5:D ~E5:0.5 F#5:1:U A5:1:D
  B5:1.5:U ~A5:0.5 F#5:2:D
  G5:1:U F#5:1:D E5:1:U D5:1:D
  E5:3:U r:1
  F#5:1.5:D ~E5:0.5 D5:1:U B4:1:D
  A4:1.5:U ~B4:0.5 D5:2:D
  B4:1:U A4:1:D F#4:1:U E4:1:D
  D4:4:U
`);

// ---------- Departure! (Hunter x Hunter) — Sol maior, 4/4 animado ----------
const departure = seq(`
  D5:0.5 E5:0.5
  G5:1! F#5:0.5 E5:0.5 D5:1 B4:0.5 D5:0.5
  E5:1! D5:0.5 B4:0.5 A4:1 G4:0.5 A4:0.5
  B4:1! D5:1 G5:1 F#5:0.5 E5:0.5
  F#5:3! D5:0.5 E5:0.5
  G5:1! F#5:0.5 E5:0.5 D5:1 B4:0.5 D5:0.5
  E5:1! G5:0.5 A5:0.5 B5:1 A5:0.5 G5:0.5
  A5:1! G5:0.5 F#5:0.5 E5:1 F#5:0.5 D5:0.5
  G5:3! r:1
  G4:0.5 D5:0.5 B4:0.5 D5:0.5 A4:0.5 E5:0.5 C5:0.5 E5:0.5
  B4:0.5 G5:0.5 D5:0.5 G5:0.5 C5:0.5 A5:0.5 E5:0.5 A5:0.5
  D5:0.5 B5:0.5 G5:0.5 B5:0.5 A5:0.5 F#5:0.5 D5:0.5 F#5:0.5
  G5:4!
`);

// ---------- Kingdom of Predators (Hunter x Hunter) — Ré menor, 4/4 dramático ----------
const kingdom = seq(`
  D5:2:D A4:1:U D5:1:D
  F5:3:U! ~E5:1
  D5:1:D C5:1:U A4:2:D
  Bb4:4:U
  A4:2:D Bb4:1:U C5:1:D
  D5:1.5:U ~E5:0.5 F5:2:D
  G5:1:U@2.4.3 A5:1:D@3.1.3 Bb5:1:U@3.2.3 A5:1:D@3.1.3
  A5:4:U!@3.1.3
  F5:1:D E5:1:U D5:1:D C#5:1:U
  D5:4:D!
`);

// ---------- Guren no Yumiya (Attack on Titan) — Ré menor, 4/4 marcial ----------
const guren = seq(`
  D5:0.5:D! D5:0.5:U D5:0.5:D C5:0.5:U D5:1:D! r:1
  D5:0.5:D! D5:0.5:U D5:0.5:D C5:0.5:U F5:1:D! r:1
  A4:1:D! D5:1:U! E5:1:D! F5:1:U!
  G5:1.5:D F5:0.5:U E5:1:D D5:1:U
  C5:1:D D5:1:U E5:1:D C5:1:U
  A4:4:D!
  F5:1:U! E5:1:D D5:1:U C5:1:D
  D5:1.5:U E5:0.5:D F5:1:U G5:1:D
  A5:2:U! G5:1:D F5:1:U
  E5:4:D!
  D5:0.25:U E5:0.25:D F5:0.25:U G5:0.25:D A5:1:U! A5:0.5:D G5:0.5:U F5:0.5:D E5:0.5:U
  D5:4:D!
`);

// ---------- Shinzou wo Sasageyo (Attack on Titan) — Ré menor, 4/4 ----------
const shinzou = seq(`
  D5:0.5:D! D5:0.5:U D5:0.5:D C5:0.5:U D5:1:D! r:1
  D5:0.5:D! D5:0.5:U D5:0.5:D C5:0.5:U D5:1:D! r:1
  F5:0.5:D! F5:0.5:U F5:0.5:D E5:0.5:U F5:1:D! r:1
  G5:0.5:D! G5:0.5:U F5:0.5:D E5:0.5:U D5:2:D!
  A4:1:U D5:1:D F5:1:U A5:1:D
  G5:1.5:U F5:0.5:D E5:1:U C5:1:D
  D5:1:U F5:1:D E5:1:U C#5:1:D
  D5:4:U!
`);

// ---------- Gurenge (Demon Slayer) — Mi menor, 4/4 rápido ----------
const gurenge = seq(`
  E5:0.5 F#5:0.5 G5:1! F#5:0.5 E5:0.5 D5:1
  B4:0.5 D5:0.5 E5:1! D5:0.5 B4:0.5 A4:1
  G4:0.5 A4:0.5 B4:1! D5:1 E5:1
  F#5:3! r:1
  E5:0.5 F#5:0.5 G5:1! A5:0.5 G5:0.5 F#5:1
  E5:0.5 F#5:0.5 G5:1! B5:1 A5:1
  G5:0.5 F#5:0.5 E5:0.5 D5:0.5 B4:1 D5:1
  E5:4!
`);

export const BUILTIN_SONGS: Song[] = [
  {
    id: 'binks-sake', title: "Binks' Sake", source: 'One Piece', level: 'intermediario', bpm: 100, meter: '4/4', key: 'Mi♭ maior',
    focus: 'Ritmo pontuado (colcheia pontuada + semicolcheia), ligaduras e dedos baixos de Mi♭ maior',
    tips: [
      'Mi♭ maior tem 3 bemóis: Si♭ (dedo 1 baixo na corda Lá), Mi♭ (dedo 1 baixo na corda Ré) e Lá♭ (dedo 3 alto, quase o 4º, na corda Ré).',
      'O balanço vem do ritmo pontuado: "TÃÃ-ta TÃÃ-ta". A colcheia pontuada e a semicolcheia vão no MESMO arco (⌒).',
      'Na introdução, a tercina "Sol-Si♭-Si♭" é um impulso rápido para a mínima.',
      'Si♭3 (abaixo da linha suplementar) fica na corda Sol, dedo 2 baixo — colado no dedo 1.',
      'As notas longas têm trinado (tr~~): alterne rápido com a nota de cima. Aprenda primeiro sem trinado; o microfone aceita a nota principal.',
      'A parte B repete a melodia uma oitava acima, na corda Mi: Si♭5 é o 3º dedo alto e Lá♭5 o 2º alto.',
      'Comece a 50% em loop em cada parte; só suba o andamento quando o ritmo pontuado estiver regular.',
    ],
    unlockXp: 60, keySig: -3, notes: binks,
    sections: sectionsByBars(binks, '4/4', 0, [['Introdução (2×)', 8], ['Parte A', 8], ['Parte B (oitava acima)', 8]]),
  },
  {
    id: 'hes-a-pirate', title: "He's a Pirate", source: 'Piratas do Caribe', level: 'facil', bpm: 150, meter: '6/8', key: 'Ré menor',
    focus: 'Galope 6/8 empolgante, corda Ré solta + dedos rápidos, acentos épicos',
    tips: [
      'O ritmo é um galope: "TÃ-ta TÃ-ta". Semínima ↓ com acento, colcheia ↑ leve.',
      'A corda Ré solta é sua âncora: use-a para "respirar" o braço esquerdo.',
      'Fá natural (Dedo 2 baixo na corda Ré) fica colado no 1º dedo: é o som "pirata" do modo menor.',
      'Si♭ na corda Lá é Dedo 1 baixo: recue o 1º dedo, quase encostando na pestana.',
      'Comece a 50% do tempo em loop até sair limpo. Só depois suba para 75% e 100%.',
    ],
    unlockXp: 150, keySig: -1, notes: pirate, pickup: 1,
    sections: sectionsByBars(pirate, '6/8', 1, [['Tema 1', 4], ['Tema 1 (repetição)', 4], ['Subida épica', 4], ['Final', 4]]),
  },
  {
    id: 'sadness-sorrow', title: 'Sadness and Sorrow', source: 'Naruto', level: 'intermediario', bpm: 66, meter: '4/4', key: 'Ré maior',
    focus: 'Arco lento, notas longas cantadas e vibrato',
    tips: [
      'Arco lento e pesado perto do cavalete: o som tem que "chorar", não sussurrar.',
      'Nas notas pontuadas ligadas (⌒), guarde arco para a segunda nota.',
      'Vibrato nas mínimas e semibreves (revise o módulo 5). Comece reto e deixe o vibrato crescer.',
      'Si5 é o 4º dedo na corda Mi: afine com o Mi solto como referência (soa uma quinta acima).',
    ],
    unlockXp: 250, keySig: 2, notes: sadness, pickup: 1, approx: true,
    sections: sectionsByBars(sadness, '4/4', 1, [['Frase 1', 4], ['Frase 2', 4], ['Final', 4]]),
  },
  {
    id: 'departure', title: 'Departure!', source: 'Hunter x Hunter (2011)', level: 'intermediario', bpm: 140, meter: '4/4', key: 'Sol maior',
    focus: 'Agilidade, mudança de corda e energia de abertura',
    tips: [
      'Colcheias leves no meio do arco; os acentos no tempo 1 dão a energia.',
      'O trecho final cruza cordas a cada nota: braço entre as duas cordas, só o pulso balança (bariolage).',
      'Sol5 é 2º dedo BAIXO na corda Mi; Fá♯5 é o 1º dedo. Não deixe o 2º dedo subir.',
      'Treine o trecho "Cruzando cordas" sozinho em loop a 50%.',
    ],
    unlockXp: 350, keySig: 1, notes: departure, pickup: 1, approx: true,
    sections: sectionsByBars(departure, '4/4', 1, [['Tema', 4], ['Tema 2', 4], ['Cruzando cordas', 4]]),
  },
  {
    id: 'kingdom-predators', title: 'Kingdom of Predators', source: 'Hunter x Hunter (2011)', level: 'avancado', bpm: 72, meter: '4/4', key: 'Ré menor',
    focus: 'Expressividade, dinâmica ampla, 3ª posição e vibrato largo',
    tips: [
      'Comece piano e faça um grande crescendo até o Lá5 longo (o clímax).',
      'O compasso 7 sobe para a 3ª posição na corda Mi: Sol na corda Lá (dedo 4) e depois Lá–Si♭–Lá na corda Mi.',
      'Vibrato lento e largo = drama. Revise "Vibrato expressivo" (módulo 8).',
      'Dó♯ no penúltimo compasso é a sensível da escala harmônica: puxe-o bem para cima.',
    ],
    unlockXp: 800, keySig: -1, notes: kingdom, approx: true,
    sections: sectionsByBars(kingdom, '4/4', 0, [['Abertura', 4], ['Subida', 4], ['Resolução', 2]]),
  },
  {
    id: 'guren-no-yumiya', title: 'Guren no Yumiya', source: 'Attack on Titan', level: 'avancado', bpm: 150, meter: '4/4', key: 'Ré menor',
    focus: 'Energia de arco, martelé e acentos fortes',
    tips: [
      'As notas com acento usam martelé: "morda" a corda antes de mover o arco (módulo 7).',
      'O começo é quase falado: notas repetidas curtas e secas, com silêncio entre os grupos.',
      'A escalinha em semicolcheias do fim vai no meio do arco, com detaché bem pequeno.',
      'Toque com o peso do braço inteiro, mas sem travar o pulso.',
    ],
    unlockXp: 600, keySig: -1, notes: guren, approx: true,
    sections: sectionsByBars(guren, '4/4', 0, [['Introdução', 2], ['Tema', 4], ['Tema 2', 4], ['Corrida final', 2]]),
  },
  {
    id: 'shinzou-wo-sasageyo', title: 'Shinzou wo Sasageyo!', source: 'Attack on Titan', level: 'avancado', bpm: 132, meter: '4/4', key: 'Ré menor',
    focus: 'Ritmo marcial, notas repetidas e acentos',
    tips: [
      'Cada grupo de 4 colcheias termina num acento longo: pense "sa-sa-ge-YO!".',
      'Notas repetidas = arco curto no meio; o acento usa mais arco e mais velocidade.',
      'Na segunda parte, cante a frase enquanto toca: ela precisa de direção até o Ré final.',
    ],
    unlockXp: 700, keySig: -1, notes: shinzou, approx: true,
    sections: sectionsByBars(shinzou, '4/4', 0, [['Grito de guerra', 4], ['Frase heroica', 4]]),
  },
  {
    id: 'gurenge', title: 'Gurenge', source: 'Demon Slayer', level: 'avancado', bpm: 135, meter: '4/4', key: 'Mi menor',
    focus: 'Agilidade, colcheias rápidas e saltos de corda',
    tips: [
      'Colcheias rápidas com detaché pequeno no meio do arco; acento no tempo 1.',
      'Si5 (4º dedo, corda Mi) aparece no meio de uma subida: prepare o mindinho antes.',
      'Treine cada frase de 2 compassos em loop, de 50% até 100%.',
    ],
    unlockXp: 500, keySig: 1, notes: gurenge, approx: true,
    sections: sectionsByBars(gurenge, '4/4', 0, [['Frase 1', 4], ['Frase 2', 4]]),
  },
];

export const LEVEL_LABEL: Record<string, string> = {
  facil: 'Fácil · 1ª posição',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};
