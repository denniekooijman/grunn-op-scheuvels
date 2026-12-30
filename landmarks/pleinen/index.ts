// Grote Markt, Vismarkt en bekende kroegen. De gevels hangen als schil voor de 3DBAG-panden, dus er wordt niets verborgen.
import * as THREE from 'three';
import { Builder, rng, V } from './kit';
import { facade } from './facade';
import * as D from './decor';
import * as G from './gevels';
import * as O from './oost';
import * as Z from './zuid';
import { grond } from './grond';

export interface Landmark {
  id: string; name: string; replaces: string[]; position: [number, number, number]; rotationY: number;
  build(ctx: { quality: 'low' | 'high' }): THREE.Object3D;
  colliders?: { outer: [number, number][]; y0: number; y1: number }[];
  /** Gevellijnen [x0, z0, x1, z1] die een gewoon huis helemaal bedekken: daar komen geen gewone winkelpuien voor. */
  covers?: [number, number, number, number][];
}
/** Afstand van de schil tot de BAG-gevel, zodat de 3DBAG-muur er altijd achter blijft. */
const OFFSET = 0.4;
/** Extra uitsprong waar de BAG-gevel een erker of verspringing heeft. */
const UIT: Record<string, number> = {"gm34": 0.07, "grandtheatre": 0.05, "dg39": 0.22, "gm41": 0.54, "gm42": 0.49, "gm43": 0.6, "gm44": 0.58, "gm9": 0.42, "gm9b": 0.42, "pint-top": 0.1, "gm19": 1.13, "vm18": 0.26, "vm34": 0.28, "vm54": 0.2, "vm52": 1.28, "vm35": 0.19, "vm29": 0.18, "vm21": 0.22, "pint-lang": 0.1, "mulder": 0.51};

function placeFacade(b: Builder, p: G.Placed, o: [number, number, number]): void {
  const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], L = Math.hypot(dx, dz), th = Math.atan2(-dz, dx), off = OFFSET + (UIT[p.spec.id] ?? 0);
  b.move(p.a[0] + Math.sin(th) * off - o[0], p.g - o[1], p.a[1] + Math.cos(th) * off - o[2], th, () => { facade(b, { ...p.spec, width: L, depth: 0.3 + (UIT[p.spec.id] ?? 0) }); });
}
function row(id: string, name: string, list: G.Placed[]): Landmark {
  const n = list.length, position: [number, number, number] = [
    list.reduce((s, p) => s + (p.a[0] + p.b[0]) / 2, 0) / n, list.reduce((s, p) => s + p.g, 0) / n, list.reduce((s, p) => s + (p.a[1] + p.b[1]) / 2, 0) / n];
  return {
    id, name, replaces: [], position, rotationY: 0, colliders: [],
    covers: list.map((p) => [...p.a, ...p.b]),
    build({ quality }) { const b = new Builder(); for (const p of list) placeFacade(b, p, position); return b.finish(id, quality); },
  };
}

/** Panden met een eigen tekening per gevelvlak in plaats van de standaardgevel. */
function faces(id: string, name: string, list: O.Face[], blok?: typeof O.hotelBlok): Landmark {
  const n = list.length, position: [number, number, number] = [
    list.reduce((s, p) => s + (p.a[0] + p.b[0]) / 2, 0) / n, list.reduce((s, p) => s + p.g, 0) / n, list.reduce((s, p) => s + (p.a[1] + p.b[1]) / 2, 0) / n];
  return {
    id, name, replaces: blok ? [blok.pand] : [], position, rotationY: 0, covers: list.map((p) => [...p.a, ...p.b]),
    colliders: blok ? [{ outer: blok.voet, y0: blok.g - 1, y1: blok.g + blok.hoogte }] : [],
    build({ quality }) {
      const b = new Builder();
      for (const p of list) {
        const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1];
        b.move(p.a[0] - position[0], p.g - position[1], p.a[1] - position[2], Math.atan2(-dz, dx), () => p.draw(b, Math.hypot(dx, dz)));
      }
      if (blok) b.move(0, blok.g - position[1], 0, 0, () => blok.draw(b, [position[0], position[2]]));
      return b.finish(id, quality);
    },
  };
}

