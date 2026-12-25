import { Musica } from '@paiol/musica';
import type { Moment, Voice } from '@paiol/musica';
import { Ambience } from './ambience';
import { AMOUNT } from './sounds';
import type { Sounds, Volume } from './sounds';

export type { Moment } from '@paiol/musica';

/** The viola and the sounds of the place. It starts with the first click, and what needs no file covers for what did not come. */
export class Score {
  private musica: Musica | null = null;
  private readonly ambience: Ambience;
  private readonly volumes: Record<'music' | 'nature', Volume> = { music: 'high', nature: 'high' };

  constructor(private readonly sounds: Sounds) {
    this.ambience = new Ambience(sounds);
  }

  setVolume(kind: 'music' | 'nature', volume: Volume): void {
    this.volumes[kind] = volume;
    this.musica?.setVolume(kind, AMOUNT[volume]);
  }

  update(dt: number, moment: Moment): void {
    const { context } = this.sounds;
    if (context?.state !== 'running') return;
    if (!this.musica) {
      this.musica = new Musica(context, context.destination, 'som/');
      this.musica.setVolume('music', AMOUNT[this.volumes.music]);
      this.musica.setVolume('nature', AMOUNT[this.volumes.nature]);
      void this.musica.open();
    }
    this.musica.update(dt, moment);
    const recorded = this.musica.nature.ready;
    this.sounds.rain(recorded ? 0 : moment.rain);
    if (recorded) this.sounds.wind(0);
    else this.ambience.update(dt, moment);
  }

  /** The pointer goes over something that answers. */
  touch(): void { if (this.live) this.musica?.touch(); }
  /** A piece is in its place. */
  strum(): void { if (this.live) this.musica?.strum(); }
  /** A wish came true, or someone arrived. */
  cheer(): void { if (this.live && this.musica && this.volumes.music !== 'off') this.musica.cheer(); else this.sounds.granted(); }
  /** One stroke of the church bell. */
  bell(volume: number): void { if (!this.musica?.nature.say('sino', 0.4 * volume)) this.sounds.bell(volume); }

  /** Someone of the place sings, from some side. `near` is 1 beside the camera and 0 where it is no longer heard. */
  sing(voice: Voice, volume: number, near: number, pan: number): void {
    if (this.live && near > 0.02) this.musica?.nature.say(voice, volume * near ** 1.5, 2500 + near * 9000, 0, pan);
  }

  private get live(): boolean { return this.sounds.context?.state === 'running'; }
}
