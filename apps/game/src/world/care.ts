import * as THREE from 'three';
import { babyOf, birthsAt, blessingAt, carrierOf, companyAt, headOf, healerOf, herbDay, membersOf, midwifeOf, newbornsAt, schoolAt } from '@paiol/ano';
import type { Household, Light, Member, Someone, Year } from '@paiol/ano';
import { poseOf, sizeOf, toWorld } from '@paiol/sim';
import type { PieceId, Point, Pose, World } from '@paiol/sim';
import { buildNewPiece } from '@paiol/pecas-novas';
import { choppingSpot, wayIn } from './household';
import type { Chore, Post } from './household';
import { height } from './land';
import { newKit } from './looks';
import type { WalkMap } from './walk';

/** What a family has on the ground, as `Crew` in `life.ts` keeps it. */
interface Ground { readonly world: World; readonly posts: readonly Post[] }

const BED = 'herb-bed';
const FRONT = 1.2;
const CORNERS = [[0, 0], [-1, 0], [1, 0], [-1, 0.6], [1, 0.6], [-1, -0.6], [1, -0.6], [0, FRONT]] as const;

/** The herbs of the healer. If the player made a bed of tea herbs, it is that one; if not, she plants a small one near the house. */
export class HerbBed {
  readonly group = new THREE.Group();
  private pose: Pose | null = null;
  private made: PieceId | null = null;

  constructor() {
    this.group.add(...buildNewPiece(BED, newKit));
    this.group.visible = false;
  }

  settle(world: World, walk: WalkMap): void {
    const own = Object.values(world.pieces).find((p) => p.type === BED);
    this.made = own?.id ?? null;
    if (own) { this.pose = poseOf(world, own.id); return; }
    const fits = (pose: Pose): boolean => CORNERS.every(([x, z]) => walk.isFree(toWorld(pose, { x, z })));
    // It is not in the way: whoever builds there makes her plant somewhere else.
    if (!this.pose || !fits(this.pose)) this.pose = this.search(world, walk, fits);
    if (!this.pose) return;
    this.group.position.set(this.pose.x, height(this.pose.x, this.pose.z), this.pose.z);
    this.group.rotation.y = this.pose.rotation;
  }

  private search(world: World, walk: WalkMap, fits: (pose: Pose) => boolean): Pose | null {
    const house = Object.values(world.pieces).find((p) => p.type === 'house');
    if (!house) return null;
    const home = poseOf(world, house.id);
    const { width, depth } = sizeOf(house);
    const [door, wood] = [wayIn(world, house), choppingSpot(world, walk)];
    const clear = ({ x, z }: Point): boolean => [door, wood].every((p) => !p || Math.hypot(p.x - x, p.z - z) > 3);
    for (let out = 1.6; out < 9; out += 1.2) {
      for (const [x, z] of [[-width / 2 - out, 0.4], [width / 2 + out, 0.4], [-width / 2 - out, depth / 2 + 1], [width / 2 + out, depth / 2 + 1], [-width / 2 - out, -depth / 2], [width / 2 + out, -depth / 2]] as const) {
        const pose = { ...toWorld(home, { x, z }), rotation: home.rotation };
        if (clear(pose) && fits(pose)) return pose;
      }
    }
    return null;
  }

  show(year: Year): void {
    this.group.visible = this.made === null && this.pose !== null && year.months > 0 && healerOf(year) !== null;
  }

  /** A can of water, and then a few leaves for the basket. */
  posts(): Omit<Post, 'who'>[] {
    const { pose } = this;
    if (!pose || (!this.made && !this.group.visible)) return [];
    const at = toWorld(pose, { x: 0, z: FRONT });
    const spot = { piece: this.made ?? BED, access: at, at: { ...at, y: height(at.x, at.z), turn: pose.rotation + Math.PI }, taste: 1, stay: 9, errand: 'herbs' as const };
    return [{ ...spot, chore: 'water', tool: 'watering-can' }, { ...spot, chore: 'pick', tool: 'basket' }];
  }
}

/**
 * Who is where because of a baby or of the healer: posts by family, in the order of `homes`. It goes before the work
 * of whoever has a part in it, and it is only for the eye. The work of the month does not wait for them.
 */
