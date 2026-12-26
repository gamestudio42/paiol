import * as THREE from 'three';
import { createHistory, execute, footprintOf, groupOf, hasInside, homeOf, PALETTE, poseOf } from '@paiol/sim';
import type { FloorType, Ground, PieceId, PieceType, ThingType, World } from '@paiol/sim';
import { Score } from './audio/score';
import type { Moment } from './audio/score';
import type { Volume } from './audio/sounds';
import { AMOUNT } from './audio/sounds';
import { Sounds } from './audio/sounds';
import { Hands } from './build/hands';
import { Indoors } from './build/indoors';
import { Session } from './build/session';
import { emptySite, readyCorner } from './build/sites';
import { BELLS } from '@paiol/pecas-festa';
import { isNewPiece, isNewThing } from '@paiol/pecas-novas';
import { isNewLine } from './year/stores';
import { FLOOR_NAMES, THING_NAMES } from './build/words';
import { createInstall } from './core/install';
import { isMine, read, write } from './core/keep';
import { clamp } from './core/random';
import { Daylight } from './render/daylight';
import { cardName, measure } from './render/measure';
import { MiniatureLens } from './render/miniature';
import { LIMITS, OrbitCamera } from './render/orbit';
import { QUALITY, QUALITY_NAMES, QUALITY_ORDER } from './render/quality';
import type { Quality } from './render/quality';
import { first, playArrival, playWayIn, wasSeen } from './films';
import type { Ending } from './films';
import { plantUnder } from './ui/plant-names';
import { PlantTag } from './ui/plant-tag';
import { createHud } from './ui/hud';
import { floorModel, pieceModel, takePictures, thingModel } from './ui/pictures';
import { dateName, newsOf, rumourOf } from './ui/calendar';
import { wantedIn } from './ui/family';
import { CHURCH_PARTS, clearingsFor, hasTrade, raisedOf } from '@paiol/ano';
import { outsideOf } from './year/newcomers';
import { CLEARINGS, clearingsOf, groundOf } from './world/clearings';
import type { Clearing } from './world/clearings';
import { LARGO } from './world/land';
import { heardAt, isLowGround, POOL } from './world/stream';
import { season } from './world/wind';
import { createFarmstead } from './world/farmstead';
import { Almanac } from './year/almanac';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const daylight = new Daylight(scene);
const { sun } = daylight;
scene.add(daylight.group);

const place = createFarmstead();
scene.add(place.scene);

const orbit = new OrbitCamera(canvas);
const lens = new MiniatureLens(renderer);

const sounds = new Sounds();
const score = new Score(sounds);
const session = new Session();
const almanac = new Almanac(session);
const hands = new Hands(canvas, orbit, session, place.property, sounds);
const indoors = new Indoors(canvas, orbit, session, place.property, sounds);
scene.add(hands.group, indoors.group);
const mayDragOutside = orbit.mayDrag;
orbit.mayDrag = () => (indoors.active ? indoors.mayDrag : mayDragOutside());

/** The view from the yard, to go back to. */
let outside: { distance: number; tilt: number } | null = null;

/** Lifts the roof of the house that a building belongs to and comes close to that building. */
function enter(id: PieceId): void {
  const { world } = session;
  let house = id;
  for (let spot = world.pieces[house]!.spot; spot.on === 'wall'; spot = world.pieces[house]!.spot) house = spot.host;
  hands.sleep(true);
  hud.setInside(true);
  indoors.enter(house);
  place.property.open(house);
  sounds.enter();
  const corners = groupOf(world, house).filter((p) => hasInside(world.pieces[p]!)).flatMap((p) => footprintOf(world, p));
  const [x0, x1] = [Math.min(...corners.map((p) => p.x)), Math.max(...corners.map((p) => p.x))];
  const [z0, z1] = [Math.min(...corners.map((p) => p.z)), Math.max(...corners.map((p) => p.z))];
  outside = { distance: orbit.goal.distance, tilt: orbit.goal.tilt };
  orbit.near = 8;
  // The panel covers the foot of the screen, so the house goes a little up.
  const distance = clamp(Math.hypot(x1 - x0, z1 - z0) * 2, 17, 44);
  const back = distance * 0.06;
  Object.assign(orbit.goal, { x: (x0 + x1) / 2 + Math.sin(orbit.goal.turn) * back, z: (z0 + z1) / 2 + Math.cos(orbit.goal.turn) * back, distance, tilt: 0.98 });
}

function leave(): void {
  indoors.leave();
  place.property.open(null);
  sounds.enter();
  hud.setInside(false);
  hands.sleep(false);
  orbit.near = LIMITS.near;
  if (outside) Object.assign(orbit.goal, { distance: outside.distance, tilt: outside.tilt });
}

