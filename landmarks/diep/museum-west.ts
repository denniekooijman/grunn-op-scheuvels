// West pavilion: battered brick base (De Lucchi) with the round aluminium drum (Starck) on it.
import { Kit } from './kit';
import type { P2, P3 } from './kit';
import { aluSkin, cap, collider, disc, edges, loft, mosaicSkin, onIsland, rect, reskin, SNOW } from './museum-lib';

const TOP = 4.9, ICE = 0.5, OUT = 1.2, ROOF = 9.05, RIM = 9.5, R = 14.6, CU = -43.6, CV = -2.1;
const U0 = -59.7, V0 = -18.2, U1 = -27.5, V1 = 13.9;
/** The landing on the ice side: its height, the middle of its door, and the two white stairs that run from there to the terrace. */
const LAND = 1.35, DOOR = -2.1, WIDE = 1.35, STAIRS = [[-1, -14.4], [1, 10.2]] as const;
const batter = (y: number) => (OUT * (TOP - y)) / (TOP - ICE);
/** Middle of a stair at fraction f of the climb: it starts at the foot of the batter and ends against the terrace edge. */
const onStair = (d: number, end: number, f: number): P3 => { const a = DOOR + d * 1.4; return [U0 - 0.75 - batter(LAND) * (1 - f), LAND + (TOP - LAND) * f, a + d * Math.abs(end - a) * f]; };
const grow = (d: number): P2[] => rect(U0 - d, V0 - d, U1 + d, V1 + d);

