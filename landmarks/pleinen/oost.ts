// De nieuwe oostwand van de Grote Markt, van noord naar zuid: Vindicat (Mutua Fides, 2014),
// The Market Hotel (2020) en Merckt (2021). Elk pand is met de hand nagebouwd: eigen ramen, pijlers,
// bogen, balkons en letters. Maten en hoeken komen uit de BAG, hoogtes uit het AHN.
import * as THREE from 'three';
import { Builder, rng, V, type Pt, type RGB } from './kit';
import { arcTop, ringFrame } from './facade';
import type { SignStyle } from './textures';

/** Eén gevelvlak. In `draw` loopt u van links naar rechts (gezien vanaf straat), v omhoog vanaf de stoep, w naar buiten. */
export interface Face { a: [number, number]; b: [number, number]; g: number; draw: (b: Builder, W: number) => void }

/** Afstand tot de BAG-muur, zodat die altijd achter de schil blijft. */
const OFF = 0.4;
const T = 0.3; // dikte van de schil

/** Schuift een reeks BAG-hoeken naar buiten en laat de vlakken op de hoeken precies op elkaar aansluiten. */
export function chain(points: [number, number][], g: number[], draws: Face['draw'][]): Face[] {
  const normal = (i: number): [number, number] => {
    const dx = points[i + 1][0] - points[i][0], dz = points[i + 1][1] - points[i][1], L = Math.hypot(dx, dz);
    return [-dz / L, dx / L];
  };
  const corner = (i: number): [number, number] => {
    const n0 = normal(Math.max(0, i - 1)), n1 = normal(Math.min(points.length - 2, i));
    const k = OFF / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [points[i][0] + (n0[0] + n1[0]) * k, points[i][1] + (n0[1] + n1[1]) * k];
  };
  return draws.map((draw, i) => ({ a: corner(i), b: corner(i + 1), g: g[i], draw }));
}

export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const arch = (u0: number, u1: number, v0: number, top: number): Pt[] => [[u0, v0], [u1, v0], ...arcTop(u0, u1, top - (u1 - u0) / 2, 'round', 8)];

/** De muur zelf met zijn gaten, plus de zijkanten van de schil en de voet onder de stoep. */
export function wall(b: Builder, W: number, top: number, holes: Pt[][], color: RGB, plinth: RGB): void {
  const outline = rect(0, W, 0, top);
  b.poly('brick', outline, holes, 0, color);
  b.band('brick', outline, -T, 0, false, color);
  b.box('trim', 0, W, -0.8, 0.02, -T, 0.02, plinth);
}

interface Glas {
  depth?: number; frame: RGB; lit?: number; reveal?: RGB; revealMat?: 'brick' | 'trim';
  cols?: number; rails?: number[]; glass?: RGB;
}
/** Dagkant, kozijn, roeden en glas in een gat. */
export function glazing(b: Builder, hole: Pt[], o: Glas, r: () => number, pub = false): void {
  const d = o.depth ?? 0.18;
  const us = hole.map((p) => p[0]), vs = hole.map((p) => p[1]);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const inner = hole.map(([u, v]) => [cu + (u - cu) * (1 - 0.14 / (u1 - u0)), cv + (v - cv) * (1 - 0.14 / (v1 - v0))] as Pt);
  b.band(o.revealMat ?? 'brick', hole, -d, 0, true, o.reveal);
  ringFrame(b, 'trim', hole, inner, -d - 0.02, -d + 0.05, o.frame);
  if (r() < (o.lit ?? 0.45)) b.litPane(inner, -d, pub ? 8 + Math.floor(r() * 8) : Math.floor(r() * 8), [0xfff0d8, 0xffe2b8, 0xffffff][Math.floor(r() * 3)]);
  else b.poly('glass', inner, [], -d, o.glass ?? (r() < 0.3 ? 0x4a5a66 : 0x2a3640));
  const n = o.cols ?? 2, straight = v1 - (hole.length > 4 ? (u1 - u0) / 2 : 0.05);
  for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; b.box('trim', u - 0.025, u + 0.025, v0 + 0.05, straight, -d, -d + 0.05, o.frame); }
  for (const y of o.rails ?? []) b.box('trim', u0 + 0.05, u1 - 0.05, y - 0.03, y + 0.03, -d, -d + 0.05, o.frame);
}

/** Spijlenhek: boven- en onderregel met dunne staven. */
export function railing(b: Builder, u0: number, u1: number, v0: number, v1: number, w: number, color: RGB, step = 0.14): void {
  b.box('trim', u0, u1, v1 - 0.05, v1, w - 0.03, w + 0.03, color);
  b.box('trim', u0, u1, v0, v0 + 0.04, w - 0.02, w + 0.02, color);
  for (let i = 0, n = Math.max(2, Math.round((u1 - u0) / step)); i <= n; i++) {
    const u = u0 + (u1 - u0) * i / n;
    b.box('trim', u - 0.012, u + 0.012, v0, v1, w - 0.012, w + 0.012, color);
  }
}

// ---------------------------------------------------------------- Vindicat (Mutua Fides)
const V_BRICK = 0x998573, V_PIER = 0x8f7b6a, V_STEEN = 0xdcd8cc, V_KOZIJN = 0x8d9086, ZWART = 0x17191b, DONKER = 0x2e302f, EIKEN = 0xc69355;
const Vh = 21.9; // bovenkant borstwering

