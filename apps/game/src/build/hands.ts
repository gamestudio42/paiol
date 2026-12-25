import * as THREE from 'three';
import { aimMove, aimPlace, aimResize, apply, drawArea, drawLine, footprintOf, frameOf, groupOf, hasInside, PIECES, poseOf, pullableSides, sizeOf, socketsOf, toWorld, TURN_STEP } from '@paiol/sim';
import type { Outside, Aim, Command, PieceId, PieceType, PlacedPiece, Point, Pose, Side, World } from '@paiol/sim';
import type { Sounds } from '../audio/sounds';
import { read, write } from '../core/keep';
import type { OrbitCamera } from '../render/orbit';
import { height } from '../world/land';
import { lookOf, outlineOf } from '../world/looks';
import { PieceView } from '../world/property';
import type { Property } from '../world/property';
import type { Seen } from '../ui/plant-names';
import { Guides } from './guides';
import type { Session } from './session';
import { explain, NAMES, stylesOf } from './words';
import { isPath } from '../year/stores';

const CLICK = 6;
const LIFT = 0.16;
/** Pixels from the edge of the screen where the view slides, and seconds before it starts. */
const EDGE = 44;
const PATIENCE = 0.25;
/** Seconds of rest over a plant before the pointer turns into a magnifier, and pixels that still count as resting. */
const CURIOUS = 0.8;
const STEADY = 4;

const DREW = 'paiol.drew.1';
const gestureOf = (type: PieceType): 'plot' | 'line' => (PIECES[type].line ? 'line' : 'plot');

interface Carry { id: PieceId; rotation: number; grab: { x: number; y: number; z: number }; /** Follows the button held down, or sticks until a click. */ held: boolean; /** Turning in place by the ring, instead of moving. */ spin?: { from: number; base: number } }

/** A side being pulled. `from` is where the pointer took hold of the ground. */
interface Pull { id: PieceId; side: Side; from: Point; command: Command | null; by: number; text: string }

const FACING: Record<Side, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };

export interface HandsView {
  tool: PieceType | null;
  /** What is in the hand, new or picked up from the ground. */
  holding: PieceType | null;
  selected: { id: PieceId; type: PieceType; permanent: boolean; /** Another one can be taken from here. */ repeats: boolean; attached: boolean; home: boolean } | null;
  /** The variations of what is in the hand or chosen, and which one it is. Null when there is only one. */
  styles: { names: readonly string[]; now: number } | null;
  /** Something is in the hand, and it can be turned there. */
  held: boolean;
  turns: boolean;
  /** The hand is about to draw on the ground, and the player has never done it. */
  draws: 'plot' | 'line' | null;
  hint: string;
  wrong: boolean;
}

/** The player's hands: choosing, trying out, placing, carrying and taking down. */
export class Hands {
  readonly group = new THREE.Group();
  private readonly guides = new Guides();
  private readonly ghost: PieceView;
  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private pointerHere = false;
  private freely = false;
  /** The magnet is off until the player turns it on again. */
  loose = false;
  private tool: PieceType | null = null;
  private newOutside: Outside | null = null;
  private rotation = 0;
  /** Variation of the next piece. */
  private style = 0;
  private selected: PieceId | null = null;
  private carry: Carry | null = null;
  private pull: Pull | null = null;
  private pullProblem = '';
  private aim: Aim | null = null;
  private press: { x: number; y: number; on: { id: PieceId; point: THREE.Vector3 } | null; moved: boolean } | null = null;
  private drawing: Point[] | null = null;
  /** What the player already drew with their own hand. */
  private readonly drew: { plot?: boolean; line?: boolean } = (read(DREW) as { plot?: boolean; line?: boolean } | null) ?? {};
  private dirty = true;
  private message = '';
  private messageFor = 0;
  private lastSpot = '';
  private wheel = 0;
  /** How long the pointer has been resting on the edge. */
  private atEdge = 0;
  private hovered: PieceId | null = null;
  private hoverIn = 0;
  /** How long the pointer has been still, and where. */
  private still = 0;
  private stillAt = { x: 0, y: 0 };
  /** The piece, or the wild bush, that the magnifier is looking at. */
  private looking = false;
  private told: string | null = null;
  /** What plant is under a ray. */
  plantAt: (ray: THREE.Raycaster) => Seen | null = () => null;
  /** A plant to put a name on; null takes the tag away. */
  onTell: (seen: Seen | null) => void = () => {};
  /** Off while the player is inside the house. */
  private asleep = false;
  /** Asked to go inside a building, by a double click. */
  onEnter: (id: PieceId) => void = () => {};
  private boxOf: { world: World; id: PieceId; box: THREE.Box3 } | null = null;
  onView: (view: HandsView) => void = () => {};
  /** The pointer reaches another piece. */
  onHover: () => void = () => {};

