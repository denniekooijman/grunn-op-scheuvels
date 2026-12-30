// Herenhuizen Oosterhaven 1 t/m 12 (1906-1907, Y. Jelsma), twee rijtjes aan de zuidkant van de haven. Omtrek en hoogte uit BAG en AHN.
// De gevels van 1 t/m 6 zijn opgemeten op een rechtgetrokken foto (Wutsje, Wikimedia Commons), die van 7 t/m 12 op een schuine foto.
import { Kit, rng, type MatName, type Opening, type P2, type P3 } from '../centrum/kit';
import { tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { band, gevelrij, raam, romp, type Pand } from './hulp';

const WIT = 0xeceae1, GEEL = 0xd2bd86, ROOD = 0xa04a34, PAARS = 0x5f4a45, GLAZUUR = 0xd3d0c6, STEEN = 0x9a968a, PAN = 0x34383d;
type R4 = [number, number, number, number];
/** Vrijstaand hekje of balkonrand langs punten. */
function hek(k: Kit, p: P3[], h: number, color: number, step = 0.16) {
  tube(k, 'metal', p.map(([x, y, z]) => [x, y + h, z] as P3), 0.03, color);
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / step)); for (let j = 0; j <= n; j++) { const t = j / n; k.box('metal', a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0.028, h, 0.028, color); } }
}
/** Erker: uitgebouwde kast met ramen aan drie kanten. */
function erker(k: Kit, r: () => number, x0: number, x1: number, y0: number, y1: number, d: number, color: number, ramen: [number, number][], ry0: number, ry1: number, mat: MatName = 'plain') {
  const w = x1 - x0, o: Opening[] = ramen.map(([a, b]) => raam(r, a, ry0, b, ry1, { depth: 0.08, sill: false }));
  k.at(0, 0, d, 0, () => k.wall(mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o, color));
  for (const s of [0, 1]) k.at(s ? x1 : x0, 0, d / 2, s ? Math.PI / 2 : -Math.PI / 2, () => k.wall(mat, [[-d / 2, y0], [d / 2, y0], [d / 2, y1], [-d / 2, y1]], d > 0.7 ? [raam(r, -d / 2 + 0.14, ry0, d / 2 - 0.14, ry1, { depth: 0.06, sill: false, bars: [1, 2] })] : [], color));
  k.quad(mat, [x0, y0, 0], [x1, y0, 0], [x1, y0, d], [x0, y0, d], color);
  k.box('plain', x0 + w / 2, y1, d / 2 + 0.05, w + 0.3, 0.16, d + 0.3, WIT, 0.12); k.box('plain', x0 + w / 2, y0 - 0.12, d / 2, w + 0.12, 0.16, d + 0.1, WIT);
}

