// Drie pakhuizen rond de Oosterhaven: Oosterkade 2 (1878), Trompkade 8 (1904) en Albino (1916). Omtrek en hoogte uit BAG en AHN,
// gevels naar foto's van Wikimedia Commons (zie README). Zijden die op geen foto staan, volgen het ritme van de zijde die er wel op staat.
import * as THREE from 'three';
import { Kit, rng, type Opening, type P2, type P3 } from '../centrum/kit';
import { sides, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { band, ccw, raam, type XZ } from './hulp';

type Zijde = (k: Kit, len: number, r: () => number, a: XZ, b: XZ) => void;
function pakhuis(id: string, name: string, pand: string, plan: XZ[], ground: number, H: number, zijde: Zijde, extra?: (k: Kit, q: P2[]) => void, na?: (g: THREE.Group, c: XZ) => void): Landmark {
  const p = ccw(plan), c: XZ = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return {
    id, name, replaces: [`00141000${pand}`], position: [c[0], ground, c[1]], rotationY: 0, colliders: [{ outer: p, y0: ground - 1.5, y1: ground + H }],
    build({ quality }) {
      const k = new Kit(quality), r = rng(pand.length + plan.length * 7), q = p.map(([x, z]): P2 => [x - c[0], z - c[1]]);
      sides(k, q, 0, (len, i) => zijde(k, len, r, p[i], p[(i + 1) % p.length]));
      extra?.(k, q); const g = k.finish(id); na?.(g, c); return g;
    },
  };
}
const muur = (len: number, H: number): P2[] => [[-len / 2, -0.8], [len / 2, -0.8], [len / 2, H], [-len / 2, H]];
/** Halfrond balkon op hoogte y met hekje. */
function balkon(k: Kit, x: number, y: number, R: number) {
  const n = 7, pt = (i: number, e = 0): P2 => [x - Math.cos((i / n) * Math.PI) * (R + e), Math.sin((i / n) * Math.PI) * (R + e) * 0.8];
  for (let i = 0; i < n; i++) {
    const a = pt(i), b = pt(i + 1), c = pt(i, -0.35), d = pt(i + 1, -0.35);
    k.quad('plain', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.24, b[1]], [a[0], y + 0.24, a[1]], 0xe2d6ae);
    k.quad('plain', [c[0], y - 0.28, c[1]], [d[0], y - 0.28, d[1]], [b[0], y, b[1]], [a[0], y, a[1]], 0xd2c596);
    k.tri('plain', [x, y - 0.28, 0], [d[0], y - 0.28, d[1]], [c[0], y - 0.28, c[1]], 0xc4b88c);
    k.tri('snow', [x, y + 0.27, 0], [a[0], y + 0.27, a[1]], [b[0], y + 0.27, b[1]]);
    for (const h of [0.62, 1.12]) k.quad('metal', [a[0], y + h, a[1]], [b[0], y + h, b[1]], [b[0], y + h + 0.05, b[1]], [a[0], y + h + 0.05, a[1]], 0x2c3a3c);
    for (const t of [0, 0.5]) { const s = pt(i + t); k.box('metal', s[0], y + 0.24, s[1], 0.035, 0.9, 0.035, 0x2c3a3c); }
  }
}

