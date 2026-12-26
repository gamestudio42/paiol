import * as THREE from 'three';
import { goesToSchool, HOLIDAYS, householdsOf, lightAt, membersOf, monthOf, routineOf, schoolAt, schoolIn, seasonOf, yearFor } from '@paiol/ano';
import type { Farm, Tool, Year } from '@paiol/ano';
import { Person } from '@paiol/gente-bichos';
import type { Gesture, Look } from '@paiol/gente-bichos';
import { PLAY, seesawAt, swingAt } from '@paiol/pecas-novas';
import { poseOf, toWorld } from '@paiol/sim';
import type { PieceId, PlacedPiece, Point, Pose, World } from '@paiol/sim';
import { createRng } from '../core/random';
import { Builder } from './builder';
import { FLOOR } from './buildings';
import { wayIn } from './household';
import type { Motion, Post, Who } from './household';
import { height } from './land';
import { dryWay } from './stream';
import { DARK_WOOD, WOOD } from './palette';
import type { Property } from './property';
import type { WalkMap } from './walk';

/** She lives at the school, so she belongs to no family. */
const TEACHER: Look = {
  body: 'woman', skin: '#8a5a3a', hair: '#1f1712', cut: 'bun', nose: 'broad', skirt: 0.62, sleeves: 'long', collar: 'ruffle',
  top: '#f6efe0', bottom: '#3f4d63', hem: '#c8433a', belt: '#c8433a', flower: '#e2476a', earrings: '#e6b04a', feet: 'shoes',
};
const NAME = 'Adelaide';

/** Children do not walk further than this for a game. */
const NEAR = 48;
/** Room around the middle of the class in the open, and of the ring. */
const ROOM = 2.7;
/** Up to the threshold, by the steps of the school. */
const DOOR = { x: 0, z: 1.9 } as const;
const STEP = { x: 0, z: 2.95 } as const;
/** The bench in front of it. */
const BENCH = { x: -2.9, z: 2.72 } as const;
/** In the open: rows of benches before the blackboard, which stands at -z. */
const ROWS = [-0.1, 0.85, 1.8] as const;
const SEATS = [-0.35, 0.35, -1.05, 1.05] as const;
const BOARD = { x: 0.25, z: -2 } as const;

interface Pupil { readonly k: number; readonly one: number; readonly who: Who }
interface Place { readonly x: number; readonly z: number; readonly y?: number; readonly turn: number; readonly gesture: Gesture; readonly tool?: Tool; readonly inside?: true }
type Play = Omit<Post, 'who' | 'one'>;

const over = (pose: Pose, x: number, z: number, turn = 0): Post['at'] => {
  const p = toWorld(pose, { x, z });
  return { ...p, y: height(p.x, p.z), turn: pose.rotation + turn };
};

/** The school at work: the teacher, the class in the open and what the children play at recess. */
export class SchoolPlace {
  readonly group = new THREE.Group();
  /** Something to tell the player. */
  onTell: (news: string) => void = () => {};
  private readonly teacher = new Person(TEACHER, 1);
  private readonly class = new THREE.Group();
  private readonly ball: THREE.Mesh;
  private world: World | null = null;
  private walk: WalkMap | null = null;
  private school: PieceId | null = null;
  /** A free stretch of ground by the school. */
  private open: Pose | null = null;
  private told = '';
  private posts: Post[][] = [];
  /** A school that was just built, until it is told. */
  private news = false;
  private wanted: Place | null = null;
  private way: (Point & { y?: number })[] = [];
  private readonly at = { x: 0, y: 0, z: 0, turn: 0 };
  private hasClass = false;
  /** Pieces where someone moved since the last frame. */
  private readonly played = new Set<PieceId>();
  private game: { id: PieceId; pose: Pose } | null = null;
  /** Seconds of play: the ball lies still without players. */
  private run = 0;
  private time = 0;

