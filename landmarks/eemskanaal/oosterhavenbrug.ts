// Oosterhavenbrug: brede klapbrug tussen de Oosterhaven en het Eemskanaal, met een gesloten witte kelderpijler, een brugwachtershuisje
// op een poot en turquoise leuningen. Omtrek, stroken en hoogte uit BGT en AHN, plaats van palen en huisje van de luchtfoto, vormen naar foto's.
import { Kit, type P2, type P3 } from '../centrum/kit';
import { tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { dek, type XZ } from './dek';

const TURKOOIS = 0x3f8f88, WIT = 0xe4e3dc, BETON = 0xb7b4aa, HOUT = 0x6b5a4c;
const D = dek({
  a: [1170.76, -38.29], b: [1195.93, -4.02], t: [-13.5, 73.4], scheef: -0.153, w: [-14.1, 14.2], open: [0, 60],
  hoogte: [[-13.5, 5.05], [-8, 5.2], [0, 5.42], [8, 5.62], [16, 5.76], [24, 5.87], [32, 5.98], [40, 6.03], [60, 6.05], [73.4, 6.0]],
  stroken: [[-13.6, -12.4, 'stoep'], [-12.4, -10, 'fiets'], [-10, -9.6, 'berm'], [-9.6, -3.2, 'weg'], [-3.2, 3.4, 'baan'], [3.4, 9.8, 'weg'], [9.8, 10.2, 'berm'], [10.2, 12.5, 'fiets'], [12.5, 13.8, 'stoep']],
});
/** Pijlers als [van, tot] langs de brug: de noordelijke, en de kelderpijler waar het contragewicht in draait. De val ligt ertussen. */
const NOORD = [8.4, 12.2], KELDER = [27.4, 31.6], VAL = [12.4, 27.3], KOLOMMEN = [43.6, 57.5], WAND = 71;
const HUIS: XZ = [7.8, 19.4], MASTEN: XZ[] = [[40.6, 15.3], [45.6, -15.2]];
/** Remmingwerk aan beide kanten, gemeten op de luchtfoto. */
const HEKKEN: XZ[][] = [
  [[10.4, 14.6], [7.8, 27.7]], [[26.3, 14.6], [26, 21.2], [26.7, 24.4]], [[24.9, 14.6], [23.9, 20.8], [26, 21.2]],
  [[14.1, -14.6], [15.1, -25.5]], [[29.6, -14.6], [31, -20.7], [33.2, -23.1]], [[31.8, -14.6], [33.2, -20.2], [33.2, -23.1]],
];
const poot = ([x, z]: XZ, r: number): XZ[] => D.recht(x - r, x + r, z - r, z + r);

export const oosterhavenbrug: Landmark = {
  id: 'oosterhavenbrug', name: 'Oosterhavenbrug', replaces: ['0014100040018838'], bridge: 'Oosterhavenbrug', position: [1170.76, 0, -38.29], rotationY: 0,
  walkable: D.walkable,
  colliders: [
    ...D.leuning, { outer: D.vak(NOORD[0], NOORD[1], -14.4, 14.6), y0: -0.5, y1: 4.6 }, { outer: D.vak(KELDER[0], KELDER[1], -14.6, 14.8), y0: -0.5, y1: 4.8 },
    ...KOLOMMEN.flatMap((t) => [-11, -3.7, 3.7, 11].map((w) => ({ outer: poot(D.plek(t, w), 0.6), y0: 0, y1: 4.9 }))), { outer: D.vak(WAND, 73.3, -14, 14.1), y0: 0, y1: 4.9 },
    { outer: poot(HUIS, 1.5), y0: -0.5, y1: 6 }, ...MASTEN.map((m) => ({ outer: poot(m, 0.9), y0: 0, y1: 12 })),
    ...HEKKEN.flatMap((p) => p.slice(1).map((q, i) => ({ outer: D.staaf(p[i], q, 0.35), y0: -0.5, y1: 2.6 }))),
  ],
  build({ quality }) {
    const k = new Kit(quality), hi = quality === 'high';
    k.at(0, 0, 0, D.hoek, () => {
      D.rijdek(k, (t) => (t > VAL[0] && t < VAL[1] ? { zij: 0x8b9294, onder: 0x6d7375, band: TURKOOIS, dik: 1.0 } : { zij: BETON, onder: 0x8d8b84, band: TURKOOIS, dik: 1.05 }));
      // Stalen liggers onder de val, betonnen onder de rest.
      for (let w = -12; w <= 12.1; w += 3) for (const [a, b, kl] of [[VAL[0], VAL[1], 0x7b8284], [KELDER[1], KOLOMMEN[0], 0x9c9a92], [KOLOMMEN[0], WAND, 0x9c9a92], [-6, NOORD[0], 0x9c9a92]]) { const [x0] = D.plek(a, w), [x1] = D.plek(b, w), h = Math.min(D.y(a), D.y(b)) - 1.4; k.box('plain', (x0 + x1) / 2, h, w, x1 - x0, 0.5, 0.35, kl); }
      D.reling(k, TURKOOIS, [1.12, 0.86, 0.6, 0.34], hi ? 2 : 4); for (const t of VAL) D.naad(k, t);
      // ---- pijlers: plat blok met schuine dwarslijn ----
      const blok = (t0: number, t1: number, w0: number, w1: number, y0: number, y1: number, kl: number) => { const p = ([[t0, w1], [t1, w1], [t1, w0], [t0, w0]] as P2[]).map(([t, w]) => D.plek(t, w)); k.loft('plain', [{ y: y0, pts: p }, { y: y1, pts: p }], kl, true); };
      blok(NOORD[0], NOORD[1], -14.4, 14.6, -1, 4.55, BETON); blok(NOORD[0] - 0.2, NOORD[1] + 0.2, -14.7, 14.9, -1, 1.0, 0x9a978d);
      blok(KELDER[0], KELDER[1], -14.6, 14.8, -1, 4.85, WIT); blok(KELDER[0] - 0.15, KELDER[1] + 0.15, -14.8, 15, -1, 0.95, 0x8f8d86); blok(WAND, 73.4, -14, 14.1, -1, 5.1, BETON);
      // Rij kleine gaten en twee luiken in de zijde van de kelderpijler.
      const gat = (w: number, y0: number, b: number, h: number) => { const [x, z] = D.plek(KELDER[1], w); k.box('plain', x + 0.02, y0, z, 0.1, h, b, 0x2a2d2e); };
      for (let w = -12.5; w <= 12.6; w += 1.8) gat(w, 3.7, 0.4, 0.34); gat(9.5, 2.0, 1.0, 1.3); gat(-3, 2.0, 1.4, 1.6);
      // Torentjes op de koppen van de kelderpijler, met een gele rand.
      for (const w of [14.95, -14.95]) { const [x, z] = D.plek(29.4, w); k.box('plain', x, -1, z, 2.4, 9.0, 1.7, WIT); k.box('plain', x, 7.1, z, 2.46, 0.7, 1.76, 0xd9b23a); k.box('plain', x, 8.0, z, 2.7, 0.18, 2.0, 0x9b9a93, 0.1); k.box('metal', x, 8.2, z, 0.05, 1.5, 0.05, 0x6d7274); }
      for (const [t, w] of [[NOORD[0] + 1.6, 14.7], [NOORD[0] + 1.6, -14.5]]) { const [x, z] = D.plek(t, w); k.box('plain', x, -1, z, 3.6, 5.9, 1.3, BETON); k.box('metal', x, D.y(t), z, 1.2, 1.3, 0.6, 0xa9b0b0, 0.06); }
      // ---- kolommen onder de zuidkant, waar de kade onderdoor loopt ----
      for (const t of KOLOMMEN) { for (const w of [-11, -3.7, 3.7, 11]) { const [x, z] = D.plek(t, w); k.lathe('plain', x, z, [[0.5, 0.2], [0.5, 4.6]], hi ? 14 : 8, 0xc7c4ba); } blok(t - 0.6, t + 0.6, -13, 13, 4.5, 5.0, 0xa9a79e); }
      // ---- hoge witte masten op de zuidkade ----
      for (const [x, z] of MASTEN) {
        const ring = (b: number, d: number): P2[] => [[x - b, z + d], [x + b, z + d], [x + b, z - d], [x - b, z - d]];
        k.loft('plain', [{ y: 0.3, pts: ring(0.85, 0.7) }, { y: 0.75, pts: ring(0.85, 0.7) }, { y: 12.3, pts: ring(0.45, 0.4) }, { y: 12.9, pts: ring(0.3, 0.12) }], WIT, true); k.box('snow', x, 12.9, z, 0.6, 0.12, 0.24);
        tube(k, 'metal', [[x, 12.8, z], [x, 16.2, z]], 0.05, 0x9da4a6);
      }
      // ---- brugwachtershuisje op een poot ----
      {
        const [x, z] = HUIS, acht = (r: number, f = 1): P2[] => Array.from({ length: 8 }, (_, i): P2 => { const a = ((i + 0.5) * Math.PI) / 4; return [x + Math.sin(a) * r, z + Math.cos(a) * r * f]; });
        k.loft('plain', [{ y: -1, pts: acht(1.15) }, { y: 4.6, pts: acht(1.35) }, { y: 6.2, pts: acht(2.25) }], WIT); k.loft('plain', [{ y: 6.2, pts: acht(2.3) }, { y: 7.55, pts: acht(2.45) }], 0x1f7a6e, false, true);
        const r0 = acht(2.4), r1 = acht(2.65); r0.forEach((p, i) => { const q = r0[(i + 1) % 8], P = r1[i], Q = r1[(i + 1) % 8]; k.quad(i % 3 ? 'glass' : 'window-lit', [p[0], 7.55, p[1]], [q[0], 7.55, q[1]], [Q[0], 9.0, Q[1]], [P[0], 9.0, P[1]]); tube(k, 'plain', [[p[0], 7.5, p[1]], [P[0], 9.05, P[1]]], 0.07, WIT); });
        k.loft('plain', [{ y: 9.0, pts: acht(2.95) }, { y: 9.32, pts: acht(2.95) }], WIT, false, true); k.loft('snow', [{ y: 9.32, pts: acht(2.9) }, { y: 9.5, pts: acht(2.75) }], undefined, true);
        // Loopbrug van het dek naar het huisje.
        const [bx, bz] = D.plek(9.1, 14.4), by = D.y(9.1) + 0.1; k.quad('metal', [bx - 0.5, by, bz], [x - 0.5, 6.7, z - 2.1], [x + 0.5, 6.7, z - 2.1], [bx + 0.5, by, bz], 0x8c9392); k.quad('metal', [bx + 0.5, by - 0.1, bz], [x + 0.5, 6.6, z - 2.1], [x - 0.5, 6.6, z - 2.1], [bx - 0.5, by - 0.1, bz], 0x6d7374);
        for (const s of [-0.5, 0.5]) for (const h of [1, 0.55]) tube(k, 'metal', [[bx + s, by + h, bz], [x + s, 6.7 + h, z - 2.1]] as P3[], 0.03, TURKOOIS);
      }
      // ---- slagbomen en lantaarns ----
      for (const [t, w] of [[4.5, 13.2], [4.5, -13.1], [35.5, 13.2], [35.5, -13.1], [4.5, -9.8], [35.5, 10]]) D.boom(k, t, w, 7.6);
      for (const t of [-8, 20, 48, 68]) { D.lantaarn(k, t, 10, -1); D.lantaarn(k, t, -9.8, 1); }
      for (const p of HEKKEN) D.remming(k, p, 3.1, { paal: HOUT, kop: 0xd8d6cd, regel: 0x57493d, r: 0.24, stap: 2.4 });
    });
    return k.finish('oosterhavenbrug');
  },
};
