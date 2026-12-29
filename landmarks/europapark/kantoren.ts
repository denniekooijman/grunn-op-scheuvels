// Kantoren in en om het Europapark: Winschoterdiep 70 (2005), de Europatoren (1975, nieuwe gevel uit 2009), Van Elmptstraat 2-14 (2009) en het witte gebouw aan het stationsplein (2013).
// Omtrek uit de BAG, hoogte uit AHN, gevels naar foto's op Wikimedia Commons en de luchtfoto. Namen en logo's van de gebruikers zijn weggelaten.
import { type Kit, type P2, type P3 } from '../centrum/kit';
import type { Landmark } from '../centrum/types';
import { gebouw, inzet, wanden } from '../winschoterdiep/gebouwen';
import { blok, pui, type Kant, type XZ } from '../winschoterdiep/hulp';

/** Midden van een omtrek, zoals `gebouw` die gebruikt. */
const midden = (p: XZ[]): XZ => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

// ---- Winschoterdiep 70: dertien lagen glas en terracotta, met geknikte hoeken en happen uit de gevel ----
const W: XZ[] = [[1737.98, 833.06], [1709.05, 862.03], [1738, 890.93], [1766.92, 861.96]];
const OKER = [0xc4702c, 0xb8652c, 0x9c6242, 0xcf8038, 0xa86a40], CREME = 0xecd7a0;
/** Halve breedtes per hoogte: hoe ver elke gevel (z+ = diepkant, x+ = zuidoost, z- = noordoost, x- = noordwest) van het midden staat, links en rechts apart. */
const RING: [number, Record<Kant, P2>][] = [[-0.5, { 'z+': [20.4, 20.4], 'x+': [18.6, 17.2], 'z-': [17, 18.4], 'x-': [20, 18.8] }], [19, { 'z+': [18.6, 19.4], 'x+': [19.6, 20.4], 'z-': [20.4, 20.4], 'x-': [20.4, 20.4] }], [49.1, { 'z+': [14.6, 16.4], 'x+': [17.4, 19], 'z-': [19.6, 18.2], 'x-': [18.4, 17.8] }]];
interface Hap { kant: Kant; t0: number; t1: number; j0: number; j1: number; diep: number }
const HAPPEN: Hap[] = [{ kant: 'z+', t0: 4, t1: 7, j0: 4, j1: 11, diep: 5 }, { kant: 'z-', t0: 4, t1: 7, j0: 8, j1: 13, diep: 4 }, { kant: 'x+', t0: 9, t1: 11, j0: 0, j1: 5, diep: 3.4 }, { kant: 'z-', t0: 8, t1: 10, j0: 0, j1: 4, diep: 3.4 }];
const LAGEN = 13, VAKKEN = 14;
const diep70 = gebouw('winschoterdiep-70', 'Kantoor Winschoterdiep 70', '10925413', W, 0.71, 49.1, 2005, (k, _q, _w, r) => {
  const H = 49.1, fh = H / LAGEN;
  /** De vier hoeken op hoogte y: links van z+ beginnend, met de klok mee gezien vanaf boven. */
  const hoek = (y: number): Record<Kant, P2> => {
    let i = 0; while (i + 2 < RING.length && RING[i + 1][0] <= y) i++; const [y0, a] = RING[i], [y1, b] = RING[i + 1], f = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    const v = (n: Kant, e: 0 | 1) => a[n][e] + (b[n][e] - a[n][e]) * f; // 0 = linkerhoek van die gevel, 1 = rechterhoek
    return { 'z+': [-v('x-', 1), v('z+', 0)], 'x+': [v('x+', 0), v('z+', 1)], 'z-': [v('x+', 1), -v('z-', 0)], 'x-': [-v('x-', 0), -v('z-', 1)] };
  };
  const volgende: Record<Kant, Kant> = { 'z+': 'x+', 'x+': 'z-', 'z-': 'x-', 'x-': 'z+' }, uit: Record<Kant, P2> = { 'z+': [0, 1], 'x+': [1, 0], 'z-': [0, -1], 'x-': [-1, 0] };
  k.at(0, 0, 0, -Math.PI / 4, () => {
    for (const kant of ['z+', 'x+', 'z-', 'x-'] as Kant[]) {
      const P = (t: number, y: number, o = 0): P3 => { const h = hoek(y), a = h[kant], b = h[volgende[kant]], f = t / VAKKEN; return [a[0] + (b[0] - a[0]) * f + uit[kant][0] * o, y, a[1] + (b[1] - a[1]) * f + uit[kant][1] * o]; };
      const hap = (t: number, j: number) => HAPPEN.find((h) => h.kant === kant && t >= h.t0 && t < h.t1 && j >= h.j0 && j < h.j1);
      const plat = (m: Parameters<Kit['quad']>[0], t0: number, t1: number, y0: number, y1: number, o: number, c?: number, o1 = o) => k.quad(m, P(t0, y0, o), P(t1, y0, o), P(t1, y1, o1), P(t0, y1, o1), c);
      for (let j = 0; j < LAGEN; j++) {
        const y = j * fh, hal = kant === 'z-' && j >= 1 && j < 4, band = hal ? 0 : 1.45, licht = r() < 0.32, kleur = licht ? CREME : OKER[Math.floor(r() * OKER.length)]; let aan = r() < 0.5;
        for (let t = 0; t < VAKKEN; t++) {
          const h = hap(t, j), o = h ? -h.diep : 0; if (r() < 0.3) aan = !aan;
          if (h || !hal || t > 7) {
            plat('plain', t, t + 1, y, y + band * 0.55, o + 0.12, h ? 0x7d5a45 : kleur); plat('plain', t, t + 1, y + band * 0.55, y + band, o + 0.12, h ? 0x7d5a45 : licht ? 0xd39a58 : 0xb9713c, o);
            plat(aan ? 'window-lit' : 'glass', t, t + 1, y + band, y + fh, o);
            if (!h) { plat('plain', t, t + 1, y + fh - 0.1, y + fh, 0.03, 0x3d4a45); for (const e of [0, 0.5]) plat('metal', t + e, t + e + 0.035, y + band, y + fh, 0.05, 0x3f5148); }
          } else { // de hoge hal: glas over drie lagen met groene kolommen erachter
            plat('window-lit', t, t + 1, y, y + fh, -1.2); plat('glass', t, t + 0.12, y, y + fh, 0); plat('plain', t + 0.45, t + 0.56, y, y + fh, -0.9, 0x8fa446); plat('metal', t, t + 0.05, y, y + fh, 0, 0x3f5148); if (j === 1 || j === 3) plat('metal', t, t + 1, j === 1 ? y : y + fh - 0.2, j === 1 ? y + 0.2 : y + fh, 0, 0x3f5148);
          }
        }
      }
      for (const h of HAPPEN.filter((q) => q.kant === kant)) { // wangen, vloer en plafond van een hap
        const y0 = h.j0 * fh, y1 = Math.min(H, h.j1 * fh), d = -h.diep;
        for (let j = h.j0; j < h.j1; j++) { const a = j * fh, b = a + fh; k.quad(r() < 0.5 ? 'glass' : 'window-lit', P(h.t0, a, 0), P(h.t0, a, d), P(h.t0, b, d), P(h.t0, b, 0)); k.quad(r() < 0.5 ? 'glass' : 'window-lit', P(h.t1, a, d), P(h.t1, a, 0), P(h.t1, b, 0), P(h.t1, b, d)); k.quad('plain', P(h.t0, a, 0.02), P(h.t0, a, d), P(h.t0, a + 1.2, d), P(h.t0, a + 1.2, 0.02), OKER[j % 5]); k.quad('plain', P(h.t1, a, d), P(h.t1, a, 0.02), P(h.t1, a + 1.2, 0.02), P(h.t1, a + 1.2, d), OKER[(j + 2) % 5]); }
        k.quad('snow', P(h.t0, y0 + 0.02, 0), P(h.t1, y0 + 0.02, 0), P(h.t1, y0 + 0.02, d), P(h.t0, y0 + 0.02, d)); if (y1 < H) k.quad('plain', P(h.t0, y1, d), P(h.t1, y1, d), P(h.t1, y1, 0), P(h.t0, y1, 0), 0x8a5a3c);
      }
      plat('plain', 0, VAKKEN, H - 0.05, H + 0.9, 0.12, CREME); k.quad('plain', P(VAKKEN, H + 0.9, 0.12), P(0, H + 0.9, 0.12), P(0, H + 0.9, -0.3), P(VAKKEN, H + 0.9, -0.3), 0xf0f2f4); k.quad('plain', P(VAKKEN, H - 0.1, -0.3), P(0, H - 0.1, -0.3), P(0, H + 0.9, -0.3), P(VAKKEN, H + 0.9, -0.3), 0x9b8d78);
    }
    const t = hoek(H); k.cap('snow', [t['z+'], t['x+'], t['z-'], t['x-']], H);
    k.box('metal', 0, H, -1.5, 25, 4.6, 24, 0x8b9092, 0.18); k.box('metal', 3, H + 4.6, -4, 9, 1.4, 9, 0xa5abad, 0.12);
    for (const x of [-15, 14]) k.lathe('glass', x, 11, [[1.8, H], [1.8, H + 0.7], [0, H + 1]], 16);
    // Terras aan de diepkant met een wit muurtje en een haag, en de luifel bij de noordhoek.
    k.box('plain', 0, -1, 22.4, 34, 1.7, 0.4, 0xe9e8e2, 0.06); k.box('plain', 0, 0.2, 21.6, 32, 1.5, 0.9, 0x44573a, 0.1); k.box('metal', -14, 3.6, -21.6, 9, 0.35, 6, 0xd7cdb4, 0.1); for (const x of [-18, -10]) k.box('metal', x, -0.5, -24, 0.16, 4.2, 0.16, 0x8f9698);
  });
});
diep70.colliders!.push({ outer: [[-17, 23], [17, 23], [17, 20], [-17, 20]].map(([x, z]): XZ => [midden(W)[0] + (x - z) * Math.SQRT1_2, midden(W)[1] + (x + z) * Math.SQRT1_2]), y0: 0, y1: 2.6 });