// ---- Oosterkade 2: vijf eenheden naast elkaar, crème kroonlijst met een halfrond boven elke hijsdeur ----
const ROOD = 0x7d4a3c, CREME = 0xe6daae, GEEL = 0xcaa95c, OK_H = 17.8, OK_B = 15.3;
const oosterkade = pakhuis('oosterkade-2', 'Pakhuiscomplex Oosterkade 2', '10911001', [[953.21, 29.34], [944.16, 3.04], [906.51, 38.76], [908.37, 44.27]], 2.21, OK_H, (k, len, r, a) => {
  const voor = a[0] < 910 && a[1] > 44, n = Math.max(1, Math.round(len / 9.45)), U = len / n, rijen = [0.62, 3.3, 5.98, 8.66, 11.34, 14.0], o: Opening[] = [];
  if (len > 8) for (let u = 0; u < n; u++) for (const [f, y] of rijen.entries()) {
    const x = -len / 2 + u * U;
    for (const t of [0.16, 0.285, 0.715, 0.84]) o.push(raam(r, x + t * U - 0.36, y, x + t * U + 0.36, y + 1.22, { shape: voor ? 'segment' : 'rect', barColor: 0x4a3a34, barW: 0.06, sill: voor, ...(voor ? {} : { bars: undefined }) }));
    o.push(raam(r, x + U / 2 - 0.85, y - 0.35, x + U / 2 + 0.85, y + 1.6, { shape: 'segment', depth: 0.45, bars: [3, 1], barColor: f ? 0xe8e2d0 : 0x4a3a34, sill: false }));
  }
  k.wall('brick', muur(len, OK_H), o, ROOD);
  if (voor && k.quality === 'high') for (const q of o) if (q.w < 1 && q.y > 1) { band(k, q.x - 0.46, q.x + 0.46, q.y + q.h + 0.02, 0.1, GEEL, 0.05); }
  // Wit gepleisterde onderbouw tussen de openingen.
  for (let u = 0; u < n; u++) for (const [s, t] of [[0.02, 0.105], [0.335, 0.39], [0.61, 0.665], [0.895, 0.98]]) band(k, -len / 2 + (u + s) * U, -len / 2 + (u + t) * U, -0.8, 2.95, 0xe9e8e2, 0.05);
  band(k, -len / 2, len / 2, 2.15, 0.14, 0xe9e8e2, 0.08); band(k, -len / 2, len / 2, -0.8, 1.2, 0xdedcd4, 0.06);
  // Slanke lisenen tussen de eenheden.
  for (let u = 0; u <= n; u++) for (const s of [-0.42, 0, 0.42]) { const x = -len / 2 + u * U + s; if (Math.abs(x) < len / 2 - 0.1) k.box('brick', x, 2.3, 0.06, 0.24, OK_B - 2.3, 0.12, 0x6d4034); }
  if (voor) for (let u = 0; u < n; u++) for (const y of rijen.slice(1)) balkon(k, -len / 2 + (u + 0.5) * U, y - 0.62, 1.2);
  // Kroonlijst.
  band(k, -len / 2, len / 2, OK_B, 0.22, CREME, 0.16); band(k, -len / 2, len / 2, OK_B + 0.22, OK_H - OK_B - 0.22, CREME, 0.07);
  for (let i = 0, m = Math.round(len / 1.18); i < m; i++) band(k, -len / 2 + (i + 0.16) * len / m, -len / 2 + (i + 0.84) * len / m, OK_B + 0.75, 0.75, 0xd3c594, 0.1);
  k.box('plain', 0, OK_H - 0.5, 0.18, len + 0.3, 0.2, 0.55, CREME); k.box('plain', 0, OK_H - 0.3, 0.26, len + 0.5, 0.3, 0.8, CREME, 0.14);
  for (let u = 0; u < n; u++) if (len > 8) {
    const x = -len / 2 + (u + 0.5) * U, h: P2[] = []; for (let i = 0; i <= 12; i++) h.push([x + Math.cos((i / 12) * Math.PI) * 1.3, OK_H - 0.75 + Math.sin((i / 12) * Math.PI) * 1.85]);
    const b = h.map(([p, y]): P2 => [x + (p - x) * 0.66, OK_H - 0.75 + (y - OK_H + 0.75) * 0.66]);
    k.plate('plain', h, -0.35, 0.34, CREME, [], true); k.plate('plain', b, 0.34, 0.42, 0xcfc08d);
    k.box('plain', x, OK_H - 1.0, 0.3, 2.9, 0.28, 0.5, CREME, 0.06);
  }
}, (k, q) => k.cap('snow', q, OK_H - 0.35));

