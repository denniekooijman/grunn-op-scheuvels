// De Stoker en De Brander (Claus en Kaan, 2010-2011): twee slanke, witte betonnen woontorens met hun voeten in het Winschoterdiep.
// De waterkant is een en al balkon en glas, de pleinkant heeft raamstroken en de kopse kanten zijn dicht op een kolom smalle ramen na.
import { Kit, rng, type Opening, type P2, type P3 } from '../centrum/kit';
import { sides } from '../centrum/parts';
import type { Landmark } from '../centrum/types';

type XZ = [number, number];
const BETON = 0xe9e6dc, NAAD = 0xbdb9ad, STAAL = 0x4b5357, LAGEN = 23, DIEP = 1.5;
/** De omtrek komt uit de BAG, de hoogte uit AHN. `water` = de hoekpunten aan het water; daar is het dak hoger dan aan het plein. */
function toren(id: string, name: string, pand: string, water: XZ[], plein: XZ[], voet: number, laag: number, hoog: number, seed: number): Landmark {
  const alle = [...water, ...plein], area = alle.reduce((s, a, i) => { const b = alle[(i + 1) % alle.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), p = area < 0 ? alle : [...alle].reverse();
  const nat = p.map((q) => water.includes(q)), cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length, y0 = 0.2;
  return {
    id, name, replaces: [pand], position: [cx, y0, cz], rotationY: 0, colliders: [{ outer: p, y0: y0 - 1, y1: hoog }],
    build({ quality }) {
      const k = new Kit(quality), r = rng(seed), q = p.map(([x, z]): P2 => [x - cx, z - cz]), top = nat.map((n) => (n ? hoog : laag) - y0), base = voet - y0 + 3.8, fh = (laag - y0 - 0.9 - base) / LAGEN;
      const ruit = (kans: number) => (r() < kans ? 'window-lit' : 'glass') as 'window-lit' | 'glass';
      sides(k, q, 0, (len, i) => k.at(-len / 2, 0, 0, 0, () => {
        const j = (i + 1) % q.length, a = nat[i], b = nat[j], H = Math.min(top[i], top[j]);
        const naden = (y1: number) => { for (let f = 0; f <= LAGEN; f++) if (base + f * fh < y1) k.box('plain', len / 2, base + f * fh - 0.02, 0, len, 0.04, 0.03, NAAD); };
        if (a && b) { // waterkant: doorlopende balkons voor een glazen pui
          const n = Math.max(1, Math.round(len / 2.6)), w = len / n;
          for (let f = -2; f < LAGEN; f++) { const y = base + f * fh; if (y < 1.6) continue;
            k.box('plain', len / 2, y - 0.3, -DIEP / 2, len, 0.3, DIEP + 0.1, BETON, f % 3 ? 0 : 0.05);
            for (let c = 0; c < n; c++) { const m = r() < 0.1 ? 'plain' : ruit(0.3); k.quad(m, [c * w, y, -DIEP], [(c + 1) * w, y, -DIEP], [(c + 1) * w, y + fh - 0.3, -DIEP], [c * w, y + fh - 0.3, -DIEP], 0xd8d5ca); k.box('plain', c * w, y, -DIEP + 0.05, 0.09, fh - 0.3, 0.1, STAAL); }
            for (const h of [0.55, 1.02]) k.box('metal', len / 2, y + h, -0.03, len, 0.05, 0.05, 0xaab3b8); // hek
          }
          const o = base + LAGEN * fh - 0.3; k.quad('plain', [0, o, 0], [len, o, 0], [len, H, 0], [0, H, 0], BETON); k.quad('plain', [len, o, -DIEP], [0, o, -DIEP], [0, o, 0], [len, o, 0], BETON);
          k.quad('plain', [0, -1, 0], [len, -1, 0], [len, 1.5, 0], [0, 1.5, 0], BETON); k.quad('glass', [0, 1.5, -DIEP], [len, 1.5, -DIEP], [len, 4.5, -DIEP], [0, 4.5, -DIEP]); k.quad('snow', [0, 1.5, 0], [len, 1.5, 0], [len, 1.5, -DIEP], [0, 1.5, -DIEP]);
          // Aan de uiteinden loopt de kopgevel door tot voor de balkons; daar zie je de binnenkant van.
          for (const [x, punt] of [[0, !nat[(i + q.length - 1) % q.length]], [len, !nat[(j + 1) % q.length]]] as [number, boolean][]) if (punt) k.box('plain', x + (x ? -0.15 : 0.15), 0, -DIEP / 2, 0.3, H, DIEP, BETON);
        } else if (!a && !b) { // pleinkant: raamstroken tussen witte banden
          const o: Opening[] = [], n = Math.max(1, Math.round(len / 5.2)), w = len / n;
          for (let f = 0; f < LAGEN; f++) for (let c = 0; c < n; c++) o.push({ x: (c + 0.5) * w, y: base + f * fh + 0.95, w: w - 0.5, h: 1.45, depth: 0.25, fill: ruit(0.32), bars: [3, 1], barColor: STAAL, barW: 0.09, sill: false });
          for (let c = 0; c < n; c++) o.push({ x: (c + 0.5) * w, y: voet - y0 + 0.3, w: w - 0.7, h: 2.9, depth: 0.4, fill: ruit(0.7), bars: [3, 1], barColor: STAAL, barW: 0.09, sill: false });
          k.wall('plain', [[0, -1], [len, -1], [len, H], [0, H]], o, BETON); naden(H);
        } else { // kopse kant: het dak loopt schuin op naar het water, de ramen zitten in de helft aan het plein
          const m = len * 0.24, o = Array.from({ length: LAGEN }, (_, f): Opening => ({ x: a ? len - m : m, y: base + f * fh + 1.15, w: len * 0.44, h: 0.95, depth: 0.3, fill: ruit(0.2), bars: [4, 1], barColor: STAAL, barW: 0.08, sill: false }));
          k.wall('plain', [[0, -1], [len, -1], [len, top[j]], [0, top[i]]], o, BETON); naden(H - 0.5);
        }
      }));
      // Schuin dak met een laag sneeuw, en de installaties die er net bovenuit komen.
      const v = q.map(([x, z], i): P3 => [x, top[i] - 0.25, z]); for (let i = 1; i + 1 < v.length; i++) k.tri('snow', v[0], v[i], v[i + 1]);
      return k.finish(id);
    },
  };
}
export const torens: Landmark[] = [
  toren('stoker', 'De Stoker', '0014100010940730', [[1896.89, 1311.43], [1911.59, 1322.49], [1916.17, 1325.99], [1927.44, 1331.98]], [[1936.37, 1318.86], [1917.23, 1303.16], [1906.6, 1297.18]], 6.9, 78.3, 81.4, 10),
  toren('brander', 'De Brander', '0014100010982616', [[1975.91, 1330.28], [1988.58, 1329.84], [2012.48, 1326.04]], [[2011.08, 1310.38], [1986.35, 1310.39], [1974.33, 1312.51]], 5.0, 78.2, 81.3, 11),
];