function draw() {
  const k = new Kit(41);
  // Stone foot of the wall and the battered brickwork. The brick is a double layer of one height so courses stay level.
  const foot = 1.05, slope = batter;
  loft(k, 'plain', 0xc9c0ab, grow(slope(foot) + 0.16), 0, grow(slope(foot) + 0.1), foot);
  loft(k, 'plain', 0xd8d0bd, grow(slope(foot) + 0.1), foot, grow(slope(foot)), foot + 0.02);
  loft(k, 'brick', 0x8d5a4c, grow(slope(foot)), foot, grow(0), TOP);
  edges(k, grow(slope(foot)), (l) => {
    const d = slope(foot), lean = Math.atan2(d, TOP - foot), h = Math.hypot(d, TOP - foot);
    k.at(0, foot, 0.012, 0, () => {
      // Anchor holes in staggered rows, and the dilatation joints.
      for (let row = 0; row < 5; row++)
        for (let x = 1.1 + (row % 2) * 0.8; x < l - 1.2; x += 1.6) {
          const y = 0.35 + row * 0.78;
          k.quad('plain', 0x2a1613, [x, y, 0], [x + 0.24, y, 0], [x + 0.24, y + 0.13, 0], [x, y + 0.13, 0]);
        }
      for (let i = 1; i < 5; i++) k.quad('plain', 0x4b211c, [(l * i) / 5, 0, 0], [(l * i) / 5 + 0.035, 0, 0], [(l * i) / 5 + 0.035, h, 0], [(l * i) / 5, h, 0]);
      // Joints between the foot stones.
      for (let x = 1.5; x < l; x += 1.5) k.quad('plain', 0x8d8676, [x, -0.5, 0.17], [x + 0.03, -0.5, 0.17], [x + 0.03, 0, 0.12], [x, 0, 0.12]);
    }, -lean);
  });
  // Terrace: snow with the brick border left open.
  cap(k, 'brick', 0x96604f, grow(0), TOP);
  loft(k, 'snow', SNOW, grow(-0.45), TOP, grow(-0.62), TOP + 0.08);
  cap(k, 'snow', SNOW, grow(-0.62), TOP + 0.08);

  // Drum: 64 bays of three aluminium sheets on a dark backing, a vase on each upper sheet.
  k.at(CU, 0, CV, 0, () => {
    const n = 64, rows = [TOP, 6.42, 7.94, RIM];
    k.lathe('plain', 0x4d5358, [[R - 0.03, TOP], [R - 0.03, RIM]], n);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, w = 2 * R * Math.tan(Math.PI / n) - 0.03;
      k.at(Math.sin(a) * R * Math.cos(Math.PI / n), 0, Math.cos(a) * R * Math.cos(Math.PI / n), a, () => {
        for (let r = 0; r < 3; r++) {
          const v = Math.round(196 + k.rand() * 14), col = (v << 16) | ((v + 3) << 8) | (v + 8);
          k.quad('tile', col, [-w / 2, rows[r] + 0.03, 0.02], [w / 2, rows[r] + 0.03, 0.02], [w / 2, rows[r + 1], 0.02], [-w / 2, rows[r + 1], 0.02]);
        }
        // Half a vase is enough: the back is against the sheet.
        k.at(0, 8.3, 0.02, 0, () => k.lathe('tile', 0xe6eaee, [[0.05, 0], [0.12, 0.02], [0.19, 0.42], [0.16, 0.5], [0.09, 0.55], [0.15, 0.68], [0.15, 0.72], [0, 0.72]], 5, -Math.PI / 2, Math.PI / 2));
      });
    }
    k.lathe('tile', 0xc3c9ce, [[R + 0.02, RIM - 0.02], [R + 0.06, RIM + 0.05], [R - 0.28, RIM + 0.05], [R - 0.3, ROOF]], n);
    k.lathe('snow', SNOW, [[R - 0.3, ROOF + 0.02], [R - 1.1, ROOF + 0.16], [1.4, ROOF + 0.42], [0, ROOF + 0.44]], 40);
    k.lathe('snow', SNOW, [[R + 0.03, RIM + 0.05], [R - 0.02, RIM + 0.11], [R - 0.24, RIM + 0.11], [R - 0.27, RIM + 0.05]], n);
    // The seams of the lead roof draw a six-pointed star.
    for (let i = 0; i < 6; i++) {
      const p = (a: number, r: number): P3 => [Math.sin(a) * r, ROOF + 0.44 - (r / R) * 0.24, Math.cos(a) * r], a = (i * Math.PI) / 3 + 0.12;
      k.bar('snow', 0xdde5f0, p(a, 13.4), p(a + Math.PI / 6, 7.9), 0.1); k.bar('snow', 0xdde5f0, p(a + Math.PI / 6, 7.9), p(a + Math.PI / 3, 13.4), 0.1);
    }
    // Winged figure on its copper cone.
    k.at(0, ROOF + 0.4, 0, 0, () => {
      k.lathe('plain', 0x9cc9bd, [[1.6, 0], [1.5, 0.1], [0.35, 0.75], [0.12, 0.9], [0.1, 2.2]], 6);
      k.lathe('tile', 0xe3e8ea, [[0.1, 2.1], [0.26, 2.5], [0.3, 2.9], [0.16, 3.4], [0.09, 3.6]], 8);
      k.lathe('plain', 0x8fc7bf, Array.from({ length: 6 }, (_, i): P2 => [0.3 * Math.sin((i * Math.PI) / 5), 3.85 - 0.3 * Math.cos((i * Math.PI) / 5)]), 8);
      for (const [s, c] of [[-1, 0xe0a92c], [1, 0xdfe5e8]] as const) {
        const w: P3[] = [[s * 0.18, 2.5, 0], [s * 0.75, 2.95, 0], [s * 1.35, 3.75, 0], [s * 0.45, 3.4, 0]];
        k.quad('plain', c, w[0], w[1], w[2], w[3]); k.quad('plain', c, w[3], w[2], w[1], w[0]);
      }
    });
  });

  // Curved mosaic screens between the stairs and the drum.
  const m = new Kit(1);
  const screen = (u: number, v: number, r: number, a0: number, a1: number) => {
    m.at(u, 0, v, 0, () => { m.lathe('plain', 0xffffff, [[r, TOP], [r, TOP + 1.15]], 10, a0, a1); m.lathe('plain', 0xffffff, [[r - 0.2, TOP + 1.15], [r - 0.2, TOP]], 10, a0, a1); });
    k.at(u, 0, v, 0, () => k.lathe('snow', SNOW, [[r + 0.02, TOP + 1.15], [r, TOP + 1.22], [r - 0.2, TOP + 1.22], [r - 0.22, TOP + 1.15]], 10, a0, a1));
  };
  screen(-58.6, 6.6, 4.6, 0.1, 1.5); screen(-58.6, -10.9, 4.6, Math.PI - 1.5, Math.PI - 0.1);

  // Sandstone lions on the canal corners.
  for (const v of [V0 + 1.9, V1 - 1.9]) k.at(U1 - 2.2, TOP, v, v < 0 ? 0.8 : 2.3, () => {
    k.box('plain', 0xb7ad97, 0, 0, 0, 0.8, 0.85, 0.8, 'b');
    k.box('plain', 0xa99c7e, 0, 0.85, -0.05, 0.42, 0.35, 0.62, 'b');
    k.at(0, 1.15, -0.02, 0, () => k.lathe('plain', 0xa2946f, [[0.24, 0], [0.27, 0.25], [0.2, 0.5], [0.29, 0.62], [0.27, 0.85], [0.12, 1], [0, 1.02]], 14));
    k.box('plain', 0xc7bda4, 0.05, 0.95, 0.3, 0.36, 0.5, 0.08);
    k.at(0, 2.1, -0.02, 0, () => k.lathe('snow', SNOW, [[0.18, 0], [0.15, 0.05], [0, 0.08]], 12));
  });

  // West side: landing on the ice line, footbridge to the bank and two white stairs in a V.
  const door = DOOR, white = 0xe2e4e0;
  k.box('plain', white, -62.6, 0.2, door, 4.4, LAND - 0.2, 2.8, 'b');
  k.snow(-62.6, LAND, door, 4.3, 2.7, 0.05);
  k.at(U0 - 1.0, 0, door, -Math.PI / 2, () => {
    k.box('plain', 0x9a9c98, 0, LAND, 0, 1.9, 2.3, 0.3, 'bs');
    k.box('plain', 0x23262a, 0, LAND, 0.17, 1.4, 2.05, 0.06, 'bs');
  });
  for (const [d, end] of STAIRS) {
    const l = Math.abs(end - door - d * 1.4), n = 20, w = WIDE;
    const at = (f: number) => onStair(d, end, f);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at((i + 0.5) / n);
      k.box('plain', 0xcfd2cf, x, y - 0.05, z, w, 0.1, l / n, 'b'); k.box('snow', SNOW, x, y + 0.05, z, w * 0.9, 0.035, (l / n) * 0.85, 'b');
    }
    for (const s of [-1, 1]) {
      const side = (p: P3, h: number): P3 => [p[0] + s * (w / 2 + 0.04), p[1] + h, p[2]];
      k.bar('plain', white, side(at(0), -0.05), side(at(1), -0.05), 0.09, 0.42);
      k.railing([side(at(0), 0.1), side(at(1), 0.1)], { color: 0xc3cad0, step: 1.3, rails: 3 });
    }
    for (const f of [0.35, 0.72]) { const [x, y, z] = at(f); k.box('plain', white, x - 0.4, 0.2, z, 0.16, y - 0.4, 0.16, 'tb'); }
  }
  // Footbridge along the pavilion to the north-west bank, a floating pontoon height above the ice.
  const g0: P2 = [-63.6, door - 1.4], g1: P2 = [-62.8, -25.6];
  const mid = (f: number): P2 => [g0[0] + (g1[0] - g0[0]) * f, g0[1] + (g1[1] - g0[1]) * f];
  k.bar('plain', 0x7d858c, [g0[0], LAND - 0.14, g0[1]], [g1[0], LAND - 0.14, g1[1]], 1.9, 0.26);
  k.bar('snow', SNOW, [g0[0], LAND + 0.02, g0[1]], [g1[0], LAND + 0.02, g1[1]], 1.7, 0.05);
  for (const s of [-0.9, 0.9]) k.railing([[g0[0] + s, LAND, g0[1]], [g1[0] + s, LAND, g1[1]]], { color: 0xc3cad0, step: 1.9 });
  // The gangway up onto the bank.
  const top: P3 = [g1[0], LAND + 1.3, g1[1] - 4.5];
  k.bar('plain', 0x7d858c, [g1[0], LAND - 0.14, g1[1]], [top[0], top[1] - 0.14, top[2]], 1.9, 0.26);
  k.bar('snow', SNOW, [g1[0], LAND + 0.02, g1[1]], [top[0], top[1] + 0.02, top[2]], 1.7, 0.05);
  for (const s of [-0.9, 0.9]) k.railing([[g1[0] + s, LAND, g1[1]], [top[0] + s, top[1], top[2]]], { color: 0xc3cad0, step: 1.5 });
  for (const f of [0.25, 0.5, 0.75]) { const [u, v] = mid(f); for (const s of [-0.7, 0.7]) k.box('plain', 0x555d63, u + s, 0.2, v, 0.18, 0.95, 0.18, 'tb'); }

  const g = k.build('museum-west');
  for (const c of m.build('museum-west-scherm').children) { c.name = 'museum-west-mozaiek'; g.add(c); }
  return reskin(g, { tile: aluSkin(), mozaiek: mosaicSkin() });
}