  constructor(
    private readonly element: HTMLElement,
    private readonly orbit: OrbitCamera,
    private readonly session: Session,
    private readonly property: Property,
    private readonly sounds: Sounds,
  ) {
    this.ghost = new PieceView(property.looks);
    this.ghost.root.visible = false;
    this.group.add(this.ghost.root, this.guides.group);
    // A left press that does something here does not move the camera.
    orbit.mayDrag = () => !this.drawing && !this.pull && !this.carry?.held;
    orbit.mayZoom = (e) => {
      const type = this.inHand;
      if (!type || PIECES[type].kind === 'attached' || e.ctrlKey) return true;
      this.wheel += e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      // A notch of a mouse wheel is one step; a trackpad adds up small moves.
      if (Math.abs(this.wheel) >= 60) {
        this.turn(this.wheel > 0 ? 1 : -1);
        this.wheel = 0;
      }
      return false;
    };
    element.addEventListener('pointerdown', (e) => this.down(e), { capture: true });
    element.addEventListener('pointermove', (e) => this.move(e), { capture: true });
    element.addEventListener('pointerup', (e) => this.up(e), { capture: true });
    element.addEventListener('dblclick', () => {
      const type = this.selected ? this.session.world.pieces[this.selected]?.type : undefined;
      if (!this.asleep && type && hasInside({ type })) this.onEnter(this.selected!);
    });
    element.addEventListener('pointercancel', () => this.cancelPress());
    element.addEventListener('pointerleave', () => { this.pointerHere = false; this.dirty = true; });
    window.addEventListener('keydown', (e) => this.key(e));
    window.addEventListener('keyup', (e) => { if (e.key === 'Alt') { this.freely = false; this.dirty = true; } });
  }

  sleep(asleep: boolean): void {
    if (asleep) this.rest();
    this.asleep = asleep;
    this.stopLooking();
    this.hovered = null;
    this.refresh();
  }

  get chosen(): PieceId | null {
    return this.selected;
  }

  /** Chooses a piece already on the ground, as a click on it does. */
  select(id: PieceId): void {
    if (!this.session.world.pieces[id]) return;
    this.rest();
    this.selected = id;
    this.sounds.pick();
    this.refresh();
  }

  /** Kind of piece being tried out or carried. */
  get inHand(): PieceType | null {
    return this.tool ?? (this.carry ? this.session.world.pieces[this.carry.id]?.type ?? null : null);
  }

  /** The ring around the chosen piece. Pieces on a wall have none: the wall says how they face. */
  private get ring(): { pose: Pose; radius: number } | null {
    const piece = this.selected ? this.session.world.pieces[this.selected] : undefined;
    if (!piece || piece.spot.on !== 'ground') return null;
    const reach = Math.max(...outlineOf(piece).map((p) => Math.hypot(p.x, p.z)));
    return { pose: poseOf(this.session.world, piece.id), radius: Math.max(1.5, reach + 0.55) };
  }

  /** Metres of ground that a finger or a pointer covers at this distance. */
  private get grip(): number {
    return Math.max(0.45, this.orbit.view.distance * 0.016);
  }

  /** The arrows of the chosen piece, a little outside the middle of each side. */
  private get arrows(): { side: Side; at: Point; facing: number }[] {
    const { world } = this.session;
    const piece = this.selected ? world.pieces[this.selected] : undefined;
    if (!piece) return [];
    const pose = poseOf(world, piece.id);
    const frame = frameOf(piece);
    const { width, depth } = frame;
    const gap = this.grip * 1.25;
    return pullableSides(world, piece.id).map((side) => {
      const sideways = side === 'left' || side === 'right';
      // Out past whatever leans on the middle of that side.
      const leaning = Object.values(world.pieces)
        .filter(({ spot }) => spot.on === 'wall' && spot.host === piece.id && spot.socket === side)
        .filter((p) => p.spot.on === 'wall' && Math.abs(p.spot.offset) < sizeOf(p).width / 2 + 0.6)
        .map((p) => sizeOf(p).depth);
      const away = (sideways ? width : depth) / 2 + Math.max(0, ...leaning) + gap;
      const facing = FACING[side];
      return { side, at: toWorld(pose, toWorld({ ...frame, rotation: frame.turn }, { x: Math.sin(facing) * away, z: Math.cos(facing) * away })), facing: pose.rotation + frame.turn + facing };
    });
  }

  /** The arrow under the pointer, measured on screen. */
  private overArrow(): Side | null {
    const spot = new THREE.Vector3();
    let best: Side | null = null;
    let closest = 24;
    for (const { side, at } of this.arrows) {
      spot.set(at.x, height(at.x, at.z) + 0.14, at.z).project(this.orbit.camera);
      const far = Math.hypot(((spot.x - this.pointer.x) / 2) * this.element.clientWidth, ((spot.y - this.pointer.y) / 2) * this.element.clientHeight);
      if (far < closest) { closest = far; best = side; }
    }
    return best;
  }

