// Bouwstenen voor een vaste of beweegbare verkeersbrug met een dek dat over de lengte op en af loopt.
// t loopt langs de as van de brug, w dwars; alle maten in meters, y is hoogte boven NAP.
import { Kit, type P2, type P3 } from '../centrum/kit';
import { tube } from '../centrum/parts';

export type XZ = [number, number];
export type Mat = Parameters<Kit['quad']>[0];
export interface Collider { outer: XZ[]; y0: number; y1: number }
/** Een strook van het dek tussen w0 en w1: weg (pap met gereden sporen), fiets (rood), stoep, baan (licht beton) of berm. */
export type Strook = [number, number, 'weg' | 'fiets' | 'stoep' | 'baan' | 'berm'];
export interface Dek {
  /** Punt en richting van de as op de kaart. */
  a: XZ; b: XZ;
  /** Begin en eind, en hoeveel een dwarslijn meedraait: t schuift scheef * w op. */
  t: [number, number]; scheef: number; w: [number, number];
  hoogte: P2[]; stroken: Strook[];
  /** Tussen deze twee plaatsen kun je onder de brug door. Daarbuiten ligt het dek te laag boven de grond en loopt de rand door tot in het talud. */
  open: [number, number];
}
const STAP = 5, IJS = 0.53, WIT = 0xc9d2d8;

