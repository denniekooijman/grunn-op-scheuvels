import { icicles } from './src/icicles';
import { gables, type StreetInFront } from './src/gables';
import { zopie } from './src/zopie';
import * as THREE from 'three';
import { Mood } from './src/mood';
import type { Indoor, TimeOfDay } from './src/atmosphere';
import { QUALITY, type Quality, type QualityName } from './src/quality';
import { createIce, type Ice } from './src/ice';
import { addSnowCap, createSnowMaterials } from './src/snow';
import { Tracks } from './src/tracks';
import { createWallMaterial } from './src/facade';
import { createTrees as trees } from './src/trees';
import { createLamps as lamps } from './src/lamps';
import { createCharacter as character, type Character, type CharacterOptions } from './src/character';
import { createPeople as people, type Bystander } from './src/people';
import { shared } from './src/shared';
import { createFleet as fleet, createFestoons, createSmoke, type Boat } from './src/dressing';
import { Windows } from './src/windows';
import { createShopfronts as shopfronts, openShops, type Shop } from './src/shops';
import { createInstanced, type Placement } from './src/props';
import { bakeCity, type LightSource, type CityInput } from './src/city-light';

export { addSnowCap, shared, QUALITY, type Quality, type QualityName, type TimeOfDay, type Character };
/** Leest de vooraf gebouwde lichamen (game/tools/bodies.mjs), vóór createCharacter en createPeople. */
export { loadBodies, type Entry as PackedBody } from './src/body-store';
export { TIMES } from './src/atmosphere';
export { createHouse, createTrim, createTrimMaterial, mergeHouses } from './src/facade';
export { createProp, createInstanced, createBikeRack, createStall, createStalls, createHouseboat, createSteps, createStringLights, createStringLightsMany, createHalos, createPools, createSteam } from './src/props';

export interface LookContext {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  quality: QualityName; time?: TimeOfDay;
  /** Hoogte van het ijs (NAP). Zonder waarde wordt die van de eerste ijsmesh gelezen. */
  iceY?: number;
}
export interface Look {
  materials: Record<'ice' | 'snow' | 'road' | 'quay' | 'wall' | 'roof' | 'bridge' | 'pave' | 'coping', THREE.MeshStandardMaterial>;
  /** focus = plek van de speler. */
  update(dt: number, elapsed: number, focus: THREE.Vector3): void;
  render(dt?: number): void;
  resize(w?: number, h?: number): void;
  /** Vertaalt alle shaders en brengt deze objecten alvast naar de videokaart, in stukjes, zodat het beeld later niet hapert. */
  prepare(objects: THREE.Object3D[], onProgress?: (f: number) => void): Promise<void>;
  setTime(name: TimeOfDay, seconds?: number): void;
  /** Licht binnen een gebouw; null = weer buiten. */
  setIndoor(o: Indoor | null): void;
  setQuality(q: QualityName): void;
  /** Schaatssporen, voetstappen en opspattend ijs. */
  tracks: { update(feet: Character['feet'], mode: 'skate' | 'walk', floor?: number): void; spray(position: THREE.Vector3, velocity: THREE.Vector3, amount: number): void; clear(): void };
  /** Hoe hard het sneeuwt, 0..1. */
  setSnowfall(amount: number): void;
  /** Waterpolygonen uit water.json: legt meer sneeuw langs kades en boten. */
  setShore: Ice['setShore'];
  /** Rekent één keer het licht van alle lantaarns en etalages uit, en de afstand tot de gevels. */
  setCity(input: Omit<CityInput, 'iceY'>): void;
  /**
   * Geeft de ramen (`window-lit`) in dit object een kamer achter het glas, en zoekt welke etalages en lage ramen licht op straat werpen.
   * Ook voor gewone gevels. groundAt = hoogte van het maaiveld.
   */
  dress(o: THREE.Object3D, groundAt: (x: number, z: number) => number): LightSource[];
  /** Echte tijd per beeld: past de resolutie aan. true = er is nog speling voordat een lagere stand nodig is. */
  pace(real: number): boolean;
  /** Verberg een object in de spiegeling van het ijs (scheelt tekenwerk). */
  skipReflection(o: THREE.Object3D): void;
  readonly quality: Quality;
}

