// Repertório Anime & Épico (violino). Trechos-tema em arranjo simplificado para estudo,
// escritos para a 1ª posição. Durações em semínimas (colcheia = 0.5, semínima pontuada = 1.5).
import type { SeqNote, Song } from './types';

const N = (s: string): SeqNote[] =>
  s.trim().split(/\s+/).map((tok) => {
    // formato: NOTA:DUR[:D|U][!]  ex.: "D4:1:D!"  (! = acento)
    const acc = tok.endsWith('!');
    const [n, d, b] = tok.replace('!', '').split(':');
    const note: SeqNote = { n, d: parseFloat(d) };
    if (b === 'D' || b === 'U') note.b = b;
    if (acc) note.acc = true;
    return note;
  });

// ---------- Binks' Sake (One Piece) — Ré maior, 6/8 ----------
const binks = N(`
  A4:0.5:U
  D5:1:D! D5:0.5:U D5:1:D E5:0.5:U
  F#5:1:D! E5:0.5:U D5:1:D B4:0.5:U
  A4:1:D! F#4:0.5:U A4:1:D D5:0.5:U
  E5:1.5:D! r:1 A4:0.5:U
  D5:1:D! D5:0.5:U D5:1:D E5:0.5:U
  F#5:1:D! G5:0.5:U A5:1:D F#5:0.5:U
  E5:1:D! C#5:0.5:U A4:1:D C#5:0.5:U
  D5:1.5:D! r:1.5
  A5:1:D! A5:0.5:U F#5:1:D F#5:0.5:U
  G5:1:D! G5:0.5:U E5:1:D E5:0.5:U
  F#5:1:D! D5:0.5:U E5:1:D C#5:0.5:U
  D5:1.5:D! r:1 A4:0.5:U
  D5:1:D! F#5:0.5:U A5:1:D F#5:0.5:U
  G5:1:D! E5:0.5:U C#5:1:D A4:0.5:U
  B4:1:D! C#5:0.5:U E5:1:D C#5:0.5:U
  D5:3:D!
`);

// ---------- He's a Pirate (Piratas do Caribe) — Ré menor, 6/8 ----------
const pirate = N(`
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

export const BUILTIN_SONGS: Song[] = [
  {
    id: 'binks-sake',
    title: "Binks' Sake",
    source: 'One Piece',
    level: 'facil',
    bpm: 132,
    meter: '6/8',
    key: 'Ré maior',
    focus: 'Ritmo 6/8 de canção de marinheiro, arcadas saltitantes',
    tips: [
      'Pense em "LON-go cur-to": semínima ↓ + colcheia ↑. O arco ↓ usa mais crina que o ↑.',
      'Deixe o arco "quicar" de leve na corda nas colcheias: mão solta, dedos flexíveis.',
      'Corda Lá e corda Mi quase o tempo todo: prepare a mudança de altura do cotovelo antes da nota.',
      'Os acentos (!) caem no início de cada compasso: um pouco mais de peso do braço, sem apertar.',
    ],
    unlockXp: 60,
    notes: binks,
    sections: [
      { name: 'Frase A', start: 0, end: 16 },
      { name: 'Frase A2', start: 16, end: 30 },
      { name: 'Refrão "Yo-ho-ho"', start: 30, end: 45 },
      { name: 'Final', start: 45, end: binks.length },
    ],
  },
  {
    id: 'hes-a-pirate',
    title: "He's a Pirate",
    source: 'Piratas do Caribe',
    level: 'facil',
    bpm: 150,
    meter: '6/8',
    key: 'Ré menor',
    focus: 'Galope 6/8 empolgante, corda Ré solta + dedos rápidos, acentos épicos',
    tips: [
      'O ritmo é um galope: "TÃ-ta TÃ-ta". Semínima ↓ com acento, colcheia ↑ leve.',
      'A corda Ré solta é sua âncora: use-a para "respirar" o braço esquerdo.',
      'Fá natural (Dedo 2 baixo na corda Ré) fica colado no 1º dedo: é o som "pirata" do modo menor.',
      'Si♭ na corda Lá é Dedo 1 baixo: recue o 1º dedo, quase encostando na pestana.',
      'Comece a 50% do tempo em loop até sair limpo. Só depois suba para 75% e 100%.',
    ],
    unlockXp: 150,
    notes: pirate,
    sections: [
      { name: 'Tema 1', start: 0, end: 19 },
      { name: 'Tema 1 (repetição)', start: 19, end: 35 },
      { name: 'Subida épica', start: 35, end: 52 },
      { name: 'Final', start: 52, end: pirate.length },
    ],
  },
];

/** Músicas planejadas para os próximos pacotes (aparecem como "em breve"). */
export const UPCOMING_SONGS = [
  { title: 'Departure!', source: 'Hunter x Hunter', level: 'intermediario', focus: 'Agilidade e mudança de corda' },
  { title: 'Kingdom of Predators', source: 'Hunter x Hunter', level: 'avancado', focus: 'Expressividade e dinâmica' },
  { title: 'Guren no Yumiya', source: 'Attack on Titan', level: 'avancado', focus: 'Energia de arco e acentos fortes' },
  { title: 'Shinzou wo Sasageyo', source: 'Attack on Titan', level: 'avancado', focus: 'Passagens rápidas' },
  { title: 'Sadness and Sorrow', source: 'Naruto', level: 'intermediario', focus: 'Arco lento e vibrato' },
  { title: 'Gurenge', source: 'Demon Slayer', level: 'avancado', focus: 'Agilidade e 3ª posição' },
] as const;

export const LEVEL_LABEL: Record<string, string> = {
  facil: 'Fácil · 1ª posição',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};
