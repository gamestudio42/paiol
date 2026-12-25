/** A chord: the low string first, then five voices on the viola. */
export type Chord = readonly [number, number, number, number, number, number];
export interface Note { readonly note: number; readonly at: number; readonly long: number }
export interface Bar { readonly chord: Chord; readonly tune: readonly Note[] }
/** A hit of a drum: [beat, strength]. */
export type Beats = readonly (readonly [number, number])[];
export interface Song {
  readonly name: string;
  readonly bpm: number;
  /** How late the second half of each beat comes: 0.5 is straight. */
  readonly swing: number;
  /** The thumb: [beat, string 0 to 5, strength]. */
  readonly picking: readonly (readonly [number, number, number])[];
  /** Strums instead of picking: [beat, strength]. */
  readonly strums?: Beats;
  readonly kick: Beats;
  readonly clap: Beats;
  readonly shaker: number;
  readonly triangle?: boolean;
  readonly accordion?: boolean;
  /** Order of the parts, `i` for the opening bars. */
  readonly form: string;
  readonly parts: Readonly<Record<string, readonly Bar[]>>;
}

const CHORDS = {
  Dmaj9: [38, 50, 57, 61, 64, 66],
  D69: [38, 50, 57, 59, 64, 66],
  D: [38, 50, 57, 62, 66, 69],
  'D/A': [45, 54, 57, 62, 66, 69],
  D7: [38, 50, 57, 60, 66, 69],
  Bm9: [47, 54, 57, 61, 62, 66],
  Bm7: [47, 54, 57, 59, 62, 66],
  Gmaj9: [43, 50, 54, 57, 59, 66],
  G: [43, 50, 55, 59, 62, 67],
  Gm6: [43, 50, 55, 58, 62, 64],
  A13: [45, 52, 55, 59, 62, 66],
  A7: [45, 52, 55, 61, 64, 69],
  'F#m7': [42, 52, 57, 61, 64, 69],
  Em9: [40, 52, 55, 59, 62, 66],
  Em7: [40, 52, 55, 59, 62, 67],
  Cmaj9: [48, 52, 55, 59, 62, 67],
  C: [48, 52, 55, 60, 64, 67],
  Am7: [45, 52, 55, 60, 64, 67],
  Am9: [45, 52, 55, 59, 60, 64],
  B7: [47, 51, 57, 61, 63, 66],
  'D/F#': [42, 50, 57, 62, 64, 66],
} as const satisfies Record<string, Chord>;
type ChordName = keyof typeof CHORDS;