// ---- nummers 6 tot en met 1, van links naar rechts gezien vanaf het water ----
const X = (p: number) => (p - 53) / 30.45, Y = (p: number) => (402 - p) / 30.7;
const panden16: Pand[] = [
  { id: '10951110', y: 12.4, ring: [[1129.58, 82.72], [1132.18, 81.26], [1129.72, 76.85], [1133.6, 74.68], [1127.62, 63.94], [1127.79, 63.84], [1127.52, 63.35], [1125.4, 62.78], [1120.3, 65.66]] },
  { id: '10936816', y: 11.9, ring: [[1120.3, 65.66], [1114.25, 69.08], [1120.77, 81.15], [1124.23, 79.21], [1127.0, 84.16], [1129.58, 82.72]] },
  { id: '10936815', y: 12, ring: [[1114.25, 69.08], [1109.0, 72.05], [1118.14, 89.2], [1120.65, 87.8], [1117.97, 82.72], [1120.77, 81.15]] },
  { id: '10958211', y: 12, ring: [[1109.0, 72.05], [1103.63, 75.31], [1113.91, 94.84], [1120.18, 106.02], [1125.45, 103.07], [1117.79, 89.4], [1118.14, 89.2]] },
  { id: '10915716', y: 11.2, ring: [[1108.63, 97.8], [1113.91, 94.84], [1103.63, 75.31], [1098.41, 78.18]] },
  { id: '10915715', y: 8.3, ring: [[1108.63, 97.8], [1098.41, 78.18], [1092.1, 81.65], [1098.54, 93.99], [1102.13, 100.76], [1096.17, 103.93], [1102.54, 115.94], [1114.56, 109.6]] },
];
const rij16 = gevelrij('oosterhaven-1-6', 'Herenhuizen Oosterhaven 1 t/m 6', { a: [1125.4, 62.78], b: [1092.1, 81.65], ground: 1.95,
  voor: [[X(140), X(312), 1], [X(158), X(217), 2.4], [X(236), X(294), 2.4], [X(540), X(713), 1], [X(559), X(620), 2.4], [X(634), X(697), 2.4], [X(878), X(1112), 1.55]] }, panden16, (k, lok) => {
  const r = rng(1907), muren = [0x99503c, 0x99503c, 0x8f4b39, 0x8f4b39, 0x6b4a40, 0xe4e2da];
  panden16.forEach((p, i) => romp(k, p.ring.map(lok), p.y - 0.25, i === 5 ? 'plain' : 'brick', muren[i]));
  /** Gevelvlak tussen twee fotokolommen, vensters als rechthoeken in fotopixels. */
  const vlak = (x0: number, x1: number, top: P2[], color: number, ramen: (R4 | [...R4, Partial<Opening>])[], z = 0) => {
    const o = ramen.map((q) => raam(r, X(q[0]), Y(q[3]), X(q[2]), Y(q[1]), q[4] ?? {}));
    k.at(0, 0, z, 0, () => k.wall('brick', [[X(x0), -0.8], [X(x1), -0.8], ...top], o, color));
    for (const q of o) if (!q.shape && q.fill !== 'door' && q.w > 0.7) band(k, q.x - q.w / 2 - 0.12, q.x + q.w / 2 + 0.12, q.y + q.h, 0.2, color === ROOD ? WIT : STEEN, 0.05);
    return o;
  };
  const vlakH = (x0: number, x1: number, h: number, color: number, ramen: (R4 | [...R4, Partial<Opening>])[]) => { vlak(x0, x1, [[X(x1), h], [X(x0), h]], color, ramen); k.box('plain', X((x0 + x1) / 2), h, -0.12, X(x1) - X(x0), 0.13, 0.42, STEEN, 0.1); };
  const pijler = (x0: number, x1: number, h: number, color: number, y0 = -0.8) => { k.box('brick', X((x0 + x1) / 2), y0, 0, X(x1) - X(x0), h - y0, 0.42, color); k.box('stone', X((x0 + x1) / 2), h, 0, X(x1) - X(x0) + 0.14, 0.3, 0.56, STEEN, 0.08); };
  const boog = { shape: 'segment' as const }, rond = { shape: 'round' as const };
  // 6, geel
  vlakH(53, 163, 12.5, GEEL, [[98, 38, 134, 108], [98, 143, 134, 220], [98, 252, 134, 330, rond], [98, 357, 134, 393]]);
  pijler(53, 68, 12.9, GEEL, 11); pijler(147, 170, 12.7, GEEL, 9.5); band(k, 0, X(163), Y(349), 0.25, STEEN, 0.08);
  // 6 en 5, rood met de dubbele open portiek
  vlak(163, 301, [[X(301), 11.3], [X(163), 11.3]], ROOD, [[191, 72, 211, 108], [214, 68, 230, 108], [242, 70, 257, 108], [262, 72, 280, 108], [184, 148, 218, 222], [258, 148, 293, 222]]);
  k.quad('roof', [X(158), 11.2, 0.5], [X(306), 11.2, 0.5], [X(306), 11.75, -0.5], [X(158), 11.75, -0.5], PAN); k.box('plain', X(232), 11.02, 0.25, 4.9, 0.18, 0.6, WIT, 0.06);
  for (const [a, b] of [[178, 218], [253, 292]]) { k.box('stone', X((a + b) / 2), Y(135), 0.35, X(b) - X(a), 0.75, 0.7, STEEN, 0.08); k.box('stone', X((a + b) / 2), Y(142), 0.2, 0.7, 0.3, 0.4, STEEN); }
  const portiek = (x0: number, x1: number, gaten: R4[], color: number) => {
    const d = 0.95, h = Y(222), o = gaten.map(([a, t, b, y]): Opening => ({ x: X((a + b) / 2), y: Y(y), w: X(b) - X(a), h: Y(t) - Y(y), shape: 'segment', depth: d - 0.03, fill: 'door', fillColor: 0x2b1b15, sill: false }));
    k.at(0, 0, d, 0, () => k.wall('brick', [[X(x0), -0.8], [X(x1), -0.8], [X(x1), h], [X(x0), h]], o, color));
    for (const [x, s] of [[x0, -1], [x1, 1]]) k.at(X(x), 0, d / 2, (s * Math.PI) / 2, () => k.rectWall('brick', d, h, [], color));
    k.box('stone', X((x0 + x1) / 2), h, d / 2 + 0.05, X(x1) - X(x0) + 0.25, 0.22, d + 0.25, STEEN, 0.12);
    for (const q of o) { // deur, bovenlicht en trap
      k.box('plain', q.x, 0.95, 0.12, q.w * 0.62, 2.25, 0.08, 0x4a2c1f); k.box('window-lit', q.x, 3.35, 0.12, q.w * 0.8, 0.5, 0.06); k.box('stone', q.x, 3.98, d - 0.1, q.w, 0.16, 0.22, STEEN);
      for (const s of [-0.3, 0, 0.3]) k.box('stone', q.x + s * q.w, 4.1, d - 0.12, 0.1, 0.75, 0.14, STEEN);
      for (let i = 0; i < 5; i++) k.box('stone', q.x, -0.5, d + 1.25 - i * 0.3, q.w, 0.62 + i * 0.19, 0.31, 0x86837b, 0.03);
      hek(k, [[q.x + q.w / 2 - 0.05, 0.85, d], [q.x + q.w / 2 - 0.05, 0.05, d + 1.35]], 0.9, q.x < 5 ? 0xd9d7cf : 0x2f3f3c);
    }
    for (const q of [x0 + 7, (x0 + x1) / 2, x1 - 7]) k.box('stone', X(q), Y(270), d + 0.02, 0.42, 0.4, 0.14, STEEN);
  };
  portiek(140, 312, [[158, 247, 217, 397], [236, 247, 294, 397]], ROOD);
  // 5, geel met smeedijzeren balkon
  vlakH(301, 432, 12.6, GEEL, [[325, 45, 360, 112], [378, 45, 412, 112], [325, 145, 360, 222], [378, 145, 412, 222], [325, 253, 360, 330], [375, 253, 412, 330], [325, 357, 360, 395], [375, 357, 412, 395]]);
  band(k, X(301), X(432), Y(349), 0.2, STEEN, 0.08);
  k.box('stone', X(388), Y(245), 0.4, 2.25, 0.18, 0.8, 0x6d6a62, 0.06); hek(k, [[X(355), Y(239), 0.05], [X(355), Y(239), 0.75], [X(421), Y(239), 0.75], [X(421), Y(239), 0.05]], 0.9, 0x23282a);
  // 4, rood met de erker en de boog
  const kap: P2[] = [[X(545), 12.4]]; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; kap.push([X(494) + Math.cos(a) * 1.25, 12.35 + Math.sin(a) * 0.65]); } kap.push([X(432), 12.4]);
  vlak(432, 545, kap, ROOD, [[459, 42, 532, 112, { ...rond, bars: [3, 2], sill: false }], [445, 253, 466, 330], [476, 253, 510, 330], [520, 253, 541, 330], [452, 360, 468, 390], [482, 360, 509, 390]]);
  const lijst: P3[] = kap.slice(1, -1).map(([x, y]) => [x, y + 0.05, 0.05]); tube(k, 'plain', lijst, 0.13, WIT); tube(k, 'plain', Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * Math.PI; return [X(495.5) + Math.cos(a) * 1.35, Y(78) + Math.sin(a) * 1.35, 0.06]; }), 0.12, WIT);
  pijler(432, 452, 12.95, ROOD); pijler(533, 551, 12.95, ROOD); for (const x of [442, 542]) k.box('plain', X(x), Y(78), 0.16, 0.66, 0.75, 0.2, WIT);
  k.at(0, 0, 0, 0, () => { const a = X(446), b = X(545), d = 0.95, y0 = Y(243), y1 = Y(127), p: P2[] = [[a, 0], [a + 0.7, d], [b - 0.7, d], [b, 0]];
    for (let i = 0; i < 3; i++) { const s = p[i], e = p[i + 1], l = Math.hypot(e[0] - s[0], e[1] - s[1]); k.at((s[0] + e[0]) / 2, 0, (s[1] + e[1]) / 2, Math.atan2(-(e[1] - s[1]), e[0] - s[0]), () => { k.wall('brick', [[-l / 2, y0], [l / 2, y0], [l / 2, y1], [-l / 2, y1]], [raam(r, -l / 2 + 0.2, Y(214), l / 2 - 0.2, Y(137))], ROOD); k.box('plain', 0, y0, 0.03, l + 0.06, 0.24, 0.12, WIT); k.box('plain', 0, Y(219), 0.03, l + 0.04, 0.14, 0.1, WIT, 0.03); k.box('plain', 0, y1 - 0.18, 0.05, l + 0.08, 0.2, 0.18, WIT); for (const q of [-1, 1]) k.box('plain', q * (l / 2 - 0.07), y0, 0.02, 0.15, y1 - y0, 0.08, WIT); }); }
    const f = p.map(([x, z]): P2 => [x, z]).concat([[b, -0.05], [a, -0.05]]); k.cap('stone', f, y0, STEEN, true); k.cap('snow', f, y1 + 0.05);
    hek(k, [[a + 0.45, y1 + 0.05, 0.55], [a + 0.8, y1 + 0.05, d - 0.15], [b - 0.8, y1 + 0.05, d - 0.15], [b - 0.45, y1 + 0.05, 0.55]], 0.85, 0xf2f0e8, 0.11); });
  // 4 en 3, rood met de dubbele portiek
  vlakH(545, 627, 12.35, ROOD, [[572, 38, 609, 112], [572, 142, 609, 220]]);
  vlakH(627, 708, 12.8, ROOD, [[642, 33, 660, 107], [668, 33, 687, 107], [645, 140, 684, 217]]);
  pijler(627, 639, 13.35, ROOD, 0); pijler(695, 709, 13.35, ROOD, 0); for (const y of [12.95, 13.3]) k.box('stone', X(667), y, 0, 1.9, 0.12, 0.3, STEEN, y > 13 ? 0.08 : 0); for (let i = 0; i < 6; i++) k.box('brick', X(645) + i * 0.29, 12.95, 0, 0.12, 0.36, 0.2, ROOD);
  portiek(540, 713, [[559, 240, 620, 397], [634, 240, 697, 397]], ROOD);
  // 3, geel met houten erker en witte pui
  vlak(708, 822, [[X(822), 12], [X(708), 12]], GEEL, [[716, 43, 753, 112], [769, 43, 806, 112], [713, 145, 733, 222], [796, 145, 812, 222], [717, 260, 751, 330], [769, 260, 804, 330], [717, 352, 802, 402, { bars: [6, 2], sill: false, barColor: 0xffffff }]]);
  k.quad('roof', [X(706), 11.9, 0.3], [X(822), 11.9, 0.3], [X(822), 12.7, -0.45], [X(706), 12.7, -0.45], PAN); k.box('plain', X(765), 11.75, 0.16, 3.85, 0.18, 0.4, WIT, 0.05); pijler(808, 822, 13.2, GEEL, 11.4);
  erker(k, r, X(737), X(792), Y(236), Y(122), 0.8, WIT, [[X(742), X(787)]], Y(212), Y(136));
  for (const [a, b] of [[715, 755], [767, 808]]) k.quad('plain', [X(a), Y(262), 0.75], [X(b), Y(262), 0.75], [X(b), Y(248), 0.03], [X(a), Y(248), 0.03], 0xc39a6b); band(k, X(712), X(808), Y(349), 0.16, 0x7f8388, 0.1);
  // 2, paarsbruin met witte houten erker
  vlakH(822, 1006, 11.3, PAARS, [[840, 80, 877, 148, boog], [897, 80, 932, 148, boog], [955, 80, 990, 148, boog], [840, 165, 877, 262, rond], [962, 165, 990, 262, rond], [842, 300, 874, 320, boog], [896, 303, 932, 384, boog], [953, 303, 988, 384, boog], [841, 326, 873, 402, { fill: 'door', fillColor: 0x1d1a19, sill: false, bars: undefined }]]);
  for (const [a, b] of [[826, 890], [945, 1006]]) k.box('plain', X((a + b) / 2), 11.1, 0.22, X(b) - X(a), 0.24, 0.55, WIT, 0.1); for (const x of [890, 945]) pijler(x - 7, x + 7, 11.75, PAARS, 10.4);
  erker(k, r, X(888), X(966), Y(275), Y(160), 0.9, WIT, [[X(896), X(912)], [X(915), X(940)], [X(943), X(959)]], Y(252), Y(170)); k.box('plain', X(927), Y(293), 0.35, 1.6, 0.5, 0.6, WIT);
  // 1, wit geglazuurde steen met de ronde kop
  vlakH(1006, 1113, 8.5, GLAZUUR, [[1021, 177, 1094, 265, { ...boog, bars: [3, 2] }], [1020, 300, 1095, 368, { ...boog, bars: [3, 2] }]]);
  k.box('plain', X(1060), 8.3, 0.28, 3.75, 0.28, 0.66, WIT, 0.06); for (let i = 0; i < 9; i++) k.box('plain', X(1014) + i * 0.38, 7.95, 0.2, 0.14, 0.4, 0.4, WIT);
  k.quad('roof', [X(1006), 8.6, 0.3], [X(1113), 8.6, 0.3], [X(1113), 10.2, -1.0], [X(1006), 10.2, -1.0], PAN); k.quad('snow', [X(1006), 10.2, -1.0], [X(1113), 10.2, -1.0], [X(1113), 10.3, -5], [X(1006), 10.3, -5]); k.box('plain', X(1068), 9.1, -0.3, 0.75, 0.75, 0.5, 0xd8d6cc);
  const top: P2[] = Array.from({ length: 11 }, (_, i): P2 => { const t = i / 10; return [X(1219) + (X(1113) - X(1219)) * t, 10.75 + Math.sin(t * Math.PI) * 0.6]; });
  vlak(1113, 1219, top, GLAZUUR, [[1147, 100, 1183, 145], [1128, 177, 1200, 262, { ...boog, bars: [3, 2] }], [1127, 312, 1152, 397, { fill: 'door', fillColor: 0x8f3d22, sill: false, bars: undefined }], [1173, 312, 1198, 397, { fill: 'door', fillColor: 0x8f3d22, sill: false, bars: undefined }], [1127, 296, 1200, 309, { bars: [2, 1], sill: false }]]);
  tube(k, 'plain', top.map(([x, y]) => [x, y + 0.06, -0.05] as P3), 0.13, 0xe6e4db); k.box('plain', X(1166), 7, -3.3, 3.42, 3.7, 6.1, 0xe4e2da); k.cap('snow', [[X(1115), -0.3], [X(1217), -0.3], [X(1217), -6.3], [X(1115), -6.3]], 10.75);
  // Waaiers van donkere en witte steen boven de bogen.
  for (const [x, y] of [[1057, 177], [1057, 300], [1164, 177], [1164, 296]]) for (let i = -5; i <= 5; i++) { const s = Math.abs(i) / 5; k.box('plain', X(x) + i * 0.21, Y(y) + 0.1 - s * s * 0.3, 0.02, 0.1, 0.34, 0.06, i % 2 ? 0x33363a : 0xe9e7de); }
  // Lage zwarte hekken voor 1 en 2.
  hek(k, [[X(878), 0, 1.5], [X(1112), 0, 1.5]], 0.95, 0x1c1f21, 0.18); band(k, X(822), X(1219), -0.8, 1.2, 0x6c6a66, 0.05);
});

