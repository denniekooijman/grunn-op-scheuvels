// Forum Groningen (NL Architects, 2019): scheef gefacetteerd blok van travertijn.
// Dakrand uit AHN, voet uit BAG. De punten R2 (zuidwest) en R5 (noordoost) kragen uit boven de straat.
import * as THREE from 'three';
import { Kit, rng, type P2, type P3 } from './kit';
import { tube } from './parts';
import type { Landmark } from './types';

const OX = 525, OZ = -219, H = 47, TR = 0xcabfad, FR = 0x2b3036, TRD = 0xb7ab96;
const w = (x: number, z: number, y: number): P3 => [x - OX, y, z - OZ];
/** Schuif een dakpunt horizontaal in het vlak door drie andere punten, zodat vierhoekige gevels echt vlak zijn. */
const onto = (p: P3, a: P3, b: P3, c: P3): P3 => {
  const n = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
  const d = new THREE.Vector3(...p).sub(new THREE.Vector3(...a)).dot(n) / (n.x * n.x + n.z * n.z); return [p[0] - n.x * d, p[1], p[2] - n.z * d]; };
const A1 = w(483.7, -220.8, 0), A2 = w(488.2, -204.6, 0), A3 = w(530.9, -198.7, 0), A4 = w(569.7, -207.1, 0), A5 = w(563.4, -229.8, 0), A6 = w(520.6, -235.8, 0);
const R2 = w(494, -199.6, H), R5 = w(555.4, -241.9, H);
const R1 = onto(w(492.5, -208.3, H), A1, A2, R2), R3 = onto(w(528.7, -206, H), A3, A4, R2), R4 = onto(w(560.2, -227.3, H), A4, A5, R5), R6 = onto(w(519.4, -226.7, H), A6, A1, R5);

/** Glasvlak in een facet: [u, hoogte][] in meters, u vanaf het eerste punt van het facet. pane = ruitbreedte. */
interface Glazing { pts: P2[]; frac?: [number, number, number, number]; pane?: number; rows?: number; lit?: number; depth?: number }
const win = (u: number, y: number, bw = 2.6, h = 1.35, lit = 0.6): Glazing => ({ pts: [[u - bw / 2, y - h / 2], [u + bw / 2, y - h / 2], [u + bw / 2, y + h / 2], [u - bw / 2, y + h / 2]], lit });

/** Rijen ramen: [hoogte, plaatsen als fractie van de gevelbreedte op die hoogte, breedte, hoogte]. */
const rows = (list: [number, number[], number, number?][]): Glazing[] => list.flatMap(([y, fs, bw, h]) => fs.map((q, i): Glazing => ({ pts: [], frac: [q, y, bw < 0 && i % 3 === 1 ? 1.4 : Math.abs(bw), h ?? 1.4], lit: 0.6 })));

/** Veelhoek afsnijden op a <= p[axis] <= b, om grote ruiten in panelen te delen. */
function clip(poly: P2[], axis: 0 | 1, a: number, b: number): P2[] {
  const half = (r: P2[], lim: number, s: number) => { const o: P2[] = [];
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], dp = s * (p[axis] - lim), dq = s * (q[axis] - lim);
      if (dp >= 0) o.push(p); if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return o; };
  return half(half(poly, a, 1), b, -1);
}
const inside = (p: P2, r: P2[], m: number) => r.every((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l > m; });

