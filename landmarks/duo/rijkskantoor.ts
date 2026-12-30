// Rijkskantoor aan de Kempkensberg (UNStudio, 2011): twee ronde witte torens van 92 en 48 m op een zwart glanzend blok, en het lage paviljoen in de tuin.
// De ronde vorm komt uit het hoogtemodel van Nederland (AHN), de omtrek van het blok uit de BAG, de gevel naar foto's. Zonder namen en logo's.
import { Kit, rng, type P2 } from '../centrum/kit';
import { sides, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { inzet } from '../winschoterdiep/gebouwen';
import { ccw, type XZ } from '../winschoterdiep/hulp';

/** Omtrek per hoogte (m NAP): afstand tot het midden in decimeters, in 40 richtingen, te beginnen bij het zuiden en dan via het oosten rond. */
type Vorm = [number, number[]][];
const LAAG: Vorm = [
  [12, [302,339,367,358,328,296,255,211,175,149,131,119,112,108,106,108,112,120,132,150,176,211,240,238,204,169,147,133,124,120,118,120,124,133,147,169,204,241,263,278]],
  [19, [271,305,325,316,300,282,250,208,173,148,130,118,111,107,106,108,112,120,132,149,173,205,234,235,203,169,147,133,124,120,118,120,124,130,136,144,157,178,208,239]],
  [28, [263,295,310,302,289,273,242,201,167,144,127,116,109,106,105,107,112,120,131,146,167,197,226,230,202,169,147,133,124,120,118,120,124,130,135,141,153,171,199,231]],
  [38, [262,289,295,281,267,253,228,194,163,140,124,113,107,103,102,104,107,113,123,139,161,190,218,224,201,169,147,133,124,120,118,120,124,130,135,141,153,171,199,231]],
  [44, [257,279,280,266,253,240,217,187,157,135,119,109,102,99,98,100,104,110,121,136,156,181,206,216,198,169,147,133,124,120,118,120,124,129,134,140,151,168,195,226]],
  [47, [255,275,272,256,243,232,213,184,155,134,118,108,101,98,97,98,102,108,118,132,151,175,200,212,197,169,147,133,124,120,118,120,124,129,134,140,151,168,194,226]],
  [48, [252,269,267,253,241,229,209,181,154,134,118,108,101,98,96,98,101,108,118,132,151,174,199,211,197,169,147,133,124,120,118,120,124,129,134,140,151,168,194,225]],
], HOOG: Vorm = [
  [10, [281,282,285,294,300,284,248,212,184,162,147,138,131,128,128,130,136,146,162,187,231,292,342,360,359,345,310,264,228,206,192,183,180,181,186,196,208,225,247,270]],
  [16, [269,270,273,282,288,272,236,200,172,150,135,126,119,116,116,118,124,134,150,175,219,280,330,348,347,333,298,252,216,194,180,171,168,169,174,184,196,213,235,258]],
  [34, [269,270,273,282,288,272,236,200,172,150,135,126,119,116,116,118,124,134,150,175,219,280,330,348,347,333,298,252,216,194,180,171,168,169,174,184,196,213,235,258]],
  [37, [178,205,240,273,288,272,237,201,174,153,137,128,122,118,117,119,125,133,147,170,207,262,313,335,338,326,290,241,198,167,147,134,126,121,120,121,126,133,144,159]],
  [56, [178,205,240,273,288,272,237,201,174,153,137,128,122,118,117,119,125,133,147,170,207,262,313,335,338,326,290,241,198,167,147,134,126,121,120,121,126,133,144,159]],
  [70, [178,205,240,272,284,265,228,192,166,146,132,123,116,113,112,114,119,127,141,164,201,255,304,321,318,306,280,239,198,167,147,134,126,121,120,121,126,133,144,159]],
  [80, [178,205,239,267,273,254,221,188,163,145,132,122,115,111,110,112,117,125,139,161,198,249,291,309,312,304,276,235,196,167,147,134,126,121,120,121,126,133,144,159]],
  [86, [178,204,232,252,255,240,211,182,160,142,130,121,115,111,110,111,116,124,137,158,192,238,274,288,291,287,264,228,194,167,147,134,126,121,120,121,126,133,144,159]],
  [89, [177,200,224,243,246,231,204,177,156,140,129,119,112,109,108,110,115,123,136,157,191,234,265,276,280,277,258,223,190,165,147,134,126,121,120,121,126,133,144,159]],
  [91, [176,198,222,240,242,226,199,171,150,135,124,116,111,109,108,110,115,123,136,156,189,232,262,273,276,273,253,220,188,164,147,134,125,121,119,120,124,131,142,157]],
];
const ML: XZ = [1147, 1199], MH: XZ = [1157, 1254], O: XZ = [1150, 1235], GROND = 6.2, PLINT = 10.6;
const WIT = 0xeceae4, BLOK = 0x23262a;
const BASIS: XZ[] = [[1119.3, 1180.9], [1117.3, 1184.9], [1119.2, 1191.3], [1126.8, 1214], [1142.8, 1260.2], [1159.3, 1308.2], [1161.6, 1311], [1165.2, 1311.4], [1168.2, 1309.4], [1181, 1290.7], [1181.8, 1287.4], [1169.1, 1249.9], [1165.8, 1243.4], [1159.2, 1234.1], [1155.9, 1232.2], [1158.3, 1228.5], [1166.3, 1221], [1167.5, 1217.4], [1165.5, 1211], [1161, 1202.7], [1157.3, 1197.6], [1156.1, 1193], [1156.6, 1184.8], [1155.4, 1181.2], [1142.7, 1163.7], [1126.3, 1175.6]];
const PAV: XZ[] = [[1258.4, 1211.1], [1262.1, 1210.7], [1271.2, 1208.3], [1272.6, 1206.7], [1272.3, 1205.2], [1268.7, 1200.2], [1241.7, 1162.7], [1237.9, 1159.4], [1235.8, 1178.6], [1250.4, 1206.2], [1252.9, 1208.9], [1256, 1210.6]];

/** De omtrek op hoogte y, met `n` punten en `uit` meter naar buiten. */
function rond(v: Vorm, m: XZ, y: number, n: number, uit: number): P2[] {
  let i = 0; while (i < v.length - 2 && v[i + 1][0] < y) i++;
  const [h0, a] = v[i], [h1, b] = v[i + 1], f = Math.max(0, Math.min(1, (y - h0) / (h1 - h0))), N = a.length, r = (j: number) => (a[(j + N) % N] * (1 - f) + b[(j + N) % N] * f) / 10;
  return Array.from({ length: n }, (_, k): P2 => {
    const s = (k * N) / n, j = Math.floor(s), t = s - j, [p, q, u, w] = [r(j - 1), r(j), r(j + 1), r(j + 2)];
    const R = q + 0.5 * t * (u - p + t * (2 * p - 5 * q + 4 * u - w + t * (3 * (q - u) + w - p))) + uit, h = (k / n) * Math.PI * 2; // vloeiend tussen de gemeten richtingen
    return [m[0] - O[0] + Math.sin(h) * R, m[1] - O[1] + Math.cos(h) * R];
  });
}

function toren(k: Kit, v: Vorm, m: XZ, y0: number, dak: number, hi: boolean, r: () => number, hoogBand: number): void {
  const n = hi ? 80 : 40, lagen = Math.round((dak - 1.6 - y0) / 3.62), vh = (dak - 1.6 - y0) / lagen;
  for (let l = 0; l < lagen; l++) {
    const y = y0 + l * vh, band = y < hoogBand && y + vh >= hoogBand ? 0.7 : 1.45 + 0.75 * ((y - y0) / (dak - y0)) ** 2, a = rond(v, m, y, n, -0.3), lip = rond(v, m, y + band * 0.75, n, 0.55), rug = rond(v, m, y + band, n, -0.3), g = rond(v, m, y + vh, n, -0.3);
    // Witte band die naar boven uitbuigt, met een richel erop, en daarboven een doorlopende strook glas.
    k.loft('plain', [{ y, pts: a }, { y: y + 0.12, pts: rond(v, m, y, n, 0.15) }, { y: y + band * 0.75, pts: lip }], WIT, false, true); k.loft('plain', [{ y: y + band * 0.75, pts: lip }, { y: y + band, pts: rug }], 0xf6f6f3);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(r() < 0.13 ? 'window-lit' : 'glass', [rug[i][0], y + band, rug[i][1]], [rug[j][0], y + band, rug[j][1]], [g[j][0], y + vh, g[j][1]], [g[i][0], y + vh, g[i][1]]); }
  }
  // Dakrand: een hogere witte band die naar binnen buigt, met het verdiepte dak erachter.
  const top = rond(v, m, dak - 1.6, n, -0.3), rand = rond(v, m, dak, n, -0.6), bin = rond(v, m, dak, n, -1.5);
  k.loft('plain', [{ y: dak - 1.6, pts: top }, { y: dak - 1.3, pts: rond(v, m, dak - 1.3, n, 0.4) }, { y: dak + 0.2, pts: rand }], WIT, false, true); k.loft('snow', [{ y: dak + 0.2, pts: rand }, { y: dak + 0.24, pts: bin }]);
  k.loft('plain', [{ y: dak - 0.9, pts: bin.slice().reverse() }, { y: dak + 0.24, pts: bin.slice().reverse() }], 0xbfc2c0); k.loft('snow', [{ y: dak - 0.95, pts: bin }, { y: dak - 0.9, pts: bin }], undefined, true);
}