// The stairs as strips you walk on, with the space underneath closed, and a small platform where each reaches the terrace.
const floor = (r: P2[], y: number) => ({ outer: collider(r, 0, 0).outer, y });
const climb = STAIRS.flatMap(([d, end]) => Array.from({ length: 20 }, (_, i) => {
  const [u, y, v] = onStair(d, end, (i + 0.5) / 20), half = Math.abs(onStair(d, end, 1)[2] - onStair(d, end, 0)[2]) / 40 + 0.02;
  return { r: rect(u - WIDE / 2, v - half, u + WIDE / 2, v + half), y: y + 0.07 };
}));
const tops = STAIRS.map(([d, end]) => floor(rect(-61.15, Math.min(end, end + d * 1.3) - 0.1, U0 + 0.3, Math.max(end, end + d * 1.3) + 0.1), TOP));
// The footbridge, and a short ramp from its end up onto the bank.
const gangway: P2[] = [[-64.6, -3.4], [-62.6, -3.4], [-61.8, -25.6], [-63.8, -25.6]];
const ashore = Array.from({ length: 10 }, (_, i) => floor(rect(-63.8, -25.6 - 0.45 * (i + 1), -61.8, -25.6 - 0.45 * i + 0.05), LAND + 0.13 * (i + 1)));
const landing = rect(-64.8, -3.5, U0, -0.7);

export const west = onIsland({
  id: 'museum-west', name: 'Groninger Museum, paviljoen West', replaces: ['0014100010910697'],
  colliders: [
    // At ice level the whole batter is in the way; higher up only the upright wall, so the stairs stay free.
    collider(grow(OUT + 0.05), 0, LAND - 0.05), collider(grow(0), LAND - 0.05, TOP - 0.45), collider(disc(CU, CV, R + 0.1, 32), TOP - 0.05, 10),
    // The landing and the footbridge lie too low to pass under.
    collider(landing, 0, LAND - 0.05), collider(gangway, 0, LAND - 0.05),
    ...climb.map((s) => collider(s.r, 0, s.y - 0.45)),
  ],
  jetties: [floor(landing, LAND), floor(gangway, LAND)],
  // Whoever jumps onto the batter stands on it, instead of sinking through it to the ice.
  walkable: [floor(grow(OUT + 0.05), LAND - 0.05), ...climb.map((s) => floor(s.r, s.y)), ...tops, floor(grow(0), TOP), ...ashore],
  gaps: [floor(rect(-65.2, -32, -60.8, -23.5), 0).outer],
}, [CU, CV], draw);
