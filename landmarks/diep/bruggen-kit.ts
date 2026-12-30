// Bridge building blocks. All coordinates are local world metres [x, z]; the caller moves the frame, so numbers
// from the map data can be used as they are. Every part is a closed solid: skaters see all of it from below.
import * as THREE from 'three';
import { Kit, type MatName, type Opening, type P2, type P3 } from './kit';
import type { Landmark } from './types';

export const SNOW = 0xf4f8ff;
export const BRICK = 0x7d5446;
export const STONE = 0xb9b2a4;
export type Collider = NonNullable<Landmark['colliders']>[number];

export const lerp = (a: number, b: number, f: number): number => a + (b - a) * f;
export const mix = (a: P2, b: P2, f: number): P2 => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
export const dist = (a: P2, b: P2): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Point moved from `a` in the direction of `b`. */
export const toward = (a: P2, b: P2, d: number): P2 => mix(a, b, d / dist(a, b));
/** Rectangle of half width `t` around the line a-b, for colliders. */
export function strip(a: P2, b: P2, t: number, ext = 0): P2[] {
  const l = dist(a, b) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
  const p: P2 = [a[0] - ux * ext, a[1] - uz * ext], q: P2 = [b[0] + ux * ext, b[1] + uz * ext];
  return [[p[0] - uz * t, p[1] + ux * t], [q[0] - uz * t, q[1] + ux * t], [q[0] + uz * t, q[1] - ux * t], [p[0] + uz * t, p[1] - ux * t]];
}

