// Warehouses and canal houses along Hoge der A (east bank) and Lage der A (west bank).
// Footprints, eaves and ridges are measured; facades are drawn after photographs, see `guess` for the ones without a photo.
import type { Landmark } from './types';
import { Kit } from './kit';
import { plots } from './pakhuizen-data';
import type { Plot } from './pakhuizen-data';
import { buildHouse, even, hoist, loading, RED, sign, signMesh, SLATE, SNOW, WHITE, IRON } from './pakhuizen-huis';
import type { House, Row, Sign } from './pakhuizen-huis';

const P: Record<string, Plot> = plots;
const GREEN = 0x1f5a45, STONE = 0x9c9b94;

/** Green, grey or teal hatch: a closed door in the wall. */
const hatch = (x: number, y: number, w: number, h: number, color: number, arch = 0): Row => ({ xs: [x], y, w, h, fill: 'shutter', color, arch: arch || undefined, depth: 0.1, sill: null, frame: color });

/** Ordinary three-bay house for the lots without a usable photograph: colours and floor heights vary, sizes are measured. */
function guess(plot: Plot, eave: number, ridge: number, o: { wall: number; floors: number; n?: number; front?: number; b?: number; lower?: number; door?: number; doorLeft?: boolean; trim?: number; frame?: number; plaster?: boolean; roofColor?: number } & Omit<Partial<House>, 'door'>): House {
  const { floors, n = 3, front = 2, b, lower, door = 0x2b3f36, doorLeft, trim = WHITE, plaster, roofColor, ...rest } = o;
  const H = eave - plot.ground - 0.75, step = plot.w / (n + 0.25), xs = even(n, step), rows: Row[] = [], w = Math.min(1.3, step * 0.6);
  const dx = doorLeft ? xs[0] : xs[n - 1], base = 0.55;
  // The ground floor takes a larger share than the top floor.
  const share = Array.from({ length: floors }, (_, i) => 1.25 - (0.5 * i) / Math.max(1, floors - 1)), sum = share.reduce((a, c) => a + c, 0);
  let y = base;
  share.forEach((s, i) => {
    const f = ((H - base) * s) / sum;
    rows.push({ xs: i ? xs : xs.filter((x) => x !== dx), y: y + f * 0.14, w, h: f * 0.72, cols: 2, rows: i === floors - 1 ? 1 : 2, casing: trim });
    y += f;
  });
  const g0 = ((H - base) * share[0]) / sum;
  return {
    plot, eave, ridge, mat: plaster ? 'plain' : 'brick', rows, roof: ridge > eave + 0.6 ? { f: front, b, color: roofColor } : undefined,
    door: { x: dx, y: 0.4, w: Math.min(1, w), h: Math.min(2.3, g0 * 0.72), color: door, top: Math.max(0.3, g0 * 0.86 - Math.min(2.3, g0 * 0.72)), surround: trim, rail: false },
    cornice: { h: 0.6, color: trim }, plinth: { h: 0.4, color: 0x6d6f70 },
    bands: lower === undefined ? [] : [{ y: base + g0 - 0.02, h: 0.16, color: trim, out: 0.12 }],
    ...rest,
  };
}

// ---- Hoge der A ----------------------------------------------------------------------------------------------------

