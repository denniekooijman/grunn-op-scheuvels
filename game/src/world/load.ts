import * as THREE from 'three';
import type { Quality, XZ } from '../contract';

type Slice = [offset: number, length: number];
export interface Poly { outer: XZ[]; holes: XZ[][] }
/** The deck lies at `y` and slopes to ends[0] and ends[1] over `zone` metres, along direction u from point a. */
export interface Slope { a: XZ; u: XZ; t0: number; t1: number; ends: [number, number]; zone: number }
export interface Deck extends Poly { id: string; name: string; y: number; under: number; slope?: Slope; low?: boolean; klun?: boolean }
/** Planks from the quay at (x, z) down to the ice, in direction n. */
export interface Ramp { x: number; z: number; nx: number; nz: number; len: number; half: number; top: number }
export interface MeshEntry {
  layer: string; tile: string; deck?: number; wide: boolean; ranges?: number[];
  position: Slice; normal: Slice; index: Slice; uv?: Slice; color?: Slice; aSeed?: Slice; aTop?: Slice; aLen?: Slice;
}
export interface WorldData {
  placeholder: boolean; iceY: number;
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  terrain: { nx: number; nz: number; cell: number };
  water: Poly[]; decks: Deck[];
  quays: number[]; rails: number[]; ends: number[]; blocks: number[]; limits: number[];
  /** The closed edge: crush barriers (two ends and 1 for one with a sign), and the lines the mist hangs over. */
  barriers: number[]; mist: number[][];
  ramps: Ramp[]; signs: [number, number, number][];
  buildings: { id: string; g: number; foot: number; /** height of the eaves */ e: number; t: number; r: number[][];
    /** Only for a house with a passage or an overhang: the parts that stand on the ground, and the parts that hang at height y. */ solid?: number[][][]; over?: { y: number; r: number[][] }[] }[];
  routes: number[][];
  /** trees: x, z, height. lamps: masts, x, z. lanterns: x, z, and 1 when it hangs over the street instead of on a facade. */
  trees: number[]; lamps: number[]; lanterns: number[];
  streets: { name: string; kind?: string; line: XZ[] }[];
  obstacles: { kind: string; outer: XZ[]; y0: number; y1: number }[];
}
/** One file with geometry; `box` is what it covers (x0, z0, x1, z1), null for the file that is always needed. */
export interface PartInfo { file: string; size: number; box: [number, number, number, number] | null }
/** Sections that tools/pack.mjs rewrote: [offset, length, bytes per value, stride, scale]. */
type Packed = [number, number, number, number, number][];
export interface Part { meshes: MeshEntry[]; bin: ArrayBuffer; terrain?: Slice }
/** `parts` have arrived; `later` still has to be fetched, see stream.ts. */
export interface World { data: WorldData; heights: Int16Array; parts: Part[]; later: PartInfo[] }

/** The files are gzipped by the bake step, so any plain file host serves them small. */
function unpack(b: ArrayBuffer): Promise<ArrayBuffer> | ArrayBuffer {
  const head = new Uint8Array(b, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** Undoes tools/pack.mjs, in place. A scale means the values were floats. */
function restore(bin: ArrayBuffer, sections: Packed): ArrayBuffer {
  for (const [at, n, size, stride, scale] of sections) {
    const bytes = new Uint8Array(bin, at, n * size).slice(), steps = new Int32Array(stride);
    const out = scale ? new Float32Array(bin, at, n) : size === 2 ? new Uint16Array(bin, at, n) : new Uint32Array(bin, at, n);
    for (let i = 0, c = 0; i < n; i++) {
      let folded = 0;
      for (let b = 0; b < size; b++) folded |= bytes[b * n + i] << (b * 8);
      steps[c] = (steps[c] + ((folded >>> 1) ^ -(folded & 1))) | 0;
      out[i] = scale ? steps[c] / scale : steps[c];
      if (++c === stride) c = 0;
    }
  }
  return bin;
}

/** Reads a file and reports how many bytes have arrived. */
async function read(r: Response, onBytes?: (n: number) => void): Promise<ArrayBuffer> {
  if (!r.body || !onBytes) return r.arrayBuffer();
  const parts: Uint8Array<ArrayBuffer>[] = [], reader = r.body.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); onBytes(value.length); }
  return new Blob(parts).arrayBuffer();
}