/** Solid with four plan corners and its own bottom and top height per corner. `skip`: t, b or a side number 0..3. */
export function hexa(k: Kit, mat: MatName, color: number, pl: P2[], yb: number | number[], yt: number | number[], skip = '', u0 = 0): void {
  const id = [0, 1, 2, 3];
  const area = pl.reduce((s, p, i) => { const q = pl[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) id.reverse();
  const B = (i: number) => (typeof yb === 'number' ? yb : yb[i]), T = (i: number) => (typeof yt === 'number' ? yt : yt[i]);
  const lo = (i: number): P3 => [pl[i][0], B(i), pl[i][1]], hi = (i: number): P3 => [pl[i][0], T(i), pl[i][1]];
  id.forEach((i, n) => {
    const j = id[(n + 1) % 4], side = area < 0 ? j : i;
    if (skip.includes(String(side))) return;
    const l = dist(pl[i], pl[j]) / 2, u = u0 / 2;
    k.quad(mat, color, lo(j), lo(i), hi(i), hi(j), [[u + l, B(j) / 2], [u, B(i) / 2], [u, T(i) / 2], [u + l, T(j) / 2]]);
  });
  const [a, b, c, d] = id;
  if (!skip.includes('t')) k.quad(mat, color, hi(d), hi(c), hi(b), hi(a));
  if (!skip.includes('b')) k.quad(mat, color, lo(a), lo(b), lo(c), lo(d));
}

/** Straight beam between two plan points; offsets n0..n1 are measured sideways from the line. */
export function beam(k: Kit, mat: MatName, color: number, a: P2, b: P2, n0: number, n1: number, yb: [number, number] | number, yt: [number, number] | number, skip = ''): void {
  const l = dist(a, b), x = -(b[1] - a[1]) / l, z = (b[0] - a[0]) / l;
  const o = (p: P2, n: number): P2 => [p[0] + x * n, p[1] + z * n];
  const f = (y: [number, number] | number) => (typeof y === 'number' ? y : [y[0], y[1], y[1], y[0]]);
  hexa(k, mat, color, [o(a, n0), o(b, n0), o(b, n1), o(a, n1)], f(yb), f(yt), skip);
}

/** Polyline moved sideways with mitred corners; positive is to the left hand side when z points down. */
function offset(line: P2[], d: number): P2[] {
  return line.map((p, i) => {
    const n = (a: P2, b: P2): P2 => { const l = dist(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const s = i ? n(line[i - 1], p) : n(p, line[1]), e = i < line.length - 1 ? n(p, line[i + 1]) : s;
    const m: P2 = [s[0] + e[0], s[1] + e[1]], q = d / Math.max(0.6, (m[0] * s[0] + m[1] * s[1]));
    return [p[0] + m[0] * q, p[1] + m[1] * q];
  });
}

export type RailStyle = 'bars' | 'lattice' | 'lines' | 'none';
export interface RailLook { style: RailStyle; color: number; h?: number; step?: number }

/** Railing with real balusters, or crossed laths, or only horizontal tubes. */
export function rail(k: Kit, line: P3[], o: RailLook): void {
  if (o.style === 'none') return;
  const h = o.h ?? 1.05;
  if (o.style === 'lines') { k.railing(line, { h, color: o.color, rails: 5, step: o.step ?? 2 }); return; }
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (l < 0.15) continue;
    k.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
      const dy = b[1] - a[1], y = (x: number) => (dy * x) / l;
      const lath = (y0: number, t: number, w: number, m: MatName = 'metal', c = o.color) => k.bar(m, c, [0, y0, 0], [l, y0 + dy, 0], w, t);
      lath(h, 0.05, 0.08); lath(0.13, 0.04, 0.04); lath(h + 0.05, 0.05, 0.075, 'snow', SNOW);
      const n = Math.max(1, Math.round(l / (o.step ?? 1.7)));
      for (let p = 0; p <= n; p++) { const x = (l * p) / n; k.box('metal', o.color, x, y(x) - 0.05, 0, 0.07, h + 0.05, 0.07, 'tb'); }
      if (o.style === 'bars') {
        const c = Math.round(l / 0.15);
        for (let p = 1; p < c; p++) { const x = (l * p) / c; k.box('metal', o.color, x, y(x) + 0.13, 0, 0.022, h - 0.13, 0.022, 'tb'); }
      } else {
        const c = Math.max(1, Math.round(l / 0.42)), w = l / c;
        for (let p = 0; p < c; p++)
          for (const s of [0, 1]) {
            const x = p * w;
            k.bar('metal', o.color, [x, y(x) + (s ? h - 0.03 : 0.13), 0.015 * (s * 2 - 1)], [x + w, y(x + w) + (s ? 0.13 : h - 0.03), 0.015 * (s * 2 - 1)], 0.03);
          }
      }
    });
  }
}

// Low bridges are crossed on foot ("klunen"). Where the game lays its ramps and carpet, walls, railings and posts stay open.
// Per bridge two ramps: foot at the quay x, z, direction to the ice nx, nz, length, height at the quay. From the baked world data.
const RAMPS: number[][][] = [
  [[-196.23, 468.8, 0.199, -0.98, 4.85, 2.55], [-231.81, 488.36, 0.068, 0.998, 4.92, 2.58]],    // Eelderbrug
  [[386.42, -564.39, -0.935, 0.355, 4.89, 2.57], [401.93, -557.45, 0.376, 0.927, 4.84, 2.55]],  // Maagdenbrug
  [[635.96, -325.0, 0.022, 1, 4.35, 2.34], [627.08, -339.24, -0.873, -0.488, 4.55, 2.43]],      // St. Jansbrug
  [[-194.48, 239.95, -0.521, -0.853, 5.11, 2.66], [-192.6, 256.35, -0.493, 0.87, 5.12, 2.66]],  // Museumbrug
  [[1098.1, 230.16, 0.717, -0.697, 3.8, 2.11], [1118.9, 248.04, 0.861, -0.509, 3.7, 2.07]],       // Griffebrug
];
interface Gap { a: P2; b: P2; half: number; top: number }
const GAPS: Gap[] = RAMPS.flatMap((pair) => {
  const at = (r: number[], t: number): P2 => [r[0] + r[2] * t, r[1] + r[3] * t];
  return [
    ...pair.map((r) => ({ a: at(r, -2.8), b: at(r, r[4] + 2.6), half: 1.75, top: r[5] })),
    { a: at(pair[0], -1.8), b: at(pair[1], -1.8), half: 1.15, top: Math.min(pair[0][5], pair[1][5]) },
  ];
});
/** Is this spot on a ramp or the carpet, with `r` metres to spare? */
export function inGap(p: P2, r = 0): boolean {
  return GAPS.some((g) => {
    const l = dist(g.a, g.b), ux = (g.b[0] - g.a[0]) / l, uz = (g.b[1] - g.a[1]) / l, dx = p[0] - g.a[0], dz = p[1] - g.a[1], t = dx * ux + dz * uz;
    return t > -r && t < l + r && Math.abs(dz * ux - dx * uz) < g.half + r;
  });
}
/** Pieces of the line a-b as fractions, each marked open (on a ramp or the carpet) or closed. */
export function pieces(a: P2, b: P2): { f0: number; f1: number; top?: number }[] {
  const cuts = [0, 1], open: [number, number, number][] = [];
  for (const g of GAPS) {
    const l = dist(g.a, g.b), ux = (g.b[0] - g.a[0]) / l, uz = (g.b[1] - g.a[1]) / l;
    const local = (p: P2): P2 => { const dx = p[0] - g.a[0], dz = p[1] - g.a[1]; return [dx * ux + dz * uz, dz * ux - dx * uz]; };
    const p = local(a), q = local(b);
    let f0 = 0, f1 = 1;
    for (const [v, w, lo, hi] of [[p[0], q[0], 0, l], [p[1], q[1], -g.half, g.half]]) {
      if (Math.abs(w - v) < 1e-6) { if (v < lo || v > hi) f1 = -1; continue; }
      const s = (lo - v) / (w - v), t = (hi - v) / (w - v);
      f0 = Math.max(f0, Math.min(s, t)); f1 = Math.min(f1, Math.max(s, t));
    }
    if (f1 > f0) { open.push([f0, f1, g.top]); cuts.push(f0, f1); }
  }
  cuts.sort((x, y) => x - y);
  return cuts.slice(1).map((f1, i) => ({ f0: cuts[i], f1, top: open.find((o) => (cuts[i] + f1) / 2 > o[0] && (cuts[i] + f1) / 2 < o[1])?.[2] })).filter((c) => c.f1 - c.f0 > 1e-4);
}
/** Railing that leaves the ramps and the carpet free. */
export function openRail(k: Kit, line: P3[], o: RailLook): void {
  const runs: P3[][] = [[]];
  line.slice(1).forEach((b, i) => {
    const a = line[i], at = (f: number): P3 => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    for (const c of pieces([a[0], a[2]], [b[0], b[2]])) {
      if (c.top !== undefined) { runs.push([]); continue; }
      const run = runs[runs.length - 1];
      if (!run.length) run.push(at(c.f0));
      run.push(at(c.f1));
    }
  });
  for (const run of runs) if (run.length > 1) rail(k, run, o);
}

export interface Wing {
  p: [number, number, number][];  // water edge from the bridge outwards: x, z, height of the wall
  up?: number;                    // brick parapet above that height at the bridge, sloping to 0 at the end
  rail?: boolean;
}
export interface WallLook { color: number; mat?: MatName; coping?: number; plinth?: number }

/** Quay wall along the water edge, a little proud of it so the generic quay behind stays hidden. `water` lies in front. */
export function wing(k: Kit, w: Wing, water: P2, look: WallLook, railing: RailLook, col: Collider[]): void {
  const line = w.p.map(([x, z]) => [x, z] as P2), a = line[0], b = line[1];
  // Which side is wet: the wall starts at the bridge corner, so the middle of the canal decides.
  const far = line[line.length - 1];
  const left = (p: P2, q: P2) => Math.sign(-(q[1] - p[1]) * (water[0] - p[0]) + (q[0] - p[0]) * (water[1] - p[1]));
  const s = left(a, far) || left(a, b);
  const front = offset(line, s * 0.14), back = offset(line, -s * 0.42), pf = offset(line, s * 0.2), cb = offset(line, -s * 0.48), cf = offset(line, s * 0.22);
  const total = line.slice(1).reduce((t, p, i) => t + dist(line[i], p), 0);
  let run = 0;
  const top = w.p.map((p, i) => { if (i) run += dist(line[i - 1], line[i]); return p[2] + (w.up ?? 0) * (1 - run / total); });
  run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const ends = `${i ? '3' : ''}${i + 2 < line.length ? '1' : ''}`, parts = pieces(line[i], line[i + 1]);
    parts.forEach((c, n) => {
      const cut = (f: P2[]): [P2, P2] => [mix(f[i], f[i + 1], c.f0), mix(f[i], f[i + 1], c.f1)];
      const quad = (f: P2[], g: P2[]): P2[] => { const [p, q] = cut(f), [u, v] = cut(g); return [p, q, v, u]; };
      const h0 = lerp(top[i], top[i + 1], c.f0), h1 = lerp(top[i], top[i + 1], c.f1), u = run + dist(line[i], line[i + 1]) * c.f0;
      const y4 = (d: number) => (c.top === undefined ? [h0 + d, h1 + d, h1 + d, h0 + d] : c.top - 0.08);
      // End faces are only needed at the ends of the wall and where the wall drops down to a ramp.
      const hide = (parts.length === 1 ? ends : `${n ? '' : ends.includes('3') ? '3' : ''}${n < parts.length - 1 ? '' : ends.includes('1') ? '1' : ''}`);
      hexa(k, 'plain', look.plinth ?? 0x8d877c, quad(pf, front), -0.3, 0.92, 'b2' + hide, u);
      if (c.top !== undefined) { hexa(k, look.mat ?? 'brick', look.color, quad(front, back), -0.3, y4(0), 'b' + hide, u); return; }
      hexa(k, look.mat ?? 'brick', look.color, quad(front, back), -0.3, y4(-0.14), 'tb' + hide, u);
      hexa(k, 'plain', look.coping ?? STONE, quad(cf, cb), y4(-0.14), y4(0), hide);
      hexa(k, 'snow', SNOW, quad(offset(line, s * 0.16), offset(line, -s * 0.44)), y4(0), y4(0.07), 'b' + hide);
      col.push({ outer: quad(front, back), y0: -0.5, y1: Math.max(h0, h1) + (w.rail ? 1.05 : 0) });
    });
    run += dist(line[i], line[i + 1]);
  }
  if (w.rail) openRail(k, offset(line, -s * 0.12).map((p, i) => [p[0], top[i] + 0.02, p[1]] as P3), railing);
}