const libauFloors = [2.45, 5.55, 8.6], block = { color: 0xe9e2d2, h: 2.6 };
const h5: House = {
  plot: P.H5, eave: 12.5, ridge: 17.1, wall: 0xb4573a, sideWall: 0x99503a, roof: { f: 0 }, gable: { peak: 14.75, cap: 0.55, coping: 0x9a4c35 }, frame: 0x2c3438,
  rows: [
    ...libauFloors.map((y): Row => ({ xs: [0], y, w: 1.1, h: 2.7, arch: 0.42, cols: 2, rows: 3, sill: null })),
    { xs: [-2.05, 2.05], y: 4.35, w: 0.55, h: 1.35, arch: 0.27, cols: 2, rows: 3 }, { xs: [-2.05, 2.05], y: 7.3, w: 0.55, h: 1.35, arch: 0.27, cols: 2, rows: 3 },
    { xs: [-2.05, 2.05], y: 10.2, w: 0.55, h: 1.25, arch: 0.27, cols: 2, rows: 3 }, { xs: [-2.05], y: 1.15, w: 0.6, h: 1.45, arch: 0.3, cols: 2, rows: 3 },
    { xs: [0], y: 0, w: 1.3, h: 2.35, arch: 0.2, fill: 'lit', cols: 2, rows: 1, sill: null, depth: 0.5 },
    { xs: [2.1], y: 0, w: 0.95, h: 2.6, arch: 0.45, fill: 'door', color: 0x35454b, sill: null },
  ],
  anchors: [{ y: 3.0, xs: [-3.3, -1.1, 1.1, 3.3] }, { y: 6.0, xs: [-3.3, -1.1, 1.1, 3.3] }, { y: 9.0, xs: [-3.1, -1.1, 1.1, 3.1] }],
  plinth: { h: 0.25, color: 0x6a5a52 },
  extra: (k, _h, s) => {
    for (const y of libauFloors) loading(k, 0, y, 1.1, 0x23282a, block);
    // Red doors standing open.
    for (const e of [-1, 1]) k.at(e * 0.7, 0.05, 0.05, e * -0.5, () => { k.box('plain', 0x9c2436, e * 0.38, 0, 0, 0.74, 2.2, 0.07); for (const y of [0.3, 1.0, 1.7]) k.box('plain', 0x741a28, e * 0.38, y, 0.045, 0.6, 0.12, 0.03, 's'); });
    hoist(k, 0, 12.3, { w: 0.95, color: 0x4a3a30 });
    k.at(0, 13.0, 1.0, 0, () => k.lathe('plain', 0xf1eee4, [[0, 0], [0.42, 0]], 16), Math.PI / 2);
    sign(k, s, 'PAKHUIS', -2.15, 3.45, 0.03, 1.75, 0.42); sign(k, s, 'LIBAU', 2.1, 3.45, 0.03, 1.15, 0.42);
  },
};
const YEL = 0xe8e0a4;
const h6: House = {
  plot: P.H6, eave: 13.2, ridge: 17.3, wall: 0x7b4b3e, roof: { f: 2.2 }, cornice: { h: 0.75, color: 0xece4b6 }, frame: YEL,
  rows: [
    { xs: [-2.1], y: 0.15, w: 1.3, h: 0.75, cols: 3, rows: 1, casing: YEL }, { xs: [-2.1, 0.1], y: 1.35, w: 1.45, h: 2.7, cols: 3, rows: 3, casing: YEL },
    { xs: [-2.1, 0.1, 2.3], y: 4.75, w: 1.4, h: 1.7, cols: 3, rows: 3, casing: YEL },
    { xs: [-2.75, -1.65, 1.75, 2.75], y: 6.95, w: 0.55, h: 1.0, arch: 0.25, cols: 2, rows: 3 }, { xs: [-1.65, 1.75], y: 8.55, w: 0.55, h: 0.95, arch: 0.25, cols: 2, rows: 3 },
    hatch(0.1, 6.75, 1.0, 1.45, 0x59636c), hatch(0.1, 8.3, 1.0, 1.55, 0x59636c), { xs: [0.1], y: 0, w: 0.8, h: 0.95, fill: 'dark', cols: 1, rows: 1, sill: null },
  ],
  door: { x: 2.35, y: 0.95, w: 0.95, h: 2.0, color: 0x1f2a26, top: 0.95, surround: YEL },
  extra: (k, h) => {
    k.box('plain', 0xece4b6, 0.1, h, 0.2, 1.8, 0.75, 0.55, 'b'); k.snow(0.1, h + 0.75, 0.2, 1.9, 0.65, 0.18); hoist(k, 0.1, h + 0.1, { w: 0.6 });
    for (const x of [-2.1, 0.1]) k.box('plain', 0x2f4a2c, x, 1.18, 0.16, 1.4, 0.24, 0.24);
  },
};
const h7: House = {
  plot: P.H7, eave: 14.3, ridge: 18.6, wall: 0xeceae1, mat: 'plain', sideWall: 0xd8d3c6, roof: { f: 1.0, color: SLATE }, cornice: { h: 0.8, out: 0.5 }, frame: 0x3a4248,
  rows: [
    { xs: [-0.05, 1.85], y: 0.75, w: 1.15, h: 3.0, cols: 2, rows: 1 }, { xs: [-1.95, -0.05, 1.85], y: 5.05, w: 1.2, h: 2.5, cols: 2, rows: 2 }, { xs: [-1.95, -0.05, 1.85], y: 8.75, w: 1.15, h: 1.7, cols: 2, rows: 2 },
  ],
  door: { x: -1.95, y: 0.4, w: 1.1, h: 2.4, color: 0x1f2b3a, top: 0.75, rail: false }, plinth: { h: 0.55, color: 0x59606a },
  bands: [{ y: 4.1, h: 0.5, color: 0xf4f2ea, out: 0.14 }, { y: 7.95, h: 0.14, color: 0xf4f2ea, out: 0.1 }],
  extra: (k, h) => {
    for (const x of [-2.95, -1.0, 0.9, 2.95]) { k.box('plain', 0xf4f2ea, x, 4.6, 0.05, 0.34, h - 5.4, 0.1, 's'); k.box('plain', 0xf4f2ea, x, h - 1.0, 0.08, 0.46, 0.2, 0.16, 's'); }
    // Orange-red awnings.
    for (const x of [-0.05, 1.85]) { k.quad('plain', 0xc8401f, [x - 0.65, 3.35, 0.5], [x + 0.65, 3.35, 0.5], [x + 0.65, 3.9, 0.04], [x - 0.65, 3.9, 0.04]); k.quad('snow', SNOW, [x - 0.6, 3.6, 0.35], [x + 0.6, 3.6, 0.35], [x + 0.6, 3.92, 0.08], [x - 0.6, 3.92, 0.08]); }
    // Half-round window low in the slate gable, and the finial.
    k.at(0, h + 0.15, 0.02, 0, () => { k.wall('plain', WHITE, [[-1.0, 0], [1.0, 0], [0.75, 1.1], [0.4, 1.5], [-0.4, 1.5], [-0.75, 1.1]], [{ x: -0.6, y: 0.12, w: 1.2, h: 1.15, arch: 0.6, fill: 'lit', depth: 0.05, sill: null, cols: 3, rows: 1 }]); k.box('plain', SLATE, 0, 0, -0.5, 1.5, 1.2, 0.95, 'nb'); });
    k.box('plain', WHITE, 0, 15.9, -1.1, 0.14, 0.9, 0.14); k.box('snow', SNOW, 0, 16.75, -1.1, 0.3, 0.2, 0.3);
  },
};
const cheeks = (y: number, h: number, w: number, xs: number[], o: Partial<Row> = {}): Row => ({ xs, y, w, h, casing: WHITE, ...o });
const h8: House = {
  plot: P.H8, eave: 13.0, ridge: 15.6, wall: 0x84503f, roof: { f: 2.4, color: SLATE, b: 2 }, cornice: { h: 0.7, brackets: 4 },
  rows: [cheeks(0.15, 0.75, 1.15, [-2.6, -0.75], { cols: 3, rows: 1 }), cheeks(1.45, 3.15, 1.2, [-2.6, -0.75], { cols: 1, rows: 2 }), cheeks(5.5, 2.25, 1.25, [-2.6, -0.75, 1.1], { cols: 1, rows: 2 }), cheeks(8.55, 0.85, 1.15, [-2.6, -0.75, 1.1], { cols: 2, rows: 1 }),
    { xs: [2.9], y: 3.6, w: 0.95, h: 2.7, arch: 0.45, fill: 'dark', frame: null, sill: null, depth: 0.6 }, { xs: [2.9], y: 0, w: 0.95, h: 2.4, fill: 'door', color: 0x2e4b45, sill: null }],
  door: { x: 1.1, y: 0.95, w: 1.15, h: 2.5, color: 0xa04d1f, top: 1.0, surround: WHITE },
};
const h9: House = {
  plot: P.H9, eave: 13.7, ridge: 17.6, wall: 0x99493a, roof: { f: 3.2, color: SLATE, b: 2 }, cornice: { h: 0.95 }, chimney: [{ x: 1.0, z: -9, h: 1.2 }],
  rows: [cheeks(1.65, 3.0, 1.25, [-2.25, -0.05], { cols: 1, rows: 2 }), cheeks(5.6, 2.45, 1.25, [-2.25, -0.05, 2.15], { cols: 1, rows: 2 }), cheeks(8.7, 0.9, 1.25, [-2.25, -0.05, 2.15], { cols: 2, rows: 1 }), cheeks(0.2, 0.6, 1.1, [-2.25, -0.05], { cols: 3, rows: 1, fill: 'dark' })],
  door: { x: 2.15, y: 1.15, w: 1.05, h: 2.4, color: 0xa8491c, top: 0.75, surround: WHITE }, anchors: [{ y: 5.05, xs: [-1.15, 1.05] }, { y: 8.2, xs: [-1.15, 1.05] }],
};
const twin = (plot: Plot, doorX: number, back?: [number, number]): House => ({
  plot, eave: 15.5, ridge: 19.8, wall: 0x745048, roof: { f: 3, color: SLATE, b: 2, back }, cornice: { h: 0.85, out: 0.55 },
  rows: [cheeks(3.95, 3.0, 1.15, even(3, 2.1, -Math.sign(doorX) * 0.55), { cols: 2, rows: 3 }), cheeks(7.75, 2.2, 1.15, even(3, 2.3), { cols: 2, rows: 2 }), cheeks(10.75, 1.25, 1.1, even(3, 2.3), { cols: 2, rows: 2 }),
    { xs: even(3, 2.1, -Math.sign(doorX) * 0.55), y: 0.75, w: 1.15, h: 1.7, cols: 2, rows: 1, frame: 0x2f3438 }, { xs: [doorX], y: 3.3, w: 0.95, h: 2.1, arch: 0.45, cols: 1, rows: 2, casing: undefined, frame: WHITE }],
  door: { x: doorX, y: 0.2, w: 1.0, h: 2.5, color: 0x22282a, surround: 0xe6e1d3 },
  bands: [{ y: 2.95, h: 0.2, color: 0xc9c2b3, out: 0.13 }], plinth: { h: 0.4, color: 0x8b877f },
  extra: (k) => {
    // Rusticated stone ground floor: strips between the openings, so the reveals stay visible.
    const c = 0xbdb6a7, s = -Math.sign(doorX) * 0.55, wall = plot.w / 2;
    const free = [s - 2.1, s, s + 2.1].map((x) => [x - 0.62, x + 0.62]).concat([[doorX - 0.75, doorX + 0.75]]).sort((a, b) => a[0] - b[0]);
    let x = -wall;
    for (const [a, b] of [...free, [wall, wall]]) { if (a > x + 0.05) for (let i = 0; i < 4; i++) k.box('plain', c, (x + a) / 2, 0.42 + i * 0.64, 0.03, a - x, 0.6, 0.06, 's'); x = b; }
    k.box('plain', c, s, 2.5, 0.03, 5.4, 0.45, 0.06, 's');
  },
});
const h12: House = {
  plot: P.H12, eave: 14.1, ridge: 16.5, wall: 0x8d4738, roof: { f: 1.6, color: SLATE, b: 3, side: 1.6 }, cornice: { h: 1.35, out: 0.5, brackets: 5 },
  rows: [cheeks(5.2, 2.9, 1.15, [-2.05, 0, 2.05], { cols: 2, rows: 2, crest: WHITE }), { xs: [-0.0, 2.05], y: 1.0, w: 1.25, h: 2.9, cols: 1, rows: 2, frame: 0x4a3a34 }],
  door: { x: -2.05, y: 0.55, w: 1.15, h: 2.5, color: 0x8b2c1c, top: 0.75, surround: 0xf5f3ec, rail: false },
  bands: [{ y: 4.3, h: 0.35, color: WHITE, out: 0.16 }, { y: 6.2, h: 0.18, color: WHITE, out: 0.03 }, { y: 7.4, h: 0.18, color: WHITE, out: 0.03 }], plinth: { h: 0.6, color: 0x8b8d90 },
  extra: (k, h) => {
    // White rendered ground floor around the openings, and small attic lights in the frieze.
    for (const [a, b] of [[-3.3, -2.8], [-1.3, -0.65], [0.65, 1.4], [2.7, 3.3]]) for (let i = 0; i < 6; i++) k.box('plain', 0xf0eee6, (a + b) / 2, 0.62 + i * 0.62, 0.035, b - a, 0.58, 0.07, 's');
    k.box('plain', 0xf0eee6, 1.05, 3.95, 0.035, 4.5, 0.35, 0.07, 's');
    for (const x of even(4, 1.45)) { k.box('glass', 0x26313d, x, h - 1.05, 0.09, 0.8, 0.42, 0.02, 's'); k.box('plain', WHITE, x, h - 1.05, 0.105, 0.05, 0.42, 0.02, 's'); }
  },
};
const h13: House = {
  plot: P.H13, eave: 16.1, ridge: 20.3, wall: 0x7b7d70, mat: 'plain', sideWall: 0x74766a, roof: { f: 3.2, color: SLATE, b: 2, side: 3.0 }, cornice: { h: 0.55, color: 0xe4e0d2 },
  rows: [cheeks(0.9, 2.3, 1.4, [-2.35, 0.1], { cols: 3, rows: 3, fill: 'dark' }), ...[4.6, 7.65, 10.4].map((y, i) => cheeks(y, 1.95 - i * 0.18, 1.4, [-2.35, 0.1, 2.5], { cols: 2, rows: 2 }))],
  door: { x: 2.5, y: 0.35, w: 1.1, h: 2.3, color: 0x1c2324, top: 0.55, surround: WHITE, rail: false },
  dormer: { x: 0.05, w: 1.6, h: 2.0, point: true, sill: -0.1 }, chimney: [{ x: 2.2, z: -4.5, w: 1.5, h: 1.6 }],
  extra: (k, h) => hoist(k, 0.05, h + 2.05, { w: 0.5, out: 0.7, color: WHITE }),
};
const h14 = guess(P.H14, 14.1, 18.7, { wall: 0x6a3f36, floors: 3, front: 3, roofColor: RED, door: 0x25302c, cornice: { h: 0.85 }, chimney: [{ x: 0, z: -3.6, h: 1.3 }] });
const h15a = guess(P.H15a, 14.4, 14.4, { wall: 0xe9e6dc, plaster: true, floors: 4, n: 2, door: 0x39424a }), h15b = guess(P.H15b, 14.3, 14.3, { wall: 0x8a5a48, floors: 4, n: 2, door: 0x6a2a22, doorLeft: true });
const h16: House = {
  plot: P.H16, eave: 15.3, ridge: 18.3, wall: 0x7d4a3c, roof: { f: 3.4, b: 3.4, side: 3.2, color: SLATE }, cornice: { h: 1.25, out: 0.6 }, chimney: [{ x: -1.9, z: -4.1, w: 1.2, h: 2.4 }, { x: 1.7, z: -4.1, w: 1.2, h: 2.4 }],
  rows: [cheeks(0.35, 1.05, 1.15, [-4.1, -2.1, 2.1, 4.1], { cols: 3, rows: 2 }), cheeks(2.1, 2.9, 1.15, [-4.1, -2.1, 2.1, 4.1], { cols: 2, rows: 3 }), cheeks(6.15, 2.5, 1.15, even(5, 2.05), { cols: 2, rows: 3 }), cheeks(9.75, 1.35, 1.15, even(5, 2.05), { cols: 2, rows: 2 })],
  door: { x: 0, y: 1.7, w: 1.1, h: 2.4, color: 0x26333f, top: 0.8, surround: WHITE }, plinth: { h: 0.3, color: 0x54585c }, anchors: [{ y: 5.3, xs: [-3.1, -1.05, 1.05, 3.1] }, { y: 8.95, xs: [-3.1, -1.05, 1.05, 3.1] }],
  side: { e: 1, rows: [cheeks(0.35, 1.05, 1.1, [-2.6], { cols: 3, rows: 2 }), cheeks(2.1, 2.9, 1.1, [-2.6], { cols: 2, rows: 3 }), cheeks(6.15, 2.5, 1.1, [-2.6], { cols: 2, rows: 3 }), cheeks(9.75, 1.35, 1.1, [-2.6, 2.4], { cols: 2, rows: 2 })] },
  extra: (k, h) => {
    // The white cornice turns the corner.
    k.at(5.1, 0, -4.1, Math.PI / 2 + 0.04, () => { k.box('plain', WHITE, 0, h - 1.25, 0.05, 8.2, 1.25, 0.1, 's'); k.box('plain', WHITE, 0, h - 0.14, 0.3, 8.6, 0.18, 0.6, 's'); k.box('snow', SNOW, 0, h + 0.04, 0.28, 8.5, 0.11, 0.56); });
  },
};
const LOW = 0x5d6268, CR = 0xe3d8ae;
const h17: House = {
  plot: P.H17, eave: 13.5, ridge: 18.2, wall: CR, mat: 'plain', sideWall: 0x8a5a48, roof: { f: 3.2 }, cornice: { h: 0.85, out: 0.6, brackets: 5 }, chimney: [{ x: 0, z: -3.6, h: 1.2 }],
  rows: [cheeks(5.75, 2.45, 1.35, [-2.1, 0, 2.1], { cols: 4, rows: 4, crest: 0xefe6c4, casing: 0x8e8868 }), cheeks(9.15, 0.75, 1.2, [-2.1, 0, 2.1], { cols: 2, rows: 1 }), { xs: [-2.1, 0], y: 2.05, w: 1.35, h: 2.4, cols: 4, rows: 5 }, { xs: [-2.1, 0], y: 0.3, w: 1.2, h: 0.95, fill: 'shutter', color: 0xe4e2d8, sill: null }],
  door: { x: 2.1, y: 1.6, w: 1.3, h: 2.1, color: 0x3f464c, top: 0.75 },
  bands: [{ y: 4.85, h: 0.3, color: LOW, out: 0.16 }, ...[8.75, 10.05].map((y) => ({ y, h: 0.1, color: 0xefe6c4, out: 0.05 }))],
  extra: (k) => {
    // Dark grey rusticated ground floor.
    for (const [a, b] of [[-4, -2.85], [-1.35, -0.75], [0.75, 1.35], [2.85, 4]]) for (let i = 0; i < 9; i++) k.box('plain', LOW, (a + b) / 2, i * 0.54, 0.035, b - a, 0.5, 0.07, 's');
    for (const x of [-2.1, 0]) k.box('plain', LOW, x, 1.35, 0.035, 1.6, 0.6, 0.07, 's');
    k.box('plain', LOW, 0, 4.55, 0.035, 8, 0.3, 0.07, 's');
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) k.box('plain', 0xefe6c4, e * 3.75, 5.25 + i * 0.56, 0.03, 0.5, 0.5, 0.06, 's');
  },
};
const h18 = guess(P.H18, 12.7, 16.4, { wall: 0xb0a892, plaster: true, floors: 3, front: 2.6, lower: 1, door: 0x32403b }), h19 = guess(P.H19, 14.0, 18.4, { wall: 0x7a4c3f, floors: 3, front: 3, doorLeft: true, door: 0x7c2a1c });
const h20: House = {
  plot: P.H20, eave: 13.9, ridge: 17.9, wall: 0x8b5140, roof: { f: 3, back: [-6.1, 3.5] }, cornice: { h: 0.85, color: 0xd6d2c6, out: 0.5 }, chimney: [{ x: -0.4, z: -3.8, h: 1.8, w: 1.1 }],
  rows: [cheeks(0.2, 0.7, 1.3, [0.2, 2.2], { cols: 3, rows: 1 }), cheeks(1.35, 2.95, 1.35, [0.2, 2.2], { cols: 3, rows: 4 }), cheeks(3.55, 1.35, 1.3, [-2.05], { cols: 3, rows: 2 }), cheeks(5.4, 2.2, 1.35, [-2.05, 0.2, 2.2], { cols: 3, rows: 3 }), cheeks(8.4, 1.45, 1.35, [-2.05, 0.2, 2.2], { cols: 3, rows: 2 })],
  door: { x: -2.05, y: 0.4, w: 1.1, h: 2.1, color: 0x1f5138, top: 0.35, surround: WHITE, rail: false }, plinth: { h: 0.3, color: 0x6d6f70 },
};
const h21: House = {
  plot: P.H21, eave: 12.1, ridge: 16.5, wall: 0xf0eee6, mat: 'plain', sideWall: 0xd9d5c8, roof: { f: 0 }, gable: { peak: 14.6, cap: 0.6, coping: 0xd9d5c8 }, frame: 0x2f3a3a,
  rows: [
    hatch(0, 3.75, 1.15, 1.95, GREEN), { xs: [0], y: 5.8, w: 1.15, h: 1.0, cols: 2, rows: 1, sill: null }, hatch(0, 6.9, 1.15, 1.75, GREEN), { xs: [0], y: 8.75, w: 1.15, h: 0.85, cols: 2, rows: 1, sill: null }, hatch(0, 9.7, 1.15, 1.35, GREEN), { xs: [0], y: 11.15, w: 1.15, h: 0.9, cols: 2, rows: 1, sill: null },
    { xs: [-1.95, 1.95], y: 8.55, w: 0.62, h: 1.1, arch: 0.3, cols: 2, rows: 3 }, { xs: [-1.95, 1.95], y: 6.05, w: 0.62, h: 1.1, arch: 0.3, cols: 2, rows: 3 }, { xs: [-1.95, 1.95], y: 3.55, w: 0.85, h: 1.35, cols: 2, rows: 2 },
    { xs: [-2.05], y: 0.65, w: 1.35, h: 1.75, cols: 2, rows: 2 }, { xs: [0], y: 0, w: 1.15, h: 2.5, fill: 'door', color: 0x24302c, sill: null }, { xs: [2.15], y: 0, w: 1.15, h: 2.4, fill: 'door', color: GREEN, sill: null },
  ],
  anchors: [{ y: 5.3, xs: [-2.95, -1.0, 1.0, 2.95] }, { y: 7.85, xs: [-2.95, -1.0, 1.0, 2.95] }, { y: 3.0, xs: [-2.95, 2.95] }], plinth: { h: 0.35, color: 0x55585a },
  extra: (k, _h, s) => {
    // The pointed green hood over the hoist.
    const y = 12.1, o = 1.35;
    for (const e of [-1, 1]) { k.quad('plain', GREEN, [e * 0.72, y, 0], [e * 0.72, y, o], [0, y + 1.0, o], [0, y + 1.0, 0]); k.quad('plain', 0x174435, [e * 0.72, y, o], [e * 0.72, y, 0], [0, y + 1.0, 0], [0, y + 1.0, o]); k.bar('snow', SNOW, [e * 0.72, y + 0.1, o / 2], [0, y + 1.12, o / 2], o, 0.1); }
    hoist(k, 0, y + 0.1, { w: 0.3, color: GREEN, out: 1.25 });
    for (const x of [-0.68, 0.68]) k.box('plain', GREEN, x, 3.7, 0.04, 0.12, 8.4, 0.08, 's');
    sign(k, s, 'LONDON', 0, 2.95, 0.03, 1.9, 0.36, '#2c332f');
  },
};
const gable3 = (plot: Plot, eave: number, ridge: number, wall: number, shop: boolean): House => {
  const H = eave - plot.ground, xs = [-1.95, 1.95], floors = [5.75, 7.95];
  return {
    plot, eave, ridge, wall, roof: { f: 0 }, gable: { peak: ridge - plot.ground + 0.45, cap: 0.62, coping: wall }, frame: 0x30383a,
    rows: [
      ...floors.map((y): Row => ({ xs: [0], y, w: 0.95, h: 1.8, arch: 0.4, cols: 2, rows: 3, sill: null })), { xs: [0], y: 10.15, w: 0.9, h: 1.35, arch: 0.4, cols: 2, rows: 2 }, { xs: [0], y: 12.1, w: 0.55, h: 0.4, arch: 0.28, cols: 1, rows: 1, sill: null },
      { xs: [0], y: 3.6, w: 1.5, h: 1.75, cols: 3, rows: 2, sill: null }, ...[4.05, 6.35, 8.6].map((y): Row => ({ xs: y > H - 2 ? [-1.75, 1.75] : xs, y, w: 0.58, h: 1.05, arch: 0.28, cols: 2, rows: 3 })),
      ...(shop ? [{ xs: [-2.0, 0, 2.0], y: 0.35, w: 1.75, h: 2.15, cols: 3, rows: 2, fill: 'lit', sill: null } as Row] : [{ xs, y: 0.95, w: 0.62, h: 1.65, arch: 0.3, cols: 2, rows: 4 }, { xs: [0], y: 0, w: 1.45, h: 2.6, arch: 0.18, fill: 'door', color: GREEN, sill: null } as Row]),
    ],
    anchors: [{ y: 5.35, xs: [-2.75, -1.1, 1.1, 2.75] }, { y: 7.55, xs: [-2.75, -0.95, 0.95, 2.75] }, { y: 9.75, xs: [-2.2, -0.9, 0.9, 2.2] }],
    bands: [{ y: shop ? 2.65 : 3.1, h: shop ? 0.55 : 0.2, color: shop ? 0x4b3d35 : 0xa99a86, out: 0.12 }], plinth: { h: shop ? 0.35 : 0.55, color: 0x7f7468 },
    extra: (k) => {
      for (const y of floors) loading(k, 0, y, 0.95, 0x2f3a38);
      loading(k, 0, 3.6, 1.5, 0x2f3a38);
      if (!shop) { k.box('plain', WHITE, 0, 1.55, -0.18, 1.3, 0.75, 0.05, 's'); for (const e of [-1, 1]) for (const [x, w] of [[1.1, 0.7], [2.68, 0.8]]) k.box('plain', 0xa08c79, e * x, 0.55, 0.02, w, 2.55, 0.04, 's'); }
    },
  };
};
const h22 = gable3(P.H22, 12.9, 17.1, 0xa65a42, true), h23a = gable3(P.H23a, 12.7, 16.9, 0x8f5f4a, false), h23b = gable3(P.H23b, 12.7, 16.7, 0x9a5b45, false);
const h24: House = {
  plot: P.H24, eave: 12.9, ridge: 16.0, wall: 0xa7a59b, mat: 'plain', roof: { f: 2.8, color: SLATE, b: 2.8 }, cornice: { h: 0.22, out: 0.4 },
  rows: [{ xs: [-1.95, 0], y: 0.6, w: 1.55, h: 2.35, cols: 1, rows: 1 }, { xs: [1.95], y: 0.1, w: 1.35, h: 2.8, fill: 'dark', cols: 6, rows: 1, sill: null }, ...[3.95, 6.75].map((y): Row => ({ xs: [-1.95, 1.95], y, w: 1.55, h: 2.05, cols: 1, rows: 2 })), ...[3.65, 6.45].map((y): Row => ({ xs: [0], y, w: 1.25, h: 2.35, cols: 2, rows: 1, sill: null })), { xs: [-1.95, 0, 1.95], y: 9.35, w: 1.5, h: 0.7, cols: 1, rows: 1 }],
  bands: [3.2, 6.05, 8.95].map((y) => ({ y, h: 0.28, color: 0x8f8d84, out: 0.08 })),
  extra: (k) => { for (const x of [-3.0, -0.95, 0.95, 3.0]) k.box('plain', 0x8f8d84, x, 0, 0.06, 0.2, 9, 0.12, 's'); for (const y of [3.65, 6.45]) k.railing([[-0.8, y, 0.25], [0.8, y, 0.25]], { h: 0.95, step: 0.2, rails: 1, t: 0.03, color: 0xdcdcd6 }); },
};
const h25: House = {
  plot: P.H25, eave: 15.0, ridge: 17.9, wall: 0xb3a47c, roof: { f: 3, color: SLATE, b: 2.5 }, cornice: { h: 0.35, out: 0.55 }, chimney: [{ x: 0.2, z: -4, h: 1.1 }],
  rows: [{ xs: [-1.55, 0], y: 0.8, w: 1.2, h: 1.9, cols: 1, rows: 2 }, { xs: [1.6], y: 0, w: 1.15, h: 2.6, fill: 'door', color: 0x2a2c2b, sill: null }, { xs: [-1.6, 0, 1.6], y: 3.8, w: 1.3, h: 1.9, cols: 1, rows: 2 }, { xs: [-1.6, 0, 1.6], y: 6.8, w: 1.3, h: 1.9, cols: 1, rows: 2 }, { xs: [-1.6, 0, 1.6], y: 9.9, w: 1.3, h: 1.3, cols: 1, rows: 1 }], plinth: { h: 0.45, color: 0x77746a },
};
const h26: House = {
  plot: P.H26, eave: 13.7, ridge: 18.2, wall: 0x93564a, roof: { f: 4, color: RED, back: [-3.6, 6.4] }, cornice: { h: 1.75, out: 0.65 }, chimney: [{ x: 0.2, z: -5, w: 1.5, h: 1.6 }],
  rows: [cheeks(0.75, 2.5, 1.45, [0.1, 2.85], { cols: 1, rows: 1 }), cheeks(3.45, 2.1, 1.45, [-2.7, 0.1, 2.85], { cols: 2, rows: 1 }), cheeks(6.2, 2.85, 1.45, [-2.7, 0.1, 2.85], { cols: 2, rows: 2 })],
  door: { x: -2.7, y: 0.25, w: 1.35, h: 2.1, color: 0x23292a, top: 0.55, surround: undefined, rail: false }, anchors: [{ y: 5.75, xs: [-4.1, -1.3, 1.5, 4.1] }], plinth: { h: 0.45, color: 0x8a8680 },
  extra: (k, h) => {
    k.box('plain', 0xb7b2a6, -2.7, 3.2, 0.14, 1.9, 0.16, 0.28);
    for (const x of [-2.7, 0.1, 2.85]) { k.box('glass', 0x26313d, x, h - 1.3, 0.09, 1.35, 0.78, 0.02, 's'); k.box('plain', WHITE, x, h - 1.3, 0.105, 0.06, 0.78, 0.02, 's'); }
    for (const x of [-4.2, -1.3, 1.5, 4.2]) k.box('plain', WHITE, x, h - 1.75, 0.22, 0.34, 1.5, 0.44, 's');
  },
};
const h27: House = guess(P.H27, 16.2, 16.2, { wall: 0xe2dcc8, plaster: true, floors: 4, n: 3, door: 0x4a4f52, cornice: { h: 0.3 } });
const h28 = guess(P.H28, 14.0, 14.0, { wall: 0xd8d4c8, plaster: true, floors: 4, n: 2, door: 0x3a4a56 }), h29 = guess(P.H29, 12.5, 15.2, { wall: 0xa06a5a, floors: 3, front: 1.6, b: 0.3, door: 0x23382f, roofColor: SLATE });
const h30 = guess(P.H30, 12.1, 15.6, { wall: 0xb9b19c, plaster: true, floors: 3, front: 3, door: 0x45342a }), h31 = guess(P.H31, 11.8, 14.4, { wall: 0xecebe4, plaster: true, floors: 3, front: 2.4, door: 0x222c34, roofColor: SLATE });
const h32 = guess(P.H32, 13.8, 17.5, { wall: 0x9a4c3c, floors: 3, n: 4, front: 3.4, b: 3, lower: 1, door: 0x3a2a22, roofColor: SLATE, dormer: { x: 0, w: 1.4, h: 1.5 } });
const h33 = guess(P.H33, 12.2, 14.6, { wall: 0x93392e, floors: 3, front: 2.4, lower: 1, trim: 0xf1ede2, door: 0x2d4456 });
const h34: House = { ...guess(P.H34, 11.7, 12.9, { wall: 0x6f5a4e, floors: 3, n: 3, front: 1.4 }), rows: [{ xs: [0], y: 0.1, w: 1.3, h: 2.5, fill: 'dark', cols: 2, rows: 1, sill: null }, { xs: [0], y: 3.3, w: 1.2, h: 2.2, cols: 2, rows: 2, sill: null }, { xs: [0], y: 6.2, w: 1.2, h: 1.7, cols: 2, rows: 2 }, { xs: [-1.55, 1.55], y: 3.6, w: 0.7, h: 1.4, cols: 1, rows: 2 }, { xs: [-1.55, 1.55], y: 6.3, w: 0.7, h: 1.4, cols: 1, rows: 2 }], door: { x: -1.6, y: 0.2, w: 0.85, h: 2.2, color: 0x3d4a50, rail: false } };
const h35: House = {
  plot: P.H35, eave: 14.1, ridge: 16.4, wall: 0xe9e7e0, mat: 'plain', roof: { f: 3, color: SLATE, b: 2 }, cornice: { h: 0.7, brackets: 4 },
  rows: [{ xs: [-2.85, 0, 2.85], y: 4.6, w: 2.1, h: 2.9, cols: 3, rows: 2 }, { xs: [-2.85, 0, 2.85], y: 8.5, w: 2.0, h: 1.35, cols: 3, rows: 1 }, { xs: [-2.6, 1.3], y: 0.15, w: 3.3, h: 2.6, fill: 'shutter', color: 0xd9d8d2, sill: null }, { xs: [3.7], y: 0.1, w: 0.95, h: 2.4, fill: 'door', color: 0x3f474c, sill: null }],
  bands: [{ y: 3.4, h: 0.4, color: 0xf6f4ee, out: 0.2 }], extra: (k, h) => { for (const x of [-4.25, -1.42, 1.42, 4.25]) k.box('plain', 0xf6f4ee, x, 3.8, 0.08, 0.42, h - 4.5, 0.16, 's'); k.railing([[-4.1, 3.85, 0.2], [4.1, 3.85, 0.2]], { h: 0.8, step: 0.4, rails: 1, t: 0.03, color: 0xb9bdbd }); },
};

