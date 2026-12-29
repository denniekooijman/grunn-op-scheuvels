// Sportcentrum Europapark (2019): twee op elkaar geschoven lagen van lichtgrijze ribbels met glas ertussen. Omtrek en hoogte uit BAG en
// AHN, de bovenste laag en het dakterras van de luchtfoto, de gevels naar twee foto's. De oostkant staat op geen foto en is een gok.
import { Kit, rng, type P2 } from '../centrum/kit';
import { sides } from '../centrum/parts';
import type { Landmark } from '../centrum/types';

const A: P2 = [2011.17, 1577.23], B: P2 = [2047.15, 1586.97], C: P2 = [2072.07, 1590.7], D: P2 = [2079.54, 1558.68], E: P2 = [2083.58, 1531.34], F: P2 = [2050.64, 1526.45], G: P2 = [2019.4, 1520.84];
const O: P2 = [2045, 1555], GROND = 2.23, L1 = 3.3, L2 = 9.1, L3 = 11.3, TOP = 14.1, GRIJS = 0xc6c8c4, KOZIJN = 0x4a4f52;
const ccw = (p: P2[]): P2[] => (p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) < 0 ? p : [...p].reverse());
const lok = (p: P2[]): P2[] => ccw(p).map(([x, z]) => [x - O[0], z - O[1]]);
const zelfde = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1;

