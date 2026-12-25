import * as THREE from 'three';

/** Bones of a person. The front is +z, so the right hand is at -x. */
export const BONE = { hips: 0, chest: 1, head: 2, armR: 3, foreR: 4, armL: 5, foreL: 6, thighR: 7, shinR: 8, footR: 9, thighL: 10, shinL: 11, footL: 12, skirtR: 13, hemR: 14, skirtL: 15, hemL: 16 } as const;
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11, 0, 13, 0, 15] as const;

export type Side = -1 | 1;
/** Measures of a body, in metres, before the scale of the whole person. */
export interface Rig {
  /** From the ground to the hips, and what adds up to it. */
  readonly hip: number;
  readonly thigh: number;
  readonly shin: number;
  readonly ankle: number;
  readonly legX: number;
  /** Above the hips. */
  readonly waist: number;
  readonly neck: number;
  readonly shoulder: { readonly x: number; readonly y: number };
  readonly arm: number;
  readonly fore: number;
  readonly head: number;
}

const ADULT: Rig = { hip: 0.8, thigh: 0.38, shin: 0.35, ankle: 0.07, legX: 0.085, waist: 0.13, neck: 0.52, shoulder: { x: 0.186, y: 0.42 }, arm: 0.25, fore: 0.25, head: 1.08 };
export const RIGS = {
  man: ADULT,
  woman: { ...ADULT, legX: 0.08, shoulder: { x: 0.162, y: 0.415 }, head: 1.04 },
  /** Shorter legs and a big head: a child is not a small adult. */
  child: { ...ADULT, hip: 0.74, thigh: 0.345, shin: 0.325, legX: 0.078, neck: 0.485, shoulder: { x: 0.152, y: 0.385 }, arm: 0.23, fore: 0.225, head: 1.3 },
} as const satisfies Record<string, Rig>;
export type BodyKind = keyof typeof RIGS;

/** Where each bone starts, standing still, from the ground. */
export function jointsOf(rig: Rig): THREE.Vector3[] {
  const at = (x: number, y: number): THREE.Vector3 => new THREE.Vector3(x, y, 0);
  const shoulder = rig.hip + rig.shoulder.y;
  const knee = rig.hip - rig.thigh;
  return [
    at(0, rig.hip), at(0, rig.hip + rig.waist), at(0, rig.hip + rig.neck),
    at(-rig.shoulder.x, shoulder), at(-rig.shoulder.x, shoulder - rig.arm), at(rig.shoulder.x, shoulder), at(rig.shoulder.x, shoulder - rig.arm),
    at(-rig.legX, rig.hip), at(-rig.legX, knee), at(-rig.legX, rig.ankle), at(rig.legX, rig.hip), at(rig.legX, knee), at(rig.legX, rig.ankle),
    at(-rig.legX, rig.hip), at(-rig.legX, knee), at(rig.legX, rig.hip), at(rig.legX, knee),
  ];
}

/** Makes the bones of `joints` and ties them together. */
export function skeletonOf(joints: readonly THREE.Vector3[], parents: readonly number[]): { root: THREE.Bone; bones: THREE.Bone[]; skeleton: THREE.Skeleton } {
  const bones = joints.map(() => new THREE.Bone());
  bones.forEach((bone, i) => {
    const parent = parents[i]!;
    bone.position.copy(joints[i]!);
    if (parent < 0) return;
    bone.position.sub(joints[parent]!);
    bones[parent]!.add(bone);
  });
  const inverses = joints.map((j) => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z));
  return { root: bones[0]!, bones, skeleton: new THREE.Skeleton(bones, inverses) };
}
export const personSkeleton = (rig: Rig): ReturnType<typeof skeletonOf> => skeletonOf(jointsOf(rig), PARENT);

/** The one material of every living thing. Painted like the rest of the game. */
export const hide = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
/** Its own, so that shadows of people and of houses do not keep swapping one program for the other. */
const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });

/** One mesh, one draw call, moved by its bones. `reach` is how far from its middle any pose gets. */
export function living(geometry: THREE.BufferGeometry, { root, skeleton }: ReturnType<typeof skeletonOf>, reach: number, middle: number): THREE.SkinnedMesh {
  const mesh = new THREE.SkinnedMesh(geometry, hide);
  mesh.add(root);
  mesh.bind(skeleton, new THREE.Matrix4());
  // Without this Three measures every point of every new body to know if it is in view.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, middle, 0), reach);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = shade;
  return mesh;
}