// ---- Lage der A ----------------------------------------------------------------------------------------------------

const DARK = 0x5b4840, SPECK = 0xeee9dc;
const l1: House = {
  plot: P.L1, eave: 13.2, ridge: 19.2, wall: DARK, roof: { f: 3.4, b: 3.4, side: 1.2, front: SLATE, color: SLATE, back: [-6.2, 4.2] }, cornice: { h: 0.3, out: 0.35 },
  rows: [
    { xs: [-3.9], y: 0.3, w: 2.2, h: 2.75, arch: 0.9, cols: 3, rows: 2 }, { xs: [-0.6, 0.75, 2.1], y: 1.1, w: 1.05, h: 1.95, arch: 0.5, cols: 1, rows: 2 }, { xs: [4.6], y: 0.2, w: 1.1, h: 2.4, fill: 'door', color: 0x2d3a3a, sill: null },
    cheeks(4.35, 1.9, 1.15, [-4.0, -0.35, 1.75], { cols: 3, rows: 2 }), cheeks(4.6, 1.6, 0.75, [4.6], { cols: 2, rows: 2 }), cheeks(7.7, 1.9, 1.15, [-4.0], { cols: 3, rows: 2 }), cheeks(7.4, 2.5, 1.5, [0.7], { cols: 3, rows: 3 }),
  ],
  bands: [{ y: 3.55, h: 0.18, color: SPECK, out: 0.1 }, { y: 7.0, h: 0.12, color: SPECK, out: 0.04 }], plinth: { h: 0.35, color: 0x77736c },
  extra: (k, h) => {
    // Round-topped hoist gable rising out of the eaves.
    k.at(0.7, 0, 0.12, 0, () => {
      const R = 2.15, c = h + 1.5, o: [number, number][] = [[-R, h - 1.2], [R, h - 1.2]];
      for (let i = 0; i <= 14; i++) o.push([R * Math.cos((Math.PI * i) / 14), c + R * Math.sin((Math.PI * i) / 14)]);
      k.wall('brick', DARK, o, [{ x: -0.55, y: h - 0.15, w: 1.1, h: 2.2, arch: 0.5, fill: 'lit', cols: 2, rows: 3 }]);
      for (let i = 0; i < 14; i++) {
        const a = (Math.PI * i) / 14, b = (Math.PI * (i + 1)) / 14, p = (t: number): [number, number, number] => [R * Math.cos(t), c + R * Math.sin(t), -0.45];
        k.bar('plain', SPECK, p(b), p(a), 1.1, 0.2);
        if (i > 1 && i < 12) k.bar('snow', SNOW, [p(b)[0], p(b)[1] + 0.1, -0.45], [p(a)[0], p(a)[1] + 0.1, -0.45], 1.0, 0.08);
      }
      k.box('brick', DARK, 0, h, -1.4, R * 1.9, 2.6, 2.4, 'nbt');
      k.cylinder('plain', SPECK, 0, c + R, -0.4, 0.22, 0.4, 8); k.at(0, c + R + 0.62, -0.4, 0, () => k.lathe('plain', SPECK, [[0, -0.28], [0.26, -0.1], [0.28, 0.08], [0, 0.3]], 8));
      hoist(k, 0, h + 2.55, { w: 0.9, color: 0x3c4a4c });
    });
    // Light blocks at the window heads.
    for (const [x, y, w] of [[-4.0, 6.25, 1.15], [-0.35, 6.25, 1.15], [1.75, 6.25, 1.15], [-4.0, 9.6, 1.15]]) for (const e of [-1, 0, 1]) k.box('plain', SPECK, x + e * w * 0.55, y + 0.12, 0.03, 0.24, 0.3, 0.05, 's');
    for (const x of [-2.1, 3.5]) k.box('plain', 0xb8bcb8, x, 0.3, 0.08, 0.1, h - 0.6, 0.1, 's');
  },
};
const GREY = 0x73776f;
const l1b: House = {
  plot: P.L1b, eave: 10.9, ridge: 14.5, wall: GREY, mat: 'plain', roof: { f: 2.1, b: 0.3, side: 0.3, color: SLATE, back: [-7.4, 1.8] }, cornice: { h: 0.5 },
  rows: [cheeks(0.6, 2.1, 2.1, [1.6], { cols: 4, rows: 2, fill: 'lit' }), cheeks(0.5, 2.0, 1.0, [-2.5], { cols: 2, rows: 2 }), cheeks(3.65, 2.3, 1.1, even(4, 1.55), { cols: 1, rows: 2 }), cheeks(6.5, 1.3, 1.05, even(4, 1.55), { cols: 1, rows: 1 })],
  door: { x: -0.7, y: 0.15, w: 1.05, h: 2.3, color: 0xe5e3da, surround: WHITE }, bands: [{ y: 3.1, h: 0.2, color: WHITE, out: 0.12 }], dormer: { x: 0.3, w: 1.6, h: 1.9 },
};
const TEAL = 0x3f7d76, WB = 0xa04a30;
const l2: House = {
  plot: P.L2, eave: 19.8, ridge: 19.8, wall: WB, rows: [
    ...[3.4, 6.7, 10.0, 13.3, 15.9].map((y, i): Row => ({ xs: [-2.0], y, w: 0.95, h: i === 4 ? 1.9 : 2.3, cols: 2, rows: 3, sill: null, frame: 0x34504c })),
    ...[3.7, 6.9, 10.2, 13.5].map((y): Row => ({ xs: even(4, 0.88, 1.2), y, w: 0.56, h: 1.85, cols: 1, rows: 4, sill: 0xd9d2c2, frame: WHITE })),
    { xs: [-2.0], y: 0, w: 1.4, h: 2.7, fill: 'door', color: 0x6d2f26, sill: null }, { xs: [0.4, 2.0], y: 0.5, w: 1.35, h: 2.1, fill: 'lit', cols: 2, rows: 1 },
  ],
  bands: [{ y: 2.95, h: 0.18, color: 0xc9c2b3, out: 0.12 }], plinth: { h: 0.4, color: 0x6c655c },
  extra: (k, h, s) => {
    for (const y of [3.4, 6.7, 10.0, 13.3, 15.9]) { for (const e of [-1, 1]) k.box('plain', TEAL, -2.0 + e * 0.74, y, 0.05, 0.48, 2.2, 0.07, 's'); k.box('plain', 0xd9d2c2, -2.0, y + 2.35, 0.03, 1.2, 0.16, 0.06, 's'); loading(k, -2.0, y, 0.95, TEAL); }
    // The hoist bay ends in a round top above the parapet.
    k.at(-2.0, h, 0.06, 0, () => {
      const R = 1.08, o: [number, number][] = [[-R, -2.2], [R, -2.2], [R, 0.4]];
      for (let i = 0; i <= 10; i++) o.push([R * Math.cos((Math.PI * i) / 10), 0.4 + R * Math.sin((Math.PI * i) / 10)]);
      k.wall('brick', WB, o.map(([x, y]) => [x, Math.max(y, 0)]));
      k.box('brick', WB, 0, 0, -1.2, 2 * R, 0.4, 2.3, 'nb');
      for (let i = 0; i < 10; i++) { const a = (Math.PI * i) / 10, b = (Math.PI * (i + 1)) / 10; k.bar('plain', 0xcfc6b2, [R * Math.cos(b), 0.4 + R * Math.sin(b), -0.25], [R * Math.cos(a), 0.4 + R * Math.sin(a), -0.25], 0.65, 0.16); }
      k.box('snow', SNOW, 0, 0.4 + R, -0.25, 1.1, 0.12, 0.6); k.box('brick', WB, 0, 0.4, -1.1, 1.5, 0.75, 1.6, 'nb'); k.snow(0, 1.15, -1.1, 1.6, 1.7);
      hoist(k, 0, 0.2, { w: 0.95, color: TEAL });
    });
    k.box('plain', 0xc9c2b3, 1.05, h, 0, 4.1, 0.16, 0.36); k.snow(1.05, h + 0.16, 0, 4.1, 0.36, 0.12);
    sign(k, s, 'DEKKLEEDEN', 1.2, h - 0.75, 0.04, 3.5, 0.6, '#e9dcc2', '#7c2f22');
    // Painted advertisement on the south wall, above the lower neighbour.
    k.at(-3.3, 0, -3.6, -Math.PI / 2 - 0.04, () => { k.box('plain', 0xf0eee6, 0, 13.0, 0.03, 6.2, 4.3, 0.06, 's'); sign(k, s, ['GEBR.', 'WATERBORG', 'DEKKLEEDEN', 'MARKIEZEN', 'TENTEN'], 0, 15.15, 0.08, 5.9, 4.1, '#7a3026', undefined, 'right'); });
  },
};
const l3: House = {
  plot: P.L3, eave: 15.2, ridge: 15.2, wall: 0x7d4a3a, rows: [
    ...[3.2, 6.1, 9.0].map((y): Row => ({ xs: [0.1], y, w: 1.15, h: 2.3, arch: 0.4, cols: 2, rows: 3, sill: null })), ...[3.7, 6.6, 9.5].map((y): Row => ({ xs: [-1.75, 1.85], y, w: 0.7, h: 1.3, arch: 0.3, cols: 2, rows: 2 })),
    { xs: [-1.5, 0.1, 1.7], y: 0.3, w: 1.25, h: 2.3, fill: 'lit', cols: 2, rows: 1, sill: null }], cornice: { h: 0.4, color: 0xcfc6b2, out: 0.3 }, bands: [{ y: 2.75, h: 0.18, color: 0xb9ab95, out: 0.1 }],
  extra: (k) => { for (const y of [3.2, 6.1, 9.0]) loading(k, 0.1, y, 1.15, 0x3a4543); },
};
const l4 = guess(P.L4, 12.1, 15.2, { wall: 0x8a5040, floors: 3, front: 1.6, b: 0.3, lower: 1, door: 0x3a2a24, roofColor: SLATE, dormer: { x: 0, w: 2.6, h: 1.4 } });
l4.roof = { f: 1.6, b: 0.3, side: 0.3, color: SLATE, back: [-3.4, 3.3] };

