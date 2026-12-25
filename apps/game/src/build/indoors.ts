import * as THREE from 'three';
import { aimPartition, aimThing, buildingAt, groupOf, hasInside, homeOf, partitionsOf, poseOf, roomIndex, roomsOf, sizeOf, thingBox, THINGS, toLocal, toWorld, withPartitions } from '@paiol/sim';
import type { FloorType, Home, PaintType, PieceId, Point, RoomSpace, Thing, ThingType } from '@paiol/sim';
import type { Sounds } from '../audio/sounds';
import type { OrbitCamera } from '../render/orbit';
import { FLOOR } from '../world/buildings';
import { furnish } from '../world/furniture';
import { height } from '../world/land';
import { refused } from '../world/property';
import type { Property } from '../world/property';
import type { Session } from './session';
import { stylesOf, THING_NAMES } from './words';

/** What the player holds inside the house. */
export type IndoorTool =
  | { kind: 'thing'; type: ThingType }
  | { kind: 'floor'; floor: FloorType }
  | { kind: 'paint'; paint: PaintType }
  | { kind: 'wall' };

export interface IndoorsView {
  tool: IndoorTool | null;
  /** Name of what is chosen, and whether it can be turned. */
  selected: { name: string; turns: boolean } | null;
  /** The variations of what is in the hand or chosen, and which one it is. Null when there is only one. */
  styles: { names: readonly string[]; now: number } | null;
  /** Something is in the hand, and it can be turned there. */
  held: boolean;
  turns: boolean;
  hint: string;
  wrong: boolean;
}

type Chosen = { id: PieceId; thing: number } | { id: PieceId; wall: number };
interface Drag { from: { x: number; y: number }; on: Chosen | null; grab: Point; moved: boolean }
interface Aimed { id: PieceId; fits: boolean; thing?: Thing; wall?: number }

const CLICK = 6;
const UP = FLOOR + 0.03;
const quarter = (turn: number): 0 | 1 | 2 | 3 => (((turn % 4) + 4) % 4) as 0 | 1 | 2 | 3;

/** The player's hands inside the house: furniture, floors, paint and partitions. */
export class Indoors {
  readonly group = new THREE.Group();
  private house: PieceId | null = null;
  private tool: IndoorTool | null = null;
  private chosen: Chosen | null = null;
  private drag: Drag | null = null;
  private carrying = false;
  private turn = 0;
  /** Variation of the next thing. */
  private style = 0;
  private aimed: Aimed | null = null;
  private dirty = true;
  private here = false;
  private message = '';
  private messageFor = 0;
  private readonly ghost = new THREE.Group();
  private ghostLook = '';
  private ghostWrong = false;
  private readonly glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly plank: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  onView: (view: IndoorsView) => void = () => {};

