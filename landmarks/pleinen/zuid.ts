// Zuidzijde van de Grote Markt: de panden die de standaardgevel niet aankan, elk met de hand getekend.
// Snack Hoek (ronde hoek), Werkman (glazen pui in natuursteen) en het bakstenen pand met Søstrene Grene.
import * as THREE from 'three';
import { Builder, rng, V, type Pt, type RGB } from './kit';
import { cornice, lantern } from './facade';
import { chain, glazing, rect, wall, type Face } from './oost';
import type { SignStyle } from './textures';

const sans = (fg: string): SignStyle => ({ bg: null, fg, font: 'sans', neon: true });

/** Rechte gevel tussen twee BAG-hoeken, `off` meter ervoor (voorbij erkers in de 3DBAG-muur). */
function voor(a: [number, number], c: [number, number], g: number, off: number, draw: Face['draw']): Face {
  const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), x = -dz / L * off, z = dx / L * off;
  return { a: [a[0] + x, a[1] + z], b: [c[0] + x, c[1] + z], g, draw };
}

// ---------------------------------------------------------------- Snack Hoek (nr. 34)
const WIT = 0xe9e6dc, ZWART = 0x17191b, KOZIJN = 0x2c3033, ROOD = 0xb32a25;

/** Uithangbord haaks op de gevel: rode kastjes met witte letters, van twee kanten te lezen. */
function hoekBord(b: Builder, u: number): void {
  for (let i = 0; i < 4; i++) {
    const v = 7.85 - i * 0.72;
    b.box('trim', u - 0.07, u + 0.07, v - 0.33, v + 0.33, 0.12, 0.84, ROOD);
    for (const [s, r] of [[1, Math.PI / 2], [-1, -Math.PI / 2]] as const) b.move(u + s * 0.075, v, 0.48, r, () => b.sign('HOEK'[i], 0, 0, 0.56, 0.01, sans('#fff4ea')));
  }
  for (const v of [5.6, 8.1]) b.rod('trim', V(u, v, 0), V(u, v, 0.84), 0.025, ZWART, 4);
}

function hoek(ramen: number, seed: number, bord?: 'links' | 'rechts', automaat = false): Face['draw'] {
  return (b, W) => {
    const r = rng(seed), holes: Pt[][] = [], cel = (W - 0.2) / ramen, rw = Math.min(0.98, cel - 0.2);
    for (let i = 0; i < ramen; i++) {
      const u = 0.1 + cel * (i + 0.5);
      for (const [v0, v1] of [[4.65, 7.55], [8.35, 10.45]]) {
        const h = rect(u - rw / 2, u + rw / 2, v0, v1);
        holes.push(h);
        glazing(b, h, { frame: KOZIJN, lit: 0.6, rails: [v0 + (v1 - v0) * 0.38, v0 + (v1 - v0) * 0.7], revealMat: 'trim', reveal: WIT, depth: 0.16 }, r);
        b.box('trim', u - rw / 2 - 0.08, u + rw / 2 + 0.08, v0 - 0.1, v0, 0, 0.09, WIT);
        b.snow(u - rw / 2 - 0.07, u + rw / 2 + 0.07, v0, 0, 0.09, 0.05);
      }
    }
    // lichte pleisterlaag boven de zwarte pui
    b.poly('trim', rect(0, W, 3.95, 11.05), holes, 0, WIT);
    b.band('trim', rect(0, W, 3.95, 11.05), -0.3, 0, false, WIT);
    b.box('trim', 0, W, -0.8, 3.95, -0.3, -0.02, ZWART);
    // pui: verlicht, met zwarte stijlen
    b.litPane(rect(0.12, W - 0.12, 0.55, 2.85), 0, 10 + Math.floor(r() * 4), 0xffe6b0);
    for (let i = 0; i <= Math.round(W / 1.15); i++) { const u = 0.12 + (W - 0.24) * i / Math.round(W / 1.15); b.box('trim', u - 0.05, u + 0.05, 0, 2.95, 0, 0.07, ZWART); }
    if (automaat) { // de snackmuur
      for (let k = 0; k < 4; k++) for (let u = 0.3; u < W - 0.4; u += 0.34) { b.box('trim', u, u + 0.28, 0.75 + k * 0.4, 1.08 + k * 0.4, 0.01, 0.05, 0x9da2a4); b.box('bulb', u + 0.05, u + 0.23, 0.82 + k * 0.4, 1.0 + k * 0.4, 0.05, 0.056, k % 2 ? 0xffc978 : 0xf0b060); }
      b.box('trim', 0.2, W - 0.2, 2.38, 2.82, 0.03, 0.09, ROOD);
      b.sign('SNACK HOEK', W / 2, 2.6, 0.34, 0.1, sans('#fff4ea'), W - 0.6);
    }
    b.box('trim', 0, W, 2.95, 3.3, 0, 0.62, 0xd9d9d3); b.snow(0, W, 3.3, 0, 0.6, 0.1); // witte luifel
    for (let u = 0.45; u < W; u += 0.9) b.bulb(V(u, 2.9, 0.45), 0.04, 0xffd58a);
    b.moulding('trim', 0, W, [[0, 3.9], [0.12, 3.95], [0.18, 4.14], [0, 4.2]], WIT);
    // kroonlijst op klossen, daarboven een flauw leien dakje
    for (let u = cel > 0 ? 0.1 : 0; u < W; u += cel) b.moulding('trim', u - 0.07, u + 0.07, [[0, 10.55], [0.1, 10.6], [0.34, 11.02], [0, 11.02]], 0x3a3f42);
    cornice(b, 0, W, 11.0, 0.5, WIT, false, 0.45);
    b.moulding('trim', 0, W, [[-0.3, 11.5], [0.12, 11.55], [-1.3, 13.0], [-1.45, 13.0]], 0x3d444b);
    b.snow(0, W, 12.25, -0.75, -0.35, 0.07); b.snow(0, W, 13.0, -1.5, -1.25, 0.1);
    if (bord === 'links') hoekBord(b, 0.3);
    if (bord === 'rechts') hoekBord(b, W - 0.25);
  };
}

