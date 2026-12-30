// Interfaces between the game and the other parts; see the README in the repository root.
import type * as THREE from 'three';

export type Quality = 'low' | 'medium' | 'high';
export type Mode = 'skate' | 'walk';
export type XZ = [number, number];

export interface Landmark {
  id: string; name: string; replaces: string[];
  position: [number, number, number]; rotationY: number;
  build(ctx: { quality: 'low' | 'high' }): THREE.Object3D;
  colliders?: { outer: XZ[]; y0: number; y1: number }[];
  bridge?: string;
  walkable?: { outer: XZ[]; y: number }[];
  /** Low platforms over the ice, such as a pontoon: you walk on them, and climb on and off from the ice like at a quay. */
  jetties?: { outer: XZ[]; y: number }[];
  /** Where the quay has no wall or edge, because a gangway leads onto the bank there. */
  gaps?: XZ[][];
  /** Where the height data has a hump that would bury a stair: the ground is brought down to y inside this outline. */
  level?: { outer: XZ[]; y: number };
  /** Front lines [x0, z0, x1, z1] that cover an ordinary house completely; no ordinary shopfront is put there. */
  covers?: [number, number, number, number][];
}

export interface CharacterState {
  mode: Mode; speed: number; /** rad/s, positive is left */ turn: number; grounded: boolean; braking: boolean; pushing: boolean;
  /** 0..1, ducking under a low bridge */ duck: number;
  /** 0..1 while stepping on or off the quay, otherwise null */ climb: number | null;
}
/** Where the feet are in the world, for tracks. */
export interface Feet { left: THREE.Vector3; right: THREE.Vector3; leftDown: boolean; rightDown: boolean }
export interface Character { object: THREE.Object3D; feet?: Feet; update(dt: number, state: CharacterState): void }
export interface Prop { object: THREE.Object3D; update?(dt: number, focus: THREE.Vector3): void }
export interface Path { line: [number, number, number][]; mode: Mode; closed: boolean; /** people per metre compared with an ordinary street */ busy?: number;
  /** The height to stand on at a point for someone at height y, or null where nobody can stand */ floor?(x: number, z: number, y: number): number | null }
/** Someone who stands still; yaw 0 looks at -z. */
export interface Bystander { x: number; y: number; z: number; yaw: number }