/** Mooring posts with white caps, tied together by beams. */
export function dolphins(k: Kit, pts: P2[], col: Collider[], top = 1.75): void {
  const drawn: P2[] = [], covered = new Set<P2>();
  pts.forEach((p, i) => {
    if (inGap(p, 0.3)) return;
    drawn.push(p);
    k.cylinder('plain', 0x2b2724, p[0], 0, p[1], 0.17, top, 8, 0.155);
    k.cylinder('plain', 0xe9ebea, p[0], top - 0.12, p[1], 0.2, 0.24, 8, 0.07);
    k.cylinder('snow', SNOW, p[0], top + 0.1, p[1], 0.13, 0.12, 8, 0.03);
    const q = pts[i + 1];
    if (!q || pieces(p, q).some((c) => c.top !== undefined)) return;
    beam(k, 'plain', 0x37302b, p, q, -0.24, -0.1, top - 0.62, top - 0.36);
    beam(k, 'plain', 0x37302b, p, q, 0.1, 0.24, top - 1.0, top - 0.76);
    beam(k, 'snow', SNOW, p, q, -0.23, -0.11, top - 0.36, top - 0.31, 'b');
    col.push({ outer: strip(p, q, 0.24, 0.15), y0: 0, y1: top });
    covered.add(p); covered.add(q);
  });
  for (const p of drawn) {
    if (covered.has(p)) continue;
    const [x, z] = p;
    col.push({ outer: strip([x - 0.2, z], [x + 0.2, z], 0.2), y0: 0, y1: top });
  }
}

