// Gold tower with the entrance, and the pink (north) and mint-green (south) wings by Mendini.
import { Kit } from './kit';
import type { Opening, P2, P3 } from './kit';
import { AXIS, boxWalls, cap, collider, goldSkin, mirror, mosaicSkin, onIsland, panelSkin, rect, reskin, SNOW } from './museum-lib';

const DECK = 4.5, TU0 = 6.6, TV0 = -7.4, TU1 = 26.7, TV1 = 3.4, TT = 32.1;

/** One wing, drawn for the south side; `f` mirrors it to the north. */
function wing(k: Kit, north: boolean): void {
  const color = north ? 0xe9bfb4 : 0xc4e0c0, trim = north ? 0xb98d86 : 0x5fa389, base = DECK - 0.3;
  const V = (v: number) => (north ? mirror(v) : v);
  const box = (u0: number, a: number, u1: number, b: number): [number, number, number, number] => [u0, Math.min(V(a), V(b)), u1, Math.max(V(a), V(b))];
  // Openings are given from the canal corner; on the mirrored wing the wall runs the other way.
  const turn = (l: number, o: Opening[]) => (north ? o.map((q) => ({ ...q, x: l - q.x - q.w })) : o);
  const near = 8.6, far = 21.2;
  const high = 12.8, front = 10.1, east = 10.3, l = far - near;
  const small = (x: number, y: number, w: number, lit: boolean): Opening => ({ x, y, w, h: 0.95, cols: 1, rows: 1, fill: lit ? 'lit' : 'dark', frame: 0xdfe6e2, sill: null, depth: 0.12 });
  // Main block, with the strip of small windows above the front wing.
  boxWalls(k, 'brick', color, box(10.2, near, 22.2, far), base, high, {
    w: turn(l, [0.8, 2.5, 4.2, 5.9, 7.6, 9.3, 11].map((x, i) => small(x, 10.55, 0.95, i % 3 !== 1))),
    [north ? 'n' : 's']: turn(12, [
      small(6.9, 10.4, 1.0, true),
      ...[2.1, 5.6, 8.9].map((x): Opening => ({ x, y: 4.85, w: 2, h: 3.4, cols: 2, rows: 3, fill: 'lit', frame: 0xe4ebe6, sill: 0xbfcdc8, depth: 0.22 })),
    ]),
    skip: north ? 's' : 'n',
  });
  // Neck to the tower.
  boxWalls(k, 'brick', color, box(9.9, 3.4, 22, near), base, high, { skip: north ? 'n' : 's' });
  // Front wing behind the canopy: high glazing, a rounded bay and doors.
  boxWalls(k, 'brick', color, box(6.4, near, 10.2, far), base, front, {
    w: turn(l, [
      { x: 1, y: DECK, w: 1.5, h: 3.1, cols: 1, rows: 2, fill: 'lit', frame: 0xdfe6e2, sill: null },
      { x: 3.1, y: DECK, w: 1.7, h: 2.5, fill: 'door', color: 0xd9ded9, frame: 0x9fb0a8, sill: null },
      { x: 5.6, y: DECK, w: 1.5, h: 3.1, cols: 1, rows: 2, fill: 'lit', frame: 0xdfe6e2, sill: null },
      { x: 9.6, y: DECK, w: 1.5, h: 3.1, cols: 1, rows: 2, fill: 'lit', frame: 0xdfe6e2, sill: null },
    ]),
    skip: 'e',
  });
  k.at(6.5, 0, V(near + 8.35), -Math.PI / 2, () => k.lathe('plain', north ? 0xeac4b8 : 0xb2dcae, [[1.05, DECK], [1.05, 8.2]], 8, -Math.PI / 2, Math.PI / 2));
  // Lower east strip along the water.
  boxWalls(k, 'brick', color, box(22.2, near, 25.5, far), base, east, { skip: 'w' });
  const roof = (r: [number, number, number, number], y: number) => {
    cap(k, 'snow', SNOW, rect(r[0] + 0.3, r[1] + 0.3, r[2] - 0.3, r[3] - 0.3), y - 0.1);
    // Parapet: a flat coping with snow on it.
    const [a, b, c, d] = r;
    for (const [u, v, w, h] of [[(a + c) / 2, b + 0.15, c - a, 0.3], [(a + c) / 2, d - 0.15, c - a, 0.3], [a + 0.15, (b + d) / 2, 0.3, d - b - 0.6], [c - 0.15, (b + d) / 2, 0.3, d - b - 0.6]]) {
      k.box('plain', trim, u, y - 0.2, v, w + 0.08, 0.26, h + 0.08, 'b'); k.snow(u, y + 0.06, v, w, h, 0.07);
    }
  };
  roof(box(10.2, near, 22.2, far), high); roof(box(9.9, 3.4, 22, near), high);
  roof(box(6.4, near, 10.2, far), front); roof(box(22.2, near, 25.5, far), east);
  // Canopy: a white segment that bulges out over the terrace.
  const c0 = V(near - 0.2), c1 = V(far - 0.2), n = 10, y0 = 8.2, y1 = 9.15;
  const arc: P2[] = Array.from({ length: n + 1 }, (_, i): P2 => [5.9 - 2.1 * Math.sin((Math.PI * i) / n), c0 + ((c1 - c0) * i) / n]);
  k.prism('plain', 0xe6e7ee, [...arc, [6.4, c1], [6.4, c0]], y0, y1);
  cap(k, 'snow', SNOW, [...arc.map(([u, v]): P2 => [u + 0.2, v]), [6.4, c1], [6.4, c0]], y1 + 0.09);
  for (let i = 1; i < n; i++) k.box('plain', 0xa9adb8, arc[i][0] - 0.012, y0, arc[i][1], 0.03, y1 - y0, 0.04, 'tb');
  for (const i of [2, 4, 6, 8]) k.cylinder('plain', 0xe9ebf0, arc[i][0] + 0.6, DECK, arc[i][1], 0.13, y0 - DECK, 8);
  // Exhibition poster beside the doors, own artwork.
  k.at(6.36, 0, V(near + 11.3), -Math.PI / 2, () => {
    k.box('plain', 0xf0c93a, 0, 5, 0.02, 1.1, 2.4, 0.06, 's');
    k.box('plain', 0xc9417a, -0.15, 5.2, 0.06, 0.6, 0.9, 0.03, 's'); k.box('plain', 0x3b57a8, 0.2, 5.9, 0.06, 0.5, 0.7, 0.03, 's'); k.box('plain', 0x1d1b22, 0, 6.85, 0.06, 0.9, 0.3, 0.03, 's');
  });
}