/** Laatst gekozen kwaliteit, zodat bomen, lantaarns en mensen vanzelf meedoen. */
let current: Quality = QUALITY.high;
const followers = new Set<(q: Quality) => void>();

import { applyPhotoDetail } from './src/photo';
export { loadPhotos, photoUniforms, applyPhotoDetail } from './src/photo';

export function createLook(ctx: LookContext): Look {
  const mood = new Mood({ renderer: ctx.renderer, scene: ctx.scene, camera: ctx.camera, quality: ctx.quality, time: ctx.time });
  current = mood.quality; let iceY = ctx.iceY, found = ctx.iceY !== undefined;
  const ice = createIce(ctx.renderer, ctx.scene, ctx.camera, current, { iceY }), snow = createSnowMaterials(current, { iceY }), tracks = new Tracks(current), windows = new Windows(current), wall = createWallMaterial(current);
  ctx.scene.add(tracks.object); ice.skip(tracks.object);
  mood.onQuality((q) => {
    current = q; ice.setQuality(q); snow.setQuality(q); tracks.setQuality(q); windows.setQuality(q);
    // Het gevelmateriaal wordt ter plekke vervangen, zodat bestaande meshes het houden.
    const n = createWallMaterial(q); wall.onBeforeCompile = n.onBeforeCompile; wall.customProgramCacheKey = n.customProgramCacheKey; wall.defines = { ...n.defines }; wall.needsUpdate = true;
    followers.forEach((f) => f(q));
  });
  let inside = false; const known = new WeakSet<THREE.Object3D>(); let scan = 0; const box = new THREE.Box3();
  // Ijsmeshes die de game later toevoegt vinden we zelf; ze horen niet in hun eigen spiegelbeeld.
  const findIce = () => ctx.scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || known.has(m)) return;
    // Grond op kadehoogte is vanaf het ijs nooit in de spiegeling te zien.
    if (m.material === snow.snow || m.material === snow.road || m.name === 'lichtvlek') { known.add(m); ice.skip(m); return; }
    if (m.material !== ice.material) return;
    known.add(m); ice.add(m); if (!found) { found = true; iceY = box.setFromObject(m).max.y; ice.setIceY(iceY); snow.setIceY(iceY); }
  });
  return {
    materials: { ice: ice.material, snow: snow.snow, road: snow.road, quay: snow.quay, roof: snow.roof, bridge: snow.bridge, pave: snow.road, coping: snow.snow, wall },
    tracks: { update: (f, mode, floor) => tracks.update(f.left, f.right, mode, f.leftDown, f.rightDown, floor), spray: (p, v, a) => tracks.spray(p, v, a), clear: () => tracks.clear() },
    update(dt, _elapsed, focus) { if (scan-- <= 0) { scan = 60; findIce(); } mood.update(dt, focus); },
    render() { if (!inside) ice.update(); mood.render(); },
    resize() { mood.resize(); },
    async prepare(objects, onProgress) {
      const { renderer, scene, camera } = ctx, pause = () => new Promise((r) => setTimeout(r));
      // Een shader hoort bij het soort doel: met nabewerking tekent het spel in een HalfFloat-doel, anders recht op het scherm.
      const rt = mood.quality.post ? new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }) : null;
      const inTarget = <T>(f: () => T): T => { const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); try { return f(); } finally { renderer.setRenderTarget(old); } };
      findIce(); scene.updateMatrixWorld();
      const done = inTarget(() => renderer.compileAsync(scene, camera)), list = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
      const timer = setInterval(() => onProgress?.((0.6 * list.filter((p) => p.isReady()).length) / Math.max(1, list.length)), 150);
      await done.finally(() => clearInterval(timer));
      const lit = new Set<THREE.Object3D>(); scene.traverse((o) => { if ((o as THREE.Light).isLight) for (let p: THREE.Object3D | null = o; p; p = p.parent) lit.add(p); });
      for (let i = 0; i < objects.length; i += 24) {
        onProgress?.(0.6 + (0.4 * i) / objects.length); await pause();
        // Even alleen dit groepje in beeld, ook wat achter de camera staat; de lampen blijven, want hun aantal zit in de shader.
        const now = new Set(objects.slice(i, i + 24)), seen = scene.children.map((o) => [o, o.visible] as const), culled: THREE.Object3D[] = [], shadows = renderer.shadowMap.autoUpdate, needs = renderer.shadowMap.needsUpdate;
        for (const [o, was] of seen) o.visible = now.has(o) || (lit.has(o) && was);
        for (const o of now) o.traverse((m) => { if (m.frustumCulled) { m.frustumCulled = false; culled.push(m); } });
        renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
        try { inTarget(() => renderer.render(scene, camera)); } finally {
          for (const [o, was] of seen) o.visible = was;
          for (const m of culled) m.frustumCulled = true;
          renderer.shadowMap.autoUpdate = shadows; renderer.shadowMap.needsUpdate = needs;
        }
      }
      rt?.dispose(); onProgress?.(1);
    },
    setIndoor: (o) => { inside = o !== null; mood.atmosphere.setIndoor(o); }, setTime: (n, s) => mood.setTime(n, s), setQuality: (q) => mood.setQuality(q), setSnowfall: (a) => mood.snowfall.setAmount(a),
    dress: (o, g) => { applyPhotoDetail(o); return windows.dress(o, g, wall); },
    setCity: (o) => bakeCity(ctx.renderer, mood.quality, { ...o, iceY }), pace: (real) => mood.pace(real),
    setShore: (p) => ice.setShore(p), skipReflection: (o) => ice.skip(o), get quality() { return mood.quality; },
  };
}

