// De Euroborg (Wiel Arets, 2006): een laag betonnen achthoek op een plein, met ronde ramen en groene tribunes binnenin.
// Het plein ligt halverwege de tribunes: je loopt vanaf het plein de omloop op en kijkt daar over het veld uit.
// Zonder clublogo of sponsornaam. Maten: BAG-omtrek, AHN-hoogten en de luchtfoto; de indeling van de tribunes is een schatting.
import * as THREE from 'three';
import { Kit, rng, type P2, type P3 } from '../centrum/kit';
import { sides, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';

type XZ = [number, number];
const MX = 1974, MZ = 1181.5;                                               // middenstip
const OX = 1962.5, OZ = 1181.5, Y = 7.2;                                    // midden van het stadion, hoogte van het plein (NAP)
const FLOOR = 0.25, CEIL = 4.2, EAVE = 14.4, FIELD = 1.4 - Y;               // hoogten ten opzichte van het plein
const BETON = 0xe9e4d6, DONKER = 0x8d8f8c, STAAL = 0x3b4145, GROEN = 0x2bab50, GROEN2 = 0x1f9443, WIT = 0xf0f2ee;

// ---------- plattegrond in wereldcoördinaten; volgorde: vanaf zuidwest tegen de klok in van boven ----------
const GEVEL: XZ[] = [[1862.5, 1221.1], [1921.4, 1280], [2027.4, 1280], [2055.3, 1252.1], [2055.35, 1203.5], [2068.8, 1124.6], [2027.3, 1083.2], [1921.4, 1083.2], [1862.5, 1142.2]];
const DAK: XZ[] = [[1895, 1252.5], [1922, 1279], [2027, 1279], [2054.5, 1251.5], [2054.5, 1112], [2027, 1084.5], [1922.5, 1084.5], [1895, 1112]];
const OPEN: XZ[] = [[1930.5, 1240.5], [1936.5, 1247], [2014, 1247], [2020.8, 1240.5], [2020.8, 1127], [2014, 1120.4], [1937, 1120.4], [1930.5, 1127]];
/** Ring om het veld, d meter achter de eerste rij; de hoeken zijn onder 45 graden afgesneden. */
const ring = (d: number): XZ[] => {
  const a = 1934 - d, b = 2014 + d, n = 1124.5 - d, s = 1238.5 + d, c = 5 + d * (2 - Math.SQRT2);
  return [[a, s - c], [a + c, s], [b - c, s], [b, s - c], [b, n + c], [b - c, n], [a + c, n], [a, n + c]];
};
const VAK = 0.85, ONDER = 13, BOVEN = 14, OMLOOP = ONDER * VAK;             // rijdiepte, rijen per ring, binnenrand van de omloop
/** Een bolle omtrek d meter naar binnen schuiven. */
function inset(p: XZ[], d: number): XZ[] {
  const line = p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: XZ = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return { n, c: n[0] * a[0] + n[1] * a[1] + d }; });
  return p.map((_, i) => { const e = line[(i + p.length - 1) % p.length], f = line[i], D = e.n[0] * f.n[1] - e.n[1] * f.n[0]; return [(e.c * f.n[1] - f.c * e.n[1]) / D, (e.n[0] * f.c - f.n[0] * e.c) / D]; });
}
const GLAS = inset(GEVEL, 5);
/** De strook tussen de gevel en een ring om het veld, in acht stukken. */
const strook = (buiten: XZ[], d: number): XZ[][] => { const r = ring(d), g = buiten;
  return [[g[0], g[1], r[1], r[0]], [g[1], g[2], r[2], r[1]], [g[2], g[3], r[3], r[2]], [g[3], g[4], g[5], r[4], r[3]], [g[5], g[6], r[5], r[4]], [g[6], g[7], r[6], r[5]], [g[7], g[8], r[7], r[6]], [g[8], g[0], r[0], r[7]]]; };
/** Zijden met een open poort in het midden, en hoe breed die is. */
const POORT: Record<number, number> = { 0: 10, 1: 12, 5: 10, 6: 12, 8: 12 };
const KIOSK: XZ[] = [[1885, 1205], [1885, 1158], [1952, 1262], [1998, 1262], [1952, 1100], [1998, 1100], [2046, 1150], [2042, 1215]];

