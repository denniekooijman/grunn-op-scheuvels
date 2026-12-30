// Alfa-college (AAS Architecten, 2013), het kantoor Winschoterdiep 50 (1996) en twee woonblokken aan de Eelkemastraat (2019).
// Omtrek en hoogte uit BAG en AHN, gevels naar foto's (zie README).
import { Kit, rng, type Opening, type P2 } from '../centrum/kit';
import { sides } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { ccw, muur, pui, raam, type XZ } from './hulp';

export function gebouw(id: string, name: string, pand: string, plan: XZ[], ground: number, top: number, seed: number, teken: (k: Kit, q: P2[], w: XZ[], r: () => number) => void): Landmark {
  const w = ccw(plan), c: XZ = [w.reduce((s, p) => s + p[0], 0) / w.length, w.reduce((s, p) => s + p[1], 0) / w.length];
  return {
    id, name, replaces: pand ? [`00141000${pand}`] : [], position: [c[0], ground, c[1]], rotationY: 0, colliders: [{ outer: w, y0: ground - 1.5, y1: ground + top }],
    build({ quality }) { const k = new Kit(quality); teken(k, w.map(([x, z]): P2 => [x - c[0], z - c[1]]), w, rng(seed)); return k.finish(id); },
  };
}
/** Als `sides`, maar x begint links op 0. */
export const wanden = (k: Kit, q: P2[], fn: (len: number, i: number) => void) => sides(k, q, 0, (len, i) => k.at(-len / 2, 0, 0, 0, () => fn(len, i)));
export const inzet = (q: P2[], d: number): P2[] => q.map((p, i) => {
  const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], n = (s: P2, t: P2): P2 => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; };
  const m = n(a, p), o = n(p, b), e = 1 + m[0] * o[0] + m[1] * o[1]; return [p[0] + ((m[0] + o[0]) / e) * d, p[1] + ((m[1] + o[1]) / e) * d];
});