const state: { miniature: boolean; quality: Quality; sound: Volume; music: Volume } = { miniature: true, quality: 'high', sound: 'high', music: 'high' };
/** What the player chose in the settings, kept in this browser. */
const CHOICES = 'paiol.settings.1';
const chosen = (read(CHOICES) ?? {}) as Partial<typeof state>;
if (typeof chosen.miniature === 'boolean') state.miniature = chosen.miniature;
for (const key of ['sound', 'music'] as const) if (Object.hasOwn(AMOUNT, chosen[key] ?? '')) state[key] = chosen[key]!;
let chosenByHand = QUALITY_ORDER.includes(chosen.quality as Quality);
function setVolumes(change: { sound?: Volume; music?: Volume }): void {
  Object.assign(state, change);
  keepChoice(change);
  sounds.setVolume(state.sound);
  score.setVolume('nature', state.sound);
  score.setVolume('music', state.music);
  hud.show(state);
}
function keepChoice(change: Partial<typeof state>): void {
  Object.assign(chosen, change);
  write(CHOICES, chosen);
}
let shownLargo = false;
let strength = 1;
const HOME_VIEW = { x: orbit.goal.x, z: orbit.goal.z, distance: orbit.goal.distance };

/** The first screen is up, and time waits. */
let opening = false;
function showOpening(up: boolean): void {
  opening = up;
  hud.opening.show(up ? { date: dateName(session.year.months), started: session.started, outgrown: session.outgrown } : null);
}

function lookAtYard(): void {
  Object.assign(orbit.goal, HOME_VIEW);
}

function lookAtLargo(): void {
  shownLargo = true;
  Object.assign(orbit.goal, { x: LARGO.x, z: LARGO.z - LARGO.depth / 2 + 16, distance: Math.max(orbit.goal.distance, 62) });
  // A church is seen from its door side, never from behind.
  const church = Object.values(session.world.pieces).find((p) => p.type === 'church') ?? Object.values(session.world.pieces).find((p) => p.type === 'village-chapel');
  if (!church) return;
  const away = poseOf(session.world, church.id).rotation - orbit.goal.turn;
  const off = Math.atan2(Math.sin(away), Math.cos(away));
  if (Math.abs(off) > 1) orbit.goal.turn += off - Math.sign(off) * 0.55;
}

function lookAtClearing({ x, z }: Clearing): void {
  Object.assign(orbit.goal, { x, z, distance: clamp(orbit.goal.distance, 58, 74) });
}

let visited = -1;
/** Each time, the next one. */
function visitClearings(): void {
  const open = clearingsOf(session.world);
  if (!open.length) return;
  visited = (visited + 1) % open.length;
  lookAtClearing(open[visited]!);
}

const holds = ({ x, z, width, depth }: Ground, at: { x: number; z: number }): boolean => Math.abs(at.x - x) < width / 2 && Math.abs(at.z - z) < depth / 2;
/** The families whose houses stand on a stretch of land. */
function livingIn(land: Ground): string[] {
  return almanac.year.families.flatMap(({ house, name }) => (house && session.world.pieces[house] && holds(land, poseOf(session.world, house)) ? [name] : []));
}
/** Tries a house here and there. Nothing changes in the place. */
function fitsHouse(land: Ground): boolean {
  const alone = createHistory(session.world);
  for (let z = land.z - land.depth / 2 + 4; z <= land.z + land.depth / 2 - 4; z += 2.5) {
    for (let x = land.x - land.width / 2 + 5; x <= land.x + land.width / 2 - 5; x += 2.5) {
      if (execute(alone, { do: 'place', piece: 'house', spot: { on: 'ground', x, z, rotation: 0 } }).ok) return true;
    }
  }
  return false;
}

function openClearing(id: string): void {
  const clearing = CLEARINGS.find((c) => c.id === id);
  if (!clearing) return;
  sounds.wake();
  if (indoors.active) leave();
  hands.rest();
  if (session.run({ do: 'clear', ground: groundOf(clearing), wild: clearing.wild }) !== null) return;
  visited = clearingsOf(session.world).indexOf(clearing);
  lookAtClearing(clearing);
  score.cheer();
  hands.say('A clareira está aberta: cabe uma casa com roça e pasto');
}

