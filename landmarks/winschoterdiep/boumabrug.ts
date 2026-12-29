// Boumabrug: brede lage klapbrug met ronde betonnen pijlers, gebogen stalen leuningstijlen en schuine lichtgrijze kasten bij de slagbomen.
// Omtrek en dek uit de BGT, pijlers en palen van de luchtfoto, vorm naar een foto van Wutsje. De onderkant is een schatting.
import type { Landmark } from '../centrum/types';
import type { Kit, P2, P3 } from '../diep/kit';
import { SNOW, mix, dist, type Collider } from '../diep/bruggen-kit';
import { buildBridge, type Bridge } from '../diep/bruggen-span';

const D = 2.2, GR = 0xb4b6b0, ST = 0x9da5a8, A: P2 = [1729.53, 1185.69], B: P2 = [1751.07, 1164.11], C: P2 = [1768.44, 1178.74], E: P2 = [1746.51, 1200.73];
const m0: P2 = [1743.5, 1171.69], m1: P2 = [1736.3, 1178.9], z0: P2 = [1761, 1186.2], z1: P2 = [1753.7, 1193.52];
const blok = (x: number, z: number, r: number, y1: number): Collider => ({ outer: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y0: -0.5, y1 });
/** Leuning met naar buiten gebogen stijlen en vier buizen. */
function leuning(k: Kit, a: P2, b: P2, s: number) {
  const l = dist(a, b), n = Math.round(l / 2.1), u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v: P2 = [-u[1] * s, u[0] * s], bocht: [number, number][] = [[-0.25, 0], [0.42, 0.16], [0.85, 0.12], [1.12, -0.04]];
  for (let i = 0; i <= n; i++) { const p = mix(a, b, i / n); for (let j = 0; j < 3; j++) { const [y0, o0] = bocht[j], [y1, o1] = bocht[j + 1]; k.bar('metal', ST, [p[0] + v[0] * o0, D + y0, p[1] + v[1] * o0], [p[0] + v[0] * o1, D + y1, p[1] + v[1] * o1], 0.09, 0.09); } }
  for (const [y, o] of [[0.3, 0.13], [0.55, 0.15], [0.8, 0.13], [1.12, -0.04]]) { const p = (q: P2): P3 => [q[0] + v[0] * o, D + y, q[1] + v[1] * o]; k.bar('metal', y > 1 ? 0xc4cbcd : ST, p(a), p(b), y > 1 ? 0.09 : 0.045, y > 1 ? 0.09 : 0.045); if (y > 1) k.bar('snow', SNOW, [p(a)[0], D + y + 0.06, p(a)[2]], [p(b)[0], D + y + 0.06, p(b)[2]], 0.07, 0.04); }
}
const brug: Bridge = {
  id: 'boumabrug', name: 'Boumabrug', bridge: 'Boumabrug', lines: [[A, E], [m1, z1], [m0, z0], [B, C]], deck: D, walk: 3,
  spans: [{ kind: 'slab', under: 1.95, girders: 9, color: 0x9c9a92, edge: GR }, { kind: 'steel', under: 1.95, girders: 9, color: 0x7f8689, edge: 0xd2d4cf, edgeDepth: 0.35 }, { kind: 'slab', under: 1.95, girders: 9, color: 0x9c9a92, edge: GR }],
  rail: { style: 'none', color: ST }, railGap: true, wall: { color: 0xa19f97, mat: 'plain' }, pier: { t: 0.8, mat: 'plain', color: 0x9f9d95 },
  booms: [[1747.2, 1168.9, 2.36], [1737.0, 1179.3, -0.78], [1764.0, 1181.8, 2.36], [1753.2, 1192.4, -0.78], [1752.6, 1173.6, 2.36], [1743.2, 1183.9, -0.78]],
  extra(k, col) {
    leuning(k, A, B, -1); leuning(k, E, C, 1);
    // Ronde betonnen pijlers naast het dek, met een schuine schort en een zwarte stootrand.
    for (const vorm of [[[1747.4, 1167.8], [1743.6, 1165.2], [1740.4, 1165.1], [1739.6, 1168], [1740.6, 1170.4], [1742.6, 1172.4]], [[1760.6, 1186.6], [1763.4, 1188.9], [1767, 1189], [1767.7, 1185.6], [1766.9, 1183], [1765.4, 1182]]] as P2[][]) {
      const c: P2 = [vorm.reduce((s, q) => s + q[0], 0) / 6, vorm.reduce((s, q) => s + q[1], 0) / 6], p = vorm.map((q): P2 => mix(q, c, -0.12)), onder = p.map((q): P2 => mix(q, c, 0.12)), P = (q: P2, y: number): P3 => [q[0], y, q[1]];
      k.prism('plain', 0x8f8d83, onder, -0.4, 1.2); k.prism('plain', GR, p, 1.2, 2.05); k.prism('snow', SNOW, p.map((q) => mix(q, c, 0.05)), 2.05, 2.12);
      for (let i = 1; i < 4; i++) k.bar('metal', 0x23272a, P(mix(p[i], c, -0.02), 1.45), P(mix(p[i + 1], c, -0.02), 1.45), 0.2, 0.2);
      col.push({ outer: p, y0: -0.5, y1: 2.1 });
    }
    // Schuine kasten aan de buitenkant, waar de slagbomen staan.
    for (const [x, z, a, b] of [[1746.6, 1168.1, A, B], [1735.9, 1178.8, A, B], [1764.9, 1182.6, E, C], [1754.3, 1193.2, E, C]] as [number, number, P2, P2][]) k.at(x, D - 0.55, z, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => { k.box('metal', 0xd0d5d5, 0, 0, 0, 0.75, 2.0, 0.2); k.box('snow', SNOW, 0, 2.0, 0, 0.75, 0.05, 0.2, 'b'); }, a === A ? 0.12 : -0.12);
    // Meerpalen: zwart met een punt en een lampje.
    for (const [x, z] of [[1738.3, 1168.2], [1733.2, 1174.2], [1736.1, 1176.3], [1765.3, 1190.5], [1756.4, 1193.6], [1760.2, 1196.6]] as P2[]) { k.cylinder('plain', 0x26292b, x, -0.3, z, 0.36, 1.9, 14); k.cylinder('plain', 0x3b4043, x, 1.6, z, 0.36, 0.35, 14, 0.08); k.cylinder('snow', SNOW, x, 1.64, z, 0.33, 0.33, 12, 0.07); k.box('metal', 0x26292b, x, 0.5, z + 0.35, 0.3, 0.3, 0.3); col.push(blok(x, z, 0.38, 1.9)); }
  },
};
export const boumabrug = buildBridge(brug, []) as Landmark;
