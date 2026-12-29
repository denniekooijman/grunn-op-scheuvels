// De laatste vier bruggen op weg naar de Euroborg: drie voor fietsers en voetgangers, en de verkeersbrug bij de ringweg.
// Omtrek uit de BGT, dekhoogte om de twee meter uit AHN, leuningen van de luchtfoto; de voetbrug bij het stadion naar persfoto's van de opening in 2020.
// Zonder foto en dus een schatting: de onderkanten, de landhoofden en bij de smalle bruggen de kleur van de leuning.
import type { Landmark } from '../centrum/types';
import { Kit, type P2, type P3 } from '../diep/kit';
import { SNOW, dist, hexa, mix, type Collider } from '../diep/bruggen-kit';
import { buildBridge } from '../diep/bruggen-span';

interface Voetbrug {
  id: string; name: string; a: P2; b: P2;    // as van het dek
  w: number; top: [number, number][];        // breedte, en hoogte van het dek op afstand t van a
  dik: (f: number) => number;                // dikte van de ligger op 0..1
  dek: number; ligger: number;
  leuning(k: Kit, p: (t: number, n: number, y: number) => P3, len: number, n: number): void;
}

function voetbrug(o: Voetbrug): Landmark {
  const len = dist(o.a, o.b), u: P2 = [(o.b[0] - o.a[0]) / len, (o.b[1] - o.a[1]) / len], h = o.w / 2, c = mix(o.a, o.b, 0.5);
  const dek = (t: number) => { let i = 0; while (i < o.top.length - 2 && o.top[i + 1][0] < t) i++; const [t0, y0] = o.top[i], [t1, y1] = o.top[i + 1], f = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); return y0 + (y1 - y0) * f; };
  const xz = (t: number, n: number): P2 => [o.a[0] + u[0] * t - u[1] * n, o.a[1] + u[1] * t + u[0] * n];
  const vak = (t0: number, t1: number, n0: number, n1: number): P2[] => [xz(t0, n0), xz(t1, n0), xz(t1, n1), xz(t0, n1)];
  const n = Math.round(len), stuk = Array.from({ length: n }, (_, i) => [(i * len) / n, ((i + 1) * len) / n] as const), onder = (t: number) => dek(t) - o.dik(t / len);
  const colliders: Collider[] = [];
  for (const [t0, t1] of stuk) {
    const y = Math.min(dek(t0), dek(t1));
    for (const s of [-1, 1]) colliders.push({ outer: vak(t0, t1, s * (h - 0.06), s * (h + 0.06)), y0: y - 0.2, y1: y + 1.2 });
    if (onder((t0 + t1) / 2) < 1.95) colliders.push({ outer: vak(t0, t1, -h, h), y0: -0.5, y1: y - 0.4 }); // te laag om onderdoor te gaan
  }
  return {
    id: o.id, name: o.name, bridge: o.name, replaces: [], position: [c[0], 0, c[1]], rotationY: 0, colliders,
    walkable: [{ outer: vak(-1.2, 0, -h, h), y: dek(0) }, ...stuk.map(([t0, t1]) => ({ outer: vak(t0, t1, -h, h), y: (dek(t0) + dek(t1)) / 2 })), { outer: vak(len, len + 1.2, -h, h), y: dek(len) }],
    build() {
      const k = new Kit(5);
      k.at(-c[0], 0, -c[1], 0, () => {
        stuk.forEach(([t0, t1], i) => {
          const y4 = (f: (t: number) => number, d = 0) => [f(t0) + d, f(t1) + d, f(t1) + d, f(t0) + d], eind = `${i ? '3' : ''}${i < n - 1 ? '1' : ''}`;
          hexa(k, 'plain', o.ligger, vak(t0, t1, -h, h), y4(onder), y4(dek, -0.03), 't' + eind);
          for (const s of [-1, 1]) hexa(k, 'plain', o.ligger, vak(t0, t1, s * (h - 0.05), s * (h + 0.05)), y4(onder, -0.04), y4(dek, 0.05), eind);
          // het pad in het midden is schoongelopen, aan de kanten ligt sneeuw
          const m = h * (0.42 + 0.14 * Math.sin(t0 * 0.4)), m2 = h * (0.42 + 0.14 * Math.sin(t1 * 0.4)), rand = (s: number): P2[] => [xz(t0, s * m), xz(t1, s * m2), xz(t1, s * (h - 0.05)), xz(t0, s * (h - 0.05))];
          hexa(k, 'plain', o.dek, vak(t0, t1, -h, h), y4(dek, -0.03), y4(dek), 'b0123');
          for (const s of [-1, 1]) hexa(k, 'snow', SNOW, rand(s), y4(dek, -0.03), y4(dek, 0.03), 'b' + eind);
        });
        for (const [t0, t1] of [[-1.2, 0.5], [len - 0.5, len + 1.2]]) { const y = dek(t0 < 0 ? 0 : len); hexa(k, 'plain', 0xaaa79d, vak(t0, t1, -h - 0.25, h + 0.25), -0.3, y - 0.05, 'b'); hexa(k, 'snow', SNOW, vak(t0, t1, -h - 0.2, h + 0.2), y - 0.05, y, 'b'); }
        const p = (t: number, q: number, y: number): P3 => { const [x, z] = xz(t, q); return [x, dek(t) + y, z]; };
        for (const s of [-1, 1]) o.leuning(k, p, len, s * h);
      });
      return k.build(o.id);
    },
  };
}

