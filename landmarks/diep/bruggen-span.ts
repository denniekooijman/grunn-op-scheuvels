// Turns a bridge description into a Landmark: decks, girders, abutments, wing walls, railings, colliders, walkable decks.
import type { P2, P3, MatName } from './kit';
import { Kit } from './kit';
import type { Landmark } from './types';
import { SNOW, STONE, beam, boom, dist, dolphins, hexa, lerp, mix, inGap, openRail, pieces, strip, wing, type Collider, type RailLook, type WallLook, type Wing } from './bruggen-kit';

export interface Span {
  kind: 'steel' | 'slab' | 'arch';
  under: number;               // lowest point, NAP
  under1?: number;             // steel: underside at the far end (deep at the pivot, slender at the tip)
  crown?: number;              // arch: underside in the middle
  girders?: number;
  color: number; edge?: number; edgeDepth?: number; lip?: number;
}

export interface Bridge {
  id: string; name: string; bridge: string; replaces?: string[];
  /** Left and right end of every support line, from bank to bank. The left ends form one side of the bridge. */
  lines: [P2, P2][];
  deck: number;
  spans: Span[];
  walk?: number;               // width of the pavements
  rail: RailLook;
  wall: WallLook;
  stone?: number;
  wings?: Wing[]; wingRail?: RailLook;
  corner?: { w: number; up: number; mat: MatName; color: number; cap?: 'flat' | 'point' } | null;
  pier?: { t: number; mat: MatName; color: number };
  posts?: P2[][];
  booms?: [number, number, number][];
  low?: number;                // lowest point if it is not in `spans`
  railGap?: boolean;           // the caller draws the railings
  extra?(k: Kit, col: Collider[]): void;
  extraColliders?: Collider[];
  ramp?: { outer: P2[]; y: number }[];
}

export interface Clearance { id: string; name: string; undersideY: number; clearance: number; low: boolean }
const BACK = 1.2; // how far the deck runs on over land

export function buildBridge(b: Bridge, clearances: Clearance[]): Landmark {
  const n = b.lines.length, D = b.deck, walk = b.walk ?? 1.8;
  const all = b.lines.flat(), c: P2 = [all.reduce((s, p) => s + p[0], 0) / all.length, all.reduce((s, p) => s + p[1], 0) / all.length];
  // The first and last lines moved onto the land, so the deck reaches the quay.
  const ext = (i: number, j: number, d: number): [P2, P2] => {
    const [l, r] = b.lines[i], [L, R] = b.lines[j], m = mix(l, r, 0.5), o = mix(L, R, 0.5), q = dist(m, o);
    const v: P2 = [((m[0] - o[0]) / q) * d, ((m[1] - o[1]) / q) * d];
    return [[l[0] + v[0], l[1] + v[1]], [r[0] + v[0], r[1] + v[1]]];
  };
  const lines = b.lines.slice();
  lines[0] = ext(0, 1, BACK); lines[n - 1] = ext(n - 1, n - 2, BACK);

  const colliders: Collider[] = [], walkable: NonNullable<Landmark['walkable']> = [];
  for (let i = 0; i + 1 < n; i++) {
    const [l0, r0] = lines[i], [l1, r1] = lines[i + 1], f0 = walk / dist(l0, r0), f1 = walk / dist(l1, r1);
    const cut = (a: number, c0: number, y: number) => walkable.push({ outer: [mix(l0, r0, a ? 1 - f0 : 0), mix(l0, r0, c0 ? 1 : f0), mix(l1, r1, c0 ? 1 : f1), mix(l1, r1, a ? 1 - f1 : 0)], y });
    if (walk > 0) {
      cut(0, 0, D + 0.1); cut(1, 1, D + 0.1);
      walkable.push({ outer: [mix(l0, r0, f0), mix(l0, r0, 1 - f0), mix(l1, r1, 1 - f1), mix(l1, r1, f1)], y: D });
    } else walkable.push({ outer: [l0, r0, r1, l1], y: D });
    for (const [p, q] of [[l0, l1], [r0, r1]]) 
      for (const s of pieces(p, q)) if (s.top === undefined) colliders.push({ outer: strip(mix(p, q, s.f0), mix(p, q, s.f1), 0.12), y0: D - 0.2, y1: D + 1.15 });
  }
  if (b.ramp) walkable.push(...b.ramp);
  // Everything that also makes colliders is run once here with a throw-away kit, so both always agree.
  const parts = (k: Kit, col: Collider[]) => {
    for (const w of b.wings ?? []) {
      const i = nearestSide(b.lines, w.p[0]);
      const a = b.lines[0][i], z = b.lines[n - 1][i], o = b.lines[0][1 - i];
      const m = mix(a, z, 0.5), w0 = dist(a, o);
      wing(k, w, [m[0] + ((a[0] - o[0]) / w0) * 9, m[1] + ((a[1] - o[1]) / w0) * 9], b.wall, b.wingRail ?? b.rail, col);
    }
    for (const p of b.posts ?? []) dolphins(k, p, col);
    abutments(k, b, ext, col);
    b.extra?.(k, col);
  };
  parts(new Kit(5), colliders);
  if (b.extraColliders) colliders.push(...b.extraColliders);

  const undersideY = b.low ?? Math.min(...b.spans.flatMap((s) => [s.under, s.under1 ?? s.under]));
  const clearance = Math.round((undersideY - 0.53) * 100) / 100;
  clearances.push({ id: b.id, name: b.name, undersideY, clearance, low: clearance < 2 });
  return {
    id: b.id, name: b.name, replaces: b.replaces ?? [], position: [c[0], 0, c[1]], rotationY: 0, bridge: b.bridge, colliders, walkable,
    build() {
      const k = new Kit(5);
      k.at(-c[0], 0, -c[1], 0, () => {
        b.spans.forEach((s, i) => span(k, b, s, lines[i], lines[i + 1], i === 0 ? BACK - 0.35 : 0, i === n - 2 ? BACK - 0.35 : 0, walk));
        parts(k, []);
        if (!b.railGap)
          for (const e of [0, 1] as const)
            openRail(k, lines.map((l) => { const p = mix(l[e], l[1 - e], 0.1 / dist(l[0], l[1])); return [p[0], D + 0.1, p[1]] as P3; }), b.rail);
        for (const [x, z, ry] of b.booms ?? []) if (!inGap([x, z], 0.4)) boom(k, [x, z], D, ry);
      });
      return k.build(b.id);
    },
  };
}

