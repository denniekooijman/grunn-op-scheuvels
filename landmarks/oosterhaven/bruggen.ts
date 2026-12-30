// De twee bruggen op weg van de Oosterhaven naar de Euroborg, met de bouwstenen van landmarks/diep. Omtrek en dekhoogte uit de BGT.
// Vormen naar foto's van Wikimedia Commons (zie README); de onderkant is een schatting.
import type { Landmark } from '../centrum/types';
import type { P2, P3 } from '../diep/kit';
import { SNOW, beam, blob, limb, mix, dist, strip, type Collider } from '../diep/bruggen-kit';
import { buildBridge, type Bridge, type Clearance } from '../diep/bruggen-span';

const blok = (x: number, z: number, r: number, y0: number, y1: number): Collider => ({ outer: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y0, y1 });
const WIT = 0xe6e7e4, BLAUW = 0x1c1d6e, TEAL = 0x0d95a3;

// ---- Griffebrug (1996): lage klapbrug met witte hydraulische armen en twee blauwe kunstwerken met groen erop (Geertjes en Schmitt) ----
const D = 2.05, gz: [P2, P2][] = [[[1099.07, 231.06], [1117.42, 245.53]], [[1115.5, 221.15], [1130.4, 237.2]], [[1121.15, 217.74], [1134.84, 234.37]]];
const griffe: Bridge = {
  id: 'griffebrug', name: 'Griffebrug', bridge: 'Griffebrug', lines: gz, deck: D, walk: 4,
  spans: [{ kind: 'steel', under: 1.53, girders: 9, color: 0x8d9498, edge: 0xc4c8c8, edgeDepth: 0.45, lip: 0xd5d6d2 }, { kind: 'slab', under: 1.53, girders: 9, color: 0xa8a69e, edge: 0xc9c5b8 }],
  rail: { style: 'lines', color: WIT, step: 2 }, wall: { color: 0xb7b2a4, mat: 'plain' }, pier: { t: 0.8, mat: 'plain', color: 0xaaa69b },
  booms: [[1104.5, 236.2, 2.55], [1113.2, 243.2, 2.55], [1119.4, 220.9, -0.6], [1130.9, 235.0, -0.6]],
  extra(k, col) {
    const toren = (x: number, z: number, ry: number) => {
      k.at(x, 1.2, z, ry, () => {
        k.box('plain', 0xc4beb0, 0, -1.6, 0, 3.1, 2.1, 2.7, 'b');
        const H = 7, a = 1.42, b = 1.2, c = 0.78, d = 0.66, n = 3; // taps toelopend, in drie lagen, de bovenkant loopt schuin
        for (let i = 0; i < n; i++) {
          const y0 = 0.5 + (H * i) / n, y1 = 0.5 + (H * (i + 1)) / n - 0.05, f = (y: number) => (y - 0.5) / H, X = (y: number) => a + (c - a) * f(y), Z = (y: number) => b + (d - b) * f(y), t = i === n - 1 ? 1 : 0;
          const P = (sx: number, sz: number, y: number): P3 => [sx * X(y), y + (t && y > y0 ? sx * 0.42 : 0), sz * Z(y)], h: P2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
          h.forEach((p, j) => { const q = h[(j + 1) % 4]; k.quad('plain', BLAUW, P(p[0], p[1], y0), P(q[0], q[1], y0), P(q[0], q[1], y1), P(p[0], p[1], y1)); });
          k.quad('plain', BLAUW, P(-1, 1, y1), P(1, 1, y1), P(1, -1, y1), P(-1, -1, y1));
        }
        k.box('plain', 0x15165a, 0.25, 0.5, b + 0.01, 0.95, 2.1, 0.08, 'b'); k.box('metal', 0xc9ccd0, 0.62, 1.4, b + 0.07, 0.05, 0.35, 0.05);
        for (let i = 0; i < 13; i++) { const px = -0.6 + (i % 5) * 0.3 + k.rand() * 0.1, pz = -0.42 + Math.floor(i / 5) * 0.38, y = 7.3 + px * 0.5, h = 1.1 + k.rand() * 0.9; k.at(px, y, pz, k.rand() * 3, () => { k.lathe('plain', 0x24372c, [[0.16, 0], [0.32, h * 0.25], [0, h]], 7); k.lathe('snow', SNOW, [[0.12, h * 0.74], [0, h + 0.05]], 7); }); }
      });
      col.push(blok(x, z, 1.4, -0.5, 9));
    };
    toren(1123.6, 214.9, -0.55); toren(1137.4, 236.6, -0.55);
    // Hydraulische armen naast het dek: schoor, scharnier en cilinder naar het val.
    for (const [bas, val, uit] of [[[1121.6, 216.6], [1112.9, 221.95], 1], [[1134.9, 235.1], [1126.6, 240.6], -1]] as [P2, P2, number][]) {
      const m = mix(bas, val, 0.28), n: P2 = [-(val[1] - bas[1]) / dist(bas, val) * uit * 0.45, (val[0] - bas[0]) / dist(bas, val) * uit * 0.45], o = (p: P2, y: number): P3 => [p[0] + n[0], y, p[1] + n[1]];
      const kn = o(m, D + 2.7), voet = o(mix(bas, val, 0.46), D - 0.1), tr = o(bas, D + 1.9), end = o(mix(bas, val, 0.93), D + 0.35);
      col.push(blok(voet[0], voet[2], 0.35, -0.5, D + 1.6)); // de schoor eindigt op hoofdhoogte
      const bl = [0.72, 1].map((t) => { const p = mix(bas, val, t); return [p[0] + n[0], p[1] + n[1]] as P2; });
      col.push({ outer: strip(bl[0], bl[1], 0.3), y0: D + 0.25, y1: D + 1 }); // de grijze balk op het dek
      limb(k, 'plain', WIT, voet, kn, 0.24, 0.2); limb(k, 'plain', WIT, tr, kn, 0.17, 0.2); limb(k, 'plain', WIT, kn, mix3(kn, end, 0.6), 0.25, 0.24); limb(k, 'metal', 0xb8bec2, mix3(kn, end, 0.55), end, 0.13, 0.13);
      blob(k, 'plain', 0xd2d4d1, kn[0], kn[1], kn[2], 0.45, 0.45); beam(k, 'plain', 0x62676a, [mix(bas, val, 0.72)[0] + n[0], mix(bas, val, 0.72)[1] + n[1]], [val[0] + n[0], val[1] + n[1]], -0.1, 0.1, 1.6, [D + 0.25, D + 0.55]);
    }
    for (const [x, z] of [[1111, 213.6], [1113.4, 217.1], [1131.2, 243.6], [1135, 241]] as P2[]) { k.cylinder('plain', TEAL, x, -0.3, z, 0.3, 3.7, 12); k.cylinder('plain', 0x24282b, x, 0.9, z, 0.35, 0.22, 12); blob(k, 'plain', TEAL, x, 3.4, z, 0.3, 0.16); blob(k, 'plain', TEAL, x, 3.66, z, 0.13, 0.14); k.cylinder('snow', SNOW, x, 3.5, z, 0.2, 0.06, 10, 0.05); col.push(blok(x, z, 0.32, -0.5, 3.5)); }
  },
};
function mix3(a: P3, b: P3, t: number): P3 { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// ---- Van Julsinghabrug: witte ophaalbrug voor fietsers. In het echt ligt het dek lager; in het spel moet je eronderdoor kunnen ----
const J = 2.45, ja: P2 = [1275.31, 518.15], jb: P2 = [1295.58, 507.6], jl = dist(ja, jb), ju: P2 = [(jb[0] - ja[0]) / jl, (jb[1] - ja[1]) / jl], jn: P2 = [ju[1], -ju[0]];
const jp = (t: number, s: number): P2 => [ja[0] + ju[0] * t + jn[0] * s, ja[1] + ju[1] * t + jn[1] * s], lijn = (t: number): [P2, P2] => [jp(t, 1.4), jp(t, -1.4)];
const julsingha: Bridge = {
  id: 'van-julsinghabrug', name: 'Van Julsinghabrug', bridge: 'Van Julsinghabrug', lines: [lijn(0), lijn(7), lijn(15.2), lijn(jl)], deck: J, walk: 0,
  spans: [{ kind: 'slab', under: 2.18, girders: 3, color: 0x8c8a82, edge: 0x9b988e }, { kind: 'steel', under: 2.18, girders: 3, color: 0x2b2e30, edge: 0x2b2e30, edgeDepth: 0.28 }, { kind: 'slab', under: 2.18, girders: 3, color: 0x8c8a82, edge: 0x9b988e }],
  rail: { style: 'lines', color: WIT, step: 1.8, h: 1 }, wall: { color: 0x8f8b80, mat: 'plain' }, pier: { t: 0.6, mat: 'plain', color: 0x8f8b80 },
  extra(k, col) {
    const ry = Math.atan2(-ju[1], ju[0]), T = 15.6;
    k.at(ja[0], 0, ja[1], ry, () => { // x langs de brug, z dwars erop
      for (const s of [-1, 1]) {
        const z = s * 2.05; // hoge spitse stijl, loodrecht aan de binnenkant
        k.box('plain', 0x9a968b, T, -0.3, s * 2.15, 2.4, 2.5, 1.3, 'b'); k.box('snow', SNOW, T, 2.2, s * 2.15, 2.4, 0.07, 1.3, 'b');
        const v = (y: number, h: number, w: number): P3[] => [[T - h, y, z - w * 0.5], [T - h, y, z + w * 0.5], [T + h, y, z + w * 0.5], [T + h, y, z - w * 0.5]];
        const lagen = [v(2.2, 0.5, 0.42), v(7.6, 0.22, 0.26), v(10.2, 0.015, 0.015)];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const a = lagen[i], b = lagen[i + 1], q = (j + 1) % 4; k.quad('plain', WIT, a[j], a[q], b[q], b[j]); }
        k.bar('plain', WIT, [8.2, 8.7, z * 0.86], [T + 1.6, 6.9, z * 0.86], 0.2, 0.32); k.bar('snow', SNOW, [8.2, 8.9, z * 0.86], [T + 1.6, 7.1, z * 0.86], 0.18, 0.06);
        k.bar('metal', 0x1f2224, [8.4, 8.55, z * 0.98], [8.0, J - 0.05, z * 0.72], 0.06); k.cylinder('metal', 0x33373a, 8.4, 8.75, z * 0.86, 0.16, 0.22, 8);
        k.at(T - 1, J - 0.2, s * 1.6, 0, () => k.cylinder('metal', 0x3a3f42, 0, 0, 0, 0.32, 0.12, 14), Math.PI / 2);
      }
      k.box('plain', WIT, 8.4, 8.5, 0, 0.22, 0.26, 3.5); k.box('plain', WIT, T - 0.9, 7.2, 0, 0.2, 0.3, 3.4); k.box('snow', SNOW, 8.4, 8.76, 0, 0.2, 0.06, 3.4, 'b');
      k.at(T + 1.3, 6.75, -1.25, 0, () => k.lathe('metal', 0x1d2022, [[0, 0], [0.42, 0], [0.42, 2.5], [0, 2.5]], 14), Math.PI / 2);
      for (const [x, z] of [[5.2, 1.75], [18.2, -1.75]]) k.at(x, J - 0.15, z, 0, () => { const n = 12, H = 5.4; for (let i = 0; i < n; i++) k.lathe('plain', i % 2 ? 0xf2f2ee : 0xc8281f, [[0.3 * (1 - i / n) + 0.01, (H * i) / n], [0.3 * (1 - (i + 1) / n) + 0.01, (H * (i + 1)) / n]], 4); });
      k.box('metal', 0x23272a, 0.6, J - 0.2, -1.9, 0.14, 3.6, 0.14); k.box('metal', 0x1a1c1e, 0.6, J + 3.3, -1.9, 0.5, 0.42, 0.36); k.box('window-lit', 0xff3020, 0.33, J + 3.4, -1.9, 0.05, 0.2, 0.2);
    });
    for (const s of [-1, 1]) { const p = jp(T, s * 2.15); col.push(blok(p[0], p[1], 0.75, -0.5, 9)); }
    for (const [t, s] of [[8.2, 3.2], [8.2, -3.2], [13.6, 3.4], [13.6, -3.4]]) { const p = jp(t, s); k.cylinder('plain', 0x23272a, p[0], -0.2, p[1], 0.36, 1.35, 12); k.cylinder('plain', 0x23272a, p[0], 1.15, p[1], 0.36, 0.2, 12, 0.12); blob(k, 'plain', 0xd8a51e, p[0], 1.5, p[1], 0.14, 0.14); col.push(blok(p[0], p[1], 0.36, -0.5, 1.5)); }
  },
};
export const clearances: Clearance[] = [];
export const bruggen: Landmark[] = [griffe, julsingha].map((b) => buildBridge(b, clearances) as Landmark);
