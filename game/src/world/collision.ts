import type { World, Deck, Slope } from './load';
import type { Landmark, XZ } from '../contract';

export type WallKind = 'quay' | 'edge' | 'rail' | 'building' | 'object' | 'low' | 'end';
export interface Wall { ax: number; az: number; bx: number; bz: number; y0: number; y1: number; /** how far below y0 there must be room for a head */ head: number; kind: WallKind; ground: number; /** where the wall ends and the roof starts, for buildings */ eave: number }
export interface Contact { wall: Wall; nx: number; nz: number; px: number; pz: number }
export interface Floor { y: number; kind: 'ice' | 'ground' | 'deck' | 'ramp'; ceiling: number }

/** Someone upright is this much taller than the 0.9 m at which walls are felt; a house that hangs lower than that is closed. */
const HEAD = 0.8;

const CELL = 8;
const inRing = (x: number, z: number, r: ArrayLike<XZ>) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

function deckYAt(y: number, d: Slope | undefined, x: number, z: number) {
  if (!d) return y;
  const t = (x - d.a[0]) * d.u[0] + (z - d.a[1]) * d.u[1], s = Math.min(1, Math.max(0, (t - d.t0) / d.zone)), e = Math.min(1, Math.max(0, (d.t1 - t) / d.zone));
  return s < 1 ? d.ends[0] + (y - d.ends[0]) * s : d.ends[1] + (y - d.ends[1]) * e;
}

/** Everything the player can stand on or bump into. */
export class Collision {
  readonly iceY: number;
  private readonly grid = new Map<number, Wall[]>();
  private readonly rows: { x: number; z: number; x1: number; z1: number }[][];
  private readonly decks: Pick<Deck, 'outer' | 'holes' | 'y' | 'under' | 'slope'>[] = [];
  private readonly deckBoxes: number[][] = [];
  private readonly solids = new Map<number, { rings: XZ[][]; y0: number; y1: number; head: number }[]>();
  private readonly jetties: { outer: XZ[]; y: number }[] = [];
  private visited = 0;
  private readonly marks = new WeakMap<Wall, number>();

