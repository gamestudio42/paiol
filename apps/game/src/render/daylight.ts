import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/random';

/** What the sky is doing, whether it comes from the month or from the player. */
export interface Heavens {
  /** The typical day, 0 at dawn and 1 at the end of the night. */
  hour: number;
  /** All 0..1. */
  rain: number;
  cloud: number;
  mist: number;
}

interface Moment {
  at: number;
  sun: string;
  power: number;
  sky: string;
  ground: string;
  fill: number;
  air: string;
}

/** Dawn is up to 0.1, day up to 0.7, dusk up to 0.85 and the rest is a night clear enough to build in. */
const MOMENTS: readonly Moment[] = [
  { at: 0, sun: '#ff9f78', power: 0.8, sky: '#b9c0ee', ground: '#8f8895', fill: 2.75, air: '#9a93b8' },
  { at: 0.05, sun: '#ffb27f', power: 2.6, sky: '#cfd2f4', ground: '#b09d8a', fill: 2.25, air: '#e6b79a' },
  { at: 0.11, sun: '#ffd9ae', power: 2.95, sky: '#d3e2ff', ground: '#b7a684', fill: 1.9, air: '#ecd3a8' },
  { at: 0.36, sun: '#fff0da', power: 3.3, sky: '#d6e5ff', ground: '#b9aa88', fill: 1.95, air: '#e6dab6' },
  { at: 0.6, sun: '#ffe3bd', power: 3.15, sky: '#d3e2ff', ground: '#b7a684', fill: 1.95, air: '#e3cd9a' },
  { at: 0.7, sun: '#ffcb8e', power: 3.1, sky: '#cfd6f6', ground: '#b59a78', fill: 1.85, air: '#ebc08a' },
  { at: 0.78, sun: '#ff9d5a', power: 2.7, sky: '#c2b2dc', ground: '#a98670', fill: 1.85, air: '#e2976a' },
  { at: 0.845, sun: '#f58a6a', power: 0.9, sky: '#a9ace6', ground: '#867c94', fill: 2.6, air: '#75699a' },
  { at: 0.88, sun: '#a9c2ff', power: 2, sky: '#96a9ea', ground: '#5d6788', fill: 2.35, air: '#44548a' },
  { at: 0.965, sun: '#a9c2ff', power: 1.9, sky: '#96a9ea', ground: '#5d6788', fill: 2.35, air: '#4a588c' },
  { at: 1, sun: '#ff9f78', power: 0.8, sky: '#b9c0ee', ground: '#8f8895', fill: 2.75, air: '#9a93b8' },
];
/** Fixed hours, for a player who wants the light to stay. */
export const HOURS = { dawn: 0.055, day: 0.5, dusk: 0.775, night: 0.92 } as const;

const SUNSET = 0.85;
const GREY = new THREE.Color('#c3cad0');
const MIST = new THREE.Color('#ece7dc');
const DROPS = 1500;
const BOX = { side: 64, height: 30 } as const;

