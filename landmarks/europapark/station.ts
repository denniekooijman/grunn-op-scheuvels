// Station Groningen Europapark: drie perrons op een dijkje, een onderdoorgang tussen muren van gestapeld leisteen, en drie vlakke daken op schuine poten.
// Perrons, daken, trappen, liften en keermuren uit de BGT, hoogten uit AHN, vorm naar foto's op Wikimedia Commons. Trein en meubilair zijn verzonnen.
import * as THREE from 'three';
import { Kit, rng, type P2, type P3 } from '../centrum/kit';
import { clock, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';

type XZ = [number, number];
// s loopt langs het spoor (naar het zuidoosten), k dwars erop (min = de kant van het plein, plus = de kant van Helpman).
const O: XZ = [1560, 1345], HOEK = 38.158 * (Math.PI / 180), U: XZ = [Math.cos(HOEK), Math.sin(HOEK)], N: XZ = [-U[1], U[0]];
const punt = (s: number, k: number): XZ => [O[0] + U[0] * s + N[0] * k, O[1] + U[1] * s + N[1] * k];
const vak = (s0: number, s1: number, k0: number, k1: number): XZ[] => [punt(s0, k1), punt(s1, k1), punt(s1, k0), punt(s0, k0)];
const PERRON = 3.5, BED = 2.52, VLOER = -1.75, ONDER = 1.35, T0 = 14.6, T1 = 30.6, EIND = 121.4;
const LEI = 0x4d5256, BETON = 0xb9b6ad, GRIJS = 0x8d9091, TEGEL = 0x9b9c99, BLAUW = 0x17407f, HEK = 0x7d8488;
/** Perrons: s0, s1, k0, k1. Het middelste heeft een trapgat. */
const NOORD = [-111, EIND, -22.5, -17.9], MIDDEN = [-150, EIND, -10.4, 0], ZUID = [-104, EIND, 7.2, 11.9], GAT = [5.1, T0, -7.1, -3.5];
const SPOOR = [-16, -12, 1.7, 5.65];
/** Trappen omlaag: van s0 (perron) naar s1 (onderdoorgang), tussen k0 en k1. De liften staan ernaast, met een bordes ervoor. */
const TRAP = [[5.1, 15.6, -7.1, -3.5], [6.4, 16.9, 15.2, 17.6], [40.4, 29.9, -28.4, -25.75]], TREDEN = 15;
const BORDES = [[6.4, 11.1, 11.9, 15.2], [34.4, 40.4, -25.75, -22.5]];
const DAK = [[23.3, 71.4, -30.6, -18, -22.6], [-12.7, 48.7, -10.4, -0.2, -5.3], [-26.3, 22, 7.3, 20, 11.9]];
const LIFT = [[30.7, 34.2, -6.8, -4.1], [30.6, 34.4, -25.6, -22.7], [11.1, 14.7, 12.4, 15]];
/** Keermuren van leisteen langs de paden: punten (s, k), hoogte van de bovenkant, en de grond ervoor. */
const MUUR: { p: P2[]; top: number; voet: number }[] = [
  { p: [[-20.2, -27.6], [4.1, -27.4], [8.2, -26.3], [11, -24.6], [13.2, -22.6]], top: 0.95, voet: -1.8 }, { p: [[-52, -25], [5.6, -25.1], [10.2, -24], [12.9, -22.6]], top: 2.3, voet: 0.6 },
  { p: [[36.3, -29.2], [38, -30.4], [40.3, -37.3], [40.5, -46.2], [37.1, -56], [38.2, -62.9], [45, -63.2]], top: 3.7, voet: -1.8 }, { p: [[31.8, 12.2], [36, 16.6], [43, 20.8], [86.6, 26]], top: 1.0, voet: -1.8 },
  { p: [[32.6, 12.2], [36.4, 15], [64.6, 20], [99, 26]], top: 2.4, voet: 0.7 }, { p: [[17.2, 18.4], [15.1, 19.7], [12.6, 28], [9.9, 34]], top: 3.3, voet: -1.8 },
];
const TREIN = [-96, 25.5, 3, -12]; // begin, lengte per bak, aantal bakken, k

const trede = (t: number[], i: number): XZ[] => { const d = (t[1] - t[0]) / TREDEN, a = t[0] + i * d, b = a + d; return vak(Math.min(a, b), Math.max(a, b), t[2], t[3]); };
const hoogte = (i: number) => PERRON - ((i + 1) * (PERRON - VLOER)) / TREDEN;
const poten = DAK.flatMap(([s0, s1, , , m]) => Array.from({ length: Math.round((s1 - s0) / 9.5) }, (_, i, a: unknown[] = Array(Math.round((s1 - s0) / 9.5))) => [s0 + ((i + 0.5) * (s1 - s0)) / a.length, m] as P2))
  .filter(([s, m]) => !(m === -5.3 && s > 1 && s < 16) && !(m === 11.9 && s > 5 && s < 18) && !(m === -22.6 && s > 28 && s < 41));

function naambord(tekst: string): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#17407f'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#ffffff'; x.font = 'bold 82px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText(tekst, 34, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g: THREE.BufferGeometry[] = [];
  const borden: [number, number, number, number, number][] = [[-70, -20.6, 6.2, 5.2, 0], [92, -20.6, 6.2, 5.2, 0], [-60, -5.2, 6.2, 5.2, 0], [84, -5.2, 6.2, 5.2, 0], [-70, 10, 6.2, 5.2, 0], [92, 10, 6.2, 5.2, 0], [22.6, -22.72, 1.95, 7.6, 0], [23.4, 12.22, 1.95, 7.6, 0]];
  for (const [s, k, y, b] of borden) for (const om of Math.abs(y - 1.95) < 0.01 ? [k < 0 ? 1 : 0] : [0, 1]) { const p = new THREE.PlaneGeometry(b, b / 8); p.rotateY(om ? Math.PI : 0); p.translate(s, y, k + (om ? -0.06 : 0.06)); g.push(p); }
  const uit = g[0].clone(), los = g.map((q) => q.toNonIndexed()), n = los.reduce((a, q) => a + q.attributes.position.count, 0); uit.setIndex(null);
  for (const [naam, m] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { const v = new Float32Array(n * m); let o = 0; for (const q of los) { v.set(q.attributes[naam].array as Float32Array, o); o += q.attributes[naam].count * m; } uit.setAttribute(naam, new THREE.BufferAttribute(v, m)); }
  return new THREE.Mesh(uit, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
}

export const station: Landmark = {
  id: 'station-europapark', name: 'Station Groningen Europapark', replaces: [], position: [O[0], 0, O[1]], rotationY: 0,
  level: { outer: vak(11.6, 33, -27, 17), y: VLOER },
  walkable: [
    { outer: vak(NOORD[0], NOORD[1], NOORD[2], NOORD[3]), y: PERRON }, { outer: vak(ZUID[0], ZUID[1], ZUID[2], ZUID[3]), y: PERRON },
    { outer: vak(MIDDEN[0], GAT[0], MIDDEN[2], MIDDEN[3]), y: PERRON }, { outer: vak(GAT[1], MIDDEN[1], MIDDEN[2], MIDDEN[3]), y: PERRON }, { outer: vak(GAT[0], GAT[1], MIDDEN[2], GAT[2]), y: PERRON }, { outer: vak(GAT[0], GAT[1], GAT[3], MIDDEN[3]), y: PERRON },
    { outer: vak(-3, 48, -17.9, -10.4), y: BED }, { outer: vak(-3, 48, 0, 7.2), y: BED },
    // Een richel langs de perronrand: wie op het spoor belandt, klimt er zo weer op.
    ...[[-17.9, -17.5], [-10.8, -10.4], [0, 0.4], [6.8, 7.2]].map(([a, b]) => ({ outer: vak(-104, EIND, a, b), y: 3.02 })),
    { outer: vak(-3, 6.4, 11.9, 17.6), y: PERRON }, { outer: vak(40.4, 60, -30, -22.5), y: PERRON }, ...BORDES.map(([a, b, c, d]) => ({ outer: vak(a, b, c, d), y: PERRON })), ...TRAP.flatMap((t) => Array.from({ length: TREDEN }, (_, i) => ({ outer: trede(t, i), y: hoogte(i) }))),
  ],
  colliders: [
    ...[[T0 - 2, T0, -22.6, GAT[2]], [T0 - 2, T0, GAT[3], 12], [T1, T1 + 2, -22.6, 12]].map(([a, b, c, d]) => ({ outer: vak(a, b, c, d), y0: -3, y1: 2.4 })),
    // Borstweringen om de trapgaten; de trap zelf ligt ertussen.
    ...[[GAT[0], GAT[1] + 1, GAT[2] - 0.2, GAT[2]], [GAT[0], GAT[1] + 1, GAT[3], GAT[3] + 0.2], [6.4, 16.9, 17.6, 17.85], [6.4, 16.9, 14.95, 15.2], [29.9, 40.4, -28.65, -28.4], [29.9, 40.4, -25.75, -25.5]].map(([a, b, c, d]) => ({ outer: vak(a, b, c, d), y0: -1.7, y1: 4.55 })),
    { outer: vak(GAT[1] + 0.9, GAT[1] + 1.1, GAT[2], GAT[3]), y0: 2.6, y1: 4.55 }, ...LIFT.map(([a, b, c, d]) => ({ outer: vak(a, b, c, d), y0: -2, y1: 7.5 })),
    ...poten.map(([s, m]) => ({ outer: vak(s - 0.3, s + 0.3, m - 0.3, m + 0.3), y0: PERRON, y1: 7 })), { outer: vak(TREIN[0], TREIN[0] + TREIN[1] * TREIN[2], TREIN[3] - 1.4, TREIN[3] + 1.4), y0: BED, y1: 6.4 },
    ...MUUR.flatMap(({ p, top, voet }) => p.slice(1).map((b, i) => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v: P2 = [(-(b[1] - a[1]) / l) * 0.3, ((b[0] - a[0]) / l) * 0.3]; return { outer: [punt(a[0] + v[0], a[1] + v[1]), punt(b[0] + v[0], b[1] + v[1]), punt(b[0] - v[0], b[1] - v[1]), punt(a[0] - v[0], a[1] - v[1])], y0: voet - 1, y1: top }; })),
  ],
  build({ quality }) {
    const k = new Kit(quality), r = rng(2012);
    k.at(0, 0, 0, -HOEK, () => {
      const doos = (m: Parameters<Kit['box']>[0], s0: number, s1: number, k0: number, k1: number, y0: number, y1: number, kleur?: number, sneeuw = 0) => k.box(m, (s0 + s1) / 2, y0, (k0 + k1) / 2, s1 - s0, y1 - y0, k1 - k0, kleur, sneeuw);
      const vlak = (m: Parameters<Kit['quad']>[0], s0: number, s1: number, k0: number, k1: number, y: number, kleur?: number) => k.quad(m, [s0, y, k1], [s1, y, k1], [s1, y, k0], [s0, y, k0], kleur);
      // ---- perrons: betonnen rand, tegels en een geveegde looproute door de sneeuw ----
      const perron = (s0: number, s1: number, k0: number, k1: number) => { doos('plain', s0, s1, k0, k1, 1.3, PERRON - 0.02, BETON); vlak('snow', s0 + 0.3, s1 - 0.3, k0 + 0.9, k1 - 0.9, PERRON); vlak('plain', s0, s1, k0 + 0.55, k0 + 0.68, PERRON - 0.01, 0xf2f2ee); vlak('plain', s0, s1, k1 - 0.68, k1 - 0.55, PERRON - 0.01, 0xf2f2ee); };
      perron(NOORD[0], NOORD[1], NOORD[2], NOORD[3]); perron(ZUID[0], ZUID[1], ZUID[2], ZUID[3]); perron(MIDDEN[0], GAT[0], MIDDEN[2], MIDDEN[3]); perron(GAT[1] + 1, MIDDEN[1], MIDDEN[2], MIDDEN[3]); perron(GAT[0], GAT[1] + 1, MIDDEN[2], GAT[2]); perron(GAT[0], GAT[1] + 1, GAT[3], MIDDEN[3]);
      for (const [a, b, c, d] of [...BORDES, [-3, 6.4, 11.9, 17.6], [40.4, 48, -28.7, -22.5]]) { doos('plain', a, b, c, d, VLOER - 1, PERRON - 0.02, BETON); vlak('snow', a, b, c, d, PERRON); }
      for (const [s0, s1, , , m] of DAK) vlak('plain', s0 + 2, s1 - 2, Math.max(m - 3, m < -20 ? -21.6 : m < 0 ? -9.4 : 8.1), m < -20 ? -18.8 : m < 0 ? (s0 < 0 ? -7.4 : -1) : 11, PERRON + 0.012, TEGEL);
      // ---- spoor ----
      for (const [a, b] of [[-17.9, -10.4], [0, 7.2]]) { vlak('snow', -170, T0, a, b, BED); vlak('snow', T1, 150, a, b, BED); vlak('snow', T0, T1, a, b, BED); }
      for (const m of SPOOR) { for (const d of [-0.75, 0.75]) doos('metal', -170, 150, m + d - 0.035, m + d + 0.035, BED + 0.02, BED + 0.17, 0x6b5a4e); for (let s = -168; s < 150; s += 1.8) doos('plain', s, s + 0.28, m - 1.25, m + 1.25, BED - 0.05, BED + 0.06, 0xa6a39b); }
      // ---- onderdoorgang: dek met liggers, wanden en vloer ----
      doos('plain', T0 - 0.6, T1 + 0.6, -22.6, 12.1, ONDER, 1.95, BETON);
      for (const m of [-17.9, -10.4, 0, 7.2]) doos('plain', T0, T1, m - 0.4, m + 0.4, ONDER - 0.35, 2.4, 0xa9a69d);
      for (const m of [-22.65, 12.15]) { doos('plain', T0 - 1.2, T1 + 1.2, m - 0.2, m + 0.2, ONDER - 0.1, PERRON + 0.1, 0xc6c3ba, 0.05); }
      vlak('plain', T0, T1, -30, 20, VLOER + 0.04, 0x8b7d70); for (let m = -26; m < 18; m += 4) doos('plain', T0, T1, m, m + 0.25, VLOER - 0.2, VLOER + 0.05, 0x5f5a55);
      const wand = (a: P3, b: P3, y0: number, y1: number, kleur = LEI) => { k.quad('stone', [a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], kleur); };
      wand([T0, 0, 12], [T0, 0, GAT[3]], -2.2, ONDER); wand([T0, 0, GAT[2]], [T0, 0, -22.6], -2.2, ONDER); wand([T1, 0, -22.6], [T1, 0, 12], -2.2, ONDER);
      for (let m = -19; m < 12; m += 6) { k.box('window-lit', T0 + 0.05, 0.6, m, 0.08, 0.16, 2.6); k.box('window-lit', T1 - 0.05, 0.6, m, 0.08, 0.16, 2.6); k.lathe('plain', 22.6, m, [[0.42, -2], [0.42, ONDER]], 12, 0xd8d5cc); }
      // Vleugels van leisteen naast de openingen.
      doos('stone', T0 - 4, T0, -23.1, -22.55, -2.2, PERRON - 0.1, LEI, 0.08); doos('stone', T1, 31.2, -23.1, -22.55, -2.2, PERRON - 0.1, LEI); doos('stone', T1, T1 + 3, 12.05, 12.6, -2.2, PERRON - 0.1, LEI, 0.08);
      // ---- trappen met leuningen ----
      TRAP.forEach(([a, b, k0, k1], n) => {
        const d = (b - a) / TREDEN, h = (PERRON - VLOER) / TREDEN;
        for (let i = 0; i < TREDEN * 2; i++) { const s = a + (i * d) / 2, y = PERRON - ((i + 1) * h) / 2; doos('plain', Math.min(s, s + d / 2), Math.max(s, s + d / 2), k0, k1, y - 0.5, y, i % 2 ? 0xa9a69d : 0xb4b1a8); if (n) vlak('snow', Math.min(s, s + d / 2), Math.max(s, s + d / 2), k0 + 0.1, k0 + 0.8, y + 0.02); }
        for (const z of n ? [k0 + 0.12, (k0 + k1) / 2, k1 - 0.12] : [k0 + 0.12, k1 - 0.12]) for (const e of [0.55, 0.95]) tube(k, 'metal', [[a, PERRON + e, z], [b, VLOER + e, z]], 0.03, 0xc3c8ca);
        if (!n) for (const [z, o] of [[k0, 1], [k1, -1]] as P2[]) { doos('plain', a, b + 0.1, z - 0.1 * (o + 1), z + 0.1 * (1 - o), 1.9, PERRON + 1.02, 0xc9c6bd, 0.04); k.quad('plain', ...((o > 0 ? [[a, -2, z], [T0, -2, z], [T0, 2, z], [a, 2, z]] : [[T0, -2, z], [a, -2, z], [a, 2, z], [T0, 2, z]]) as [P3, P3, P3, P3]), 0xb7b4ab); }
        else for (const z of [k0 - 0.13, k1 + 0.13]) for (let i = 0; i < TREDEN; i += 1) { const s = a + i * d, y = PERRON - i * h; doos('stone', Math.min(s, s + d), Math.max(s, s + d), z - 0.13, z + 0.13, VLOER - 1, y + 0.35, LEI); }
      });
      doos('plain', GAT[1] + 0.95, GAT[1] + 1.1, GAT[2], GAT[3], 1.95, PERRON + 1.02, 0xc9c6bd, 0.04);
      // ---- daken: dun aan de rand, dik in het midden, met een strook glas en schuine poten ----
      for (const [s0, s1, k0, k1, m] of DAK) {
        const c = (k0 + k1) / 2, top = 7.86, rand = 7.55, buik = 6.95, a: P2[] = [[s0, k1], [s1, k1], [s1, k0], [s0, k0]], b: P2[] = [[s0 + 2.5, c + 1.6], [s1 - 2.5, c + 1.6], [s1 - 2.5, c - 1.6], [s0 + 2.5, c - 1.6]];
        k.loft('metal', [{ y: rand, pts: a }, { y: top, pts: a }], 0x53585b); k.cap('snow', a, top); k.loft('plain', [{ y: buik, pts: b }, { y: rand, pts: a }], 0xc4c3bd); k.cap('plain', b, buik, 0xb3b2ac, true);
        for (let s = s0 + 5; s < s1 - 4; s += 3.1) { doos('metal', s, s + 2.7, c - 0.8, c + 0.8, top, top + 0.16, GRIJS); vlak('glass', s + 0.12, s + 2.58, c - 0.68, c + 0.68, top + 0.165); k.quad('window-lit', [s + 0.3, buik - 0.01, c - 0.12], [s + 2.4, buik - 0.01, c - 0.12], [s + 2.4, buik - 0.01, c + 0.12], [s + 0.3, buik - 0.01, c + 0.12]); }
        for (const [s] of poten.filter((p) => p[1] === m)) for (const e of [-1, 1]) { const w = 0.24, q = (x: number, y: number, z: number): P2[] => [[x - w, z + w], [x + w, z + w], [x + w, z - w], [x - w, z - w]].map(([i, j]) => [i, j + y * 0] as P2); k.loft('plain', [{ y: PERRON, pts: q(s + e * 0.2, 0, m) }, { y: buik + 0.35, pts: q(s + e * 1.5, 0, m + (c - m) * 0.55) }], 0x8f8d86); }
      }
      // ---- liften: glazen schachten met een betonnen achterkant ----
      for (const [s0, s1, k0, k1] of LIFT) { for (const s of [s0, s1]) for (const z of [k0, k1]) doos('metal', s - 0.08, s + 0.08, z - 0.08, z + 0.08, VLOER, 6.95, 0x5b6164); k.loft('glass', [{ y: VLOER, pts: [[s0, k1], [s1, k1], [s1, k0], [s0, k0]] }, { y: 6.9, pts: [[s0, k1], [s1, k1], [s1, k0], [s0, k0]] }]); for (const y of [0.9, PERRON - 0.1, 5.9]) doos('metal', s0 - 0.06, s1 + 0.06, k0 - 0.06, k1 + 0.06, y, y + 0.14, 0x5b6164); }
      // ---- keermuren van gestapeld leisteen, met sneeuw en wat groen erop ----
      for (const { p, top, voet } of MUUR) for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
          k.box('stone', l / 2, voet - 1, 0, l + 0.3, top - voet + 1, 0.55, LEI, 0.14); for (let y = voet; y < top; y += 0.42) k.box('stone', l / 2, y, 0, l + 0.3, 0.05, 0.62, 0x33383b);
          for (let x = 1; x < l; x += 1.7 + r() * 2.6) k.box('plain', x, top, 0, 0.5 + r() * 0.5, 0.22 + r() * 0.3, 0.4, r() < 0.3 ? 0x6e4a35 : 0x4b5a3c, 0.06); });
      }
      // ---- hekken langs de buitenkant ----
      const hek = (s0: number, s1: number, z: number) => { doos('metal', s0, s1, z - 0.03, z + 0.03, PERRON + 1.02, PERRON + 1.1, HEK); for (let s = s0; s <= s1; s += quality === 'high' ? 0.32 : 0.8) doos('metal', s - 0.012, s + 0.012, z - 0.012, z + 0.012, PERRON, PERRON + 1.04, HEK); };
      hek(NOORD[0], 28, -22.4); hek(71.4, EIND, -22.4); hek(-104, -26.5, 11.8); hek(18, EIND, 11.8);
      // ---- banken, klokken, kaartpalen ----
      for (const [s, z] of [[-45, -21.3], [-25, -21.3], [80, -21.3], [100, -21.3], [-40, -5.2], [-22, -5.2], [38, -5.2], [66, -5.2], [90, -5.2], [-60, 10.8], [-10, 10.8], [40, 10.8], [75, 10.8]]) { for (const d of [-0.18, 0, 0.18]) doos('plain', s - 1.6, s + 1.6, z + d - 0.07, z + d + 0.07, PERRON + 0.44, PERRON + 0.5, 0xb5733f, 0.03); for (const e of [-1.3, 1.3]) doos('metal', s + e - 0.05, s + e + 0.05, z - 0.22, z + 0.22, PERRON, PERRON + 0.44, 0x6d7376); doos('plain', s - 1.6, s + 1.6, z + 0.26, z + 0.32, PERRON + 0.55, PERRON + 0.95, 0xb5733f); }
      for (const [s, z] of [[-6, -20], [60, -20.6], [44, -5.2], [-20, 9.4]]) { doos('plain', s - 0.3, s + 0.3, z - 0.2, z + 0.2, PERRON, PERRON + 1.75, BLAUW, 0.04); doos('window-lit', s - 0.2, s + 0.2, z - 0.215, z + 0.215, PERRON + 1.1, PERRON + 1.5); }
      for (const [s, z] of [[-34, -20.6], [20.5, -34]]) { const g = z < -30 ? VLOER : PERRON; doos('metal', s - 0.05, s + 0.05, z - 0.05, z + 0.05, g, g + 4.1, 0x565c60); k.at(s, 0, z + 0.12, 0, () => clock(k, 0, g + 3.7, 0.42, 0x2b3033, 0x111111, 0xf3f3ee)); k.at(s, 0, z - 0.12, Math.PI, () => clock(k, 0, g + 3.7, 0.42, 0x2b3033, 0x111111, 0xf3f3ee)); }
      for (const [s, z, y] of [[-70, -20.6, 0], [92, -20.6, 0], [-60, -5.2, 0], [84, -5.2, 0], [-70, 10, 0], [92, 10, 0]]) for (const e of [-2.2, 2.2]) doos('metal', s + e - 0.05, s + e + 0.05, z - 0.05, z + 0.05, PERRON + y, 6.55, 0x565c60);
      // ---- bovenleiding ----
      for (const s of [-115, -65, -8.5, 56, 111]) { for (const z of [-23.2, 12.6]) doos('metal', s - 0.13, s + 0.13, z - 0.13, z + 0.13, 1.5, 10.2, 0x9aa1a4); for (const y of [9.6, 10.1]) doos('metal', s - 0.07, s + 0.07, -23.2, 12.6, y, y + 0.1, 0x9aa1a4); for (const m of SPOOR) doos('metal', s - 0.03, s + 0.03, m - 0.03, m + 0.03, 8.35, 9.6, 0x9aa1a4); }
      for (const m of SPOOR) for (const y of [8.3, 9.25]) doos('metal', -168, 148, m - 0.012, m + 0.012, y, y + 0.025, 0x3f4548);
      // ---- trein in verzonnen kleuren ----
      const [t0, lang, n, tk] = TREIN; for (let i = 0; i < n; i++) {
        const a = t0 + i * lang + 0.3, b = a + lang - 0.6, h: P2[] = [[-1.42, 0.9], [-1.42, 2.9], [-1.15, 3.6], [1.15, 3.6], [1.42, 2.9], [1.42, 0.9]];
        for (let j = 0; j < h.length; j++) { const p = h[j], q = h[(j + 1) % h.length]; k.quad(j === 2 ? 'snow' : 'plain', [a, BED + p[1], tk + p[0]], [a, BED + q[1], tk + q[0]], [b, BED + q[1], tk + q[0]], [b, BED + p[1], tk + p[0]], 0xe4e7e6); }
        for (const [s, o] of [[a, -1], [b, 1]] as P2[]) { const p = h.map(([z, y]): P3 => [s, BED + y, tk + z]); for (let j = 1; j + 1 < p.length; j++) if (o < 0) k.tri('plain', p[0], p[j + 1], p[j], 0x2f6b57); else k.tri('plain', p[0], p[j], p[j + 1], 0x2f6b57); if ((o < 0 && !i) || (o > 0 && i === n - 1)) { doos('glass', Math.min(s, s + o * 0.03), Math.max(s, s + o * 0.03), tk - 1.05, tk + 1.05, BED + 1.95, BED + 3); for (const e of [-0.95, 0.95]) doos('window-lit', Math.min(s, s + o * 0.05), Math.max(s, s + o * 0.05), tk + e - 0.14, tk + e + 0.14, BED + 1.2, BED + 1.4); } }
        for (const o of [-1, 1]) { const z = tk + o * 1.43; doos('plain', a, b, Math.min(z, z + o * 0.02), Math.max(z, z + o * 0.02), BED + 1, BED + 1.5, 0x2f6b57); for (let s = a + 1; s < b - 2; s += 2.35) { const deur = Math.round((s - a - 1) / 2.35) % 4 === 2; doos(deur ? 'plain' : 'window-lit', s, s + (deur ? 1.4 : 1.9), Math.min(z, z + o * 0.03), Math.max(z, z + o * 0.03), BED + (deur ? 0.95 : 1.75), BED + 2.75, deur ? 0xd9b23c : undefined); if (deur) doos('window-lit', s + 0.2, s + 1.2, Math.min(z, z + o * 0.05), Math.max(z, z + o * 0.05), BED + 1.7, BED + 2.6); } }
        for (const s of [a + 3, a + 5.4, b - 5.4, b - 3]) doos('metal', s - 0.45, s + 0.45, tk - 0.95, tk + 0.95, BED + 0.15, BED + 0.95, 0x24282a);
      }
    });
    const g = k.finish('station-europapark'), bord = naambord('Groningen Europapark'); bord.rotation.y = -HOEK; g.add(bord); return g;
  },
};