/** Het zwarte balkon met zonnestralen in het hek. */
function zonBalkon(b: Builder, u0: number, u1: number, v: number): void {
  const D = 1.05;
  b.box('trim', u0, u1, v - 0.28, v, 0, D, ZWART);
  b.snow(u0, u1, v, 0, D - 0.1, 0.09);
  for (let u = u0 + 0.5; u < u1 - 0.3; u += 2.2) b.moulding('trim', u - 0.09, u + 0.09, [[0, v - 0.8], [0.16, v - 0.72], [D - 0.2, v - 0.28], [0, v - 0.28]], ZWART);
  const n = Math.max(1, Math.round((u1 - u0) / 1.6)), pw = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * pw, c = a + pw / 2, R = Math.min(pw / 2 - 0.08, 0.82);
    for (const u of [a, a + pw]) b.box('trim', u - 0.025, u + 0.025, v, v + 1.05, D - 0.06, D - 0.01, ZWART);
    for (let k = 0; k <= 8; k++) { const t = Math.PI * k / 8; b.rod('trim', V(c, v + 0.08, D - 0.035), V(c + Math.cos(t) * R, v + 0.08 + Math.sin(t) * 0.9, D - 0.035), 0.016, ZWART, 3); }
  }
  b.box('trim', u0, u1, v + 1.02, v + 1.08, D - 0.07, D, ZWART);
  b.box('trim', u0, u1, v + 0.04, v + 0.09, D - 0.06, D - 0.01, ZWART);
  for (const u of [u0, u1]) railing(b, u - 0.02, u + 0.02, v, v + 1.05, D - 0.5, ZWART, 1);
  b.snow(u0, u1, v + 1.08, D - 0.07, D, 0.05);
}

/** Stenen band en de bovenste laag met kleine ramen en een glazen hek. */
function vindicatTop(b: Builder, W: number, at: number[], r: () => number): Pt[][] {
  const holes: Pt[][] = [];
  for (let u = 0, i = 0; u < W - 0.01; u += 2.62, i++) b.box('trim', u + 0.015, Math.min(W, u + 2.6), 18.2, 19.3, 0, i % 2 ? 0.14 : 0.16, V_STEEN);
  b.snow(0, W, 19.3, 0, 0.14, 0.07);
  for (const u of at) {
    const h = rect(u - 0.52, u + 0.52, 19.6, 20.75);
    holes.push(h);
    glazing(b, h, { frame: 0xd8d6cc, lit: 0.35, depth: 0.2 }, r);
    b.box('trim', u - 0.62, u + 0.62, 20.8, 20.92, 0, 0.05, V_PIER);
  }
  b.box('trim', 0, W, 20.35, 20.4, 0.16, 0.19, 0xa9b4b8);
  for (let u = 0.1; u < W; u += 1.3) b.box('trim', u - 0.015, u + 0.015, 19.3, 20.38, 0.16, 0.19, 0xa9b4b8);
  b.box('trim', -0.06, W + 0.06, Vh, Vh + 0.16, -T, 0.1, 0x4a4540);
  b.snow(0, W, Vh + 0.16, -T, 0.08, 0.13);
  return holes;
}

/** Hoge glazen deur met bovenlicht onder een stenen latei. */
function vindicatPlint(b: Builder, u: number, w: number, r: () => number): Pt[][] {
  const low = rect(u - w / 2, u + w / 2, 0.1, 3.45), high = rect(u - w / 2, u + w / 2, 3.95, 5.2);
  glazing(b, low, { frame: 0x6f746a, lit: 0.85, depth: 0.25 }, r, true);
  glazing(b, high, { frame: 0x3d423d, lit: 0.45, depth: 0.22, cols: 1 }, r, true);
  b.box('trim', u - w / 2 - 0.2, u + w / 2 + 0.2, 3.5, 3.82, -0.05, 0.11, V_STEEN);
  b.snow(u - w / 2 - 0.2, u + w / 2 + 0.2, 3.82, 0, 0.11, 0.05);
  return [low, high];
}

/** Hoog raam op de eerste verdieping: deur, stenen regel en bovenlicht. */
function vindicatHoog(b: Builder, u: number, w: number, r: () => number): Pt[][] {
  const door = rect(u - w / 2, u + w / 2, 6.4, 9.45), licht = rect(u - w / 2, u + w / 2, 9.9, 11.15);
  glazing(b, door, { frame: 0xd8d6cc, lit: 0.7, rails: [8.7] }, r);
  glazing(b, licht, { frame: DONKER, lit: 0.5 }, r);
  b.box('trim', u - w / 2 - 0.18, u + w / 2 + 0.18, 9.52, 9.82, -0.05, 0.1, V_STEEN);
  b.snow(u - w / 2 - 0.18, u + w / 2 + 0.18, 9.82, 0, 0.1, 0.05);
  return [door, licht];
}

/** Raam in een brede stenen omlijsting. */
function omlijst(b: Builder, u0: number, u1: number, v0: number, v1: number, r: () => number): Pt[] {
  const h = rect(u0 + 0.22, u1 - 0.22, v0 + 0.2, v1 - 0.2);
  glazing(b, h, { frame: 0xe8e4d6, lit: 0.45, cols: 1, depth: 0.14, reveal: V_STEEN, revealMat: 'trim' }, r);
  ringFrame(b, 'trim', rect(u0, u1, v0, v1), h, 0, 0.08, V_STEEN);
  b.snow(u0, u1, v1, 0, 0.08, 0.04);
  return h;
}

function letters(b: Builder, text: string, u: number, v: number, h: number, w: number, fg: string, font: SignStyle['font'], max: number, neon = false): void {
  b.sign(text, u, v, h, w, { bg: null, fg, font, neon }, max);
}

