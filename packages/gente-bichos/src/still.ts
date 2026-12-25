import * as THREE from 'three';

/**
 * Freezes whoever is under `root`, in the pose they are in, into one painted shape without bones. For images of clay,
 * and for whoever is drawn many times at once. `root` may be posed, moved and sized, and does not have to be in a scene.
 */
export function still(...roots: readonly THREE.Object3D[]): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const side = new THREE.Vector3();
  const across = new THREE.Vector3();
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const shape = o.geometry as THREE.BufferGeometry;
      const from = shape.getAttribute('position') as THREE.BufferAttribute;
      const paint = shape.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < from.count; i += 3) {
        corners.forEach((v, k) => {
          v.fromBufferAttribute(from, i + k);
          if (o instanceof THREE.SkinnedMesh) o.applyBoneTransform(i + k, v);
          v.applyMatrix4(o.matrixWorld);
          position.push(v.x, v.y, v.z);
          color.push(paint.getX(i + k), paint.getY(i + k), paint.getZ(i + k));
        });
        const [a, b, c] = corners;
        side.subVectors(b, a).cross(across.subVectors(c, a)).normalize();
        for (let k = 0; k < 3; k++) normal.push(side.x, side.y, side.z);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return g;
}