const l2 = (p: XZ[]): P2[] => p.map(([x, z]) => [x - OX, z - OZ]);

/** Ribbelbeton: smalle verticale ribbels van 15 cm, met een naad tussen de platen (7,2 m breed, 5,1 m hoog). */
let ribbel: THREE.Material | undefined;
function beton(): THREE.Material {
  if (ribbel) return ribbel;
  const tex = (bump: boolean) => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!, r = rng(26), b = 1024 / 48;
    for (let i = 0; i < 48; i++) { const v = bump ? 205 : 232 + r() * 20; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * b, 0, b, 1024); g.fillStyle = bump ? '#505050' : `rgba(96,90,78,${0.2 + r() * 0.14})`; g.fillRect(i * b, 0, b * 0.28, 1024); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '60,54,44' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 7, 30 + r() * 220); }
    g.fillStyle = bump ? '#101010' : 'rgba(58,54,48,.55)'; g.fillRect(0, 0, 1024, 7); g.fillRect(0, 0, 6, 1024);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / 7.2, 1 / 5.1); t.offset.y = -4.2 / 5.1; if (!bump) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  ribbel = new THREE.MeshStandardMaterial({ map: tex(false), bumpMap: tex(true), bumpScale: 0.9, vertexColors: true, roughness: 0.9 }); ribbel.name = 'beton'; return ribbel;
}
/** Geef de baksteenplaten van de bouwdoos het ribbelbeton. */
export function metBeton(g: THREE.Group): THREE.Group {
  g.traverse((o) => { if (o instanceof THREE.Mesh && o.name === `${g.name}-brick`) { o.material = beton(); o.name = `${g.name}-beton`; } }); return g;
}
/** Stoeltjes: twee per meter, in grijs getekend; de kleur komt uit de hoekpunten. */
let stoelMat: THREE.Material | undefined;
function stoelen(): THREE.Material {
  if (stoelMat) return stoelMat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d')!;
  g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 4; i++) { const h = g.createLinearGradient(0, 4, 0, 62); h.addColorStop(0, '#ffffff'); h.addColorStop(1, '#c4c4c4'); g.fillStyle = h; g.beginPath(); g.roundRect(i * 64 + 5, 4, 54, 58, 12); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.5, 1);
  stoelMat = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); stoelMat.name = 'stoelen'; return stoelMat;
}
/** Witte stoelen vormen de stadsnaam (oost) en de naam op z'n Gronings (noord). De echte tribunes dragen de clubnaam; die mag niet zonder toestemming. */
const LETTER: Record<string, string[]> = {
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'] };
const TEKST: Record<number, string> = { 3: 'GRONINGEN', 5: 'GRUNN' };

/** Ronde ramen per zijde: [plaats langs de zijde 0..1, rij 0 = laag of 1 = hoog, doorsnede]. Zijde 0, 7 en 8 naar foto's, de rest is een gok in dezelfde stijl. */
type Rond = [number, 0 | 1, number];
const dicht = (len: number, a: number, b: number, stap = 2.45): Rond[] => { const n = Math.round(((b - a) * len) / stap); return Array.from({ length: n + 1 }, (_, i): Rond[] => { const t = a + ((b - a) * i) / n; return [[t, 1, 1.35], [t, 0, 1.35]]; }).flat(); };
const los = (hoog: number[], laag: number[]): Rond[] => [...hoog.map((t): Rond => [t, 1, 1.7]), ...laag.map((t): Rond => [t, 0, 1.7])];
export function ronden(i: number, len: number): Rond[] {
  if (i === 0) return [...los([0.045, 0.12, 0.17, 0.28, 0.35, 0.44], [0.045, 0.17, 0.21]), ...dicht(len, 0.57, 0.965)];
  if (i === 8) return los([0.045, 0.09, 0.14, 0.23, 0.76, 0.82, 0.875, 0.96], [0.045, 0.14, 0.22, 0.83, 0.87, 0.97]);
  if (i === 7) return dicht(len, 0.06, 0.94, 4.6).filter((_, j) => j % 7 !== 3 && j % 11 !== 6);
  if (i === 1) return [...dicht(len, 0.04, 0.3), ...los([0.42, 0.47, 0.58, 0.72, 0.9], [0.5, 0.63, 0.77, 0.94])];
  if (i === 6) return [...los([0.05, 0.12, 0.3, 0.36, 0.52], [0.08, 0.33, 0.47]), ...dicht(len, 0.66, 0.96)];
  return len < 30 ? dicht(len, 0.15, 0.85, 4) : [...los([0.08, 0.15, 0.36], [0.11, 0.3]), ...dicht(len, 0.52, 0.93)];
}

function build(quality: 'low' | 'high'): THREE.Object3D {
  const k = new Kit(quality), r = rng(2006), hi = quality === 'high';
  const lit = (p: number) => (r() < p ? 'window-lit' : 'glass') as 'window-lit' | 'glass';
  /** Vierhoek die naar het punt `naar` kijkt, zodat de volgorde van de hoeken niet uitmaakt. */
  const naar = (mat: Parameters<Kit['quad']>[0], a: P3, b: P3, c: P3, d: P3, to: P3, col?: number) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = n[0] * (to[0] - a[0]) + n[1] * (to[1] - a[1]) + n[2] * (to[2] - a[2]);
    if (s > 0) k.quad(mat, a, b, c, d, col); else k.quad(mat, d, c, b, a, col); };
  const IN: P3 = [0, 60, 0];

  // ---------- gevel: betonplaten met ronde ramen, op kolommen, met een glazen onderlaag die terugligt ----------
  sides(k, l2(GEVEL), 0, (len, i) => {
    // eigen ronde gaten met 14 hoeken; die van de bouwdoos hebben er 21 en dat telt op bij zoveel ramen
    const gaten = ronden(i, len).map(([t, hoog, d]) => Array.from({ length: 14 }, (_, j): P2 => { const a = (j / 14) * Math.PI * 2; return [(t - 0.5) * len + Math.cos(a) * d / 2, (hoog ? 11.25 : 7.95) + Math.sin(a) * d / 2]; }));
    k.face('brick', [[-len / 2, CEIL], [len / 2, CEIL], [len / 2, EAVE], [-len / 2, EAVE]], gaten, 0, BETON);
    for (const g of gaten) { k.face(lit(0.45), g, [], -0.45); g.forEach((p, j) => { const q = g[(j + 1) % 14]; k.quad('brick', [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], -0.45], [p[0], p[1], -0.45], BETON); }); }
    k.box('plain', 0, EAVE, -0.2, len, 0.35, 0.6, 0xc8c6bd, 0.12);
    const m = Math.max(1, Math.round(len / 8)); for (let j = 0; j < m; j++) k.box('plain', -len / 2 + (j + 0.5) * len / m, -0.4, -0.8, 0.75, CEIL + 0.4, 0.75, BETON);
    for (let j = 0; j < m; j++) k.box('window-lit', -len / 2 + (j + 0.5) * len / m, CEIL - 0.08, -3, 2, 0.05, 0.6); // lampen onder de overstek
  });
  sides(k, l2(GLAS), 0, (len, i) => {
    const gat = POORT[i] ?? 0, pane = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 2.4)), w = (b - a) / n;
      for (let j = 0; j < n; j++) { const x = a + j * w, m = lit(0.6); k.quad(m, [x, 0, 0], [x + w, 0, 0], [x + w, CEIL, 0], [x, CEIL, 0]); k.quad(m, [x + w, 0, -0.1], [x, 0, -0.1], [x, CEIL, -0.1], [x + w, CEIL, -0.1]); for (const [z, s] of [[0.05, 0.06], [-0.15, -0.06]]) k.quad('plain', [x - s, 0, z], [x + s, 0, z], [x + s, CEIL, z], [x - s, CEIL, z], STAAL); }
      k.box('plain', (a + b) / 2, 0, -0.05, b - a, 0.35, 0.24, STAAL); };
    if (gat) { pane(-len / 2, -gat / 2); pane(gat / 2, len / 2); for (const s of [-1, 1]) k.box('plain', s * gat / 2, 0, -0.05, 0.4, CEIL, 0.4, STAAL); } else pane(-len / 2, len / 2);
  });
  // vloer van de omloop, plafond erboven en het dak van de buitenste rand
  for (const p of strook(GEVEL, OMLOOP)) { const q = l2(p); k.cap('plain', q, FLOOR, 0xa9aaa6); k.cap('plain', q, CEIL, 0x9b9d99, true); }
  sides(k, l2(GEVEL), 0, (len) => k.box('plain', 0, -1.2, -0.1, len, 1.2 + FLOOR, 0.3, DONKER));
  { const g = l2(GEVEL), d = l2(DAK);
    for (const q of [[g[0], g[1], d[1], d[0]], [g[1], g[2], d[2], d[1]], [g[2], g[3], d[3], d[2]], [g[3], g[4], g[5], d[4], d[3]], [g[5], g[6], d[5], d[4]], [g[6], g[7], d[6], d[5]], [g[7], g[8], d[7], d[6]], [g[8], g[0], d[0], d[7]]]) k.cap('snow', q, EAVE + 0.1); }
  // ---------- het dak: een witte ring die naar het veld toe oploopt ----------
  k.loft('snow', [{ y: EAVE + 0.1, pts: l2(DAK) }, { y: EAVE + 0.6, pts: l2(DAK) }, { y: 18.3, pts: l2(OPEN) }]);
  l2(OPEN).forEach((p, i, a) => { const q = a[(i + 1) % a.length], M = l2(DAK), e = M[i], f = M[(i + 1) % 8];
    naar('plain', [p[0], 17.2, p[1]], [q[0], 17.2, q[1]], [q[0], 18.3, q[1]], [p[0], 18.3, p[1]], [0, 17.7, 0], WIT);
    naar('plain', [e[0], EAVE - 0.6, e[1]], [f[0], EAVE - 0.6, f[1]], [q[0], 17.2, q[1]], [p[0], 17.2, p[1]], [0, -30, 0], 0x5d6864); });
  // Zonnepanelen op het witte dak (plaats van de luchtfoto); schuin, dus de sneeuw is eraf gegleden.
  const dakY = (x: number, z: number) => { const f = (a: number, b: number, v: number) => (v - a) / (b - a); return EAVE + 0.6 + (18.3 - EAVE - 0.6) * Math.min(1, x < 1974 ? f(1895, 1930.5, x) : f(2054.5, 2020.8, x), z < 1181 ? f(1084.5, 1120.4, z) : f(1279, 1247, z)); };
  const paneel = (x0: number, z0: number, x1: number, z1: number) => { const p = (x: number, z: number): P3 => [x - OX, dakY(x, z) + 0.3, z - OZ]; naar('glass', p(x0, z0), p(x1, z0), p(x1, z1), p(x0, z1), IN); };
  for (const [x, n] of [[1896.8, 9], [2040, 9]]) for (let i = 0; i < n; i++) for (const [a, b] of [[1116, 1140], [1147, 1176], [1181, 1204]]) if (r() > 0.08) paneel(x + i * 1.62, a + (i % 3) * 1.2, x + i * 1.62 + 1.05, b);
  for (const [z, a, b] of [[1086.3, 1925, 2025], [1092.4, 1927, 2023], [1098.8, 1932, 2021]]) paneel(a, z, b, z + 1.1);
  { const M = l2(DAK), O = l2(OPEN), W = l2(ring(OMLOOP - 1 + BOVEN * VAK)), SPANT = 0xa4aba8;          // vakwerkspanten onder het dak
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, L = Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]), n = Math.max(1, Math.round(L / (hi ? 8 : 16)));
      const mix = (p: P2, q: P2, f: number): P2 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      for (let t = 0; t < n; t++) { const f = (t + 0.5) / n, w = mix(W[i], W[j], f), o = mix(O[i], O[j], f), m = mix(M[i], M[j], f), D = Math.hypot(o[0] - m[0], o[1] - m[1]);
        const onder = (g: number): P3 => { const p = mix(w, o, g); return [p[0], 13.9 + g * 1.7, p[1]]; }, boven = (g: number): P3 => { const p = mix(w, o, g); return [p[0], EAVE - 0.7 + (17.8 - EAVE) * (Math.hypot(p[0] - m[0], p[1] - m[1]) / D), p[1]]; };
        tube(k, 'plain', [onder(0), onder(1)], 0.1, SPANT);
        tube(k, 'plain', [onder(0), boven(0.2), onder(0.4), boven(0.6), onder(0.8), boven(1)], 0.07, SPANT); }
      const e = Math.max(2, Math.round(L / (hi ? 4 : 9))), rand: P3[] = []; for (let t = 0; t <= e; t++) { const p = mix(O[i], O[j], t / e); rand.push([p[0], t % 2 ? 17.2 : 15.6, p[1]]); }
      tube(k, 'plain', rand, 0.08, SPANT); tube(k, 'plain', [[O[i][0], 15.6, O[i][1]], [O[j][0], 15.6, O[j][1]]], 0.11, SPANT); } }
  // lichtbakken op de dakrand, vier aan elke lange kant
  for (const [x, s] of [[1929, 1], [2022.5, -1]] as const) for (const z of [1145.5, 1162.5, 1202.5, 1217]) k.at(x - OX, 18, z - OZ, s * Math.PI / 2, () => {
    for (const u of [-5, 0, 5]) k.box('metal', u, 0, 0, 0.25, 7, 0.25, 0xb9bec2); for (const v of [3.4, 5.2, 6.9]) k.box('metal', 0, v, 0, 10.2, 0.16, 0.2, 0xb9bec2);
    for (let u = -4.4; u <= 4.5; u += 1.1) k.box('window-lit', u, 5.75, 0.18, 0.75, 0.75, 0.22); });

  // ---------- tribunes: vakken van zo'n acht meter met betonnen trappen ertussen ----------
  const RIJ = ring(0), vakken = RIJ.map((a, i) => { const b = RIJ[(i + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 8)); return { L, n: n > 4 ? n - (n + 1) % 2 : n }; });
  const TINT = [0x25a84c, 0x23a048, 0x28ae50];
  const stoelrij = (a: P2, b: P2, up: number, v0: number, v1: number, kl: number) => { // van a naar b, gezien vanaf het veld van links naar rechts
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = (b[0] - a[0]) / L, rz = (b[1] - a[1]) / L, P = (u: number, y: number, d: number): P3 => [a[0] + rx * u + rz * d, y, a[1] + rz * u - rx * d];
    const donker = kl === WIT ? 0xc9ccc8 : 0x1b7d39, vlakje = (p: P3, q: P3, r2: P3, s: P3, c: number) => { k.tri('roof', p, q, r2, c, [[v0, 0], [v1, 0], [v1, 1]]); k.tri('roof', p, r2, s, c, [[v0, 0], [v1, 1], [v0, 1]]); };
    vlakje(P(0, up + 0.3, 0.3), P(L, up + 0.3, 0.3), P(L, up + 0.24, 0.68), P(0, up + 0.24, 0.68), donker);
    vlakje(P(0, up + 0.22, 0.68), P(L, up + 0.22, 0.68), P(L, up + 0.78, 0.8), P(0, up + 0.78, 0.8), kl);
  };
  const tribune = (d0: number, y0: number, rijen: number, stap: number, letters: boolean) => {
    for (let q = 0; q < rijen; q++) {
      const A = l2(ring(d0 + q * VAK)), B = l2(ring(d0 + (q + 1) * VAK)), y = y0 + q * stap, up = y + stap;
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a = A[i], b = A[j], c = B[j], e = B[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), { L: L0, n } = vakken[i];
        naar(letters && q < 1 ? 'snow' : 'plain', [a[0], up, a[1]], [b[0], up, b[1]], [c[0], up, c[1]], [e[0], up, e[1]], IN, 0xb4b6b1);
        naar('plain', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], up, b[1]], [a[0], up, a[1]], IN, 0x9a9c98);
        // u loopt langs de zijde, 0 in het midden; van b naar a is gezien vanaf het veld van links naar rechts
        const pt = (u: number): P2 => { const f = 0.5 - u / L; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
        const w = L0 / n, tekst = letters ? TEKST[i] : undefined, rijNr = 9 - q, kl = TINT[(q * 7 + i) % 3];
        for (let s = 0; s < n; s++) {
          const u0 = s === 0 ? -L / 2 + 0.5 : -L0 / 2 + s * w + 0.55, u1 = s === n - 1 ? L / 2 - 0.5 : -L0 / 2 + (s + 1) * w - 0.55, runs: [number, number, number][] = [];
          const letter = tekst?.[s - (n - tekst.length) / 2], bits = letter && LETTER[letter][rijNr];
          if (bits) { const px = 1.12, m = -L0 / 2 + (s + 0.5) * w - 2.5 * px; let van = u0;
            for (let x = 0; x < 5; x++) if (bits[x] === '1') { let z = x; while (bits[z + 1] === '1') z++; const p0 = m + x * px, p1 = m + (z + 1) * px; runs.push([van, p0, kl], [p0, p1, WIT]); van = p1; x = z; }
            runs.push([van, u1, kl]); } else runs.push([u0, u1, kl]);
          for (const [p, q2, c2] of runs) if (q2 - p > 0.05) stoelrij(pt(p), pt(q2), up, p, q2, c2);
        } }
    }
  };
  const voet = FIELD + 1.1, ACHTER = OMLOOP - 1 + BOVEN * VAK, TOP = CEIL + 0.9 + BOVEN * 0.45;
  tribune(0, voet, ONDER, (FLOOR - voet) / ONDER, true);
  tribune(OMLOOP - 1, CEIL + 0.9, BOVEN, 0.45, false);
  const wandring = (d: number, y0: number, y1: number, col: number, mat: 'plain' | 'glass' = 'plain') => l2(ring(d)).forEach((a, i, p) => { const b = p[(i + 1) % 8]; naar(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [0, (y0 + y1) / 2, 0], col); });
  wandring(0, FIELD, voet, 0xa3a5a0);                                         // betonnen muurtje voor de eerste rij
  wandring(OMLOOP - 1, CEIL - 0.3, CEIL + 0.3, 0xe6e8e4);                     // rand van de bovenste ring: witte band, daarboven groen
  wandring(OMLOOP - 1, CEIL + 0.3, CEIL + 0.9, GROEN2);
  l2(ring(OMLOOP - 1)).forEach((a, i, p) => { const b = p[(i + 1) % 8], q = l2(ring(OMLOOP)), c = q[(i + 1) % 8], e = q[i]; naar('plain', [a[0], CEIL - 0.3, a[1]], [b[0], CEIL - 0.3, b[1]], [c[0], CEIL, c[1]], [e[0], CEIL, e[1]], [0, -40, 0], 0x9b9d99); });
  // groene achterwand met groepjes smalle ramen
  wandring(ACHTER, TOP, 16.1, 0x1d8541);
  sides(k, l2(ring(ACHTER)), 0, (len) => { const n = Math.max(1, Math.round(len / 7.5)); for (let j = 0; j < n; j++) { const m = Math.floor(r() * 5) + 2, x = -len / 2 + (j + 0.5) * len / n + (r() - 0.5) * 2; if (r() < 0.12) continue; const mat = lit(0.12);
    for (let v = 0; v < m; v++) { const a = x + (v - (m - 1) / 2) * 0.62; k.quad(mat, [a + 0.19, TOP + 0.75, -0.06], [a - 0.19, TOP + 0.75, -0.06], [a - 0.19, TOP + 2.35, -0.06], [a + 0.19, TOP + 2.35, -0.06]); } } });
  // hekjes voor de eerste rij van beide ringen
  for (const [d, y, h] of [[0.08, voet, 0.95], [OMLOOP - 0.95, CEIL + 0.9, 0.75]]) { tube(k, 'metal', l2(ring(d)).map(([x, z]): P3 => [x, y + h, z]), 0.03, 0xc3c8ca, true);
    if (hi) sides(k, l2(ring(d)), y, (len) => { const n = Math.ceil(len / 2.4); for (let j = 0; j < n; j++) { const x = -len / 2 + j * len / n; k.quad('metal', [x + 0.04, 0, 0], [x - 0.04, 0, 0], [x - 0.04, h, 0], [x + 0.04, h, 0], 0xc3c8ca); } }); }
  // borden langs het veld in effen kleuren, zonder reclame
  sides(k, l2(ring(-1.2)), FIELD, (len) => { const n = Math.max(1, Math.round(len / 6)); for (let j = 0; j < n; j++) k.box('plain', -len / 2 + (j + 0.5) * len / n, 0, 0, len / n - 0.05, 0.9, 0.12, [0xe2673a, 0x2c3340, 0xe9ebe8, 0x2b6cae, 0xe2673a, 0xe8c63a, 0x2c3340][Math.floor(r() * 7)]); });
  // twee dug-outs aan de westkant
  for (const z of [MZ - 13, MZ + 13]) k.at(1937.1 - OX, FIELD + 0.1, z - OZ, Math.PI / 2, () => { k.box('plain', 0, 0, 0, 8, 0.12, 1.7, 0xb4b6b1); k.quad('glass', [-4, 0.1, -0.8], [4, 0.1, -0.8], [4, 1.9, -0.8], [-4, 1.9, -0.8]);
    k.box('metal', 0, 1.9, -0.1, 8, 0.08, 1.5, 0xc3c8ca, 0.06); for (const x of [-4, -2, 0, 2, 4]) k.box('metal', x, 0, 0.55, 0.07, 1.9, 0.07, 0xc3c8ca); for (let x = -3.6; x <= 3.7; x += 0.6) { k.box('plain', x, 0.45, -0.3, 0.46, 0.08, 0.45, GROEN); k.box('plain', x, 0.5, -0.55, 0.46, 0.6, 0.07, GROEN); } });
  // hek langs de omloop
  for (const h of [0.45, 0.8, 1.12]) tube(k, 'metal', l2(ring(OMLOOP + 0.25)).map(([x, z]): P3 => [x, FLOOR + h, z]), 0.03, 0xb9bec2, true);
  sides(k, l2(ring(OMLOOP + 0.25)), FLOOR, (len) => { const n = Math.ceil(len / 2.5); for (let j = 0; j <= n; j++) k.box('metal', -len / 2 + j * len / n, 0, 0, 0.06, 1.12, 0.06, 0xb9bec2); });
  sides(k, l2(ring(OMLOOP + 4)), FLOOR, (len) => { const n = Math.max(1, Math.round(len / 9)); for (let j = 0; j < n; j++) { const x = -len / 2 + (j + 0.5) * len / n; k.box('plain', x, 0, 0, 0.6, CEIL - FLOOR, 0.6, BETON); k.box('window-lit', x, CEIL - FLOOR - 0.12, 2, 1.6, 0.08, 0.25); } });
  for (const [x, z] of KIOSK) k.at(x - OX, FLOOR, z - OZ, Math.atan2(OX - x, OZ - z), () => { k.box('plain', 0, 0, 0, 6, 2.9, 2.6, GROEN2); k.box('window-lit', 0, 1.1, 1.28, 5, 1.2, 0.1); k.box('plain', 0, 0.95, 1.5, 5.4, 0.12, 0.6, WIT); });

  // ---------- veld: dankzij de veldverwarming groen midden in de winter ----------
  const f = l2(ring(0)), M = (x: number, z: number): P2 => [x - OX, z - OZ], X0 = 1940, X1 = 2008, Z0 = 1129, Z1 = 1234;
  k.cap('plain', f, FIELD, 0x3d8436); // gras tot aan de borden; de maaibanen liggen er ruim boven, anders schemeren de vlakken door elkaar
  k.loft('plain', [{ y: FIELD - 0.6, pts: f }, { y: FIELD, pts: f }], DONKER, false, true);
  const vlak = (x0: number, z0: number, x1: number, z1: number, y: number, col: number) => { const a = M(x0, z0), b = M(x1, z1); naar('plain', [a[0], y, a[1]], [b[0], y, a[1]], [b[0], y, b[1]], [a[0], y, b[1]], IN, col); };
  for (let i = 0; i < 18; i++) vlak(X0 - 2, Z0 - 2 + i * 109 / 18, X1 + 2, Z0 - 2 + (i + 1) * 109 / 18, FIELD + 0.16, i % 2 ? 0x3f8a37 : 0x4f9e44);
  const L = FIELD + 0.24, lijn = (x0: number, z0: number, x1: number, z1: number) => vlak(Math.min(x0, x1) - 0.06, Math.min(z0, z1) - 0.06, Math.max(x0, x1) + 0.06, Math.max(z0, z1) + 0.06, L, 0xffffff);
  lijn(X0, Z0, X1, Z0); lijn(X0, Z1, X1, Z1); lijn(X0, Z0, X0, Z1); lijn(X1, Z0, X1, Z1); lijn(X0, MZ, X1, MZ);
  for (const [z, s] of [[Z0, 1], [Z1, -1]] as const) {
    for (const [w, d] of [[20.16, 16.5], [9.16, 5.5]]) { lijn(MX - w, z, MX - w, z + s * d); lijn(MX + w, z, MX + w, z + s * d); lijn(MX - w, z + s * d, MX + w, z + s * d); }
    const p = (x: number, y: number, dz = 0): P3 => [MX + x - OX, FIELD + y, z - s * dz - OZ];
    tube(k, 'plain', [p(-3.66, 0), p(-3.66, 2.44), p(3.66, 2.44), p(3.66, 0)], 0.06, 0xffffff); tube(k, 'plain', [p(-3.66, 2.44), p(-3.66, 0, 2)], 0.03, 0xffffff); tube(k, 'plain', [p(3.66, 2.44), p(3.66, 0, 2)], 0.03, 0xffffff);
  }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, b = ((i + 1) / 40) * Math.PI * 2, q = (t: number, R: number): P3 => [MX - OX + Math.cos(t) * R, L, MZ - OZ + Math.sin(t) * R]; naar('plain', q(a, 9.09), q(b, 9.09), q(b, 9.21), q(a, 9.21), IN, 0xffffff); }

  const g = metBeton(k.finish('euroborg')); g.traverse((o) => { if (o instanceof THREE.Mesh && o.name === 'euroborg-roof') { o.material = stoelen(); o.name = 'euroborg-stoelen'; } }); return g;
}