/** The house of the family that is waiting goes to the hand of the player. */
function placeHouse(): void {
  const waiting = almanac.year.families.find((f) => !f.house);
  if (!waiting) return;
  if (indoors.active) leave();
  // New houses start under straw, until someone here makes tiles.
  const roof = hasTrade(almanac.year, almanac.farm, 'potter') ? 'tile' : 'straw';
  sounds.wake();
  hands.choose(null);
  hands.choose('house', { ...outsideOf(waiting.name), roof });
  if (orbit.goal.z < 30) lookAtLargo();
}

const hud = createHud(document.querySelector<HTMLElement>('#hud')!, {
  choose: (type) => {
    sounds.wake();
    hands.choose(type);
    // The church and the store belong in the largo: the first time, the view goes there.
    if ((type !== 'church' && type !== 'store') || !hands.inHand || shownLargo || orbit.goal.z > 30) return;
    lookAtLargo();
  },
  chooseHouse: (house) => { sounds.wake(); hands.select(house); },
  lift: () => hands.lift(),
  turn: (way) => hands.turn(way),
  view: (code, down) => orbit.hold(code, down),
  restyle: (style) => { if (indoors.active) indoors.restyle(style); else hands.restyle(style); },
  turnHeld: (way) => { if (indoors.active) indoors.rotate(way); else hands.turn(way); },
  setLoose: (loose) => { hands.loose = loose; hands.refresh(); },
  dropHeld: () => { if (indoors.active) indoors.rest(); else hands.rest(); },
  another: () => hands.another(),
  remove: () => hands.remove(),
  enter: () => { if (hands.chosen) enter(hands.chosen); },
  leave,
  paint: (part, paint) => {
    const id = hands.chosen;
    if (!id) return;
    const home = homeOf(session.world, id);
    session.run({ do: 'furnish', homes: [{ id, home: { ...home, outside: { ...home.outside, [part]: paint } } }] });
    sounds.snap();
  },
  cover: (roof) => {
    const { world } = session;
    let id = hands.chosen;
    for (let spot = id ? world.pieces[id]?.spot : undefined; spot?.on === 'wall'; spot = world.pieces[id]?.spot) id = spot.host;
    if (!id) return;
    const home = homeOf(world, id);
    const neighbour = almanac.year.families.some((f) => f.house === id);
    if (roof === 'tile' && neighbour && home.outside.roof === 'straw' && !hasTrade(almanac.year, almanac.farm, 'potter')) {
      hands.say('A telha vem quando houver uma olaria na vila', true);
      return;
    }
    session.run({ do: 'furnish', homes: [{ id, home: { ...home, outside: { ...home.outside, roof } } }] });
    sounds.snap();
  },
  welcome: (name) => { almanac.welcome(name); placeHouse(); },
  placeHouse,
  lookAtSeller: (seller) => {
    const { world } = session;
    const store = seller === 'store' ? Object.values(world.pieces).find((p) => p.type === 'store') : undefined;
    if (!store) return lookAtLargo();
    const { x, z } = poseOf(world, store.id);
    Object.assign(orbit.goal, { x, z: z + 2, distance: Math.min(orbit.goal.distance, 34) });
  },
  trade: (barter) => {
    if (almanac.trade(barter)) sounds.coins();
    live(0, true);
  },
  lookAtStream: () => { if (indoors.active) leave(); Object.assign(orbit.goal, { ...POOL, distance: Math.min(orbit.goal.distance, 26) }); },
  settleGem: (choice) => {
    const built = Math.floor(raisedOf(almanac.year));
    if (!almanac.gem(choice)) return;
    if (choice === 'sell') sounds.coins(); else score.cheer();
    // The gift can finish what was being raised.
    const part = Math.floor(raisedOf(almanac.year)) > built ? CHURCH_PARTS[built] : undefined;
    if (part) { place.stir('church'); hud.calendar.tell(newsOf({ kind: 'raised', part })!); }
    live(0, true);
  },
  admire: () => almanac.admire(),
  christen: (patron) => { almanac.christen(patron); score.cheer(); live(0, true); },
  lookAtChurch: () => {
    const { world } = session;
    const church = Object.values(world.pieces).find((p) => p.type === 'church') ?? Object.values(world.pieces).find((p) => p.type === 'village-chapel');
    if (!church) return;
    const { x, z } = poseOf(world, church.id);
    Object.assign(orbit.goal, { x, z: z + 1, distance: clamp(orbit.goal.distance, 34, 52) });
  },
  chooseIndoors: (tool) => { sounds.wake(); indoors.choose(tool); },
  turnThing: () => indoors.rotate(),
  removeThing: () => indoors.remove(),
  setSpeed: (speed) => { almanac.speed = speed; },
  chooseLight: (view) => almanac.choose(view),
  plan: (field, plan) => { almanac.plan(field, plan); sounds.snap(); },
  sow: (garden, plants) => { almanac.sow(garden, plants); sounds.snap(); },
  undo: () => session.undo(),
  redo: () => session.redo(),
  startOver: () => { sounds.wake(); hands.rest(); session.startOver(); lookAtYard(); showOpening(false); },
  install: () => install(),
  saves: () => session.saves,
  save: (slot) => { sounds.wake(); almanac.save(); const kept = session.save(slot); if (kept) sounds.snap(); return kept; },
  load: (slot) => {
    if (indoors.active) leave();
    hands.rest();
    almanac.save();
    if (!session.load(slot)) return;
    sounds.wake();
    lookAtYard();
    showOpening(false);
    hands.say(`Este é o jogo de ${dateName(session.year.months)}`);
  },
  erase: (slot) => session.erase(slot),
  look: (where) => { if (!hands.inHand) hands.rest(); if (where === 'yard') lookAtYard(); else if (where === 'largo') lookAtLargo(); else visitClearings(); },
  openClearing,
  notice: () => score.cheer(),
  open: () => { if (indoors.active) leave(); hands.rest(); almanac.save(); showOpening(true); },
  goOn: () => { sounds.wake(); showOpening(false); },
  setSound: (volume) => { setVolumes({ sound: volume }); sounds.wake(); sounds.snap(); },
  measure: () => { void chooseBest(); },
  setMusic: (volume) => { sounds.wake(); setVolumes({ music: volume }); score.strum(); },
  watch: () => { if (indoors.active) leave(); hands.rest(); almanac.save(); void enterByFilm(playWayIn(state.sound !== 'off')); },
  touch: () => score.touch(),
  toggleMiniature: () => { state.miniature = !state.miniature; keepChoice({ miniature: state.miniature }); hud.show(state); },
  setQuality: (quality) => {
    chosenByHand = true;
    hud.setNote('');
    setQuality(quality);
    keepChoice({ quality });
  },
  groundOf: (id) => { const land = CLEARINGS.find((c) => c.id === id) ?? LARGO; return { who: livingIn(land), room: fitsHouse(land) }; },
  lookAtGround: (id) => { const clearing = CLEARINGS.find((c) => c.id === id); if (clearing) lookAtClearing(clearing); else lookAtLargo(); },
});