/** Raised boom barrier: grey cabinet, counterweight and a red and white pole. `ry` turns the counterweight side. */
export function boom(k: Kit, p: P2, y: number, ry: number, len = 6.4): void {
  k.at(p[0], y, p[1], ry, () => {
    k.box('plain', 0xcfd2d0, 0, 0, 0, 0.55, 1.15, 0.45, 'b');
    k.snow(0, 1.15, 0, 0.55, 0.45, 0.1);
    k.box('metal', 0x3a3d40, 0.05, 0.55, 0.32, 0.4, 0.9, 0.14);
    const n = 8;
    for (let i = 0; i < n; i++) k.at(0.05, 1.1 + (i * len) / n, 0.34, 0, () => k.lathe('plain', i % 2 ? 0xf2f2ee : 0xc4241d, [[0.075 - i * 0.004, 0], [0.072 - i * 0.004, len / n]], 6));
    k.cylinder('plain', 0xf2f2ee, 0.05, 1.1 + len, 0.34, 0.045, 0.02, 6);
    k.box('window-lit', 0xff3020, 0.05, 1.1 + len * 0.62, 0.45, 0.14, 0.14, 0.08);
  });
}

/** Tapered round limb between two points. */
export function limb(k: Kit, mat: MatName, color: number, a: P3, b: P3, r0: number, r1: number, seg = 7): void {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  // rx tips the y axis over towards z, ry then aims it.
  k.at(a[0], a[1], a[2], Math.atan2(d.x, d.z), () => k.lathe(mat, color, [[0, -r0 * 0.4], [r0 * 0.8, -r0 * 0.1], [r0, 0.05 * l], [r1, l * 0.95], [r1 * 0.7, l + r1 * 0.2], [0, l + r1 * 0.45]], seg), Math.acos(Math.max(-1, Math.min(1, d.y / l))));
}

/** Ellipsoid. */
export function blob(k: Kit, mat: MatName, color: number, x: number, y: number, z: number, rx: number, ry: number, seg = 9): void {
  const p: P2[] = [];
  for (let i = 0; i <= 6; i++) p.push([Math.cos(-Math.PI / 2 + (Math.PI * i) / 6) * rx, Math.sin(-Math.PI / 2 + (Math.PI * i) / 6) * ry]);
  k.at(x, y, z, 0, () => k.lathe(mat, color, p, seg));
}