  constructor(private readonly property: Property) {
    const b = new Builder(createRng(77));
    for (const z of ROWS) {
      b.box(2.9, 0.07, 0.3, WOOD[1], 0, 0.43, z);
      for (const x of [-1.2, 1.2]) b.box(0.08, 0.42, 0.26, DARK_WOOD, x, 0.2, z);
    }
    const { z } = BOARD;
    for (const s of [-1, 1]) b.beam([-0.9 + s * 0.62, -0.05, z + 0.12], [-0.9 + s * 0.5, 1.95, z - 0.06], 0.035, DARK_WOOD);
    b.beam([-0.9, -0.05, z - 0.7], [-0.9, 1.9, z - 0.1], 0.03, DARK_WOOD);
    b.box(1.5, 0.95, 0.05, WOOD[2], -0.9, 1.35, z).box(1.38, 0.83, 0.03, '#35463f', -0.9, 1.35, z + 0.02);
    // The first letters.
    const chalk = (x0: number, y0: number, x1: number, y1: number): void => { b.beam([-0.9 + x0, 1.35 + y0, z + 0.045], [-0.9 + x1, 1.35 + y1, z + 0.045], 0.014, '#fffaf0', 4); };
    chalk(-0.52, -0.05, -0.4, 0.27); chalk(-0.28, -0.05, -0.4, 0.27); chalk(-0.47, 0.07, -0.33, 0.07);
    chalk(-0.1, -0.05, -0.1, 0.27); chalk(-0.1, 0.27, 0.06, 0.2); chalk(0.06, 0.2, -0.1, 0.12); chalk(-0.1, 0.12, 0.09, 0.03); chalk(0.09, 0.03, -0.1, -0.05);
    chalk(0.5, 0.24, 0.3, 0.27); chalk(0.3, 0.27, 0.25, 0.11); chalk(0.25, 0.11, 0.3, -0.05); chalk(0.3, -0.05, 0.5, -0.02); chalk(-0.5, -0.22, 0.5, -0.22);
    this.class.add(b.mesh());
    this.class.visible = false;
    const rag = new Builder(createRng(5));
    rag.ball(0.15, '#e8dcc0', 0, 0, 0, [1, 1, 1], 1);
    for (const [x, y, zz, c] of [[0.07, 0.07, 0.07, '#c8433a'], [-0.08, -0.03, 0.08, '#3f6fb0'], [0, 0.06, -0.1, '#e6b04a'], [0.02, -0.1, -0.04, '#3f7f5a']] as const) rag.ball(0.09, c, x, y, zz, [1, 1, 1], 0);
    this.ball = rag.mesh();
    this.ball.visible = false;
    this.teacher.root.visible = false;
    this.group.add(this.teacher.root, this.class, this.ball);
  }

  settle(world: World, walk: WalkMap, quiet: boolean): void {
    this.world = world;
    this.walk = walk;
    this.told = '';
    const school = Object.values(world.pieces).find((p) => p.type === 'school') ?? null;
    if (school && !this.school && !quiet) this.news = true;
    if (!school) this.news = false;
    const isNew = school?.id !== this.school;
    this.school = school?.id ?? null;
    this.open = school ? this.clearing(school) : null;
    if (isNew || quiet) this.wanted = null;
    const field = school && this.around(school, 'ball-field')[0];
    this.game = field ? { id: field.id, pose: poseOf(world, field.id) } : null;
  }

  /** The nearest pieces of a type that a child can walk to from the school. */
  private around(school: PlacedPiece, type: PlacedPiece['type']): PlacedPiece[] {
    const from = poseOf(this.world!, school.id);
    const far = (p: PlacedPiece): number => { const at = poseOf(this.world!, p.id); return Math.hypot(at.x - from.x, at.z - from.z); };
    return Object.values(this.world!.pieces).filter((p) => p.type === type && far(p) < NEAR).sort((a, b) => far(a) - far(b));
  }

  /** Flat and free, in front of the school or beside it. The class looks at the school. */
  private clearing(school: PlacedPiece): Pose | null {
    const pose = poseOf(this.world!, school.id);
    for (const [x, z] of [[0, 7.4], [-3.5, 7.4], [3.5, 7.4], [8, 1], [-8, 1], [0, 10], [8, 5.5], [-8, 5.5], [0, -7.2]] as const) {
      const spot = { ...toWorld(pose, { x, z }), rotation: pose.rotation };
      const free = [0.35, 0.7, 1].every((r) => Array.from({ length: 10 }, (_, i) => i * 0.628).every((a) => this.walk!.isFree({ x: spot.x + Math.sin(a) * ROOM * r, z: spot.z + Math.cos(a) * ROOM * r })));
      if (free) return spot;
    }
    return null;
  }