const install = createInstall((view) => hud.opening.showInstall(view));

/** The house that a piece belongs to, when it leans on one. */
function houseUnder(id: PieceId | undefined): PieceId | null {
  const { pieces } = session.world;
  let piece = id ? pieces[id] : undefined;
  while (piece?.spot.on === 'wall') piece = pieces[piece.spot.host];
  return piece?.type === 'house' ? piece.id : null;
}

hands.onHover = () => score.touch();
const tag = new PlantTag(document.querySelector<HTMLElement>('#hud')!);
hands.plantAt = (ray) => plantUnder(ray, session.world, almanac.year, place.property, place.peppers);
hands.onTell = (seen) => tag.show(seen);
hands.onView = (view) => {
  hud.showHands(view);
  if (view.selected?.home) hud.showPaints(homeOf(session.world, view.selected.id).outside);
  hud.family.open(houseUnder(view.selected?.id));
  showFamily();
};
/** Who lives in the chosen house, and what each one is up to. */
function showFamily(): void {
  hud.family.show(almanac.year, almanac.farm, (name) => place.life.doings(name).map(({ one, chore, piece, onWay, errand }) => ({ one, chore, onWay, errand, type: piece ? session.world.pieces[piece]?.type ?? null : null })));
}

const ROOF = { at: new Map<PieceId, THREE.Vector3>(), world: session.world, until: 0 };
/** The point over a roof, measured again now and then: a house lands with a small jump. */
function overRoof(house: PieceId): THREE.Vector3 {
  if (ROOF.world !== session.world || time > ROOF.until) Object.assign(ROOF, { world: session.world, until: time + 0.5, at: new Map() });
  let at = ROOF.at.get(house);
  if (!at) {
    const box = place.property.boxOf(house);
    at = box.isEmpty() ? new THREE.Vector3(0, -1e3, 0) : box.getCenter(new THREE.Vector3()).setY(box.max.y + 0.5);
    ROOF.at.set(house, at);
  }
  return at;
}
const onScreen = new THREE.Vector3();
/** A sign over each house that wishes for something. The chosen one tells it on its card. */
function showWishes(): void {
  const chosen = houseUnder(hands.chosen ?? undefined);
  hud.setHolding(hands.inHand !== null);
  hud.signs.show(wantedIn(almanac.year, almanac.farm), (house) => {
    if (house === chosen) return null;
    const { x, y, z } = onScreen.copy(overRoof(house)).project(orbit.camera);
    return Math.abs(x) > 1.05 || Math.abs(y) > 1.1 || z > 1 ? null : { x: ((x + 1) / 2) * window.innerWidth, y: ((1 - y) / 2) * window.innerHeight - 9 };
  }, clamp(44 / orbit.goal.distance, 0.55, 1));
}