type Item = { x: number; z: number; r: number; w: number; d: number; h: number; draw: (b: Builder) => void };
function box(i: Item): { outer: [number, number][]; y0: number; y1: number } {
  const c = Math.cos(i.r), s = Math.sin(i.r), y = grond(i.x, i.z);
  return { outer: ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, e]) => { const u = a * i.w / 2, v = e * i.d / 2; return [i.x + u * c + v * s, i.z - u * s + v * c] as [number, number]; }), y0: y - 0.5, y1: y + i.h };
}
function square(id: string, name: string, centre: [number, number], items: Item[], extra?: (b: Builder, y: (x: number, z: number) => number, o: [number, number, number]) => void): Landmark {
  const position: [number, number, number] = [centre[0], grond(...centre), centre[1]];
  return {
    id, name, replaces: [], position, rotationY: 0, colliders: items.filter((i) => i.w > 0).map(box),
    build({ quality }) {
      const b = new Builder();
      for (const i of items) b.move(i.x - position[0], grond(i.x, i.z) - position[1], i.z - position[2], i.r, () => i.draw(b));
      extra?.(b, (x, z) => grond(x, z) - position[1], position);
      return b.finish(id, quality);
    },
  };
}
const it = (x: number, z: number, r: number, w: number, d: number, h: number, draw: (b: Builder) => void): Item => ({ x, z, r, w, d, h, draw });

// ---------- Grote Markt: kerstboom met kramen eromheen, fietsen, lantaarns ----------
const TREE: [number, number] = [373, -198];
const STALLS = ['Glühwein', 'Oliebollen', 'Poffertjes', 'Eierballen', 'Groninger koek', 'Chocolademelk', 'Mosterdsoep', 'Kerstwerk', 'Droge worst', 'Stroopwafels'];
const groteMarktItems: Item[] = [it(TREE[0], TREE[1], 0, 3, 3, 15, (b) => D.christmasTree(b, 0, 0, 15, 5))];
STALLS.forEach((n, i) => {
  const a = (i + (i >= 5 ? 1.5 : 0.5)) / 12 * Math.PI * 2 + 0.35, x = TREE[0] + Math.cos(a) * 15, z = TREE[1] + Math.sin(a) * 13;
  groteMarktItems.push(it(x, z, Math.atan2(TREE[0] - x, TREE[1] - z), 3.2, 2.4, 3.2, (b) => D.stall(b, n, [0x7e2a20, 0x2c4a38, 0x6b4a2c][i % 3], i + 3)));
});
for (const [x, z] of [[366, -190], [381, -205], [366, -206]] as const) groteMarktItems.push(it(x, z, 0, 0.8, 0.8, 1, (b) => D.brazier(b)));
for (const [x, z, r] of [[350, -183, 0.4], [352, -213, 0.4], [394, -188, 1.1], [338, -219, 0.35]] as const) groteMarktItems.push(it(x, z, r, 2, 0.5, 0.6, (b) => D.bench(b)));
groteMarktItems.push(it(330, -229.5, 0.33, 6, 1.9, 1.1, (b) => D.bikeRow(b, 10, 4)), it(345, -231, 0.33, 6, 1.9, 1.1, (b) => D.bikeRow(b, 10, 9)));
for (const [x, z, s] of [[340, -200, 1], [398, -178, 2], [356, -226, 3]] as const) groteMarktItems.push(it(x, z, 0, 0, 0, 0, (b) => D.snowHeap(b, 1.5, 0.6, s)));

// ---------- terras van De Drie Gezusters ----------
const terras: Item[] = [];
{ // evenwijdig aan de gevels 36 t/m 39
  const p: [number, number] = [402, -153.5], d: [number, number] = [-0.963, 0.27], n: [number, number] = [-0.27, -0.963];
  for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) {
    if (i === 4) continue; // looppad naar de deur
    const x = p[0] + d[0] * i * 3.4 + n[0] * k * 3.6, z = p[1] + d[1] * i * 3.4 + n[1] * k * 3.6;
    terras.push(it(x, z, i * 0.7 + k, 0.8, 0.8, 1, (b) => D.table(b, i * 3 + k)));
    if ((i + k) % 2 === 0) terras.push(it(x + d[0] * 1.6, z + d[1] * 1.6, -0.28, 0.4, 0.4, 2.8, (b) => D.parasol(b, 0x1f3a2c, k === 0)));
  }
}
const terrasLights = (b: Builder, y: (x: number, z: number) => number, o: [number, number, number]) => {
  const poles: [number, number][] = [[401, -160.5], [392, -158], [383, -155.5], [374, -153]], wall: [number, number][] = [[398, -145.6], [390, -144.9], [380.5, -144.4], [371, -142]];
  const at = (q: [number, number], h: number) => V(q[0] - o[0], y(q[0], q[1]) + h, q[1] - o[2]);
  poles.forEach((q, i) => {
    b.rod('trim', at(q, 0), at(q, 4.2), 0.05, 0x20262a, 6); b.lights(at(q, 4.1), at(wall[i], 4.9), 0.55, 0.55, D.WARM, 0.05);
    if (i) { b.lights(at(poles[i - 1], 4.1), at(q, 4.1), 0.5, 0.55, D.WARM, 0.05); b.lights(at(poles[i - 1], 4.1), at(wall[i], 4.9), 0.6, 0.6, D.WARM, 0.05); }
  });
};

