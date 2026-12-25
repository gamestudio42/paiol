import * as THREE from 'three';
import { GARDEN_PLANTS, gardenLook, monthOf, SECONDS_PER_MONTH, treeLook } from '@paiol/ano';
import type { Month, Year } from '@paiol/ano';
import { isNewPiece, NEW_PIECES, seasonOf } from '@paiol/pecas-novas';
import type { PieceId, PieceType, World } from '@paiol/sim';
import { NAMES } from '../build/words';
import { plantNear } from '../world/garden';
import type { Property } from '../world/property';
import type { WildPeppers } from '../world/wild-peppers';
import { GREENS, TURNS } from './calendar';

/** A plant that has something to tell: its name, how it is now and where the tag hangs. */
export interface Seen {
  /** The same for the same plant. */
  readonly key: string;
  readonly name: string;
  readonly now: string;
  readonly top: THREE.Vector3;
}

const SEASONS = { leaves: '', flowers: 'em flor', fruit: 'com fruta no pé', bare: 'descansando, sem folha' } as const;
const grown = (size: number, ripe: number): string => (ripe >= 1 ? 'no ponto de colher' : ripe > 0 ? 'quase no ponto' : size < 0.3 ? 'brotando' : 'crescendo');

function treeNow(type: PieceType, month: Month): string | null {
  if (type === 'mango-tree' || type === 'orange-tree') return SEASONS[treeLook(type, month) ?? 'leaves'];
  if (type === 'flowers' || type === 'big-tree') return '';
  if (!isNewPiece(type) || !['orchard', 'garden'].includes(NEW_PIECES[type].group)) return null;
  return SEASONS[seasonOf(type, month)];
}

/** What a ray finds among the plants, or null when nothing there is a plant. */
export function plantUnder(ray: THREE.Raycaster, world: World, year: Year, property: Property, wild: WildPeppers): Seen | null {
  const hit = property.pick(ray);
  const bush = wild.pick(ray);
  if (bush && (!hit || bush.distance < ray.ray.origin.distanceTo(hit.point))) {
    return { key: `cumari ${bush.top.x}`, name: 'Pimenta-cumari', now: bush.bears ? 'nasceu sozinha, cheia de pimenta' : 'nasceu sozinha', top: bush.top };
  }
  if (!hit) return null;
  const { type } = world.pieces[hit.id]!;
  const top = hit.point.clone();
  if (type === 'garden') return inGarden(hit.id, top, year, property);
  if (type === 'field') {
    const field = year.fields[hit.id];
    if (!field?.crop) return null;
    const ready = field.stage === 'waiting' || field.stage === 'harvest';
    return { key: hit.id, name: TURNS[field.crop], now: ready ? 'no ponto de colher' : field.growth < 0.15 ? 'brotando' : field.growth > 0.8 ? 'quase no ponto' : 'crescendo', top };
  }
  const now = treeNow(type, monthOf(year.months));
  return now === null ? null : { key: hit.id, name: (NAMES as Record<string, string>)[type]!, now, top };
}

function inGarden(id: PieceId, at: THREE.Vector3, year: Year, property: Property): Seen | null {
  const body = property.bodyOf(id);
  const near = body && plantNear(body, at);
  if (!near) return null;
  const { size, ripe } = gardenLook(near.plant, monthOf(year.months) - 1 + year.seconds / SECONDS_PER_MONTH - near.late);
  return size > 0.02 ? { key: `${id} ${GARDEN_PLANTS.indexOf(near.plant)}`, name: GREENS[near.plant], now: grown(size, ripe), top: near.at } : null;
}
