import * as THREE from 'three';
import { monthOf, raisedOf } from '@paiol/ano';
import type { Farm, Year } from '@paiol/ano';
import { toWorld, poseOf, DOOR_X, sizeOf } from '@paiol/sim';
import type { PieceType, World } from '@paiol/sim';
import { windowGlow } from '../render/glow';
import type { Daylight } from '../render/daylight';
import { storesOf } from '../year/stores';
import { createRng } from '../core/random';
import { FENCE } from './boundary';
import type { Sight } from './bowing';
import { Builder } from './builder';
import { buildFence, buildGate } from './buildings';
import type { Growing } from './crops';
import { createGreenery } from './greenery';
import type { Greenery } from './greenery';
import { Festival } from './festival';
import { clearingsOf } from './clearings';
import { footprints } from './household';
import { Lamps } from './lamps';
import { createLand, height, PLACE } from './land';
import { createLife } from './life';
import type { Life } from './life';
import { Property } from './property';
import { Troop } from './troop';
import { WalkMap } from './walk';
import { Wear } from './wear';
import { season, windTime } from './wind';

export interface Farmstead {
  scene: THREE.Group;
  greenery: Greenery;
  property: Property;
  life: Life;
  festival: Festival;
  troop: Troop;
  /** Shows a state of the world: pieces, ground and the people who live there. */
  show(world: World, quiet?: boolean): void;
  /** Dust and all, when a part of the church is ready. */
  stir(type: PieceType): void;
  /** The year moves on: fields, stores, trees and what the family does. */
  live(year: Year, farm: Farm, atOnce?: boolean): void;
  /** `sight` while the player has a piece in the hand. */
  update(time: number, dt: number, turn: number, sight: Sight | null, haste: number, light: Daylight): void;
}

const { gate } = PLACE;
/** How dry the grass is, January to December. */
const DRYNESS = [0, 0, 0.05, 0.15, 0.35, 0.55, 0.75, 0.95, 0.8, 0.25, 0.05, 0];

/** The field over the fence keeps the usual calendar: planted in October, picked in April. */
function neighbourCorn(month: number): Growing {
  const age = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2][month - 1]!;
  const growth = [0.05, 0.3, 0.65, 0.9, 1, 1, 1][age] ?? 0;
  const standing = age <= 6;
  return { crop: 'corn', height: standing ? growth : 0, gold: age === 5 ? 0.7 : age === 6 ? 1 : 0, richness: 0.8, dug: standing ? 1 : 0.4, sown: 1, picked: standing ? 0 : 1, weeds: standing ? 0 : 0.4 };
}

/** Puts the whole place together: land, plants, what the player built and who lives in it. */
export function createFarmstead(): Farmstead {
  const scene = new THREE.Group();
  const b = new Builder(createRng(2025));
  buildFence(b, FENCE, height);
  b.at(gate.x, height(gate.x, gate.z), gate.z, 0.04, () => buildGate(b));
  const greenery = createGreenery();
  const property = new Property();
  const life = createLife();
  const festival = new Festival();
  const troop = new Troop();
  const wear = new Wear();
  const lamps = new Lamps();
  const land = createLand();
  scene.add(land.mesh, b.mesh(), greenery.group, property.group, life.group, festival.group, troop.group, lamps.group);
  let before: World | null = null;
  // One lamp at the door and one for the fire: windows glow on their own.
  const lamp = new THREE.PointLight('#ffb45e', 0, 17, 1.6);
  const fire = new THREE.PointLight('#ffb765', 0, 19, 1.6);
  scene.add(lamp, fire);
  /** Clearings already open. */
  let cleared: string[] = [];
  let hasFire = false;
  let month = 0;
  let stocked = '';

  return {
    scene,
    greenery,
    property,
    life,
    festival,
    troop,
    show(world, quiet = false) {
      const known = before;
      before = world;
      const open = clearingsOf(world);
      const news = open.filter((c) => !cleared.includes(c.id));
      cleared = open.map((c) => c.id);
      land.clear(open, quiet);
      greenery.clear(open, quiet);
      property.show(world, quiet);
      if (!quiet) for (const { x, z, width, depth } of news) property.puff(x, z, width * 0.8, depth * 0.8);
      const walk = new WalkMap(world);
      const { marks, paths } = footprints(world, walk);
      wear.draw(marks, paths, quiet);
      const fresh = Object.keys(world.pieces).filter((id) => !known?.pieces[id]);
      life.settle(world, walk, fresh, quiet);
      festival.settle(world, walk);
      lamps.settle(world);
      troop.settle(walk, quiet);
      const pieces = Object.values(world.pieces);
      const house = pieces.find((p) => p.type === 'house');
      if (house) {
        const p = toWorld(poseOf(world, house.id), { x: DOOR_X, z: sizeOf(house).depth / 2 + 1.1 });
        lamp.position.set(p.x, height(p.x, p.z) + 2.5, p.z);
      }
      const bonfire = pieces.find((p) => p.type === 'bonfire');
      hasFire = bonfire !== undefined;
      if (bonfire) {
        const p = poseOf(world, bonfire.id);
        fire.position.set(p.x, height(p.x, p.z) + 1.3, p.z);
      }
      stocked = '';
    },
    stir: (type) => property.stir(type),
    live(year, farm, atOnce = false) {
      property.grow(year, atOnce);
      life.work(year, farm);
      festival.follow(year);
      troop.follow(year);
      const now = `${year.months} ${year.days} ${Math.floor(raisedOf(year) * 2)} ${year.church.patron}`;
      if (now === stocked) return;
      stocked = now;
      property.stock(storesOf(year, farm));
      if (month === monthOf(year.months)) return;
      month = monthOf(year.months);
      greenery.setMonth(monthOf(year.months));
      greenery.corn.aim(neighbourCorn(month), atOnce);
    },
    update(time, dt, turn, sight, haste, light) {
      const flicker = 0.9 + 0.1 * Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1);
      lamp.intensity = light.night * 20;
      fire.intensity = hasFire ? light.night * 20 * flicker : 0;
      windowGlow.value = light.night;
      lamps.update(light.night);
      season.wet.value = light.wet;
      const dry = DRYNESS[month - 1] ?? 0;
      season.dry.value += (dry - season.dry.value) * (dt ? 1 - Math.exp(-dt * 0.5) : 1);
      greenery.corn.update(dt);
      greenery.update(dt, sight);
      land.update();
      windTime.value = time;
      festival.update(time, dt, haste, light.night);
      troop.update(time, dt, haste);
      property.mood.ringing = festival.ringing;
      property.mood.night = light.night > 0.45;
      property.update(dt, turn);
      life.open = property.isOpen;
      life.update(time, dt, haste, light.night > 0.8);
      wear.update(dt);
    },
  };
}