// ---------- terrassen van Grand Theatre, Werkman en Hooghoudt ----------
const zuidTerras: Item[] = [];
// trapgat van Bronco, zodat je er niet doorheen loopt
zuidTerras.push(it(394.1, -146.3, 0.3, 2.4, 1.2, 1, () => {}));
{
  const tafels = (x: number, z: number, r: number, n: number) => { for (let i = 0; i < n; i++) zuidTerras.push(it(x + (i - (n - 1) / 2) * 1.5 * Math.cos(r), z - (i - (n - 1) / 2) * 1.5 * Math.sin(r), i, 0.8, 0.8, 1, (b) => D.table(b, i + 11))); };
  const scherm = (x: number, z: number, r: number, naam: string, kleur?: number) => zuidTerras.push(it(x, z, r, 0.3, 0.3, 3, (b) => Z.zonnescherm(b, naam, kleur)));
  // Grand Theatre: twee parasols voor de gevel
  for (const x of [421.5, 409.5]) { scherm(x, -150.4, Math.PI - 0.07, 'GRAND THEATRE'); tafels(x, -150.2, Math.PI - 0.07, 2); }
  // Werkman en Hooghoudt, met de zitmuur aan de pleinkant
  const r = Math.atan2(-7.6, -15.3) , zuidwest = (x: number, z: number, naam: string) => { scherm(x, z, r, naam); tafels(x, z, r, 3); };
  zuidwest(347.6, -136.3, 'WERKMAN');
  zuidwest(340.4, -132.4, 'HOOGHOUDT');
  for (const [x, z] of [[346.3, -139.7], [338.6, -135.7]] as const) zuidTerras.push(it(x, z, r, 5, 0.9, 0.85, (b) => Z.zitmuur(b, 5)));
}

// ---------- Vismarkt: twee rijen marktkramen, fietsen en lantaarns ----------
const vismarktItems: Item[] = [], straat: Item[] = [], bomen: Item[] = [];
{
  const p: [number, number] = [124, -2], d: [number, number] = [0.875, -0.485], n: [number, number] = [0.485, 0.875], rot = Math.atan2(-d[1], d[0]), r = rng(77);
  const at = (s: number, t: number): [number, number] => [p[0] + d[0] * s + n[0] * t, p[1] + d[1] * s + n[1] * t];
  const cols: [number, number][] = [[0x2f6b3c, 0xf2eee2], [0xa3271f, 0xf2eee2], [0x24507a, 0xf2eee2], [0xd08a24, 0xf2eee2]];
  for (let i = 0; i < 13; i++) for (const side of [-1, 1]) {
    if (i === 4 || i === 9) continue; // doorsteek
    const [x, z] = at(i * 6.2, side * 5.2 + (r() - 0.5) * 0.3), c = cols[Math.floor(r() * 4)];
    vismarktItems.push(it(x, z, rot + (side < 0 ? 0 : Math.PI), 4.2, 2.6, 3.1, (b) => D.marketStall(b, c[0], c[1], i * 2 + (side > 0 ? 1 : 0))));
  }
  for (let i = 0; i < 6; i++) { const [x, z] = at(i * 14 + 3, i % 2 ? -12.5 : 12.5); straat.push(it(x, z, rot, 5, 1.9, 1.1, (b) => D.bikeRow(b, 9, i + 20))); }
  for (let i = 0; i < 4; i++) { const [x, z] = at(i * 20 + 10, i % 2 ? 12 : -12); straat.push(it(x, z, rot, 2, 0.5, 0.6, (b) => D.bench(b))); const [u, v] = at(i * 20 + 1, i % 2 ? -12 : 12); straat.push(it(u, v, 0, 0, 0, 0, (b) => D.snowHeap(b, 1.2, 0.5, i + 9))); }
  const [bx, bz] = at(83, 0); vismarktItems.push(it(bx, bz, 0, 0.8, 0.8, 1, (b) => D.brazier(b)));
  // de echte bomen uit het bomenregister van de gemeente: x, z en hoogte
  const register: [number, number, number][] = [[98.84, -9.14, 13.5], [106.88, -12.88, 13.5], [115.55, -16.53, 13.5], [123.22, -20.45, 13.5], [135.42, -26.7, 13.5], [143.48, -30.49, 13.5], [152.88, -35.24, 13.5], [160.81, -39.53, 13.5], [168.11, -43.36, 13.5], [175.6, -47.28, 13.5], [184.63, -52.21, 13.5], [193.12, -56.95, 13.5], [200.69, -61.15, 13.5], [209.58, -66.63, 13.5], [216.39, -70.62, 10.5], [225.24, -39.48, 13.5],
    [120.97, 25.85, 10.5], [140.8, 14.84, 10.5], [147.92, 10.65, 16.5], [162.75, 2.47, 16.5], [201.8, -23.92, 10.5]];
  register.forEach(([x, z, h], i) => bomen.push(it(x, z, i, h * 0.045, h * 0.045, 3, (b) => D.bareTree(b, h * 0.9, i + 40))));
  const [tx, tz] = at(92, 0); vismarktItems.push(it(tx, tz, 0, 2, 2, 8, (b) => D.christmasTree(b, 0, 0, 8, 12)));
}