// ---- Trompkade 8: trapgevel met groene luiken ----
const T0 = 555, TX = 22.1, TY = 20.7, tx = (p: number) => (p - T0) / TX - 5.7, ty = (p: number) => (422 - p) / TY, GROEN = 0x3f7064, TS = 0x9c7354;
const trompkade = pakhuis('trompkade-8', 'Pakhuis Trompkade 8', '10923142', [[991.77, 212.34], [1002.46, 195.4], [992.86, 189.32], [989.7, 194.0], [984.69, 207.89]], 1.87, 14.1, (k, len, r, a) => {
  if (Math.abs(a[0] - 1002.46) > 0.1) {
    const o: Opening[] = [], n = Math.floor(len / 2.6);
    for (let i = 0; i < n; i++) for (let f = 0; f < 5; f++) { const x = -len / 2 + (i + 0.5) * len / n; o.push(raam(r, x - 0.4, 0.9 + f * 2.6, x + 0.4, 2.2 + f * 2.6, { shape: 'segment', barColor: 0xdad8cc })); }
    k.wall('brick', muur(len, 14.1), o, TS); band(k, -len / 2, len / 2, 13.95, 0.22, 0x6f6a60, 0.18, 'plain', 0.1); return;
  }
  const L = -len / 2, R = len / 2, klein = (x: number, y0: number, y1: number) => raam(r, tx(x) - 0.3, ty(y1), tx(x) + 0.3, ty(y0), { shape: 'segment', barColor: 0xdad8cc, barW: 0.06 });
  const o = [
    ...[[153, 175], [206, 227], [258, 279], [315, 337]].map(([a, b]) => klein(574, a, b)), ...[[141, 165], [196, 219], [250, 273], [311, 333]].map(([a, b]) => klein(648, a, b)),
    ...[[135, 158], [190, 214], [246, 270]].map(([a, b]) => klein(688, a, b)), ...[[119, 145], [180, 205], [238, 262]].map(([a, b]) => klein(773, a, b)),
    ...[690, 731, 771].map((x) => raam(r, tx(x) - 0.57, ty(345), tx(x) + 0.57, ty(299), { shape: 'round', bars: [2, 3], barColor: 0xf0eee6 })),
    ...[577, 648, 681, 771].map((x) => raam(r, tx(x) - 0.52, ty(x === 577 ? 397 : 418), tx(x) + 0.52, ty(375), { shape: 'round', bars: [2, 2], barColor: 0xf0eee6 })),
    ...[611, 731].map((x) => raam(r, tx(x) - 0.78, 0, tx(x) + 0.78, ty(374), { shape: 'segment', bars: [2, 2], barColor: 0x26302c, depth: 0.4, sill: false })),
  ];
  const luik: [number, number, number][] = [[609, 145, 187], [609, 199, 240], [609, 251, 293], [609, 309, 358], [729, 124, 166], [729, 182, 227], [729, 240, 285]];
  for (const [x, t, b] of luik) o.push({ x: tx(x), y: ty(b), w: 1.3, h: ty(t) - ty(b), shape: 'segment', depth: 0.12, fill: 'door', fillColor: GROEN, sill: false });
  const S = 14.1, M = 15.5, C = 17;
  k.wall('brick', [[L, -0.8], [R, -0.8], [R, S], [R - 2.3, S], [R - 2.3, M], [tx(712), M], [tx(712), C], [tx(630), C], [tx(630), M], [L + 1.5, M], [L + 1.5, S], [L, S]], o, TS);
  // Achterkant en dekplaten van de trapgevel.
  for (const [x0, x1, y] of [[L, L + 1.5, S], [L + 1.5, tx(630), M], [tx(630), tx(712), C], [tx(712), R - 2.3, M], [R - 2.3, R, S]] as P3[]) { if (y > S) k.box('brick', (x0 + x1) / 2, S - 0.2, -0.2, x1 - x0, y - S + 0.2, 0.38, TS); k.box('plain', (x0 + x1) / 2, y, -0.17, x1 - x0 + 0.1, 0.14, 0.5, 0x5c5148, 0.1); }
  for (const [x, t, b] of luik) { const y = ty(b), h = ty(t) - y; for (const s of [-0.33, 0.33]) k.box('plain', tx(x) + s, y + 0.12, -0.09, 0.5, h * 0.42, 0.03, 0x2f5a50); if (b < 300) k.quad(r() < 0.6 ? 'window-lit' : 'glass', [tx(x) - 0.5, y + h * 0.52, -0.08], [tx(x) + 0.5, y + h * 0.52, -0.08], [tx(x) + 0.5, y + h * 0.84, -0.08], [tx(x) - 0.5, y + h * 0.84, -0.08]); k.box('plain', tx(x), y, 0.02, 1.5, 0.1, 0.2, 0x4a4038, 0.05); }
  for (const x of [609, 729]) { // hijskappen
    const X = tx(x), y = 14.35, w = 0.75, d = 1.25;
    k.at(X, y, 0, 0, () => {
      k.quad('plain', [-w, 0, 0], [-w, 0, d], [-w, 0.7, d], [-w, 0.7, 0], GROEN); k.quad('plain', [w, 0, d], [w, 0, 0], [w, 0.7, 0], [w, 0.7, d], GROEN);
      k.face('plain', [[-w, 0.35], [w, 0.35], [w, 0.7], [0, 1.35], [-w, 0.7]], [], d, GROEN); k.quad('plain', [-w, 0.02, 0], [w, 0.02, 0], [w, 0.02, d], [-w, 0.02, d], 0x24423b);
      k.quad('snow', [-w - 0.12, 0.62, d + 0.1], [0, 1.45, d + 0.1], [0, 1.45, 0], [-w - 0.12, 0.62, 0]); k.quad('snow', [0, 1.45, d + 0.1], [w + 0.12, 0.62, d + 0.1], [w + 0.12, 0.62, 0], [0, 1.45, 0]);
      k.box('metal', 0, -0.6, d - 0.35, 0.06, 0.95, 0.06, 0x24221f);
    });
  }
  for (const y of [3.0, 5.6, 8.2, 10.8]) for (const x of [-5.2, -4, -1.1, 0.6, 2.4, 4.9]) k.box('metal', x, y, 0.03, 0.06, 0.5, 0.05, 0x2a2622);
}, (k, q) => { k.cap('snow', q, 14.1); k.at(-0.4, 14.1, -1.5, 0.565, () => { k.box('metal', 0, 0, 0, 5.6, 3.6, 4.4, 0x9aa4ab, 0.16); for (let i = -4; i <= 4; i++) k.box('metal', i * 0.65, 0, 2.22, 0.05, 3.6, 0.05, 0x7f898f); }); });

