export type Feast = 'mass' | 'folia' | 'reis' | 'sao-joao' | 'quermesse';

/** What the ear needs to know about the place right now. */
export interface Moment {
  /** The typical day, 0 at dawn and 1 at the end of the night. */
  readonly hour: number;
  /** All 0..1. `dry` is how dry the season is. */
  readonly night: number;
  readonly rain: number;
  readonly dry: number;
  /** Neighbours with a house. The band grows with them. */
  readonly homes: number;
  /** Who is playing somewhere in the place, or null when nobody is. */
  readonly feast: Feast | null;
  /** Metres from the point the view looks at to the players. */
  readonly feastDistance: number;
  /** How far the view is, 0 up close and 1 with the whole village on screen. */
  readonly far?: number;
  /** A piece is in the hand. */
  readonly holding?: boolean;
  /** A panel is open, or the view is inside a house: the music goes behind the wall. */
  readonly menu?: boolean;
  readonly inside?: boolean;
  /** What is in the place, for the sounds of the day. */
  readonly rooster?: boolean;
  readonly hens?: boolean;
  readonly cattle?: boolean;
  readonly carpentry?: boolean;
  readonly smithy?: boolean;
  /** How near a fire and running water are, 0..1. */
  readonly fire?: number;
  readonly water?: number;
}