function vindicatWest(b: Builder, W: number): void {
  const r = rng(340), holes: Pt[][] = [];
  const U = (x: number) => (x - 145) / 802 * W; // x in pixels van de voorbeeldfoto
  const vak = [202, 287, 376, 463, 550, 639].map(U);
  vak.forEach((u) => holes.push(...vindicatPlint(b, u, 1.65, r), ...vindicatHoog(b, u, 1.65, r)));
  // stenen voeten tussen de deuren
  for (const x of [161, 244, 331, 419, 506, 595, 682]) b.box('trim', U(x) - 0.52, U(x) + 0.52, 0, 1.3, 0, 0.07, V_STEEN);
  // links drie diepe loggia's met houten luiken
  for (const [x0, x1] of [[187, 217], [272, 302], [358, 390]]) {
    const h = rect(U(x0), U(x1), 12.4, 18.15);
    holes.push(h);
    glazing(b, h, { frame: 0x201c19, lit: 0.2, depth: 0.29, cols: 1, rails: [13.5], glass: 0x1a1613 }, r);
    b.box('trim', U(x0) + 0.05, U(x0) + 0.5, 13.6, 18.1, -0.28, -0.22, 0x8a5a34);
    railing(b, U(x0), U(x1), 12.4, 13.45, -0.05, ZWART);
    b.box('trim', U(x0) - 0.05, U(x1) + 0.05, 12.18, 12.4, 0, 0.09, V_STEEN);
  }
  b.box('trim', U(268), U(296), 12.55, 13.35, 0.0, 0.03, 0x7d1f24); // het vaandel
  letters(b, '✶', U(282), 12.95, 0.65, 0.035, '#f0ead8', 'serif', 0.7);
  // twee smalle hoge ramen
  for (const x of [458, 545]) {
    const h = rect(U(x) - 0.57, U(x) + 0.57, 12.4, 17.95);
    holes.push(h);
    glazing(b, h, { frame: 0xc9c8bd, lit: 0.45, cols: 1, rails: [14.7] }, r);
    b.box('trim', U(x) - 0.7, U(x) + 0.7, 12.18, 12.4, 0, 0.1, V_STEEN);
    b.snow(U(x) - 0.7, U(x) + 0.7, 12.4, 0, 0.1, 0.05);
  }
  // rechts drie kolommen van drie ramen in stenen omlijstingen
  for (const [x0, x1] of [[706, 761], [788, 843], [869, 924]]) for (const [v0, v1] of [[6.4, 11.15], [12.25, 15.15], [15.55, 18.2]]) holes.push(omlijst(b, U(x0), U(x1), v0, v1, r));
  holes.push(...vindicatTop(b, W, [307, 388, 468, 550, 631, 712, 794, 875].map(U), r));
  // penanten tussen de loggia's en ramen steken iets uit
  for (const [x0, x1] of [[145, 185], [219, 270], [304, 356], [392, 438]]) b.box('brick', U(x0), U(x1), 11.6, 18.2, 0, 0.18, V_PIER);
  b.box('brick', 0, 0.6, 1.3, 11.6, 0, 0.1, V_PIER);

  // de poort: stenen vlak met MVTVA FIDES, terugspringende lijsten en eiken deuren
  const p0 = U(697), p1 = U(935), d0 = U(714), d1 = U(912), deur = rect(d0, d1, 0, 3.15);
  holes.push(rect(d0, d1, 0.02, 3.15));
  b.poly('trim', rect(p0, p1, 0, 5.4), [deur], 0.16, V_STEEN);
  b.band('trim', rect(p0, p1, 0, 5.4), 0, 0.16, false, V_STEEN);
  for (let k = 0; k < 3; k++) {
    const g = 0.11 * k;
    ringFrame(b, 'trim', rect(d0 + g, d1 - g, 0, 3.15 - g), rect(d0 + g + 0.11, d1 - g - 0.11, 0, 3.04 - g), -0.26, 0.1 - 0.1 * k, V_STEEN);
  }
  const x0 = d0 + 0.33, x1 = d1 - 0.33;
  for (let i = 0; i < 16; i++) b.box('trim', x0 + (x1 - x0) * i / 16 + 0.008, x0 + (x1 - x0) * (i + 1) / 16 - 0.008, 0.02, 2.82, -0.28, -0.22, i % 3 ? EIKEN : 0xbb8749);
  for (const f of [0.25, 0.5, 0.75]) b.box('trim', x0 + (x1 - x0) * f - 0.025, x0 + (x1 - x0) * f + 0.025, 0.02, 2.82, -0.22, -0.2, 0x6e4a28);
  b.box('trim', x1 - 0.7, x1 - 0.4, 1.3, 1.75, -0.22, -0.19, 0x1c1c1c);
  b.snow(d0, d1, 0, -0.1, 0.25, 0.06);
  letters(b, 'MVTVA FIDES', (p0 + p1) / 2, 4.3, 0.95, 0.175, '#6b675c', 'serif', p1 - p0 - 0.4);

  wall(b, W, Vh, holes, V_BRICK, V_STEEN);
  zonBalkon(b, U(203), U(896), 6.3);
  // vlaggenstokken schuin naar buiten
  for (const [x, du] of [[800, -0.2], [822, 0.9], [844, 2.0]]) b.rod('trim', V(U(x), 8.4, 0.05), V(U(x) + du, 12.8, 2.6), 0.035, 0xd8d8d2, 5);
  // Hooghoudt op het dak, op een stalen rek
  for (let x = 420; x <= 790; x += 61) { b.box('trim', U(x) - 0.04, U(x) + 0.04, Vh, Vh + 2.3, -0.14, -0.08, DONKER); b.rod('trim', V(U(x), Vh + 2.0, -0.11), V(U(x), Vh + 0.1, -0.9), 0.025, DONKER, 4); }
  for (const v of [Vh + 0.55, Vh + 2.0]) b.box('trim', U(405), U(790), v - 0.03, v + 0.03, -0.14, -0.08, DONKER);
  letters(b, 'HOOGHOUDT', (U(437) + U(782)) / 2, 23.25, 2.15, 0.0, '#2fc574', 'sans', U(782) - U(437), true);
  letters(b, 'FAMILIE DISTILLEERDERIJ SINDS 1888', (U(437) + U(740)) / 2, 24.45, 0.62, 0.0, '#e0814c', 'sans', U(740) - U(437), true);
  const c = U(394), y = 22.05, h = 0.75;
  const schild: Pt[] = [[c - h, y + 2.3], [c - h, y + 0.6], [c, y], [c + h, y + 0.6], [c + h, y + 2.3]];
  b.poly('trim', schild, [], -0.02, 0xece6d6); b.poly('trim', schild.map(([a, v]) => [c + (a - c) * 0.82, y + 1.25 + (v - y - 1.25) * 0.84] as Pt), [], 0, 0xb4512c); b.poly('trim', schild, [], -0.08, 0x8a3c22, true);
  b.poly('trim', [[c - h, y + 2.35], [c + h, y + 2.35], [c + h, y + 2.95], [c + 0.45, y + 2.95], [c + 0.45, y + 2.7], [c + 0.15, y + 2.7], [c + 0.15, y + 2.95], [c - 0.15, y + 2.95], [c - 0.15, y + 2.7], [c - 0.45, y + 2.7], [c - 0.45, y + 2.95], [c - h, y + 2.95]], [], 0, 0xb4512c);
  letters(b, 'H', c, y + 1.3, 1.25, 0.02, '#fff2d0', 'serif', 1.2);
  // straatnaambord en camera op de hoek
  b.box('trim', 0.12, 1.12, 5.55, 5.9, 0.1, 0.13, 0x1d4f8c);
  letters(b, 'Grote Markt', 0.62, 5.72, 0.2, 0.135, '#ffffff', 'sans', 0.9);
  b.cylinder('trim', 0.4, 4.9, 5.12, 0.28, 0.13, 0.13, 8, 0xe8e8e4);
}

