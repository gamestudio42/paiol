import * as THREE from 'three';
import { LIMB } from './beast-body';

/** Radius of the ring that the back of a sleeping cat makes, in metres. */
const RING = 0.088;
/** Sides of a face longer than this are cut in two, so that a straight back can be bent. */
const LONGEST = 0.05;

const rise = (from: number, to: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - from) / (to - from))); return u * u * (3 - 2 * u); };

/**
 * A cat asleep in a ball, made from the shape of the same cat on its feet: the back goes round, the nose meets the tail
 * and the legs are under it, out of sight. The bones are too few to do that with a pose.
 */
export function curled(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const from = shape.getAttribute('position') as THREE.BufferAttribute;
  const paint = shape.getAttribute('color') as THREE.BufferAttribute;
  const bones = shape.getAttribute('skinIndex') as THREE.BufferAttribute;
  const shares = shape.getAttribute('skinWeight') as THREE.BufferAttribute;
  const boneOf = (i: number): number => { let k = 0; for (let j = 1; j < 4; j++) if (shares.getComponent(i, j) > shares.getComponent(i, k)) k = j; return bones.getComponent(i, k); };
  const position: number[] = [];
  const color: number[] = [];

  const bend = ({ x, y, z }: THREE.Vector3, tail: boolean): readonly [number, number, number] => {
    const turn = z / RING;
    let r = RING - x * (tail ? 1.1 : 1.5);
    let up = (y - 0.155) * 1.3;
    if (tail) {
      // Down to the ground and around the outside, over the nose.
      const along = rise(-0.17, -0.27, z);
      up = up * (1 - along) + (0.028 + y - (0.24 + (-0.18 - z) * 0.75)) * along;
      r += 0.035 * along;
    } else {
      const head = rise(0.1, 0.2, z);
      up -= 0.115 * head;
      r += 0.004 * head;
    }
    return [-r * Math.cos(turn), Math.max(0.002, up), r * Math.sin(turn)];
  };
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, tail: boolean, paintOf: readonly number[]): void => {
    const sides = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)];
    const most = Math.max(...sides);
    if (most > LONGEST) {
      const [p, q, o] = most === sides[0] ? [a, b, c] : most === sides[1] ? [b, c, a] : [c, a, b];
      const middle = p.clone().lerp(q, 0.5);
      face(p, middle, o, tail, paintOf);
      face(middle, q, o, tail, paintOf);
      return;
    }
    for (const p of [a, b, c]) { position.push(...bend(p, tail)); color.push(...paintOf); }
  };
  for (let i = 0; i < from.count; i += 3) {
    const bone = boneOf(i);
    if (bone >= LIMB.leg && bone < LIMB.tail) continue;
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(from, i + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    face(a, b, c, bone >= LIMB.tail, [paint.getX(i), paint.getY(i), paint.getZ(i)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}