/** Ring (tyre, wheel rim) in the local xy plane. */
export function torus(k: Kit, mat: MatName, color: number, R: number, r: number, seg = 12, sides = 6): void {
  const at = (i: number, j: number): P3 => {
    const a = (i / seg) * Math.PI * 2, b = (j / sides) * Math.PI * 2, q = R + r * Math.cos(b);
    return [Math.cos(a) * q, Math.sin(a) * q, r * Math.sin(b)];
  };
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) k.quad(mat, color, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
}

export interface HouseLook {
  ring: P2[];                 // wall line
  y0: number; eave: number; tip?: number;   // tip given: pyramid roof, otherwise flat
  base: number;               // height of the panelled base above the floor
  floor: number;
  wall: number; wallMat?: MatName; lower?: number; lowerMat?: MatName;
  roof: number; fascia: number; over?: number; frame?: number;
  door?: number;              // side with a door
  cols?: number; bare?: number[];
}

/** Bridge keeper's house on any footprint: panelled base, a band of windows, and a flat or pointed roof. */
export function house(k: Kit, h: HouseLook): void {
  const ring = h.ring.slice(), n = ring.length;
  if (ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1], 0) > 0) ring.reverse();
  const c: P2 = [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % n], l = dist(p, q), m = mix(p, q, 0.5);
    // Clockwise seen from above with z down: the outside is on the right of p to q.
    let nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    if (nx * (m[0] - c[0]) + nz * (m[1] - c[1]) < 0) { nx = -nx; nz = -nz; }
    k.at(m[0], 0, m[1], Math.atan2(nx, nz), () => {
      const o: Opening[] = [], y = h.floor + h.base, head = h.eave - y - 0.22;
      if (h.door === i) o.push({ x: -0.45, y: h.floor + 0.05, w: 0.9, h: 2.05, fill: 'door', color: 0x2c4a3c, depth: 0.08 });
      else if (l > 0.7 && !h.bare?.includes(i)) o.push({ x: -l / 2 + 0.13, y, w: l - 0.26, h: head, fill: 'lit', frame: h.frame, cols: h.cols ?? Math.max(1, Math.round(l / 0.6)), rows: 2, depth: 0.08 });
      const split = h.lower !== undefined ? h.floor : h.y0;
      k.wall(h.wallMat ?? 'plain', h.wall, [[-l / 2, split], [l / 2, split], [l / 2, h.eave], [-l / 2, h.eave]], o);
      if (h.lower !== undefined) k.wall(h.lowerMat ?? 'brick', h.lower, [[-l / 2, h.y0], [l / 2, h.y0], [l / 2, h.floor], [-l / 2, h.floor]]);
      k.box('plain', h.fascia, 0, h.floor - 0.04, 0.02, l + 0.04, 0.1, 0.06, 's');
    });
  });
  const over = h.over ?? 0.35, out = ring.map((p) => { const d = dist(c, p); return mix(c, p, (d + over) / d); });
  k.prism('plain', h.fascia, out, h.eave, h.eave + 0.2, { top: false });
  const inner = (f: number) => out.map((p) => mix(c, p, f));
  const cone = (mat: MatName, color: number, a: P2[], ya: number, b: P2[], yb: number) => a.forEach((p, i) => {
    const j = (i + 1) % n; // the ring runs clockwise, so the outside faces are q to p
    const A: P3 = [p[0], ya, p[1]], B: P3 = [a[j][0], ya, a[j][1]], C: P3 = [b[j][0], yb, b[j][1]], D: P3 = [b[i][0], yb, b[i][1]];
    const up = new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).cross(new THREE.Vector3(...C).sub(new THREE.Vector3(...A))).y > 0;
    if (up) k.quad(mat, color, A, B, C, D); else k.quad(mat, color, B, A, D, C);
  });
  const e = h.eave + 0.2;
  if (h.tip !== undefined) {
    const at = (f: number) => lerp(h.tip!, e, f);
    cone('metal', h.roof, out, e, inner(0.86), at(0.86));   // strip of copper left bare along the eaves
    cone('snow', SNOW, inner(0.86), at(0.86), inner(0.83), at(0.83) + 0.09);
    cone('snow', SNOW, inner(0.83), at(0.83) + 0.09, inner(0.1), at(0.1) + 0.06);
    cone('metal', h.roof, inner(0.1), at(0.1) + 0.06, inner(0.001), h.tip + 0.05);
  } else {
    cone('plain', h.roof, out, e, inner(0.93), e + 0.01);
    cone('snow', SNOW, inner(0.95), e, inner(0.9), e + 0.13);
    cone('snow', SNOW, inner(0.9), e + 0.13, inner(0.001), e + 0.16);
  }
}