function vindicatNoord(b: Builder, W: number): void {
  const r = rng(341), holes: Pt[][] = [], n = 11, bay = (W - 0.6) / n;
  for (let i = 0; i < n; i++) {
    const u = 0.3 + bay * (i + 0.5);
    holes.push(...vindicatPlint(b, u, 1.3, r), ...vindicatHoog(b, u, 1.15, r));
    b.box('trim', u - bay / 2, u - 0.65, 0, 1.3, 0, 0.07, V_STEEN);
    for (const [v0, v1] of [[12.4, 14.9], [15.5, 18.1]]) {
      const h = rect(u - 0.45, u + 0.45, v0, v1);
      holes.push(h);
      glazing(b, h, { frame: DONKER, lit: 0.3, cols: 1, depth: 0.28 }, r);
      b.box('trim', u - 0.6, u + 0.6, v0 - 0.22, v0, 0, 0.08, V_STEEN);
    }
  }
  for (let i = 0; i <= n; i++) { const u = Math.min(W - 0.3, Math.max(0.3, 0.3 + bay * i)); b.box('brick', u - 0.3, u + 0.3, 5.4, 18.2, 0, 0.18, V_PIER); }
  holes.push(...vindicatTop(b, W, Array.from({ length: 13 }, (_, i) => 1.4 + i * (W - 2.8) / 12), r));
  wall(b, W, Vh, holes, V_BRICK, V_STEEN);
  zonBalkon(b, W - 0.3 - bay * 4, W - 0.45, 6.3);
}

// ---------------------------------------------------------------- The Market Hotel
const M_BRICK = 0x9c4a34, M_PIER = 0x93432f, M_DONKER = 0x6e3426, M_BOVEN = 0x5d362c, M_KOZIJN = 0xc4c6c0, M_PUI = 0x1f2224, M_METAAL = 0x7d8285, AWNING = 0x1f5140, M_HEK = 0x6a7074;
/** Vensters per verdieping: onder- en bovenkant boven de stoep. */
const M_RIJ: [number, number][] = [[4.45, 6.55], [7.3, 9.5], [10.25, 12.35], [13.1, 15.2], [16, 18.05], [18.8, 21.15]];
/** Hoogte van de borstwering: laag, midden of een van de drie hoge blokken. */
const M_HOOG = { L: 17.2, M: 19.9, T: 23.8 } as const;
const M_ACHTER = 22.4; // de teruggelegde donkere bovenbouw

type Pui = [x0: number, x1: number, soort: 'deur' | 'markies' | 'garage', naam?: string];
interface Hotel {
  seed: number;
  /** Linker- en rechterkant van de gevel op de voorbeeldfoto; alle x-maten hieronder zijn in die pixels. */
  px: [number, number];
  cols: number[]; hoog: string;
  /** Kolommen met grijze balkonbakken en de verdiepingen waarop die zitten. */
  bakken: number[]; bakRijen: number[];
  /** Eerste van twee kolommen die op de eerste verdieping samen een breed raam vormen. */
  breed?: number[];
  pui: Pui[]; letters?: 'links' | 'rechts';
}