export const rijkskantoor: Landmark = {
  id: 'rijkskantoor-kempkensberg', name: 'Rijkskantoor Kempkensberg', replaces: ['0014100022187068'], position: [O[0], 0, O[1]], rotationY: 0,
  colliders: [{ outer: BASIS, y0: GROND - 2, y1: PLINT + 0.6 }, { outer: rond(LAAG, ML, 20, 20, 0).map(([x, z]): XZ => [x + O[0], z + O[1]]), y0: PLINT, y1: 48 }, { outer: rond(HOOG, MH, 20, 20, 0).map(([x, z]): XZ => [x + O[0], z + O[1]]), y0: PLINT, y1: 92 }],
  build({ quality }) {
    const k = new Kit(quality), hi = quality === 'high', r = rng(2011), q = ccw(BASIS).map(([x, z]): P2 => [x - O[0], z - O[1]]), ring = (d: number) => inzet(q, d);
    // ---- het zwarte blok: glanzend steen met een strook ramen, op een lichte rand ----
    k.loft('plain', [{ y: 2.5, pts: ring(-0.35) }, { y: GROND + 0.3, pts: ring(-0.35) }, { y: GROND + 0.3, pts: ring(0) }], 0xb9b7b0); k.loft('plain', [{ y: GROND + 0.3, pts: q }, { y: GROND + 0.9, pts: q }], BLOK);
    k.loft('plain', [{ y: 9.2, pts: q }, { y: PLINT + 0.5, pts: q }, { y: PLINT + 0.5, pts: ring(0.5) }, { y: PLINT, pts: ring(0.5) }], BLOK); k.loft('snow', [{ y: PLINT - 0.05, pts: ring(0.5) }, { y: PLINT, pts: ring(0.5) }], undefined, true); k.loft('snow', [{ y: PLINT + 0.5, pts: q }, { y: PLINT + 0.54, pts: ring(0.4) }]);
    sides(k, q, 0, (len) => {
      const c = Math.max(1, Math.round(len / 1.9)), b = len / c, y0 = GROND + 0.9;
      for (let i = 0; i < c; i++) {
        const x = -len / 2 + i * b, dicht = len < 6 || (i % 9 === 4); if (dicht) { k.quad('plain', [x, y0, 0], [x + b, y0, 0], [x + b, 9.2, 0], [x, 9.2, 0], BLOK); continue; }
        k.quad(r() < 0.45 ? 'window-lit' : 'glass', [x, y0, -0.12], [x + b, y0, -0.12], [x + b, 9.2, -0.12], [x, 9.2, -0.12]); k.box('plain', x, y0, -0.04, 0.09, 9.2 - y0, 0.16, 0x34383c);
      }
    });
    // ---- de twee torens ----
    toren(k, LAAG, ML, PLINT - 0.1, 48.4, hi, r, -1); toren(k, HOOG, MH, PLINT - 0.1, 92, hi, r, 50);
    // ---- techniek op het dak ----
    k.at(MH[0] - O[0] - 2, 0, MH[1] - O[1] - 3, 1.08, () => { k.box('plain', 0, 91, 0, 28, 3.4, 12, 0xc9ccca, 0.12); k.box('plain', -7, 94.4, 0, 9, 4.2, 8, 0xb4b8b7, 0.12); for (let i = 0; i < 4; i++) k.box('metal', 2.5 + i * 3, 94.4, 1, 2, 1.1, 2.4, 0x8d9395, 0.05); });
    k.at(ML[0] - O[0] + 2, 0, ML[1] - O[1] + 2, 1.08, () => { k.box('plain', 0, 47.5, 0, 20, 2.6, 7, 0xc9ccca, 0.12); k.box('metal', -5, 50.1, 0, 5, 1, 4, 0x8d9395, 0.05); });
    // Leuning langs het terras op het zuidelijke eind.
    const L = ring(0.7).filter(([x, z]) => z > 48 && x > 8); if (hi) for (const h of [0.6, 1.05]) tube(k, 'metal', L.map(([x, z]) => [x, PLINT + h, z]), 0.03, 0x9aa1a3);
    return k.finish('rijkskantoor-kempkensberg');
  },
};