function draw() {
  const k = new Kit(42), m = new Kit(1);
  wing(k, true); wing(k, false);

  // Tower. The west wall is open where the portal goes in.
  const gold = 0xf2c431, pw = 3.2, ph = 6.1, mid = AXIS - TV0;
  const hole = (d: number): Opening => ({ x: mid - pw / 2, y: DECK, w: pw, h: ph, fill: 'none', sill: null, depth: d });
  boxWalls(k, 'tile', gold, [TU0, TV0, TU1, TV1], DECK - 0.3, TT, { w: [hole(1.6)], e: [{ x: TV1 - AXIS - 1.3, y: DECK, w: 2.6, h: 3.2, cols: 2, rows: 2, fill: 'lit', frame: 0x3a3f49, sill: null, depth: 0.4 }] });
  k.at(TU0, 0, AXIS, -Math.PI / 2, () => {
    // Mosaic frame around the entrance, slightly in front of the gold.
    m.at(TU0, 0, AXIS, -Math.PI / 2, () => {
      const w = 5.1, h = 7.4, t = 0.16;
      m.at(0, 0, t, 0, () => m.wall('plain', 0xffffff, [[-w / 2, DECK], [w / 2, DECK], [w / 2, DECK + h], [-w / 2, DECK + h]], [{ x: -pw / 2, y: DECK, w: pw, h: ph, fill: 'none', sill: null, depth: 0.5 }]));
      for (const s of [-1, 1]) m.at((s * w) / 2, 0, s > 0 ? t : 0, (s * Math.PI) / 2, () => m.wall('plain', 0xe4e4ea, [[0, DECK], [t, DECK], [t, DECK + h], [0, DECK + h]]));
      m.quad('plain', 0xffffff, [-w / 2, DECK + h, t], [w / 2, DECK + h, t], [w / 2, DECK + h, 0], [-w / 2, DECK + h, 0]);
    });
    k.snow(0, DECK + 7.4, 0.1, 5.1, 0.2, 0.08);
    // Glazed back wall, dark red doors, and the wedge-shaped grey box above them.
    k.at(-pw / 2, 0, -1.55, 0, () => k.wall('plain', 0x33262a, [[0, DECK], [pw, DECK], [pw, DECK + ph], [0, DECK + ph]], [
      { x: 0.15, y: DECK + 0.02, w: 0.62, h: 2.4, cols: 1, rows: 2, fill: 'lit', frame: 0x5d1f1f, sill: null, depth: 0.06 },
      { x: 0.85, y: DECK + 0.02, w: 1.5, h: 2.4, cols: 2, rows: 1, fill: 'lit', frame: 0x5d1f1f, sill: null, depth: 0.06 },
      { x: 2.43, y: DECK + 0.02, w: 0.62, h: 2.4, cols: 1, rows: 2, fill: 'lit', frame: 0x5d1f1f, sill: null, depth: 0.06 },
      { x: 0.15, y: DECK + 5.1, w: pw - 0.3, h: 0.9, cols: 4, rows: 1, fill: 'lit', frame: 0x5b6068, sill: null, depth: 0.06 },
    ]));
    k.prism('plain', 0xa8abc0, [[-1.5, -1.5], [1.5, -1.5], [1.5, 0.1], [0, 0.85], [-1.5, 0.1]], DECK + 2.6, DECK + 5);
    k.box('metal', 0x5d1f1f, 0, DECK + 2.42, -0.4, 3.1, 0.12, 1.4);
  });
  // Roof with the cooling plant, blue spikes, small aerials and the flag.
  k.at((TU0 + TU1) / 2, 0, (TV0 + TV1) / 2, 0, () => {
    const w = TU1 - TU0, d = TV1 - TV0, t = 0.35;
    for (const [u, v, a, b] of [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, d - 2 * t], [-w / 2 + t / 2, 0, t, d - 2 * t]]) {
      k.box('plain', 0xc9a02c, u, TT - 1.1, v, a, 1.1, b, 'b'); k.snow(u, TT, v, a - 0.05, b - 0.05, 0.07);
    }
    cap(k, 'snow', SNOW, rect(-w / 2 + t, -d / 2 + t, w / 2 - t, d / 2 - t), TT - 1.05);
    for (const v of [-1.6, 1.4]) { k.box('plain', 0xaab1b5, 0.5, TT - 1.05, v, 7.4, 1.3, 2.4, 'b'); k.snow(0.5, TT + 0.25, v, 7.3, 2.3, 0.14); }
    k.box('plain', 0x9aa2a6, -5.6, TT - 1.05, 0, 2.2, 1.1, 3, 'b'); k.snow(-5.6, TT + 0.05, 0, 2.1, 2.9, 0.12);
    for (const u of [-1, 1]) for (const v of [-1, 1]) k.at(u * (w / 2 - 0.35), TT, v * (d / 2 - 0.35), Math.PI / 4, () => k.lathe('metal', 0x2743b8, [[0.3, 0], [0.24, 0.5], [0.02, 3.7]], 4));
    for (const [u, v, h] of [[-3, -4.7, 2], [3.4, 4.7, 1.6], [6.5, 4.6, 1.3]]) k.cylinder('metal', 0xc9ced3, u, TT, v, 0.04, h, 5);
    const fv = -1.2, fu = -w / 2 - 0.12, fy = TT + 5;
    k.cylinder('metal', 0xdfe3e6, fu, TT - 2.6, fv, 0.05, 7.7, 6);
    // Green and white flag of the city, waving.
    const p = (i: number, h: number): P3 => [fu + Math.sin(i * 1.3) * 0.16, fy - h - i * 0.05, fv - 0.05 - i * 0.42];
    for (let i = 0; i < 5; i++) for (const [a, b, c] of [[0, 0.45, 0xf3f5f1], [0.45, 0.9, 0x3f9a4e], [0.9, 1.35, 0xf3f5f1]]) {
      k.quad('plain', c, p(i, b), p(i + 1, b), p(i + 1, a), p(i, a)); k.quad('plain', c, p(i, a), p(i + 1, a), p(i + 1, b), p(i, b));
    }
  });
  const g = k.build('museum-goudtoren');
  for (const o of m.build('m').children) { o.name = 'museum-goudtoren-mozaiek'; g.add(o); }
  return reskin(g, { brick: panelSkin(), tile: goldTowerSkin(), mozaiek: mosaicSkin() });
}

let towerGold: ReturnType<typeof goldSkin> | undefined;
function goldTowerSkin() {
  if (!towerGold) {
    towerGold = goldSkin().clone();
    towerGold.roughness = 0.36;
    towerGold.metalness = 0.48;
    towerGold.name = 'museum-goud-toren';
  }
  return towerGold;
}

const wings = (f: (v: number) => number) => [rect(6.4, f(8.6), 10.2, f(21.2)), rect(10.2, f(8.6), 25.5, f(21.2)), rect(9.9, f(3.4), 22, f(8.6))];
export const toren = onIsland({
  id: 'museum-goudtoren', name: 'Groninger Museum', replaces: ['0014100010910697'],
  colliders: [// Open at the portal, so you can walk up to the doors.
    collider([[TU0, TV0], [TU1, TV0], [TU1, TV1], [TU0, TV1], [TU0, AXIS + 1.6], [TU0 + 1.6, AXIS + 1.6], [TU0 + 1.6, AXIS - 1.6], [TU0, AXIS - 1.6]], DECK - 0.1, TT), ...[...wings((v) => v), ...wings(mirror)].map((r) => collider(r, DECK - 0.1, 12.8))],
}, [16, AXIS], draw);