function hotelGevel(b: Builder, W: number, o: Hotel): void {
  const r = rng(o.seed), holes: Pt[][] = [], n = o.cols.length;
  const U = (x: number) => (x - o.px[0]) / (o.px[1] - o.px[0]) * W;
  const u = o.cols.map(U);
  const rand = [0, ...u.slice(1).map((x, i) => (x + u[i]) / 2), W]; // grenzen tussen de kolommen
  const top = (i: number) => M_HOOG[o.hoog[i] as keyof typeof M_HOOG];
  const hw = (i: number) => Math.min(0.54, (rand[i + 1] - rand[i]) / 2 - 0.24);
  const venster = (a: number, c: number, v0: number, v1: number, lit: number, depth = 0.2) => {
    const h = rect(a, c, v0, v1);
    glazing(b, h, { frame: M_KOZIJN, lit, depth, cols: c - a > 1.6 ? 4 : 2, rails: [v1 - 0.35] }, r);
    return h;
  };
  const geribd = (a: number, c: number, v0: number, v1: number) => { // metselwerk met staande stenen
    b.box('brick', a, c, v0, v0 + 0.14, 0, 0.1, M_DONKER);
    for (let x = a + 0.06; x < c - 0.08; x += 0.19) b.box('brick', x, x + 0.09, v0 + 0.2, v1 - 0.1, 0, 0.08, M_BRICK);
  };
  const smal: Pt[][] = []; // gaten in de teruggelegde bovenbouw
  for (let i = 0; i < n; i++) {
    const a = u[i] - hw(i), c = u[i] + hw(i), hoog = o.hoog[i];
    const rijen = hoog === 'T' ? 6 : hoog === 'M' ? 5 : 4;
    const breed = o.breed?.includes(i) ? 'eerste' : o.breed?.includes(i - 1) ? 'tweede' : null;
    for (let k = 0; k < rijen; k++) {
      const [v0, v1] = M_RIJ[k], bak = o.bakRijen.includes(k) && o.bakken.includes(i);
      if (k === 0 && breed === 'tweede') continue;
      const x1 = k === 0 && breed === 'eerste' ? u[i + 1] + hw(i + 1) : c;
      holes.push(venster(a, x1, v0, v1, 0.42, bak ? 0.28 : 0.2));
      // uitkragend metselwerk boven elk raam, in drie treden
      for (let s = 0; s < 3; s++) b.box('brick', rand[i] + 0.2, rand[i + 1] - 0.2, v1 + 0.04 + s * 0.13, v1 + 0.17 + s * 0.13, 0, 0.04 + s * 0.04, s % 2 ? M_DONKER : M_PIER);
      if (bak) {
        b.box('trim', a - 0.1, c + 0.1, v0 - 0.3, v0 + 0.12, 0, 0.62, M_METAAL);
        railing(b, a - 0.08, c + 0.08, v0 + 0.12, v0 + 1.2, 0.59, M_METAAL, 0.11);
        for (const x of [a - 0.07, c + 0.07]) b.box('trim', x - 0.02, x + 0.02, v0 + 1.15, v0 + 1.2, 0, 0.62, M_METAAL);
        b.snow(a - 0.1, c + 0.1, v0 + 0.12, 0.02, 0.52, 0.07);
      } else {
        railing(b, a - 0.02, x1 + 0.02, v0, v0 + 1.05, 0.03, M_HEK);
        if (r() < 0.5) b.snow(a, x1, v0, -0.12, 0.04, 0.05);
      }
    }
    // borstwering van dit vak
    const t = top(i);
    if (hoog !== 'T') geribd(rand[i] + 0.2, rand[i + 1] - 0.2, t - 1.35, t);
    else geribd(rand[i] + 0.2, rand[i + 1] - 0.2, 21.55, t);
    b.box('trim', rand[i], rand[i + 1], t, t + 0.11, -T, 0.1, 0x4a3631);
    b.snow(rand[i], rand[i + 1], t + 0.11, -T, 0.08, 0.11);
    if (hoog !== 'T') { // glazen hekje van het dakterras en de ramen erachter
      railing(b, rand[i] + 0.2, rand[i + 1] - 0.2, t + 0.1, t + 0.75, -0.02, M_HEK, 0.18);
      if (hoog === 'L') smal.push(rect(a, c, t + 0.1, 18.1));
      smal.push(rect(a, c, hoog === 'L' ? 18.6 : 20.15, 21.3));
    }
  }
  // de donkere bovenbouw, een stukje naar achteren
  const i0 = U(o.px[0] + 30), i1 = W - (i0);
  b.at(new THREE.Matrix4().makeTranslation(0, 0, -0.12), () => {
    for (const h of smal) glazing(b, h, { frame: M_KOZIJN, lit: 0.3, depth: 0.1 }, r);
    b.poly('brick', rect(i0, i1, M_HOOG.L - 0.1, M_ACHTER), smal, 0, M_BOVEN);
    b.box('trim', i0, i1, M_ACHTER, M_ACHTER + 0.12, -0.18, 0.12, 0x3f302b);
    b.snow(i0, i1, M_ACHTER + 0.12, -0.18, 0.1, 0.1);
    for (const x of rand.slice(1, -1)) { b.box('brick', x - 0.17, x + 0.17, M_HOOG.L - 0.1, M_ACHTER + 0.25, 0, 0.14, M_BOVEN); b.snow(x - 0.17, x + 0.17, M_ACHTER + 0.25, 0, 0.14, 0.06); }
  });
  // doorlopende pijlers tussen de kolommen
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n, x = rand[i];
    const h = Math.max(i > 0 ? top(i - 1) : 0, i < n ? top(i) : 0) + 0.35;
    const x0 = Math.max(0, x - 0.21), x1 = Math.min(W, x + 0.21);
    b.box('brick', x0, x1, 0, h, -0.05, end ? 0.22 : 0.32, M_PIER);
    b.box('trim', x0 - 0.02, x1 + 0.02, h, h + 0.1, -0.08, 0.35, 0x4a3631);
    b.snow(x0, x1, h + 0.1, -0.05, 0.32, 0.11);
    b.box('trim', x0 + 0.08, x1 - 0.08, 3.95, 4.3, 0.32, 0.37, 0x55585a);
  }
  // winkelpuien, markiezen en ingangen
  for (const [p0, p1, soort, naam] of o.pui) {
    const a = U(p0), c = U(p1), mid = (a + c) / 2;
    if (soort === 'garage') {
      const h = rect(a + 0.1, c - 0.1, 0.02, 3.4); holes.push(h);
      b.box('trim', a + 0.1, c - 0.1, 0.02, 3.4, -0.2, -0.14, 0xa9adab);
      for (let x = a + 0.3; x < c - 0.2; x += 0.22) b.box('trim', x, x + 0.04, 0.05, 3.36, -0.14, -0.12, 0x8d9290);
      continue;
    }
    const deur = soort === 'deur', h = rect(a + 0.12, c - 0.12, deur ? 0.04 : 0.45, 3.5);
    holes.push(h);
    glazing(b, h, { frame: M_PUI, lit: 0.95, depth: 0.28, cols: deur ? 2 : 3, rails: [2.75], reveal: M_PUI, revealMat: 'trim' }, r, true);
    if (!deur) b.box('trim', a + 0.12, c - 0.12, 0, 0.45, -0.05, 0.04, 0x55514c);
    if (deur) {
      b.box('trim', a + 0.02, c - 0.02, 3.3, 3.95, 0, 0.36, M_PUI);
      if (naam) letters(b, naam, mid, 3.63, 0.36, 0.37, '#f0e6c6', 'serif', c - a - 0.15);
    } else {
      markies(b, a, c, 3.8, 1.35);
      if (naam) letters(b, naam, mid, 2.75, 0.28, 1.36, '#f0e6c6', 'serif', c - a - 0.2);
    }
  }
  wall(b, W, M_HOOG.L, holes.filter((h) => h[2][1] <= M_HOOG.L), M_BRICK, 0x55514c);
  // wat boven de laagste borstwering uitkomt, per vak
  for (let i = 0; i < n; i++) if (top(i) > M_HOOG.L) b.poly('brick', rect(rand[i], rand[i + 1], M_HOOG.L, top(i)), holes.filter((h) => h[2][1] > M_HOOG.L && h[0][0] >= rand[i] && h[0][0] < rand[i + 1]), 0, M_BRICK);
  if (o.letters) { // THE MARKET HOTEL, letter voor letter onder elkaar aan de zuidelijke hoekpijler
    const x = o.letters === 'rechts' ? W - 0.23 : 0.23;
    let v = 15.4;
    for (const ch of 'THE MARKET HOTEL') { if (ch !== ' ') letters(b, ch, x, v, 0.68, 0.4, '#e9c878', 'sans', 0.6, true); v -= ch === ' ' ? 0.45 : 0.74; }
  }
}