export type MaterialName = 'ice' | 'snow' | 'road' | 'quay' | 'wall' | 'roof' | 'bridge';
export interface Look {
  materials: Record<MaterialName, THREE.Material> & { pave?: THREE.Material; coping?: THREE.Material };
  update(dt: number, elapsed: number, focus: THREE.Vector3): void;
  render?(dt: number): void;
  resize?(w: number, h: number): void;
  /** Compiles every shader and sends these objects to the graphics card, without blocking the page more than a moment at a time. */
  prepare?(objects: THREE.Object3D[], onProgress?: (f: number) => void): Promise<void>;
  /** Leaves something small out of the reflection in the ice. */
  skipReflection?(o: THREE.Object3D): void;
  setTime?(name: string, seconds?: number): void;
  /** Light inside a building instead of the sun, sky and fog; null goes back outside. */
  setIndoor?(o: Indoor | null): void;
  setQuality?(q: Quality): void;
  tracks?: { update(feet: Feet, mode: Mode, floor?: number): void; spray?(position: THREE.Vector3, velocity: THREE.Vector3, amount: number): void };
  /** Puts rooms behind the lit windows of an object that already stands in place, and returns the light they throw on the street. Also takes ordinary walls. */
  dress?(o: THREE.Object3D, groundAt: (x: number, z: number) => number): LightSource[];
  /** Light of every lantern and shop window in one map, and the shade along the walls. After setShore, before prepare. */
  setCity?(city: { bounds: { minX: number; minZ: number; maxX: number; maxZ: number }; buildings: number[][]; ground: { heights: Int16Array; nx: number; nz: number; cell: number }; sources: LightSource[]; snow: THREE.BufferGeometry[]; pave: THREE.BufferGeometry[] }): void;
  /** Real seconds per frame: adapts the resolution. True while there is room left before a lower quality is needed. */
  pace?(real: number): boolean;
  /** Outlines of the water, for snow along the quays. */
  setShore?(water: { outer: XZ[]; holes: XZ[][] }[]): void;
}
export interface Indoor { sun: THREE.ColorRepresentation; sunPower: number; /** direction towards the lamp */ from: [number, number, number]; sky: THREE.ColorRepresentation; ground: THREE.ColorRepresentation; hemi: number; exposure: number; environment: THREE.Texture; environmentPower: number }
/** y: height of the lamp. power: strength on the ground right below it. */
export interface LightSource { x: number; y: number; z: number; power: number; reach: number }
export interface LookContext { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; quality: Quality; iceY?: number }
/** The middle of a shopfront at street level, with the direction it looks in. */
export interface Shop { x: number; y: number; z: number; nx: number; nz: number; len: number; top: number; seed: number; awning?: boolean }
export interface Spot { x: number; y: number; z: number; rot: number }
export type Who = 'man' | 'vrouw';
export interface LookModule {
  createLook(ctx: LookContext): Look;
  /** Bodies built by tools/bodies.mjs, before createCharacter and createPeople. */
  loadBodies?(list: unknown[], data: ArrayBuffer): void;
  /** Photo materials for one street, from `base`; resolves when they are in use (or missing). */
  loadPhotos?(base: string, anisotropy?: number): Promise<void>;
  /** who: which of the two main characters. */
  createCharacter(options?: { who?: Who }): Character;
  createTrees?(at: { x: number; y: number; z: number; h: number }[]): Prop;
  /** edge: direction (x, z) and distance d to the quay, so that no light falls beyond it. */
  /** head: height of the light above y, for a lantern that hangs somewhere; it gets the glow but no mast. */
  createLamps?(at: { x: number; y: number; z: number; head?: number; edge?: { x: number; z: number; d: number } }[]): Prop;
  /** Moored boats: length and width of the berth; rot turns the length from +x, the door is on the +z side. */
  createBoats?(list: { x: number; y: number; z: number; rot: number; length: number; width: number; kind: 'woonboot' | 'tjalk' | 'sloep'; seed: number }[]): Prop;
  /** Strings of lights over the street, some with a star in the middle. */
  createFestoons?(list: { from: [number, number, number]; to: [number, number, number]; sag: number; star?: boolean }[]): Prop;
  /** Turns houses on a shopping street into shops and most others into homes, and returns the shops. street: 2 for a shopping street, 1 for another street, 0 for none. Before Look.dress. */
  /** Icicles along the eaves of the baked walls. */
  createIcicles?(walls: THREE.Mesh[]): Prop;
  /** Ornamental gables, hoist beams and shutters on the baked walls that face a street. */
  createGables?(walls: THREE.Mesh[], wall: THREE.Material, street: (x: number, z: number, nx: number, nz: number) => number): Prop;
  /** Koek-en-zopie stalls on the ice, each with a dog. */
  createZopie?(list: { x: number; y: number; z: number; rot?: number }[]): Prop;
  openShops?(walls: THREE.Mesh[], street: (x: number, z: number, nx: number, nz: number) => number): Shop[];
  /** Name boards, awnings and hanging signs on the shops; chalk: boards on the pavement. */
  createShopfronts?(shops: Shop[], chalk: Spot[]): Prop;
  /** Parked bicycles and planters; rot turns the length from +x. */
  createStreetProps?(bikes: Spot[], planters: Spot[]): Prop;
  /** Stalls with snacks, 3.2 by 2 metres; the counter looks to +z, turned by rot. */
  createStalls?(list: Spot[]): Prop;
  /** Smoke from chimneys. */
  createSmoke?(list: { x: number; y: number; z: number }[]): Prop;
  createPeople?(paths: Path[], stands?: Bystander[], count?: number): Prop;
  /** Uniforms that follow the time of day. */
  shared?: { uTime: { value: number }; uNight: { value: number } };
}