hands.onEnter = enter;
indoors.onView = (view) => hud.showIndoors(view);
/** How loud and from which side something of the place is heard: less from far, and nothing from a hundred metres. */
const ear = new THREE.Vector3();
place.birds.onSing = place.visitors.onSing = place.pets.onSing = (voice, volume, at) => {
  const near = clamp(1 - orbit.camera.position.distanceTo(at) / 95, 0, 1);
  score.sing(voice, volume, near, clamp(ear.copy(at).project(orbit.camera).x, -1, 1) * 0.7);
};
place.school.onTell = (news) => hud.calendar.tell(news);
place.visitors.sight = { at: orbit.view, camera: orbit.camera };
place.property.onLand = (piece) => {
  sounds.land(piece.type);
  score.strum();
  if (piece.type === 'field' && isLowGround(footprintOf(session.world, piece.id))) hands.say('Terra de brejo, perto do rio: boa para arroz');
};
/** Lets the view and the cards know which clearings are open. */
function showClearings(): void {
  const open = clearingsOf(session.world);
  orbit.places = open;
  hud.showClearings(open.map((c) => c.id));
}

session.onChange = (world, how) => {
  showClearings();
  almanac.look(world);
  place.show(world, how === 'swap');
  if (how === 'swap') { hud.tellUnlocked(null); feasting = false; hud.calendar.tell(''); almanac.save(); live(0, true); }
  hands.worldChanged();
  indoors.worldChanged();
  hud.showHistory(session.canUndo, session.canRedo);
};

const homes = (): number => almanac.year.families.filter((f) => f.house).length;

let feasting = false;
/** Clearings that could be opened when we last looked; -1 before the first look. */
let mayOpen = -1;
/** Lets time pass, tells the news and shows the year on the ground. */
function live(dt: number, atOnce = false): void {
  for (const event of almanac.update(dt)) {
    // With a store, the news of the month is what they say over the counter.
    if (event.kind === 'unlocked') hud.tellUnlocked(event.pieces as readonly PieceType[]);
    const news = event.kind === 'month' && almanac.year.store ? rumourOf(almanac.year, almanac.farm) : newsOf(event);
    // A feast is the news of its month: only the next month takes its place.
    if (event.kind === 'month') feasting = false;
    if (news !== null && (!feasting || event.kind === 'feast' || event.kind === 'raised')) hud.calendar.tell(news);
    if (event.kind === 'feast') feasting = event.feast !== 'mass';
    if (event.kind === 'raised') { place.stir('church'); sounds.land('church'); }
    if (event.kind === 'patch' || event.kind === 'raised' || event.kind === 'granted' || event.kind === 'arrived' || event.kind === 'step' || event.kind === 'shod' || event.kind === 'unlocked' || event.kind === 'offer') score.cheer();
  }
  const may = clearingsFor(almanac.year) - clearingsOf(session.world).length;
  if (may > mayOpen && mayOpen >= 0 && !atOnce) { hud.calendar.tell('A mata pode abrir em uma clareira'); score.cheer(); }
  mayOpen = may;
  place.live(almanac.year, almanac.farm, atOnce);
  hud.calendar.show(almanac.year, almanac.farm, almanac);
  hud.quilt.show(almanac.year);
  showFamily();
  hud.showUnlocks(almanac.year, almanac.farm);
}

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[state.quality].pixelRatio));
  renderer.setSize(width, height, false);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  lens.setSize(size.x, size.y);
  orbit.resize(width, height);
}

