// Rond de Euroborg: de betonnen trappen van het plein naar het water en het driehoekige gebouw aan de noordkant.
// Trappen: plaats en breedte van de luchtfoto, hoogten uit AHN. Gebouw: omtrek uit de BAG, hoogte uit AHN, gevel naar luchtfoto's; de begane grond is een schatting.
import { Kit, rng, type Opening, type P2, type P3 } from '../centrum/kit';
import { sides, tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { metBeton } from './stadion';

type XZ = [number, number];
// ---------- trappen: s loopt langs de bovenrand, d van het plein naar het water ----------
const A: XZ = [1860, 1239.2], U: XZ = [0.62947, 0.77702], N: XZ = [-0.77702, 0.62947], S0 = 3, S1 = 73, D0 = 1.2, TREDE = 0.58, OP = 0.44, AANTAL = 13, BOVEN = 7.1;
const punt = (s: number, d: number): XZ => [A[0] + U[0] * s + N[0] * d, A[1] + U[1] * s + N[1] * d];
const strook = (s0: number, s1: number, d0: number, d1: number): XZ[] => [punt(s0, d1), punt(s1, d1), punt(s1, d0), punt(s0, d0)];
export const trappen: Landmark = {
  id: 'euroborg-trappen', name: 'Trappen Euroborg', replaces: [], position: [A[0], 0, A[1]], rotationY: 0,
  level: { outer: strook(-0.5, S1 + 1, D0 + 0.1, 11), y: 0.95 },
  // De bovenrand loopt vier meter door op het plein: het hoogteraster is grof en zakt daar al weg.
  walkable: [{ outer: strook(S0 - 1, S1 + 1, -4.2, D0), y: BOVEN + 0.04 }, ...Array.from({ length: AANTAL }, (_, i) => ({ outer: strook(S0, S1, D0 + i * TREDE, D0 + (i + 1) * TREDE), y: BOVEN - (i + 1) * OP }))],
  build({ quality }) {
    const k = new Kit(quality);
    k.at(0, 0, 0, Math.atan2(-U[1], U[0]), () => { // x = s, z = d
      const len = S1 - S0, m = (S0 + S1) / 2;
      k.box('plain', m, BOVEN - 0.6, D0 - 0.3, len, 0.62, 0.6, 0xc9c5b9, 0.05); k.box('snow', m, BOVEN - 0.8, (D0 - 4.8) / 2, len + 2, 0.83, D0 + 3.6);
      for (let i = 0; i < AANTAL; i++) { const y = BOVEN - (i + 1) * OP, d = D0 + i * TREDE; k.box('plain', m, y - 1.2, d + TREDE / 2, len, 1.2, TREDE, i % 2 ? 0xbfbbaf : 0xb7b3a7); k.box('snow', m, y, d + 0.2, len - 0.3, 0.04, 0.34); }
      for (const s of [S0 - 0.2, S1 + 0.2]) for (let i = 0; i < AANTAL; i++) k.box('plain', s, 0, D0 + (i + 0.5) * TREDE, 0.4, BOVEN + 0.25 - (i + 0.5) * OP, TREDE, 0xc9c5b9, 0.05);
      const eind = D0 + AANTAL * TREDE, yE = BOVEN - AANTAL * OP;
      for (const s of [S0 + 0.3, 28.7, 55.3, S1 - 0.3]) for (const e of [-0.6, 0.6]) { if (s + e < S0 || s + e > S1) continue; // witte leuningen
        const p = (d: number, y: number): P3 => [s + e, y, d]; for (const h of [0.55, 1]) tube(k, 'plain', [p(D0, BOVEN + h - OP), p(eind, yE + h)], 0.04, 0xf1f1ec);
        for (let i = 0; i <= AANTAL; i += 3) k.box('plain', s + e, BOVEN - (i + 1) * OP, D0 + (i + 0.5) * TREDE, 0.07, 1.05, 0.07, 0xf1f1ec); }
    });
    return k.finish('euroborg-trappen');
  },
};

// ---------- hoge schuine masten met een wit reflectievlak, rond het plein ----------
const MAST: [number, number, number][] = [[1894.5, 1281.6, 0.7], [1880.6, 1249.6, 0.7], [1856.6, 1224.2, 0.4], [1933, 1287, 1.6], [1965, 1287.5, 1.5], [2039, 1277.6, 2.4], [1857, 1160, 0], [1857, 1192, 0]];
export const masten: Landmark = {
  id: 'euroborg-masten', name: 'Lichtmasten Euroborg', replaces: [], position: [1933, 7.2, 1287], rotationY: 0,
  colliders: MAST.map(([x, z]) => ({ outer: [[x - 0.2, z + 0.2], [x + 0.2, z + 0.2], [x + 0.2, z - 0.2], [x - 0.2, z - 0.2]] as XZ[], y0: 6, y1: 12 })),
  build({ quality }) {
    const k = new Kit(quality);
    for (const [x, z, r] of MAST) k.at(x - 1933, 0, z - 1287, r, () => {
      tube(k, 'metal', [[0, -0.5, 0], [0, 8.6, 1.2]], 0.11, 0xd4d7d6); k.box('metal', 0, 2.2, 0.45, 0.5, 0.4, 0.4, 0xd4d7d6); k.box('window-lit', 0, 2.62, 0.45, 0.4, 0.05, 0.3);
      k.at(0, 8.4, 1.2, 0, () => { k.quad('plain', [-1.1, -0.9, 0.5], [1.1, -0.9, 0.5], [1.1, 1, -0.5], [-1.1, 1, -0.5], 0xffffff); k.quad('plain', [1.1, -0.9, 0.45], [-1.1, -0.9, 0.45], [-1.1, 1, -0.55], [1.1, 1, -0.55], 0xe9e9e4); });
    });
    return k.finish('euroborg-masten');
  },
};

// ---------- driehoekig gebouw ----------
const PLAN: XZ[] = [[1930.67, 1067.09], [1955.32, 1073.7], [2027.4, 1073.68], [2027.39, 1039.31], [1976.24, 988.16]], C: XZ = [1983, 1048], G = 4, ROMP = 3.9, H = 11.3;
export const driehoek: Landmark = {
  id: 'boumaboulevard-driehoek', name: 'Euroborg, driehoekig gebouw', replaces: ['0014100010918398'], position: [C[0], G, C[1]], rotationY: 0,
  colliders: [{ outer: PLAN, y0: G - 4, y1: G + H }],
  build({ quality }) {
    const k = new Kit(quality), r = rng(918), q = PLAN.map(([x, z]): P2 => [x - C[0], z - C[1]]);
    sides(k, q, 0, (len, i) => {
      const o: Opening[] = [], n = Math.floor((len - 5) / 5.2);
      for (let j = 0; j <= n; j++) for (const hoog of [0, 1]) if (r() < 0.62) { const d = 1.5; o.push({ x: -len / 2 + 2.5 + ((len - 5) * j) / Math.max(1, n), y: (hoog ? 8.7 : 5.9) - d / 2, w: d, h: d, shape: 'circle', depth: 0.45, fill: r() < 0.4 ? 'window-lit' : 'glass', sill: false }); }
      k.wall('brick', [[-len / 2, ROMP], [len / 2, ROMP], [len / 2, H], [-len / 2, H]], o, 0xe9e4d6); k.box('plain', 0, H, -0.2, len, 0.3, 0.6, 0xc8c6bd, 0.1);
      // Winkelruiten onder de betonnen rand; aan de stadionkant ligt het plein even hoog als die rand.
      const w = Math.max(1, Math.round(len / 3)), b = len / w; if (i !== 1) for (let j = 0; j < w; j++) { const x = -len / 2 + j * b; k.quad(r() < 0.55 ? 'window-lit' : 'glass', [x, -3.5, -0.8], [x + b, -3.5, -0.8], [x + b, ROMP, -0.8], [x, ROMP, -0.8]); k.box('plain', x, -3.5, -0.75, 0.12, ROMP + 3.5, 0.15, 0x3b4145); if (j % 3 === 0) k.box('plain', x, -3.5, -0.35, 0.6, ROMP + 3.5, 0.6, 0xd9d4c6); }
      else k.quad('plain', [-len / 2, -3.5, 0], [len / 2, -3.5, 0], [len / 2, ROMP, 0], [-len / 2, ROMP, 0], 0xcfcabd);
    });
    k.cap('plain', q, ROMP, 0x9b9d99, true); k.cap('snow', q, H - 0.05);
    // Achtvormig stalen scherm om de installaties, van de luchtfoto.
    const acht = ([[645, 500], [690, 470], [750, 490], [768, 530], [745, 590], [780, 660], [785, 710], [715, 775], [650, 740], [622, 690], [640, 640], [665, 590]] as XZ[]).map(([x, y]): P2 => [1900 + x / 7.5 - C[0], 960 + y / 7.5 - C[1]]).reverse();
    for (let y = 0; y < 8; y++) tube(k, 'metal', acht.map(([x, z]): P3 => [x, H + 0.4 + y * 0.45, z]), 0.07, 0xc9cdce, true);
    for (const [x, z] of acht) k.box('metal', x, H, z, 0.16, 3.9, 0.16, 0xc9cdce);
    k.box('metal', acht[1][0], H, acht[1][1] + 5, 8, 2.4, 6, 0xaab0b2, 0.14); k.box('metal', acht[8][0] + 7, H, acht[8][1] - 6, 9, 2.6, 7, 0xaab0b2, 0.14);
    for (let i = 0; i < 9; i++) { const f = i / 9, a: XZ = [1938 + f * 34, 1064 - f * 66]; k.at(a[0] - C[0], H + 0.15, a[1] - C[1], 0, () => k.quad('glass', [0, 0, 0.9], [10 - f * 4, 0, 0.9 + 2], [10 - f * 4, 0.5, 0.2 + 2], [0, 0.5, 0.2])); }
    return metBeton(k.finish('boumaboulevard-driehoek'));
  },
};