// ---- Europatoren: donker glas achter een rood stalen raster dat boven het dak uitsteekt ----
const ROOD = 0xb3292b, DONKER = 0x7c2023, TOREN: XZ[] = [[1598.85, 603.45], [1612.27, 625.9], [1634.47, 612.81], [1621.05, 590.39]];
const europatoren = gebouw('europatoren', 'Europatoren', '10924999', TOREN, 2.19, 46.6, 1975, (k, q, _w, r) => {
  const H = 46.6, n = 8, rijen = 12, y0 = 3.4, rh = (H - 3.2 - y0) / rijen;
  wanden(k, inzet(q, 1.3), (len) => {
    const cw = len / n; pui(k, r, 0, len, -0.8, y0, 0, 1.6, 0x4a3030);
    for (let j = 0; j < rijen; j++) for (let i = 0; i < n; i++) { const x = i * cw, y = y0 + j * rh; k.quad('plain', [x, y, 0], [x + cw, y, 0], [x + cw, y + 0.7, 0], [x, y + 0.7, 0], DONKER); k.quad(r() < 0.34 ? 'window-lit' : 'glass', [x, y + 0.7, 0], [x + cw, y + 0.7, 0], [x + cw, y + rh, 0], [x, y + rh, 0]); }
  });
  wanden(k, q, (len) => {
    const cw = len / n, top = H + 0.9;
    for (let i = 0; i <= n; i++) { const x = Math.min(len - 0.14, Math.max(0.14, i * cw)); k.box('metal', x, -0.6, -0.14, 0.28, top + 0.6, 0.28, ROOD); }
    for (let j = 0; j <= rijen + 1; j++) k.box('metal', len / 2, Math.min(top - 0.3, y0 + j * rh - 0.15), -0.14, len, 0.3, 0.24, ROOD, j > rijen ? 0.06 : 0);
    for (let j = 0; j < rijen; j++) for (let i = 0; i < n; i++) { // geperforeerde panelen die per vak een ander deel afdekken
      const x = i * cw + 0.14, w = cw - 0.28, y = y0 + j * rh + 0.15, b = rh - 0.3, links = (i * 3 + j * 5) % 4, s = w * (0.18 + 0.3 * r()), lh = b * (0.12 + 0.2 * r());
      if (links < 3) { const a = links === 1 ? x + w - s : x; k.box('metal', a + s / 2, y, -0.2, s, b, 0.05, r() < 0.4 ? 0xa02427 : ROOD); }
      if (links !== 0) k.box('metal', x + w / 2, y, -0.21, w, lh, 0.05, 0xa62a2c);
    }
  });
  k.cap('snow', inzet(q, 1.3), H - 3.2); const c = inzet(q, 6); k.loft('metal', [{ y: H - 3.2, pts: c }, { y: H + 0.4, pts: c }], 0x6d7478); k.cap('snow', c, H + 0.4);
});
/** Lage tussenbouw met een glazen dak aan de westkant. */
const tussen = gebouw('europatoren-laag', 'Europatoren, laagbouw', '', [[1612.1, 626.1], [1601.86, 632.34], [1594.67, 620.27], [1605.04, 614.09]], 2.19, 7.4, 27, (k, q, _w, r) => {
  wanden(k, q, (len) => { pui(k, r, 0, len, -0.8, 6.6, 0, 1.7, 0x6b2a2b, 0.15, 0x9a3a36); k.box('metal', len / 2, 6.6, -0.05, len + 0.1, 0.8, 0.3, ROOD, 0.08); }); k.cap('glass', q, 7); k.cap('snow', inzet(q, 3), 7.03);
});