/** De ronde hoek: vier vlakken die de BAG-bocht volgen, van oost naar west. */
export const snackHoek: Face[] = chain(
  [[434.33, -142.98], [433.0, -144.15], [429.5, -145.34], [428.19, -145.53], [425.3, -146.21]],
  [7.53, 7.53, 7.53, 7.53],
  [hoek(1, 340, 'links'), hoek(3, 341, undefined, true), hoek(1, 342), hoek(2, 343, 'rechts')]);

// ---------------------------------------------------------------- Werkman (nr. 41)
const KALK = 0xa79e89, KADER = 0x8e8464;

export const werkman: Face[] = [voor([353.77, -134.23], [345.65, -129.56], 6.88, 0.94, (b, W) => {
  const r = rng(410), S = W - 0.9, holes: Pt[][] = []; // rechts een smalle donkere spleet naast Hooghoudt
  const glas = rect(0.6, S - 0.6, 4.35, 10.85);
  holes.push(glas);
  b.litPane(glas, -0.26, 9, 0xffdfae);
  b.band('trim', glas, -0.26, 0, true, KADER);
  const veld = (S - 1.2) / 3;
  for (let i = 0; i <= 3; i++) { const u = 0.6 + veld * i; b.box('trim', u - 0.07, u + 0.07, 4.35, 10.85, -0.2, 0.02, KADER); }
  for (const v of [4.35, 5.3, 7.5, 9.0, 10.85]) b.box('trim', 0.6, S - 0.6, v - 0.04, v + 0.04, -0.2, -0.05, KADER);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) { const u = 0.8 + veld * i + r() * (veld - 0.4), v = 6 + r() * 4.2; b.rod('trim', V(u, v, -0.22), V(u, 10.8, -0.22), 0.006, 0x222222, 3); b.bulb(V(u, v, -0.2), 0.045, 0xffd58a); }
  for (const [t, i, v] of [['DRINKEN', 1, 9.55], ['ETEN', 2, 9.9], ['DANSEN', 0, 7.0], ['WERKEN', 1, 5.55]] as const) b.sign(t, 0.6 + veld * (i + 0.5), v, 0.24, -0.04, sans('#f2efe6'), veld - 0.3);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { // bovenste raampjes
    const u = 0.68 + veld * i + k * (veld - 0.08) / 2, h = rect(u, u + (veld - 0.24) / 2, 11.35, 12.75);
    holes.push(h); glazing(b, h, { frame: KADER, lit: 0.35, cols: 1, revealMat: 'trim', reveal: KALK }, r);
  }
  const pui = rect(0.55, S - 0.55, 0.05, 3.45);
  holes.push(pui);
  b.litPane(pui, -0.28, 12, 0xffe4b4);
  b.band('trim', pui, -0.3, 0, true, KALK);
  for (let i = 0; i <= 6; i++) { const u = 0.6 + (S - 1.2) * i / 6; b.box('trim', u - 0.04, u + 0.04, 0, 3.45, -0.27, -0.2, ZWART); }
  b.box('trim', 0.55, S - 0.55, 2.75, 2.85, -0.27, -0.18, ZWART);
  wall(b, S, 13.5, holes, KALK, KALK);
  b.poly('trim', rect(0, S, 0, 13.5), holes, 0.02, KALK);
  b.box('trim', 0.45, S - 0.45, 3.6, 4.15, 0, 0.14, KALK); b.snow(0.45, S - 0.45, 4.15, 0, 0.14, 0.07);
  b.box('trim', -0.03, S + 0.03, 13.5, 13.8, -0.3, 0.12, KALK); b.snow(0, S, 13.8, -0.3, 0.1, 0.12);
  b.box('trim', S, W, -0.8, 13.0, -0.3, -0.12, 0x23272a);
  for (let v = 4.4; v < 12.4; v += 2.1) b.litPane(rect(S + 0.15, W - 0.15, v, v + 1.6), -0.115, 2 + Math.floor(r() * 5), 0xffe2b8);
})];