  constructor(
    private readonly element: HTMLElement,
    private readonly orbit: OrbitCamera,
    private readonly session: Session,
    private readonly property: Property,
    private readonly sounds: Sounds,
  ) {
    const flat = (color: string, opacity: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flat('#ffe08a', 0.42));
    this.plank = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 1).translate(0, 0.525, 0), flat('#ffe9b0', 0.75));
    this.glow.visible = this.plank.visible = this.ghost.visible = false;
    this.group.add(this.glow, this.plank, this.ghost);
    element.addEventListener('pointerdown', (e) => this.down(e), { capture: true });
    element.addEventListener('pointermove', (e) => this.move(e), { capture: true });
    element.addEventListener('pointerup', (e) => this.up(e), { capture: true });
    element.addEventListener('pointercancel', () => { this.drag = null; this.carrying = false; this.refresh(); });
    element.addEventListener('pointerleave', () => { this.here = false; this.dirty = true; });
  }

  get active(): boolean {
    return this.house !== null;
  }

  /** A drag that started on a thing belongs to the thing. */
  get mayDrag(): boolean {
    return !this.drag?.on;
  }

  enter(house: PieceId): void {
    this.house = house;
    this.rest();
  }

  leave(): void {
    this.rest();
    this.house = null;
    this.element.style.cursor = '';
  }

  /** Lets go of everything. Returns false when there was nothing to let go of. */
  rest(): boolean {
    const held = this.tool !== null || this.chosen !== null;
    this.tool = null;
    this.chosen = null;
    this.drag = null;
    this.carrying = false;
    this.message = '';
    this.refresh();
    return held;
  }

  choose(tool: IndoorTool): void {
    const same = JSON.stringify(tool) === JSON.stringify(this.tool);
    this.rest();
    this.tool = same ? null : tool;
    this.style = 0;
    if (this.tool) this.sounds.pick();
    this.refresh();
  }

  /** Another variation, for the thing in the hand or for the chosen one. */
  restyle(style: number): void {
    const { chosen } = this;
    if (this.tool) this.style = style;
    else if (chosen && 'thing' in chosen) {
      const { style: _, ...thing } = homeOf(this.session.world, chosen.id).things[chosen.thing]!;
      this.put(chosen.id, style ? { ...thing, style } : thing, chosen);
    }
    this.sounds.snap();
    this.refresh();
  }

  rotate(way: 1 | -1 = 1): void {
    if (this.tool?.kind === 'thing' || this.carrying) {
      this.turn = quarter(this.turn + way);
      this.sounds.turn();
      this.refresh();
      return;
    }
    const { chosen } = this;
    if (!chosen || !('thing' in chosen)) return;
    const thing = homeOf(this.session.world, chosen.id).things[chosen.thing]!;
    if (THINGS[thing.type].backed) { this.say('Este encosta na parede: arraste para outra', true); return; }
    const aim = aimThing(this.session.world, chosen.id, thing.type, { x: thing.x, z: thing.z, turn: quarter(thing.turn + 1) }, chosen.thing);
    if (!aim.fits) { this.say('Não cabe virado aqui', true); this.sounds.refuse(); return; }
    this.put(chosen.id, { ...aim.thing, ...(thing.style ? { style: thing.style } : {}) }, chosen);
    this.sounds.turn();
  }

  remove(): void {
    const { chosen } = this;
    if (!chosen) return;
    const { world } = this.session;
    const home = homeOf(world, chosen.id);
    this.chosen = null;
    if ('thing' in chosen) this.commit([{ id: chosen.id, home: { ...home, things: home.things.filter((_, i) => i !== chosen.thing) } }]);
    else this.commit([{ id: chosen.id, home: withPartitions(world.pieces[chosen.id]!, home, home.walls.filter((_, i) => i !== chosen.wall)) }]);
    this.sounds.remove();
    this.refresh();
  }

  /** The world changed, by a command or by undo. */
  worldChanged(): void {
    if (!this.house) return;
    const { chosen } = this;
    const { world } = this.session;
    if (chosen) {
      const home = world.pieces[chosen.id] ? homeOf(world, chosen.id) : null;
      if (!home || ('thing' in chosen ? !home.things[chosen.thing] : home.walls[chosen.wall] === undefined)) this.chosen = null;
    }
    this.refresh();
  }

  /** The middle of what is chosen, for its menu to float over it. */
  get chosenAt(): THREE.Vector3 | null {
    const { chosen } = this;
    if (!chosen || this.carrying) return null;
    const home = homeOf(this.session.world, chosen.id);
    const pose = poseOf(this.session.world, chosen.id);
    const thing = 'thing' in chosen ? home.things[chosen.thing] : null;
    const local = thing ?? ('wall' in chosen ? { x: home.walls[chosen.wall]!, z: 0 } : { x: 0, z: 0 });
    const at = toWorld(pose, local);
    return new THREE.Vector3(at.x, height(pose.x, pose.z) + UP + (thing ? 2.1 : 1.3), at.z);
  }

  // ---- The pointer.

  private aimRay(e: PointerEvent): void {
    const box = this.element.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.here = true;
    this.dirty = true;
  }

  private floorPoint(): Point {
    const pose = poseOf(this.session.world, this.house!);
    this.ray.setFromCamera(this.pointer, this.orbit.camera);
    const { origin, direction } = this.ray.ray;
    const t = (height(pose.x, pose.z) + UP - origin.y) / direction.y;
    return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
  }

  private get buildings(): PieceId[] {
    const { world } = this.session;
    return groupOf(world, this.house!).filter((id) => hasInside(world.pieces[id]!));
  }

  /** The thing or partition under the pointer. */
  private pick(): Chosen | null {
    this.ray.setFromCamera(this.pointer, this.orbit.camera);
    let best: { chosen: Chosen; far: number } | null = null;
    for (const [id, view] of this.property.homes) {
      view.things.forEach((group, i) => {
        const hit = this.ray.intersectObject(group, true)[0];
        if (hit && (!best || hit.distance < best.far)) best = { chosen: { id, thing: i }, far: hit.distance };
      });
    }
    if (best) return (best as { chosen: Chosen }).chosen;
    const { world } = this.session;
    const at = buildingAt(world, this.buildings, this.floorPoint());
    if (!at) return null;
    const walls = partitionsOf(world.pieces[at.id]!);
    const wall = walls.findIndex((x) => Math.abs(x - at.at.x) < 0.3);
    return wall < 0 ? null : { id: at.id, wall };
  }

  private down(e: PointerEvent): void {
    if (!this.active) return;
    this.sounds.wake();
    this.aimRay(e);
    if (e.button !== 0 || !e.isPrimary || e.shiftKey && !this.tool) { this.drag = { from: { x: e.clientX, y: e.clientY }, on: null, grab: { x: 0, z: 0 }, moved: false }; return; }
    const on = this.tool ? null : this.pick();
    let grab = { x: 0, z: 0 };
    if (on && 'thing' in on) {
      const thing = homeOf(this.session.world, on.id).things[on.thing]!;
      const at = toWorld(poseOf(this.session.world, on.id), thing);
      const p = this.floorPoint();
      grab = { x: at.x - p.x, z: at.z - p.z };
    }
    this.drag = { from: { x: e.clientX, y: e.clientY }, on, grab, moved: false };
  }

  private move(e: PointerEvent): void {
    if (!this.active) return;
    this.aimRay(e);
    const { drag } = this;
    if (!drag || drag.moved || Math.hypot(e.clientX - drag.from.x, e.clientY - drag.from.y) <= CLICK) return;
    drag.moved = true;
    if (!drag.on) return;
    this.chosen = drag.on;
    this.carrying = true;
    if ('thing' in drag.on) this.turn = homeOf(this.session.world, drag.on.id).things[drag.on.thing]!.turn;
    this.sounds.pick();
    this.report();
  }

  private up(e: PointerEvent): void {
    if (!this.active) return;
    const { drag } = this;
    this.drag = null;
    if (!drag || !e.isPrimary) return;
    this.aimRay(e);
    if (e.button === 2 && !drag.moved) { this.rest(); return; }
    if (e.button !== 0) return;
    if (this.carrying) { this.drop(); return; }
    if (drag.moved) return;
    if (this.tool) { this.use(e.shiftKey); return; }
    this.message = '';
    this.chosen = drag.on;
    if (this.chosen) this.sounds.pick();
    this.refresh();
  }

  private drop(): void {
    this.track();
    const { aimed, chosen } = this;
    this.carrying = false;
    if (chosen && aimed?.fits) {
      if (aimed.thing) this.put(aimed.id, aimed.thing, chosen);
      else if (aimed.wall !== undefined && 'wall' in chosen) {
        const { world } = this.session;
        const home = homeOf(world, chosen.id);
        this.commit([{ id: chosen.id, home: { ...home, walls: home.walls.map((x, i) => (i === chosen.wall ? aimed.wall! : x)) } }]);
      }
      this.sounds.land('bench');
    } else this.sounds.refuse();
    this.refresh();
  }

  /** Uses the tool where the pointer is. */
  private use(again: boolean): void {
    this.track();
    const { tool, aimed } = this;
    if (!tool || !aimed) return;
    const { world } = this.session;
    const home = homeOf(world, aimed.id);
    if (!aimed.fits) { this.say(tool.kind === 'wall' ? 'Não sobra espaço para dois cômodos aqui' : 'Não cabe aqui', true); this.sounds.refuse(); return; }
    if (tool.kind === 'thing') {
      this.put(aimed.id, aimed.thing!, null);
      this.sounds.land('bench');
      if (!again) this.tool = null;
    } else if (tool.kind === 'wall') {
      this.commit([{ id: aimed.id, home: withPartitions(world.pieces[aimed.id]!, home, [...home.walls, aimed.wall!]) }]);
      this.sounds.land('room');
      if (!again) this.tool = null;
    } else {
      const room = roomIndex(world.pieces[aimed.id]!, aimed.wall!);
      const change = tool.kind === 'floor' ? { floor: tool.floor } : { paint: tool.paint };
      this.commit([{ id: aimed.id, home: { ...home, rooms: home.rooms.map((r, i) => (i === room ? { ...r, ...change } : r)) } }]);
      this.sounds.snap();
    }
    this.refresh();
  }

  /** Puts a thing down, taking it from where it was. */
  private put(id: PieceId, thing: Thing, from: Chosen | null): void {
    const { world } = this.session;
    const target = homeOf(world, id);
    if (from && 'thing' in from && from.id === id) {
      this.commit([{ id, home: { ...target, things: target.things.map((t, i) => (i === from.thing ? thing : t)) } }]);
      return;
    }
    const homes = [{ id, home: { ...target, things: [...target.things, thing] } }];
    if (from && 'thing' in from) {
      const old = homeOf(world, from.id);
      homes.push({ id: from.id, home: { ...old, things: old.things.filter((_, i) => i !== from.thing) } });
      this.chosen = { id, thing: target.things.length };
    }
    this.commit(homes);
  }

  private commit(homes: { id: PieceId; home: Home }[]): void {
    this.message = '';
    this.session.run({ do: 'furnish', homes });
  }

  private say(text: string, wrong = false): void {
    this.message = text;
    this.messageFor = 2.4;
    this.report(wrong);
  }

  private refresh(): void {
    this.dirty = true;
    this.aimed = null;
    if (this.house) this.track();
    this.report();
  }

  // ---- The preview.

  private show(id: PieceId, box: RoomSpace, wrong: boolean): void {
    const pose = poseOf(this.session.world, id);
    const at = toWorld(pose, { x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2 });
    this.glow.position.set(at.x, height(pose.x, pose.z) + UP + 0.04, at.z);
    this.glow.rotation.y = pose.rotation;
    this.glow.scale.set(box.x1 - box.x0, 1, box.z1 - box.z0);
    this.glow.material.color.set(wrong ? '#e2583c' : '#ffe08a');
    this.glow.visible = true;
  }

  private track(): void {
    this.dirty = false;
    this.glow.visible = this.plank.visible = this.ghost.visible = false;
    const { world } = this.session;
    if (!this.house || !world.pieces[this.house]) return;
    for (const view of this.property.homes.values()) for (const thing of view.things) thing.visible = true;
    const { tool, chosen, carrying } = this;
    const busy = tool !== null || carrying;
    const over = !busy && this.here && !this.drag ? this.pick() : null;
    this.element.style.cursor = busy ? 'grabbing' : over ? 'pointer' : '';
    if (!busy) {
      const shown = chosen ?? over;
      if (!shown) return;
      const home = homeOf(world, shown.id);
      if ('thing' in shown) this.show(shown.id, thingBox(home.things[shown.thing]!), false);
      else this.showWall(shown.id, home.walls[shown.wall]!, false);
      return;
    }
    if (!this.here) return;
    const p = this.floorPoint();
    const grab = carrying ? this.drag?.grab ?? { x: 0, z: 0 } : { x: 0, z: 0 };
    const wanted = { x: p.x + grab.x, z: p.z + grab.z };
    const at = buildingAt(world, this.buildings, wanted) ?? buildingAt(world, this.buildings, p);
    const moving = carrying ? chosen : null;
    if (moving && 'wall' in moving) {
      const piece = world.pieces[moving.id]!;
      const aim = aimPartition(piece, toLocal(poseOf(world, moving.id), p).x, moving.wall);
      this.aimed = { id: moving.id, wall: aim.x, fits: aim.fits };
      this.showWall(moving.id, aim.x, !aim.fits);
      return;
    }
    const held = moving ? homeOf(world, moving.id).things[moving.thing]! : null;
    const type = held ? held.type : tool?.kind === 'thing' ? tool.type : null;
    const style = held ? held.style ?? 0 : this.style;
    if (moving) this.property.homes.get(moving.id)!.things[moving.thing]!.visible = false;
    if (type) {
      this.wear(type, style);
      this.ghost.visible = true;
      if (!at) {
        const pose = poseOf(world, this.house);
        this.aimed = moving ? null : { id: this.house, fits: false };
        this.paint(true);
        this.ghost.position.set(wanted.x, height(pose.x, pose.z) + UP, wanted.z);
        this.ghost.rotation.y = pose.rotation + (this.turn * Math.PI) / 2;
        return;
      }
      const aim = aimThing(world, at.id, type, { ...at.at, turn: quarter(this.turn) }, moving?.id === at.id ? moving.thing : -1);
      const pose = poseOf(world, at.id);
      const spot = toWorld(pose, aim.thing);
      this.aimed = { id: at.id, thing: style ? { ...aim.thing, style } : aim.thing, fits: aim.fits };
      this.ghost.position.set(spot.x, height(pose.x, pose.z) + UP, spot.z);
      this.ghost.rotation.y = pose.rotation + (aim.thing.turn * Math.PI) / 2;
      this.paint(!aim.fits);
      this.show(at.id, thingBox(aim.thing), !aim.fits);
      return;
    }
    if (!at) return;
    const piece = world.pieces[at.id]!;
    if (tool?.kind === 'wall') {
      const aim = aimPartition(piece, at.at.x);
      this.aimed = { id: at.id, wall: aim.x, fits: aim.fits };
      this.showWall(at.id, aim.x, !aim.fits);
      return;
    }
    this.aimed = { id: at.id, wall: at.at.x, fits: true };
    this.show(at.id, roomsOf(piece)[roomIndex(piece, at.at.x)]!, false);
  }

  private showWall(id: PieceId, x: number, wrong: boolean): void {
    const pose = poseOf(this.session.world, id);
    const at = toWorld(pose, { x, z: 0 });
    this.plank.position.set(at.x, height(pose.x, pose.z) + UP, at.z);
    this.plank.rotation.y = pose.rotation;
    this.plank.scale.z = sizeOf(this.session.world.pieces[id]!).depth - 0.3;
    this.plank.material.color.set(wrong ? '#e2583c' : '#ffe9b0');
    this.plank.visible = true;
  }

  private wear(type: ThingType, style: number): void {
    const look = `${type} ${style}`;
    if (this.ghostLook === look) return;
    this.ghostLook = look;
    this.ghost.clear();
    this.ghost.add(...furnish(type, style));
    this.ghostWrong = false;
  }

  private paint(wrong: boolean): void {
    if (wrong === this.ghostWrong) return;
    this.ghostWrong = wrong;
    for (const child of this.ghost.children) {
      const mesh = child as THREE.Mesh;
      const own = (mesh.userData.own ??= mesh.material) as THREE.Material;
      mesh.material = wrong ? refused : own;
    }
  }

  private get hint(): string {
    const { tool, chosen, carrying } = this;
    if (carrying) return 'Solte onde quiser. R gira';
    if (tool?.kind === 'thing') return `${THING_NAMES[tool.type]}: clique para colocar${THINGS[tool.type].backed ? '' : '. R gira'}`;
    if (tool?.kind === 'floor') return 'Clique no cômodo que vai ganhar este piso';
    if (tool?.kind === 'paint') return 'Clique no cômodo que vai ganhar esta cor';
    if (tool?.kind === 'wall') return 'Clique onde vai a parede';
    if (chosen) return 'Arraste para mudar de lugar';
    return 'Arraste um móvel para mudar de lugar, ou escolha algo novo';
  }

  private report(wrong = false): void {
    const { chosen } = this;
    if (!this.house) return;
    let selected: IndoorsView['selected'] = null;
    let styles: IndoorsView['styles'] = null;
    const offer = (type: ThingType, now: number): void => { const names = stylesOf(type); if (names.length) styles = { names, now }; };
    if (this.tool?.kind === 'thing') offer(this.tool.type, this.style);
    if (chosen && !this.carrying) {
      const thing = 'thing' in chosen ? homeOf(this.session.world, chosen.id).things[chosen.thing] : null;
      if (thing) offer(thing.type, thing.style ?? 0);
      selected = thing ? { name: THING_NAMES[thing.type], turns: !THINGS[thing.type].backed } : { name: 'Parede', turns: false };
    }
    const misfit = this.aimed !== null && !this.aimed.fits;
    const text = this.message || (misfit ? 'Não cabe aqui' : this.hint);
    this.onView({ tool: this.tool, selected, styles, held: this.tool !== null, turns: this.tool?.kind === 'thing' && !THINGS[this.tool.type].backed, hint: text, wrong: wrong || (!this.message && misfit) });
  }

  update(dt: number): void {
    if (!this.house) return;
    if (this.messageFor > 0 && (this.messageFor -= dt) <= 0) { this.message = ''; this.report(); }
    if (this.dirty || (this.orbit.moving && (this.tool || this.carrying))) { this.track(); if (!this.message) this.report(); }
  }
}