// ---- Van Elmptstraat 2-14: donker glas tussen witte betonnen lamellen, met een dichte kop aan de Europaweg ----
const WIT = 0xe8e7e1, ELMPT: XZ[] = [[1861.55, 810.35], [1873.08, 821.99], [1903.52, 791.76], [1891.99, 780.14]];
const elmpt = gebouw('van-elmptstraat', 'Kantoor Van Elmptstraat 2-14', '10954162', ELMPT, 2.74, 30.6, 2009, (k, q, w, r) => {
  const H = 30.6, Y = 4, lagen = 8, fh = (H - Y - 0.9) / lagen;
  wanden(k, q, (len, i) => {
    const a = w[i], b = w[(i + 1) % 4], noordoost = (a[0] + b[0]) / 2 > 1895;
    k.quad('plain', [0, H - 0.9, 0], [len, H - 0.9, 0], [len, H, 0], [0, H, 0], WIT);
    if (noordoost) { // dichte kop: glazen plint, en bovenin een glazen kast die eruit steekt
      k.quad('plain', [0, Y, 0], [len, Y, 0], [len, H - 0.9, 0], [0, H - 0.9, 0], WIT); for (let j = 1; j <= lagen; j++) k.box('plain', len / 2, Y + j * fh, 0, len, 0.04, 0.03, 0xc3c2bb); for (const x of [len / 3, (2 * len) / 3]) k.box('plain', x, Y, 0, 0.04, H - Y - 1, 0.03, 0xc3c2bb);
      pui(k, r, 0, len, -1, Y - 0.2, -0.6, 1.4, 0x33393b); k.quad('plain', [len, Y - 0.2, -0.7], [0, Y - 0.2, -0.7], [0, Y - 0.2, 0], [len, Y - 0.2, 0], 0x9c9b95); k.quad('plain', [0, Y - 0.2, 0], [len, Y - 0.2, 0], [len, Y, 0], [0, Y, 0], WIT);
      const x0 = 0.3, x1 = 4.6, y0 = H - 2 * fh - 1.6, y1 = H - 0.6; k.box('metal', (x0 + x1) / 2, y0, 1, x1 - x0, 0.3, 2, 0x3f484b); k.box('metal', (x0 + x1) / 2, y1 - 0.3, 1, x1 - x0, 0.3, 2, 0x3f484b, 0.1); k.at(0, 0, 2, 0, () => pui(k, r, x0, x1, y0 + 0.3, y1 - 0.3, 0, 1.4, 0x3f484b));
      k.quad('glass', [x1, y0 + 0.3, 2], [x1, y0 + 0.3, 0], [x1, y1 - 0.3, 0], [x1, y1 - 0.3, 2]); k.quad('glass', [x0, y0 + 0.3, 0], [x0, y0 + 0.3, 2], [x0, y1 - 0.3, 2], [x0, y1 - 0.3, 0]); return;
    }
    const n = Math.round(len / 2.68), cw = len / n;
    for (let c = 0; c < n; c++) { for (let j = 0; j < lagen; j++) { const y = Y + j * fh; k.quad(r() < 0.3 ? 'window-lit' : 'glass', [c * cw, y + 0.75, -0.5], [(c + 1) * cw, y + 0.75, -0.5], [(c + 1) * cw, y + fh, -0.5], [c * cw, y + fh, -0.5]); k.quad('plain', [c * cw, y, -0.48], [(c + 1) * cw, y, -0.48], [(c + 1) * cw, y + 0.75, -0.48], [c * cw, y + 0.75, -0.48], 0x2c3335); } }
    for (let c = 0; c <= n; c++) { const x = Math.min(len - 0.3, Math.max(0.3, c * cw)); k.box('plain', x, Y - 0.6, -0.25, c && c < n ? 0.72 : 0.6, H - Y - 0.2, 0.55, WIT); }
    pui(k, r, 0, len, -1, Y - 0.2, -1.2, 1.35, 0x33393b); k.quad('plain', [len, Y - 0.2, -1.2], [0, Y - 0.2, -1.2], [0, Y - 0.2, 0], [len, Y - 0.2, 0], 0x9c9b95); for (let c = 0; c <= n; c += 2) k.box('plain', Math.min(len - 0.3, Math.max(0.3, c * cw)), -1, -0.3, 0.5, Y + 1, 0.5, WIT);
  });
  k.cap('snow', q, H - 0.35); const m = midden(ELMPT); k.at(1876 - m[0], H - 0.35, 806 - m[1], Math.PI / 4, () => { k.box('metal', 0, 0, 0, 9, 2.6, 4.5, 0xc9cdcc, 0.12); k.box('metal', 14, 0, 0, 2, 1.7, 2, 0xaab0b0, 0.08); });
});
const elmptLaag = gebouw('van-elmptstraat-entree', 'Van Elmptstraat, entree', '', [[1853.92, 807.11], [1861.4, 814.6], [1866.5, 809.5], [1863.05, 798.06]], 2.74, 3.6, 214, (k, q, _w, r) => {
  wanden(k, q, (len) => { pui(k, r, 0, len, -1, 3, 0, 1.4, 0x33393b); k.box('plain', len / 2, 3, 0.1, len + 0.3, 0.6, 0.5, WIT, 0.1); }); k.cap('snow', q, 3.5);
});