  private overRing(p: Point): boolean {
    const { ring } = this;
    if (!ring) return false;
    const { pose, radius } = ring;
    const knob = { x: pose.x + Math.sin(pose.rotation) * radius, z: pose.z + Math.cos(pose.rotation) * radius };
    return Math.abs(Math.hypot(p.x - pose.x, p.z - pose.z) - radius) < this.grip || Math.hypot(p.x - knob.x, p.z - knob.z) < this.grip * 1.8;
  }

  // ---- What the panel can ask for.

  /** `outside` is how a new house is painted. */
  choose(type: PieceType | null, outside: Outside | null = null, style = 0): void {
    this.newOutside = outside;
    this.style = style;
    this.hush();
    this.drop();
    this.selected = null;
    this.tool = this.tool === type ? null : type;
    // New pieces face whoever is looking, in steps of the turn key.
    this.rotation = Math.round(this.orbit.goal.turn / TURN_STEP) * TURN_STEP;
    this.lastSpot = '';
    if (this.tool) this.sounds.pick();
    this.refresh();
  }

  /** Another variation, for the piece in the hand or for the chosen one. */
  restyle(style: number): void {
    this.hush();
    if (this.tool) this.style = style;
    else if (this.selected) this.session.run({ do: 'restyle', id: this.selected, style });
    this.sounds.snap();
    this.refresh();
  }

  /** The chosen piece sticks to the pointer until a click. */
  lift(): void {
    if (this.selected) this.startCarry(this.selected, null);
    this.refresh();
  }

  turn(way: 1 | -1): void {
    const angle = way * TURN_STEP;
    if (this.tool || this.carry) {
      const type = this.tool ?? this.session.world.pieces[this.carry!.id]!.type;
      if (PIECES[type].kind === 'attached') { this.say('Esta peça vira sozinha conforme a parede', true); return; }
      if (this.tool) this.rotation += angle;
      else this.carry!.rotation += angle;
      this.sounds.turn();
      this.dirty = true;
      return;
    }
    if (!this.selected) return;
    let problem = this.session.run({ do: 'turn', id: this.selected, angle });
    // Something in the way of this step: go on to the next angle that fits.
    for (let step = 2; problem?.code === 'blocked' && step < 24; step++) problem = this.session.run({ do: 'turn', id: this.selected, angle: angle * step });
    if (problem) { this.say(explain(problem), true); this.sounds.refuse(); } else this.sounds.turn();
    this.refresh();
  }

  remove(): void {
    if (this.carry || this.pull) { this.drop(); this.refresh(); return; }
    if (!this.selected) return;
    const count = groupOf(this.session.world, this.selected).length;
    const problem = this.session.run({ do: 'remove', id: this.selected });
    if (problem) { this.say(explain(problem), true); this.sounds.refuse(); }
    else {
      this.selected = null;
      this.sounds.remove();
      this.say(count > 1 ? `Desmontei ${count} peças. O botão Desfazer traz de volta` : 'Desmontei. O botão Desfazer traz de volta');
    }
    this.refresh();
  }

  /** Lets go of everything. */
  rest(): void {
    this.hush();
    this.drop();
    this.tool = null;
    this.selected = null;
    this.refresh();
  }

  /** The world changed under the hands, by undo or otherwise. */
  worldChanged(): void {
    if (this.selected && !this.session.world.pieces[this.selected]) this.selected = null;
    this.carry = null;
    this.pull = null;
    this.refresh();
  }

  /** The box around the chosen piece, for the panel to float over it. */
  get chosenBox(): THREE.Box3 | null {
    if (!this.selected || this.carry || this.pull) return null;
    const { world } = this.session;
    if (this.boxOf?.world !== world || this.boxOf.id !== this.selected) this.boxOf = { world, id: this.selected, box: this.property.boxOf(this.selected) };
    return this.boxOf.box;
  }