const VG = 0x1f5a50, VB = 0xa85a3f, vf = [3.15, 5.5, 7.85, 10.2, 12.55];
const l5n: House = {
  plot: P.L5n, eave: 18.4, ridge: 18.4, wall: VB, frame: 0x24403c, rows: [
    ...vf.map((y): Row => ({ xs: [-3.55, 2.5], y, w: 1.1, h: 1.85, arch: 0.22, cols: 2, rows: 3, sill: null })),
    { xs: [-3.55, 2.5], y: 0, w: 1.7, h: 2.5, arch: 0.3, fill: 'lit', cols: 3, rows: 2, sill: null, depth: 0.25 },
    ...[3.45, 5.8, 8.15].map((y): Row => ({ xs: [-5.15, -1.85, 0.75, 4.7], y, w: 0.72, h: 0.95, cols: 1, rows: 1, frame: 0xe4dfd2 })), ...[10.5, 12.9].map((y): Row => ({ xs: [0.75, 4.7], y, w: 0.72, h: 0.95, cols: 1, rows: 1, frame: 0xe4dfd2 })),
    ...[10.55, 12.95].map((y): Row => ({ xs: [-5.15, -1.85], y, w: 0.75, h: 0.75, arch: 0.37, cols: 2, rows: 1, sill: null })), { xs: [-5.15, -1.85, 0.75, 4.7], y: 0.9, w: 0.7, h: 1.4, cols: 1, rows: 2, frame: 0xe4dfd2 },
  ],
  bands: [{ y: 7.6, h: 0.1, color: 0x9a5038, out: 0.05 }, { y: 15.1, h: 0.14, color: 0xb98a6a, out: 0.08 }], plinth: { h: 0.4, color: 0x6f5248 },
  side: { e: 1, rows: [3.45, 5.8, 8.15, 10.5, 12.9].map((y): Row => ({ xs: [-7, -3.5, 0, 3.5, 7], y, w: 0.72, h: 0.95, cols: 1, rows: 1 })) },
  anchors: [5.1, 9.8, 12.2].map((y) => ({ y, xs: [-4.5, -2.6, 1.6, 3.4] })),
  extra: (k, h) => {
    for (const x of [-3.55, 2.5]) { for (const y of vf) { k.box('plain', VG, x, y - 0.42, 0.05, 1.35, 0.4, 0.1, 's'); k.box('metal', IRON, x, y + 0.85, 0.05, 1.15, 0.05, 0.05, 's'); } k.box('plain', VG, x, 2.55, 0.12, 1.9, 0.28, 0.24, 's'); hoist(k, x, h - 1.9, { w: 0.85, color: 0x4b5552, out: 1.4 }); }
    k.box('plain', 0xb98a6a, 0, h, -0.1, 12, 0.2, 0.5); k.snow(0, h + 0.2, -0.1, 12, 0.5, 0.14);
    // The name board; the photo is too coarse to read it, so it stays blank.
    k.box('plain', 0xf1eee6, -0.5, 2.78, 0.06, 4.0, 0.5, 0.1, 's'); k.box('snow', SNOW, -0.5, 3.28, 0.06, 4.0, 0.05, 0.1, 'sb');
  },
};
const l5s: House = {
  plot: P.L5s, eave: 19.2, ridge: 19.2, wall: 0x9d543b, frame: 0x24403c, rows: [
    ...vf.map((y): Row => ({ xs: [0], y, w: 1.05, h: 1.85, arch: 0.22, cols: 2, rows: 3, sill: null })), { xs: [0], y: 0, w: 1.6, h: 2.5, arch: 0.3, fill: 'lit', cols: 3, rows: 2, sill: null, depth: 0.25 },
    ...[0.9, 3.45, 5.8, 8.15, 10.5, 12.9].map((y): Row => ({ xs: [-1.85, 1.85], y, w: 0.65, h: 1.05, arch: 0.15, cols: 1, rows: 2, frame: 0xe4dfd2 }))],
  plinth: { h: 0.4, color: 0x6f5248 },
  extra: (k, h) => {
    for (const y of vf) { k.box('plain', VG, 0, y - 0.42, 0.05, 1.3, 0.4, 0.1, 's'); k.box('metal', IRON, 0, y + 0.85, 0.05, 1.1, 0.05, 0.05, 's'); } k.box('plain', VG, 0, 2.55, 0.12, 1.8, 0.28, 0.24, 's');
    hoist(k, 0, 15.2, { w: 0.85, color: 0x4b5552, out: 1.4 });
    // Corbel table under the parapet.
    for (const x of even(9, 0.64)) k.box('brick', 0x9d543b, x, h - 1.05, 0.09, 0.34, 0.5, 0.18, 's');
    k.box('brick', 0x9d543b, 0, h - 0.55, 0.1, 5.9, 0.6, 0.2, 's'); k.snow(0, h + 0.05, 0, 5.9, 0.45, 0.14);
  },
};
const l8: House = {
  plot: P.L8, eave: 8.7, ridge: 11.8, wall: 0xb0603f, roof: { f: 0, b: 0 }, gable: { peak: 10.35, cap: 0.5, coping: 0xb98f72 },
  rows: [cheeks(0.8, 2.1, 1.05, [-0.1, 1.7], { cols: 2, rows: 3 }), cheeks(3.9, 1.9, 1.05, [-1.75, -0.1, 1.7], { cols: 2, rows: 3 }), cheeks(6.7, 1.35, 0.8, [0], { cols: 2, rows: 2 })], door: { x: -1.75, y: 0.2, w: 0.95, h: 2.1, color: 0x22423a, top: 0.45, surround: WHITE },
};
const MB = 0x8a4634, YF = 0xd9c988;
const l9: House = {
  plot: P.L9, eave: 11.6, ridge: 11.6, wall: MB, frame: YF, rows: [
    ...[0.95, 3.95, 6.9].map((y): Row => ({ xs: [-7.0, 7.0], y, w: 2.7, h: 1.6, cols: 3, rows: 1, sill: 0xd8cfae })),
    { xs: [-3.1, 3.1], y: 0.95, w: 2.4, h: 1.6, cols: 3, rows: 1 }, { xs: [-3.1, 3.1], y: 3.95, w: 2.4, h: 1.6, cols: 3, rows: 1, sill: null }, { xs: [0], y: 3.2, w: 2.2, h: 2.35, cols: 4, rows: 1, sill: null, depth: 0.5 },
    { xs: [-1.0, 1.0], y: 0.35, w: 1.0, h: 2.2, fill: 'door', color: 0x5b3325, sill: null, depth: 0.7 }, { xs: [-3.0, 0, 3.0], y: 6.2, w: 2.5, h: 2.3, cols: 3, rows: 1, sill: null, depth: 0.7 },
  ],
  plinth: { h: 0.35, color: 0x4d3a34 },
  extra: (k, h) => {
    // Long brick balconies and thin white slabs: the horizontal lines of 1933.
    for (const y of [3.05, 6.0]) { k.box('brick', 0x7c3d2d, 0, y, 0.35, 9.2, 0.95, 0.7, 's'); k.snow(0, y + 0.95, 0.35, 9.2, 0.7, 0.14); }
    for (const y of [5.65, 8.6]) { k.box('plain', 0xe9e3cf, 0, y, 0.4, 9.6, 0.14, 0.8, 's'); k.snow(0, y + 0.14, 0.4, 9.6, 0.78, 0.12); }
    for (const x of [-7, 7]) for (const y of [2.6, 5.6, 8.55]) k.box('plain', 0xe9e3cf, x, y, 0.08, 2.9, 0.12, 0.16, 's');
    for (const x of [-5.05, 5.05]) { k.box('brick', 0x7c3d2d, x, 0, 0.18, 0.95, h + 0.75, 0.9, 'b'); k.snow(x, h + 0.75, 0.18, 0.95, 0.9, 0.16); for (const e of [-0.2, 0.2]) k.cylinder('plain', 0x7a4a3a, x + e, h + 0.75, 0.05, 0.11, 0.4, 6); }
    k.box('plain', 0xa79f90, 0, h, -0.05, 17.3, 0.12, 0.45); k.snow(0, h + 0.12, -0.05, 17.3, 0.45, 0.12);
    k.box('plain', STONE, 0, -0.3, 0.5, 3.2, 0.5, 1.0); k.box('snow', SNOW, 0, 0.2, 0.55, 3.1, 0.05, 0.85, 'b');
  },
};
const l11: House = {
  plot: P.L11, eave: 9.4, ridge: 9.4, wall: 0xa8583f, rows: [cheeks(4.0, 1.9, 1.15, [-2.3], { cols: 2, rows: 2 }), cheeks(4.0, 1.9, 2.3, [1.1], { cols: 4, rows: 2 }), { xs: [-0.35, 1.05, 2.45], y: 0.8, w: 1.05, h: 2.1, arch: 0.35, cols: 2, rows: 2 }, { xs: [-2.3], y: 0.1, w: 1.15, h: 2.7, arch: 0.4, fill: 'door', color: 0x24324a, sill: null }],
  bands: [{ y: 3.35, h: 0.14, color: SPECK, out: 0.05 }], plinth: { h: 0.4, color: 0x77695f },
  extra: (k, h) => {
    // Shallow relieving arches and light blocks in the parapet.
    for (const [x, R] of [[-2.3, 0.8], [1.1, 1.5]]) for (let i = 0; i < 8; i++) { const a = (Math.PI * i) / 8, b = (Math.PI * (i + 1)) / 8; k.bar('brick', 0x7f3f2d, [x + R * Math.cos(b), 6.0 + R * 0.55 * Math.sin(b), 0.02], [x + R * Math.cos(a), 6.0 + R * 0.55 * Math.sin(a), 0.02], 0.1, 0.24); }
    for (const x of [-3.35, -1.2, 3.35]) k.box('plain', SPECK, x, h - 0.65, 0.05, 0.4, 0.55, 0.12, 's');
    k.box('plain', 0xc9b9a0, 0, h, -0.05, 7.1, 0.14, 0.4); k.snow(0, h + 0.14, -0.05, 7.1, 0.4, 0.12);
  },
};
const l12: House = {
  plot: P.L12, eave: 16.0, ridge: 19.75, wall: 0x9b4f38, roof: { f: 1.5, b: 0.5, side: 1.5, color: SLATE, back: [-9.4, 7.0] }, cornice: { h: 0.35, color: 0x5c4c42, out: 0.4 },
  rows: [cheeks(0.95, 1.7, 0.85, even(9, 2.02).filter((_, i) => i !== 4), { cols: 1, rows: 2 }), ...[3.7, 6.2, 8.65, 11.05].map((y): Row => ({ xs: even(9, 2.02), y, w: 0.72, h: 1.6, arch: 0.15, cols: 2, rows: 3, frame: 0x3a3532 }))],
  door: { x: 0, y: 0.2, w: 1.3, h: 2.4, color: 0x2c3a36, surround: 0xc9b9a0 }, plinth: { h: 0.7, color: 0x5b4a44 },
  side: { e: 1, rows: [3.7, 6.2, 8.65, 11.05].map((y): Row => ({ xs: [-3.3, -1.1, 1.1, 3.3], y, w: 0.72, h: 1.6, arch: 0.15, cols: 2, rows: 2, frame: 0x3a3532 })) },
  bands: [{ y: 3.15, h: 0.12, color: 0x7f3f2d, out: 0.06 }],
  extra: (k, h) => {
    // Roof lights in the mansard; they lie in the slope.
    const s = Math.atan2(19.75 - 16.0, 1.5);
    for (const x of even(5, 3.3)) k.at(x, h + 1.7, -0.68 + 0.16, 0, () => { k.box('plain', 0xaeb6bf, 0, -0.65, 0, 0.95, 1.3, 0.12); k.quad('window-lit', 0xffe2b8, [-0.38, -0.55, 0.07], [0.38, -0.55, 0.07], [0.38, 0.55, 0.07], [-0.38, 0.55, 0.07], [[0, 0], [1, 0], [1, 1], [0, 1]]); }, s - Math.PI / 2);
  },
};
const OLIVE = 0x4c5240, crest = (k: Kit, xs: number[], ys: number[], w: number): void => {
  // Carved shell above each window of the cream double house.
  for (const x of xs) for (const y of ys) { k.box('plain', OLIVE, x, y, 0.08, w + 0.4, 0.1, 0.16, 's'); k.box('plain', OLIVE, x, y + 0.1, 0.06, 0.62, 0.18, 0.1, 's'); k.box('plain', 0xe7e1c8, x, y + 0.16, 0.12, 0.28, 0.24, 0.06, 's'); k.box('snow', SNOW, x, y + 0.1, 0.09, w + 0.36, 0.04, 0.14, 'sb'); }
};
const cream = (plot: Plot, eave: number, ridge: number, dark: boolean): House => {
  const s = plot.w / 3, xs = [-s, 0, s].map((x) => x * 0.97), w = 1.15, ground = dark ? xs : xs.slice(1), c = 0xe4dfc2;
  return {
    plot, eave, ridge, wall: c, mat: 'plain', sideWall: 0xcfc9ae, frame: 0x2e3430, roof: { f: 2.8, color: dark ? SLATE : RED, front: SLATE }, cornice: { h: 0.6, color: dark ? 0x2f3230 : 0xe9e4cc, out: 0.5 },
    rows: [{ xs: ground, y: 0.95, w, h: 2.75, cols: 2, rows: 3, casing: OLIVE, sill: OLIVE }, { xs, y: 4.45, w, h: 2.35, cols: 2, rows: 3, casing: OLIVE, sill: OLIVE }],
    door: dark ? undefined : { x: xs[0], y: 0.2, w: 1.05, h: 2.4, color: 0x20262a, top: 0.75, surround: OLIVE }, plinth: { h: 0.55, color: 0xd9d3b6 },
    chimney: [{ x: 0, z: -3.4, w: 0.5, h: 0.95 }], side: dark ? { e: -1, rows: [
      { xs: [-1.5, 1.4], y: 0.95, w: 1.05, h: 2.55, cols: 2, rows: 3, casing: OLIVE, sill: OLIVE },
      { xs: [-1.5, 1.4], y: 4.45, w: 1.05, h: 2.15, cols: 2, rows: 3, casing: OLIVE, sill: OLIVE },
    ] } : undefined,
    extra: (k) => { crest(k, ground, [3.82], w); crest(k, xs, [6.9], w); k.box('plain', OLIVE, 0, 0.55, 0.045, plot.w, 0.09, 0.09, 's'); },
  };
};
const l13 = cream(P.L13, 9.75, 12.2, true), l14 = cream(P.L14, 9.95, 12.3, false);
const l15: House = {
  plot: P.L15, eave: 13.1, ridge: 13.1, wall: 0x8f3d2b, frame: 0x2d3b52, rows: [{ xs: [-1.45], y: 0.1, w: 1.5, h: 3.2, fill: 'door', color: 0x232d4a, sill: null }, { xs: [1.2], y: 0.9, w: 2.4, h: 2.3, cols: 3, rows: 2 }, { xs: [-1.45, 1.35], y: 4.3, w: 1.6, h: 2.1, cols: 2, rows: 2 }, { xs: [-1.45, 1.35], y: 7.6, w: 1.6, h: 2.0, cols: 2, rows: 2 }],
  cornice: { h: 0.25, color: 0xb9ab95, out: 0.2 }, chimney: [{ x: -2.3, z: -1.5, w: 0.7, h: 1.6 }], plinth: { h: 0.4, color: 0xb9b2a4 },
};
const l16 = guess(P.L16, 11.6, 11.6, { wall: 0x7e4b3c, floors: 3, door: 0x3a2f2a, cornice: { h: 0.45 } }), l17 = guess(P.L17, 9.2, 12.3, { wall: 0xd9d3c0, plaster: true, floors: 2, front: 2.6, door: 0x254038 });
const l18: House = { ...guess(P.L18, 6.7, 9.3, { wall: 0x96503c, floors: 1, front: 0, door: 0x35454b, doorLeft: true }), cornice: undefined, gable: { peak: 7.8, cap: 0.5, coping: 0xb98f72 } };
l18.rows = [...l18.rows, cheeks(4.55, 1.4, 1.0, [0], { cols: 2, rows: 2 })];
const l19 = guess(P.L19, 14.6, 17.4, { wall: 0x80503f, floors: 4, n: 5, front: 3.2, b: 3, door: 0x1f3a2f, roofColor: SLATE });
l19.roof = { f: 3.2, b: 3.2, side: 3.2, color: SLATE };

