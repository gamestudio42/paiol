import * as THREE from 'three';
import type { Seen } from './plant-names';

/** Seconds that a name stays over its plant. */
const STAYS = 6;

/** The cloth tag with the name of a plant. There is only one, and it goes away on its own. */
export class PlantTag {
  private readonly box = Object.assign(document.createElement('div'), { className: 'tag', hidden: true });
  private readonly name = document.createElement('b');
  private readonly now = document.createElement('span');
  private readonly spot = new THREE.Vector3();
  private seen: Seen | null = null;
  private left = 0;

  constructor(root: HTMLElement) {
    this.box.setAttribute('role', 'status');
    this.box.append(this.name, this.now);
    root.append(this.box);
  }

  show(seen: Seen | null): void {
    this.seen = seen;
    this.left = STAYS;
    this.box.hidden = true;
    if (!seen) return;
    this.name.textContent = seen.name;
    this.now.textContent = seen.now;
  }

  /** Follows its plant on the screen. */
  update(dt: number, camera: THREE.Camera): void {
    if (!this.seen) return;
    if ((this.left -= dt) <= 0) { this.show(null); return; }
    const { x, y, z } = this.spot.copy(this.seen.top).project(camera);
    this.box.hidden = Math.abs(x) > 1 || Math.abs(y) > 1 || z > 1;
    this.box.style.transform = `translate(${Math.round(((x + 1) / 2) * window.innerWidth)}px, ${Math.round(((1 - y) / 2) * window.innerHeight - 16)}px) translate(-50%, -100%)`;
  }
}