async function get(name: string) {
  const r = await fetch(`${import.meta.env.BASE_URL}world/${name}`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r;
}
/** A file starts with the length of its description, then the description, then the numbers it points into. */
function open<T>(bin: ArrayBuffer): { head: T; body: ArrayBuffer } {
  const n = new DataView(bin).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))) as T, body: bin.slice(4 + n) };
}
export async function loadPart(p: PartInfo, onBytes?: (n: number) => void): Promise<Part> {
  const { head: { packed, ...rest }, body } = open<Omit<Part, 'bin'> & { packed: Packed }>(await unpack(await read(await get(p.file), onBytes)));
  return { ...rest, bin: restore(body, packed) };
}
/** Metres from a point to the edge of a part; 0 inside it and for the part that is always needed. */
export const metresTo = ({ box }: PartInfo, x: number, z: number) => (box ? Math.hypot(Math.max(box[0] - x, x - box[2], 0), Math.max(box[1] - z, z - box[3], 0)) : 0);

/** Fetches the parts within `reach` metres of a point. The collision data arrives before the numbers, so building can start in between. */
export function loadWorld([x, z]: XZ, reach: number, onProgress?: (f: number) => void): { data: Promise<WorldData>; world: Promise<World> } {
  const data = get('world.json').then((r) => r.json() as Promise<WorldData>);
  const world = get('parts.json').then((r) => r.json() as Promise<PartInfo[]>).then(async (list) => {
    const now = list.filter((p) => metresTo(p, x, z) <= reach), total = now.reduce((s, p) => s + p.size, 0); let got = 0;
    const parts = await Promise.all(now.map((p) => loadPart(p, (n) => { got += n; onProgress?.(Math.min(1, got / total)); }))), base = parts.find((p) => p.terrain)!;
    return { data: await data, parts, later: list.filter((p) => !now.includes(p)), heights: new Int16Array(base.bin, ...base.terrain!) };
  });
  world.catch(() => {}); // reported where it is awaited
  return { data, world };
}

/** The people, built beforehand by tools/bodies.mjs: a list of parts and the numbers they point into. */
export async function loadBodies(quality: Quality): Promise<{ list: unknown[]; data: ArrayBuffer } | null> {
  try {
    const { head: { list, sections }, body } = open<{ list: unknown[]; sections: Packed }>(await unpack(await (await get(`bodies-${quality}.bin`)).arrayBuffer()));
    return { list, data: restore(body, sections) };
  } catch (e) { console.warn(`bodies-${quality}.bin ontbreekt, de lichamen worden hier gebouwd`, e); return null; }
}

/** Builds the geometry of one mesh, leaving out the buildings that a landmark replaces. */
export function geometryOf(w: Part, e: MeshEntry, hidden: Set<number>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), { bin } = w;
  const position = new Float32Array(bin, ...e.position);
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, ...e.normal), 3, true));
  let uv: Float32Array;
  if (e.uv) uv = new Float32Array(bin, ...e.uv);
  else {
    uv = new Float32Array((position.length / 3) * 2);
    for (let i = 0, j = 0; i < position.length; i += 3) { uv[j++] = position[i]; uv[j++] = position[i + 2]; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (e.color) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(bin, ...e.color), 3, true));
  for (const k of ['aSeed', 'aTop', 'aLen'] as const) { const s = e[k]; if (s) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(bin, ...s), 1)); }
  let index: Uint16Array | Uint32Array = e.wide ? new Uint32Array(bin, ...e.index) : new Uint16Array(bin, ...e.index);
  if (e.ranges && hidden.size) {
    const keep: number[] = []; let skipped = false;
    for (let i = 0; i < e.ranges.length; i += 3) {
      if (hidden.has(e.ranges[i])) { skipped = true; continue; }
      for (let k = e.ranges[i + 1], end = k + e.ranges[i + 2]; k < end; k++) keep.push(index[k]);
    }
    if (skipped) index = e.wide ? Uint32Array.from(keep) : Uint16Array.from(keep);
  }
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}