// ---- Albino: rood pakhuis met raamgroepen van drie en het oude geschilderde opschrift ----
const AL = 0xb4664a, AH = 17.4, INHAM: XZ = [1107.87, 161.76];
const albino = pakhuis('albino', 'Pakhuis Albino', '10915714', [[1107.87, 161.76], [1096.77, 183.47], [1107.25, 187.86], [1122.39, 158.51], [1113.96, 147.9], [1103.34, 155.39]], 1.94, AH, (k, len, r, a, b) => {
  const lang = Math.hypot(a[0] - INHAM[0], a[1] - INHAM[1]) < 0.1 && len > 20, kop = len < 8, noord = Math.abs(len - 13) < 0.1;
  const n = kop ? 1 : Math.round(len / 4.05), U = len / n, o: Opening[] = [], boog = lang ? [0] : kop ? [0] : noord ? [1] : [], rij = [2.4, 5.2, 8.0, 10.8, 13.7];
  for (let i = 0; i < n; i++) for (const [f, y] of rij.entries()) {
    const x = -len / 2 + (i + 0.5) * U, h = f === 4 ? 1.15 : 1.65, deur = lang && i === 0 && f === 0;
    for (const s of [-1, 1]) o.push(raam(r, x + s * 1.25 - 0.36, y, x + s * 1.25 + 0.36, y + h, { bars: [1, 1], barColor: 0x4b2a24, barW: 0.06 }));
    o.push(raam(r, x - 0.52, deur ? 0.7 : y - 0.3, x + 0.52, y + h, { bars: [2, 2], barColor: 0xd8d2c8, sill: false, depth: 0.22 }));
    if (f === 0 && !(deur)) o.push(raam(r, x - 0.45, 0.35, x + 0.45, 0.8, { bars: [2, 1], barColor: 0x33302c, sill: false }));
  }
  k.wall('brick', muur(len, AH), o, AL);
  for (let i = 0; i < n; i++) for (const [f, y] of rij.entries()) if (!(lang && i === 0 && f === 0)) { const x = -len / 2 + (i + 0.5) * U; k.box('plain', x, y - 0.3, 0.22, 1.6, 0.42, 0.44, 0x27393c, 0.07); }
  for (let i = 1; i < n; i++) k.box('brick', -len / 2 + i * U, 1.1, 0.04, 0.3, AH - 2.2, 0.08, 0xa44f37);
  band(k, -len / 2, len / 2, -0.8, 1.75, 0x8d7b6c, 0.05); k.box('plain', 0, 0.95, 0.06, len, 0.12, 0.12, 0xa79a8b, 0.04);
  // Muizentand onder de rand.
  for (let i = 0, m = Math.round(len / 0.45); i < m; i++) k.box('brick', -len / 2 + (i + 0.5) * len / m, AH - 0.72, 0.08, 0.2, 0.32, 0.16, 0x9b4a34);
  k.box('brick', 0, AH - 0.4, 0.1, len + 0.2, 0.28, 0.24, 0xa44f37); k.box('plain', 0, AH - 0.12, 0.02, len + 0.3, 0.14, 0.5, 0x4a3c36, 0.12);
  for (const i of boog) {
    const x = -len / 2 + (i + 0.5) * U, c: P2[] = [[x + 1.5, AH - 1.9], [x + 1.5, AH]]; for (let j = 0; j <= 12; j++) c.push([x + Math.cos((j / 12) * Math.PI) * 1.5, AH + Math.sin((j / 12) * Math.PI) * 1.05]); c.push([x - 1.5, AH - 1.9]);
    k.plate('brick', c, -0.3, 0.26, AL, [], true); const d: P2[] = [[x - 0.7, AH - 1.7], [x + 0.7, AH - 1.7]]; for (let j = 0; j <= 10; j++) d.push([x + Math.cos((j / 10) * Math.PI) * 0.7, AH - 0.4 + Math.sin((j / 10) * Math.PI) * 0.7]);
    k.plate('plain', d, 0.26, 0.3, 0x2a2523);
    const boogrand: P3[] = []; for (let j = 0; j <= 12; j++) boogrand.push([x + Math.cos((j / 12) * Math.PI) * 1.55, AH + 0.04 + Math.sin((j / 12) * Math.PI) * 1.1, 0]); tube(k, 'plain', boogrand, 0.12, 0x4a3c36);
  }
  if (lang) { k.box('plain', -len / 2 + U / 2, 3.1, 0.8, 3.4, 0.18, 1.6, 0xb5342a, 0.12); for (let i = 0; i < 4; i++) k.box('stone', -len / 2 + U / 2, -0.5, 0.3 + (3 - i) * 0.32, 3, 0.7 + i * 0.18, 0.34, 0xa9a298, 0.04); }
}, (k, q) => k.cap('snow', q, AH - 0.35), (g, c) => {
  // Opschrift: witte letters op een donkergroene band, zoals al sinds de tijd van het pakhuis.
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 160; const x = cv.getContext('2d')!;
  x.fillStyle = '#3c4a42'; x.fillRect(0, 0, 2048, 160); x.fillStyle = '#f1eee4'; x.font = 'bold 122px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N.V. ALBINO MAATSCHAPPIJ', 1024, 86, 1940);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const a: XZ = INHAM, b: XZ = [1096.77, 183.47], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = new THREE.Mesh(new THREE.PlaneGeometry(l - 4.6, 1.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  const s = l / 2 + 2; m.position.set(a[0] + u[0] * s - u[1] * 0.12 - c[0], AH - 1.42, a[1] + u[1] * s + u[0] * 0.12 - c[1]); m.rotation.y = Math.atan2(-u[1], u[0]); m.name = 'albino-opschrift'; g.add(m);
});

// ---- Graansilo aan de Griffeweg: gesloten bovenbouw van rode baksteen, witte band, lantaarn op het dak ----
const GS = 0xa8583c, silo = pakhuis('graansilo', 'Graansilo', '10944382', [[1073.15, 217.92], [1056.75, 211.78], [1051.56, 223.6], [1069.39, 230.27]], 1.64, 16.2, (k, len, r, a) => {
  const lang = len > 15, o: Opening[] = [], n = lang ? 6 : 4, H = 16.2, B = 6.3;
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * len / n, deur = lang ? i === 3 : i === 1;
    o.push(raam(r, x - (deur ? 0.62 : 0.55), deur ? 1.25 : 2.0, x + (deur ? 0.62 : 0.55), 4.1, { shape: 'segment', bars: [2, 2], barColor: deur ? 0xe8e6df : 0x33413d, sill: !deur, depth: 0.28 }));
    o.push(raam(r, x - 0.5, 0.2, x + 0.5, 0.75, { shape: 'segment', bars: [2, 1], barColor: 0x33302c, sill: false }));
    o.push(raam(r, x - 0.75, H - 1.25, x + 0.75, H - 0.75, { bars: [3, 1], barColor: 0xdcdad0, sill: false }));
  }
  if (!lang) for (let i = 0; i < 3; i++) { const x = (i - 1) * len * 0.27; o.push(raam(r, x - 0.42, 11.1, x + 0.42, 13.3, { bars: [1, 3], barColor: 0x9fb4b8 })); }
  k.wall('brick', muur(len, H), o, GS);
  // Lichter gewassen onderbouw en de witte band.
  for (let i = 0; i <= n; i++) { const x = -len / 2 + i * len / n, w = len / n - 1.5, x0 = Math.max(-len / 2, x - w / 2), x1 = Math.min(len / 2, x + w / 2); band(k, x0, x1, 1.0, B - 1.0, 0xbd8268, 0.05, 'brick'); }
  band(k, -len / 2, len / 2, 4.55, B - 4.55, 0xbd8268, 0.05, 'brick'); band(k, -len / 2, len / 2, -0.8, 0.95, 0x9b8c7d, 0.08);
  k.box('plain', 0, B, 0.07, len + 0.2, 0.42, 0.24, 0xeae7de, 0.07);
  if (!lang) for (const x of [-len * 0.4, len * 0.4]) k.box('plain', x, 0, 0.12, 0.14, H, 0.14, 0xc9c5ba);
  if (lang || a[0] > 1070) { const x = lang ? -len / 2 + 3.5 * len / n : -len / 2 + 1.5 * len / n; for (let i = 0; i < 6; i++) k.box('stone', x + 0.7 + i * 0.32, -0.6, 0.7, 0.34, 1.7 - i * 0.2, 1.3, 0xa7a197, 0.03); k.box('stone', x, -0.6, 0.7, 1.7, 1.8, 1.3, 0xa7a197, 0.05); for (const z of [0.1, 1.3]) tube(k, 'metal', [[x - 0.8, 2.2, z], [x + 0.7, 2.2, z], [x + 2.6, 1.0, z]], 0.03, 0xd9d6cc); }
  k.box('plain', 0, H - 0.1, 0.3, len + 1.3, 0.24, 1.0, 0xe3e1d8);
}, (k) => {
  k.at(-0.02, 16.35, -0.15, -0.358, () => {
    k.hipRoof(0, 0, 0, 18.2, 12.6, 4.8, 7.2, 0x465057, 0.75);
    // Lantaarn met ramen rondom.
    k.box('plain', 0, 3.7, 0, 3.6, 1.1, 3.0, 0xd8d6cd);
    for (const [w, d, a] of [[3.4, 1.4, 0], [3.4, 1.4, Math.PI], [2.8, 1.7, Math.PI / 2], [2.8, 1.7, -Math.PI / 2]]) k.at(0, 4.8, 0, a, () => k.at(0, 0, d, 0, () => { const m = 4; for (let i = 0; i < m; i++) { const x = -w / 2 + (i + 0.5) * w / m; k.quad('window-lit', [x - w / m / 2, 0, 0], [x + w / m / 2, 0, 0], [x + w / m / 2, 1.8, 0], [x - w / m / 2, 1.8, 0]); k.box('plain', x - w / m / 2, 0, 0.02, 0.12, 1.8, 0.1, 0xe9e7df); } k.box('plain', w / 2, 0, 0.02, 0.12, 1.8, 0.1, 0xe9e7df); k.box('plain', 0, 0.85, 0.02, w, 0.08, 0.08, 0xe9e7df); }));
    k.hipRoof(0, 6.6, 0, 3.5, 2.9, 0.9, 0.7, 0x465057, 0.4, 0.12);
  });
});
export const pakhuizen: Landmark[] = [oosterkade, trompkade, albino, silo];
