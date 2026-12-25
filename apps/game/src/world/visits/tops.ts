import * as THREE from 'three';
import { footprintOf, poseOf } from '@paiol/sim';
import type { PieceId, PieceType, Point, World } from '@paiol/sim';
import { isNewPiece, NEW_PIECES } from '@paiol/pecas-novas';
import { height } from '../land';
import { outlineDistance } from '../wear';

/** Metres between the points of a top that are measured. */
const CELL = 0.5;
const TREES: readonly PieceType[] = ['mango-tree', 'big-tree', 'orange-tree'];
const ROOFS: readonly PieceType[] = ['house', 'paiol', 'store', 'shed'];
/** Lower than this it is a bush. */
const LEAST = 2.2;

const isTree = (type: PieceType): boolean => TREES.includes(type) || (isNewPiece(type) && NEW_PIECES[type].group === 'orchard' && Math.max(NEW_PIECES[type].width, NEW_PIECES[type].depth) <= 1);

/** The crown of a tree that the player planted, or a roof: something to climb and to sit on. */
export class Top {
  readonly x: number;
  readonly z: number;
  /** How high it is in the middle. */
  readonly y: number;
  /** How far it goes to the sides. */
  readonly reach: number;
  private readonly known = new Map<string, number | null>();
  private readonly area: Point[];

  private constructor(readonly id: PieceId, readonly tree: boolean, world: World, private readonly topOf: (id: PieceId, x: number, z: number) => number | null) {
    ({ x: this.x, z: this.z } = poseOf(world, id));
    this.y = this.at(this.x, this.z) ?? 0;
    this.area = footprintOf(world, id);
    this.reach = tree ? Math.max(1, Math.min(4.5, (this.y - height(this.x, this.z)) * 0.6)) : Math.min(...this.area.map((p) => Math.hypot(p.x - this.x, p.z - this.z))) * 0.8;
  }

  /** What there is to climb close to a point, in an order that changes a little each time. Measured one by one, as they are asked for. */
  static *around(world: World, topOf: (id: PieceId, x: number, z: number) => number | null, at: { x: number; z: number }, within: number): Generator<Top> {
    const near = Object.entries(world.pieces).filter(([, p]) => ROOFS.includes(p.type) || isTree(p.type)).map(([id, p]) => {
      const pose = poseOf(world, id);
      const far = Math.hypot(pose.x - at.x, pose.z - at.z);
      return { id, tree: isTree(p.type), far, rank: far + Math.random() * 14 };
    }).filter((o) => o.far < within).sort((a, b) => a.rank - b.rank).slice(0, 5);
    for (const { id, tree } of near) {
      const top = new Top(id, tree, world, topOf);
      if (top.y - height(top.x, top.z) > LEAST) yield top;
    }
  }

  private corner(i: number, j: number): number | null {
    const key = `${i} ${j}`;
    let y = this.known.get(key);
    if (y === undefined) this.known.set(key, (y = this.topOf(this.id, i * CELL, j * CELL)));
    return y;
  }

  /** The height at a point, evened out, or null outside of it. */
  at(x: number, z: number): number | null {
    const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const [u, v] = [x / CELL - i, z / CELL - j];
    const [a, b, c, d] = [this.corner(i, j), this.corner(i + 1, j), this.corner(i, j + 1), this.corner(i + 1, j + 1)];
    if (a === null || b === null || c === null || d === null) return null;
    const even = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    // Over the leaves that stand out, and not down between them.
    return this.tree ? (even + Math.max(a, b, c, d) * 2) / 3 + 0.08 : even;
  }

  /** Which way is up there: out of the slope, but not wholly. */
  lean(x: number, z: number): THREE.Vector3 {
    const y = this.at(x, z);
    const [ax, az] = [this.at(x + CELL, z), this.at(x, z + CELL)];
    if (y === null || ax === null || az === null) return new THREE.Vector3(0, 1, 0);
    return new THREE.Vector3((y - ax) / CELL, 1, (y - az) / CELL).normalize().add(new THREE.Vector3(0, 0.6, 0)).normalize();
  }

  /** From the middle to where its walls end, to one side. */
  foot(turn: number): number {
    let d = 0;
    while (outlineDistance(this.area, this.x + Math.sin(turn) * d, this.z + Math.cos(turn) * d) < 0) d += 0.2;
    return d;
  }

  /** Where it ends to one side, a little in from the edge. */
  edge(turn: number): THREE.Vector3 {
    let last = new THREE.Vector3(this.x, this.y, this.z);
    for (let d = CELL; d < 9; d += CELL / 2) {
      const [x, z] = [this.x + Math.sin(turn) * d, this.z + Math.cos(turn) * d];
      const y = this.at(x, z);
      // Under the crown and down the wall is no longer the top.
      if (y === null || y < last.y - 1.2) break;
      last = new THREE.Vector3(x, y, z);
    }
    return last;
  }
}