/** Het driehoekige paviljoen: glas onder een schuin oplopende witte rand, met een punt naar het noorden. */
export const paviljoen: Landmark = {
  id: 'paviljoen-kempkensberg', name: 'Paviljoen Kempkensberg', replaces: ['0014100022188162'], position: [1251, 0, 1190], rotationY: 0, colliders: [{ outer: PAV, y0: 3, y1: 10.5 }],
  build({ quality }) {
    const k = new Kit(quality), r = rng(2014), q = ccw(PAV).map(([x, z]): P2 => [x - 1251, z - 1190]), dak = ([, z]: P2) => 9.4 + Math.max(0, (z + 31) / 52) * 4.4, n = q.length, u = inzet(q, -0.5), g = 5.3;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = q[i], b = q[j], A = u[i], B = u[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round(len / 2.2));
      k.quad('plain', [a[0], 2.5, a[1]], [b[0], 2.5, b[1]], [b[0], g + 0.35, b[1]], [a[0], g + 0.35, a[1]], 0x8f8d86);
      for (let s = 0; s < c; s++) { const p = (t: number): P2 => [a[0] + ((b[0] - a[0]) * t) / c, a[1] + ((b[1] - a[1]) * t) / c], P = p(s), Q = p(s + 1); k.quad(r() < 0.4 ? 'window-lit' : 'glass', [P[0], g + 0.35, P[1]], [Q[0], g + 0.35, Q[1]], [Q[0], dak(Q) - 1.3, Q[1]], [P[0], dak(P) - 1.3, P[1]]); tube(k, 'plain', [[P[0], g + 0.3, P[1]], [P[0], dak(P) - 1.25, P[1]]], 0.06, 0x3a3f42); }
      const h = dak(a), H = dak(b); k.quad('plain', [a[0], h - 1.3, a[1]], [b[0], H - 1.3, b[1]], [B[0], H - 1.1, B[1]], [A[0], h - 1.1, A[1]], 0xd4d4cd); k.quad('plain', [A[0], h - 1.1, A[1]], [B[0], H - 1.1, B[1]], [B[0], H, B[1]], [A[0], h, A[1]], WIT);
      const m: P2 = [0, 2]; k.tri('snow', [A[0], h, A[1]], [B[0], H, B[1]], [m[0], dak(m), m[1]]);
    }
    k.at(6, 0, 6, 0.95, () => k.box('plain', 0, 12, 0, 9, 1.8, 5, 0xb4b8b7, 0.12));
    return k.finish('paviljoen-kempkensberg');
  },
};

