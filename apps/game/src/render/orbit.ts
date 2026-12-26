import * as THREE from 'three';
import { clamp } from '../core/random';
import { LARGO } from '../world/land';

/** The first limits, to be tuned by the owner (GDD, "Câmera"). Angles are above the ground. */
export const LIMITS = {
  near: 17,
  far: 88,
  lowest: THREE.MathUtils.degToRad(35),
  highest: THREE.MathUtils.degToRad(75),
  reach: 27,
} as const;

/** The wheel button, among the ones held down. */
const MIDDLE = 4;

interface Spot { readonly x: number; readonly z: number }
const nearestOn = (a: Spot, b: Spot, p: Spot): Spot => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
  return { x: a.x + dx * t, z: a.z + dz * t };
};

interface View { x: number; z: number; distance: number; turn: number; tilt: number }

/**
 * A free camera that always looks down on the place, like someone walking around
 * a miniature: it moves, turns all the way round, tilts and comes closer, and it
 * settles softly on every limit.
 */
export class OrbitCamera {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 420);
  readonly goal: View = { x: -0.5, z: 2.5, distance: 47, turn: 0.62, tilt: THREE.MathUtils.degToRad(42) };
  readonly view: View = { ...this.goal };
  private readonly keys = new Set<string>();
  private readonly pointers = new Map<number, { x: number; y: number }>();
  /** Asked before a drag slides the ground, so the player's hands can keep it for themselves. */
  mayDrag: () => boolean = () => true;
  /** Asked before the wheel zooms: with a piece in hand, it turns the piece. */
  mayZoom: (e: WheelEvent) => boolean = () => true;
  /** How close it may come; closer inside the house. */
  near: number = LIMITS.near;
  /** Clearings that the view may also visit. */
  places: readonly Spot[] = [];
  private dragging: 'move' | 'turn' | null = null;
  private pinch = { size: 0, angle: 0, x: 0, y: 0 };

  constructor(private readonly element: HTMLElement) {
    element.addEventListener('contextmenu', (e) => e.preventDefault());
    // Pressing the wheel moves the view; without this some browsers start scrolling by themselves.
    element.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    element.addEventListener('pointerdown', (e) => this.down(e));
    element.addEventListener('pointermove', (e) => this.move(e));
    for (const name of ['pointerup', 'pointercancel'] as const) element.addEventListener(name, (e) => this.up(e));
    element.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.mayZoom(e)) return;
      const lines = e.deltaMode === 1 ? 33 : 1;
      this.goal.distance *= Math.exp(clamp(e.deltaY * lines, -240, 240) * 0.0011);
      this.limit();
    }, { passive: false });
    window.addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) this.keys.add(e.code); });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private down(e: PointerEvent): void {
    this.element.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragging = e.pointerType === 'mouse' && (e.button === 2 || (e.button === 0 && e.shiftKey)) ? 'turn' : 'move';
    if (this.pointers.size === 2) this.pinch = this.measure();
  }

  private up(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (!this.pointers.size) this.dragging = null;
  }

  private measure(): { size: number; angle: number; x: number; y: number } {
    const [a, b] = [...this.pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    return { size: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  private move(e: PointerEvent): void {
    const last = this.pointers.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    if (this.pointers.size === 2) {
      const now = this.measure();
      this.goal.distance *= this.pinch.size / Math.max(20, now.size);
      this.goal.turn += Math.atan2(Math.sin(now.angle - this.pinch.angle), Math.cos(now.angle - this.pinch.angle));
      this.goal.tilt += (now.y - this.pinch.y) * 0.004;
      this.pinch = now;
    } else if (this.dragging === 'turn' && !(e.buttons & MIDDLE)) {
      this.goal.turn -= dx * 0.0052;
      this.goal.tilt += dy * 0.0042;
    } else if (e.buttons & MIDDLE || this.mayDrag()) {
      // The ground follows the pointer. The wheel button does it whatever is in the player's hands.
      const metres = (2 * this.view.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / this.element.clientHeight;
      this.slide(-dx * metres, (-dy * metres) / Math.sin(this.view.tilt));
    }
    this.limit();
  }

  /** Slides by itself, as when the pointer rests on the edge of the screen. Each way goes from -1 to 1. */
  drift(right: number, back: number, dt: number): void {
    const pace = this.view.distance * 0.55 * dt;
    this.slide(right * pace, back * pace);
    this.limit();
  }

  /** Moves the point looked at, `right` and `back` as the screen sees them. */
  private slide(right: number, back: number): void {
    const c = Math.cos(this.view.turn);
    const s = Math.sin(this.view.turn);
    this.goal.x += c * right + s * back;
    this.goal.z += -s * right + c * back;
  }

  private limit(): void {
    const g = this.goal;
    g.distance = clamp(g.distance, this.near, LIMITS.far);
    g.tilt = clamp(g.tilt, LIMITS.lowest, LIMITS.highest);
    // Around the yard, the largo, the open clearings and the ways between them.
    const home = nearestOn({ x: 0, z: 0 }, LARGO, g);
    const { x, z } = this.places.map((p) => nearestOn(LARGO, p, g)).reduce((a, b) => (Math.hypot(g.x - b.x, g.z - b.z) < Math.hypot(g.x - a.x, g.z - a.z) ? b : a), home);
    // The largo is too large to be seen whole from its middle: every corner of it can be the middle of the view.
    const inLargo = { x: clamp(g.x, LARGO.x - LARGO.width / 2, LARGO.x + LARGO.width / 2), z: clamp(g.z, LARGO.z - LARGO.depth / 2, LARGO.z + LARGO.depth / 2) };
    const out = Math.hypot(g.x - inLargo.x, g.z - inLargo.z);
    const r = Math.hypot(g.x - x, g.z - z);
    if (out < r - LIMITS.reach) Object.assign(g, inLargo);
    else if (r > LIMITS.reach) {
      g.x = x + ((g.x - x) * LIMITS.reach) / r;
      g.z = z + ((g.z - z) * LIMITS.reach) / r;
    }
  }

  /** 0 close by, 1 as far as it goes. */
  get distanceShare(): number {
    return Math.max(0, this.view.distance - LIMITS.near) / (LIMITS.far - LIMITS.near);
  }

  /** Presses or lets go of a key on behalf of a button on screen. */
  hold(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  /** True while the view is still settling. */
  get moving(): boolean {
    const { view: v, goal: g } = this;
    return Math.abs(v.x - g.x) + Math.abs(v.z - g.z) + Math.abs(v.distance - g.distance) + Math.abs(v.turn - g.turn) * 9 + Math.abs(v.tilt - g.tilt) * 9 > 0.01;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    const k = this.keys;
    const on = (...codes: string[]): number => (codes.some((c) => k.has(c)) ? 1 : 0);
    const pace = this.view.distance * 0.75 * dt;
    const right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    const back = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp');
    if (right || back) this.slide(right * pace, back * pace);
    this.goal.turn += (on('KeyE') - on('KeyQ')) * dt * 1.7;
    this.goal.tilt += (on('KeyT') - on('KeyG')) * dt * 0.9;
    this.goal.distance *= Math.exp((on('Minus', 'NumpadSubtract') - on('Equal', 'NumpadAdd')) * dt * 1.4);
    this.limit();
    this.settle(1 - Math.exp(-dt * 9));
  }

  settle(ease: number): void {
    const v = this.view;
    const g = this.goal;
    for (const key of ['x', 'z', 'distance', 'turn', 'tilt'] as const) v[key] += (g[key] - v[key]) * ease;
    const flat = Math.cos(v.tilt) * v.distance;
    this.camera.position.set(v.x + Math.sin(v.turn) * flat, Math.sin(v.tilt) * v.distance + 1, v.z + Math.cos(v.turn) * flat);
    this.camera.lookAt(v.x, 1, v.z);
    this.camera.updateMatrixWorld();
  }
}