export function dek(d: Dek) {
  const l = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]), U: XZ = [(d.b[0] - d.a[0]) / l, (d.b[1] - d.a[1]) / l], N: XZ = [-U[1], U[0]], hoek = Math.atan2(-U[1], U[0]);
  const y = (t: number) => { const h = d.hoogte; let i = 0; while (i + 2 < h.length && h[i + 1][0] <= t) i++; const [p, q] = [h[i], h[i + 1]]; return p[1] + (q[1] - p[1]) * Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))); };
  /** Van dekmaat naar lokaal x, z. */
  const plek = (t: number, w: number): XZ => [t + d.scheef * w, w];
  /** Van lokaal x, z naar de kaart. */
  const kaart = ([x, z]: XZ): XZ => [d.a[0] + U[0] * x + N[0] * z, d.a[1] + U[1] * x + N[1] * z];
  const op = (t: number, dy: number, w: number): P3 => { const [x, z] = plek(t, w); return [x, y(t) + dy, z]; };
  const n = Math.ceil((d.t[1] - d.t[0]) / STAP), knip = Array.from({ length: n + 1 }, (_, i) => d.t[0] + ((d.t[1] - d.t[0]) * i) / n), stukken = knip.slice(1).map((e, i): P2 => [knip[i], e]);
  const vak = (t0: number, t1: number, w0: number, w1: number): XZ[] => ([[t0, w1], [t1, w1], [t1, w0], [t0, w0]] as XZ[]).map(([t, w]) => kaart(plek(t, w)));
  /** Vak in lokale maten, zonder schuine dwarslijn. */
  const recht = (x0: number, x1: number, z0: number, z1: number): XZ[] => ([[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as XZ[]).map(kaart);
  const staaf = (p: XZ, q: XZ, r: number): XZ[] => { const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, v: XZ = [(-(q[1] - p[1]) / m) * r, ((q[0] - p[0]) / m) * r]; return ([[p[0] + v[0], p[1] + v[1]], [q[0] + v[0], q[1] + v[1]], [q[0] - v[0], q[1] - v[1]], [p[0] - v[0], p[1] - v[1]]] as XZ[]).map(kaart); };
  const walkable = stukken.map(([t0, t1]) => ({ outer: vak(t0, t1, d.w[0], d.w[1]), y: y((t0 + t1) / 2) }));
  const leuning: Collider[] = stukken.flatMap(([t0, t1]) => { const h = y((t0 + t1) / 2), dicht = t0 < d.open[0] || t1 > d.open[1]; return [[d.w[0], d.w[0] + 0.3], [d.w[1] - 0.3, d.w[1]]].map(([p, q]) => ({ outer: vak(t0, t1, p, q), y0: h - (dicht ? 4 : 0.7), y1: h + 1.1 })); });

  /** Het wegdek met stoepranden, de zijkanten en de onderkant. rand geeft per plek de kleuren en de dikte. */
  function rijdek(k: Kit, rand: (t: number) => { zij: number; onder: number; band: number; dik: number }) {
    const strook = (m: Mat, a: number, b: number, w0: number, w1: number, dy: number, kleur?: number) => k.quad(m, op(a, dy, w1), op(b, dy, w1), op(b, dy, w0), op(a, dy, w0), kleur);
    const wand = (a: number, b: number, w: number, y0: number, y1: number, naar: number, kleur: number) => { const p: P3[] = [op(a, y0, w), op(b, y0, w), op(b, y1, w), op(a, y1, w)]; k.quad('plain', ...((naar > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P3, P3, P3, P3]), kleur); };
    const hoog = (s: Strook[2]) => (s === 'stoep' || s === 'berm' ? 0.12 : 0.012);
    for (const [a, b] of stukken) {
      const r = rand((a + b) / 2), [w0, w1] = d.w;
      d.stroken.forEach(([p, q, soort], i) => {
        if (soort === 'weg' || soort === 'baan') { const m = q - p, kleur = soort === 'weg' ? 0x5d6063 : 0xa3a29b, pap = soort === 'weg' ? 0x85898c : 0xbdbcb6, banen = Math.max(1, Math.round(m / 3.3)), f = m / banen; for (let j = 0; j < banen; j++) { const s = p + j * f; for (const [u, v, c] of [[0, 0.06, 0], [0.06, 0.2, 1], [0.2, 0.4, 2], [0.4, 0.6, 1], [0.6, 0.8, 2], [0.8, 0.94, 1], [0.94, 1, 0]]) strook(c ? 'plain' : 'snow', a, b, s + f * u, s + f * v, 0.012, c === 2 ? kleur : c ? pap : undefined); } }
        else if (soort === 'fiets') strook('plain', a, b, p, q, 0.012, 0x8e4a3c); else if (soort === 'stoep') { strook('plain', a, b, p, q, 0.12, 0xb4b6b4); } else strook('snow', a, b, p, q, 0.12);
        const v = d.stroken[i + 1]; if (v && hoog(v[2]) !== hoog(soort)) wand(a, b, q, -0.03, 0.12, hoog(v[2]) > hoog(soort) ? -1 : 1, WIT);
      });
      for (const [p, q] of [[w0, d.stroken[0][0]], [d.stroken[d.stroken.length - 1][1], w1]]) strook('snow', a, b, p, q, 0.12);
      wand(a, b, w0, -0.35, 0.14, -1, r.band); wand(a, b, w1, -0.35, 0.14, 1, r.band);
      const s = 0.5, dik = r.dik;
      k.quad('plain', op(b, -0.35, w0), op(a, -0.35, w0), op(a, -dik, w0 + s), op(b, -dik, w0 + s), r.zij); k.quad('plain', op(a, -0.35, w1), op(b, -0.35, w1), op(b, -dik, w1 - s), op(a, -dik, w1 - s), r.zij);
      k.quad('plain', op(a, -dik, w0 + s), op(b, -dik, w0 + s), op(b, -dik, w1 - s), op(a, -dik, w1 - s), r.onder);
    }
    // De kopse kanten.
    for (const [t, naar] of [[d.t[0], -1], [d.t[1], 1]]) { const p: P3[] = [op(t, -1, d.w[1]), op(t, -1, d.w[0]), op(t, 0.1, d.w[0]), op(t, 0.1, d.w[1])]; k.quad('plain', ...((naar > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P3, P3, P3, P3]), 0xb0aea6); }
  }
  function reling(k: Kit, kleur: number, regels: number[], stap: number) {
    for (const w of [d.w[0] + 0.15, d.w[1] - 0.15]) {
      for (const [i, h] of regels.entries()) for (const [a, b] of stukken) tube(k, 'metal', [op(a, h, w), op(b, h, w)], i ? 0.022 : 0.045, kleur);
      const m = Math.round((d.t[1] - d.t[0]) / stap); for (let i = 0; i <= m; i++) { const [x, h, z] = op(d.t[0] + ((d.t[1] - d.t[0]) * i) / m, 0, w); k.box('metal', x, h, z, 0.06, regels[0], 0.08, kleur); }
    }
  }
  /** Slagboom die open staat, met een kast en een sein. */
  function boom(k: Kit, t: number, w: number, lang: number) {
    const [x, g, z] = op(t, 0.05, w), m = Math.round(lang / 0.8); k.box('metal', x, g, z, 0.5, 1.2, 0.5, 0x9fb0b0, 0.05);
    for (let i = 0; i < m; i++) k.box('plain', x, g + 1.2 + (i * lang) / m, z, 0.12, lang / m, 0.12, i % 2 ? 0xf0f0ec : 0xc4281f);
    k.box('metal', x + 0.8, g, z, 0.1, 2.9, 0.1, 0x4a4f52); k.box('plain', x + 0.8, g + 2.2, z, 0.25, 0.75, 0.3, 0x1d2022, 0.04);
  }
  function naad(k: Kit, t: number) { const p = (dt: number, w: number) => op(t + dt, 0.13, w); for (const [w0, w1] of [[d.w[0] + 0.3, d.w[1] - 0.3]]) k.quad('metal', p(-0.1, w1), p(0.1, w1), p(0.1, w0), p(-0.1, w0), 0x2b2f31); }
  function lantaarn(k: Kit, t: number, w: number, naar: number, h = 8.6) { const [x, g, z] = op(t, 0, w); tube(k, 'metal', [[x, g, z], [x, g + h, z], [x, g + h + 0.35, z + 0.4 * naar], [x, g + h + 0.4, z + 1.6 * naar]], 0.06, 0x9da4a6); k.box('metal', x, g + h + 0.32, z + 1.8 * naar, 0.22, 0.1, 0.7, 0x7f8689, 0.04); k.box('window-lit', x, g + h + 0.28, z + 1.8 * naar, 0.16, 0.04, 0.55); }
  /** Remmingwerk: palen met regels tussen de punten, in lokale maten. */
  function remming(k: Kit, pad: XZ[], hoogte: number, o: { paal: number; kop: number; regel: number; r: number; stap?: number }) {
    for (let i = 1; i < pad.length; i++) {
      const [p, q] = [pad[i - 1], pad[i]], m = Math.hypot(q[0] - p[0], q[1] - p[1]), c = Math.max(1, Math.round(m / (o.stap ?? 2.6)));
      k.at(p[0], 0, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
        for (const h of [0.85, 1.5, 2.15]) if (h < hoogte - 0.4) k.box('plain', m / 2, h, 0, m, 0.24, 0.2, o.regel, h > 1.8 || h + 0.7 > hoogte - 0.4 ? 0.07 : 0);
        for (let j = i > 1 ? 1 : 0; j <= c; j++) paal(k, (j * m) / c, 0.2, hoogte, o.r, o.paal, o.kop);
      });
    }
  }
  function paal(k: Kit, x: number, z: number, top: number, r: number, kleur: number, kop: number) { const s = k.quality === 'high' ? 9 : 6; k.lathe('plain', x, z, [[r, -0.6], [r, top - 0.35]], s, kleur); k.lathe('plain', x, z, [[r * 1.08, top - 0.35], [r * 1.08, top - 0.05], [0.02, top]], s, kop); k.lathe('snow', x, z, [[r, top - 0.05], [r * 0.7, top + 0.08], [0.02, top + 0.12]], s); }
  return { U, N, hoek, y, plek, kaart, op, vak, recht, staaf, stukken, walkable, leuning, rijdek, reling, boom, naad, lantaarn, remming, paal, IJS };
}