// ---------------------------------------------------------------- Søstrene Grene (nr. 43 en 44)
const STEEN = 0x87503f, DONKER = 0x74432f, LIJST = 0xece8dc;

/** Breed raam met vier stijlen en kleine bovenlichten. */
function breed(b: Builder, u: number, w: number, v: number, h: number, r: () => number, holes: Pt[][]): void {
  const hole = rect(u - w / 2, u + w / 2, v, v + h);
  holes.push(hole);
  glazing(b, hole, { frame: LIJST, lit: 0.55, cols: 4, rails: [v + h * 0.66], depth: 0.14 }, r);
  for (let i = 0; i < 8; i++) b.box('trim', u - w / 2 + w * (i + 0.5) / 8 - 0.01, u - w / 2 + w * (i + 0.5) / 8 + 0.01, v + h * 0.66, v + h - 0.05, -0.14, -0.1, LIJST);
  b.box('trim', u - w / 2 - 0.08, u + w / 2 + 0.08, v - 0.11, v, 0, 0.1, LIJST); b.snow(u - w / 2 - 0.07, u + w / 2 + 0.07, v, 0, 0.1, 0.05);
  b.box('brick', u - w / 2 - 0.1, u + w / 2 + 0.1, v + h, v + h + 0.22, -0.02, 0.03, DONKER);
}
/** Gemetselde erker over twee verdiepingen, met drie smalle ramen per laag. */
function erker(b: Builder, u: number, w: number, r: () => number): void {
  for (const v of [5.1, 8.55]) {
    b.box('brick', u - w / 2, u + w / 2, v - 0.55, v + 0.05, 0, 0.55, STEEN);
    b.box('trim', u - w / 2, u + w / 2, v + 0.05, v + 2.0, 0, 0.5, LIJST);
    const n = 3, c = (w - 0.3) / n;
    for (let i = 0; i < n; i++) { const a = u - w / 2 + 0.15 + c * i; b.litPane(rect(a + 0.05, a + c - 0.05, v + 0.15, v + 1.35), 0.503, Math.floor(r() * 8), 0xffe2b8); b.litPane(rect(a + 0.05, a + c - 0.05, v + 1.45, v + 1.9), 0.503, 8 + Math.floor(r() * 8), 0xd8c890); }
    b.box('trim', u - w / 2 - 0.08, u + w / 2 + 0.08, v + 2.0, v + 2.14, 0, 0.6, LIJST); b.snow(u - w / 2 - 0.08, u + w / 2 + 0.08, v + 2.14, 0, 0.6, 0.07);
  }
  b.box('brick', u - w / 2 + 0.1, u + w / 2 - 0.1, 4.25, 4.55, 0, 0.3, DONKER);
}
/** Witte dakrand, pannendak en het brede dakraam erboven. */
function dak(b: Builder, W: number, r: () => number): void {
  b.box('trim', 0, W, 14.55, 14.95, -0.3, 0.5, LIJST); b.box('trim', 0, W, 14.95, 15.05, -0.3, 0.55, 0x4a4f52); b.snow(0, W, 15.05, -0.3, 0.55, 0.12);
  b.moulding('trim', 0, W, [[-0.2, 15.05], [0.15, 15.05], [-1.9, 17.7], [-2.05, 17.7]], 0x8a4636);
  b.box('brick', 0.9, W - 0.9, 15.2, 16.75, -1.4, -0.45, STEEN);
  for (let u = 1.15; u + 1.0 < W - 1.0; u += 1.5) b.litPane(rect(u, u + 1.1, 15.45, 16.5), -0.445, Math.floor(r() * 8), 0xffe2b8);
  b.box('trim', 0.75, W - 0.75, 16.75, 16.95, -1.5, -0.3, LIJST); b.snow(0.75, W - 0.75, 16.95, -1.5, -0.3, 0.12);
}
/** Winkelpui met witte kozijnen en de naam in losse letters. */
function winkel(b: Builder, W: number, r: () => number, holes: Pt[][]): void {
  const n = Math.round(W / 1.7), c = (W - 0.5) / n;
  for (let i = 0; i < n; i++) {
    const h = rect(0.25 + c * i + 0.1, 0.25 + c * (i + 1) - 0.1, 0.35, 3.15);
    holes.push(h); b.litPane(h, -0.22, Math.floor(r() * 16), 0xfff0d8); b.band('trim', h, -0.22, 0.02, true, LIJST);
    b.box('trim', 0.25 + c * i + 0.1, 0.25 + c * (i + 1) - 0.1, 2.5, 2.58, -0.2, -0.14, LIJST);
  }
  b.box('trim', 0.15, W - 0.15, 3.2, 3.5, 0, 0.06, ZWART);
}