const STEP: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(name: string): number {
  const [, letter, sign, octave] = /^([A-G])(#|b)?(\d)$/.exec(name)!;
  return 12 * (Number(octave) + 1) + STEP[letter!]! + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
}
/** Chords and tune side by side, a bar at a time. `r` rests; the number is how many beats. */
function part(chords: string, tune: string): Bar[] {
  const lines = tune.split('|');
  return chords.split(' ').map((name, i) => {
    let at = 0;
    const notes: Note[] = [];
    for (const word of (lines[i] ?? '').trim().split(/\s+/).filter(Boolean)) {
      const [pitch, beats] = word.split(':');
      if (pitch !== 'r') notes.push({ note: midi(pitch!), at, long: Number(beats) });
      at += Number(beats);
    }
    return { chord: CHORDS[name as ChordName], tune: notes };
  });
}

/** Everything here was written for the game. */
export const SONGS = {
  /** Day, in the rains: the house waking up. */
  terreiro: {
    name: 'Terreiro', bpm: 76, swing: 0.58, shaker: 0.8,
    picking: [[0, 0, 1], [0.5, 2, 0.6], [1, 3, 0.7], [1.5, 4, 0.75], [2, 1, 0.8], [2.5, 3, 0.6], [3, 5, 0.7], [3.5, 4, 0.5]],
    kick: [[0, 1], [1.5, 0.45], [2, 0.75]], clap: [[1, 0.8], [3, 1]],
    form: 'iABAC', parts: {
      A: part('Dmaj9 Bm7 Gmaj9 A13 D69 F#m7 Em9 A7',
        'r:1 F#4:.5 A4:.5 B4:1 A4:1|F#4:1.5 E4:.5 D4:2|r:.5 B4:.5 D5:1 B4:.5 A4:.5 F#4:1|E4:3 r:1|r:1 F#4:.5 A4:.5 D5:1 C#5:1|A4:1.5 F#4:.5 A4:2|G4:.5 A4:.5 B4:1 A4:.5 G4:.5 E4:1|F#4:.5 G4:.5 E4:1 C#4:1 r:1'),
      B: part('Gmaj9 Cmaj9 D69 Bm9 Em9 Gm6 D/A A13',
        'D5:1.5 B4:.5 A4:1 B4:1|G4:2 E4:1 G4:1|A4:1.5 F#4:.5 E4:1 D4:1|F#4:3 r:1|r:.5 G4:.5 B4:1 D5:1 E5:1|D5:1.5 Bb4:.5 G4:2|A4:1 F#4:1 D4:1 E4:1|D4:3 r:1'),
      C: part('D69 Bm9 Gmaj9 Gm6 D/A A7 D69 Dmaj9',
        'r:1 F#4:.5 A4:.5 B4:1 D5:1|C#5:1 A4:.5 F#4:.5 A4:2|B4:1 D5:1 F#5:1 E5:1|D5:2 Bb4:1 G4:1|A4:1.5 B4:.5 A4:1 F#4:1|E4:1 G4:1 F#4:1 E4:1|D4:4|r:4'),
    },
  },
  /** Day, in the dry months: a cart far away on a red road. */
  estrada: {
    name: 'Estrada de terra', bpm: 70, swing: 0.6, shaker: 0.6,
    picking: [[0, 0, 1], [1, 2, 0.6], [1.5, 3, 0.65], [2, 1, 0.75], [2.5, 4, 0.7], [3, 3, 0.6], [3.5, 5, 0.55]],
    kick: [[0, 1], [2.5, 0.65]], clap: [[1, 0.6], [3, 0.9]],
    form: 'iABAC', parts: {
      A: part('G Em9 Cmaj9 G Am9 Cmaj9 G D',
        'B4:1.5 D5:.5 G4:2|r:.5 E4:.5 G4:.5 A4:.5 B4:2|E5:1.5 D5:.5 B4:1 G4:1|A4:1 B4:3|r:.5 C5:.5 E5:1 D5:.5 C5:.5 A4:1|G4:1.5 A4:.5 E4:2|D4:.5 G4:.5 A4:.5 B4:.5 D5:1 B4:1|A4:3 r:1'),
      B: part('Cmaj9 G Am7 Em7 Cmaj9 D/F# G G',
        'G4:1 E5:1.5 D5:.5 B4:1|D5:3 r:1|C5:1 E5:1 G5:1 E5:1|D5:1 B4:1 G4:2|E5:1 D5:.5 C5:.5 B4:1 G4:1|A4:1 F#4:1 A4:1 D5:1|B4:1.5 A4:.5 G4:2|r:4'),
      C: part('G Em9 C G Am7 D/F# G G',
        'B4:1.5 D5:.5 G5:2|E5:1.5 D5:.5 B4:2|C5:1 B4:.5 G4:.5 E4:2|D4:1 G4:1 B4:2|C5:1 B4:1 A4:1 E4:1|F#4:1 A4:1 D4:2|G4:4|r:4'),
    },
  },
  /** Rain on the roof. */
  garoa: {
    name: 'Garoa', bpm: 64, swing: 0.56, shaker: 0.25,
    picking: [[0, 0, 1], [0.5, 1, 0.6], [1, 2, 0.6], [1.5, 3, 0.65], [2, 5, 0.75], [2.5, 4, 0.6], [3, 3, 0.55], [3.5, 2, 0.45]],
    kick: [[0, 0.8], [2, 0.45]], clap: [[3, 0.55]],
    form: 'iABA', parts: {
      A: part('Em9 A13 Em9 Cmaj9 Am7 D Gmaj9 B7',
        'r:1 B4:1 D5:1 F#5:1|E5:3 r:1|r:1 B4:.5 D5:.5 E5:1 D5:1|B4:3 r:1|C5:1 B4:1 A4:1 E4:1|F#4:1.5 A4:.5 D5:2|B4:1.5 A4:.5 F#4:2|r:1 D#4:1 F#4:1 A4:1'),
      B: part('Cmaj9 D Bm7 Em7 Am7 D Gmaj9 Em9',
        'G5:2 E5:1 D5:1|F#5:3 r:1|D5:1.5 C#5:.5 B4:2|G4:1 B4:1 E5:2|E5:1 C5:1 B4:1 A4:1|D5:2 A4:1 F#4:1|A4:1 B4:1 D5:2|B4:3 r:1'),
    },
  },
  /** Night, by the lamp. */
  candeeiro: {
    name: 'Candeeiro', bpm: 60, swing: 0.55, shaker: 0,
    picking: [[0, 0, 1], [1, 2, 0.55], [1.5, 3, 0.6], [2, 5, 0.65], [3, 4, 0.5], [3.5, 3, 0.4]],
    kick: [[0, 0.6], [2.5, 0.3]], clap: [],
    form: 'iABA', parts: {
      A: part('Bm9 Gmaj9 Dmaj9 A13 Bm7 Em7 Gm6 D',
        'r:1 F#4:1 A4:1 B4:1|D5:3 r:1|C#5:1 A4:1 F#4:2|E4:3 r:1|r:1 F#4:1 B4:1 D5:1|G5:1.5 F#5:.5 E5:1 B4:1|D5:2 Bb4:2|A4:3 r:1'),
      B: part('Gmaj9 A13 F#m7 Bm9 Em7 A13 Dmaj9 Dmaj9',
        'B4:2 D5:2|E5:3 r:1|C#5:1 A4:1 E4:2|F#4:3 r:1|G4:1 B4:1 E5:1 D5:1|B4:2 A4:2|F#4:3 r:1|r:4'),
    },
  },
  /** The feast in the yard and in the largo. */
  fogueira: {
    name: 'Fogueira no largo', bpm: 116, swing: 0.5, shaker: 0.5, triangle: true, accordion: true,
    picking: [], strums: [[0, 0.7], [0.5, 0.35], [1, 0.9], [1.5, 0.4], [2, 0.7], [2.5, 0.35], [3, 0.9], [3.5, 0.55]],
    kick: [[0, 1], [1.5, 0.6], [2, 0.9], [3.5, 0.5]], clap: [[1, 0.7], [3, 0.8]],
    form: 'iAABBAC', parts: {
      A: part('D D A7 A7 A7 A7 D D',
        'F#4:.5 A4:.5 D5:.5 A4:.5 F#5:1 D5:1|E5:.5 F#5:.5 E5:.5 D5:.5 A4:2|G4:.5 A4:.5 C#5:.5 A4:.5 E5:1 C#5:1|D5:.5 E5:.5 D5:.5 C#5:.5 A4:2|E5:.5 G5:.5 E5:.5 C#5:.5 A4:1 C#5:1|B4:.5 C#5:.5 D5:.5 E5:.5 G5:1 E5:1|F#5:.5 E5:.5 D5:.5 C#5:.5 D5:1 A4:1|D5:2 r:2'),
      B: part('G G D D A7 A7 D D7',
        'B4:.5 D5:.5 G5:1 G5:.5 F#5:.5 E5:1|D5:.5 E5:.5 D5:.5 B4:.5 G4:2|A4:.5 D5:.5 F#5:1 F#5:.5 E5:.5 D5:1|A4:.5 B4:.5 A4:.5 F#4:.5 D4:2|C#5:.5 E5:.5 G5:1 F#5:.5 E5:.5 C#5:1|A4:.5 B4:.5 C#5:.5 D5:.5 E5:1 C#5:1|D5:.5 F#5:.5 E5:.5 C#5:.5 D5:2|r:2 A4:.5 B4:.5 C5:1'),
      C: part('G D A7 D G D A7 D',
        'B4:.5 D5:.5 G5:.5 D5:.5 B4:1 D5:1|A4:.5 D5:.5 F#5:.5 D5:.5 A4:2|C#5:.5 D5:.5 E5:.5 F#5:.5 G5:1 E5:1|F#5:2 D5:2|G5:.5 F#5:.5 E5:.5 D5:.5 B4:1 G4:1|F#5:.5 E5:.5 D5:.5 B4:.5 A4:2|E5:.5 G5:.5 E5:.5 C#5:.5 A4:1 C#5:1|D5:2 r:2'),
    },
  },
  /** The folia de reis on the road and at the door: a slow walk with the drum. */
  folia: {
    name: 'Bandeira de Reis', bpm: 92, swing: 0.5, shaker: 0.35, accordion: true,
    picking: [], strums: [[0, 0.8], [1, 0.4], [1.5, 0.5], [2, 0.7], [3, 0.45], [3.5, 0.5]],
    kick: [[0, 1], [1, 0.45], [1.5, 0.45], [2, 0.9], [3, 0.5]], clap: [],
    form: 'iABAB', parts: {
      A: part('D G D A7 D G A7 D',
        'A4:1 D5:1 F#5:1.5 E5:.5|D5:1 B4:1 G4:2|F#4:1 A4:1 D5:1 F#5:1|E5:3 r:1|F#5:1 F#5:.5 E5:.5 D5:1 A4:1|B4:1 D5:1 G5:2|E5:1 C#5:1 A4:1 C#5:1|D5:3 r:1'),
      B: part('G D A7 D G D A7 D',
        'G5:1.5 F#5:.5 E5:1 D5:1|F#5:1 E5:1 D5:2|C#5:1 E5:1 G5:1 E5:1|F#5:3 r:1|G5:1 D5:1 B4:1 D5:1|A4:1 D5:1 F#5:2|E5:1.5 D5:.5 C#5:1 A4:1|D5:3 r:1'),
    },
  },
} as const satisfies Record<string, Song>;
export type SongName = keyof typeof SONGS;