function nearestSide(lines: [P2, P2][], p: [number, number, number]): 0 | 1 {
  let best = Infinity, side: 0 | 1 = 0;
  for (const l of [lines[0], lines[lines.length - 1]])
    for (const e of [0, 1] as const) { const d = Math.hypot(l[e][0] - p[0], l[e][1] - p[2 - 1]); if (d < best) { best = d; side = e; } }
  return side;
}

/** Solid abutments with a stone bearing shelf, corner piers, and the piers standing in the water. */
function abutments(k: Kit, b: Bridge, ext: (i: number, j: number, d: number) => [P2, P2], col: Collider[]): void {
  const n = b.lines.length, st = b.stone ?? STONE, wm = b.wall.mat ?? 'brick';
  for (const [i, j, s] of [[0, 1, b.spans[0]], [n - 1, n - 2, b.spans[n - 2]]] as const) {
    const [f0, f1] = ext(i, j, -0.16), [m0, m1] = ext(i, j, 0.4), [b0, b1] = ext(i, j, BACK), [g0, g1] = ext(i, j, -0.22);
    const top = i === 0 ? s.under : s.under1 ?? s.under;
    hexa(k, wm, b.wall.color, [f0, f1, b1, b0], -0.3, top - 0.28, 'tb2');
    hexa(k, 'plain', st, [g0, g1, b1, b0], top - 0.28, top, '2');
    hexa(k, 'plain', b.wall.plinth ?? 0x8d877c, [g0, g1, f1, f0], -0.3, 0.92, 'b2');
    hexa(k, wm, b.wall.color, [m0, m1, b1, b0], top, b.deck - 0.24, 'tb2');
    // Ramps run down beside a bridge, not over it. Where one starts right at a corner, both ends of that side
    // move a metre inwards, across the width: the wall stays where it is and the walker keeps elbow room next to it.
    const free = (p: P2, q: P2, at: P2): P2 => (inGap(at, 0.1) ? mix(p, q, 1 / dist(p, q)) : p);
    col.push({ outer: [free(f0, f1, b0), free(f1, f0, b1), free(b1, b0, b1), free(b0, b1, b0)], y0: -0.5, y1: b.deck - 0.15 });
    const q = b.corner;
    if (q)
      for (const [a, o] of [[b.lines[i][0], b.lines[i][1]], [b.lines[i][1], b.lines[i][0]]] as const) {
        // Corner pier just outside the deck edge.
        const p = mix(a, o, -(q.w / 2 - 0.12) / dist(a, o)), ry = Math.atan2(-(o[1] - a[1]), o[0] - a[0]), t = b.deck + q.up;
        if (inGap(p, 0.2)) continue; // a ramp starts here
        k.at(p[0], 0, p[1], ry, () => {
          k.box(q.mat, q.color, 0, -0.3, 0, q.w, t + 0.3, q.w, 'tb');
          k.box('plain', st, 0, t, 0, q.w + 0.14, 0.18, q.w + 0.14);
          if (q.cap === 'point') k.at(0, t + 0.18, 0, Math.PI / 4, () => { k.lathe('plain', st, [[(q.w + 0.1) / 1.42, 0], [0.12, 0.3], [0, 0.3]], 4); k.lathe('snow', SNOW, [[q.w / 2.2, 0.08], [0.16, 0.36], [0, 0.4]], 4); });
          else k.snow(0, t + 0.18, 0, q.w + 0.1, q.w + 0.1, 0.11);
        });
        col.push({ outer: strip([p[0] - (q.w / 2) * Math.cos(ry), p[1] + (q.w / 2) * Math.sin(ry)], [p[0] + (q.w / 2) * Math.cos(ry), p[1] - (q.w / 2) * Math.sin(ry)], q.w / 2), y0: -0.5, y1: t });
      }
  }
  if (b.pier)
    for (let i = 1; i < n - 1; i++) {
      const [l, r] = b.lines[i], t = b.pier.t / 2, top = Math.min(b.spans[i - 1].under1 ?? b.spans[i - 1].under, b.spans[i].under);
      beam(k, b.pier.mat, b.pier.color, l, r, -t, t, -0.3, top - 0.3, 'tb');
      beam(k, 'plain', st, l, r, -t - 0.07, t + 0.07, top - 0.3, top);
      beam(k, b.pier.mat, b.pier.color, l, r, -0.22, 0.22, top, b.deck - 0.24, 'tb');
      beam(k, 'plain', b.wall.plinth ?? 0x8d877c, l, r, -t - 0.08, t + 0.08, -0.3, 0.9, 'b');
      col.push({ outer: strip(l, r, t + 0.08), y0: -0.5, y1: b.deck - 0.3 });
    }
}