// ---- nummers 12 tot en met 7 ----
const panden712: Pand[] = [
  { id: '10943896', y: 10.3, ring: [[1167.52, 38.44], [1174.36, 50.43], [1180.23, 46.89], [1178.84, 44.57], [1179.06, 44.44], [1173.5, 34.84]] },
  { id: '10922698', y: 10.4, ring: [[1161.95, 41.8], [1168.86, 53.74], [1174.36, 50.43], [1167.52, 38.44]] },
  { id: '10922697', y: 10.4, ring: [[1156.36, 45.17], [1163.47, 57.25], [1163.92, 56.98], [1164.39, 57.76], [1169.43, 54.72], [1161.95, 41.8]] },
  { id: '10908657', y: 10.4, ring: [[1156.36, 45.17], [1150.84, 48.49], [1156.43, 58.06], [1156.86, 57.81], [1158.37, 60.32], [1163.47, 57.25]] },
  { id: '10908656', y: 10.7, ring: [[1145.21, 51.88], [1150.93, 61.39], [1151.25, 61.19], [1152.55, 63.34], [1156.65, 60.86], [1155.36, 58.72], [1156.43, 58.06], [1150.84, 48.49]] },
  { id: '10908655', y: 10.7, ring: [[1150.93, 61.39], [1145.21, 51.88], [1140.69, 54.61], [1140.29, 56.56], [1145.09, 64.76], [1145.4, 64.58], [1146.6, 66.67], [1151.44, 63.88], [1150.23, 61.79]] },
];
const rij712 = gevelrij('oosterhaven-7-12', 'Herenhuizen Oosterhaven 7 t/m 12', { a: [1173.5, 34.84], b: [1140.69, 54.61], ground: 1.9, voor: [[8.4, 12.8, 1.15], [15.6, 19.9, 1.15], [21.6, 26.3, 1.15], [28.6, 32.9, 1.15]] }, panden712, (k, lok) => {
  const r = rng(712), licht = 0xcfc3a2, rood = 0xa2452e, grens = [0, 6.98, 13.48, 20.0, 26.44, 33.01, 38.2], stenen = [0x97503f, 0x97503f, 0x97503f, 0x97503f, 0x97503f, 0x9d5641];
  panden712.forEach((p, i) => { // romp met het schuine leien dakschild en een plat deel met sneeuw
    const q = romp(k, p.ring.map(lok), p.y, 'brick', stenen[i], 0.35, -0.8, false), b = q.map(([x, z]): P2 => [x, Math.min(z, -1.9)]);
    k.loft('roof', [{ y: p.y, pts: q }, { y: p.y + 2.3, pts: b }], 0x454b53); k.cap('snow', b, p.y + 2.32); k.box('brick', q[0][0], p.y + 1.6, -6, 0.9, 2, 0.6, 0x7c4636, 0.12);
  });
  interface Huis { kleur: number; accent: number; laag?: number; eave: number; links: [number, number][]; gevel?: { x0: number; x1: number; piek: number; plat?: boolean }; deur: number; deurKleur: number }
  const huis = (i: number, h: Huis, ramen: [number, number, number, number, Partial<Opening>?][]) => {
    const x0 = grens[i], w = grens[i + 1] - x0, o = ramen.map(([a, y, b, t, e]) => raam(r, x0 + a, y, x0 + b, t, e)), g = h.gevel, c: P2[] = [[x0, -0.8], [x0 + w, -0.8]];
    o.push({ x: x0 + h.deur, y: 0.35, w: 1.05, h: 2.35, fill: 'door', fillColor: h.deurKleur, depth: 0.3, sill: false }, raam(r, x0 + h.deur - 0.52, 2.8, x0 + h.deur + 0.52, 3.2, { bars: [2, 1], sill: false }));
    if (g) { const e = g.piek - (g.plat ? 0 : 1.7); if (g.x1 < w - 0.05) c.push([x0 + w, h.eave], [x0 + g.x1, h.eave]); c.push([x0 + g.x1, e]); if (!g.plat) c.push([x0 + (g.x0 + g.x1) / 2, g.piek]); c.push([x0 + g.x0, e]); if (g.x0 > 0.05) c.push([x0 + g.x0, h.eave], [x0, h.eave]); } else c.push([x0 + w, h.eave], [x0, h.eave]);
    k.wall('brick', c, o, h.kleur);
    if (h.laag) for (const [a, b] of h.links) band(k, x0 + a, x0 + b, -0.8, 3.5, h.laag, 0.05, 'brick');
    for (const q of o) if (q.fill !== 'door' && q.w > 0.6 && q.y > 0.5) { // gemetselde strekken met witte blokjes
      const n = Math.max(3, Math.round(q.w / 0.17)); for (let j = 0; j < n; j++) k.box('brick', q.x - q.w / 2 + (j + 0.5) * q.w / n, q.y + q.h + 0.02, 0.03, q.w / n, 0.27, 0.07, j % 2 ? h.accent : h.kleur === licht ? h.accent : 0xe2ddcf);
    }
    const gx = g ? [[0, g.x0], [g.x1, w]] : [[0, w]]; for (const [a, b] of gx) if (b - a > 0.2) { k.box('plain', x0 + (a + b) / 2, h.eave - 0.12, 0.24, b - a, 0.26, 0.6, WIT, 0.12); }
    if (g) { const m = x0 + (g.x0 + g.x1) / 2, hw = (g.x1 - g.x0) / 2, e = g.piek - 1.7;
      if (g.plat) k.box('plain', m, g.piek, 0, hw * 2 + 0.2, 0.2, 0.6, WIT, 0.12);
      else { for (const s of [-1, 1]) { tube(k, 'plain', [[m + s * (hw + 0.3), e - 0.28, 0.4], [m, g.piek + 0.12, 0.4]], 0.13, WIT);
          const a: P3 = [m + s * (hw + 0.3), e - 0.15, 0.5], b: P3 = [m, g.piek + 0.25, 0.5], q: P3[] = s < 0 ? [a, b, [b[0], b[1], -2.6], [a[0], a[1], -2.6]] : [b, a, [a[0], a[1], -2.6], [b[0], b[1], -2.6]]; k.quad('snow', q[0], q[1], q[2], q[3]); } }
      for (const s of [0, 1]) { const x = s ? x0 + g.x1 : x0 + g.x0, y1 = g.plat ? g.piek : e; k.at(x, 0, -1.2, s ? Math.PI / 2 : -Math.PI / 2, () => k.wall('brick', [[-1.2, h.eave - 0.3], [1.2, h.eave - 0.3], [1.2, y1], [-1.2, y1]], [], h.kleur)); }
      if (g.plat) k.cap('snow', [[x0 + g.x0, 0], [x0 + g.x1, 0], [x0 + g.x1, -2.4], [x0 + g.x0, -2.4]], g.piek - 0.02); }
    band(k, x0, x0 + w, -0.8, 1.25, 0x8a857a, 0.07); if (i < 5) k.box('metal', x0 + w - 0.05, 0, 0.1, 0.09, h.eave, 0.09, 0xb7b8b4);
  };
  const paar = (a: number, b: number, w: number, rijen: [number, number][], e: Partial<Opening> = {}): [number, number, number, number, Partial<Opening>][] => rijen.flatMap(([y, t]) => [a, b].map((x): [number, number, number, number, Partial<Opening>] => [x - w / 2, y, x + w / 2, t, e]));
  const een = (x: number, w: number, rijen: [number, number][], e: Partial<Opening> = {}) => rijen.map(([y, t]): [number, number, number, number, Partial<Opening>] => [x - w / 2, y, x + w / 2, t, e]);
  const V: [number, number][] = [[3.9, 6.1], [7.2, 9.3]], sg: Partial<Opening> = { shape: 'segment' };
  huis(0, { kleur: rood, accent: 0xe2ddcf, eave: 10.2, links: [], gevel: { x0: 2.7, x1: 6.6, piek: 13.2 }, deur: 1.3, deurKleur: 0x23302c }, [...een(1.3, 1.05, V), ...paar(3.7, 5.5, 1.15, [[0.9, 3.0], ...V]), ...een(4.65, 1.1, [[10.4, 11.9]], { shape: 'round' })]);
  huis(1, { kleur: licht, accent: rood, eave: 10.3, links: [], gevel: { x0: 2.8, x1: 6.3, piek: 12.9, plat: true }, deur: 1.35, deurKleur: 0x3a2a22 }, [...een(1.35, 1.05, V), ...paar(3.75, 5.35, 1.1, [[0.9, 3.0], ...V], sg), ...een(4.55, 1.2, [[10.6, 12.1]])]);
  huis(2, { kleur: licht, accent: rood, laag: rood, links: [[1.95, 2.35], [3.7, 4.35], [5.7, 6.4]], eave: 10.3, gevel: { x0: 2.5, x1: 6.2, piek: 13.6 }, deur: 1.3, deurKleur: 0xa8641f }, [...een(1.3, 1.05, V), ...paar(3.05, 5.05, 1.2, [[0.9, 2.9], ...V]), ...een(4.35, 0.9, [[10.5, 12]])]);
  huis(3, { kleur: rood, accent: 0xe2ddcf, eave: 10.2, links: [], gevel: { x0: 1.75, x1: 6.35, piek: 13.3 }, deur: 0.95, deurKleur: 0xa8641f }, [...een(0.95, 0.95, V), ...paar(3.1, 5.05, 1.35, [[0.9, 3.0]], sg), ...paar(2.65, 5.55, 0.6, V), ...een(4.1, 1.45, V), ...een(4.05, 1.2, [[10.5, 11.95]], sg), ...paar(2.75, 5.35, 0.42, [[10.5, 11.3]])]);
  huis(4, { kleur: licht, accent: rood, eave: 10.6, links: [], gevel: { x0: 2.05, x1: 6.5, piek: 14 }, deur: 1.25, deurKleur: 0x2a2220 }, [...een(1.25, 1.05, [[3.9, 6.2], [7.3, 9.4]], { shape: 'round' }), ...paar(0.45, 2.05, 0.28, [[1.9, 2.8]]), ...paar(3.3, 5.05, 1.25, [[0.9, 2.85]]), ...paar(3.3, 5.05, 1.25, [[3.95, 6.4]], sg), ...een(4.25, 2.4, [[7.4, 9.5]], { ...sg, bars: [3, 2] }), ...een(4.25, 1.8, [[10.9, 12]], { bars: [3, 1] })]);
  huis(5, { kleur: licht, accent: rood, laag: rood, links: [[0, 0.3], [1.7, 2.35], [4.0, 5.19]], eave: 10.5, deur: 1, deurKleur: 0xa8641f }, [...een(1, 1.15, [[3.9, 6.3], [7.4, 9.6]]), ...paar(2.75, 3.6, 0.72, [[0.8, 2.85], [3.75, 6.1]]), ...een(3.15, 1.2, [[7.2, 9.4]])]);
  k.at(grens[5] + 1.7, 10.4, -0.6, 0, () => { k.box('plain', 0, 0, 0, 1.7, 1.35, 1.6, WIT); k.quad('window-lit', [-0.65, 0.3, 0.82], [0.65, 0.3, 0.82], [0.65, 1.05, 0.82], [-0.65, 1.05, 0.82]); k.box('plain', 0, 1.35, 0.1, 2.1, 0.14, 2, WIT, 0.12); });
  // Hoektorentje van nummer 7: uitgebouwd vanaf de eerste verdieping, met een leien spits.
  k.at(37.55, 0, -0.55, 0, () => {
    const s = 1.02, y0 = 6.0, y1 = 13.4; k.loft('stone', [{ y: 5.1, pts: [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] }, { y: y0, pts: [[-s, s], [s, s], [s, -s], [-s, -s]] }], STEEN);
    for (let i = 0; i < 4; i++) k.at(0, 0, 0, (i * Math.PI) / 2, () => k.at(0, 0, s, 0, () => { k.wall('brick', [[-s, y0], [s, y0], [s, y1], [-s, y1]], i === 0 || i === 1 ? [raam(r, -0.62, 6.5, 0.62, 8.9), raam(r, -0.62, 10.3, 0.62, 12.5)] : [], licht); k.box('stone', 0, 9.05, 0.03, 1.5, 0.22, 0.08, STEEN); k.box('brick', 0, 12.75, 0.03, 1.5, 0.18, 0.08, rood); k.box('stone', 0, 9.75, 0.03, 2 * s, 0.16, 0.1, STEEN); }));
    k.box('plain', 0, y1, 0, 2.75, 0.3, 2.75, WIT); k.hipRoof(0, y1 + 0.3, 0, 2.3, 2.3, 3.1, 0, 0x3f464e, 0.2, 0.08); k.lathe('metal', 0, 0, [[0.05, y1 + 3.3], [0.12, y1 + 3.55], [0.02, y1 + 3.8], [0.02, y1 + 4.3]], 6, 0x2b2f33);
  });
  hek(k, [[8.4, 0, 1.1], [12.8, 0, 1.1]], 0.95, 0x1c1f21, 0.2); hek(k, [[15.6, 0, 1.1], [19.9, 0, 1.1]], 0.95, 0x1c1f21, 0.2); hek(k, [[21.6, 0, 1.1], [26.3, 0, 1.1]], 0.95, 0x1c1f21, 0.2); hek(k, [[28.6, 0, 1.1], [32.9, 0, 1.1]], 0.95, 0x1c1f21, 0.2);
});
export const herenhuizen: Landmark[] = [rij16, rij712];
