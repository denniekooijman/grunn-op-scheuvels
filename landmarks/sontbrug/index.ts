// Sontbrug: lange betonnen aanbrug langs de haven en een klapbrug met twee vallen over het Winschoterdiep.
// Dek, pijlers en verloop uit de BGT, hoogte uit AHN, remmingwerk van de luchtfoto, vorm naar een foto. De onderkant is een schatting.
import { Kit, type P2, type P3 } from '../centrum/kit';
import { tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';

type XZ = [number, number];
// t loopt langs de noordrand van het dek (naar het oosten), w dwars naar het zuiden.
const O: XZ = [2044.24, -205.22], EIND: XZ = [2348.57, -355.98], L = Math.hypot(EIND[0] - O[0], EIND[1] - O[1]), U: XZ = [(EIND[0] - O[0]) / L, (EIND[1] - O[1]) / L], N: XZ = [-U[1], U[0]], HOEK = Math.atan2(-U[1], U[0]);
/** Aan de stadskant (t < 0) waaiert het dek uit en staat het einde schuin. */
const T0 = -20.5, plek = (t: number, w: number): XZ => (t < 0 ? [t * (1 + (w - 10.2) * 0.0105), w < 7 ? w - 3.7 * (t / T0) ** 2 * (1 - w / 7) : w] : [t, w]);
const punt = (t: number, w: number): XZ => { const [a, b] = plek(t, w); return [O[0] + U[0] * a + N[0] * b, O[1] + U[1] * a + N[1] * b]; };
const lees = (tabel: P2[], t: number) => { let i = 0; while (i + 2 < tabel.length && tabel[i + 1][0] <= t) i++; const [a, b] = [tabel[i], tabel[i + 1]], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * f; };
/** Hoogte van de weg en breedte van het dek langs de brug. */
const HOOGTE: P2[] = [[T0, 1.38], [0, 1.47], [23, 1.75], [47, 2.15], [70, 2.65], [95, 3.05], [118, 3.5], [142, 3.95], [166, 4.4], [190, 4.8], [213, 5.2], [237, 5.62], [261, 6.0], [285, 6.25], [308, 6.3], [333, 6.17], [L, 6.05]];
const BREED: P2[] = [[T0, 26.2], [-12, 25.3], [57, 24.2], [85, 23.6], [100, 22.6], [121, 20.3], [137, 19.4], [L, 19.4]].map(([t, w]): P2 => [t, w]);
const y = (t: number) => lees(HOOGTE, t), breed = (t: number) => lees(BREED, t);
/** De klapbrug ligt tussen de twee grote pijlers. */
const KLAP = [288.5, 311.5], PIJLERS = [[286, 5.0], [312.5, 5.0]], STEUN = Array.from({ length: 13 }, (_, i) => 70 + i * 17), PAD = 1.1, FIETS = 3.1, BERM = 6.6, WEG = 8.1, STAP = 6;
/** Remmingwerk: twee houten-en-stalen lenzen om de pijlers, gemeten op de luchtfoto. Elke wand gaat van de punt naar het dek. */
const WAND: XZ[][] = [
  [[2291.3, -366.5], [2291.2, -352], [2294.6, -330.2]], [[2291.3, -366.5], [2299.8, -350], [2305.2, -336.6]], [[2313.1, -285], [2305.8, -297], [2301, -310]], [[2313.1, -285], [2313.4, -300], [2312.4, -315.5]],
  [[2321.2, -373.8], [2320.6, -358], [2323, -344.5]], [[2321.2, -373.8], [2329, -362], [2333.6, -350.4]], [[2342.2, -292.6], [2334, -308], [2328.9, -323.7]], [[2342.2, -292.6], [2343.2, -310], [2340.4, -329.2]],
];
const vak = (t0: number, t1: number, w0: number, w1: number): XZ[] => [punt(t0, w1), punt(t1, w1), punt(t1, w0), punt(t0, w0)];
const staaf = (a: XZ, b: XZ, r: number): XZ[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v: XZ = [(-(b[1] - a[1]) / l) * r, ((b[0] - a[0]) / l) * r]; return [[a[0] + v[0], a[1] + v[1]], [b[0] + v[0], b[1] + v[1]], [b[0] - v[0], b[1] - v[1]], [a[0] - v[0], a[1] - v[1]]]; };
const stukken = [...Array.from({ length: 4 }, (_, i): P2 => [T0 * (1 - i / 4), T0 * (0.75 - i / 4)]), ...Array.from({ length: Math.ceil(L / STAP) }, (_, i): P2 => [(i * L) / Math.ceil(L / STAP), ((i + 1) * L) / Math.ceil(L / STAP)])];

export const sontbrug: Landmark = {
  id: 'sontbrug', name: 'Sontbrug', replaces: [], bridge: 'Sontbrug', position: [O[0], 0, O[1]], rotationY: 0,
  walkable: stukken.map(([a, b]) => ({ outer: vak(a, b, 0, breed((a + b) / 2)), y: y((a + b) / 2) })),
  colliders: [
    ...stukken.flatMap(([a, b]) => { const h = y((a + b) / 2), w = breed((a + b) / 2); return [vak(a, b, 0, 0.3), vak(a, b, w - 0.3, w)].map((outer) => ({ outer, y0: h - 0.8, y1: h + 1.1 })); }),
    // Waar het dek te laag ligt om eronder te schaatsen is de aanbrug dicht.
    ...stukken.filter(([, b]) => y(b) < 3.2).map(([a, b]) => ({ outer: vak(a, b, 0.4, breed(b) - 0.4), y0: -0.5, y1: y(a) - 0.75 })),
    ...PIJLERS.map(([t, d]) => ({ outer: vak(t - d / 2, t + d / 2, -0.4, 19.8), y0: -0.5, y1: 5.2 })), ...STEUN.filter((t) => y(t) >= 3.1).flatMap((t) => [0.22, 0.78].map((f) => ({ outer: vak(t - 0.5, t + 0.5, breed(t) * f - 1.6, breed(t) * f + 1.6), y0: -0.5, y1: y(t) - 0.8 }))),
    ...WAND.flatMap((p) => p.slice(1).map((b, i) => ({ outer: staaf(p[i], b, 0.35), y0: -0.5, y1: 2.6 }))),
  ],
  build({ quality }) {
    const k = new Kit(quality), BETON = 0xb9b8b1, STAAL = 0xd9dcda, ROOD = 0x8e3a30, hi = quality === 'high';
    k.at(0, 0, 0, HOEK, () => {
      /** Punt op het dek: hoogte boven de weg op plek t, w. */
      const op = (t: number, dy: number, w: number): P3 => { const [a, b] = plek(t, w); return [a, y(t) + dy, b]; };
      const strook = (m: Parameters<Kit['quad']>[0], a: number, b: number, w0: number, w1: number, dy: number, kleur?: number) => k.quad(m, op(a, dy, w1), op(b, dy, w1), op(b, dy, w0), op(a, dy, w0), kleur);
      const wand = (a: number, b: number, wa: number, wb: number, y0: number, y1: number, naar: 1 | -1, kleur: number, m: Parameters<Kit['quad']>[0] = 'plain') => { const p: P3[] = [op(a, y0, wa), op(b, y0, wb), op(b, y1, wb), op(a, y1, wa)]; k.quad(m, ...((naar > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P3, P3, P3, P3]), kleur); };
      for (const [a, b] of stukken) {
        const wa = breed(a), wb = breed(b), klap = b > KLAP[0] && a < KLAP[1], dik = klap ? 1.0 : 0.75;
        // Van noord naar zuid: rand, voetpad, rood fietspad, tussenberm, drie rijstroken en de zuidrand; de maten staan in de BGT. De sporen zijn sneeuwvrij gereden.
        strook('snow', a, b, 0, PAD, 0.12); strook('plain', a, b, PAD, FIETS, 0.09, 0xb4b6b4); strook('plain', a, b, FIETS, BERM, 0.012, ROOD); strook('snow', a, b, BERM, WEG, 0.12);
        // Stoepranden: zonder deze wandjes kijk je tussen de stroken door het dek heen.
        for (const [w, naar] of [[FIETS, 1], [BERM, -1], [WEG, 1], [Math.min(wa, wb) - 0.7, -1]] as [number, 1 | -1][]) wand(a, b, w, w, -0.05, 0.12, naar, 0xc9d2d8);
        const w0 = WEG, w1 = Math.min(wa, wb) - 0.7, baan = (w1 - w0) / 3;
        for (let i = 0; i < 3; i++) { const s = w0 + i * baan; strook('snow', a, b, s, s + baan * 0.2, 0.012); strook('plain', a, b, s + baan * 0.2, s + baan * 0.42, 0.012, 0x54575a); strook('snow', a, b, s + baan * 0.42, s + baan * 0.6, 0.012); strook('plain', a, b, s + baan * 0.6, s + baan * 0.82, 0.012, 0x54575a); strook('snow', a, b, s + baan * 0.82, s + baan, 0.012); }
        k.quad('snow', op(a, 0.12, wa), op(b, 0.12, wb), op(b, 0.12, w1), op(a, 0.12, w1));
        // Randliggers: lichte lijst boven, terugwijkende onderkant.
        const kl = klap ? STAAL : BETON; wand(a, b, 0, 0, -0.35, 0.14, -1, klap ? 0xe8eae8 : 0xd3d2cb); wand(a, b, wa, wb, -0.35, 0.14, 1, klap ? 0xe8eae8 : 0xd3d2cb);
        k.quad('plain', op(b, -0.35, 0), op(a, -0.35, 0), op(a, -dik - 0.35, 1.6), op(b, -dik - 0.35, 1.6), kl); k.quad('plain', op(a, -0.35, wa), op(b, -0.35, wb), op(b, -dik - 0.35, wb - 1.6), op(a, -dik - 0.35, wa - 1.6), kl);
        k.quad('plain', op(a, -dik - 0.35, 1.6), op(b, -dik - 0.35, 1.6), op(b, -dik - 0.35, wb - 1.6), op(a, -dik - 0.35, wa - 1.6), klap ? 0x9aa0a1 : 0x8f8e88);
        if (klap) for (let w = 3; w < wa - 2; w += 2.7) k.box('metal', (a + b) / 2, y((a + b) / 2) - dik - 0.85, w, b - a, 0.5, 0.18, 0xaeb4b4);
      }
      // ---- leuningen ----
      for (const zij of [0, 1]) {
        const w = (t: number) => (zij ? breed(t) - 0.18 : 0.18), n = Math.round(L / (hi ? 2.4 : 4.8));
        for (const [h, r, kl] of [[1.08, 0.05, STAAL], [0.8, 0.02, 0xb9bfbf], [0.52, 0.02, 0xb9bfbf], [0.28, 0.02, 0xb9bfbf]]) for (let i = 0; i < stukken.length; i++) { const [a, b] = stukken[i]; tube(k, 'metal', [op(a, h, w(a)), op(b, h, w(b))], r, kl); }
        for (let i = 0; i <= n; i++) { const t = T0 + (i * (L - T0)) / n, [x, z] = plek(t, w(t)); k.box('metal', x, y(t) - 0.1, z, 0.07, 1.18, 0.09, STAAL); }
      }
      // ---- vangrail tussen fietspad en weg ----
      for (const [a, b] of stukken) { const w = BERM + 0.35; tube(k, 'metal', [op(a, 0.62, w), op(b, 0.62, w)], 0.09, 0xa9afb0); k.box('metal', a + 0.5, y(a), w, 0.1, 0.6, 0.12, 0x9aa1a2); }
      // ---- pijlers ----
      for (const t of STEUN) { const w = breed(t), top = y(t) - 1.05; if (top > 0.9) { for (const f of [0.22, 0.78]) k.loft('plain', [{ y: -1, pts: [[t - 0.4, w * f + 1.2], [t + 0.4, w * f + 1.2], [t + 0.4, w * f - 1.2], [t - 0.4, w * f - 1.2]] }, { y: top, pts: [[t - 0.5, w * f + 1.6], [t + 0.5, w * f + 1.6], [t + 0.5, w * f - 1.6], [t - 0.5, w * f - 1.6]] }], BETON); } }
      for (const [t, d] of PIJLERS) { k.box('plain', t, -1, 9.7, d, 6, 20.2, 0xa9a8a1); k.box('plain', t, 5, 9.7, d - 0.3, 0.45, 18, 0x97968f); for (const w of [-0.55, 19.95]) k.box('plain', t, 1.1, w, d + 0.3, 0.35, 0.35, 0x3b3f41, 0.05); }
      // ---- naden, slagbomen en seinen bij de klapbrug ----
      for (const t of [KLAP[0], (KLAP[0] + KLAP[1]) / 2, KLAP[1]]) strook('metal', t - 0.12, t + 0.12, 0.3, breed(t) - 0.3, 0.035, 0x2b2f31);
      for (const [t, w] of [[KLAP[0] - 6, 0.55], [KLAP[0] - 6, 18.9], [KLAP[1] + 6, 0.55], [KLAP[1] + 6, 18.9], [KLAP[0] - 6, BERM + 0.95], [KLAP[1] + 6, BERM + 0.95]] as P2[]) {
        const g = y(t); k.box('metal', t, g, w, 0.45, 1.15, 0.45, 0xc9cecd, 0.05); for (let i = 0; i < 6; i++) k.box('plain', t, g + 1.15 + i * 0.85, w, 0.1, 0.85, 0.1, i % 2 ? 0xc4281f : 0xf0f0ec);
        k.box('metal', t + 0.7, g, w, 0.1, 2.9, 0.1, 0x4a4f52); k.box('plain', t + 0.7, g + 2.2, w, 0.25, 0.75, 0.3, 0x1d2022, 0.04);
      }
      // ---- lichtmasten in de middenberm ----
      for (let t = 12; t < L; t += 34) if (t < KLAP[0] - 3 || t > KLAP[1] + 3) { const g = y(t), w = BERM + 0.95; tube(k, 'metal', [[t, g, w], [t, g + 8.4, w], [t, g + 8.8, w + 0.5], [t, g + 8.9, w + 1.9]], 0.07, 0x9da4a6); k.box('metal', t, g + 8.8, w + 2.1, 0.22, 0.1, 0.8, 0x7f8689, 0.04); k.box('window-lit', t, g + 8.76, w + 2.1, 0.16, 0.04, 0.6); }
    });
    // ---- remmingwerk: palen met drie regels ----
    for (const p of WAND) for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 4.2));
      k.at(a[0] - O[0], 0, a[1] - O[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
        for (const h of [0.75, 1.4, 2.05]) k.box('metal', l / 2, h, 0, l, 0.26, 0.2, 0x5f6466, h > 2 ? 0.08 : 0.03);
        for (let j = i > 1 ? 1 : 0; j <= n; j++) { k.lathe('plain', (j * l) / n, 0.28, [[0.24, -0.6], [0.24, 2.9], [0.02, 3.25]], hi ? 9 : 6, 0x74777a); k.lathe('snow', (j * l) / n, 0.28, [[0.2, 2.98], [0.03, 3.3]], 6); }
      });
    }
    return k.finish('sontbrug');
  },
};
export const landmarks: Landmark[] = [sontbrug];