/** Muur als dunne strook, zodat je er niet doorheen loopt. */
const muur = (a: XZ, b: XZ, y0: number, y1: number, dik = 0.3) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * dik / 2, nz = (b[0] - a[0]) / l * dik / 2;
  return { outer: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]] as XZ[], y0: Y + y0, y1: Y + y1 }; };
const om = (p: XZ[]): [XZ, XZ][] => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const op = ([a, b]: [XZ, XZ], t: number): XZ => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * (0.5 + t / l), a[1] + (b[1] - a[1]) * (0.5 + t / l)]; };

export const stadion: Landmark = {
  id: 'euroborg', name: 'Euroborg', replaces: ['0014100010953806'], position: [OX, Y, OZ], rotationY: 0,
  build: ({ quality }) => build(quality),
  // Onder de tribunes weet de hoogtekaart niets; zonder dit ligt er een sneeuwhelling over de onderste rijen.
  level: { outer: inset(GEVEL, 7), y: 1.2 },
  walkable: strook(GEVEL, OMLOOP).map((outer) => ({ outer, y: Y + FLOOR })),
  colliders: [
    ...om(GLAS).flatMap((s, i) => (POORT[i] ? [muur(s[0], op(s, -POORT[i] / 2), -2, CEIL), muur(op(s, POORT[i] / 2), s[1], -2, CEIL)] : [muur(...s, -2, CEIL)])),
    ...om(GEVEL).map((s) => muur(...s, CEIL, EAVE, 0.6)),
    ...om(ring(OMLOOP + 0.25)).map((s) => muur(...s, -7, FLOOR + 3)),
    ...KIOSK.map(([x, z]) => { const a = Math.atan2(OX - x, OZ - z), c = Math.cos(a), s = Math.sin(a); return { outer: ([[-3, -1.4], [3, -1.4], [3, 1.6], [-3, 1.6]] as XZ[]).map(([u, v]): XZ => [x + u * c + v * s, z - u * s + v * c]), y0: Y - 1, y1: Y + 3.2 }; }),
  ],
};