const follow = <T extends { setQuality(q: Quality): void; dispose?(): void }>(o: T): T => {
  const cb = (q: Quality) => o.setQuality(q);
  followers.add(cb);
  const dispose = o.dispose?.bind(o);
  if (dispose) o.dispose = () => { followers.delete(cb); dispose(); };
  return o;
};
export const createCharacter = (o: CharacterOptions = {}): Character => follow(character({ quality: current, ...o }));
export const createTrees = (list: { x: number; y: number; z: number; h: number }[]) => follow(trees(list, current));
export const createIcicles = (walls: THREE.Mesh[]) => follow(icicles(walls, current));
export const createGables = (walls: THREE.Mesh[], wall: THREE.Material, street: StreetInFront) => gables(walls, wall, street);
export const createZopie = zopie;
export const createLamps = (list: Parameters<typeof lamps>[0]) => follow(lamps(list, current));
export const createBoats = (list: Boat[]) => follow(fleet(list, current));
export { createFestoons, createSmoke, openShops };
export const createShopfronts = (shops: Shop[], chalk: Parameters<typeof shopfronts>[1]) => follow(shopfronts(shops, chalk));
/** Geparkeerde fietsen en plantenbakken langs de gevels. */
export function createStreetProps(bikes: Placement[], planters: Placement[]) {
  const object = new THREE.Group(); object.name = 'straat'; const parts = [createInstanced('bike', bikes, current, 10, 85), createInstanced('planter', planters, current, 10, 90)]; for (const p of parts) object.add(p.object);
  return follow({ object, update(dt: number, focus: THREE.Vector3) { for (const p of parts) p.update(dt, focus); }, setQuality(q: Quality) { for (const p of parts) p.setQuality(q); } });
}
export interface PeopleLine { line: [number, number, number][]; mode: 'skate' | 'walk'; closed: boolean; busy?: number; floor?(x: number, z: number, y: number): number | null }
/** Zonder aantal: hooguit 42 lopers en schaatsers (22 op 'low'); ze blijven in de buurt van de speler. stands: plekken waar mensen stilstaan. */
export function createPeople(paths: PeopleLine[], stands: Bystander[] = [], count?: number) {
  const len = paths.reduce((s, p) => { for (let i = 1; i < p.line.length; i++) s += Math.hypot(p.line[i][0] - p.line[i - 1][0], p.line[i][2] - p.line[i - 1][2]); return s; }, 0);
  const n = count ?? Math.min(current.name === 'low' ? 22 : 42, Math.ceil(len / 45));
  return follow(people(paths.map((p) => ({ points: p.line.map((q) => [q[0], q[2]] as [number, number]), y: p.line.map((q) => q[1]), mode: p.mode, loop: p.closed, busy: p.busy, floor: p.floor })), n, current, stands));
}