function markies(b: Builder, u0: number, u1: number, v: number, d: number): void {
  const drop = 0.72;
  b.moulding('trim', u0, u1, [[0.3, v - 0.05], [d, v - drop - 0.05], [d, v - drop], [0.3, v]], AWNING);
  b.box('trim', u0, u1, v - drop - 0.52, v - drop, d - 0.04, d, AWNING);
  b.moulding('snow', u0 + 0.05, u1 - 0.05, [[0.32, v - 0.02], [0.62, v - 0.2], [0.55, v - 0.1], [0.32, v + 0.09]]); // alleen bij de muur blijft sneeuw liggen
}

const WA = 'CAFÉ WILLEM ALBERT';
/** Voorgevel aan de Grote Markt. */
const hotelVoor: Hotel = {
  seed: 300, px: [175, 1440],
  cols: [238, 298, 367, 433, 500, 562, 643, 704, 774, 838, 906, 966, 1050, 1111, 1181, 1246, 1315, 1378],
  hoog: 'LMTTMLLMTTMLLMTTML',
  bakken: [0, 1, 2, 3, 6, 7, 8, 9, 12, 13, 14, 15], bakRijen: [1], breed: [4, 10, 16],
  pui: [[187, 315, 'markies', 'WESTERS'], [323, 448, 'markies', 'WESTERS'], [480, 580, 'deur', 'BAKKERIJ WESTERS'], [618, 724, 'markies', WA], [754, 858, 'markies', WA], [886, 986, 'deur', WA], [1031, 1146, 'markies', 'Restaurant'], [1164, 1288, 'markies', 'Restaurant'], [1298, 1402, 'deur', WA]],
  letters: 'rechts',
};
/** Achtergevel aan de Nieuwe Markt. */
const hotelAchter: Hotel = {
  seed: 312, px: [198, 950],
  cols: [238, 278, 321, 362, 408, 452, 495, 531, 571, 602, 640, 671, 710, 740, 772, 803, 846, 878, 912],
  hoog: 'LMTTMLLMTTMLMMTTMLL',
  bakken: [2, 3, 8, 9, 14, 15], bakRijen: [1, 2, 3, 4], breed: [0, 6, 12],
  pui: [[220, 294, 'deur', WA], [312, 384, 'markies', 'Restaurant'], [398, 470, 'markies', WA], [486, 546, 'deur', WA], [560, 628, 'markies', 'Restaurant'], [634, 702, 'markies', WA], [706, 750, 'deur', WA], [766, 818, 'garage'], [826, 880, 'garage'], [892, 944, 'garage']],
  letters: 'links',
};
/** Zijgevel aan het steegje naar het Forum; niet op een voorbeeldfoto. */
const hotelZij: Hotel = {
  seed: 309, px: [0, 1000],
  cols: [50, 115, 185, 250, 315, 380, 450, 515, 580, 645, 710, 780, 845, 915],
  hoog: 'LMTTMLLMTTMMML',
  bakken: [2, 3, 8, 9], bakRijen: [1, 2], pui: [[60, 240, 'markies'], [300, 480, 'markies'], [540, 720, 'markies'], [780, 940, 'markies']],
};