function setQuality(quality: Quality): void {
  state.quality = quality;
  const q = QUALITY[quality];
  if (sun.shadow.mapSize.x !== q.shadowSize) {
    sun.shadow.mapSize.setScalar(q.shadowSize);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  place.greenery.setGrass(q.grass);
  place.greenery.setTreeShadows(q.treeShadows);
  place.greenery.setSimple(q.simple);
  place.festival.setLamps(q.lamps);
  lens.setDepth(q.samples, q.packed);
  renderer.shadowMap.needsUpdate = true;
  resize();
  hud.show(state);
}

window.addEventListener('resize', resize);
window.addEventListener('keydown', (e) => {
  if (opening) return;
  if (e.ctrlKey || e.metaKey) {
    if (e.code === 'KeyZ' || e.code === 'KeyY') {
      e.preventDefault();
      if (e.code === 'KeyY' || e.shiftKey) session.redo();
      else session.undo();
    }
    return;
  }
  if (indoors.active) {
    if (e.code === 'KeyR') indoors.rotate();
    if (e.code === 'Delete' || e.code === 'Backspace') indoors.remove();
    if (e.code === 'Escape' && !e.repeat && !indoors.rest()) leave();
  }
  if (e.repeat) return;
  if (e.code === 'KeyH') hud.toggle();
  if (e.code === 'Space') { e.preventDefault(); almanac.speed = almanac.speed ? 0 : 1; }
  if (e.code === 'KeyM') { state.miniature = !state.miniature; hud.show(state); }
});
const isNew = (type: string): boolean => type !== 'banana' && (isNewPiece(type) || isNewLine(type) || isNewThing(type));
const models = new Map<string, () => THREE.Object3D[]>();
for (const type of PALETTE) models.set(type, () => pieceModel(type));
for (const type of Object.keys(THING_NAMES) as ThingType[]) models.set(type, () => thingModel(type));
for (const type of Object.keys(FLOOR_NAMES) as FloorType[]) models.set(type, () => floorModel(type));
/** Pictures already taken. They are many, so they come a few at a time while the film or the game already runs, and the oldest pieces first. */
const pictures = new Map<string, HTMLCanvasElement>();
const waiting = [...models].sort(([a], [b]) => Number(isNew(a)) - Number(isNew(b)));
/** `behind` something that covers the place, the size of the picture only goes back at the end. */
let small = false;
function takeMore(count: number, behind = false): void {
  if (!waiting.length) { if (small) { small = false; resize(); void lens.prepare(scene, orbit.camera); } return; }
  for (const [type, picture] of takePictures(renderer, new Map(waiting.splice(0, count)))) pictures.set(type, picture);
  hud.setPictures(pictures);
  small = behind;
  if (!behind) resize();
}
almanac.look(session.world);
place.show(session.world, true);
showClearings();
live(0, true);
daylight.update(0, 0, almanac.heavens, orbit.view, true);
hud.showHistory(session.canUndo, session.canRedo);
hands.refresh();
setVolumes({});
// A graphics card that shares the computer's memory starts light, and does not stutter first.
setQuality(chosenByHand ? chosen.quality! : /intel|uhd|iris/i.test(cardName(renderer)) && !/\barc\b/i.test(cardName(renderer)) ? 'low' : 'high');
orbit.settle(1);

/** Just above a box on screen, but always in view. Never under it: the arrows for pulling are there. */
function menuSpot(box: THREE.Box3 | null): { x: number; y: number } | null {
  if (!box || box.isEmpty()) return null;
  let left = 1e9;
  let right = -1e9;
  let top = 1e9;
  const corner = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(orbit.camera);
    const x = ((corner.x + 1) / 2) * window.innerWidth;
    const y = ((1 - corner.y) / 2) * window.innerHeight;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
  }
  // Under the buttons at the top, and over the ones at the foot.
  return { x: clamp((left + right) / 2, 330, window.innerWidth - 330), y: clamp(top - 4, 170, window.innerHeight - 200) };
}

let struck = 0;
let beat = 0;
/** Bells and violas follow the same clock as what is seen moving. */
function playFeast(): void {
  const { festival } = place;
  const stroke = Math.floor(time / BELLS.bell - 0.5);
  if (stroke !== struck && festival.hasBells && festival.ringing > 0.25) score.bell(festival.ringing);
  struck = stroke;
  const now = Math.floor(time / 0.4);
  if (now !== beat && now % 2 === 0 && place.troop.moving) sounds.cowbell();
  beat = now;
}

