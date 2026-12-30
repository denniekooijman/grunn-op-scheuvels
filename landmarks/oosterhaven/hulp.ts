// Gedeelde hulp voor de panden rond de Oosterhaven: een gevelstelsel langs de straat en vensters in meters.
import { Kit, type MatName, type Opening, type P2 } from '../centrum/kit';
import type { Landmark } from '../centrum/types';

export type XZ = [number, number];
/** Omtrek tegen de klok in, zoals de bouwdoos hem wil. */
export function ccw(p: XZ[]): XZ[] {
  const a = p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
  return a < 0 ? p : [...p].reverse();
}
/** Venster van linksonder tot rechtsboven, met een kozijn en willekeurig licht erachter. */
export function raam(r: () => number, x0: number, y0: number, x1: number, y1: number, o: Partial<Opening> = {}): Opening {
  const w = x1 - x0, h = y1 - y0;
  return { x: (x0 + x1) / 2, y: y0, w, h, depth: 0.16, fill: r() < 0.4 ? 'window-lit' : 'glass', bars: [w > 1.05 ? 2 : 1, h > 1.4 ? 2 : 1], barW: 0.09, barColor: 0xece9de, ...o };
}
/** Rechte latei of band op de gevel. */
export const band = (k: Kit, x0: number, x1: number, y: number, h: number, color: number, out = 0.06, mat: MatName = 'plain', snow = 0) => k.box(mat, (x0 + x1) / 2, y, out / 2, x1 - x0, h, out, color, snow);
export interface Gevel {
  /** Begin van de gevel, links voor wie ervoor staat, en het eind. */ a: XZ; b: XZ; ground: number;
  /** Wat voor de gevel staat en waar je niet doorheen loopt (portieken, trappen, hekjes): van x tot x, en tot welke z. */ voor: [number, number, number][];
}
export interface Pand { id: string; ring: XZ[]; y: number }
/** Bouw in een stelsel waarin x langs de gevel loopt, y boven de stoep en z naar buiten. */
export function gevelrij(id: string, name: string, g: Gevel, panden: Pand[], draw: (k: Kit, lok: (p: XZ) => P2) => void): Landmark {
  const l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), u = [(g.b[0] - g.a[0]) / l, (g.b[1] - g.a[1]) / l];
  const lok = (p: XZ): P2 => { const x = p[0] - g.a[0], z = p[1] - g.a[1]; return [x * u[0] + z * u[1], -x * u[1] + z * u[0]]; };
  return {
    id, name, replaces: panden.map((p) => `00141000${p.id}`), position: [g.a[0], g.ground, g.a[1]], rotationY: 0,
    // Langs de gevels ook een smalle strook, zover als pijlers en regenpijpen uitsteken.
    colliders: [...panden.map((p) => ({ outer: ccw(p.ring), y0: g.ground - 1.5, y1: g.ground + p.y })),
      ...[[0, l, 0.25], ...g.voor].map(([x0, x1, uit]) => ({ outer: ccw(([[x0, -0.3], [x1, -0.3], [x1, uit], [x0, uit]] as P2[]).map(([x, z]): XZ => [g.a[0] + x * u[0] - z * u[1], g.a[1] + x * u[1] + z * u[0]])), y0: g.ground - 1.5, y1: g.ground + 3 }))],
    build({ quality }) { const k = new Kit(quality); k.at(0, 0, 0, Math.atan2(-u[1], u[0]), () => draw(k, lok)); return k.finish(id); },
  };
}
/** Romp achter een los getekende gevel: de voorkant wijkt `terug` meter, zodat de negge vrij blijft. */
export function romp(k: Kit, ring: P2[], y1: number, mat: MatName, color: number, terug = 0.35, y0 = -0.8, dak = true): P2[] {
  const p = ring.map(([x, z]): P2 => [x, Math.min(z, -terug)]);
  k.loft(mat, [{ y: y0, pts: p }, { y: y1, pts: p }], color); if (dak) k.cap('snow', p, y1);
  return p;
}