/** De smalle vijvers onder de paden in de tuin, met de hoogte van het ijs. Omtrek uit de BGT. Ze liggen los van het diep, zo'n vijf meter hoger. */
const VIJVERS: { y: number; rand: XZ[] }[] = [
  { y: 5.95, rand: [[1235.4, 1194.6], [1234.5, 1194], [1233.5, 1194.7], [1232.3, 1203.4], [1232.7, 1209.8], [1234.6, 1219.8], [1236, 1221], [1246.5, 1221.2], [1247, 1219.9], [1243.4, 1209.7], [1241.5, 1205.4]] },
  { y: 5.95, rand: [[1236.2, 1227.7], [1238, 1236.8], [1238.7, 1245.3], [1239.5, 1245.8], [1248.6, 1246.4], [1249.1, 1245.5], [1249.6, 1227.5], [1248.7, 1227], [1237.1, 1226.4]] },
  { y: 6.2, rand: [[1235.6, 1265.3], [1238.9, 1266.7], [1240.1, 1266.3], [1245.8, 1255.8], [1248.5, 1248.2], [1248.1, 1247.1], [1239.6, 1246.2], [1238.6, 1246.6], [1237.6, 1254.8], [1235.2, 1263.4]] },
  { y: 6.28, rand: [[1226.7, 1282.6], [1235.7, 1272.9], [1239.1, 1268.5], [1238.9, 1267.2], [1235.4, 1265.6], [1234.3, 1266], [1230.1, 1273.9], [1225, 1281.4], [1225.7, 1282.8]] },
];
export const vijvers: Landmark = {
  id: 'vijvers-kempkensberg', name: 'Vijvers Kempkensberg', replaces: [], position: [1238, 0, 1238], rotationY: 0, walkable: VIJVERS.map((v) => ({ outer: v.rand, y: v.y })),
  build({ quality }) {
    const k = new Kit(quality);
    for (const { y, rand } of VIJVERS) {
      const q = ccw(rand).map(([x, z]): P2 => [x - 1238, z - 1238]), bin = inzet(q, 0.3);
      k.loft('plain', [{ y: y - 0.9, pts: q }, { y: y + 0.06, pts: q }, { y: y + 0.06, pts: bin }, { y: y - 0.02, pts: bin }], 0xa9a69c); k.cap('plain', bin, y - 0.02, 0x9fc3cd);
    }
    return k.finish('vijvers-kempkensberg');
  },
};