export const landmarks: Landmark[] = [
  row('drie-gezusters', 'De Drie Gezusters', G.drieGezusters),
  row('der-witz', 'Café Der Witz', G.derWitz),
  row('grote-markt-zuid-1', 'Grote Markt, Grand Theatre', G.zuidwand),
  row('grote-markt-zuid-2', 'Grote Markt, zuidzijde', G.zuidwandWest),
  row('grote-markt-zuid-3', 'Grote Markt, zuidwesthoek', G.zuidwandGuldenstraat),
  faces('snack-hoek', 'Snack Hoek', Z.snackHoek),
  faces('werkman', 'Werkman', Z.werkman),
  faces('sostrene-grene', 'Søstrene Grene', Z.grene),
  row('grote-markt-noord', 'Grote Markt, noordzijde', G.noordwand),
  faces('vindicat', 'Mutua Fides', O.vindicat),
  faces('market-hotel', 'The Market Hotel', O.marketHotel, O.hotelBlok),
  faces('merckt', 'Merckt', O.mercktGevels),
  row('vismarkt-zuid-1', 'Vismarkt, zuidzijde', G.vismarktZuid.slice(0, 8)),
  row('vismarkt-zuid-2', 'Vismarkt, zuidzijde', G.vismarktZuid.slice(8, 17)),
  row('vismarkt-zuid-3', 'Vismarkt, zuidwesthoek', G.vismarktZuid.slice(17)),
  row('huize-maas', 'Huize Maas', G.huizeMaas),
  row('vismarkt-noord-1', 'Vismarkt, noordzijde', G.vismarktNoord.slice(0, 7)),
  row('vismarkt-noord-2', 'Vismarkt, noordzijde', G.vismarktNoord.slice(7)),
  row('pintelier', 'De Pintelier', G.pintelier),
  row('wolthoorn', 'Café Wolthoorn & Co', G.wolthoorn),
  row('mulder', 'Café Mulder', G.mulder),
  row('huis-de-beurs', 'Huis de Beurs', G.huisDeBeurs),
  row('concerthuis', 'Het Concerthuis', G.poelestraat),
  square('grote-markt', 'Grote Markt', TREE, groteMarktItems),
  square('terras-drie-gezusters', 'Terras van De Drie Gezusters', [388, -153], terras, terrasLights),
  square('terras-grote-markt-zuid', 'Terrassen aan de zuidkant', [375, -145], zuidTerras),
  square('vismarkt', 'Vismarkt', [165, -21], vismarktItems),
  square('vismarkt-straat', 'Vismarkt, fietsen en banken', [165, -21], straat),
  square('vismarkt-bomen', 'Bomen op de Vismarkt', [165, -21], bomen),
];