/** Horizontale metalen ribbels, elke strook helt iets naar voren zodat er een schaduwlijn onder valt. */
function ribbels(k: Kit, x0: number, x1: number, y0: number, y1: number, z = 0) {
  if (x1 - x0 < 0.05 || y1 - y0 < 0.05) return;
  const n = Math.max(1, Math.round((y1 - y0) / 0.36)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * h, b = a + h, c = i % 3 === 1 ? 0xb9bcb9 : GRIJS;
    k.quad('plain', [x0, a, z + 0.09], [x1, a, z + 0.09], [x1, b, z], [x0, b, z], c);
    k.quad('plain', [x0, a, z], [x1, a, z], [x1, a, z + 0.09], [x0, a, z + 0.09], 0x7e8280);
  }
}
/** Glasstrook met stijlen; groepjes ruiten zijn verlicht. */
function glas(k: Kit, r: () => number, x0: number, x1: number, y0: number, y1: number, z = -0.25, stap = 1.6) {
  const n = Math.max(1, Math.round((x1 - x0) / stap)), w = (x1 - x0) / n; let aan = r() < 0.6;
  for (let i = 0; i < n; i++) {
    if (r() < 0.3) aan = !aan; const a = x0 + i * w;
    k.quad(aan ? 'window-lit' : 'glass', [a, y0, z], [a + w, y0, z], [a + w, y1, z], [a, y1, z]);
    k.box('metal', a, y0, z + 0.05, 0.08, y1 - y0, 0.1, KOZIJN);
  }
  k.box('metal', (x0 + x1) / 2, y0, z + 0.05, x1 - x0, 0.1, 0.1, KOZIJN); k.box('metal', (x0 + x1) / 2, y1 - 0.1, z + 0.05, x1 - x0, 0.1, 0.1, KOZIJN);
  for (const [y, f] of [[y0, 1], [y1, -1]]) { const q: [number, number, number][] = [[x0, y, z], [x1, y, z], [x1, y, 0], [x0, y, 0]]; if (f > 0) q.reverse(); k.quad('plain', q[0], q[1], q[2], q[3], 0x8b8f8d); }
}
const plan = [A, B, C, D, E, F, G];
export const sportcentrum: Landmark = {
  id: 'sportcentrum-europapark', name: 'Sportcentrum Europapark', replaces: ['0014100022191637'], position: [O[0], GROND, O[1]], rotationY: 0,
  colliders: [{ outer: ccw(plan), y0: GROND - 1.5, y1: GROND + L2 }],
  build({ quality }) {
    const k = new Kit(quality), r = rng(2019), w = ccw(plan), q = lok(plan);
    sides(k, q, 0, (len, i) => {
      const p = w[i], n = w[(i + 1) % w.length], a = -len / 2, b = len / 2, is = (s: P2, t: P2) => (zelfde(p, s) && zelfde(n, t)) || (zelfde(p, t) && zelfde(n, s));
      const naarZuid = n[1] > p[1], naarOost = n[0] > p[0];
      k.box('stone', 0, -1.2, 0, len, 1.25, 0.12, 0x8d8f8c);
      if (is(G, A)) { // west: glas op de begane grond en een lange vensterstrook
        const z = naarZuid ? 1 : -1, x0 = Math.min(z * (b - 3), a * z), x1 = Math.max(z * (b - 3), a * z);
        glas(k, r, x0, x1, 0.05, L1); ribbels(k, z > 0 ? x1 : a, z > 0 ? b : x0, 0, L1);
        ribbels(k, a, b, L1, 5.2); glas(k, r, a + 5, b - 5, 5.2, 7.1); ribbels(k, a, a + 5, 5.2, 7.1); ribbels(k, b - 5, b, 5.2, 7.1); ribbels(k, a, b, 7.1, L2);
      } else if (is(F, G)) {
        glas(k, r, a + 0.5, b - 0.5, 0.05, L1); ribbels(k, a, b, L1, 4.6); glas(k, r, a + 1, b - 1, 4.6, 7.1); ribbels(k, a, b, 7.1, L2);
      } else if (is(A, B)) { // zuid: ingang links, daarboven een smalle strook
        const u = (v: number) => (naarOost ? a + v : b - v), s = (v0: number, v1: number): [number, number] => [Math.min(u(v0), u(v1)), Math.max(u(v0), u(v1))];
        k.box('plain', (s(0, 5)[0] + s(0, 5)[1]) / 2, 0, -0.05, 5, L1, 0.1, 0x565b5e); glas(k, r, ...s(5, 9), 0.05, L1); k.box('plain', (s(9, 14)[0] + s(9, 14)[1]) / 2, 0, -0.05, 5, L1, 0.1, 0x8a9396);
        ribbels(k, ...s(14, len), 0, L1); ribbels(k, a, b, L1, 5.3); glas(k, r, ...s(2, 25), 5.3, 6.7); ribbels(k, ...s(0, 2), 5.3, 6.7); ribbels(k, ...s(25, len), 5.3, 6.7); ribbels(k, a, b, 6.7, L2);
      } else ribbels(k, a, b, 0, L2);
    });
    // Donkere kern achter het glas en het besneeuwde dak van de zalen.
    const m = (p: P2, f = 0.985): P2 => [p[0] * f, p[1] * f];
    k.loft('plain', [{ y: 0, pts: q.map((p) => m(p)) }, { y: L2 - 0.4, pts: q.map((p) => m(p)) }], 0x3c4042); k.cap('snow', q, L2 - 0.35);
    // Bovenste laag boven de westkant: rondom glas, met een overstekende rand.
    const laag: P2[] = [[2018.5, 1519.6], [2009.9, 1580.4], [2026.6, 1585.0], [2036.4, 1522.8]], kern: P2[] = [[2020.0, 1521.6], [2012.0, 1576.9], [2025.9, 1580.6], [2034.9, 1524.2]];
    const lq = lok(laag), kq = lok(kern);
    sides(k, kq, 0, (len) => glas(k, r, -len / 2, len / 2, L2 - 0.4, L3, 0, 1.8));
    sides(k, lq, 0, (len) => ribbels(k, -len / 2, len / 2, L3, TOP)); k.cap('plain', lq, L3, 0xa9aba6, true); k.cap('snow', lq, TOP - 0.25);
    for (const [x, z, a] of [[2021.5, 1530, 2.6], [2020, 1542, 3.2], [2016.5, 1566, 2.4]]) k.box('metal', x - O[0], TOP - 0.3, z - O[1], a, 1.0, 2, 0xa7abab, 0.14);
    // Dakterras met open rand aan de noordkant en een opbouw erachter.
    const rand: P2[] = [[2036.2, 1522.8], [2050.9, 1525.4], [2050.8, 1526.0], [2036.1, 1523.4]], muur: P2[] = [[2050.9, 1525.4], [2048.3, 1545.2], [2047.7, 1545.2], [2050.3, 1525.4]], kast: P2[] = [[2033.2, 1544], [2048.3, 1545.9], [2047.2, 1552.4], [2032.0, 1550.5]];
    for (const [v, y] of [[rand, L3], [muur, L2 - 0.4], [kast, L2 - 0.4]] as [P2[], number][]) { const s = lok(v); sides(k, s, 0, (len) => ribbels(k, -len / 2, len / 2, y, TOP)); k.cap('snow', s, TOP); if (y === L3) k.cap('plain', s, y, 0xa9aba6, true); }
    return k.finish('sportcentrum-europapark');
  },
};