const l21: House = {
  plot: P.L21, eave: 13.6, ridge: 17.0, wall: 0x95462f, roof: { f: 0 }, gable: { shoulder: 12.0, peak: 15.4, flare: 0.75, cap: 0.6, coping: 0x7f3a28 }, frame: 0x3d5a4c,
  rows: [
    { xs: [0], y: 0, w: 1.4, h: 2.8, arch: 0.3, fill: 'door', color: 0x24483a, sill: null }, hatch(0, 3.55, 1.15, 2.3, 0x24483a), hatch(0, 6.55, 1.15, 2.3, 0x24483a), { xs: [0], y: 9.55, w: 1.1, h: 2.4, cols: 2, rows: 3, sill: null },
    ...[0.95, 4.0, 6.85].map((y): Row => ({ xs: [-2.35, 2.35], y, w: 1.15, h: 1.65, arch: 0.2, cols: 3, rows: 3 })), { xs: [-2.35, 2.35], y: 10.0, w: 1.0, h: 1.0, arch: 0.5, cols: 2, rows: 1, sill: null },
  ],
  bands: [{ y: 3.1, h: 0.16, color: 0x7f3a28, out: 0.08 }, { y: 9.15, h: 0.12, color: 0x7f3a28, out: 0.05 }], plinth: { h: 0.5, color: 0x5d3b31 },
  extra: (k) => {
    for (const x of [-3.5, -1.15, 1.15, 3.5]) k.box('brick', 0x95462f, x, 0.5, 0.07, 0.42, x * x > 4 ? 11.4 : 12.3, 0.14, 's');
    for (const x of [-2.35, 2.35]) k.at(x, 10.5, 0.03, 0, () => { for (let i = 0; i < 14; i++) { const a = (Math.PI * i) / 7, b = (Math.PI * (i + 1)) / 7; k.bar('brick', 0x7f3a28, [0.6 * Math.cos(b), 0.6 * Math.sin(b), 0], [0.6 * Math.cos(a), 0.6 * Math.sin(a), 0], 0.06, 0.2); } });
    loading(k, 0, 9.55, 1.1, 0x24483a); hoist(k, 0, 12.6, { w: 0.85, color: 0x2a3431 });
  },
};
const bow = (plot: Plot, wall: number, seed: number): House => ({
  ...guess(plot, 11.0, 12.9, { wall, floors: 3, front: 0.9, b: 0.2, lower: 1, door: seed ? 0x30463c : 0x4a3226, roofColor: SLATE }), roof: { f: 0.9, b: 0.3, side: 0.3, color: SLATE }, dormer: { x: 0, w: 3.2, h: 1.35 },
});
const l22 = bow(P.L22, 0x86584a, 0), l23 = bow(P.L23, 0x9a5a44, 1);
const KC = 0xe6d9a0, l25: House = {
  plot: P.L25, eave: 10.2, ridge: 12.8, wall: 0x9a4032, roof: { f: 2.6, b: 2, color: SLATE }, cornice: { h: 0.85, color: KC, out: 0.45 }, frame: KC, dormer: { x: -0.05, w: 1.35, h: 1.55, color: 0xe9e6da },
  rows: [cheeks(4.45, 2.15, 1.15, [-1.8, 0, 1.85], { cols: 1, rows: 2, crest: KC }), { xs: [-0.7, 0.75], y: 0.65, w: 1.1, h: 2.2, cols: 1, rows: 2 }, { xs: [2.1], y: 0.65, w: 0.85, h: 2.2, cols: 1, rows: 2 }],
  door: { x: -2.05, y: 0.1, w: 0.85, h: 2.1, color: 0x26433e, top: 0.6, surround: KC, rail: false },
  bands: [{ y: 3.4, h: 0.22, color: KC, out: 0.2 }, ...[1.2, 2.3, 4.6, 5.9].map((y) => ({ y, h: 0.13, color: 0xe9e0c0, out: 0.015 }))], plinth: { h: 0.45, color: 0x54595c },
  extra: (k) => { for (const x of [-2.05, -0.7, 0.75, 2.1]) { k.box('plain', KC, x, 2.95, 0.07, 1.15, 0.12, 0.14, 's'); k.box('plain', KC, x, 3.07, 0.06, 0.6, 0.18, 0.1, 's'); } for (const x of [-1.1, 1.2]) k.box('plain', 0x4f7a6a, x, 3.85, 0.02, 0.9, 0.24, 0.04, 's'); },
};
const l26: House = {
  plot: P.L26, eave: 11.6, ridge: 15.4, wall: 0x7a4438, roof: { f: 2.6, b: 0, color: SLATE }, frame: 0x3d4650, cornice: { h: 0.25, color: 0x59626a, out: 0.35 },
  rows: [{ xs: [-1.3, 1.2], y: 0.1, w: 1.9, h: 2.4, cols: 2, rows: 1, sill: null }, ...[3.3, 6.3].map((y): Row => ({ xs: [-1.45, 0, 1.45], y, w: 1.0, h: 2.1, cols: 1, rows: 2 })), { xs: [-1.45, 0, 1.45], y: 8.95, w: 1.0, h: 0.3, cols: 1, rows: 1, sill: null }],
};
const l27 = guess(P.L27, 8.85, 8.85, { wall: 0xd9d6cb, plaster: true, floors: 2, door: 0x2b4a5a }), l28 = guess(P.L28, 8.9, 11.4, { wall: 0x8a4a3a, floors: 2, front: 2.2, door: 0x24382f }), l29 = guess(P.L29, 13.0, 13.0, { wall: 0x7c4a3b, floors: 4, door: 0x5a2a22 });
const l30 = guess(P.L30, 13.4, 17.0, { wall: 0x91503d, floors: 4, n: 4, front: 3.6, b: 2.6, door: 0x273c44 }), l31 = guess(P.L31, 12.4, 15.0, { wall: 0x7f4637, floors: 3, front: 2.4, door: 0x1f3d30, roofColor: SLATE });
l30.roof = { f: 3.6, b: 2.7, side: 0.15 };
const l32: House = {
  plot: P.L32, eave: 7.2, ridge: 10.45, wall: 0xe8ddb2, mat: 'plain', sideWall: 0xcfc6a4, roof: { f: 0, color: RED }, gable: { shoulder: 4.45, peak: 8.35, flare: 0.35, cap: 0.65, coping: 0xd8cda4 }, frame: 0x2c3331,
  rows: [cheeks(0.55, 1.9, 0.95, [-1.4, 0.3], { cols: 2, rows: 3 }), cheeks(3.05, 1.9, 0.95, [0.15], { cols: 2, rows: 3 })],
  door: { x: 1.9, y: 0.15, w: 0.85, h: 1.8, color: 0x2a3236, top: 0.5, rail: false }, plinth: { h: 0.5, color: 0x5a6066 }, bands: [{ y: 2.72, h: 0.08, color: 0xf1e8c6, out: 0.06 }],
};
const l33 = guess(P.L33, 12.2, 15.3, { wall: 0x8c3f30, floors: 3, front: 2.6, b: 0, door: 0x2a3c36, roofColor: SLATE });