export function careOf(homes: readonly Household[], grounds: readonly Ground[], year: Year, light: Light, herbs: HerbBed): Post[][] {
  const calls: Post[][] = homes.map(() => []);
  const people = homes.map((h) => membersOf(h.family, year.months));
  const homeOf = (house: PieceId | null): number => homes.findIndex((h) => (h.neighbour?.house ?? null) === house);
  const send = (k: number, member: Member | undefined, posts: readonly Omit<Post, 'who'>[]): void => {
    if (!member || calls[k]!.some((p) => p.one === member.one)) return;
    calls[k]!.push(...posts.map((p) => ({ ...p, who: member.who, one: member.one })));
  };
  const sendOne = (who: Someone | null, posts: readonly Omit<Post, 'who'>[]): void => {
    const k = who ? homeOf(who.house) : -1;
    if (k >= 0) send(k, people[k]!.find((m) => m.one === who!.one), posts);
  };
  /** Before the door of a house: `out` from it and `side` to the right of who comes out. */
  const before = (k: number, side: number, out: number, away: boolean, errand: Post['errand'], chore: Chore = 'rest', tool: Post['tool'] = null): Omit<Post, 'who'>[] => {
    const { world } = grounds[k]!;
    const house = Object.values(world.pieces).find((p) => p.type === 'house');
    const door = house && wayIn(world, house);
    if (!house || !door) return [];
    const { rotation } = poseOf(world, house.id);
    const at = { x: door.x + Math.cos(rotation) * side + Math.sin(rotation) * out, z: door.z - Math.sin(rotation) * side + Math.cos(rotation) * out };
    return [{ chore, piece: house.id, access: at, at: { ...at, y: height(at.x, at.z), turn: rotation + (away ? 0 : Math.PI) }, taste: 1, tool, stay: 60, errand }];
  };

  birthsAt(year).forEach((birth, i) => {
    const k = homeOf(birth.house);
    if (k < 0) return;
    const { posts } = grounds[k]!;
    const [away] = before(k, 0, -0.6, false, 'birth', 'away');
    const bed = posts.find((p) => p.when === 'sleep' && p.who === 'mother');
    const stove = posts.find((p) => p.inside && p.chore === 'reach' && p.who === 'mother' && !p.when);
    const inside = (post: Post | undefined): Omit<Post, 'who'>[] => (post ? [{ ...post, tool: null, stay: 60, errand: 'birth' }] : away ? [away] : []);
    if (!i) sendOne(midwifeOf(year), inside(stove).map((p) => ({ ...p, tool: 'basket' })));
    send(k, people[k]!.find((m) => m.one === birth.mother), inside(bed));
    const wed = homes[k]!.family.people[birth.mother]?.wed;
    send(k, people[k]!.find((m) => m.one !== birth.mother && (birth.baby.mother === undefined ? m.person.kin === 'father' : m.person.wed === wed)), before(k, 0.9, 0.2, true, 'birth'));
  });
  if (light !== 'day') return calls;

  for (const { house, mother } of newbornsAt(year)) {
    const k = homeOf(house);
    if (k < 0) continue;
    send(k, people[k]!.find((m) => m.one === mother), before(k, 0, 0.1, true, 'newborn'));
    [1, 2].slice(0, homes.length - 1).forEach((next, i) => {
      const from = (k + next) % homes.length;
      const goes = people[from]!.find((m) => m.who === 'grandmother') ?? people[from]!.find((m) => m.who === 'mother') ?? people[from]![0];
      send(from, goes, before(k, i ? 0.75 : -0.7, 1.35, false, 'visit', i ? 'talk' : 'rest', i ? null : 'basket'));
    });
  }

  for (const { guest, host } of companyAt(year)) {
    const [from, to] = [homeOf(guest), homeOf(host)];
    if (from < 0 || to < 0) continue;
    const old = (list: readonly Member[]): Member | undefined => list.find((m) => m.who === 'grandmother');
    // The children go too, once school is over.
    const small = (list: readonly Member[]): Member | undefined => (schoolAt(year, homes[0]!.farm) ? undefined : list.find((m) => m.who === 'child'));
    const [callers, family] = [people[from]!, people[to]!];
    const lead = callers.find((m) => m.who === 'mother') ?? headOf(callers);
    send(to, family.find((m) => m.who === 'mother') ?? headOf(family) ?? undefined, before(to, 0, 0.1, true, 'hosting', 'serve', 'tray'));
    send(from, lead ?? undefined, before(to, -0.75, 1.4, false, 'company', 'talk'));
    send(from, old(callers) ?? callers.find((m) => m.who === 'father' && m !== lead), before(to, 0.75, 1.4, false, 'company', 'rest'));
    // The children play a little to the side.
    send(from, small(callers), before(to, 2.1, 1.5, false, 'company', 'dance'));
    send(to, small(family), before(to, 2.1, 0.4, true, 'hosting', 'dance'));
  }

  const blessing = blessingAt(year);
  const k = blessing ? homeOf(blessing.house) : -1;
  if (k >= 0) {
    sendOne(healerOf(year), before(k, 0, 1.25, false, 'blessing', 'bless'));
    const { family } = homes[k]!;
    const baby = babyOf(family, year.months);
    send(k, (baby && carrierOf(people[k]!, baby)) ?? people[k]!.find((m) => m.who === 'child') ?? people[k]!.find((m) => m.who === 'mother'), before(k, 0, 0.2, true, 'newborn'));
  } else if (herbDay(year)) sendOne(healerOf(year), herbs.posts());
  return calls;
}
