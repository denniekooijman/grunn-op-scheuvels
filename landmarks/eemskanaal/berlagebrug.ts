// Berlagebrug: betonnen brug over het Eemskanaal met een witte klap die aan twee armen met een contragewicht hangt.
// Omtrek, stroken en hoogte uit BGT en AHN, plaats van armen, palen en steiger van de luchtfoto, vormen naar een foto. De onderkant is een schatting.
import { Kit, type P2, type P3 } from '../centrum/kit';
import { tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { dek, type XZ } from './dek';

const WIT = 0xe9ebe9, GRIJS = 0xa7aeb0, BETON = 0xc3bdab, PAAL = 0x43525c;
const D = dek({
  a: [1849.95, -408.23], b: [1883.36, -334.97], t: [3.2, 76.5], scheef: 0, w: [-8.7, 8.7], open: [21, 69.5],
  hoogte: [[3.2, 4.66], [8, 4.86], [12, 5.0], [16, 5.1], [20, 5.2], [24, 5.3], [32, 5.4], [56, 5.4], [60, 5.31], [68, 5.2], [72, 5.08], [76.5, 4.9]],
  stroken: [[-8.4, -6.9, 'stoep'], [-6.9, -4.6, 'fiets'], [-4.6, -3.4, 'berm'], [-3.4, 3.3, 'weg'], [3.3, 4.5, 'berm'], [4.5, 6.2, 'fiets'], [6.2, 8.4, 'stoep']],
});
const NOORD = [24.6, 28.2], ZUID = [48.8, 51.4], KLAP = [28.4, 48.9], TUSSEN = [61.4], LAND = [21, 69.5];
/** Losse palen in het water en de steiger, gemeten op de luchtfoto. */
const PALEN: XZ[] = [[32.2, 20.4], [31.5, 27.2], [46.3, 13.2], [47.7, 19.8], [49.2, 26.6], [28.8, -27], [30.1, -20.1], [47, -27.8], [46.3, -20.9], [45.1, -14.1]], STEIGER: [XZ, XZ] = [[59.8, -11.2], [61.5, -25.9]];

export const berlagebrug: Landmark = {
  id: 'berlagebrug', name: 'Berlagebrug', replaces: [], bridge: 'Berlagebrug', position: [1849.95, 0, -408.23], rotationY: 0,
  walkable: D.walkable,
  colliders: [
    ...D.leuning, { outer: D.vak(NOORD[0], NOORD[1], -8.2, 8.2), y0: -0.5, y1: 4.4 }, { outer: D.vak(ZUID[0], ZUID[1], -8.6, 8.6), y0: -0.5, y1: 4.5 }, ...TUSSEN.flatMap((t) => [-6, -2, 2, 6].map((w) => ({ outer: D.recht(t - 0.6, t + 0.6, w - 0.8, w + 0.8), y0: -0.5, y1: 4.4 }))),
    ...[1, -1].map((s) => ({ outer: D.recht(25.6, 35.4, Math.min(8.8 * s, 12.8 * s), Math.max(8.8 * s, 12.8 * s)), y0: -0.5, y1: 1.4 })), ...[1, -1].map((s) => ({ outer: D.recht(29.6, 34.8, Math.min(9.2 * s, 11.6 * s), Math.max(9.2 * s, 11.6 * s)), y0: 1, y1: 10 })),
    ...PALEN.map(([x, z]) => ({ outer: D.recht(x - 0.55, x + 0.55, z - 0.55, z + 0.55), y0: -0.5, y1: 3.4 })), { outer: D.staaf(STEIGER[0], STEIGER[1], 0.9), y0: -0.5, y1: 1.5 },
  ],
  build({ quality }) {
    const k = new Kit(quality), hi = quality === 'high';
    k.at(0, 0, 0, D.hoek, () => {
      D.rijdek(k, (t) => (t > KLAP[0] && t < KLAP[1] ? { zij: WIT, onder: 0x9aa1a2, band: WIT, dik: 1.15 } : { zij: BETON, onder: 0x8f8c80, band: 0xd2cdbd, dik: 0.95 }));
      for (let w = -7; w <= 7.1; w += 2) k.box('plain', (KLAP[0] + KLAP[1]) / 2, 3.95, w, KLAP[1] - KLAP[0], 0.35, 0.2, 0xb6bcbc);
      D.reling(k, 0x7d8589, [1.08, 0.72, 0.38], hi ? 1.9 : 3.8); for (const t of KLAP) D.naad(k, t);
      // ---- landhoofden en pijlers ----
      const blok = (t0: number, t1: number, w0: number, w1: number, y0: number, y1: number, kl: number, sneeuw = 0) => k.box('plain', (t0 + t1) / 2, y0, (w0 + w1) / 2, t1 - t0, y1 - y0, w1 - w0, kl, sneeuw);
      blok(NOORD[0], NOORD[1], -8.2, 8.2, -1, 4.4, 0xaaa79b); blok(LAND[0] - 1.2, LAND[0], -8.4, 8.4, 0, 4.4, 0xa3a093); blok(LAND[1], LAND[1] + 1.2, -8.4, 8.4, 0, 4.4, 0xa3a093);
      for (const w of [-6.6, -2.2, 2.2, 6.6]) { blok(ZUID[0] + 0.4, ZUID[1] - 0.4, w - 1.0, w + 1.0, -1, 3.9, 0xbab6a9); for (const t of TUSSEN) blok(t - 0.5, t + 0.5, w - 0.8, w + 0.8, -1, 4.0, 0xbab6a9); }
      blok(ZUID[0], ZUID[1], -8.6, 8.6, 3.7, 4.45, 0xc3bfb2); for (const t of TUSSEN) blok(t - 0.7, t + 0.7, -8.4, 8.4, 3.8, 4.45, 0xc3bfb2);
      // ---- aan beide kanten een schuine witte schijf met een arm en een contragewicht ----
      for (const s of [1, -1]) {
        blok(25.6, 35.4, s * 10.8 - 2, s * 10.8 + 2, -1, 1.25, 0xa8a294, 0.1);
        const z0 = s * 10.4 - 0.75, z1 = s * 10.4 + 0.75, schijf = (p: P2[], a: number, b: number, kl: number) => { // omtrek in het vlak van de brug, tegen de klok in, met dikte a..b
          const v = ([x, h]: P2, z: number): P3 => [x, h, z]; for (let i = 1; i + 1 < p.length; i++) { k.tri('plain', v(p[0], b), v(p[i], b), v(p[i + 1], b), kl); k.tri('plain', v(p[0], a), v(p[i + 1], a), v(p[i], a), kl); }
          p.forEach((q, i) => { const r = p[(i + 1) % p.length]; k.quad('plain', v(q, b), v(q, a), v(r, a), v(r, b), kl); });
        };
        schijf([[30.6, 1.25], [34.6, 1.25], [33.4, 9.6], [32.9, 9.95], [30.0, 9.95], [29.6, 9.5]], z0, z1, WIT);
        schijf([[27.4, 1.25], [29.6, 1.25], [29.4, 7.4], [27.8, 7.4]], s * 10.4 - 0.5, s * 10.4 + 0.5, 0xd5d8d6);
        schijf([[23.6, 8.9], [32.2, 7.9], [32.4, 9.2], [23.6, 10.5]], s * 11.55 - 0.4, s * 11.55 + 0.4, WIT); schijf([[23.6, 8.6], [32.2, 7.9], [32.4, 9.2], [23.6, 10.1]], s * 9.3 - 0.35, s * 9.3 + 0.35, WIT);
        k.box('plain', 24.1, 8.6, s * 10.7, 3.5, 3.5, 3.2, GRIJS, 0.14); k.box('snow', 31.4, 9.95, s * 10.4, 2.7, 0.12, 1.4);
        // De scharnierpunten.
        for (const [zz, r] of [[s * 10.4 + s * 0.82, 0.5], [s * 11.55 + s * 0.45, 0.42]] as P2[]) k.at(31.3, 8.6, zz, s > 0 ? 0 : Math.PI, () => { const p = Array.from({ length: hi ? 16 : 10 }, (_, i, a = (i / (hi ? 16 : 10)) * Math.PI * 2): P2 => [Math.cos(a) * r, Math.sin(a) * r]); k.plate('plain', p, 0, 0.16, 0xf4f5f3); });
        // Trekstang naar de klap en een steile trap van het voetstuk naar het dek.
        tube(k, 'plain', [[33.2, 8.4, s * 9.3], [36.6, 5.2, s * 8.95]], 0.16, WIT);
        for (const z of [s * 9.05, s * 9.75]) { tube(k, 'metal', [[23.9, 5.15, z], [28.2, 1.25, z]], 0.07, 0x7d8589); tube(k, 'metal', [[23.9, 6.15, z], [28.2, 2.25, z]], 0.03, 0x7d8589); }
        for (let i = 0; i < 14; i++) k.box('metal', 23.9 + (i * 4.3) / 14, 5.1 - (i * 3.9) / 14, s * 9.4, 0.26, 0.05, 0.7, 0x8f9698);
      }
      // ---- slagbomen, lantaarns, palen en de steiger ----
      for (const [t, w] of [[21, 6.4], [21, 3.9], [21, -4], [21, -7.1], [53, 6.4], [53, 3.9], [53, -4], [53, -7.1]]) D.boom(k, t, w, 6.4);
      for (const t of [10, 40, 58, 72]) { D.lantaarn(k, t, 8.3, -1, 7.6); if (t !== 40) D.lantaarn(k, t, -8.3, 1, 7.6); }
      for (const [x, z] of PALEN) D.paal(k, x, z, 3.3, 0.5, PAAL, 0xd9dbd8);
      D.remming(k, [[51.6, 8.8], [52.4, 15.5]], 2.6, { paal: PAAL, kop: 0xd9dbd8, regel: PAAL, r: 0.3, stap: 3 }); D.remming(k, [[63, 9], [64.6, 15]], 2.6, { paal: PAAL, kop: 0xd9dbd8, regel: PAAL, r: 0.3, stap: 3 });
      { const [p, q] = STEIGER, m = Math.hypot(q[0] - p[0], q[1] - p[1]); k.at(p[0], 0, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => { k.box('plain', m / 2, 1.05, 0, m, 0.16, 1.5, 0x7a6a58, 0.05); for (let i = 0; i <= 4; i++) for (const z of [-0.7, 0.7]) D.paal(k, (i * m) / 4, z, 1.9, 0.14, 0x5d4f42, 0xd9dbd8); }); }
    });
    return k.finish('berlagebrug');
  },
};