// ---------------------------------------------------------------- Merckt
const K_STEEN = 0xd4d8da, K_LICHT = 0xe8ebea, K_GOUD = 0xb29456, K_KOZIJN = 0xa8905a;
const K_ARC = 8.3, K_FLOOR = 3.4, K_TOP = K_ARC + 5 * K_FLOOR; // 25,3 m

/** Schuine dagkant: van de rand in de gevel naar een kleiner gat dieper in de muur. */
function splay(b: Builder, outer: Pt[], inner: Pt[], w0: number, w1: number, color: RGB): void {
  const pos: number[] = [];
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length, p = outer[i], q = outer[j], s = inner[j], t = inner[i];
    pos.push(p[0], p[1], w1, q[0], q[1], w1, s[0], s[1], w0, p[0], p[1], w1, s[0], s[1], w0, t[0], t[1], w0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add('brick', g, color);
}

interface Arcade { w: number; top: number; entree?: boolean }
interface Merckt {
  seed: number; cols: number; loggia: number[]; arcade: Arcade[];
  /** Goudkleurige lamel in de linkerkant van elk vak. */
  goud?: boolean;
}
function mercktGevel(b: Builder, W: number, o: Merckt): void {
  const r = rng(o.seed), holes: Pt[][] = [], edge = 0.35, cell = (W - 2 * edge) / o.cols;
  // vijf verdiepingen in een strak raster; elk raam ligt in een schuin uitgesneden vak
  for (let k = 0; k < 5; k++) for (let i = 0; i < o.cols; i++) {
    const u = edge + cell * (i + 0.5), v = K_ARC + k * K_FLOOR;
    const outer = rect(u - cell / 2 + 0.09, u + cell / 2 - 0.09, v + 0.12, v + 3.25);
    holes.push(outer);
    const logg = o.loggia.includes(i);
    const inner = rect(u - cell / 2 + 0.27, u + cell / 2 - 0.27, v + (logg ? 0.14 : 0.4), v + 2.98);
    splay(b, outer, inner, -0.16, 0, K_STEEN);
    if (o.goud && !logg && (i + k) % 2 === 0) b.box('trim', inner[0][0] - 0.11, inner[0][0] - 0.05, inner[0][1] + 0.1, inner[2][1] - 0.1, -0.1, 0.05, 0xc9a044);
    if (logg) {
      b.band('brick', inner, -0.29, -0.16, true, 0x9a958a);
      b.poly('glass', inner, [], -0.29, 0x241f1a);
      if (r() < 0.45) b.litPane(rect(inner[0][0] + 0.12, inner[1][0] - 0.12, v + 0.3, v + 2.7), -0.285, Math.floor(r() * 8), 0xffe2b0);
      railing(b, inner[0][0], inner[1][0], v + 0.14, v + 1.25, -0.04, K_GOUD, 0.11);
      b.snow(inner[0][0], inner[1][0], v + 0.14, -0.16, -0.02, 0.05);
    } else {
      glazing(b, inner, { frame: K_KOZIJN, lit: 0.45, depth: 0.26, cols: 1, rails: cell > 2 ? [v + 2.3] : [] }, r);
      b.snow(inner[0][0], inner[1][0], inner[0][1], -0.16, -0.08, 0.04);
    }
  }
  // de ribben van het raster steken iets naar voren
  for (let i = 0; i <= o.cols; i++) { const u = edge + cell * i; b.box('brick', u - 0.06, u + 0.06, K_ARC + 0.1, K_TOP, 0, 0.09, K_LICHT); }
  for (let k = 1; k <= 5; k++) { const v = K_ARC + k * K_FLOOR; b.box('brick', 0, W, v - 0.07, v + 0.1, 0, 0.07, K_LICHT); b.snow(0, W, v + 0.1, 0, 0.07, 0.035); }
  // de stenen onderbouw met hoge bogen
  let u = 0;
  const total = o.arcade.reduce((s, a) => s + a.w, 0), k = W / total;
  const bogen: Pt[][] = [];
  for (const a of o.arcade) {
    const w = a.w * k, c = u + w / 2, half = w / 2 - 0.2;
    const h = arch(c - half, c + half, 0.04, a.top);
    bogen.push(h);
    // diepe boog met een sierrand eromheen
    b.band('trim', h, -0.3, 0, true, K_STEEN);
    ringFrame(b, 'trim', arch(c - half - 0.14, c + half + 0.14, 0.04, a.top + 0.14), h, 0, 0.16, K_LICHT);
    const spring = a.top - half;
    b.poly('glass', h, [], -0.3, 0x26343c);
    const glasTop = Math.min(spring, 4.0);
    b.litPane(rect(c - half + 0.12, c + half - 0.12, 0.2, glasTop - 0.1), -0.29, 8 + Math.floor(r() * 8), 0xfff0d8);
    for (let i = 0, n = Math.max(2, Math.round(half * 2 / 0.8)); i <= n; i++) { const x = c - half + 0.08 + (half * 2 - 0.16) * i / n; b.box('trim', x - 0.03, x + 0.03, 0.05, spring, -0.29, -0.23, ZWART); }
    for (const y of [glasTop, spring]) b.box('trim', c - half, c + half, y - 0.05, y + 0.05, -0.29, -0.22, ZWART);
    if (a.entree) {
      for (const x of [-half * 0.62, half * 0.62]) b.box('trim', c + x - 0.42, c + x + 0.42, 0.5, 2.6, -0.27, -0.24, x < 0 ? 0x2a4a86 : 0x8a3a6e);
      b.box('trim', c - 1, c + 1, 0, 0.07, -0.3, 0.3, 0x8b8a85);
    }
    u += w;
  }
  // zuilen: rank, met een voet, en bovenaan uitwaaierend in de bogen
  u = 0;
  for (let i = 0; i <= o.arcade.length; i++) {
    const x = Math.min(W - 0.2, Math.max(0.2, u));
    const spring = Math.min(...[o.arcade[i - 1], o.arcade[i]].filter(Boolean).map((a) => a!.top - (a!.w * k / 2 - 0.2)));
    b.cylinder('trim', x, 0, spring, 0.02, 0.17, 0.17, 8, K_LICHT);
    b.cylinder('trim', x, spring, spring + 0.9, 0.02, 0.17, 0.3, 8, K_LICHT);
    b.cylinder('trim', x, 0, 0.45, 0.02, 0.24, 0.2, 8, K_STEEN);
    u += i < o.arcade.length ? o.arcade[i].w * k : 0;
  }
  b.poly('trim', rect(0, W, 0, K_ARC), bogen, 0, K_STEEN);
  b.box('trim', -0.03, W + 0.03, K_ARC - 0.25, K_ARC + 0.1, 0, 0.2, K_LICHT);
  b.snow(0, W, K_ARC + 0.1, 0, 0.2, 0.07);
  // baksteen boven de onderbouw
  b.poly('brick', rect(0, W, K_ARC, K_TOP), holes, 0, K_STEEN);
  b.band('brick', rect(0, W, 0, K_TOP), -T, 0, false, K_STEEN);
  b.box('trim', 0, W, -0.8, 0.02, -T, 0.02, 0x8b8882);
  // dakrand met glazen hek
  b.box('trim', -0.05, W + 0.05, K_TOP, K_TOP + 0.3, -T, 0.12, K_LICHT);
  b.snow(0, W, K_TOP + 0.3, -T, 0.1, 0.12);
  for (let x = 0.15; x < W; x += 1.3) b.box('trim', x - 0.025, x + 0.025, K_TOP + 0.3, K_TOP + 1.45, -0.04, 0.01, 0x9aa4a8);
  b.box('trim', 0, W, K_TOP + 1.4, K_TOP + 1.47, -0.05, 0.02, 0xc8ced0);
}

const smal = (n: number, w: number, top: number): Arcade[] => Array.from({ length: n }, () => ({ w, top }));

// ---------------------------------------------------------------- plaatsing (BAG-hoeken)
export const vindicat: Face[] = chain(
  [[419.5, -243.2], [387.62, -230.78], [399.36, -207.62]], [6.7, 6.93],
  [vindicatNoord, vindicatWest]);

export const marketHotel: Face[] = chain(
  [[399.36, -207.62], [414.15, -177.95], [440.95, -189.1], [427.6, -223.3]], [7.25, 7.27, 7.0],
  [(b, W) => hotelGevel(b, W, hotelVoor), (b, W) => hotelGevel(b, W, hotelZij), (b, W) => hotelGevel(b, W, hotelAchter)]);

/**
 * Het gewone 3D-blok van het hotel verdwijnt (het stak op sommige plekken door de gevels heen). Daarom hier de botsing,
 * de blinde muren aan de kant van Vindicat en het platte dak.
 */
export const hotelBlok = {
  pand: '0014100022192356',
  voet: [[399.4, -207.6], [414.15, -177.95], [440.95, -189.1], [427.6, -223.3], [412, -217.3], [413.6, -213.2], [405.9, -210.2]] as [number, number][],
  g: 7.2, hoogte: M_ACHTER,
  draw(b: Builder, o: [number, number]): void {
    const y = M_ACHTER;
    const dak = this.voet.map(([x, z]) => [x - o[0], -(z - o[1])] as Pt);
    b.at(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0), () => { b.poly('trim', dak, [], 0, 0x2c2a2a); b.poly('snow', dak, [], 0.08, 0xffffff); });
    const rest = [3, 4, 5, 6, 0].map((i) => this.voet[i]);
    for (let i = 0; i + 1 < rest.length; i++) {
      const [ax, az] = rest[i], [bx, bz] = rest[i + 1], L = Math.hypot(bx - ax, bz - az);
      b.move(ax - o[0], 0, az - o[1], Math.atan2(-(bz - az), bx - ax), () => b.poly('brick', rect(0, L, -0.8, y), [], 0, M_BOVEN));
    }
  },
};

export const mercktGevels: Face[] = chain(
  [[443.65, -182.05], [416.31, -172.43], [419.86, -163.7], [431.85, -157.47], [444.87, -156.42]], [7.33, 7.35, 7.37, 7.55],
  [
    (b, W) => mercktGevel(b, W, { seed: 323, cols: 16, loggia: [11], arcade: smal(12, 1, 6.3) }),
    (b, W) => mercktGevel(b, W, { seed: 320, cols: 5, loggia: [3, 4], arcade: [{ w: 2, top: 7.0 }, { w: 4.2, top: 7.2, entree: true }, { w: 2, top: 7.0 }] }),
    (b, W) => mercktGevel(b, W, { seed: 321, cols: 8, loggia: [], goud: true, arcade: smal(6, 1, 7.0) }),
    (b, W) => mercktGevel(b, W, { seed: 322, cols: 8, loggia: [3, 4], goud: true, arcade: smal(6, 1, 6.6) }),
  ]);