// ---- Alfa-college: witte romp op poten, vol kleine ramen met schuine neggen ----
const AW = 0xe7e6df, A0 = 7.4, A1 = 28.2;
const ALFA = ccw([[1934.6, 1037.46], [1934.1, 1025.85], [1842.06, 1117.71], [1840.95, 1136.5], [1881.01, 1104.98], [1909.75, 1072.73]]), AG = 2.0;
/** Glazen begane grond, teruggelegd achter de poten; aan de zuidwestkant houdt hij eerder op en loop je onder de romp door. */
const GLAS = inzet(ALFA, 1.6).map((p, i): XZ => (Math.abs(ALFA[i][0] - 1842.06) < 0.1 ? [p[0] + 15, p[1] - 15] : Math.abs(ALFA[i][0] - 1840.95) < 0.1 ? [p[0] + 19.5, p[1] - 15.5] : p));
/** Plaats van de poten langs een zijde van lengte len. */
const poten = (len: number) => { const m = Math.max(2, Math.round(len / 6.5)); return Array.from({ length: m + 1 }, (_, i) => Math.min(len - 0.6, Math.max(0.6, (i * len) / m))); };
const POTEN = ALFA.flatMap((p, i) => { const q = ALFA[(i + 1) % ALFA.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: XZ = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return poten(l).map((t): XZ => [p[0] + u[0] * t + u[1] * 0.75, p[1] + u[1] * t - u[0] * 0.75]); });
const alfa: Landmark = { ...gebouw('alfa-college', 'Alfa-college', '22186567', ALFA, AG, A1, 2013, (k, q, w, r) => {
  const rijen = 13, rh = (A1 - A0 - 1.6) / rijen;
  wanden(k, q, (len) => {
    const n = Math.max(1, Math.round(len / 3.5)), cw = len / n;
    k.quad('plain', [0, A0, 0], [len, A0, 0], [len, A0 + 0.8, 0], [0, A0 + 0.8, 0], AW); k.quad('plain', [0, A1 - 0.8, 0], [len, A1 - 0.8, 0], [len, A1, 0], [0, A1, 0], AW);
    for (let i = 0; i < n; i++) for (let j = 0; j < rijen; j++) {
      const x0 = i * cw, x1 = x0 + cw, y0 = A0 + 0.8 + j * rh, y1 = y0 + rh, groot = (i + j) % 2 === 0, leeg = r() < 0.16;
      if (leeg) { k.quad('plain', [x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], AW); continue; }
      // Gat met schuine neggen: buitenmaat (a..b), glas dieper en kleiner.
      const b = cw * (groot ? 0.52 : 0.46), h = groot ? 1.12 : 0.62, a = x0 + 0.25 + r() * (cw - b - 0.5), y = y0 + (rh - h) * (0.25 + r() * 0.5), z = -0.42, ga = a + 0.12, gb = a + b - 0.3, gy = y + 0.05, gt = y + h - 0.28;
      k.quad('plain', [x0, y0, 0], [x1, y0, 0], [x1, y, 0], [x0, y, 0], AW); k.quad('plain', [x0, y + h, 0], [x1, y + h, 0], [x1, y1, 0], [x0, y1, 0], AW);
      k.quad('plain', [x0, y, 0], [a, y, 0], [a, y + h, 0], [x0, y + h, 0], AW); k.quad('plain', [a + b, y, 0], [x1, y, 0], [x1, y + h, 0], [a + b, y + h, 0], AW);
      k.quad('plain', [a, y, 0], [a + b, y, 0], [gb, gy, z], [ga, gy, z], 0xf1f1ec); k.quad('plain', [ga, gt, z], [gb, gt, z], [a + b, y + h, 0], [a, y + h, 0], 0x8d8f8a);
      k.quad('plain', [a, y, 0], [ga, gy, z], [ga, gt, z], [a, y + h, 0], 0xb3b4ad); k.quad('plain', [gb, gy, z], [a + b, y, 0], [a + b, y + h, 0], [gb, gt, z], 0xd6d6cf);
      k.quad(r() < 0.3 ? 'window-lit' : 'glass', [ga, gy, z], [gb, gy, z], [gb, gt, z], [ga, gt, z]);
    }
    k.box('metal', len / 2, A1 - 0.05, -0.12, len, 0.12, 0.3, 0xb9bdbd, 0.1);
    // Poten langs de rand; op de hoeken staan ze schuin.
    for (const x of poten(len)) k.lathe('plain', x, -0.75, [[0.27, -3], [0.27, A0 + 0.1]], 8, 0xdcdbd4);
  });
  k.cap('plain', q, A0, 0xb7b8b2, true); k.cap('snow', q, A1 - 0.3);
  wanden(k, GLAS.map((p, i): P2 => [p[0] - w[i][0] + q[i][0], p[1] - w[i][1] + q[i][1]]), (len) => { pui(k, r, 0, len, -2.5, 3.6, 0, 1.5, 0x5b6a6e); pui(k, r, 0, len, 3.8, A0, 0, 1.5, 0x5b6a6e); k.box('plain', len / 2, 3.6, 0.05, len, 0.2, 0.2, 0x8f9896); });
  // Installaties op het dak binnen een open stalen frame.
  const [o0, o1]: P2[] = [[1872 - 1890.7, 1102 - 1082.5], [1899 - 1890.7, 1077 - 1082.5]], l = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
  k.at(o0[0], A1 - 0.3, o0[1], Math.atan2(-(o1[1] - o0[1]), o1[0] - o0[0]), () => { k.box('metal', l / 2, 0, 0, l * 0.8, 2.2, 3.5, 0x8d9495, 0.14); for (let i = 0; i <= 6; i++) for (const z of [-3.2, 3.2]) k.box('metal', (i * l) / 6, 0, z, 0.16, 4.2, 0.16, 0xb5babb); for (const z of [-3.2, 3.2]) k.box('metal', l / 2, 4.2, z, l, 0.18, 0.18, 0xb5babb, 0.05); });
}), colliders: [
  { outer: ALFA, y0: AG + A0, y1: AG + A1 }, { outer: GLAS, y0: AG - 1.5, y1: AG + A0 },
  ...POTEN.map(([x, z]) => ({ outer: ([[x - 0.3, z + 0.3], [x + 0.3, z + 0.3], [x + 0.3, z - 0.3], [x - 0.3, z - 0.3]] as XZ[]), y0: AG - 1.5, y1: AG + A0 })),
] };

// ---- Winschoterdiep 50: roze-rode baksteen, brede dubbele ramen in donkere kozijnen ----
const KR = 0xc27a64, kantoor = gebouw('winschoterdiep-50', 'Kantoor Winschoterdiep 50', '10957958', [[1601.11, 794.89], [1586.77, 809.49], [1593.93, 816.76], [1567.75, 842.75], [1607.37, 882.41], [1620.39, 895.34], [1634.81, 880.88], [1626.03, 872.17], [1627.33, 870.89], [1629.64, 873.01], [1653.63, 848.75]], 1.38, 17.2, 1996, (k, q, w, r) => {
  const H = 17.2, f = 3.42;
  wanden(k, q, (len) => {
    const o: Opening[] = [], n = Math.max(0, Math.floor((len - 0.6) / 3.45)), cw = n ? len / n : 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const x = (i + 0.5) * cw, y = 0.75 + j * f; o.push(raam(r, x - 1.3, y, x + 1.3, y + 1.75, { bars: [3, 1], barColor: 0x24292c, barW: 0.12, depth: 0.14, frame: 0.1, frameColor: 0x24292c })); }
    muur(k, 'brick', len, -0.8, H, o, KR);
    // Lichte zonneschermen achter een deel van de ruiten.
    for (const a of o) for (const s of [-1, 1]) if (r() < 0.55) { const h = 1.55 * (0.4 + r() * 0.6); k.quad('plain', [a.x + s * 0.86 - 0.36, a.y + 1.68 - h, -0.1], [a.x + s * 0.86 + 0.36, a.y + 1.68 - h, -0.1], [a.x + s * 0.86 + 0.36, a.y + 1.68, -0.1], [a.x + s * 0.86 - 0.36, a.y + 1.68, -0.1], 0x9da0a8); }
    k.box('plain', len / 2, H - 0.04, -0.1, len + 0.1, 0.14, 0.4, 0xcfc9c0, 0.12); for (let x = 13.8; x < len - 3; x += 13.8) k.box('plain', x, 0, 0.005, 0.03, H, 0.02, 0x8b5243);
  });
  k.cap('snow', q, H - 0.2);
  // Techniekruimte met overstekend dak, en de glazen kappen boven het atrium.
  const c: XZ = [w.reduce((s, p) => s + p[0], 0) / w.length, w.reduce((s, p) => s + p[1], 0) / w.length];
  k.at(1631.5 - c[0], H - 0.2, 843.5 - c[1], -Math.PI / 4, () => { k.box('metal', 0, 0, 0, 15, 5.2, 9, 0xc3c9cd); for (let i = 1; i < 14; i++) for (const s of [-1, 1]) k.box('metal', 0, i * 0.36, s * 4.51, 15, 0.05, 0.04, 0x9aa2a8); k.box('plain', 0, 5.2, 0, 19, 0.5, 13, 0xe2e4e2, 0.16); });
  for (const [x0, z0, x1, z1] of [[1606.5, 821.5, 1615.5, 835], [1615.5, 834, 1598.5, 852.5], [1598.5, 852, 1613, 866.5]]) { const a: P2 = [x0 - c[0], z0 - c[1]], b: P2 = [x1 - c[0], z1 - c[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(a[0], H - 0.2, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => { for (const s of [-1, 1]) { k.quad('window-lit', s > 0 ? [0, 0, 2.4] : [l, 0, -2.4], s > 0 ? [l, 0, 2.4] : [0, 0, -2.4], s > 0 ? [l, 2, 0] : [0, 2, 0], s > 0 ? [0, 2, 0] : [l, 2, 0]); } for (let i = 0; i <= 10; i++) k.box('metal', (i * l) / 10, 1.95, 0, 0.1, 0.12, 0.3, 0xdadedd); k.box('metal', l / 2, 2, 0, l, 0.1, 0.2, 0xdadedd, 0.08); }); }
});
/** Lage aanbouw aan de oostkant van hetzelfde pand. */
const laag = gebouw('winschoterdiep-50-laag', 'Winschoterdiep 50, laagbouw', '', [[1634.13, 827.71], [1653.63, 848.75], [1664.74, 837.57], [1644.5, 817.38]], 1.38, 4.6, 50, (k, q, _w, r) => {
  wanden(k, q, (len) => { const n = Math.floor(len / 3.45), o = Array.from({ length: n }, (_, i) => { const x = ((i + 0.5) * len) / n; return raam(r, x - 1.3, 1, x + 1.3, 3, { bars: [3, 1], barColor: 0x24292c, barW: 0.12 }); }); muur(k, 'brick', len, -0.8, 4.6, o, KR); k.box('plain', len / 2, 4.55, -0.1, len + 0.1, 0.16, 0.4, 0xcfc9c0, 0.12); });
  k.cap('snow', q, 4.4);
});

// ---- Eelkemastraat: bijna zwarte baksteen met knaloranje balkons in een dambord ----
const ZW = 0x55504f, OR = 0xe85c10;
const woonblok = (id: string, name: string, pand: string, plan: XZ[], ground: number, H: number, lagen: number, seed: number) => gebouw(id, name, pand, plan, ground, H, seed, (k, q, _w, r) => {
  const B = 5.1, fh = (H - B - 1) / lagen;
  wanden(k, q, (len, zijde) => {
    const n = Math.max(3, Math.round(len / 6.2)), cw = len / n, o: Opening[] = [];
    for (let i = 0; i < n; i++) {
      const x = i * cw; o.push(raam(r, x + cw / 2 - 1.25, 0.1, x + cw / 2 + 1.25, 4.2, { bars: [2, 2], barColor: 0x2b3134, fill: r() < 0.6 ? 'window-lit' : 'glass', depth: 0.35 }));
      for (let f = 0; f < lagen; f++) {
        const y = B + f * fh, balkon = (i + f + zijde + lagen) % 2 === 1, m = x + cw * 0.36;
        o.push(raam(r, m - 0.95, balkon ? y + 0.05 : y + 0.35, m + 0.95, y + 2.35, { barColor: 0xd9dcda, barW: 0.07 })); o.push(raam(r, x + cw * 0.72 - 0.4, y + 0.35, x + cw * 0.72 + 0.4, y + 2.35, { bars: [1, 1], barColor: 0xd9dcda }));
        if (!balkon && r() < 0.55) k.box('metal', x + cw * 0.9, y + 0.3, 0.06, 0.38, 2.1, 0.14, OR);
        if (balkon) k.at(m, y, 0, 0, () => { const w = 3.3, d = 1.55;
          k.box('metal', 0, -0.28, d / 2, w, 0.3, d, OR); k.box('snow', 0, 0.02, d / 2, w - 0.25, 0.07, d - 0.2, undefined);
          for (const [a, b] of [[[-w / 2, d], [w / 2, d]], [[w / 2, d], [w / 2, 0]], [[-w / 2, 0], [-w / 2, d]]] as [P2, P2][]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.round(l / 0.14); for (let j = 0; j <= g; j++) k.box('metal', a[0] + ((b[0] - a[0]) * j) / g, 0, a[1] + ((b[1] - a[1]) * j) / g, 0.05, 1.02, 0.05, OR); k.box('metal', (a[0] + b[0]) / 2, 1.0, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + 0.07, 0.08, Math.abs(b[1] - a[1]) + 0.07, OR, 0.03); } });
      }
    }
    muur(k, 'brick', len, -0.8, H, o, ZW); k.box('metal', len / 2, H - 0.04, -0.1, len + 0.06, 0.1, 0.34, 0x3b3b3d, 0.1);
  });
  k.cap('snow', q, H - 0.3);
});
const eelkema = [
  woonblok('eelkemastraat-noord', 'Woningen Eelkemastraat, noordelijk blok', '22192245', [[1699.9, 1063.64], [1677.13, 1086.47], [1691.63, 1100.93], [1714.38, 1078.1]], 1.94, 19.2, 4, 245),
  woonblok('eelkemastraat-zuid', 'Woningen Eelkemastraat, zuidelijk blok', '22192246', [[1741.78, 1116.43], [1718.96, 1093.67], [1704.48, 1108.21], [1727.3, 1130.96]], 1.89, 22.3, 5, 246),
];
export const gebouwen: Landmark[] = [alfa, kantoor, laag, ...eelkema];