/** One closed deck between two support lines. `s0`/`s1`: how far the girders stay away from the ends (they rest on the shelf). */
function span(k: Kit, b: Bridge, s: Span, a: [P2, P2], z: [P2, P2], s0: number, s1: number, walk: number): void {
  const D = b.deck, W0 = dist(a[0], a[1]), W1 = dist(z[0], z[1]), L = dist(mix(a[0], a[1], 0.5), mix(z[0], z[1], 0.5));
  const P = (u: number, t: number): P2 => mix(mix(a[0], a[1], t), mix(z[0], z[1], t), u);
  const strip4 = (t0: number, t1: number, u0 = 0, u1 = 1): P2[] => [P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1)];
  const g0 = s0 / L, g1 = 1 - s1 / L, edge = s.edge ?? s.color, y1 = s.under1 ?? s.under;
  if (s.kind === 'arch') {
    // Vault: the soffit follows a flat curve, side walls and underside in one closed piece.
    const N = 14, y = (i: number) => lerp(s.under, s.crown ?? s.under, 1 - (2 * i / N - 1) ** 2), at = (i: number) => lerp(g0 * 0.6, 1 - (1 - g1) * 0.6, i / N);
    for (let i = 0; i < N; i++) {
      hexa(k, 'plain', s.color, strip4(0, 1, at(i), at(i + 1)), [y(i), y(i + 1), y(i + 1), y(i)], D - 0.02, 't13');
      // Raised ring along the edge of the vault on both faces.
      for (const e of [0, 1]) hexa(k, 'plain', edge, strip4(e ? 1 : -0.012, e ? 1.012 : 0, at(i), at(i + 1)), [y(i), y(i + 1), y(i + 1), y(i)], [y(i) + 0.32, y(i + 1) + 0.32, y(i + 1) + 0.32, y(i) + 0.32], '13');
    }
    for (const u of [[0, at(0)], [at(N), 1]]) hexa(k, 'plain', s.color, strip4(0, 1, u[0], u[1]), D - 0.5, D - 0.02, 't');
  } else if (s.kind === 'slab') {
    hexa(k, 'plain', s.color, strip4(0, 1), D - 0.26, D - 0.02, 't');
    const m = s.girders ?? 6, w = 0.5; // concrete T-beams, the outer two form the visible edge
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1), c = t * (1 - w / W0) + w / W0 / 2, q = w / W0 / 2;
      hexa(k, 'plain', i % (m - 1) ? s.color : edge, strip4(c - q, c + q, g0, g1), [s.under, y1, y1, s.under], D - 0.26, 't');
    }
    for (const u of [0.33, 0.67]) hexa(k, 'plain', s.color, strip4(0.03, 0.97, u - 0.15 / L, u + 0.15 / L), Math.max(s.under, y1) + 0.12, D - 0.26, 't');
  } else {
    hexa(k, 'plain', s.color, strip4(0, 1), D - 0.24, D - 0.02, 't');
    const m = s.girders ?? 5, y4 = (d: number) => [s.under + d, y1 + d, y1 + d, s.under + d];
    for (let i = 0; i < m; i++) {
      const t = lerp(0.09, 0.91, i / (m - 1)), w = 0.055 / W0, f = 0.18 / W0;
      hexa(k, 'plain', s.color, strip4(t - w, t + w, g0, g1), y4(0.05), D - 0.24, 'tb');
      hexa(k, 'plain', s.color, strip4(t - f, t + f, g0, g1), y4(0), y4(0.06));
    }
    const cr = Math.max(2, Math.round(L / 1.9));
    for (let i = 1; i < cr; i++) {
      const u = lerp(g0, g1, i / cr), w = 0.06 / L, y = D - 0.24 - Math.min(0.34, (D - 0.24 - lerp(s.under, y1, u)) * 0.6);
      hexa(k, 'plain', s.color, strip4(0.02, 0.98, u - w, u + w), y, D - 0.24, 't');
    }
  }
  if (s.kind !== 'arch') {
    // Edge beam: the face you see from the ice, with stiffeners, and icicles below.
    const ed = Math.min(s.edgeDepth ?? 0.6, D - Math.max(s.under, y1)), w = 0.14;
    for (const e of [0, 1]) {
      const p = P(g0, e), q = P(g1, e), o = P(g0, 1 - e), sg = Math.sign(-(q[1] - p[1]) * (o[0] - p[0]) + (q[0] - p[0]) * (o[1] - p[1]));
      if (s.kind === 'steel') {
        beam(k, 'plain', edge, p, q, Math.min(0, sg * w), Math.max(0, sg * w), D - ed, D - 0.24, 't');
        const m = Math.max(2, Math.round(dist(p, q) / 1.3));
        for (let i = 0; i <= m; i++) {
          const c = mix(p, q, lerp(0.01, 0.99, i / m)), d = mix(p, q, lerp(0.01, 0.99, i / m) + 0.05 / dist(p, q));
          beam(k, 'plain', edge, c, d, Math.min(0, -sg * 0.07), Math.max(0, -sg * 0.07), D - ed, D - 0.12, 't');
        }
        beam(k, 'plain', edge, p, q, Math.min(sg * w, -sg * 0.08), Math.max(sg * w, -sg * 0.08), D - ed - 0.04, D - ed);
      }
      for (let i = 0, m = Math.round(dist(p, q) * 1.6); i < m; i++) {
        const c = mix(p, q, k.rand()), h = 0.06 + k.rand() ** 2 * 0.26;
        const y = s.kind === 'steel' ? D - ed - 0.04 : lerp(s.under, y1, dist(p, c) / dist(p, q));
        k.at(c[0] + (o[0] - p[0]) * 0.003, y - h, c[1] + (o[1] - p[1]) * 0.003, 0, () => k.lathe('glass', 0xcfe4f2, [[0, 0], [0.026, h]], 4));
      }
    }
  }
  // Deck lip with snow, pavements, kerbs, and a road with two wheel tracks.
  const lip = s.lip ?? STONE, out = (t: number) => 0.1 / lerp(W0, W1, t);
  for (const [t0, t1] of [[-out(0.5), 0.2 / W0], [1 - 0.2 / W0, 1 + out(0.5)]]) hexa(k, 'plain', lip, strip4(t0, t1), D - 0.14, D + 0.1);
  const fw = walk / W0, y = D;
  const flat = (mat: MatName, color: number, t0: number, t1: number, h: number) => hexa(k, mat, color, strip4(t0, t1), h - 0.02, h, 'b0123');
  if (walk > 0) {
    for (const [t0, t1] of [[0, fw], [1 - fw, 1]]) hexa(k, 'snow', SNOW, strip4(t0, t1), D - 0.04, D + 0.11, 'b13');
    const r = 1 - 2 * fw, T = (f: number) => fw + r * f, cuts = [0, 0.12, 0.2, 0.32, 0.4, 0.6, 0.68, 0.8, 0.88, 1];
    for (let i = 0; i + 1 < cuts.length; i++) flat(i % 2 ? 'plain' : 'snow', i % 2 ? 0xa7adb2 : 0xe6ebf2, T(cuts[i]), T(cuts[i + 1]), y);
  } else {
    flat('snow', SNOW, 0, 0.24, y); flat('plain', 0x9a8f86, 0.24, 0.76, y); flat('snow', SNOW, 0.76, 1, y);
  }
}