function facet(k: Kit, corners: P3[], glazing: Glazing[], rnd: () => number) {
  const v = corners.map(p => new THREE.Vector3(...p)), n = new THREE.Vector3();
  // gemiddelde normaal (Newell), de vierhoeken zijn op enkele decimeters na vlak
  v.forEach((p, i) => { const q = v[(i + 1) % v.length]; n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y); });
  n.normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize(), t = n.clone().cross(u), o = v[0];
  const loc = v.map((p): P2 => { const d = p.clone().sub(o); return [d.dot(u), d.dot(t)]; });
  const s = 1 / t.y, M = new THREE.Matrix4().makeBasis(u, t, n).setPosition(o);
  k.with(M, () => {
    const holes: P2[][] = [];
    const span = (y: number): P2 => { let a = 1e9, b = -1e9; loc.forEach((p, i) => { const q = loc[(i + 1) % loc.length]; if ((p[1] - y) * (q[1] - y) > 0 || p[1] === q[1]) return; const x = p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]); a = Math.min(a, x); b = Math.max(b, x); }); return [a, b]; };
    for (const g of glazing) {
      let r: P2[];
      if (g.frac) { const [q, y, bw, h] = g.frac, [a, b] = span(y * s), c = a + (b - a) * q; r = win(c, y, bw, h).pts.map(([x, z]): P2 => [x, z * s]); if (!r.every(p => inside(p, loc, 0.35))) continue; }
      else { r = g.pts.map(([a, y]): P2 => [a, y * s]); // grote puien volgen de vouwen: afsnijden op het facet
        loc.forEach((a, i) => { const b = loc[(i + 1) % loc.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); const sd = (p: P2) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l - 0.45;
          const o2: P2[] = []; r.forEach((p, j) => { const q = r[(j + 1) % r.length], d = sd(p), e = sd(q); if (d >= 0) o2.push(p); if ((d >= 0) !== (e >= 0)) { const t2 = d / (d - e); o2.push([p[0] + (q[0] - p[0]) * t2, p[1] + (q[1] - p[1]) * t2]); } }); r = o2; });
        if (r.length < 3) continue; }
      holes.push(r); const d = g.depth ?? 0.38;
      r.forEach((p, i) => { const q = r[(i + 1) % r.length]; k.quad('plain', [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], -d], [p[0], p[1], -d], FR); });
      const us = r.map(p => p[0]), ys = r.map(p => p[1]), a = Math.min(...us), b = Math.max(...us), c = Math.min(...ys), e = Math.max(...ys);
      const nx = g.pane ? Math.max(1, Math.round((b - a) / g.pane)) : 1, ny = g.rows ?? 1;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const cell = clip(clip(r, 0, a + (b - a) * i / nx, a + (b - a) * (i + 1) / nx), 1, c + (e - c) * j / ny, c + (e - c) * (j + 1) / ny);
        if (cell.length > 2) k.face(rnd() < (g.lit ?? 0.6) ? 'window-lit' : 'glass', cell, [], -d);
      }
      if (g.pane && k.quality === 'high') {
        const bar = (q: P2[]) => { if (q.length > 2) k.face('plain', q, [], -d + 0.06, FR); };
        for (let i = 1; i < nx; i++) { const x = a + (b - a) * i / nx; bar(clip(r, 0, x - 0.06, x + 0.06)); }
        for (let j = 1; j < ny; j++) { const y = c + (e - c) * j / ny; bar(clip(r, 1, y - 0.07, y + 0.07)); }
      }
      // sneeuw op de onderdorpel
      if (r.length === 4 && t.y > 0.5) k.box('snow', (r[0][0] + r[1][0]) / 2, r[0][1], -d / 2, Math.abs(r[1][0] - r[0][0]) - 0.1, 0.1, d * 0.9);
    }
    k.face('stone', loc, holes, 0, TR);
  });
  return { loc, s };
}