  /** What each family's children do at school now, in the order of `householdsOf`. Cheap to call on every frame. */
  follow(year: Year, farm: Farm): readonly (readonly Post[])[] {
    const { light } = lightAt(year.seconds);
    const now = `${year.months} ${year.days} ${light} ${year.families.map((f) => `${f.name}${f.house}`).join()}`;
    if (now === this.told) return this.posts;
    this.told = now;
    this.posts = [];
    const school = this.school ? this.world!.pieces[this.school] : undefined;
    if (!school || schoolIn(farm) !== school.id) { this.show(null, false); return this.posts; }
    const homes = householdsOf(year, farm);
    if (this.news) {
      this.news = false;
      const pupils = homes.some(({ family }) => membersOf(family, year.months).some(({ person }) => goesToSchool(person, year.months)));
      this.onTell(!pupils ? 'Escola pronta, à espera das crianças' : HOLIDAYS.includes(monthOf(year.months)) ? 'Escola pronta: aulas em fevereiro' : `A professora ${NAME} chegou`);
    }
    const pose = poseOf(this.world!, school.id);
    const day = light === 'day' ? schoolAt(year, farm) : null;
    // In the dry months the class is in the open.
    const outside = seasonOf(monthOf(year.months)) === 'dry' ? this.open : null;
    if (!day) {
      const early = light === 'day' && year.days < 2 && !HOLIDAYS.includes(monthOf(year.months));
      this.show(light !== 'day' ? null : early ? this.place(pose, 1.35, 3.35, 0, 'wave') : this.place(pose, BENCH.x, BENCH.z, 0, 'sit', 'book'), false);
      return this.posts;
    }
    const pupils: Pupil[] = homes.flatMap((home, k) => routineOf(yearFor(year, home), home.farm).filter((a) => a.task === 'school').map(({ one, who }) => ({ k, one, who })));
    this.posts = homes.map(() => []);
    const give = ({ k, one, who }: Pupil, play: Play): void => { this.posts[k]!.push({ ...play, who, one, when: 'school' }); };
    if (day.part === 'lesson') {
      pupils.forEach((pupil, i) => give(pupil, outside ? this.seat(school.id, outside, i) : this.indoors(school, pose)));
      this.show(pupils.length ? (outside ? this.place(outside, BOARD.x, BOARD.z, 0, 'talk') : null) : this.place(pose, BENCH.x, BENCH.z, 0, 'sit', 'book'), outside !== null && pupils.length > 0);
      return this.posts;
    }
    const ring = this.recess(school, year.months, pupils, give);
    this.show(ring && this.open ? { ...this.place(this.open, 0, 0, 0, 'clap') } : this.place(pose, 1.35, 3.35, 0, 'rest'), false);
    return this.posts;
  }

  private place(pose: Pose, x: number, z: number, turn: number, gesture: Gesture, tool?: Tool): Place {
    const at = over(pose, x, z, turn);
    return { x: at.x, z: at.z, turn: at.turn, gesture, ...(tool ? { tool } : {}) };
  }

  /** In by the door; from outside nobody is seen. */
  private indoors(school: PlacedPiece, pose: Pose): Play {
    const lift = (p: Point): { x: number; y: number; z: number } => ({ ...toWorld(pose, p), y: height(pose.x, pose.z) + FLOOR });
    return { chore: 'away', piece: school.id, access: wayIn(this.world!, school)!, inside: [lift(STEP)], at: { ...lift(DOOR), turn: pose.rotation + Math.PI }, taste: 1, tool: null, stay: 90 };
  }

  private seat(piece: PieceId, open: Pose, i: number): Play {
    const row = Math.floor(i / SEATS.length);
    // When the benches are full, the others stand behind.
    const [x, z] = row < ROWS.length ? [SEATS[i % SEATS.length]!, ROWS[row]!] : [-1.4 + ((i - 12) % 5) * 0.7, 2.55 + Math.floor((i - 12) / 5) * 0.6];
    const at = over(open, x, z, Math.PI);
    return { chore: row < ROWS.length ? 'sit' : 'rest', piece, access: at, at, taste: 1, tool: null, stay: 90 };
  }

  /** Shares the children out, two by two, among what there is to play with; the others make a ring. Says whether there is one. */
  private recess(school: PlacedPiece, months: number, pupils: readonly Pupil[], give: (pupil: Pupil, play: Play) => void): boolean {
    const spots = [
      this.game ? Array.from({ length: 8 }, (_, i) => this.player(this.game!, i)) : [],
      ...this.around(school, 'playground').slice(0, 2).map((p) => this.rides(p)),
      ...this.around(school, 'library').slice(0, 1).map((p) => this.readers(p)),
    ].filter((list) => list.length);
    // Each month another pair begins, so nobody always gets the swing.
    const left = pupils.map((_, i) => pupils[(i + months) % pupils.length]!);
    for (let turn = months; left.length && spots.some((list) => list.length); turn++) {
      const list = spots[turn % spots.length]!;
      // Nobody goes on a seesaw alone.
      if (list.length > 2 && left.length === 1 && list[0]!.pair) list.splice(0, 2);
      for (const { play } of list.splice(0, 2)) { const pupil = left.shift(); if (pupil) give(pupil, play); }
    }
    left.forEach((pupil, i) => give(pupil, this.dancer(school, i, left.length)));
    return left.length > 0;
  }