// ---- Het witte gebouw aan het stationsplein: verspringende hoge ramen boven een glazen plint met leisteen ----
const PLEIN: XZ[] = [[1597.99, 1314.95], [1631.46, 1272.01], [1563.97, 1233.45], [1514.52, 1249.88], [1582.62, 1302.97]];
/** Hoogte van de dakrand per hoekpunt, uit AHN: aan het plein loopt hij schuin af. */
const RAND = [23.5, 23.5, 23.4, 23.4, 23.5];
const stationsplein = gebouw('kantoor-stationsplein', 'Kantoor aan het stationsplein', '22187021', PLEIN, 2.09, 23.5, 2013, (k, q, w, r) => {
  const Y = 6.6, lagen = 5, fh = (22.4 - Y) / lagen;
  wanden(k, q, (len, i) => {
    const a = w[i], b = w[(i + 1) % 5], entree = Math.abs(a[0] - b[0]) > 20 && Math.abs(a[1] - b[1]) > 38 && Math.max(a[0], b[0]) > 1625, H0 = RAND[i], H1 = RAND[(i + 1) % 5], n = Math.round(len / 1.8), cw = len / n;
    k.quad('plain', [0, Y, 0], [len, Y, 0], [len, H1, 0], [0, H0, 0], 0xeef0ef);
    for (let j = 0; j < lagen; j++) for (let c = 0; c < n; c++) {
      if (r() < 0.12) continue; const x = c * cw + 0.25 + r() * 0.35, y = Y + j * fh + 0.55, b2 = 0.72 + r() * 0.32, h = fh - 0.95; k.quad(r() < 0.34 ? 'window-lit' : 'glass', [x, y, 0.02], [x + b2, y, 0.02], [x + b2, y + h, 0.02], [x, y + h, 0.02]);
      k.quad('plain', [x - 0.12, y, 0.03], [x, y, 0.03], [x, y + h, 0.03], [x - 0.12, y + h, 0.03], 0xb9bfc0); k.quad('plain', [x, y + h, 0.03], [x + b2, y + h, 0.03], [x + b2, y + h + 0.1, 0.03], [x, y + h + 0.1, 0.03], 0xa9b0b1);
    }
    for (let j = 1; j <= lagen; j++) k.box('plain', len / 2, Y + j * fh, 0.01, len, 0.05, 0.04, 0xcfd4d4); k.box('plain', len / 2, Y - 0.25, -0.1, len, 0.25, 0.35, 0xdfe2e1);
    if (entree) pui(k, r, 0, len, -4, Y - 0.25, -0.7, 2, 0x3a4245); else { pui(k, r, 0, len, 1.6, Y - 0.25, -0.5, 2.4, 0x3a4245, 0.12, 0x5a6063); k.box('stone', len / 2, -4, -0.25, len, 5.6, 0.5, 0x4d5256, 0.06); }
  });
  const dak = inzet(q, 0.4); k.cap('snow', dak, 22.6); const c = midden(PLEIN); wanden(k, dak, (len) => k.quad('plain', [len, 22.6, 0], [0, 22.6, 0], [0, 23.4, 0], [len, 23.4, 0], 0xc9cdcd));
  for (const [x, z, b, d] of [[1573, 1268, 15, 12], [1604, 1295, 14, 7]]) k.at(x - c[0], 22.6, z - c[1], -0.66, () => k.box('metal', 0, 0, 0, b, 2.4, d, 0x83898b, 0.15));
  for (let i = 0; i < 6; i++) k.at(1580 + i * 4.2 - c[0], 22.6, 1262 + i * 3.3 - c[1], -0.66 + Math.PI / 2, () => k.box('glass', 0, 0, 0, 14, 0.9, 1.4));
});
export const kantoren: Landmark[] = [diep70, europatoren, tussen, elmpt, elmptLaag, stationsplein];