function sostrene(deel: 0 | 1): Face['draw'] {
  return (b, W) => {
    const r = rng(430 + deel), holes: Pt[][] = [], mid = deel ? W * 0.57 : W * 0.73, bw = Math.min(2.7, W * 0.42);
    winkel(b, W, r, holes);
    for (const v of [5.15, 8.55, 11.95]) breed(b, mid, bw, v, 1.85, r, holes);
    if (deel === 0) {
      erker(b, W * 0.22, 1.9, r);
      const h = rect(W * 0.22 - 0.7, W * 0.22 + 0.7, 11.95, 13.8); holes.push(h); glazing(b, h, { frame: LIJST, lit: 0.45, rails: [13.15] }, r);
    } else {
      // de gevelsteen: een zandstenen paneel met een figuur in een nis
      const u = 1.0, v = 7.55;
      b.box('trim', u - 0.85, u + 0.85, v, v + 1.15, 0, 0.07, 0xc4b594);
      b.box('trim', u - 0.3, u + 0.3, v + 0.1, v + 1.05, 0.07, 0.09, 0x9d8d6e);
      b.cylinder('trim', u, v + 0.2, v + 0.75, 0.11, 0.16, 0.07, 6, 0xded2b4); b.cylinder('trim', u, v + 0.75, v + 0.92, 0.11, 0.08, 0.08, 8, 0xded2b4);
      for (const s of [-0.6, 0.6]) for (const y of [0.3, 0.8]) b.box('trim', u + s - 0.16, u + s + 0.16, v + y - 0.16, v + y + 0.16, 0.07, 0.1, 0xd6c8a6);
      b.moulding('trim', u - 0.6, u + 0.6, [[0, v + 1.15], [0.1, v + 1.17], [0.06, v + 1.32], [0, v + 1.34]], 0xc4b594);
      for (const s of [W * 0.57 + bw / 2 + 0.45]) b.rod('trim', V(s, 0, 0.1), V(s, 14.5, 0.1), 0.06, 0x5a6064, 6); // regenpijp
    }
    wall(b, W, 14.6, holes, STEEN, 0x5c5750);
    b.box('brick', 0, W, 11.35, 11.55, -0.02, 0.07, DONKER);
    dak(b, W, r);
    if (deel === 0) lantern(b, 0.25, 3.7, 0.4);
  };
}
export const grene: Face[] = [
  voor([338.74, -126.08], [332.98, -122.22], 6.92, 1.0, sostrene(0)),
  voor([332.98, -122.22], [326.7, -119.73], 6.9, 0.98, sostrene(1)),
];