  private player({ id, pose }: { id: PieceId; pose: Pose }, i: number): { play: Play; pair?: true } {
    const start = over(pose, (i % 2 ? 1 : -1) * (1 + i * 0.4), (i % 3) - 1);
    // Everyone runs after the ball, each one a little later and to a side.
    const side = (i % 2 ? 1 : -1) * (0.45 + Math.floor(i / 2) * 0.3);
    const moves = (): Motion => {
      this.played.add(id);
      const t = this.run - 0.3 - i * 0.22;
      const [a, b] = [ballAt(t), ballAt(t + 0.05)];
      const [dx, dz] = [(b.x - a.x) / 0.05, (b.z - a.z) / 0.05];
      const pace = Math.hypot(dx, dz) || 1;
      const at = over(pose, a.x + (dz / pace) * side, a.z - (dx / pace) * side, Math.atan2(dx, dz));
      return { ...at, gesture: 'walk', pace };
    };
    return { play: { chore: 'walk', piece: id, access: start, at: start, taste: 1, tool: null, stay: 90, moves } };
  }

  private rides(piece: PlacedPiece): { play: Play; pair?: true }[] {
    const pose = poseOf(this.world!, piece.id);
    const access = wayIn(this.world!, piece)!;
    const ground = height(pose.x, pose.z);
    const { swings, seesaw, hopscotch } = PLAY;
    const clock = (): number => { this.played.add(piece.id); return this.property.clockOf(piece.id); };
    const lively = (): number => this.property.lively.get(piece.id) ?? 0;
    const base = (x: number, z: number, turn: number, chore: Post['chore'], moves: () => Motion): Play => ({ chore, piece: piece.id, access, at: over(pose, x, z, turn), taste: 1, tool: null, stay: 90, moves });
    return [
      ...swings.xs.map((x) => ({ play: base(x, swings.z, 0, 'swing', () => {
        const t = clock();
        const tilt = swingAt(t, lively());
        const long = swings.rope + 0.32;
        const p = toWorld(pose, { x, z: swings.z - 0.06 - Math.sin(tilt) * long });
        // The legs kick to the time of the rope.
        return { ...p, y: ground + swings.y - Math.cos(tilt) * long, turn: pose.rotation, tilt, t: (t * 1.9) / 1.75 };
      }) })),
      ...([-1, 1] as const).map((s) => ({ pair: true as const, play: base(seesaw.x + s * seesaw.out, seesaw.z, (-s * Math.PI) / 2, 'sit', () => {
        const a = seesawAt(clock(), lively());
        const p = toWorld(pose, { x: seesaw.x + s * seesaw.out * Math.cos(a), z: seesaw.z });
        return { ...p, y: ground + seesaw.y + s * seesaw.out * Math.sin(a) - 0.36, turn: pose.rotation - (s * Math.PI) / 2 };
      }) })),
      { play: base(hopscotch.from - 0.4, hopscotch.z, Math.PI / 2, 'dance', () => {
        clock();
        const { from, to, z } = hopscotch;
        const u = (this.time % 9) / 9;
        const there = u < 0.6;
        const k = there ? u / 0.6 : (1 - u) / 0.4;
        const at = over(pose, from - 0.35 + (to - from + 0.35) * k, there ? z : z + 0.55 * Math.sin(Math.min(1, k * 4, (1 - k) * 4) * 1.57), there ? Math.PI / 2 : -Math.PI / 2);
        return { ...at, y: at.y + (there ? Math.abs(Math.sin(k * Math.PI * 7)) * 0.13 : 0), gesture: there ? 'caper' : 'walk', pace: 1.1 };
      }) },
    ];
  }

  private readers(piece: PlacedPiece): { play: Play; pair?: true }[] {
    const pose = poseOf(this.world!, piece.id);
    const access = wayIn(this.world!, piece)!;
    return PLAY.readers.map((x) => ({ play: { chore: 'sit', piece: piece.id, access, at: over(pose, x, PLAY.bench, 0), taste: 1, tool: 'book', stay: 90 } }));
  }

  private dancer(school: PlacedPiece, i: number, count: number): Play {
    const { open } = this;
    if (!open) {
      const at = over(poseOf(this.world!, school.id), -3 + (i % 8) * 0.85, 4.3 + Math.floor(i / 8) * 0.8, i % 2 ? 0.6 : -0.6);
      return { chore: 'talk', piece: school.id, access: at, at, taste: 1, tool: null, stay: 90 };
    }
    const r = Math.min(ROOM - 0.2, 1.1 + count * 0.12);
    const spot = (a: number): Motion => over(open, Math.sin(a) * r, Math.cos(a) * r, a + Math.PI);
    const start = (i / count) * Math.PI * 2;
    const at = spot(start);
    return { chore: 'dance', piece: school.id, access: at, at, taste: 1, tool: null, stay: 90, moves: () => spot(start + this.time * 0.22) };
  }

