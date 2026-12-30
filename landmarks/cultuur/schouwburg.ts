// Stadsschouwburg (F.W. van Gendt, 1883) aan de Turfsingel: roomwit pleisterwerk en rode baksteen, met een loggia en obelisken boven de entree.
// Omtrek uit de BAG, hoogten uit 3DBAG en AHN, voorgevel en zijkant naar foto's (zie README). De achterkant is een schatting.
// Stelsel: x langs de voorgevel met 0 in het midden, z naar het water, y boven de stoep.
import { Kit, rng, type MatName, type Opening, type P2, type P3 } from '../centrum/kit';
import { balustrade, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { blok, ccw, letters, pui, type XZ } from '../winschoterdiep/hulp';

const U: XZ = [0.5427, 0.8399], N: XZ = [-0.8399, 0.5427], O: XZ = [613.07 - 3.75 * U[0], -412.84 - 3.75 * U[1]], G = 2.2;
const wereld = (x: number, z: number): XZ => [O[0] + x * U[0] + z * N[0], O[1] + x * U[1] + z * N[1]];
const vak = (x0: number, x1: number, z0: number, z1: number, h: number) => ({ outer: ccw([wereld(x0, z0), wereld(x1, z0), wereld(x1, z1), wereld(x0, z1)]), y0: G - 1.5, y1: G + h });
const ROOM = 0xefe2c0, ROOM2 = 0xe2d3ae, ROOD = 0xbe736b, PLINT = 0x4a525c, KOZIJN = 0xf1efe8, DEUR = 0x20262a;
const VOOR = -3.1, ZIJ = -4.6, MID = 3.7, LIJF = 10.3, LAAG = 14.5, RAND = 0.35; // RAND: zo ver steekt de plint uit
/** Traptreden voor de entree, van beneden naar boven: halve breedte, voorkant en hoogte. */
const TREDEN = [5, 4, 3, 2, 1, 0].map((n) => ({ half: 2.6 + n * 0.21, voor: 0.5 + n * 0.32, y: (6 - n) * 0.16 }));

export const schouwburg: Landmark = {
  id: 'stadsschouwburg', name: 'Stadsschouwburg', replaces: ['0014100010949652'], position: [O[0], G, O[1]], rotationY: 0,
  colliders: [vak(-MID - RAND, MID + RAND, VOOR, RAND, 20), vak(-LIJF - RAND, LIJF + RAND, -30, VOOR + RAND, 16), vak(-LAAG - RAND, LAAG + RAND, -42.7, ZIJ + RAND, 11), vak(-13, 13, -52.2, -42.7, 13), vak(-9, 8, -61.4, -52.2, 11)],
  walkable: TREDEN.map((t) => ({ outer: vak(-t.half, t.half, 0, t.voor, 0).outer, y: G + t.y })),
  build({ quality }) {
    const k = new Kit(quality), r = rng(1883);
    const lit = (p = 0.5) => (r() < p ? 'window-lit' : 'glass') as 'window-lit' | 'glass';
    /** Kroonlijst voor een wand: uitkragende banden, met sneeuw op de bovenste. x en len in het stelsel van de wand. */
    const lijst = (x: number, y: number, len: number, uit = 0.5, h = 0.75, z = 0) => { for (const [d, a, b] of [[0.3, 0, 0.35], [0.65, 0.35, 0.65], [1, 0.65, 1]]) k.box('plain', x, y + a * h, z + (uit * d) / 2 - 0.1, len + 2 * uit * d, (b - a) * h, uit * d + 0.2, ROOM, b === 1 ? 0.1 : 0); };
    /** Pijler met gegroefde banden (blokverband in pleister). */
    const pijler = (x: number, y0: number, y1: number, w: number, z = 0, d = 0.35) => { const n = Math.max(1, Math.round((y1 - y0) / 0.62)), h = (y1 - y0) / n; k.box('plain', x, y0, z + d / 2 - 0.1, w - 0.06, y1 - y0, d + 0.12, ROOM2); for (let i = 0; i < n; i++) k.box('plain', x, y0 + i * h + 0.03, z + d / 2 - 0.08, w, h - 0.06, d + 0.2, ROOM); };
    const venster = (x: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ x, y, w, h, depth: 0.3, fill: lit(), bars: [2, 1], barColor: KOZIJN, barW: 0.13, frame: 0.12, frameMat: 'plain', frameColor: ROOM, sill: false, ...o });
    const wand = (mat: MatName, x0: number, x1: number, y0: number, y1: number, o: Opening[], c: number) => k.wall(mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o, c);
    const plint = (x0: number, x1: number, z = 0) => k.box('plain', (x0 + x1) / 2, -1, z + 0.05, x1 - x0, 2.7, 0.5, PLINT, 0.03);
    /** Twee traveeën zoals naast de entree en om de hoek: beneden rechthoekige ramen, boven twee hoge boogramen. */
    const travee = (x0: number, x1: number) => {
      const m = (x0 + x1) / 2, w = (x1 - x0) / 4, xs = [m - w, m + w], b = Math.min(1.75, w * 1.5);
      wand('brick', x0, x1, 1.6, 6.5, xs.flatMap((x) => [venster(x, 1.95, b * 0.9, 1.9), venster(x, 4.75, b * 0.9, 1.25)]), ROOD); k.box('plain', m, 4.05, 0.06, x1 - x0, 0.42, 0.24, ROOM, 0.03); k.box('plain', m, 6.05, 0.04, x1 - x0, 0.5, 0.2, ROOM);
      for (const x of xs) k.box('plain', x, 6, 0.16, 0.3, 0.42, 0.16, ROOM2);
      wand('plain', x0, x1, 6.5, 8, [], ROOM); lijst(m, 6.55, x1 - x0, 0.3, 0.45); for (const x of xs) k.box('plain', x, 7.25, 0.03, b + 0.3, 0.5, 0.1, ROOM2);
      wand('brick', x0, x1, 8, 13.3, xs.map((x) => venster(x, 8.15, b, 4.35, { shape: 'round', depth: 0.4, bars: [2, 1], frame: 0.32, fill: lit(0.7) })), ROOD);
      for (const x of xs) { k.box('plain', x, 11.35, -0.28, b, 0.3, 0.16, KOZIJN); k.box('plain', x, 12.4, 0.12, 0.34, 0.6, 0.22, ROOM); k.box('plain', x, 7.95, 0.05, b + 0.5, 0.2, 0.34, ROOM, 0.05); }
      for (const x of [x0 + 0.12, m, x1 - 0.12]) k.box('plain', x, 11.25, 0.06, 0.5, 0.28, 0.24, ROOM);
      wand('plain', x0, x1, 13.3, 15.1, [], ROOM); k.box('plain', m, 13.3, 0.03, x1 - x0, 0.2, 0.18, ROOM2); for (const x of [m - w * 2 + 0.35, m, m + w * 2 - 0.35]) for (const e of [-0.2, 0.2]) k.box('plain', x + e, 13.75, 0.12, 0.22, 0.95, 0.24, ROOM2);
    };
    const bol = (x: number, z: number, y: number, R: number, c = ROOM) => k.lathe('plain', x, z, Array.from({ length: 7 }, (_, i): P2 => [Math.sin((i / 6) * Math.PI) * R, y + R - Math.cos((i / 6) * Math.PI) * R]), 8, c);
    /** Krullend sierstuk, als plat silhouet. */
    const kuif = (x: number, y: number, z: number, b: number, h: number) => k.at(x, y, z, 0, () => { const p: P2[] = ([[-1, 0], [1, 0], [1.02, 0.28], [0.82, 0.36], [0.72, 0.22], [0.55, 0.3], [0.46, 0.6], [0.26, 0.62], [0.2, 0.9], [0, 1], [-0.2, 0.9], [-0.26, 0.62], [-0.46, 0.6], [-0.55, 0.3], [-0.72, 0.22], [-0.82, 0.36], [-1.02, 0.28]] as P2[]).map(([u, v]) => [(u * b) / 2, v * h]); k.plate('plain', p, -0.15, 0.15, ROOM2, [], true); });

    k.at(0, 0, 0, Math.atan2(-U[1], U[0]), () => {
      // ---------- voorgevel naast de entree en de eerste travee om de hoek ----------
      for (const s of [-1, 1]) k.at(0, 0, VOOR, 0, () => {
        const a = s * MID, b = s * (LIJF - 1.4), x0 = Math.min(a, b), x1 = Math.max(a, b); travee(x0, x1); const hx = s * (LIJF - 0.7);
        pijler(hx, 1.6, 6.5, 1.4); lijst(hx, 6.55, 1.4, 0.42, 0.45); k.box('plain', hx, 7, 0.1, 1.5, 1, 0.6, ROOM); pijler(hx, 8, 13.3, 1.4); k.box('plain', hx, 13.2, 0.1, 1.5, 1.95, 0.56, ROOM); plint(x0, x1); k.box('plain', hx, -1, 0.05, 1.6, 2.7, 0.7, PLINT, 0.03);
        lijst(s * (MID + LIJF) / 2, 15.05, LIJF - MID, 0.75, 0.85); for (let i = 0; i < 4; i++) bol(s * (MID + 1.2 + i * 1.35), 0.2, 15.9, 0.24);
        k.box('plain', hx, 15.9, -0.4, 1.35, 1.2, 1.35, ROOM); k.box('plain', hx, 17.1, -0.4, 1.7, 0.2, 1.7, ROOM, 0.08); kuif(hx, 17.3, -0.4, 1.6, 0.9);
      });
      for (const s of [-1, 1]) k.at(s * LIJF, 0, s > 0 ? VOOR : -9.9, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => {
        const x0 = s > 0 ? 0.4 : 1.1, x1 = x0 + 5.3; travee(x0, x1); plint(0, 6.8); for (const x of [s > 0 ? 0.3 : 6.5, s > 0 ? 6.25 : 0.55]) { pijler(x, 1.6, 13.3, 0.7, 0, 0.3); k.box('plain', x, 13.3, 0.1, 0.8, 1.8, 0.5, ROOM); } lijst(3.4, 15.05, 6.8, 0.75, 0.85);
      });
      k.cap('snow', [[-LIJF, VOOR], [LIJF, VOOR], [LIJF, -10], [-LIJF, -10]], 15.8);

      // ---------- middenpartij: zuilenportiek, loggia, opzet met obelisken ----------
      for (const s of [-1, 1]) {
        const px = s * 2.95;
        k.box('plain', px, -1, 0.02, 1.7, 2.7, 0.6, PLINT, 0.03); pijler(px, 1.6, 6.3, 1.5, 0, 0.1); k.box('plain', px, 6.2, -0.02, 1.6, 0.9, 0.4, ROOM);
        k.at(px, 4.5, 0.24, 0, () => { const c = (R: number): P2[] => Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * 6.2832) * R, Math.sin((i / 14) * 6.2832) * R]); k.plate('plain', c(0.5), 0, 0.06, ROOM2); k.plate('plain', c(0.36), 0.06, 0.12, ROOM); }); // medaillon
        for (const e of [-0.4, 0.4]) { const x = px + e; k.box('plain', x, 8.6, 0.08, 0.66, 0.3, 0.44, ROOM); k.box('plain', x, 8.9, 0.02, 0.54, 4.8, 0.36, ROOM); for (const g of [-0.14, 0, 0.14]) k.box('plain', x + g, 9.1, 0.2, 0.05, 4.4, 0.02, 0xc3b48f); k.box('plain', x, 13.65, 0.08, 0.7, 0.55, 0.5, ROOM2); }
        k.quad('plain', [px - 0.75, 7, 0], [px + 0.75, 7, 0], [px + 0.75, 16.6, 0], [px - 0.75, 16.6, 0], ROOM); k.box('plain', px, 7, 0.02, 1.7, 1.5, 0.5, ROOM); k.box('plain', px, 14.2, 0.05, 1.7, 2.3, 0.45, ROOM); k.box('plain', px, 14.9, 0.3, 0.9, 0.7, 0.1, ROOM2);
        // zijkant van de middenpartij en binnenkant van portiek en loggia
        k.at(s * MID, 0, s > 0 ? 0 : VOOR, (s * Math.PI) / 2, () => { wand('plain', 0, 3.1, -1, 1.6, [], PLINT); wand('plain', 0, 3.1, 1.6, 8, [], ROOM); wand('brick', 0, 3.1, 8, 14.2, [], ROOD); wand('plain', 0, 3.1, 14.2, 16.7, [], ROOM); });
        k.at(s * 2.2, 0, s > 0 ? -2 : 0, (-s * Math.PI) / 2, () => { wand('plain', 0, 2, 0, 14, [], ROOM2); });
        k.box('plain', s * 1.72, 0.9, -0.3, 0.8, 1.1, 0.8, ROOM); k.lathe('plain', s * 1.72, -0.3, [[0.38, 2], [0.3, 2.2], [0.36, 2.9], [0.27, 3.3], [0.25, 5.6], [0.36, 5.85]], 14, ROOM); k.box('plain', s * 1.72, 5.85, -0.3, 0.78, 0.35, 0.78, ROOM);
        k.column('plain', s * 1.72, 8.4, -0.35, 0.24, 3.2, ROOM, 14); k.box('plain', s * 1.72, 11.6, -0.35, 0.9, 0.5, 0.8, ROOM);
        // obelisk
        const ox = s * 2.95; k.box('plain', ox, 17.5, -0.75, 1.5, 2.9, 1.5, ROOM); for (const e of [-0.36, 0.36]) k.box('plain', ox + e, 18, 0.03, 0.42, 2, 0.12, ROOM2); lijst(ox, 20.3, 1.5, 0.3, 0.4); k.box('plain', ox, 20.3, -0.75, 1.9, 0.4, 1.9, ROOM, 0.08); k.box('plain', ox, 20.7, -0.75, 1.15, 0.45, 1.15, ROOM);
        const q = (w: number): P2[] => [[ox - w, -0.75 + w], [ox + w, -0.75 + w], [ox + w, -0.75 - w], [ox - w, -0.75 - w]]; k.loft('plain', [{ y: 21.15, pts: q(0.46) }, { y: 23.2, pts: q(0.2) }], ROOM, true); bol(ox, -0.75, 23.2, 0.22, ROOM2); k.lathe('plain', ox, -0.75, [[0.1, 23.6], [0.01, 24.1]], 6, ROOM2);
      }
      TREDEN.forEach((t, i) => k.box('plain', 0, -0.4, (t.voor - 0.1) / 2, t.half * 2, 0.4 + t.y, t.voor + 0.1, 0x5d646b, i === 5 ? 0.03 : 0)); // bordes
      k.box('plain', 0, 0, -1.1, 4.4, 0.95, 2.2, 0x5d646b);
      k.at(0, 0, -2, 0, () => {
        wand('plain', -2.2, 2.2, 0.9, 7, [{ x: 0, y: 0.95, w: 1.9, h: 3.3, depth: 0.2, fill: 'door', fillColor: DEUR, sill: false }, venster(0, 4.4, 1.9, 1.35, { fill: 'window-lit' })], ROOM); for (const x of [-0.48, 0.48]) { k.box('window-lit', x, 1.9, -0.17, 0.55, 2, 0.04); k.box('metal', x * 0.25, 2.1, -0.12, 0.05, 0.6, 0.06, 0xc9a85a); }
        wand('plain', -2.2, 2.2, 7, 14, [venster(0, 8.2, 1.9, 4.4, { shape: 'round', fill: 'window-lit', frame: 0.28 })], ROOM); k.box('plain', 0, 11.4, -0.2, 1.9, 0.26, 0.14, KOZIJN);
      });
      k.cap('plain', [[-2.2, 0], [2.2, 0], [2.2, -2], [-2.2, -2]], 6.25, ROOM2, true); k.box('window-lit', 0, 5.75, -1, 0.5, 0.4, 0.5); k.box('window-lit', 0, 12.9, -1, 0.4, 0.4, 0.4); k.cap('plain', [[-2.2, 0], [2.2, 0], [2.2, -2], [-2.2, -2]], 14, ROOM2, true);
      k.box('plain', 0, 6.2, -0.2, 4.4, 1.05, 0.5, ROOM); lijst(0, 7.1, 7.4, 0.4, 0.4); k.box('plain', 0, 7.45, -0.9, 4.4, 0.2, 2.3, ROOM, 0.03); balustrade(k, 'plain', [[-2.15, 0.1], [2.15, 0.1]], 7.65, 0.95, ROOM, 0.36, false, true);
      // boogveld boven de loggia
      { const boog: P2[] = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (i / 16); return [Math.cos(a) * 1.62, 12.1 + Math.sin(a) * 1.62]; }); const rand: P2[] = [[-2.2, 12.1], [-1.62, 12.1], ...boog.reverse().slice(1, -1), [1.62, 12.1], [2.2, 12.1], [2.2, 14.3], [-2.2, 14.3]]; k.plate('plain', rand, -0.5, 0, ROOM, [], true);
        for (let i = 0; i < 16; i++) { const a = (Math.PI * (i + 0.5)) / 16; const p = (R: number, t: number): P3 => [Math.cos(t) * R, 12.1 + Math.sin(t) * R, 0.1], t0 = (Math.PI * i) / 16, t1 = (Math.PI * (i + 1)) / 16; k.quad('plain', p(1.62, t0), p(2, t0), p(2, t1), p(1.62, t1), a > 1.4 && a < 1.7 ? ROOM2 : ROOM); } k.box('plain', 0, 13.6, 0.05, 0.4, 0.75, 0.35, ROOM2); }
      k.box('plain', 0, 14.3, -0.1, 4.4, 2.3, 0.3, ROOM); for (let i = 0; i < 17; i++) k.box('plain', -1.92 + i * 0.24, 15, 0.08, 0.12, 0.85, 0.08, ROOM2);
      lijst(0, 16.6, 7.4, 0.85, 0.95); k.cap('snow', [[-3.7, 0], [3.7, 0], [3.7, -10], [-3.7, -10]], 17.5);
      k.box('plain', 0, 17.5, -0.65, 4.6, 2.7, 0.9, ROOM); k.box('plain', 0, 18.1, -0.17, 2.7, 1.4, 0.06, ROOM2); k.box('plain', 0, 18.25, -0.13, 2.4, 1.1, 0.06, ROOM); for (const s of [-1, 1]) for (const e of [1.65, 1.95]) k.box('plain', s * e, 18.2, -0.19, 0.12, 1.3, 0.05, 0x8d8468); lijst(0, 20.2, 4.6, 0.25, 0.3, -0.2); kuif(0, 20.5, -0.6, 3.7, 1.9);
      for (const s of [-1, 1]) k.box('plain', s * 3.35, 17.5, -4.6, 0.6, 2, 6.4, ROOM, 0.06); tube(k, 'metal', [[0, 8.5, 0.2], [0.5, 15.6, 2.6]], 0.05, 0xe5e5e0); // zijbalustraden en vlaggenstok

      // ---------- lage zijvleugels ----------
      for (const s of [-1, 1]) {
        const xi = s * LIJF, xb = s * LAAG, x0 = Math.min(xi, xb), x1 = Math.max(xi, xb), m = (xi + xb) / 2;
        k.at(0, 0, ZIJ, 0, () => { // voorkant
          const v = m - s * 0.35; wand('brick', x0, x1, 1.6, 6.6, [-0.75, 0.75].flatMap((e) => [venster(v + e, 3.7, 1.1, 0.9), venster(v + e, 5, 1.1, 0.95)]), ROOD); k.box('plain', v, 1.6, 0.08, 3.1, 1.6, 0.24, ROOM); k.box('plain', v, 2, 0.2, 2.7, 1, 0.06, 0x7a3b40); pijler(xb - s * 0.55, 1.6, 6.6, 1.1); k.box('plain', v, 4.68, 0.05, 3.1, 0.26, 0.2, ROOM); k.box('plain', v, 1.6, 0.05, 0.36, 5, 0.22, ROOM);
          k.box('plain', m, 6.1, 0.05, LAAG - LIJF, 0.55, 0.3, ROOM); lijst(m, 6.6, LAAG - LIJF, 0.4, 0.7); plint(x0, x1); k.box('plain', xb - s * 0.55, 7.3, -0.4, 1.1, 1, 1.1, ROOM, 0.07);
        });
        balustrade(k, 'plain', [[x0 + (s > 0 ? 0 : 1), ZIJ - 0.2], [x1 - (s > 0 ? 1 : 0), ZIJ - 0.2]], 7.3, 0.9, ROOM, 0.36, false, true); k.cap('snow', [[x0, ZIJ], [x1, ZIJ], [x1, -10], [x0, -10]], 7.3);
        // Lange zijgevel: pijlers met daartussen steeds een raamvak; daarboven de glazen foyer, en achteraan een hogere dichte gevel.
        k.at(xb, 0, s > 0 ? ZIJ : -42.7, (s * Math.PI) / 2, () => {
          const len = 38.1, n = 7, w = len / n; plint(0, len);
          for (let i = 0; i < n; i++) { const a = i * w, b = a + w, c = (a + b) / 2, achter = s > 0 ? i > 3 : i < 3, top = achter ? 11.2 : 6.6, deur = i === 3;
            const o = [-1.05, 1.05].flatMap((e) => [deur ? venster(c + e, 1.65, 1.5, 2.5, { fill: 'window-lit' }) : venster(c + e, 2.1, 1.4, 1.9), venster(c + e, 4.7, 1.4, 1.2), ...(achter ? [venster(c + e, 8, 1.3, 1.9)] : [])]);
            wand('brick', a, b, 1.6, top, o, ROOD); k.box('plain', c, 4.12, 0.05, w, 0.4, 0.2, ROOM); k.box('plain', c, 6.1, 0.04, w, 0.5, 0.2, ROOM); pijler(a + 0.35, 1.6, top, 0.8, 0, 0.25); lijst(c, 6.6, w, 0.3, 0.6); if (achter) lijst(c, 11, w, 0.4, 0.6); }
          pijler(len - 0.35, 1.6, s > 0 ? 11.2 : 6.6, 0.8, 0, 0.25);
        });
        const za = -26.4, xo = s * (LAAG - 0.5); k.at(xo, 0, s > 0 ? -10 : za, (s * Math.PI) / 2, () => { pui(k, r, 0, 16.4, 7.2, 9.8, 0, 1.17, 0xdfe5e6); for (let j = 0; j < 14; j++) for (let i = 0; i < 4; i++) { const h = (t: number): [number, number] => [9.8 + Math.sin(t) * 2.1, -(1 - Math.cos(t)) * 3.7]; const [y0, z0] = h((i / 4) * 1.57), [y1, z1] = h(((i + 1) / 4) * 1.57), a = j * 1.171, b = a + 1.171; k.quad(j % 3 === 1 ? 'window-lit' : 'glass', [a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]); if (i < 4) tube(k, 'metal', [[a, y0 + 0.02, z0], [a, y1 + 0.02, z1]], 0.04, 0xdfe5e6); } });
        k.at(0, 0, -10, 0, () => { const p: P2[] = [[xi, 7.2], [xo, 7.2], ...Array.from({ length: 7 }, (_, i): P2 => { const t = (i / 6) * 1.57; return [xo - s * (1 - Math.cos(t)) * 3.7, 9.8 + Math.sin(t) * 2.1]; })]; k.face('glass', p); });
        k.cap('snow', [[x0, za], [x1, za], [x1, -42.7], [x0, -42.7]], 11.5); k.at(0, 0, za, 0, () => wand('brick', x0, x1, 7, 11.5, [], ROOD)); k.at(0, 0, -42.7, Math.PI, () => wand('brick', -x1, -x0, -1, 11.5, [], ROOD));
      }

      // ---------- zaal met zinken dak en fronton, lantaarn, toneeltoren ----------
      const OOST = 17.4, NOK = 21.9;
      for (const s of [-1, 1]) k.at(s * LIJF, 0, s > 0 ? -9.9 : -30, (s * Math.PI) / 2, () => { wand('brick', 0, 20.1, 7, OOST, Array.from({ length: 4 }, (_, i) => venster(2.6 + i * 5, 13.4, 1.4, 2.3, { shape: 'round', fill: lit(0.3) })), ROOD); for (let i = 0; i <= 4; i++) k.box('plain', 0.3 + i * 4.9, 12, 0.05, 0.8, 5.4, 0.3, ROOM); lijst(10, OOST - 0.6, 20.1, 0.5, 0.7); });
      k.at(0, 0, -9.95, 0, () => { wand('brick', -LIJF, LIJF, 15.5, OOST, [], ROOD); k.face('brick', [[-LIJF, OOST], [LIJF, OOST], [0, NOK]], [], 0, ROOD); for (const s of [-1, 1]) { tube(k, 'plain', [[s * (LIJF + 0.4), OOST, 0.15], [0, NOK + 0.15, 0.15]], 0.3, ROOM); } k.box('plain', 0, OOST - 0.3, 0.15, LIJF * 2 + 0.6, 0.4, 0.5, ROOM, 0.06);
        k.box('plain', 0, NOK, 0.1, 0.9, 0.7, 0.7, ROOM); tube(k, 'plain', [[-0.25, NOK + 0.8, 0.1], [-0.75, NOK + 1.4, 0.1], [-0.45, NOK + 2, 0.1], [-0.7, NOK + 2.4, 0.1]], 0.1, ROOM2); tube(k, 'plain', [[0.25, NOK + 0.8, 0.1], [0.75, NOK + 1.4, 0.1], [0.45, NOK + 2, 0.1], [0.7, NOK + 2.4, 0.1]], 0.1, ROOM2); k.box('plain', 0, NOK + 1.9, 0.1, 1.1, 0.1, 0.1, ROOM2); // lier
        for (const s of [-1, 1]) kuif(s * (LIJF - 0.4), OOST + 0.2, 0, 1.4, 1.1); });
      k.at(0, OOST, -20, Math.PI / 2, () => k.gableRoof(0, 0, 0, 20.1, LIJF * 2, NOK - OOST, 0x8b979d, 0.3, 0.12));
      { const a = (R: number): P2[] => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * Math.PI * 2; return [Math.sin(t) * R, -23.7 + Math.cos(t) * R]; }); k.loft('metal', [{ y: 20.8, pts: a(1.6) }, { y: 22.6, pts: a(1.6) }], 0x8b979d); k.loft('window-lit', [{ y: 22.6, pts: a(1.5) }, { y: 23.2, pts: a(1.5) }]); k.loft('metal', [{ y: 23.2, pts: a(1.9) }, { y: 23.35, pts: a(1.9) }], 0xb8c0c4, false, true); k.loft('snow', [{ y: 23.35, pts: a(1.9) }, { y: 24.4, pts: a(0.1) }], undefined, true); }
      const T = 24, TN = 27.9; blok(k, -13.2, 13.2, -48.6, -30, (len, kant) => {
        wand('brick', 0, len, -1, T, kant === 'x+' || kant === 'x-' ? [4, 9.3, 14.6].map((x) => venster(x, 18.4, 1.3, 2.4, { shape: 'round', fill: 'blind', fillColor: 0xa9585d, bars: undefined })) : [], ROOD);
        for (const x of [0.5, len / 2, len - 0.5]) if (x !== len / 2 || kant === 'z-') k.box('plain', x, 11.5, 0.05, 1, T - 11.5, 0.3, ROOM); k.box('plain', len / 2, 16.9, 0.05, len, 0.35, 0.25, ROOM, 0.03); lijst(len / 2, T - 0.7, len, 0.5, 0.8); });
      for (const [z, ry] of [[-30, 0], [-48.6, Math.PI]] as const) k.at(0, 0, z, ry, () => { k.face('brick', [[-13.2, T], [13.2, T], [0, TN]], [], 0, ROOD); for (const s of [-1, 1]) tube(k, 'plain', [[s * 13.5, T, 0.1], [0, TN + 0.1, 0.1]], 0.25, ROOM); });
      k.at(0, T, -39.3, Math.PI / 2, () => k.gableRoof(0, 0.1, 0, 18.6, 26.4, TN - T, 0x4c535c, 0.3, 0.14));
      // ---------- lage achterbouw ----------
      const achter = (x0: number, x1: number, z0: number, z1: number, h: number) => { blok(k, x0, x1, z0, z1, (len) => { const n = Math.floor(len / 3.4); wand('brick', 0, len, -1, h, n < 2 ? [] : Array.from({ length: n }, (_, i) => ((i + 0.5) * len) / n).flatMap((x) => [1.5, 5.3, 8.6].filter((y) => y + 2 < h).map((y) => venster(x, y, 1.2, 1.7))), ROOD); lijst(len / 2, h - 0.5, len, 0.3, 0.5); }); k.cap('snow', [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], h - 0.05); };
      achter(-12.6, 13, -52.2, -48.5, 13); achter(-8.9, 7.9, -61.4, -52.2, 11);
    });
    const g = k.finish('stadsschouwburg'), m = letters('STADSSCHOUWBURG', 3.9, 0.42, '#5d4f33', '#e9dcb9'), [x, z] = wereld(0, 0.07); m.position.set(x - O[0], 6.72, z - O[1]); m.rotation.y = Math.atan2(-U[1], U[0]); m.name = 'stadsschouwburg-naam'; g.add(m);
    return g;
  },
};
