import * as THREE from 'three';
import { groupOf, poseOf, socketsOf, suits, toWorld } from '@paiol/sim';
import type { PieceId, PieceType, Point, World } from '@paiol/sim';
import { height } from '../world/land';

/** Flat ribbons on the ground: the outline of a piece, the walls that take one, a line being drawn. */
class Ribbon {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

  constructor(color: string, private readonly width: number) {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.mesh.renderOrder = 5;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  draw(lines: readonly (readonly Point[])[], closed: boolean): void {
    const at: number[] = [];
    const half = this.width / 2;
    for (const line of lines) {
      const last = closed ? line.length : line.length - 1;
      for (let i = 0; i < last; i++) {
        const a = line[i]!;
        const b = line[(i + 1) % line.length]!;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length < 1e-4) continue;
        // Short stretches follow the ground; ends overlap to close the corners.
        const parts = Math.max(1, Math.ceil(length / 0.9));
        const ux = (b.x - a.x) / length;
        const uz = (b.z - a.z) / length;
        for (let k = 0; k < parts; k++) {
          const t0 = (k / parts) * length - (k ? 0 : half);
          const t1 = ((k + 1) / parts) * length + (k === parts - 1 ? half : 0);
          const p = (t: number, side: number): [number, number, number] => {
            const x = a.x + ux * t - uz * half * side;
            const z = a.z + uz * t + ux * half * side;
            return [x, height(x, z) + 0.09, z];
          };
          at.push(...p(t0, -1), ...p(t1, -1), ...p(t1, 1), ...p(t0, -1), ...p(t1, 1), ...p(t0, 1));
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.mesh.visible = at.length > 0;
  }

  hide(): void { this.mesh.visible = false; }
}

/** A flat double arrow along z, cream with a dark edge. */
function arrow(): THREE.Group {
  const shape = (grow: number): THREE.ShapeGeometry => {
    const s = new THREE.Shape();
    const g = grow;
    s.moveTo(0, 0.78 + g * 1.6).lineTo(0.42 + g * 1.4, 0.22 - g * 0.4).lineTo(0.15 + g, 0.22 - g * 0.4).lineTo(0.15 + g, -0.22 + g * 0.4).lineTo(0.42 + g * 1.4, -0.22 + g * 0.4);
    s.lineTo(0, -0.78 - g * 1.6).lineTo(-0.42 - g * 1.4, -0.22 + g * 0.4).lineTo(-0.15 - g, -0.22 + g * 0.4).lineTo(-0.15 - g, 0.22 - g * 0.4).lineTo(-0.42 - g * 1.4, 0.22 - g * 0.4);
    s.closePath();
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  };
  const group = new THREE.Group();
  ([[0.09, '#3b2a1c', 7], [0, '#fff6e2', 8]] as const).forEach(([grow, color, order]) => {
    const mesh = new THREE.Mesh(shape(grow), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    mesh.renderOrder = order;
    group.add(mesh);
  });
  group.visible = false;
  return group;
}

export class Guides {
  readonly group = new THREE.Group();
  private readonly outline = new Ribbon('#fff3c9', 0.13);
  private readonly walls = new Ribbon('#ffd23e', 0.2);
  private readonly ring = new Ribbon('#ffd23e', 0.16);
  private readonly arrows: THREE.Group[] = [];
  private readonly knob = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10).scale(1, 0.45, 1), new THREE.MeshBasicMaterial({ color: '#ffd23e', transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));

  constructor() {
    this.ring.mesh.material.depthTest = false; // Seen through the piece, so it can always be grabbed.
    this.ring.mesh.renderOrder = this.knob.renderOrder = 6;
    this.knob.visible = false;
    for (let i = 0; i < 4; i++) this.arrows.push(arrow());
    this.group.add(...this.arrows, this.outline.mesh, this.walls.mesh, this.ring.mesh, this.knob);
  }

  showOutline(area: readonly Point[], wrong: boolean, closed = true): void {
    this.outline.mesh.material.color.set(wrong ? '#ff5a3c' : '#fff3c9');
    this.outline.draw([area], closed);
  }

  /** The ring that turns a piece, with a knob on the side its front faces. */
  showRing(centre: Point, radius: number, rotation: number, scale: number): void {
    const line = Array.from({ length: 48 }, (_, i): Point => ({ x: centre.x + Math.sin((i / 48) * Math.PI * 2) * radius, z: centre.z + Math.cos((i / 48) * Math.PI * 2) * radius }));
    this.ring.draw([line], true);
    const x = centre.x + Math.sin(rotation) * radius;
    const z = centre.z + Math.cos(rotation) * radius;
    this.knob.position.set(x, height(x, z) + 0.12, z);
    this.knob.scale.setScalar(scale);
    this.knob.visible = true;
  }

  /** Arrows on the sides that can be pulled. */
  showArrows(places: readonly { at: Point; facing: number }[], scale: number, held: number): void {
    this.arrows.forEach((one, i) => {
      const place = places[i];
      one.visible = place !== undefined && (held < 0 || held === i);
      if (!place) return;
      one.position.set(place.at.x, height(place.at.x, place.at.z) + 0.14, place.at.z);
      one.rotation.y = place.facing;
      one.scale.setScalar(scale * (held === i ? 1.2 : 1));
    });
  }

  hideRing(): void {
    this.ring.hide();
    this.knob.visible = false;
  }

  hideOutline(): void { this.outline.hide(); }

  /** Marks every wall where `type` can lean. */
  showWalls(world: World, type: PieceType, moving: PieceId | null): void {
    const without = moving ? groupOf(world, moving) : [];
    const lines = Object.values(world.pieces).filter((p) => !without.includes(p.id)).flatMap((piece) => {
      const pose = poseOf(world, piece.id);
      return socketsOf(piece).filter((s) => suits(type, s)).map((s) => {
        const c = Math.cos(s.facing);
        const n = Math.sin(s.facing);
        const end = (along: number): Point => toWorld(pose, { x: s.x + c * along + n * 0.35, z: s.z - n * along + c * 0.35 });
        return [end(-s.length / 2 + 0.2), end(s.length / 2 - 0.2)];
      });
    });
    this.walls.draw(lines, false);
  }

  hideWalls(): void { this.walls.hide(); }
}