  /** Where the teacher should be; null is inside. */
  private show(place: Place | null, hasClass: boolean): void {
    this.hasClass = hasClass;
    if (hasClass && this.open) {
      const { x, z, rotation } = this.open;
      this.class.position.set(x, height(x, z), z);
      this.class.rotation.y = rotation;
    }
    const { school, world, walk } = this;
    if (!school || !world || !walk || !world.pieces[school]) { this.teacher.root.visible = false; this.wanted = null; return; }
    const pose = poseOf(world, school);
    const y = height(pose.x, pose.z) + FLOOR;
    const goal: Place = place ?? { ...toWorld(pose, DOOR), y, turn: pose.rotation, gesture: 'rest', inside: true };
    const before = this.wanted;
    this.wanted = goal;
    if (!before) { Object.assign(this.at, { x: goal.x, z: goal.z, y: goal.y ?? height(goal.x, goal.z), turn: goal.turn }); this.way = []; return; }
    if (Math.hypot(before.x - goal.x, before.z - goal.z) < 0.05) return;
    const entry = wayIn(world, world.pieces[school]!)!;
    const step = { ...toWorld(pose, STEP), y };
    const from = before.inside && !this.way.length ? entry : { x: this.at.x, z: this.at.z };
    this.way = [
      ...(before.inside && !this.way.length ? [step] : []),
      ...(walk.path(from, goal.inside ? entry : goal) ?? dryWay(from, entry)),
      ...(goal.inside ? [step, { x: goal.x, z: goal.z, y }] : [{ x: goal.x, z: goal.z }]),
    ];
  }

  update(time: number, dt: number, haste: number): void {
    this.time = time;
    this.class.visible = this.hasClass;
    const { game, property, played } = this;
    for (const piece of Object.values(this.world?.pieces ?? {})) {
      if (piece.type !== 'playground') continue;
      const now = property.lively.get(piece.id) ?? 0;
      property.lively.set(piece.id, now + ((played.has(piece.id) ? 1 : 0) - now) * Math.min(1, dt * 1.2));
    }
    this.ball.visible = game !== null;
    if (game) {
      if (played.has(game.id)) this.run += dt;
      const { x, z } = ballAt(this.run);
      const p = toWorld(game.pose, { x, z });
      const hop = played.has(game.id) ? Math.abs(Math.sin(this.run * 3.1)) ** 1.5 * 0.35 : 0;
      this.ball.position.set(p.x, height(p.x, p.z) + 0.15 + hop, p.z);
      this.ball.rotation.set(this.run * 5, this.run * 0.7, 0);
    }
    played.clear();
    this.moveTeacher(time, dt, haste);
  }

  private moveTeacher(time: number, dt: number, haste: number): void {
    const { at, teacher, wanted, way } = this;
    if (!wanted) return;
    let left = 1.5 * dt * haste;
    const turnTo = (want: number): void => { at.turn += Math.atan2(Math.sin(want - at.turn), Math.cos(want - at.turn)) * Math.min(1, dt * 7); };
    while (way.length && left > 0) {
      const next = way[0]!;
      const [dx, dz] = [next.x - at.x, next.z - at.z];
      const far = Math.hypot(dx, dz);
      if (far > 0.05) turnTo(Math.atan2(dx, dz));
      const go = far <= left ? 1 : left / far;
      at.x += dx * go;
      at.z += dz * go;
      left -= far;
      if (go === 1) way.shift();
    }
    const there = !way.length;
    if (there) turnTo(wanted.turn);
    const y = (there ? wanted.y : way[0]!.y) ?? height(at.x, at.z);
    at.y += (y - at.y) * Math.min(1, dt * 7);
    teacher.root.visible = !(there && wanted.inside);
    teacher.root.position.set(at.x, at.y, at.z);
    teacher.root.rotation.y = at.turn;
    teacher.hold(there ? wanted.tool ?? null : null);
    teacher.pose(there ? wanted.gesture : 'walk', time, { pace: 1.5 * haste });
  }
}

/** The way of the ball over the field: never twice the same, and never out of it. */
function ballAt(t: number): Point {
  const { x, z } = PLAY.field;
  return { x: x * 0.86 * Math.sin(t * 0.31) * Math.cos(t * 0.13), z: z * 0.8 * Math.sin(t * 0.53 + 0.6) };
}