// ---- Landmarks -----------------------------------------------------------------------------------------------------

function row(id: string, name: string, houses: House[], seed: number): Landmark {
  // The group stands at the facade of its middle house; each house brings its own ground level.
  const c = houses[houses.length >> 1].plot, pos: [number, number, number] = [c.x, c.ground, c.z];
  return {
    id, name, position: pos, rotationY: c.ry, replaces: [...new Set(houses.flatMap((h) => h.plot.pand))],
    build: () => {
      const k = new Kit(seed), signs: Sign[] = [];
      k.at(0, 0, 0, -c.ry, () => houses.forEach((h, i) => {
        const p = h.plot;
        k.at(p.x - pos[0], p.ground - pos[1], p.z - pos[2], p.ry, () => buildHouse(k, h, seed * 100 + i, signs));
      }));
      const g = k.build(id);
      if (signs.length) g.add(signMesh(signs));
      return g;
    },
  };
}

export const landmarks: Landmark[] = [
  row('hoge-der-a-5-9', 'Pakhuis Libau, Hoge der A', [h5, h6, h7, h8, h9], 11),
  row('hoge-der-a-10-14', 'Hoge der A 10-14', [twin(P.H10, 3.2), twin(P.H11, -3.2, [-4.4, 3.9]), h12, h13, h14], 12),
  row('hoge-der-a-15-20', 'Hoge der A 15-20', [h15a, h15b, h16, h17, h18, h19, h20], 13),
  row('pakhuizen-hoge-der-a-21-23', 'Pakhuis Londen en de pakhuizen aan de Hoge der A', [h21, h22, h23a, h23b], 14),
  row('hoge-der-a-24-29', 'Hoge der A 24-29', [h24, h25, h26, h27, h28, h29], 15),
  row('hoge-der-a-30-35', 'Hoge der A 30-35', [h30, h31, h32, h33, h34, h35], 16),
  row('lage-der-a-1-4', 'Gebr. Waterborg, Lage der A', [l1, l1b, l2, l3, l4], 17),
  row('lage-der-a-5-11', 'Pakhuis Lage der A 5-6', [l5s, l5n, l8, l9, l11], 18),
  row('lage-der-a-12-18', 'Lage der A 12-18', [l12, l13, l14, l15, l16, l17, l18], 19),
  row('lage-der-a-19-23', 'Pakhuis Lage der A 21', [l19, l21, l22, l23], 20),
  row('lage-der-a-25-33', 'Lage der A 25-33', [l25, l26, l27, l28, l29, l30, l31, l32, l33], 21),
];