  private key(e: KeyboardEvent): void {
    if (this.asleep) return;
    if (e.key === 'Alt') { this.freely = true; this.dirty = true; if (this.tool || this.carry) e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyR') this.turn(e.shiftKey ? -1 : 1);
    if (e.repeat) return;
    if (e.code === 'Escape') {
      if (this.drawing) { this.drawing = null; this.press = null; this.refresh(); }
      else if (this.carry || this.pull) { this.drop(); this.refresh(); }
      else this.rest();
    }
    if (e.code === 'Delete' || e.code === 'Backspace') this.remove();
  }

  // ---- The pointer.

  private aimRay(e: { clientX: number; clientY: number }): void {
    const box = this.element.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.pointerHere = true;
    this.dirty = true;
  }

  private cast(): void {
    this.ray.setFromCamera(this.pointer, this.orbit.camera);
  }

  /** Where the pointer's ray crosses the ground, or a level plane at `y`. */
  private ground(y?: number): Point {
    const { origin, direction } = this.ray.ray;
    let level = y ?? 0;
    let p = { x: 0, z: 0 };
    for (let i = 0; i < 3; i++) {
      const t = (level - origin.y) / direction.y;
      p = { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
      if (y !== undefined) break;
      level = height(p.x, p.z);
    }
    return p;
  }

  private down(e: PointerEvent): void {
    if (this.asleep) return;
    this.sounds.wake();
    this.aimRay(e);
    if (e.button !== 0 || e.shiftKey && !this.tool || !e.isPrimary) {
      this.press = { x: e.clientX, y: e.clientY, on: null, moved: false };
      return;
    }
    this.cast();
    const side = this.tool || this.carry ? null : this.overArrow();
    if (side) {
      this.hush();
      this.pull = { id: this.selected!, side, from: this.ground(), command: null, by: 0, text: '' };
      this.press = { x: e.clientX, y: e.clientY, on: null, moved: false };
      this.sounds.pick();
      this.refresh();
      return;
    }
    if (!this.tool && !this.carry && this.overRing(this.ground())) {
      const { pose } = this.ring!;
      const p = this.ground();
      this.startCarry(this.selected!, null);
      Object.assign(this.carry!, { held: true, spin: { from: Math.atan2(p.x - pose.x, p.z - pose.z), base: pose.rotation } });
      this.press = { x: e.clientX, y: e.clientY, on: null, moved: false };
      this.refresh();
      return;
    }
    const on = this.tool || this.carry ? null : this.property.pick(this.ray);
    this.press = { x: e.clientX, y: e.clientY, on, moved: false };
    if (this.tool && PIECES[this.tool].kind === 'area') this.drawing = [this.ground()];
  }

  private move(e: PointerEvent): void {
    if (this.asleep) return;
    this.aimRay(e);
    if (Math.hypot(e.clientX - this.stillAt.x, e.clientY - this.stillAt.y) > STEADY) { this.still = 0; this.stillAt = { x: e.clientX, y: e.clientY }; }
    const { press } = this;
    if (!press) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > CLICK) {
      press.moved = true;
      // Dragging the chosen piece carries it; dragging anything else moves the camera.
      if (press.on && press.on.id === this.selected && !this.carry) this.startCarry(press.on.id, press.on.point);
    }
    if (this.drawing) {
      this.draw();
    }
  }

  /** The line being drawn goes on to where the pointer is. */
  private draw(): void {
    this.cast();
    const p = this.ground();
    const last = this.drawing![this.drawing!.length - 1]!;
    if (Math.hypot(p.x - last.x, p.z - last.z) > 0.25) this.drawing!.push(p);
  }

  /** With something in hand, resting the pointer on the edge of the screen slides the view that way. */
  private slideAtEdge(dt: number): void {
    const busy = this.tool || (this.carry && !this.carry.spin) || this.pull;
    // Not while the view itself is being dragged.
    const dragging = this.press?.moved && !this.drawing && !this.carry?.held && !this.pull;
    const { clientWidth: w, clientHeight: h } = this.element;
    const push = (v: number, size: number): number => Math.min(1, Math.max(0, (EDGE - ((1 - Math.abs(v)) / 2) * size) / EDGE)) * Math.sign(v);
    const right = push(this.pointer.x, w);
    const back = -push(this.pointer.y, h);
    if (!busy || dragging || !this.pointerHere || (!right && !back)) { this.atEdge = 0; return; }
    this.atEdge += dt;
    if (this.atEdge < PATIENCE) return;
    this.orbit.drift(right, back, dt);
    if (this.drawing) this.draw();
    this.dirty = true;
  }

  private up(e: PointerEvent): void {
    const { press } = this;
    this.press = null;
    if (!press || !e.isPrimary) return;
    this.aimRay(e);
    if (e.button === 2) {
      if (!press.moved) { this.drawing = null; if (this.carry) { this.drop(); this.refresh(); } else this.rest(); }
      return;
    }
    if (e.button !== 0) return;
    this.track();
    if (this.pull) { this.letGo(); return; }
    if (this.drawing) { this.finishDrawing(press.moved, e.shiftKey); return; }
    if (this.carry) { if (this.carry.held || !press.moved) this.putDown(); return; }
    if (press.moved) return;
    if (this.looking && this.tell()) return;
    if (this.tool) { this.place(e.shiftKey); return; }
    this.hush();
    this.selected = press.on?.id ?? null;
    if (this.selected) this.sounds.pick();
    this.refresh();
  }

  /** Puts the name on the plant under the magnifier. False when it already has it, so that the next click chooses the piece as always. */
  private tell(): boolean {
    this.cast();
    const seen = this.plantAt(this.ray);
    if (!seen || seen.key === this.told) { this.stopLooking(); return false; }
    this.told = seen.key;
    this.sounds.snap();
    this.onTell(seen);
    return true;
  }

  private stopLooking(): void {
    this.looking = false;
    this.told = null;
    this.still = 0;
    this.element.classList.remove('looking');
    this.onTell(null);
  }

  /** The magnifier comes to who rests over a plant with free hands, and goes when there is no plant any more. */
  private look(free: boolean): void {
    if (!this.looking && (!free || this.still < CURIOUS)) return;
    // A chosen piece is being worked on: there the pointer keeps to its job.
    const plant = free && (!this.selected || this.hovered !== this.selected) ? this.plantAt(this.ray) : null;
    if (plant && !this.looking) { this.looking = true; this.element.classList.add('looking'); }
    else if (!plant && this.looking && !this.press) this.stopLooking();
    // Nothing here to tell: ask again only after another rest.
    if (!plant && !this.looking) this.still = -1;
  }

  private cancelPress(): void {
    this.press = null;
    this.drawing = null;
    if (this.carry?.held || this.pull) this.drop();
    this.refresh();
  }

  /** Takes another one like the chosen piece. */
  another(): void {
    const piece = this.selected ? this.session.world.pieces[this.selected] : undefined;
    if (piece) this.choose(piece.type, null, piece.style);
  }

  // ---- Doing it.

  private place(again: boolean): void {
    const { aim } = this;
    if (!aim) return;
    const problem = this.session.run(aim.command);
    if (problem) { this.say(explain(problem), true); this.sounds.refuse(); return; }
    // Each new house waits for one family.
    if (!again || this.tool === 'house') this.tool = null;
    this.refresh();
  }

  private finishDrawing(moved: boolean, again: boolean): void {
    const type = this.tool!;
    const line = PIECES[type].line === true;
    const points = simplify(line ? this.drawing! : squared(this.drawing!, this.orbit.view.turn), 0.3, !line);
    this.drawing = null;
    if (!moved) { this.place(again); return; }
    const problem = points.length < (line ? 2 : 3) ? ({ code: 'bad-outline' } as const) : this.session.run({ do: 'place', piece: type, style: this.style, ...(line ? drawLine(openEnds(points), PIECES[type].depth) : drawArea(points)) });
    if (problem) { this.say(explain(problem), true); this.sounds.refuse(); } else {
      const gesture = gestureOf(type);
      if (!this.drew[gesture]) { this.drew[gesture] = true; write(DREW, this.drew); }
      if (!again) this.tool = null;
    }
    this.refresh();
  }

  /** A new action makes the last message old. */
  private hush(): void {
    this.message = '';
    this.messageFor = 0;
  }

  private startCarry(id: PieceId, point: THREE.Vector3 | null): void {
    this.hush();
    const pose = poseOf(this.session.world, id);
    this.carry = {
      id,
      rotation: pose.rotation,
      grab: point ? { x: pose.x - point.x, y: point.y, z: pose.z - point.z } : { x: 0, y: height(pose.x, pose.z), z: 0 },
      held: point !== null,
    };
    this.lastSpot = '';
    this.sounds.pick();
    this.refresh();
  }

  private putDown(): void {
    const { aim, carry } = this;
    if (!aim || !carry) return;
    const type = this.session.world.pieces[carry.id]!.type;
    const before = this.session.world;
    const problem = this.session.run(aim.command);
    if (problem) {
      this.say(explain(problem), true);
      this.sounds.refuse();
      if (carry.held) this.drop(); // Slides back to where it was.
      this.refresh();
      return;
    }
    this.carry = null;
    if (this.session.world === before) this.property.release();
    else this.sounds.land(type);
    this.refresh();
  }

  /** Leaves the wall where it was pulled to. */
  private letGo(): void {
    const { pull } = this;
    this.pull = null;
    if (!pull?.command) this.property.release();
    else {
      const problem = this.session.run(pull.command);
      if (problem) { this.say(explain(problem), true); this.property.release(); }
      else this.sounds.land(this.session.world.pieces[pull.id]!.type);
    }
    this.refresh();
  }

  /** Shows the walls following the pointer. A size that does not fit leaves the last good one on show. */
  private trackPull(world: World, pull: Pull): string {
    this.cast();
    const p = this.ground();
    const facing = poseOf(world, pull.id).rotation + frameOf(world.pieces[pull.id]!).turn + FACING[pull.side];
    const by = (p.x - pull.from.x) * Math.sin(facing) + (p.z - pull.from.z) * Math.cos(facing);
    const aim = aimResize(world, pull.id, pull.side, by, { magnet: !(this.freely || this.loose) });
    if (!aim || aim.command.do !== 'resize') return '';
    const { size, problem, command } = aim;
    if (!problem && (!pull.command || Math.abs(command.by - pull.by) > 1e-6)) {
      const tried = apply(world, command);
      if (tried.ok) {
        if (pull.command) this.sounds.pull(pull.side === 'left' || pull.side === 'right' ? size.width : size.depth);
        const poses = Object.keys(tried.world.pieces).map((id) => ({ id, pose: poseOf(tried.world, id) }));
        for (const { id, pose } of poses) this.property.dress(id, lookOf(tried.world, tried.world.pieces[id]!, pose, this.property.storesFor(id)));
        this.property.refit(tried.world.pieces[pull.id]!);
        this.property.hold(poses, false, 0);
        pull.command = command;
        pull.by = command.by;
        const metres = (v: number): string => v.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
        pull.text = `${metres(size.width)} × ${metres(size.depth)} m`;
      }
    }
    const now = pull.command ? apply(world, pull.command) : null;
    this.guides.showOutline(footprintOf(now?.ok ? now.world : world, pull.id), problem !== null);
    return problem ? explain(problem) : '';
  }

  private drop(): void {
    this.drawing = null;
    if (this.pull) { this.pull = null; this.property.release(); }
    if (!this.carry) return;
    this.carry = null;
    this.property.release();
  }

  /** A line over the pieces, for a moment. */
  say(text: string, wrong = false): void {
    this.message = text;
    this.messageFor = 2.6;
    this.report(wrong);
  }

  private report(wrong = false): void {
    const { world } = this.session;
    const piece = this.selected ? world.pieces[this.selected] : undefined;
    const problem = this.pull ? this.pullProblem : (this.tool || this.carry) && this.aim?.problem ? explain(this.aim.problem) : '';
    this.onView({
      tool: this.tool,
      holding: this.inHand,
      selected: piece && !this.carry && !this.pull ? { id: piece.id, type: piece.type, permanent: PIECES[piece.type].permanent === true, repeats: piece.type !== 'house', attached: PIECES[piece.type].kind === 'attached', home: hasInside(piece) } : null,
      styles: this.styles(piece),
      held: this.tool !== null || (this.carry !== null && !this.carry.held),
      turns: this.inHand !== null && PIECES[this.inHand].kind !== 'attached' && !this.carry?.held && !(this.tool && PIECES[this.tool].line),
      draws: this.tool && PIECES[this.tool].kind === 'area' && !this.drew[gestureOf(this.tool)] ? gestureOf(this.tool) : null,
      hint: this.message || problem || this.advice(),
      wrong: this.message ? wrong : problem !== '',
    });
  }

  private styles(chosen: PlacedPiece | undefined): HandsView['styles'] {
    const type = this.tool ?? (this.carry || this.pull ? undefined : chosen?.type);
    const names = type ? stylesOf(type) : [];
    return names.length ? { names, now: this.tool ? this.style : chosen?.style ?? 0 } : null;
  }

  private advice(): string {
    if (this.pull) return this.pull.text;
    if (this.drawing) return this.tool && PIECES[this.tool].line ? `Solte para terminar ${isPath(this.tool) ? 'o caminho' : 'a cerca'}` : 'Solte para fechar o contorno';
    if (this.tool && PIECES[this.tool].kind === 'area') return `${NAMES[this.tool]}: arraste para desenhar, ou clique para o tamanho pronto`;
    const type = this.tool ?? (this.carry ? this.session.world.pieces[this.carry.id]?.type : undefined);
    if (type && PIECES[type].kind === 'attached') return `${NAMES[type]}: encoste em uma parede marcada`;
    if (this.carry?.spin) return 'Arraste em volta para girar';
    if (type) return `${NAMES[type]}: ${this.carry?.held ? 'solte' : 'clique'} para colocar. A rodinha gira, e a borda da tela anda`;
    if (this.selected && this.arrows.length) return 'Puxe as setas para esticar. Arraste a peça para mover';
    if (this.selected) return this.ring ? 'Arraste a peça para mover, ou o anel amarelo para girar' : 'Arraste a peça para mover';
    return Object.keys(this.session.world.pieces).length < 2 ? 'Escolha uma peça para começar' : '';
  }

  /** Something changed: work out the preview again. */
  refresh(): void {
    this.dirty = true;
    this.aim = null;
    this.track();
    this.report();
  }

  /** Brings the preview up to date with the pointer. */
  private track(): void {
    this.dirty = false;
    const { world } = this.session;
    const type = this.tool ?? (this.carry ? world.pieces[this.carry.id]!.type : null);
    this.element.style.cursor = type ? (this.tool && PIECES[this.tool].kind === 'area' ? 'crosshair' : 'grabbing') : this.hovered ? 'pointer' : '';
    this.ghost.root.visible = false;
    const arrows = this.carry || this.tool ? [] : this.arrows;
    this.guides.showArrows(arrows, this.grip / 0.62, this.pull ? arrows.findIndex((a) => a.side === this.pull!.side) : -1);
    if (this.pull) {
      this.guides.hideRing();
      this.guides.hideWalls();
      this.pullProblem = this.trackPull(world, this.pull);
      // The arrow goes along with its wall.
      const held = arrows.findIndex((a) => a.side === this.pull!.side);
      const arrow = arrows[held];
      if (arrow) arrow.at = { x: arrow.at.x + Math.sin(arrow.facing) * this.pull.by, z: arrow.at.z + Math.cos(arrow.facing) * this.pull.by };
      this.guides.showArrows(arrows, this.grip / 0.62, held);
      return;
    }
    const { ring } = this;
    if (ring && (!this.carry || this.carry.spin)) {
      const rotation = this.carry?.spin ? this.spinTo(ring.pose, this.carry.spin) : ring.pose.rotation;
      this.guides.showRing(ring.pose, ring.radius, rotation, this.grip / 0.55);
    } else this.guides.hideRing();
    if (!type) {
      this.guides.hideWalls();
      const shown = this.selected ?? this.hovered;
      if (shown && world.pieces[shown]) this.guides.showOutline(footprintOf(world, shown), false);
      else this.guides.hideOutline();
      return;
    }
    const attached = PIECES[type].kind === 'attached';
    if (attached) this.guides.showWalls(world, type, this.carry?.id ?? null);
    else this.guides.hideWalls();
    this.cast();
    if (this.drawing) {
      this.guides.showOutline(PIECES[this.tool!].line ? this.drawing : squared(this.drawing, this.orbit.view.turn), false, !PIECES[this.tool!].line && this.drawing.length > 2);
      return;
    }
    if (this.tool && !this.pointerHere) { this.guides.hideOutline(); return; }
    this.aim = this.carry ? this.aimCarried(world, this.carry, attached) : this.aimNew(world, type, attached);
    if (this.aim?.command.do === 'place' && this.newOutside) this.aim = { ...this.aim, command: { ...this.aim.command, outside: this.newOutside } };
    const { aim } = this;
    // What the world would be, so the preview already shows the right roof, side and gate.
    const tried = apply(world, aim.command);
    const wrong = aim.problem !== null;
    let piece: PlacedPiece;
    if (this.carry) {
      const { id } = this.carry;
      const real = world.pieces[id]!;
      piece = tried.ok ? tried.world.pieces[id]! : aim.command.do === 'move' && aim.command.spot.on === 'wall' ? { ...real, spot: aim.command.spot } : real;
      if (tried.ok) for (const member of groupOf(tried.world, id)) this.property.dress(member, lookOf(tried.world, tried.world.pieces[member]!, poseOf(tried.world, member), this.property.storesFor(member)));
      this.property.hold([{ id, pose: aim.pose }, ...aim.carried], wrong, LIFT);
    } else {
      const id = `p${world.nextId}`;
      piece = tried.ok ? tried.world.pieces[id]! : { id, type, style: this.style, spot: aim.command.do === 'place' ? aim.command.spot : { on: 'ground', ...aim.pose } };
      this.ghost.wear(lookOf(tried.ok ? tried.world : world, piece, aim.pose));
      this.ghost.setWrong(wrong);
      this.ghost.stand(aim.pose);
      this.ghost.root.position.y += LIFT;
      this.ghost.root.visible = true;
    }
    this.guides.showOutline(outlineOf(piece).map((p) => toWorld(aim.pose, p)), wrong);
    // A click of the magnet when it catches somewhere new.
    const spot = aim.command.do === 'place' || aim.command.do === 'move' ? aim.command.spot : null;
    const caught = !wrong && aim.alignedTo && spot ? (spot.on === 'wall' ? `${spot.host} ${spot.socket} ${spot.offset.toFixed(2)}` : `${aim.alignedTo} ${spot.rotation.toFixed(2)}`) : '';
    if (caught && caught !== this.lastSpot && spot?.on === 'wall') this.sounds.snap();
    this.lastSpot = caught;
  }

  private aimNew(world: World, type: PieceType, attached: boolean): Aim {
    // Pointing at a wall means that wall, not the ground hidden behind it.
    const wall = attached ? this.property.pick(this.ray) : null;
    const at = wall && socketsOf(world.pieces[wall.id]!).length ? wall.point : this.ground();
    return aimPlace(world, type, { x: at.x, z: at.z, rotation: this.rotation }, { magnet: !(this.freely || this.loose), style: this.style });
  }

  /** Follows the pointer around the piece and settles on the marks of the turn key when close. */
  private spinTo(pose: Pose, spin: { from: number; base: number }): number {
    this.cast();
    const p = this.ground();
    const free = spin.base + Math.atan2(p.x - pose.x, p.z - pose.z) - spin.from;
    const mark = Math.round(free / TURN_STEP) * TURN_STEP;
    return !(this.freely || this.loose) && Math.abs(free - mark) < TURN_STEP * 0.25 ? mark : free;
  }

  private aimCarried(world: World, carry: Carry, attached: boolean): Aim {
    if (carry.spin) {
      const pose = poseOf(world, carry.id);
      return aimMove(world, carry.id, { ...pose, rotation: this.spinTo(pose, carry.spin) }, { magnet: false });
    }
    let at: Point;
    if (!this.pointerHere) at = poseOf(world, carry.id);
    else {
      const wall = attached ? this.property.pick(this.ray, groupOf(world, carry.id)) : null;
      if (wall && socketsOf(world.pieces[wall.id]!).length) at = wall.point;
      else {
        const p = this.ground(carry.grab.y);
        at = { x: p.x + carry.grab.x, z: p.z + carry.grab.z };
      }
    }
    const pointer: Pose = { x: at.x, z: at.z, rotation: carry.rotation };
    return aimMove(world, carry.id, pointer, { magnet: !(this.freely || this.loose) });
  }

  update(dt: number): void {
    if (this.asleep) return;
    if (this.messageFor > 0 && (this.messageFor -= dt) <= 0) { this.message = ''; this.report(); }
    this.slideAtEdge(dt);
    this.still += dt;
    if ((this.hoverIn -= dt) <= 0) {
      this.hoverIn = 0.09;
      const free = !this.tool && !this.carry && !this.press && this.pointerHere;
      this.cast();
      const pulling = free && this.overArrow() !== null;
      this.element.classList.toggle('pulling', pulling);
      this.element.classList.toggle('turning', free && this.overRing(this.ground()));
      const over = free ? this.property.pick(this.ray)?.id ?? null : null;
      if (over !== this.hovered) { if (over) this.onHover(); this.hovered = over; this.dirty = true; }
      this.look(free && !pulling && !this.orbit.moving);
    }
    // The camera may move under a still pointer, and the knob keeps its size on screen.
    if (this.dirty || ((this.tool || this.carry || this.selected) && this.orbit.moving)) { this.track(); this.report(this.messageFor > 0 && this.message !== ''); }
  }
}

/** Ramer-Douglas-Peucker: keeps only the corners that matter in a hand drawn line. */
export function simplify(points: readonly Point[], tolerance: number, closed: boolean): Point[] {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || points.length < 3) return [...points];
  const reduce = (from: number, to: number): Point[] => {
    const a = points[from]!;
    const b = points[to]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    let worst = 0;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const p = points[i]!;
      const d = length < 1e-6 ? Math.hypot(p.x - a.x, p.z - a.z) : Math.abs((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) / length;
      if (d > worst) { worst = d; at = i; }
    }
    return worst > tolerance ? [...reduce(from, at), ...reduce(at, to).slice(1)] : [a, b];
  };
  const out = reduce(0, points.length - 1);
  if (closed && out.length > 3 && Math.hypot(first.x - last.x, first.z - last.z) < 0.9) out.pop();
  return out;
}