/** Bovenbuis die het dek volgt, met een randje sneeuw. */
const buis = (k: Kit, p: (t: number, n: number, y: number) => P3, len: number, n: number, y: number, d: number, kleur: number, stap = 2) => {
  const m = Math.round(len / stap); for (let i = 0; i < m; i++) { const a = (i * len) / m, b = ((i + 1) * len) / m; k.bar('metal', kleur, p(a, n, y), p(b, n, y), d); k.bar('snow', SNOW, p(a, n, y + d / 2 + 0.02), p(b, n, y + d / 2 + 0.02), d * 0.8, 0.04); } };

/** Leuning van driehoeken met schuine spijlen die om en om de andere kant op wijzen; op de luchtfoto tekent de schaduw dit patroon op het dek. */
const spijlen: Voetbrug['leuning'] = (k, p, len, n) => {
  const H = 1.02, L = 0.1, KL = 0x3a3431, m = Math.round(len / 1.5), w = len / m, S = 4, hoog = H - L;
  buis(k, p, len, n, H, 0.07, 0xc3c6c4); buis(k, p, len, n, L, 0.05, KL);
  for (let i = 0; i <= m; i += 2) k.bar('metal', KL, p(i * w, n, -0.05), p(i * w + 0.001, n, H), 0.06);
  for (let i = 0; i < m; i++) for (let j = 0; j < S; j++) {
    const f = j / S, g = 1 - f, x = i * w + f * w, x2 = x + w / 2;
    k.bar('metal', KL, p(x, n, L), p(x + (w / 2) * g, n, L + hoog * g), 0.03, 0.05);
    if (x2 + (w / 2) * g < len) k.bar('metal', KL, p(x2, n, H), p(x2 + (w / 2) * g, n, H - hoog * g), 0.03, 0.05);
  }
};
const RECHT = { w: 2.8, dik: () => 0.34, dek: 0xa98b7d, ligger: 0x4a4542, leuning: spijlen };
const verlengde = voetbrug({ ...RECHT, id: 'brug-verlengde-winschoterdiep', name: 'Brug Verlengde Winschoterdiep', a: [1486.07, 973.86], b: [1497.96, 1000.49], top: [[0, 2.38], [3, 2.54], [26, 2.55], [29.2, 2.38]] });
const nanningapad = voetbrug({ ...RECHT, id: 'brug-nanningapad', name: 'Brug Nanningapad', a: [1580.66, 1106.89], b: [1599.12, 1124.14], top: [[0, 2.39], [4, 2.58], [20, 2.58], [25.3, 2.39]] });

/** Gebogen stalen brug (2020) van het Groene Lint naar het Helperpark: zwarte ligger, dubbele stijlen en draden die golvend langs de leuning lopen, sommige rood. */
const helperpark = voetbrug({
  id: 'voetbrug-oude-winschoterdiep', name: 'Voetbrug Oude Winschoterdiep', a: [1635.43, 1111.6], b: [1658.85, 1084.09], w: 3.46,
  top: [[0, 2.82], [2, 3.0], [4, 3.17], [6, 3.3], [8, 3.39], [10, 3.43], [12, 3.43], [14, 3.41], [16, 3.36], [18, 3.29], [20, 3.18], [22, 3.05], [24, 2.9], [26, 2.71], [28, 2.53], [30, 2.37], [32, 2.2], [34, 2.04], [36.1, 1.87]],
  dik: (f) => 0.72 - 0.3 * Math.sin(Math.PI * f), dek: 0x4b4d50, ligger: 0x2f3235,
  leuning(k, p, len, n) {
    const Z = 0x2a2d30, m = Math.round(len / 2.3), s = Math.sign(n), uit = n + s * 0.02;
    buis(k, p, len, uit, 1.12, 0.075, 0x565c61, 1.5); buis(k, p, len, uit, 0.98, 0.03, Z, 1.5);
    for (let i = 0; i <= m; i++) for (const d of [-0.07, 0.07]) { const t = Math.max(0.03, Math.min(len - 0.03, (i * len) / m + d)); k.bar('metal', Z, p(t, uit, -0.25), p(t + 0.001, uit, 1.12), 0.035); }
    const N = Math.round(len / 0.9);
    for (let j = 0; j < 6; j++) for (let i = 0; i < N; i++) { const y = (t: number) => 0.5 + 0.36 * Math.sin(t * (0.23 + j * 0.045) + j * 1.9 + s) * (0.75 + 0.25 * Math.sin(t * 0.11 + j)), a = (i * len) / N, b = ((i + 1) * len) / N; k.bar('metal', j % 3 === 2 ? 0xb8323a : Z, p(a, uit, y(a)), p(b, uit, y(b)), j % 3 === 2 ? 0.032 : 0.024); }
  },
});

/** Lage brede betonnen brug (na het verdwijnen van het viaduct) met witte buisleuningen en schuine hoeken naar de kade. */
const WIT = 0xe4e6e3, D = 2.58;
const ringweg = buildBridge({
  id: 'brug-bij-de-zuidelijke-ringweg', name: 'Brug bij de zuidelijke ringweg', bridge: 'Brug bij de zuidelijke ringweg',
  lines: [[[1407.6, 787.55], [1415.93, 803.4]], [[1412.34, 787.83], [1418.09, 798.98]], [[1425.75, 777.13], [1431.49, 788.28]], [[1428.1, 772.6], [1436.25, 788.6]]],
  deck: D, walk: 2.3,
  spans: [0, 1, 2].map(() => ({ kind: 'slab' as const, under: 2.2, girders: 11, color: 0xa9a8a1, edge: 0xd4d4cd, lip: 0xdcdcd6 })),
  rail: { style: 'lines', color: WIT, step: 1.6, h: 1.1 }, wall: { color: 0xb5b2a8, mat: 'plain' },
}, []) as Landmark;
export const voetbruggen: Landmark[] = [ringweg, verlengde, nanningapad, helperpark];