export function buildForum(quality: 'low' | 'high') {
  const k = new Kit(quality), rnd = rng(2019);
  const doors = (cs: number[], hw = 2.3, pane = 1.4): Glazing[] => cs.map(c => ({ pts: [[c - hw, 1.0], [c + hw, 1.0], [c + hw, 4.6], [c - hw, 4.6]], pane, lit: 0.95 }));

  // west, naar de Nieuwe Markt: raamritme geteld van foto
  facet(k, [A1, A2, R2, R1], [...rows([[43.8, [0.2, 0.52, 0.82], -2.3], [38, [0.18, 0.5, 0.8], -2.4], [33, [0.28, 0.62], 2.6], [30.4, [0.28, 0.62], 2.6], [26.6, [0.2, 0.5, 0.8], 2.6], [18.4, [0.24, 0.52, 0.8], 2.7], [13.6, [0.14, 0.33, 0.52, 0.76], -2.7], [8.8, [0.2, 0.4], 2.2]]), ...doors([4.4, 9.4, 13.9], 1.9)], rnd);

  // zuid: driehoek onder de uitkragende punt, dan het grote vlak, dan het flauwe facet
  facet(k, [A2, A3, R2], [...rows([[38.5, [0.5], 2.4], [35.4, [0.3, 0.7], 2.4], [31.6, [0.24, 0.6], 2.5], [27.8, [0.2, 0.45, 0.72], 2.5], [23.8, [0.18, 0.4, 0.62], 2.5], [19.6, [0.12, 0.26], 1.5, 1.7], [14.6, [0.1, 0.22], 2.4, 2], [8, [0.1, 0.3, 0.5, 0.68], 2.7, 1.8]]),
    { pts: [[14, 13.2], [40, 13.2], [40, 18.8], [14, 18.8]], pane: 1.6, rows: 2, lit: 0.7 }, ...doors([12, 18, 24, 30])], rnd);
  // u = 0 bij A3; de linkerrand is de vouw naar linksboven
  const big = (m: number): Glazing[] => [...rows([[44, [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92], 2.4], [24, [0.72, 0.86], 2.4], [9, [0.16, 0.3, 0.46, 0.6, 0.76], 2.5]]),
    { pts: [[-40, 36.9], [-5 + m, 36.9], [-5 + m, 41], [-40, 41]], pane: 1.7, rows: 2, lit: 0.5 },
    { pts: [[-40, 28.6], [5, 28.6], [5, 32.8], [-1, 35.4], [-13, 35.4], [-13, 33], [-40, 33]], pane: 1.7, rows: 3, lit: 0.6 },
    { pts: [[-14, 12.2], [11, 12.2], [9, 17], [5, 20], [4, 27.4], [-9, 27.4], [-9, 19], [-20, 19]], pane: 1.7, rows: 6, lit: 0.62 },
    { pts: [[14 + m, 13.6], [40, 13.6], [22, 18.4], [14 + m, 18.4]], pane: 1.7, rows: 2, lit: 0.6 }, ...doors([4, 11, 18, 25], 2.6)];
  facet(k, [A3, A4, R3, R2], big(3), rnd);
  const slope = rows([[44, [0.05, 0.16, 0.27, 0.38, 0.49, 0.6, 0.71, 0.82, 0.93], 2.5], [39.6, [0.07, 0.2, 0.33, 0.58, 0.7, 0.83], 2.5], [35.4, [0.1, 0.25, 0.4, 0.55, 0.84], 2.5], [29.6, [0.1, 0.28, 0.46, 0.64, 0.82], 2.7], [23.6, [0.14, 0.36, 0.58, 0.8], 2.7], [17, [0.2, 0.5, 0.78], 2.7], [10.4, [0.3, 0.68], 2.6]]);
  facet(k, [A4, R4, R3], slope, rnd);

  facet(k, [A4, A5, R5, R4], [...rows([[43.8, [0.16, 0.4, 0.62, 0.85], 2.2], [39.4, [0.14, 0.38, 0.62, 0.86], 2.3], [35, [0.2, 0.46, 0.8], 2.4], [30.6, [0.14, 0.36, 0.6, 0.84], 2.4], [24.4, [0.18, 0.48, 0.78], 2.6], [17.6, [0.14, 0.42, 0.74], 2.6], [11.4, [0.12, 0.34, 0.6, 0.86], 2.7, 1.8]]), ...doors([5, 11.5, 18], 2.1)], rnd);

  // noord: dezelfde opbouw, een halve slag gedraaid
  facet(k, [A5, A6, R5], [...rows([[39, [0.5], 2.3], [36, [0.28, 0.7], 2.3], [32, [0.2, 0.48, 0.76], 2.4], [28, [0.18, 0.42, 0.66], 2.4], [22.6, [0.3, 0.6], 2.4], [15, [0.12], 2.4], [8.4, [0.1, 0.32], 2.8, 1.8]]),
    { pts: [[12, 11.6], [42, 11.6], [42, 16.8], [12, 16.8]], pane: 1.6, rows: 2, lit: 0.4 }, ...doors([10, 17, 24, 31], 2.4)], rnd);
  facet(k, [A6, A1, R6, R5], big(0), rnd);
  facet(k, [A1, R1, R6], slope, rnd);

  // plint onder maaiveld (het plein loopt 1,5 m af)
  const base = [A1, A2, A3, A4, A5, A6].map((p): P2 => [p[0], p[2]]), roof = [R1, R2, R3, R4, R5, R6].map((p): P2 => [p[0], p[2]]);
  k.loft('stone', [{ y: -2, pts: base }, { y: 0, pts: base }], TRD);

  // dakterras met de verdiepte tribune
  const pit: P2[] = ([[519.2, -219.8], [521.6, -210.6], [533.5, -214.5], [539.2, -219.8], [537, -225.6]] as P2[]).map(([x, z]) => [x - OX, z - OZ]);
  const flat = (r: P2[]) => r.map(([x, z]): P2 => [x, -z]), shrink = (r: P2[], f: number) => { const c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]); return r.map(([x, z]): P2 => { const l = Math.hypot(x - c[0], z - c[1]); return [x + (c[0] - x) * f / l, z + (c[1] - z) * f / l]; }); };
  const lay = (mat: 'stone' | 'snow', o: P2[], h: P2[][], y: number, c?: number) => k.with(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0), () => k.face(mat, flat(o), h.map(flat), 0, c));
  lay('stone', roof, [pit], H, TRD);
  const rs = shrink(roof, 0.9), ps = shrink(pit, -0.7); lay('snow', rs, [ps], H + 0.12);
  k.loft('snow', [{ y: H, pts: rs }, { y: H + 0.12, pts: rs }]);
  lay('snow', pit, [], 42.1);
  pit.forEach((p, i) => { const q = pit[(i + 1) % pit.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // binnenwand: normaal naar het gat toe
    k.at((p[0] + q[0]) / 2, 42, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])), () => {
      const g = i === 0 || i === 1 || i === 4; k.face('plain', [[-len / 2, 3.4], [len / 2, 3.4], [len / 2, 5], [-len / 2, 5]], [], 0, 0xa59a88);
      k.face(g ? 'window-lit' : 'stone', [[-len / 2, 0], [len / 2, 0], [len / 2, 3.4], [-len / 2, 3.4]], [], 0, TRD);
      if (g) for (let x = -len / 2; x <= len / 2; x += 1.6) k.box('plain', x, 0, 0.05, 0.1, 3.4, 0.08, FR); }); });
  // brede trap aan de oostkant, van 42 naar 47 m
  const e0 = pit[3], e1 = pit[4], ang = Math.atan2(-(e1[1] - e0[1]), e1[0] - e0[0]);
  k.at((e0[0] + e1[0]) / 2, 42, (e0[1] + e1[1]) / 2, ang, () => { for (let i = 0; i < 10; i++) k.box('stone', 0, 0, -0.35 - i * 0.7, 5.6, 5 - i * 0.5, 0.7, TR, 0.07); });

  // glazen balustrades: stijlen en regel, het glas zelf laten we weg
  const rail = (r: P2[], y: number, h: number) => r.forEach((p, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / 2));
    tube(k, 'metal', [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], 0.035, 0x9fb4bb);
    for (let j = 0; j < n; j++) k.box('metal', p[0] + (q[0] - p[0]) * j / n, y, p[1] + (q[1] - p[1]) * j / n, 0.05, h, 0.05, 0x9fb4bb); });
  rail(shrink(roof, 0.6), H, 1.5); rail(ps, H, 1.1);
  // liftkop, schoorsteen van de installaties en de stalen pergola
  k.at(553 - OX, H, -229 - OZ, 0.38, () => { k.box('window-lit', 0, 0, 0, 3.6, 2.4, 4.6); k.box('plain', 0, 2.4, 0, 4.2, 0.25, 5.2, FR, 0.16); for (const [a, b] of [[-1.8, 2.3], [1.8, 2.3], [-1.8, -2.3], [1.8, -2.3], [0, 2.3], [0, -2.3]]) k.box('plain', a, 0, b, 0.14, 2.4, 0.14, FR); });
  k.at(546 - OX, H, -224 - OZ, 0.38, () => k.box('stone', 0, 0, 0, 2.2, 1.6, 2.2, TRD, 0.14));
  k.at(501 - OX, H, -207 - OZ, 0.17, () => { for (const [a, b] of [[-3, -1.6], [3, -1.6], [3, 1.6], [-3, 1.6]]) k.box('plain', a, 0, b, 0.3, 3.2, 0.3, 0x3b3430); for (const b of [-1.6, 1.6]) k.box('plain', 0, 3.2, b, 6.6, 0.3, 0.3, 0x3b3430, 0.1); for (const a of [-3, 3]) k.box('plain', a, 3.2, 0, 0.3, 0.3, 3.2, 0x3b3430, 0.1); });
  return k.finish('forum');
}

const abs = (p: P3): [number, number] => [p[0] + OX, p[2] + OZ];
export const forum: Landmark = {
  id: 'forum', name: 'Forum Groningen',
  replaces: ['0014100022188313', '0014100022188314'], // het tweede pand is de ondergrondse garage onder de Nieuwe Markt
  position: [OX, 5.3, OZ], rotationY: 0,
  build: ({ quality }) => buildForum(quality),
  colliders: [{ outer: [A1, A2, A3, A4, A5, A6].map(abs), y0: 2, y1: 52.3 }],
};