/** A line that goes from corner to corner stands for the rectangle between them, straight for whoever looks; a line that goes round stays as it was drawn. */
function squared(line: Point[], view: number): Point[] {
  const a = line[0]!;
  const b = line[line.length - 1]!;
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  if (line.length < 2 || long < 2) return line;
  const strays = Math.max(...line.map((p) => Math.abs((p.x - a.x) * (b.z - a.z) - (p.z - a.z) * (b.x - a.x)) / long));
  if (strays > long * 0.2) return line;
  const turn = Math.round(view / (Math.PI / 4)) * (Math.PI / 4);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const across = (b.x - a.x) * c - (b.z - a.z) * s;
  const p = { x: a.x + across * c, z: a.z - across * s };
  return [a, p, b, { x: a.x + b.x - p.x, z: a.z + b.z - p.z }];
}

/** A fence drawn all the way round stops just short of its start, so its ends do not overlap. */
function openEnds(line: Point[]): Point[] {
  const first = line[0]!;
  const last = line[line.length - 1]!;
  const before = line[line.length - 2]!;
  if (line.length < 4 || Math.hypot(last.x - first.x, last.z - first.z) > 0.9) return line;
  const length = Math.hypot(first.x - before.x, first.z - before.z);
  if (length < 1) return line.slice(0, -1);
  const t = 1 - 0.42 / length;
  return [...line.slice(0, -1), { x: before.x + (first.x - before.x) * t, z: before.z + (first.z - before.z) * t }];
}