/** Sun, moon, sky, air and rain. */
export class Daylight {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight('#ffe3bd', 3.15);
  private readonly fill = new THREE.HemisphereLight('#d3e2ff', '#b7a684', 1.95);
  private readonly fog = new THREE.Fog('#e3cd9a', 95, 235);
  private readonly rain: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly toSun = new THREE.Vector3(-0.67, 0.6, 0.44);
  private readonly shown = { power: 3.15, fill: 1.95, near: 95, far: 235, soft: 1, rain: 0, sun: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), air: new THREE.Color() };
  /** How dark it is, 0..1: lamps and windows follow it. */
  night = 0;
  /** How wet the ground looks. */
  wet = 0;

  constructor(private readonly scene: THREE.Scene) {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -46;
    sun.shadow.camera.right = sun.shadow.camera.top = 46;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = 2.2;
    scene.fog = this.fog;
    scene.background = new THREE.Color();
    this.rain = createRain();
    this.group.add(sun, this.fill, this.rain);
  }

  /** `centre` is where the camera looks. With `atOnce` nothing eases in. */
  update(time: number, dt: number, { hour, rain, cloud, mist }: Heavens, centre: { x: number; z: number }, atOnce = false): void {
    const { shown, sun, fill, fog } = this;
    const next = MOMENTS.findIndex((m) => m.at >= hour);
    const b = MOMENTS[Math.max(1, next)]!;
    const a = MOMENTS[Math.max(1, next) - 1]!;
    const t = clamp((hour - a.at) / (b.at - a.at), 0, 1);
    const grey = clamp((cloud - 0.1) / 0.9, 0, 1);
    this.night = Math.max(smoothstep(0.75, 0.85, hour), 1 - smoothstep(0, 0.07, hour), grey * 0.25);
    const ease = atOnce ? 1 : 1 - Math.exp(-dt * 2.2);

    // From east to west over the gate; the moon stands still in front of the house.
    const isDay = hour < SUNSET;
    const u = isDay ? hour / SUNSET : 0.36;
    const up = isDay ? THREE.MathUtils.degToRad(lerp(11, 60, Math.sin(u * Math.PI))) : THREE.MathUtils.degToRad(52);
    const goal = new THREE.Vector3(Math.cos(up) * Math.cos(u * Math.PI), Math.sin(up), Math.cos(up) * Math.sin(u * Math.PI));
    this.toSun.lerp(goal, atOnce ? 1 : 1 - Math.exp(-dt * 3)).normalize();
    // While it is far from its place, as when the player picks another hour, it stays dim.
    const settled = smoothstep(0.75, 0.99, this.toSun.dot(goal));
    // Steady while the view moves over the yard, and following it to the largo and to the clearings.
    const [sx, sz] = [centre.x * 0.6 + Math.sign(centre.x) * Math.max(0, Math.abs(centre.x) - 20) * 0.4, centre.z * 0.6 + Math.max(0, centre.z - 18) * 0.35];
    sun.position.set(sx, 0, sz).addScaledVector(this.toSun, 68);
    sun.target.position.set(sx, 0, sz);
    sun.target.updateMatrixWorld();

    const mix = (key: 'sun' | 'sky' | 'ground' | 'air'): THREE.Color => new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), t);
    const dull = (color: THREE.Color, share: number): THREE.Color => {
      const light = color.r * 0.3 + color.g * 0.6 + color.b * 0.1;
      return color.lerp(GREY.clone().multiplyScalar(light * 1.35), share);
    };
    shown.sun.lerp(dull(mix('sun'), grey * 0.5), ease);
    shown.sky.lerp(dull(mix('sky'), grey * 0.55), ease);
    shown.ground.lerp(dull(mix('ground'), grey * 0.35), ease);
    const air = dull(mix('air'), grey * 0.8);
    shown.air.lerp(air.lerp(MIST.clone().multiplyScalar(1 - this.night * 0.45), mist * 0.75), ease);
    shown.power += (lerp(a.power, b.power, t) * (1 - grey * 0.52) * (1 - mist * 0.2) - shown.power) * ease;
    shown.fill += (lerp(a.fill, b.fill, t) * (1 + grey * 0.6 + mist * 0.25) - shown.fill) * ease;
    shown.near += (lerp(lerp(95, 45, rain), 26, mist) - shown.near) * ease;
    shown.far += (lerp(lerp(235, 165, rain), 128, mist) - shown.far) * ease;
    shown.soft += (1 - grey * 0.6 - shown.soft) * ease;
    shown.rain += (rain - shown.rain) * ease;
    // Wet in seconds, dry in about a minute.
    this.wet = atOnce ? rain : clamp(this.wet + (rain > 0.1 ? dt * 0.12 * (0.5 + rain) : -dt * 0.02), 0, 1);

    sun.color.copy(shown.sun);
    sun.intensity = shown.power * settled;
    sun.shadow.intensity = shown.soft;
    fill.color.copy(shown.sky);
    fill.groundColor.copy(shown.ground);
    fill.intensity = shown.fill;
    fog.color.copy(shown.air);
    fog.near = shown.near;
    fog.far = shown.far;
    (this.scene.background as THREE.Color).copy(shown.air);

    this.rain.visible = shown.rain > 0.03;
    this.rain.geometry.setDrawRange(0, Math.round(DROPS * shown.rain) * 2);
    this.rain.material.uniforms.uTime!.value = time;
    this.rain.material.uniforms.uCentre!.value.set(centre.x, centre.z);
    this.rain.material.uniforms.uLight!.value = 1 - this.night * 0.55;
  }
}

/** Streaks that fall through a box around the view and come back in at the top. */
function createRain(): THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const seeds = new Float32Array(DROPS * 2 * 4);
  for (let i = 0; i < DROPS; i++) {
    const drop = [Math.random(), Math.random(), Math.random()];
    for (const end of [0, 1]) seeds.set([...drop, end], (i * 2 + end) * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 2 * 3), 3));
  g.setAttribute('drop', new THREE.BufferAttribute(seeds, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCentre: { value: new THREE.Vector2() }, uLight: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 drop; uniform float uTime; uniform vec2 uCentre; varying float vEnd;
      void main(){
        float side = ${BOX.side.toFixed(1)}, high = ${BOX.height.toFixed(1)};
        float y = high * fract(drop.y - uTime * (0.8 + drop.x * 0.25));
        vec2 at = uCentre + (fract(drop.xz - uCentre / side) - 0.5) * side;
        float up = y + drop.w * (0.75 + drop.z * 0.4);
        vEnd = drop.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(at.x + up * 0.1, up, at.y + up * 0.05, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uLight; varying float vEnd;
      void main(){ gl_FragColor = vec4(vec3(0.86, 0.92, 0.97) * uLight, 0.42 * (1.0 - vEnd * 0.8)); }`,
    transparent: true,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(g, material);
  lines.frustumCulled = false;
  return lines;
}