let measuring = false;
/** Times each quality here and keeps the best one that stays smooth. */
async function chooseBest(): Promise<void> {
  if (measuring) return;
  measuring = true;
  chosenByHand = true;
  hud.setNote('Medindo. A imagem para por alguns segundos.');
  await new Promise((resolve) => setTimeout(resolve, 120));
  const every = { now: 0 };
  const picture = (): void => {
    if (every.now++ % QUALITY[state.quality].shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
    lens.render(scene, orbit.camera);
  };
  const times = await measure(renderer, picture, QUALITY_ORDER.map((quality) => ({ name: quality, set: () => setQuality(quality) })));
  // A little is left for the people, the year and the menus.
  const best = times.find(({ ms }) => ms < 17)?.name ?? 'low';
  setQuality(best as Quality);
  keepChoice({ quality: best as Quality });
  measuring = false;
  hud.setNote(`Escolhi ${QUALITY_NAMES[best as Quality]}. Placa de vídeo: ${cardName(renderer)}. Tempo de cada imagem: ${times.map(({ name, ms }) => `${QUALITY_NAMES[name as Quality]} ${ms.toFixed(0)} ms`).join(', ')}.`);
}

/** What the ear needs, from where the view is. */
function momentNow(): Moment {
  const { heavens, farm, year } = almanac;
  const { goal } = orbit;
  const has = (...types: string[]): boolean => farm.pieces.some((p) => types.includes(p.type));
  const near = (...types: string[]): number => Object.values(session.world.pieces).reduce((most, p) => {
    if (!types.includes(p.type)) return most;
    const at = poseOf(session.world, p.id);
    return Math.max(most, clamp(1 - (Math.hypot(at.x - goal.x, at.z - goal.z) + goal.distance * 0.5 - 8) / 34, 0, 1));
  }, 0);
  const players = place.festival.playersAt;
  return {
    ...heavens,
    night: daylight.night,
    dry: season.dry.value,
    homes: homes(),
    feast: players && year.feast ? (year.feast === 'wedding' ? 'quermesse' : year.feast) : place.festival.music ? 'folia' : year.feast === 'mass' ? 'mass' : null,
    feastDistance: players ? Math.hypot(players.x - goal.x, players.z - goal.z) : 200,
    far: orbit.distanceShare,
    holding: hands.inHand !== null,
    menu: opening ? false : hud.busy,
    inside: indoors.active,
    rooster: has('coop'),
    hens: has('coop'),
    cattle: has('pasture'),
    carpentry: has('carpentry'),
    smithy: has('smithy'),
    fire: daylight.night * near('bonfire', 'feast-bonfire'),
    water: Math.max(near('spout', 'fountain'), heardAt(goal.x, goal.z, goal.distance) * 0.75),
  };
}

/** A film lies over the window: the place waits behind it. */
let film = false;
async function show(running: Promise<Ending>): Promise<Ending> {
  film = true;
  void sounds.context?.suspend();
  const how = await running;
  film = false;
  if (sounds.context) sounds.wake();
  return how;
}

/** The films of the opening, up to the first screen. */
async function enterByFilm(running: Promise<Ending>): Promise<void> {
  if (film) return;
  showOpening(true);
  hud.opening.showGift(await show(running) === 'failed');
  sounds.wake();
}

/** The first time that someone arrives is told whole, when the player has free hands. */
function tellArrival(): void {
  const { year } = almanac;
  const who = year.feast === 'folia' ? 'folia' : year.trader ? 'trader' : null;
  if (!who || wasSeen(who) || hands.inHand || indoors.active || hud.busy) return;
  void show(playArrival(who, state.sound !== 'off'));
}

let time = 0;
let frame = 0;
function draw(dt: number): void {
  if (opening) { takeMore(2, true); score.update(dt, momentNow()); return; } // Nothing of the place shows, so nothing is drawn.
  time += dt;
  if (waiting.length || small) takeMore(2);
  live(dt);
  daylight.update(time, dt, almanac.heavens, orbit.view);
  score.update(dt, momentNow());
  playFeast();
  tellArrival();
  place.update(time, dt, orbit.view.turn, hands.inHand ? orbit.camera.position : null, almanac.speed > 1 ? 1.9 : 1, daylight);
  orbit.update(dt);
  hands.update(dt);
  tag.update(dt, orbit.camera);
  indoors.update(dt);
  if (indoors.active) {
    const at = indoors.chosenAt?.project(orbit.camera);
    hud.moveMenu(at ? { x: clamp(((at.x + 1) / 2) * window.innerWidth, 120, window.innerWidth - 120), y: clamp(((1 - at.y) / 2) * window.innerHeight, 60, window.innerHeight - 215) } : null);
  } else {
    hud.moveMenu(menuSpot(hands.chosenBox));
    showWishes();
  }
  // Strong from afar, almost nothing up close, so building stays sharp.
  const wanted = state.miniature ? 0.16 + 0.84 * clamp(orbit.distanceShare * 1.7, 0, 1) : 0;
  strength += (wanted - strength) * Math.min(1, dt * 6);
  lens.strength = strength;
  if (frame++ % QUALITY[state.quality].shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  lens.render(scene, orbit.camera);
}

let last = 0;
let counted = 0;
let since = 0;
let slowFor = 0;
function loop(now: number): void {
  // Another window took over: this one stops, so that it never writes over what is done there.
  if (!isMine()) { hud.showElsewhere(); return; }
  requestAnimationFrame(loop);
  if (film) takeMore(1, true); // Behind it, and slowly, so the film does not stop.
  if (measuring || film) { last = now; return; }
  const elapsed = (now - last) / 1000;
  last = now;
  if (elapsed <= 0) return;
  draw(Math.min(elapsed, 0.1));
  if (elapsed > 0.5) { counted = since = 0; return; } // The window was hidden.
  counted++;
  since += elapsed;
  if (since < 1 || opening) return;
  const fps = counted / since;
  counted = since = 0;
  hud.setSpeed(fps);
  slowFor = fps < 38 && time > 3 ? slowFor + 1 : 0;
  if (chosenByHand || slowFor < 3) return;
  slowFor = 0;
  const next = QUALITY_ORDER[QUALITY_ORDER.indexOf(state.quality) + 1];
  if (next) {
    setQuality(next);
    hud.setNote('Baixei a qualidade para rodar mais liso. Dá para voltar no botão.');
  } else if (state.miniature && fps < 28) {
    state.miniature = false;
    hud.show(state);
    hud.setNote('Desliguei o efeito maquete para rodar mais liso.');
  }
}

const still = import.meta.env.DEV && new URLSearchParams(location.search).has('still');
if (first.opening) void enterByFilm(first.opening);
else showOpening(false);
// The sound of the place stops with the window out of sight.
document.addEventListener('visibilitychange', () => { if (document.hidden) void sounds.context?.suspend(); else if (sounds.context && !film) sounds.wake(); });
window.addEventListener('pointerdown', () => { if (!film) sounds.wake(); });
if (import.meta.env.DEV) {
  Object.assign(window, {
    __paiol: {
      state, orbit, renderer, lens, score, setQuality, session, almanac, daylight, live, place, hands, indoors, enter, leave, readyCorner, emptySite, draw,
      /** Times the picture with one thing less at a time, to find what weighs. In milliseconds. */
      async diagnose() {
        measuring = true;
        const { greenery } = place;
        const { quality: chosen } = state;
        let shadows = true;
        const picture = (): void => { renderer.shadowMap.needsUpdate = shadows; lens.render(scene, orbit.camera); };
        const from = (quality: Quality, change: () => void) => () => { greenery.group.visible = shadows = true; lens.strength = 0.6; place.scene.visible = true; setQuality(quality); change(); };
        const less = (quality: Quality): { name: string; set(): void }[] => [
          { name: `${quality}: all, shadows every picture`, set: from(quality, () => {}) },
          { name: `${quality}: shadows not redrawn`, set: from(quality, () => { shadows = false; }) },
          { name: `${quality}: no smooth edges`, set: from(quality, () => { shadows = false; lens.setDepth(0, QUALITY[quality].packed); }) },
          { name: `${quality}: no miniature`, set: from(quality, () => { shadows = false; lens.strength = 0; }) },
          { name: `${quality}: no grass`, set: from(quality, () => { shadows = false; greenery.setGrass(0); }) },
          { name: `${quality}: no woods nor grass`, set: from(quality, () => { shadows = false; greenery.group.visible = false; }) },
          { name: `${quality}: empty`, set: from(quality, () => { shadows = false; place.scene.visible = false; }) },
          { name: `${quality}: a quarter of the points`, set: from(quality, () => { shadows = false; const s = renderer.getDrawingBufferSize(new THREE.Vector2()); lens.setSize(s.x >> 1, s.y >> 1); }) },
        ];
        const times = await measure(renderer, picture, [...less('high'), ...less('low')]);
        from(chosen, () => {})();
        measuring = false;
        return { card: cardName(renderer), size: [canvas.width, canvas.height], times: Object.fromEntries(times.map(({ name, ms }) => [name, Number(ms.toFixed(1))])) };
      },
      /** Draws one frame from a given view, for pictures and measures. */
      shot(view: Partial<typeof orbit.goal>, at = 4.2) {
        Object.assign(orbit.goal, view);
        orbit.settle(1);
        time = at;
        strength = state.miniature ? 0.16 + 0.84 * clamp(orbit.distanceShare * 1.7, 0, 1) : 0;
        frame = 0;
        daylight.update(time, 0, almanac.heavens, orbit.view, true);
        renderer.info.autoReset = false;
        renderer.info.reset();
        draw(0.001);
        renderer.getContext().finish();
        return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      },
    },
  });
}
if (!still) requestAnimationFrame((now) => { last = now; requestAnimationFrame(loop); });