  constructor(private readonly w: World, hidden: Set<number>, landmarks: Landmark[], replacedDecks: Set<number>) {
    const d = w.data; this.iceY = d.iceY;
    // Water edges sorted into 4 m rows, for a quick point-in-water test.
    this.rows = Array.from({ length: Math.ceil((d.bounds.maxZ - d.bounds.minZ) / 4) + 1 }, () => []);
    for (const p of d.water) for (const ring of [p.outer, ...p.holes]) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j], [bx, bz] = ring[i];
      const a = Math.max(0, Math.floor((Math.min(az, bz) - d.bounds.minZ) / 4)), b = Math.min(this.rows.length - 1, Math.floor((Math.max(az, bz) - d.bounds.minZ) / 4));
      for (let k = a; k <= b; k++) this.rows[k].push({ x: ax, z: az, x1: bx, z1: bz });
    }
    d.decks.forEach((k, i) => { if (!replacedDecks.has(i)) this.addDeck(k); });
    for (const l of landmarks) for (const s of l.walkable ?? []) {
      const own = l.bridge ? d.decks.find((k) => k.id === l.bridge || k.name === l.bridge) : undefined;
      this.addDeck({ outer: s.outer, holes: [], y: s.y, under: Math.min(s.y - 0.3, own?.under ?? Infinity) });
    }

    // A pier in the map data that stands too high to jump on is one you climb onto.
    const piers = d.obstacles.filter((o) => o.kind === 'pier' && o.y1 - this.iceY >= 0.75).map((o) => ({ outer: o.outer, y: o.y1 }));
    for (const j of [...landmarks.flatMap((l) => l.jetties ?? []), ...piers]) { this.jetties.push(j); this.addDeck({ outer: j.outer, holes: [], y: j.y, under: this.iceY }); }
    for (const j of this.jetties) this.jettySides(j);

    const gaps = landmarks.flatMap((l) => l.gaps ?? []);
    const q = d.quays;
    for (let i = 0; i < q.length; i += 6) {
      const g = q[i + 4], mx = (q[i] + q[i + 2]) / 2, mz = (q[i + 1] + q[i + 3]) / 2;
      if (gaps.some((r) => inRing(mx, mz, r))) continue;
      const ramp = d.ramps.find((r) => Math.hypot(r.x - mx, r.z - mz) < 4 && Math.abs((mx - r.x) * -r.nz + (mz - r.z) * r.nx) < r.half + 1.1);
      if (ramp) { this.besideRamp(ramp, q[i], q[i + 1], q[i + 2], q[i + 3], g); continue; }
      this.add(q[i], q[i + 1], q[i + 2], q[i + 3], this.iceY - 1, g - 0.35, 'quay', g);
      // From the street an unseen edge keeps the player from dropping off, except where a bridge continues.
      if (!this.decks.some((k, n) => this.inDeck(n, mx, mz, 0.3))) this.add(q[i], q[i + 1], q[i + 2], q[i + 3], g - 0.3, g + 3, 'edge', g);
    }
    const r = d.rails;
    for (let i = 0; i < r.length; i += 6) if (!replacedDecks.has(r[i + 5])) this.add(r[i], r[i + 1], r[i + 2], r[i + 3], r[i + 4] - 0.2, r[i + 4] + 1.3, 'rail', r[i + 4]);
    // The sides of a ramp have a handrail; the foot and the top are open.
    for (const p of d.ramps) for (const s of [-p.half, p.half]) for (let k = 0; k < 4; k++) {
      const t0 = (p.len * k) / 4, t1 = (p.len * (k + 1)) / 4, y = p.top + ((this.iceY - p.top) * (k + 0.5)) / 4;
      this.add(p.x + p.nx * t0 - p.nz * s, p.z + p.nz * t0 + p.nx * s, p.x + p.nx * t1 - p.nz * s, p.z + p.nz * t1 + p.nx * s, this.iceY - 1, y + 1, 'object', y);
    }
    const lowBridge = d.blocks;
    for (let i = 0; i < lowBridge.length; i += 5) this.add(lowBridge[i], lowBridge[i + 1], lowBridge[i + 2], lowBridge[i + 3], -10, lowBridge[i + 4], 'low', 0);
    const l = d.limits;
    for (let i = 0; i < l.length; i += 4) this.add(l[i], l[i + 1], l[i + 2], l[i + 3], -10, 100, 'end', 0);
    const e = d.ends;
    for (let i = 0; i < e.length; i += 4) this.add(e[i], e[i + 1], e[i + 2], e[i + 3], -10, 100, 'end', 0);
    const { minX, minZ, maxX, maxZ } = d.bounds, m = 3;
    const c: XZ[] = [[minX + m, minZ + m], [maxX - m, minZ + m], [maxX - m, maxZ - m], [minX + m, maxZ - m]];
    c.forEach((p, i) => this.add(p[0], p[1], c[(i + 1) % 4][0], c[(i + 1) % 4][1], -10, 100, 'end', 0));
    d.buildings.forEach((b, i) => { 
      if (hidden.has(i)) return;
      if (!b.over) return this.addSolid(b.r.map((f) => pairs(f)), b.foot - 1, b.t, 'building', b.e);
      // A house with a passage through it, or one that leans out over the street: you walk below that part.
      for (const p of b.solid ?? []) this.addSolid(p.map((f) => pairs(f)), b.foot - 1, b.t, 'building', b.e);
      for (const p of b.over) this.addSolid(p.r.map((f) => pairs(f)), p.y, b.t, 'building', b.e, HEAD);
    });
    for (const l of landmarks) for (const s of l.colliders ?? []) this.addSolid([s.outer], s.y0, s.y1, 'building');
    for (const o of d.obstacles) {
      this.addSolid([o.outer], o.y0, o.y1, 'object');
      if (o.y1 - this.iceY < 0.8) this.addDeck({ outer: o.outer, holes: [], y: o.y1, under: this.iceY }); // low enough to jump on
    }
  }

  /** Around a jetty: a wall seen from the ice and an edge seen from the planks, except where it runs on into a stair or another jetty. */
  private jettySides({ outer, y }: { outer: XZ[]; y: number }) {
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.5);
      for (let k = 0; k < n; k++) {
        const at = (t: number): XZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = at(k / n), r = at((k + 1) / n), m = at((k + 0.5) / n);
        let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (inRing(m[0] + nx * 0.05, m[1] + nz * 0.05, outer)) { nx = -nx; nz = -nz; }
        const x = m[0] + nx * 0.4, z = m[1] + nz * 0.4;
        if (!this.inWater(x, z) || this.decks.some((d, j) => Math.abs(d.y - y) < 0.7 && this.inDeck(j, x, z))) continue;
        this.add(p[0], p[1], r[0], r[1], this.iceY - 1, y - 0.35, 'quay', y);
        this.add(p[0], p[1], r[0], r[1], y - 0.3, y + 1.5, 'edge', y);
      }
    }
  }
  /** The height of the jetty at (x, z), if there is one. */
  jetty(x: number, z: number): number | null { return this.jetties.find((j) => inRing(x, z, j.outer))?.y ?? null; }
  /** The quay wall next to a ramp, cut open over the width of the ramp. */
  private besideRamp(r: { x: number; z: number; nx: number; nz: number; half: number }, ax: number, az: number, bx: number, bz: number, g: number) {
    const s = (x: number, z: number) => (x - r.x) * -r.nz + (z - r.z) * r.nx, a = s(ax, az), b = s(bx, bz), at = (v: number) => (v - a) / (b - a || 1);
    const part = (from: number, to: number) => {
      const t0 = Math.max(0, Math.min(1, from)), t1 = Math.max(0, Math.min(1, to)); if (Math.abs(t1 - t0) < 1e-3) return;
      const p = [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1] as const;
      this.add(...p, this.iceY - 1, g - 0.35, 'quay', g); this.add(...p, g - 0.3, g + 3, 'edge', g);
    };
    const lo = Math.min(at(-r.half), at(r.half)), hi = Math.max(at(-r.half), at(r.half));
    part(0, lo); part(hi, 1);
  }
  private addDeck(k: Pick<Deck, 'outer' | 'holes' | 'y' | 'under' | 'slope'>) {
    const xs = k.outer.map((p) => p[0]), zs = k.outer.map((p) => p[1]);
    this.decks.push(k); this.deckBoxes.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
  }
  /** A wall of a room that is not on the map, such as the halls of the museum. */
  addWall(a: XZ, b: XZ, y0: number, y1: number, kind: WallKind = 'building') { this.add(a[0], a[1], b[0], b[1], y0, y1, kind, y0); }
  /** A floor at height y, with a ceiling `high` metres above it. */
  addRoom(outer: XZ[], y: number, high: number) {
    this.addDeck({ outer, holes: [], y, under: y - 0.3 }); this.addDeck({ outer, holes: [], y: y + high + 0.3, under: y + high });
  }
  /** A trunk or a mast, standing at height y. */
  addPost(x: number, y: number, z: number, r: number) {
    const p: XZ[] = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    p.forEach((a, i) => this.add(a[0], a[1], p[(i + 1) % 4][0], p[(i + 1) % 4][1], y - 1, y + 3, 'object', y));
  }
  /** Something small against a wall, such as a parked bicycle: `half` to either side and `front` metres out from the wall, whose foot is at (x, z) and which faces (nx, nz).
   *  It runs on to the wall in a gentle slope at both ends, so whoever walks along the wall is led around it. */
  addLedge(x: number, y: number, z: number, nx: number, nz: number, half: number, front: number, h: number) {
    const e = half + front * 1.6, top = half * 0.8;
    this.ring([[-e, 0], [-top, front], [top, front], [e, 0]].map(([a, b]): XZ => [x - nz * a + nx * b, z + nx * a + nz * b]), y, h);
  }
  /** Something round to walk around: a person, a heap of snow. */
  addRound(x: number, y: number, z: number, r: number, h = 2) { this.ring(Array.from({ length: 8 }, (_, i): XZ => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r]), y, h); }
  /** Any small closed outline. */
  addOutline(p: XZ[], y: number, h: number) { this.ring(p, y, h); }
  private ring(p: XZ[], y: number, h: number) { p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.add(a[0], a[1], b[0], b[1], y - 1, y + h, 'object', y); }); }
  private addSolid(rings: XZ[][], y0: number, y1: number, kind: WallKind, eave = y1, head = 0) {
    for (const ring of rings) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; this.add(a[0], a[1], b[0], b[1], y0, y1, kind, y0, eave, head); });
    const xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]), s = { rings, y0, y1, head };
    this.cells(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (k) => { const l = this.solids.get(k); if (l) l.push(s); else this.solids.set(k, [s]); });
  }
  private add(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, kind: WallKind, ground: number, eave = y1, head = 0) {
    const wall = { ax, az, bx, bz, y0, y1, head, kind, ground, eave }, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / CELL)), seen = new Set<number>();
    for (let i = 0; i < n; i++) {
      const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n, x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n;
      this.cells(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), (k) => {
        if (seen.has(k)) return; seen.add(k);
        const l = this.grid.get(k); if (l) l.push(wall); else this.grid.set(k, [wall]);
      });
    }
  }
  private cells(x0: number, z0: number, x1: number, z1: number, f: (key: number) => void) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) f((i + 4096) * 8192 + j + 4096);
  }
  private near(x0: number, z0: number, x1: number, z1: number, f: (w: Wall) => void) {
    const mark = ++this.visited;
    this.cells(x0, z0, x1, z1, (k) => { for (const w of this.grid.get(k) ?? []) if (this.marks.get(w) !== mark) { this.marks.set(w, mark); f(w); } });
  }

  groundAt(x: number, z: number): number {
    const { nx, nz, cell } = this.w.data.terrain, b = this.w.data.bounds, h = this.w.heights;
    const u = Math.min(nx - 1.0001, Math.max(0, (x - b.minX) / cell)), v = Math.min(nz - 1.0001, Math.max(0, (z - b.minZ) / cell));
    const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * nx + i;
    return (p + q <= 1 ? h[k] + (h[k + 1] - h[k]) * p + (h[k + nx] - h[k]) * q : h[k + nx + 1] + (h[k + nx] - h[k + nx + 1]) * (1 - p) + (h[k + 1] - h[k + nx + 1]) * (1 - q)) / 100;
  }
  inWater(x: number, z: number): boolean {
    let c = false;
    for (const e of this.rows[Math.floor((z - this.w.data.bounds.minZ) / 4)] ?? []) if (e.z > z !== e.z1 > z && x < ((e.x1 - e.x) * (z - e.z)) / (e.z1 - e.z) + e.x) c = !c;
    return c;
  }
  private inDeck(i: number, x: number, z: number, pad = 0): boolean {
    const b = this.deckBoxes[i], k = this.decks[i];
    if (x < b[0] - pad || x > b[2] + pad || z < b[1] - pad || z > b[3] + pad) return false;
    const hit = (x: number, z: number) => inRing(x, z, k.outer) && !k.holes.some((h) => inRing(x, z, h));
    return hit(x, z) || (pad > 0 && (hit(x + pad, z) || hit(x - pad, z) || hit(x, z + pad) || hit(x, z - pad)));
  }
  /** Within the part of the city that is open to the player. */
  inArea(x: number, z: number): boolean {
    const l = this.w.data.limits; let c = !l.length;
    for (let i = 0; i < l.length; i += 4) if (l[i + 1] > z !== l[i + 3] > z && x < ((l[i + 2] - l[i]) * (z - l[i + 1])) / (l[i + 3] - l[i + 1]) + l[i]) c = !c;
    return c;
  }
  /** Inside something solid, for someone standing at height y. */
  inBuilding(x: number, z: number, y: number): boolean {
    const key = (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
    return (this.solids.get(key) ?? []).some((s) => y + 0.9 + s.head >= s.y0 && y + 0.35 <= s.y1 && inRing(x, z, s.rings[0]) && !s.rings.slice(1).some((h) => inRing(x, z, h)));
  }
  /** The floor below someone at height y, who can step up `step` metres. */
  floor(x: number, z: number, y: number, step = 0.6): Floor {
    const ice = this.inWater(x, z);
    const f: Floor = { y: ice ? this.iceY : this.groundAt(x, z), kind: ice ? 'ice' : 'ground', ceiling: Infinity };
    for (let i = 0; i < this.decks.length; i++) {
      if (!this.inDeck(i, x, z)) continue;
      const k = this.decks[i], top = deckYAt(k.y, k.slope, x, z);
      if (top <= y + step) { if (top > f.y) { f.y = top; f.kind = 'deck'; } } else if (k.under > f.y) f.ceiling = Math.min(f.ceiling, k.under);
    }
    if (ice) for (const r of this.w.data.ramps) {
      const dx = x - r.x, dz = z - r.z, t = dx * r.nx + dz * r.nz, s = dx * -r.nz + dz * r.nx;
      if (t < -0.2 || t > r.len || Math.abs(s) > r.half) continue;
      const top = r.top + (this.iceY - r.top) * Math.max(0, t / r.len);
      if (top <= y + step && top > f.y) { f.y = top; f.kind = 'ramp'; }
    }
    return f;
  }
  /** Pushes a circle out of the walls. Moves p and returns what it touched. */
  resolve(p: { x: number; z: number }, y: number, radius: number): Contact[] {
    const out: Contact[] = [];
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      this.near(p.x - radius, p.z - radius, p.x + radius, p.z + radius, (w) => {
        if (y + 0.9 + w.head < w.y0 || y + 0.35 > w.y1) return;
        const c = closest(w, p.x, p.z), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
        if (d >= radius || d < 1e-9) return;
        const nx = dx / d, nz = dz / d;
        p.x = c.x + nx * (radius + 1e-4); p.z = c.z + nz * (radius + 1e-4); moved = true;
        if (pass === 0) out.push({ wall: w, nx, nz, px: c.x, pz: c.z });
      });
      if (!moved) break;
    }
    return out;
  }
  /** True when a circle fits here without touching anything at height y. */
  free(x: number, z: number, y: number, radius: number, ignore: WallKind[] = []): boolean {
    let ok = this.inArea(x, z) && !this.inBuilding(x, z, y);
    if (ok) this.near(x - radius, z - radius, x + radius, z + radius, (w) => {
      if (!ok || ignore.includes(w.kind) || y + 0.9 + w.head < w.y0 || y + 0.35 > w.y1) return;
      const c = closest(w, x, z); if (Math.hypot(x - c.x, z - c.z) < radius) ok = false;
    });
    return ok;
  }
  /** Nearest wall of one of these kinds within `reach`. */
  nearest(x: number, z: number, reach: number, kinds: WallKind[]): Contact | null {
    let best: Contact | null = null, dist = reach;
    this.near(x - reach, z - reach, x + reach, z + reach, (w) => {
      if (!kinds.includes(w.kind)) return;
      const c = closest(w, x, z), d = Math.hypot(x - c.x, z - c.z);
      if (d < dist && d > 1e-6) { dist = d; best = { wall: w, nx: (x - c.x) / d, nz: (z - c.z) / d, px: c.x, pz: c.z }; }
    });
    return best;
  }
  /** Distance along direction (dx, dz) to the first wall that is there at height y; Infinity beyond `reach`. */
  ray(x: number, z: number, dx: number, dz: number, reach: number, y: number, kinds: WallKind[] = ['building']): number {
    let t = Infinity; const ex = dx * reach, ez = dz * reach;
    this.near(Math.min(x, x + ex), Math.min(z, z + ez), Math.max(x, x + ex), Math.max(z, z + ez), (w) => {
      if (!kinds.includes(w.kind) || y < w.y0 || y > w.eave) return;
      const wx = w.bx - w.ax, wz = w.bz - w.az, det = ex * wz - ez * wx; if (Math.abs(det) < 1e-9) return;
      const s = ((w.ax - x) * wz - (w.az - z) * wx) / det, u = ((w.ax - x) * ez - (w.az - z) * ex) / det;
      if (s > 0 && s <= 1 && u >= 0 && u <= 1) t = Math.min(t, s * reach);
    });
    return t;
  }
  /** The spot `off` metres in front of the nearest outer wall that reaches height y, and the direction away from that wall. */
  facade(x: number, z: number, reach: number, y: number, off: number): { x: number; z: number; nx: number; nz: number } | null {
    let best: { x: number; z: number; nx: number; nz: number } | null = null, dist = reach;
    this.near(x - reach, z - reach, x + reach, z + reach, (w) => {
      const ex = w.bx - w.ax, ez = w.bz - w.az, l = Math.hypot(ex, ez); if (w.kind !== 'building' || y > w.eave || l < 0.8) return;
      const t = Math.min(l - 0.3, Math.max(0.3, ((x - w.ax) * ex + (z - w.az) * ez) / l)), px = w.ax + (ex / l) * t, pz = w.az + (ez / l) * t, d = Math.hypot(x - px, z - pz);
      if (d >= dist) return;
      for (const s of [1, -1]) {
        const nx = (-ez / l) * s, nz = (ex / l) * s, qx = px + nx * off, qz = pz + nz * off, g = this.groundAt(qx, qz);
        if (this.inBuilding(qx, qz, g) || this.inBuilding(qx, qz, y) || this.inBuilding(px + nx * 0.1, pz + nz * 0.1, g) || !this.inBuilding(px - nx * 0.1, pz - nz * 0.1, y - 1)) continue;
        best = { x: qx, z: qz, nx, nz }; dist = d; break;
      }
    });
    return best;
  }
  /** Share (0..1) of the line that is free before a building or quay rises above it. */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    let t = 1; const dx = bx - ax, dz = bz - az;
    this.near(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), (w) => {
      if (w.kind !== 'building' && w.kind !== 'quay') return;
      const ex = w.bx - w.ax, ez = w.bz - w.az, det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) return;
      const s = ((w.ax - ax) * ez - (w.az - az) * ex) / det, u = ((w.ax - ax) * dz - (w.az - az) * dx) / det;
      if (s <= 0 || s >= t || u < 0 || u > 1) return;
      const y = ay + (by - ay) * s, top = w.kind === 'quay' ? w.ground + 0.3 : w.y1;
      if (y < top && (w.kind === 'quay' || y > w.y0)) t = s;
    });
    return t;
  }
}
const pairs = (f: number[]): XZ[] => { const o: XZ[] = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
function closest(w: Wall, x: number, z: number) {
  const ex = w.bx - w.ax, ez = w.bz - w.az, l = ex * ex + ez * ez;
  const t = l ? Math.min(1, Math.max(0, ((x - w.ax) * ex + (z - w.az) * ez) / l)) : 0;
  return { x: w.ax + ex * t, z: w.az + ez * t };
}