// ---------------------------------------------------------------- Ribhouse Bronco: de kelder onder nr. 36
/** Trapgat voor de gevel, met hek, een verlichte deur onder de stoep en het naambord. */
export function bronco(b: Builder, u0: number): void {
  const u1 = u0 + 2.3, D = 1.5, HEK = 0x15181a;
  for (let i = 0; i < 6; i++) { const g = Math.round(0x6a - i * 17); b.box('trim', u0 + 0.08 + i * 0.3, u0 + 0.38 + i * 0.3, 0.0, 0.03 + (5 - i) * 0.004, 0.06, D - 0.08, (g << 16) | (g << 8) | g); }
  b.litPane(rect(u0 + 0.95, u1 - 0.12, 0.03, 0.98), 0.07, 13, 0xffb45e);
  b.box('trim', u0 + 0.85, u1 - 0.04, 0.98, 1.08, 0, 0.14, 0x3a2414);
  for (const u of [u0 + 1.45, u0 + 1.55]) b.box('trim', u - 0.02, u + 0.02, 0.03, 0.98, 0.07, 0.09, 0x3a2414);
  for (const u of [u0, u1]) for (let w = 0.1; w <= D; w += 0.2) b.box('trim', u - 0.015, u + 0.015, 0, 0.95, w - 0.015, w + 0.015, HEK);
  for (let u = u0 + 0.75; u <= u1; u += 0.17) b.box('trim', u - 0.014, u + 0.014, 0, 0.95, D - 0.015, D + 0.015, HEK);
  for (const u of [u0, u1]) b.box('trim', u - 0.035, u + 0.035, 0.93, 1.0, 0, D + 0.03, HEK);
  b.box('trim', u0 + 0.7, u1, 0.93, 1.0, D - 0.03, D + 0.03, HEK);
  b.box('trim', u0 + 0.72, u1 + 0.02, 0.42, 0.88, D + 0.02, D + 0.07, 0x2a130c);
  b.sign('BRONCO', (u0 + u1) / 2 + 0.36, 0.72, 0.24, D + 0.085, sans('#ffb23a'), 1.45);
  b.sign('RIBHOUSE', (u0 + u1) / 2 + 0.36, 0.52, 0.14, D + 0.085, sans('#f4e6cc'), 1.45);
}

// ---------------------------------------------------------------- terrassen met hun grote parasols en zitmuren
/** Vierkante terrasparasol met de naam op de rand; de voorkant wijst naar +z. */
export function zonnescherm(b: Builder, naam: string, kleur: RGB = 0xcbbfa4): void {
  const S = 2.0, H = 2.5, P = [[-S, H, S], [S, H, S], [S, H, -S], [-S, H, -S]] as const;
  b.rod('trim', V(0, 0, 0), V(0, 3.25, 0), 0.045, 0x2a2d30, 6);
  b.box('trim', -0.3, 0.3, 0, 0.07, -0.3, 0.3, 0x2a2d30);
  const top = V(0, 3.3, 0), g = new THREE.BufferGeometry(), pts: number[] = [];
  for (let i = 0; i < 4; i++) { const a = V(...P[i]), c = V(...P[(i + 1) % 4]); pts.push(a.x, a.y, a.z, c.x, c.y, c.z, top.x, top.y, top.z, c.x, c.y, c.z, a.x, a.y, a.z, top.x, top.y - 0.03, top.z); b.rod('trim', a, top, 0.02, 0x8a806c, 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); b.add('trim', g, kleur);
  b.box('trim', -S, S, H - 0.24, H, S - 0.02, S, kleur); b.box('trim', -S, S, H - 0.24, H, -S, -S + 0.02, kleur);
  for (const s of [-S, S - 0.02]) b.box('trim', s, s + 0.02, H - 0.24, H, -S, S, kleur);
  b.sign(naam, 0, H - 0.12, 0.19, S + 0.012, { bg: null, fg: '#2a2119', font: 'sans' }, S * 1.8);
  b.box('snow', -0.5, 0.5, 3.12, 3.2, -0.5, 0.5);
  for (const x of [-1.2, 1.2]) b.bulb(V(x, H - 0.05, 0), 0.07, 0xff9a4a);
}
/** De lange zitmuur van natuursteen met houten zitting, langs de rand van de terrassen. */
export function zitmuur(b: Builder, len: number): void {
  b.box('trim', -len / 2, len / 2, -0.1, 0.85, -0.28, 0.05, 0xb3a893);
  for (let u = -len / 2 + 1.1; u < len / 2; u += 1.1) b.box('trim', u - 0.008, u + 0.008, 0, 0.85, 0.05, 0.056, 0x857b69);
  b.box('trim', -len / 2, len / 2, -0.1, 0.34, 0.05, 0.5, 0x8d8372);
  b.box('trim', -len / 2, len / 2, 0.34, 0.45, 0.05, 0.55, 0x7a5232);
  b.snow(-len / 2, len / 2, 0.85, -0.28, 0.05, 0.09); b.snow(-len / 2, len / 2, 0.45, 0.2, 0.55, 0.06);
}
