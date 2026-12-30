// Turns the map data (data/out, see docs/ARCHITECTURE.md) into one compact file set the game loads:
// public/world/world.json (collision data), public/world/parts.json (the list of parts) and the geometry in parts:
// base.bin (ground heights, ice and bridges, always needed) and part-*.bin (what stands in one square of the map).
// Usage: node tools/bake.mjs [input folder]
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { pack } from './pack.mjs';
import { fileURLToPath } from 'node:url';
import earcut from 'earcut';
import { inset, rect, intersect, difference, union, polygonsOf, signedArea, inRing, inPoly, polyIndex } from './geo.mjs';
import { readGlb } from './glb.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const input = path.resolve(process.argv[2] ?? path.join(here, '../../data/out'));
const output = path.join(here, '../public/world');
const read = (name, fallback) => {
  const f = path.join(input, name + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback;
};
const buildings = read('buildings', []), waterData = read('water', []);
const manifest = read('manifest') ?? (waterData.length ? guessManifest() : null);
if (!manifest) { console.error(`Geen kaartdata in ${input}`); process.exit(1); }

/** Until the manifest arrives: a box around everything there is. */
function guessManifest() {
  const pts = [...waterData, ...buildings].flatMap((p) => p.outer), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), min = (a) => a.reduce((x, y) => Math.min(x, y)), max = (a) => a.reduce((x, y) => Math.max(x, y));
  return { bounds: { minX: min(xs) - 60, minZ: min(zs) - 60, maxX: max(xs) + 60, maxZ: max(zs) + 60 }, iceY: 0.53 };
}
const { bounds, iceY } = manifest;
const TILE = 200, G = 4; // tile size for culling, ground grid size
const warnings = [];

// ---------------------------------------------------------------- terrain
const nx = Math.floor((bounds.maxX - bounds.minX) / G) + 1;
const nz = Math.floor((bounds.maxZ - bounds.minZ) / G) + 1;
const X0 = bounds.minX, Z0 = bounds.minZ, X1 = X0 + (nx - 1) * G, Z1 = Z0 + (nz - 1) * G;
const heights = new Int16Array(nx * nz), t = read('terrain');
{
  if (t) {
    const raw = fs.readFileSync(path.join(input, 'terrain.bin'));
    const src = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    const at = (i, j) => src[Math.min(t.nz - 1, Math.max(0, j)) * t.nx + Math.min(t.nx - 1, Math.max(0, i))];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const u = (X0 + i * G - t.x0) / t.cell, v = (Z0 + j * G - t.z0) / t.cell;
      const a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b;
      heights[j * nx + i] = Math.round((at(a, b) * (1 - fu) + at(a + 1, b) * fu) * (1 - fv) + (at(a, b + 1) * (1 - fu) + at(a + 1, b + 1) * fu) * fv);
    }
  } else {
    // No height map yet: spread the ground level of the buildings and bridge ends over the map.
    const pts = buildings.filter((b) => Number.isFinite(b.ground)).map((b) => [b.outer[0][0], b.outer[0][1], b.ground, 1]);
    for (const b of read('bridges', [])) for (const e of [0, 1]) pts.push([...b.axis[e], b.endsY?.[e] ?? b.deckY, 12]);
    const C = 5, cx = Math.ceil(nx / C) + 1, cz = Math.ceil(nz / C) + 1, coarse = new Float32Array(cx * cz);
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) {
      const x = X0 + i * C * G, z = Z0 + j * C * G; let sum = 0, w = 0;
      for (const p of pts) { const d2 = (p[0] - x) ** 2 + (p[1] - z) ** 2 + 60, k = p[3] / (d2 * d2); sum += p[2] * k; w += k; }
      coarse[j * cx + i] = w ? sum / w : iceY + 2;
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = Math.floor(i / C), b = Math.floor(j / C), u = i / C - a, v = j / C - b, k = b * cx + a;
      heights[j * nx + i] = Math.round(100 * ((coarse[k] * (1 - u) + coarse[k + 1] * u) * (1 - v) + (coarse[k + cx] * (1 - u) + coarse[k + cx + 1] * u) * v));
    }
  }
  // The quay always stands clear of the ice, also where the height data has a hole.
  // Only where the map says so (`low`: the paths down to the underpass at Europapark station) may the ground lie below the ice.
  const min = Math.round((iceY + 0.7) * 100), low = polyIndex((t?.low ?? []).map((outer) => ({ outer, holes: [] })));
  for (let i = 0; i < heights.length; i++) if (heights[i] < min && !low(X0 + (i % nx) * G, Z0 + Math.floor(i / nx) * G)) heights[i] = min;
}
// Under houses the height map is a guess, and next to them that leaves a hump or a pit of a metre in some streets. There the ground follows its surroundings.
{
  const was = heights.slice(), wetAt = polyIndex(waterData.map((w) => ({ outer: w.outer, holes: w.holes ?? [] }))), at = (i, j) => was[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  const lines = read('streets', []).filter((s) => s.kind !== 'water').flatMap((s) => s.line.slice(1).map((q, i) => [...s.line[i], ...q])), NEAR = 10, done = new Set(); let count = 0;
  for (const [ax, az, bx, bz] of lines)
    for (let j = Math.max(0, Math.floor((Math.min(az, bz) - NEAR - Z0) / G)); j <= Math.min(nz - 1, (Math.max(az, bz) + NEAR - Z0) / G); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - NEAR - X0) / G)); i <= Math.min(nx - 1, (Math.max(ax, bx) + NEAR - X0) / G); i++) {
      const x = X0 + i * G, z = Z0 + j * G, l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
      if (done.has(j * nx + i) || Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) > NEAR) continue; done.add(j * nx + i);
      const around = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) around.push(at(i + a, j + b));
      const mid = around.sort((p, q) => p - q)[24], off = at(i, j) - mid; if (Math.abs(off) < 50) continue;
      // Quays and the slopes down to the water really are steep.
      let quay = false; for (let a = -4; a <= 4 && !quay; a++) for (let b = -4; b <= 4 && !quay; b++) quay = wetAt(x + a * G, z + b * G);
      if (quay) continue; heights[j * nx + i] = Math.round(mid + Math.sign(off) * 25); count++;
    }
  console.log(`bulten en kuilen in de straat gladgemaakt: ${count} punten`);
}
/** Deck heights at both ends: the deck slopes down to the street by at most 6%. */
const deckEnds = (b, len) => (b.endsY ?? [b.deckY, b.deckY]).map((y) => Math.max(b.deckY - 0.06 * len, Math.min(b.deckY + 0.06 * len, y)));
const landmarks = await loadLandmarks();
// The height grid runs down to the water next to every bank, so without this the street would end up to 2 m below the deck.
// In front of each bridge the street rises evenly to the deck you actually walk on; next to it the ground falls off again within a few metres.
{
  const REACH = 16, SIDE = 6, UNDER = 6, raised = Float64Array.from(heights);
  for (const b of read('bridges', [])) {
    const [a, e] = b.axis, l = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l];
    const U = (p) => [(p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], (p[1] - a[1]) * u[0] - (p[0] - a[0]) * u[1]], P = (t, v) => [a[0] + u[0] * t - u[1] * v, a[1] + u[1] * t + u[0] * v];
    const along = b.outer.map((p) => U(p)[0]), ends = deckEnds(b, Math.max(...along) - Math.min(...along));
    // A landmark brings its own deck, often shorter and at another height than the one on the map.
    const own = landmarks.filter((m) => m.bridge && (m.bridge === b.name || m.bridge === String(b.id))).flatMap((m) => m.walkable ?? []), parts = own.length ? own : [{ outer: b.outer }];
    const inside = parts.map((p) => polyIndex([{ outer: p.outer, holes: [] }])), pts = parts.flatMap((p) => p.outer), at = pts.map(U), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const t0 = Math.min(...at.map((p) => p[0])), t1 = Math.max(...at.map((p) => p[0]));
    // The width at each end, because a deck can be narrower on one side of the water.
    const wide = [-1, 1].map((dir) => { const v = parts.map((p) => p.outer.map(U)).filter((r) => r.some((p) => (dir < 0 ? p[0] < t0 + 4 : p[0] > t1 - 4))).flat().map((p) => p[1]); return [Math.min(...v) + 0.3, Math.max(...v) - 0.3]; });
    // The deck may stop short of its longest corner, where it is already higher; the same slope as deckYAt.
    const zone = Math.min((t1 - t0) * 0.45, Math.max(4, Math.max(...ends.map((y) => Math.abs(y - b.deckY))) / 0.08));
    const slope = (t) => { const s = Math.min(1, (t - t0) / zone), e = Math.min(1, (t1 - t) / zone); return s < 1 ? ends[0] + (b.deckY - ends[0]) * s : ends[1] + (b.deckY - ends[1]) * e; };
    /** Where the deck stops on a line along the bridge, and how high it is there. */
    const stop = (v, dir) => {
      for (let t = dir < 0 ? t0 : t1; dir < 0 ? t < t1 : t > t0; t -= dir * 0.1) { const k = inside.findIndex((f) => f(...P(t, v))); if (k >= 0) return { t, y: parts[k].y ?? slope(t) }; }
      return null;
    };
    const R = REACH + SIDE + 2;
    for (let j = Math.max(0, Math.floor((Math.min(...zs) - R - Z0) / G)); j <= Math.min(nz - 1, (Math.max(...zs) + R - Z0) / G); j++) for (let i = Math.max(0, Math.floor((Math.min(...xs) - R - X0) / G)); i <= Math.min(nx - 1, (Math.max(...xs) + R - X0) / G); i++) {
      const [t, v] = U([X0 + i * G, Z0 + j * G]);
      for (const dir of [-1, 1]) {
        const [v0, v1] = wide[dir < 0 ? 0 : 1], w = Math.min(v1, Math.max(v0, v)), side = Math.max(0, Math.abs(v - w) - 2) / SIDE; if (side >= 1) continue;
        const s = stop(w, dir), out = s ? (t - s.t) * dir : Infinity; if (out > REACH || out < -UNDER) continue;
        // The first grid cell in front of the deck stays level, or the street would already drop away at the edge.
        // Under the deck the ground stays just below it: the height grid is coarse, so those points still count for the street in front.
        const k = Math.max(0, out - G) / (REACH - G), far = groundAt(...P(s.t + dir * REACH, w)), want = (s.y - 0.05) * (1 - k) + far * k, f = 1 - side * side * (3 - 2 * side), n = j * nx + i;
        raised[n] = Math.max(raised[n], heights[n] + Math.max(0, want * 100 - heights[n]) * f);
      }
    }
  }
  raised.forEach((h, i) => { heights[i] = Math.round(h); });
}
// The height model took some stairs for ground: a landmark can ask for flat ground there.
for (const { level } of landmarks) if (level) {
  const inside = polyIndex([{ outer: level.outer, holes: [] }]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (inside(X0 + i * G, Z0 + j * G)) heights[j * nx + i] = Math.min(heights[j * nx + i], Math.round(level.y * 100));
}
function groundAt(x, z) {
  const u = Math.min(nx - 1.0001, Math.max(0, (x - X0) / G)), v = Math.min(nz - 1.0001, Math.max(0, (z - Z0) / G));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i;
  const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + nx], h11 = heights[k + nx + 1];
  return (a + b <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b)) / 100;
}

/** The ceiling of a passage for the collisions. The 3D model rounds its floors off: where a tall person only just fits, everybody fits. */
const headroom = (p) => { const street = Math.max(...p.outer.map(([x, z]) => groundAt(x, z))); return p.y - street > 1.5 ? Math.max(p.y, street + 1.9) : p.y; };

// ---------------------------------------------------------------- mesh collector
const layers = new Map();
function bucket(layer, x, z) {
  const size = layer === 'wall' || layer === 'roof' ? TILE / 2 : TILE; // houses are the heaviest, so cull them finer
  const tile = `${Math.floor(x / size)}_${Math.floor(z / size)}`, key = layer + '|' + tile;
  let m = layers.get(key);
  if (!m) layers.set(key, m = { layer, tile, pos: [], nor: [], uv: [], col: [], seed: [], top: [], width: [], idx: [], weld: new Map(), ranges: [] });
  return m;
}
function vert(m, p, n, uv, extra) {
  m.pos.push(p[0], p[1], p[2]); m.nor.push(n[0], n[1], n[2]); m.uv.push(uv[0], uv[1]);
  if (extra) { m.col.push(...extra.col); m.seed.push(extra.seed); m.top.push(extra.top); m.width.push(extra.width); }
  return m.pos.length / 3 - 1;
}
function quad(m, a, b, c, d, n, ua, ub, uc, ud) {
  const i = vert(m, a, n, ua), j = vert(m, b, n, ub), k = vert(m, c, n, uc), l = vert(m, d, n, ud);
  // Wind the quad so that it faces along n.
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) m.idx.push(i, j, k, i, k, l); else m.idx.push(i, k, j, i, l, k);
}
function flatPoly(m, poly, y, up) {
  const flat = [], holes = [];
  for (const [r, ring] of [poly.outer, ...poly.holes].entries()) { if (r) holes.push(flat.length / 2); for (const p of ring) flat.push(p[0], p[1]); }
  const tri = earcut(flat, holes), base = m.pos.length / 3;
  for (let i = 0; i < flat.length; i += 2) vert(m, [flat[i], y, flat[i + 1]], [0, up ? 1 : -1, 0], [flat[i], flat[i + 1]]);
  pushFlat(m, tri, flat, up, (i) => base + i);
}
function pushFlat(m, tri, flat, up, map) {
  for (let t = 0; t < tri.length; t += 3) {
    let [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]];
    const s = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[b * 2 + 1] - flat[a * 2 + 1]) * (flat[c * 2] - flat[a * 2]);
    if (Math.abs(s) < 1e-7) continue;
    if ((s > 0) === up) [b, c] = [c, b]; // x,z is mirrored compared to x,y
    m.idx.push(map(a), map(b), map(c));
  }
}

// ---------------------------------------------------------------- tessellation on a grid
// Splits an area recursively so that every leaf follows the ground grid exactly.
function tessellate(paths, leaf, emitFull, emitPart) {
  let size = leaf; while (size < Math.max(X1 - X0, Z1 - Z0)) size *= 2;
  const walk = (paths, x, z, s) => {
    if (x >= X1 || z >= Z1) return;
    const clipped = paths === 'full' ? 'full' : intersect(paths, rect(x, z, x + s, z + s));
    if (clipped !== 'full') {
      if (!clipped.length) return;
      if (clipped.length === 1 && Math.abs(signedArea(clipped[0])) > s * s * 0.999999) return walk('full', x, z, s);
    }
    if (s <= leaf) return clipped === 'full' ? emitFull(x, z, s) : emitPart(clipped, x, z, s);
    const h = s / 2;
    walk(clipped, x, z, h); walk(clipped, x + h, z, h); walk(clipped, x, z + h, h); walk(clipped, x + h, z + h, h);
  };
  walk(paths, X0, Z0, size);
}
function drape(layer, paths, lift) {
  const add = (m, x, z) => {
    const key = Math.round(x * 100) + ',' + Math.round(z * 100);
    let i = m.weld.get(key);
    if (i === undefined) {
      const e = 2, dx = (groundAt(x + e, z) - groundAt(x - e, z)) / (2 * e), dz = (groundAt(x, z + e) - groundAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
      m.weld.set(key, i = vert(m, [x, groundAt(x, z) + lift, z], [-dx / l, 1 / l, -dz / l], [x, z]));
    }
    return i;
  };
  tessellate(paths, G, (x, z) => {
    const m = bucket(layer, x + 1, z + 1), a = add(m, x, z), b = add(m, x + G, z), c = add(m, x, z + G), d = add(m, x + G, z + G);
    m.idx.push(a, c, b, b, c, d);
  }, (part, x, z, s) => {
    const m = bucket(layer, x + 1, z + 1);
    for (const half of [[[[x, z], [x + s, z], [x, z + s]]], [[[x + s, z], [x + s, z + s], [x, z + s]]]])
      for (const poly of polygonsOf(intersect(part, half))) {
        const flat = [], holes = [];
        for (const [r, ring] of [poly.outer, ...poly.holes].entries()) { if (r) holes.push(flat.length / 2); for (const p of ring) flat.push(p[0], p[1]); }
        const ids = []; for (let i = 0; i < flat.length; i += 2) ids.push(add(m, flat[i], flat[i + 1]));
        pushFlat(m, earcut(flat, holes), flat, true, (i) => ids[i]);
      }
  });
}

// ---------------------------------------------------------------- ice, ground, roads
const box = rect(X0, Z0, X1, Z1);
const allRings = (list) => list.flatMap((p) => [p.outer, ...(p.holes ?? [])]);
const water = intersect(union(waterData.flatMap((w) => union([w.outer], w.holes ?? []))), box);
const surfaces = read('surfaces', []);
// Ice beyond the end of the skating area is only scenery. It overlaps a little, so no sliver of land stays in between.
const far = surfaces.filter((s) => s.kind === 'ice-far').flatMap((p) => union([p.outer], p.holes ?? []));
const wet = far.length ? intersect(union([...water, ...inset(far, -0.5)]), box) : water;
console.time('grond');
tessellate(wet, 32, (x, z, s) => flatPoly(bucket('ice', x + 1, z + 1), { outer: [[x, z], [x + s, z], [x + s, z + s], [x, z + s]], holes: [] }, iceY, true),
  (part, x, z) => { for (const p of polygonsOf(part)) flatPoly(bucket('ice', x + 1, z + 1), p, iceY, true); });
drape('snow', difference(box, wet), 0);
const pick = (kinds) => { const s = surfaces.filter((s) => kinds.includes(s.kind)); return s.length ? difference(union(s.flatMap((p) => union([p.outer], p.holes ?? []))), wet) : []; };
const road = pick(['road', 'cycle']);
const pave = pick(['pavement', 'square', 'quay']);
// Neighbouring map areas do not always meet exactly. Slits up to 30 cm are closed, and the pavement runs on a little under the road, so no line of snow shows between them.
const paved = pave.length || road.length ? difference(inset(inset(union([...pave, ...road]), -0.15), 0.15), wet) : [];
if (paved.length) drape('pave', road.length ? difference(paved, inset(road, 0.15)) : paved, 0.02);
if (road.length) drape('road', road, 0.03);
console.timeEnd('grond');

// ---------------------------------------------------------------- bridges
const inWater = polyIndex(polygonsOf(wet));
const LOW = 1.3; // below this nobody skates under, not even ducking
const decks = [];
/** Height of the deck at a point; deckYAt in src/world/collision.ts does the same. */
const deckYAt = (d, x, z) => {
  const t = (x - d.a[0]) * d.u[0] + (z - d.a[1]) * d.u[1], s = Math.min(1, Math.max(0, (t - d.t0) / d.zone)), e = Math.min(1, Math.max(0, (d.t1 - t) / d.zone));
  return s < 1 ? d.ends[0] + (d.y - d.ends[0]) * s : d.ends[1] + (d.y - d.ends[1]) * e;
};
for (const b of read('bridges', [])) {
  const outer = signedArea(b.outer) < 0 ? [...b.outer].reverse() : b.outer;
  const xs = outer.map((p) => p[0]), zs = outer.map((p) => p[1]);
  const deckY = b.deckY, under = Math.min(b.clearanceY ?? deckY - 0.6, deckY - 0.25);
  // The deck slopes down to the street at both ends.
  const [a, e] = b.axis, l = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l];
  const along = outer.map((p) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]), t0 = Math.min(...along), t1 = Math.max(...along), len = t1 - t0;
  const ends = deckEnds(b, len);
  decks.push({ u, a, t0, t1, ends, zone: Math.min(len * 0.45, Math.max(4, Math.max(...ends.map((y) => Math.abs(y - deckY))) / 0.08)), low: under - iceY < LOW, id: String(b.id), name: b.name ?? '', outer, holes: b.holes ?? [], y: deckY, under, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] });
}
const deckAt = (x, z) => decks.findIndex((d) => x >= d.bb[0] && x <= d.bb[2] && z >= d.bb[1] && z <= d.bb[3] && inPoly(x, z, d));
const rails = [], blocks = [];
for (const [k, d] of decks.entries()) {
  const m = { layer: 'bridge', tile: 'b' + k, deck: k, pos: [], nor: [], uv: [], col: [], seed: [], top: [], width: [], idx: [], ranges: [] };
  layers.set('bridge|' + k, m);
  flatPoly(m, d, d.under, false);
  const strips = Math.max(1, Math.ceil((d.t1 - d.t0) / 2)), at = (t, s) => [d.a[0] + d.u[0] * t - d.u[1] * s, d.a[1] + d.u[1] * t + d.u[0] * s];
  for (let i = 0; i < strips; i++) {
    const p = d.t0 + ((d.t1 - d.t0) * i) / strips - (i ? 0 : 1), q = d.t0 + ((d.t1 - d.t0) * (i + 1)) / strips + (i < strips - 1 ? 0 : 1);
    for (const part of polygonsOf(intersect(difference([d.outer], d.holes), [[at(p, -200), at(q, -200), at(q, 200), at(p, 200)]]))) {
      const from = m.pos.length; flatPoly(m, part, 0, true);
      for (let k = from; k < m.pos.length; k += 3) m.pos[k + 1] = deckYAt(d, m.pos[k], m.pos[k + 2]);
    }
  }
  const rm = { ...m, layer: 'rail', pos: [], nor: [], uv: [], col: [], seed: [], top: [], width: [], idx: [] };
  for (let i = 0; i < d.outer.length; i++) {
    const a = d.outer[i], b = d.outer[(i + 1) % d.outer.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.01) continue;
    const t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [t[1], 0, -t[0]];
    // The railing stands only where the deck is over the ice, so the street stays open.
    const steps = Math.max(1, Math.ceil(len / 1.5));
    for (let s = 0; s < steps; s++) {
      const p = [a[0] + t[0] * len * s / steps, a[1] + t[1] * len * s / steps], q = [a[0] + t[0] * len * (s + 1) / steps, a[1] + t[1] * len * (s + 1) / steps];
      const yp = deckYAt(d, ...p), yq = deckYAt(d, ...q), y = (yp + yq) / 2, sp = (len * s) / steps, sq = (len * (s + 1)) / steps;
      quad(m, [p[0], d.under, p[1]], [q[0], d.under, q[1]], [q[0], yq + 0.02, q[1]], [p[0], yp + 0.02, p[1]], n, [sp, d.under], [sq, d.under], [sq, yq], [sp, yp]);
      const mx = (p[0] + q[0]) / 2 + n[0] * 0.4, mz = (p[1] + q[1]) / 2 + n[2] * 0.4;
      if (!inWater(mx, mz) || deckAt(mx, mz) >= 0) continue;
      rails.push([p[0], p[1], q[0], q[1], y, k]);
      if (d.low) blocks.push([p[0], p[1], q[0], q[1], d.under]);
      const ins = [-n[0] * 0.15, -n[2] * 0.15];
      const P = [p[0] + ins[0], p[1] + ins[1]], Q = [q[0] + ins[0], q[1] + ins[1]];
      bar(rm, P, Q, y + 1.0, y + 1.08, 0.05); bar(rm, P, Q, y + 0.52, y + 0.56, 0.02);
      bar(rm, P, [P[0] + t[0] * 0.08, P[1] + t[1] * 0.08], y, y + 1.0, 0.04);
    }
  }
  if (rm.idx.length) layers.set('rail|' + k, rm);
}
function bar(m, p, q, y0, y1, r) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [t[1] * r, -t[0] * r];
  const A = [p[0] + n[0], p[1] + n[1]], B = [q[0] + n[0], q[1] + n[1]], C = [q[0] - n[0], q[1] - n[1]], D = [p[0] - n[0], p[1] - n[1]], z = [0, 0];
  for (const [u, v] of [[A, B], [B, C], [C, D], [D, A]]) {
    const w = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
    quad(m, [u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], [(v[1] - u[1]) / w, 0, -(v[0] - u[0]) / w], z, z, z, z);
  }
  quad(m, [A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], [0, 1, 0], z, z, z, z);
}

// ---------------------------------------------------------------- quay walls and the edge of the map
const quays = [], ends = [];
if (far.length) {
  // Where the skating area borders the scenery ice, an unseen wall stops the player.
  const beyond = polyIndex(polygonsOf(inset(far, -0.5)));
  for (const poly of polygonsOf(water)) {
    const ring = signedArea(poly.outer) > 0 ? poly.outer : [...poly.outer].reverse();
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (beyond((a[0] + b[0]) / 2 - n[0] * 0.6, (a[1] + b[1]) / 2 - n[1] * 0.6)) ends.push([a[0] + n[0], a[1] + n[1], b[0] + n[0], b[1] + n[1]]); });
  }
}
for (const poly of polygonsOf(wet)) for (const [r, ring0] of [poly.outer, ...poly.holes].entries()) {
  const ring = (signedArea(ring0) > 0) === (r === 0) ? ring0 : [...ring0].reverse(); // water on the left
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.02) continue;
    const t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-t[1], t[0]]; // n points to the water
    const e = 0.05, onEdge = (Math.abs(a[0] - X0) < e && Math.abs(b[0] - X0) < e) || (Math.abs(a[0] - X1) < e && Math.abs(b[0] - X1) < e) || (Math.abs(a[1] - Z0) < e && Math.abs(b[1] - Z0) < e) || (Math.abs(a[1] - Z1) < e && Math.abs(b[1] - Z1) < e);
    // The map data cuts side canals off along the axes: there the ice just ends.
    if (!onEdge && len > 8 && (Math.abs(t[0]) < 1e-4 || Math.abs(t[1]) < 1e-4)) ends.push([a[0] + n[0] * 2, a[1] + n[1] * 2, b[0] + n[0] * 2, b[1] + n[1] * 2]);
    if (onEdge) { ends.push([a[0] + n[0] * 3, a[1] + n[1] * 3, b[0] + n[0] * 3, b[1] + n[1] * 3]); continue; }
    const steps = Math.max(1, Math.ceil(len / 2));
    for (let s = 0; s < steps; s++) {
      const u0 = len * s / steps, u1 = len * (s + 1) / steps;
      const p = [a[0] + t[0] * u0, a[1] + t[1] * u0], q = [a[0] + t[0] * u1, a[1] + t[1] * u1];
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, gp = groundAt(...p), gq = groundAt(...q);
      const k = deckAt(mx + n[0] * 0.3, mz + n[1] * 0.3), m = bucket('quay', mx, mz), N = [n[0], 0, n[1]];
      const cap = k >= 0 ? 0 : 0.14;
      quad(m, [p[0], iceY - 0.3, p[1]], [q[0], iceY - 0.3, q[1]], [q[0], gq + cap, q[1]], [p[0], gp + cap, p[1]], N, [run + u0, iceY - 0.3], [run + u1, iceY - 0.3], [run + u1, gq + cap], [run + u0, gp + cap]);
      if (cap) {
        const c = bucket('coping', mx, mz), w = 0.45, P = [p[0] - n[0] * w, p[1] - n[1] * w], Q = [q[0] - n[0] * w, q[1] - n[1] * w];
        quad(c, [p[0], gp + cap, p[1]], [q[0], gq + cap, q[1]], [Q[0], gq + cap, Q[1]], [P[0], gp + cap, P[1]], [0, 1, 0], p, q, Q, P);
        quad(c, [P[0], gp - 0.1, P[1]], [Q[0], gq - 0.1, Q[1]], [Q[0], gq + cap, Q[1]], [P[0], gp + cap, P[1]], [-n[0], 0, -n[1]], [u0, 0], [u1, 0], [u1, cap], [u0, cap]);
      }
      quays.push([p[0], p[1], q[0], q[1], (gp + gq) / 2, k]);
    }
    run += len;
  }
}

// ---------------------------------------------------------------- klunen: off the ice and around a bridge that is too low
const obstacles = read('obstacles', []);
const ramps = [], signs = [];
{
  const inSkate = polyIndex(polygonsOf(water));
  const near = [...buildings, ...obstacles, ...(landmarkColliders())].map((b) => ({ outer: b.outer, holes: b.holes ?? [] })).filter((b) => decks.some((d) => d.low && Math.hypot(b.outer[0][0] - d.outer[0][0], b.outer[0][1] - d.outer[0][1]) < 120));
  const solid = polyIndex(near);
  const W = 1.3;
  // A ramp of planks from the ice to the quay, at a right angle to the wall.
  const rampAt = (q) => {
    const l = Math.hypot(q[2] - q[0], q[3] - q[1]); if (l < 0.5) return null;
    const n = [-(q[3] - q[1]) / l, (q[2] - q[0]) / l], x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2, top = groundAt(x, z) + 0.06, len = Math.max(2.5, (top - iceY) * 2.4);
    for (const s of [-W, 0, W]) {
      for (let t = 0.3; t < len + 2; t += 0.6) { const p = [x + n[0] * t - n[1] * s, z + n[1] * t + n[0] * s]; if (!inSkate(...p) || deckAt(...p) >= 0 || solid(...p)) return null; }
      for (let t = 0.5; t < 3; t += 0.6) { const p = [x - n[0] * t - n[1] * s, z - n[1] * t + n[0] * s]; if (inWater(...p) || solid(...p)) return null; }
    }
    // Thin things, such as the parapet of a bridge, slip between those points.
    const C = (t, s) => [x + n[0] * t - n[1] * s, z + n[1] * t + n[0] * s], zone = [[C(-3, -W - 0.3), C(len + 1.5, -W - 0.3), C(len + 1.5, W + 0.3), C(-3, W + 0.3)]];
    if (near.some((b) => Math.hypot(b.outer[0][0] - x, b.outer[0][1] - z) < 60 && intersect(b.outer.length ? [b.outer] : [], zone).length)) return null;
    return { x, z, nx: n[0], nz: n[1], len, half: W, top };
  };
  for (const d of decks.filter((d) => d.low)) {
    const mid = at2(d, (d.t0 + d.t1) / 2, 0), best = {};
    for (const q of quays) {
      if (q[5] >= 0) continue;
      const dx = (q[0] + q[2]) / 2 - mid[0], dz = (q[1] + q[3]) / 2 - mid[1], side = -dx * d.u[1] + dz * d.u[0], bank = dx * d.u[0] + dz * d.u[1];
      const dist = Math.abs(side); if (dist > 55 || Math.abs(bank) > 45) continue;
      const key = (bank > 0 ? 'b' : 'a') + (side > 0 ? '+' : '-');
      if (best[key] && best[key].dist <= dist) continue;
      const r = rampAt(q); if (r) best[key] = { ...r, dist };
    }
    const options = ['a', 'b'].filter((k) => best[k + '+'] && best[k + '-']).sort((p, q) => best[p + '+'].dist + best[p + '-'].dist - best[q + '+'].dist - best[q + '-'].dist);
    if (!options.length) { warnings.push(`${d.name}: geen kluunplek aan beide kanten gevonden`); d.klun = false; continue; }
    d.klun = true;
    const pair = [best[options[0] + '+'], best[options[0] + '-']];
    for (const r of pair) {
      delete r.dist; ramps.push(r);
      const m = bucket('hout', r.x, r.z), n = Math.ceil(r.len / 0.35), P = (t, s) => [r.x + r.nx * t - r.nz * s, r.z + r.nz * t + r.nx * s], Y = (t) => r.top + (iceY + 0.03 - r.top) * Math.min(1, Math.max(0, t / r.len)), O = [0, 0];
      const slope = (r.top - iceY) / r.len, L = Math.hypot(slope, 1), N = [(r.nx * slope) / L, 1 / L, (r.nz * slope) / L];
      for (let i = 0; i < n; i++) {
        const t0 = (r.len * i) / n - (i ? 0 : 0.5), t1 = (r.len * (i + 0.9)) / n, a = P(t0, -W), b = P(t0, W), c = P(t1, W), e = P(t1, -W);
        quad(m, [a[0], Y(t0), a[1]], [b[0], Y(t0), b[1]], [c[0], Y(t1), c[1]], [e[0], Y(t1), e[1]], N, O, [2 * W, 0], [2 * W, 0.3], [0, 0.3]);
        quad(m, [e[0], Y(t1), e[1]], [c[0], Y(t1), c[1]], [c[0], Y(t1) - 0.06, c[1]], [e[0], Y(t1) - 0.06, e[1]], [r.nx, 0, r.nz], O, O, O, O);
      }
      for (const s of [-W, W]) {
        const a = P(0, s), b = P(r.len, s), k = Math.sign(s), side = [-r.nz * k, 0, r.nx * k];
        for (const dir of [1, -1]) {
          const f = side.map((v) => v * dir);
          quad(m, [a[0], iceY, a[1]], [b[0], iceY, b[1]], [b[0], Y(r.len), b[1]], [a[0], Y(0), a[1]], f, O, [r.len, 0], [r.len, 0], [0, 1]);
          quad(m, [a[0], Y(0) + 0.88, a[1]], [b[0], Y(r.len) + 0.88, b[1]], [b[0], Y(r.len) + 0.98, b[1]], [a[0], Y(0) + 0.98, a[1]], f, O, [r.len, 0], [r.len, 0.1], [0, 0.1]);
        }
        for (const t of [0.1, 0.5, 0.95]) { const p = P(r.len * t, s), q = P(r.len * t + 0.08, s); bar(m, p, q, iceY, Y(r.len * t) + 0.98, 0.04); }
      }
      const s = P(r.len + 0.4, W + 0.5); signs.push([s[0], s[1], Math.atan2(r.nx, r.nz)]);
    }
    // The carpet over the street, so blades survive the crossing.
    const [r, q] = pair, A = [r.x - r.nx * 1.8, r.z - r.nz * 1.8], B = [q.x - q.nx * 1.8, q.z - q.nz * 1.8], path = [[r.x, r.z], A, B, [q.x, q.z]];
    for (let i = 0; i < 3; i++) {
      const p = [...path[i]], e = [...path[i + 1]], l0 = Math.hypot(e[0] - p[0], e[1] - p[1]), t = [(e[0] - p[0]) / l0, (e[1] - p[1]) / l0];
      if (i > 0) { p[0] -= t[0] * 0.9; p[1] -= t[1] * 0.9; } // square corners
      if (i < 2) { e[0] += t[0] * 0.9; e[1] += t[1] * 0.9; }
      const l = Math.hypot(e[0] - p[0], e[1] - p[1]), n = Math.ceil(l);
      for (let k = 0; k < n; k++) {
        const c = [k, k + 1].map((v) => [p[0] + (t[0] * l * v) / n, p[1] + (t[1] * l * v) / n]); if (c.some((v) => solid(...v) || inWater(...v))) continue;
        const v = c.flatMap((o) => [-0.9, 0.9].map((s) => { const x = o[0] - t[1] * s, z = o[1] + t[0] * s, i = deckAt(x, z); return [x, Math.max(groundAt(x, z), i >= 0 ? deckYAt(decks[i], x, z) : -9) + 0.05 + 0.004 * i, z]; }));
        quad(bucket('loper', p[0], p[1]), v[0], v[1], v[3], v[2], [0, 1, 0], [0, k], [1.8, k], [1.8, k + 1], [0, k + 1]);
      }
    }
  }
}
async function loadLandmarks() {
  const { createServer } = await import('vite'), root = path.join(here, '..'), out = [];
  const server = await createServer({ root, server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  const dir = path.join(root, '../landmarks');
  for (const set of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const file = path.join(dir, set, 'index.ts'); if (!fs.existsSync(file)) continue;
    try { out.push(...(await server.ssrLoadModule(file)).landmarks); } catch (e) { warnings.push(`landmarks/${set} niet gelezen: ${e.message}`); }
  }
  await server.close();
  return out;
}
/** Walls, ships and railings that the landmarks bring along. */
function landmarkColliders() { return landmarks.flatMap((l) => (l.colliders ?? []).filter((c) => c.outer.length > 2)); }
function at2(d, t, s) { return [d.a[0] + d.u[0] * t - d.u[1] * s, d.a[1] + d.u[1] * t + d.u[0] * s]; }

// ---------------------------------------------------------------- how far you can walk: the ring and the street outside it
const limits = [], barriers = [], mist = [];
if (!manifest.placeholder) {
  const ring = polygonsOf(water).sort((a, b) => Math.abs(signedArea(b.outer)) - Math.abs(signedArea(a.outer)))[0];
  // The square in front of the station belongs to it too, up to the doors, and so does the raised square around the Euroborg.
  const reach = union([...inset([signedArea(ring.outer) > 0 ? ring.outer : [...ring.outer].reverse()], -45), ...rect(45, 560, 285, 676), ...rect(1830, 965, 2118, 1318),
    // And what the map data names as walkable further from the ice: from the station Europapark to the garden at the Kempkensberg.
    ...(manifest.walk ?? []).map((p) => (signedArea(p.outer) > 0 ? p.outer : [...p.outer].reverse()))]);
  const area = intersect(reach, rect(X0 + 4, Z0 + 4, X1 - 4, Z1 - 4));
  for (const r of area) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; limits.push([...p, ...q]); });
  const models = landmarkColliders();
  for (const r of area) if (Math.abs(signedArea(r)) > 1000) closeOff(signedArea(r) > 0 ? r : [...r].reverse(), models);
  for (const d of [8, 14, 21]) for (const r of inset(area, -d)) mist.push(r);
}
/** Makes the end of the walking area look closed: a ridge of ploughed snow, lower across a street, where crush barriers stand in front of it. */
function closeOff(ring, models) {
  const inHouse = polyIndex([...buildings, ...models].map((b) => ({ outer: b.outer, holes: b.holes ?? [] }))), inRoad = polyIndex(polygonsOf(road)), at = [];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.5)); if (l > 0.05) for (let k = 0; k < n; k++) at.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  const n = at.length, get = (i) => at[(i + n) % n];
  const pts = at.map(([x, z], i) => {
    const a = get(i - 1), b = get(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], mid = [x + out[0] * 1.6, z + out[1] * 1.6];
    return { x, z, out, kind: inHouse(x, z) && inHouse(...mid) ? 'house' : inWater(x, z) || inWater(...mid) ? 'ice' : inRoad(x, z) || inRoad(...mid) ? 'road' : 'land' };
  });
  const wave = (i) => Math.sin(i * 0.9) * 0.5 + Math.sin(i * 0.37 + 2) * 0.6 + Math.sin(i * 2.3 + 1) * 0.3;
  const raw = pts.map((p, i) => (p.kind === 'ice' ? 0 : (p.kind === 'road' ? 0.75 : 1.55) + wave(i) * 0.2));
  const high = raw.map((h, i) => (pts[i].kind === 'ice' ? 0 : (raw[(i + n - 1) % n] + h * 2 + raw[(i + 1) % n]) / 4));
  const shape = [[-0.25, -0.05], [0.25, 0.3], [0.8, 0.72], [1.5, 0.98], [2.2, 0.94], [3.1, 0.5], [4.2, -0.05]];
  const grid = pts.map((p, i) => shape.map(([o, h], k) => {
    const d = o * (1 + 0.12 * wave(i + k * 3)) + (p.kind === 'road' ? 0.9 : 0), x = p.x + p.out[0] * d, z = p.z + p.out[1] * d;
    return [x, groundAt(x, z) + h * high[i] + (h > 0.2 ? Math.sin(i * 1.7 + k * 2.1) * 0.06 : 0), z];
  }));
  const normal = (i, k) => {
    const a = grid[(i + n - 1) % n][k], b = grid[(i + 1) % n][k], c = grid[i][Math.max(0, k - 1)], d = grid[i][Math.min(shape.length - 1, k + 1)];
    const u = b.map((v, j) => v - a[j]), v = d.map((w, j) => w - c[j]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) * (m[1] < 0 ? -1 : 1) || 1;
    return m.map((w) => w / l);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; if ((pts[i].kind === 'house' && pts[j].kind === 'house') || pts[i].kind === 'ice' || pts[j].kind === 'ice') continue;
    const m = bucket('berg', pts[i].x, pts[i].z), v = (a, k) => { const key = a + '|' + k; let id = m.weld.get(key); if (id === undefined) m.weld.set(key, id = vert(m, grid[a][k], normal(a, k), [grid[a][k][0], grid[a][k][2]])); return id; };
    for (let k = 0; k + 1 < shape.length; k++) {
      const [A, B, C, D] = [v(i, k), v(j, k), v(j, k + 1), v(i, k + 1)], [p, q, r] = [grid[i][k], grid[j][k], grid[j][k + 1]];
      if ((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0) m.idx.push(A, B, C, A, C, D); else m.idx.push(A, C, B, A, D, C);
    }
  }
  // Barriers over the width of each street, from one side to the other.
  const from = pts.findIndex((p) => p.kind !== 'road');
  for (let s = 0; s < n; s++) {
    let e = s; while (e < n && pts[(from + e) % n].kind === 'road') e++;
    if (e === s) continue;
    const a = pts[(from + s + n - 1) % n], b = pts[(from + e) % n], l = Math.hypot(b.x - a.x, b.z - a.z), count = Math.max(1, Math.round(l / 2.35));
    for (let k = 0; k < count; k++) {
      const P = (t) => { const p = pts[(from + s - 1 + Math.min(e - s + 1, Math.round(t * (e - s + 1))) + n) % n]; return [p.x + p.out[0] * 0.35, p.z + p.out[1] * 0.35]; };
      const u = P(k / count), v = P((k + 1) / count); barriers.push([u[0], groundAt(...u), u[1], v[0], groundAt(...v), v[1], k === Math.floor(count / 2) ? 1 : 0]);
    }
    s = e;
  }
}

// ---------------------------------------------------------------- buildings
console.time('gebouwen');
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const facades = [0x6e3327, 0x7c3b2a, 0x5c2f27, 0x834a35, 0x4d2d28, 0x8d5a42, 0x6a4a3a, 0xc9bda6, 0xddd6c6, 0x9a7a5c, 0x74685c, 0x3f3a3b];
const roofs = [0x7c4433, 0x5d4a45, 0x4b4d54, 0x86503a, 0x55504f];
const rgb = (h, f = 1) => [((h >> 16) & 255) / 255 * f, ((h >> 8) & 255) / 255 * f, (h & 255) / 255 * f].map((v) => Math.min(255, Math.round(v * 255)));
const soups = new Map(); // building index -> [[a,b,c,isWall], ...]
const tilesDir = path.join(input, 'tiles');
if (fs.existsSync(tilesDir)) for (const f of fs.readdirSync(tilesDir).filter((f) => f.endsWith('.glb')))
  for (const mesh of readGlb(path.join(tilesDir, f))) {
    const P = mesh.attributes.POSITION, B = mesh.attributes._BUILDING, S = mesh.attributes._SURFACE;
    if (!P || !B) { warnings.push(`${f}: geen _BUILDING`); continue; }
    const n = mesh.index ? mesh.index.length : P.length / 3, id = (i) => mesh.index ? mesh.index[i] : i;
    for (let i = 0; i < n; i += 3) {
      const v = [id(i), id(i + 1), id(i + 2)], b = Math.round(B[v[0]]);
      let list = soups.get(b); if (!list) soups.set(b, list = []);
      list.push([...v.map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), S ? S[v[0]] : null]);
    }
  }
function extrude(b) {
  const out = [], ring = signedArea(b.outer) > 0 ? b.outer : [...b.outer].reverse(), y0 = b.ground - 0.5;
  const gable = ring.length === 4 && !b.holes?.length && b.top - b.eave > 0.4;
  const mid = (p, q) => [(p[0] + q[0]) / 2, b.top, (p[1] + q[1]) / 2];
  const wall = (ring) => { for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], A = [p[0], y0, p[1]], B = [q[0], y0, q[1]], C = [q[0], b.eave, q[1]], D = [p[0], b.eave, p[1]];
    out.push([A, C, B, 1], [A, D, C, 1]);
  } };
  wall(ring); for (const h of b.holes ?? []) wall(signedArea(h) < 0 ? h : [...h].reverse());
  if (gable) {
    const e = (i) => [ring[i][0], b.eave, ring[i][1]], len = (i) => Math.hypot(ring[i][0] - ring[(i + 1) % 4][0], ring[i][1] - ring[(i + 1) % 4][1]);
    const s = len(0) <= len(1) ? 0 : 1, a = e(s), c = e(s + 1), d = e((s + 2) % 4), f = e((s + 3) % 4);
    const r0 = mid(ring[s], ring[s + 1]), r1 = mid(ring[(s + 2) % 4], ring[(s + 3) % 4]);
    out.push([a, r0, c, 1], [d, r1, f, 1], [c, r0, r1, 0], [c, r1, d, 0], [a, f, r1, 0], [a, r1, r0, 0]);
  } else {
    const flat = [], holes = [], rings = [ring, ...(b.holes ?? [])];
    for (const [r, ri] of rings.entries()) { if (r) holes.push(flat.length / 2); for (const p of ri) flat.push(p[0], p[1]); }
    const tri = earcut(flat, holes), v = (i) => [flat[i * 2], b.eave, flat[i * 2 + 1]];
    for (let t = 0; t < tri.length; t += 3) {
      const [i, j, k] = [tri[t], tri[t + 1], tri[t + 2]], A = v(i), B = v(j), C = v(k);
      out.push((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0]) > 0 ? [A, C, B, 0] : [A, B, C, 0]);
    }
  }
  return out;
}
/** Cuts a wall where its top jumps, and finds how high each piece still runs over its full width (windows stop there). */
function splitWall(f) {
  const h = Math.hypot(f.n[0], f.n[2]), t = [-f.n[2] / h, f.n[0] / h], U = (p) => p[0] * t[0] + p[2] * t[1], us = f.tris.map(U);
  const lo = us.reduce((a, b) => Math.min(a, b)), hi = us.reduce((a, b) => Math.max(a, b)), n = Math.max(2, Math.min(200, Math.ceil((hi - lo) / 0.3))), at = (i) => lo + ((hi - lo) * (i + 0.5)) / n;
  const tops = new Float32Array(n).fill(-Infinity);
  for (let k = 0; k < f.tris.length; k += 3) for (let e = 0; e < 3; e++) {
    const a = k + e, b = k + ((e + 1) % 3), [ua, ub, ya, yb] = us[a] < us[b] ? [us[a], us[b], f.tris[a][1], f.tris[b][1]] : [us[b], us[a], f.tris[b][1], f.tris[a][1]];
    if (ub - ua < 1e-6) continue;
    for (let i = Math.max(0, Math.ceil(((ua - lo) / (hi - lo)) * n - 0.5)); i < n && at(i) <= ub; i++) tops[i] = Math.max(tops[i], ya + ((yb - ya) * (at(i) - ua)) / (ub - ua));
  }
  const cuts = []; let from = 0;
  for (let i = 1; i <= n; i++) if (i === n || Math.abs(tops[i] - tops[i - 1]) > 1.5) { cuts.push([from, i]); from = i; }
  // The real jump lies at a vertex between two samples.
  const edge = (i) => { if (i === 0) return lo; if (i === n) return hi; const m = (at(i) + at(i - 1)) / 2; return us.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); };
  return cuts.map(([a, b]) => {
    const u0 = edge(a), u1 = edge(b), own = [...tops.slice(a, b)].filter(Number.isFinite).sort((p, q) => p - q);
    let tris = f.tris; if (a > 0) tris = clipWall(tris, U, u0, 1); if (b < n) tris = clipWall(tris, U, u1, -1);
    return { isWall: true, n: f.n, tris, eave: own[Math.floor(own.length * 0.05)] ?? f.tris[0][1] };
  }).filter((p) => p.tris.length);
}
function clipWall(tris, U, cut, side) {
  const out = [];
  for (let k = 0; k < tris.length; k += 3) {
    const poly = [];
    for (let e = 0; e < 3; e++) {
      const a = tris[k + e], b = tris[k + ((e + 1) % 3)], da = (U(a) - cut) * side, db = (U(b) - cut) * side;
      if (da >= -1e-6) poly.push(a);
      if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)) { const s = da / (da - db); poly.push([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * s)); }
    }
    for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0], poly[i], poly[i + 1]);
  }
  return out;
}
/** Cuts a wall at the sides of every passage, so each piece gets its own doors and windows and none is cut through by the opening. Above the passage itself there is bare brick up to the first floor. */
function aroundPassages(f, base) {
  const h = Math.hypot(f.n[0], f.n[2]), t = [-f.n[2] / h, f.n[0] / h], U = (p) => p[0] * t[0] + p[2] * t[1], us = f.tris.map(U), top = base + 3.3;
  const lo = us.reduce((a, b) => Math.min(a, b)), hi = us.reduce((a, b) => Math.max(a, b)), n = Math.min(400, Math.ceil((hi - lo) / 0.2)), low = new Float32Array(n).fill(Infinity), at = (i) => lo + ((hi - lo) * (i + 0.5)) / n;
  for (let k = 0; k < f.tris.length; k += 3) for (let e = 0; e < 3; e++) {
    const a = k + e, b = k + ((e + 1) % 3), [ua, ub, ya, yb] = us[a] < us[b] ? [us[a], us[b], f.tris[a][1], f.tris[b][1]] : [us[b], us[a], f.tris[b][1], f.tris[a][1]]; if (ub - ua < 1e-6) continue;
    for (let i = Math.max(0, Math.ceil(((ua - lo) / (hi - lo)) * n - 0.5)); i < n && at(i) <= ub; i++) low[i] = Math.min(low[i], ya + ((yb - ya) * (at(i) - ua)) / (ub - ua));
  }
  const open = (i) => i < n && low[i] > base + 1.4 && low[i] < top - 0.05, snap = (v) => us.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)), spans = [];
  for (let i = 0; i < n; i++) if (open(i)) {
    let j = i; while (open(j)) j++;
    const a = snap(at(i) - (hi - lo) / n / 2), b = snap(at(j - 1) + (hi - lo) / n / 2), last = spans[spans.length - 1]; i = j; if (b - a < 0.5) continue;
    // The pillars of an arcade are too narrow for a door.
    if (last && a - last[1] < 1.8) last[1] = b; else spans.push([a, b]);
  }
  if (!spans.length) return [f];
  // So is a last strip at the corner of the house.
  if (spans[0][0] - lo < 1.2) spans[0][0] = lo;
  if (hi - spans[spans.length - 1][1] < 1.2) spans[spans.length - 1][1] = hi;
  const out = [], piece = (a, b, more) => { let tris = f.tris; if (a > lo) tris = clipWall(tris, U, a, 1); if (b < hi) tris = clipWall(tris, U, b, -1); if (tris.length) out.push({ ...f, tris, ...more }); };
  let from = lo; for (const [a, b] of spans) { if (a > from) piece(from, a); piece(a, b, { bareTo: top }); from = b; }
  if (from < hi) piece(from, hi);
  return out;
}
/** The lowest street along a house: on a slope the 3D tiles start at the highest side, which leaves a gap under the wall. */
function lowestAlong(p, q, low) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(l / 2)); if (l < 0.01) return low;
  const ox = ((q[1] - p[1]) / l) * 0.5, oz = (-(q[0] - p[0]) / l) * 0.5;
  for (let k = 0; k <= n; k++) for (const s of [-1, 1]) {
    const x = p[0] + ((q[0] - p[0]) * k) / n + ox * s, z = p[1] + ((q[1] - p[1]) * k) / n + oz * s;
    if (!inWater(x, z)) low = Math.min(low, groundAt(x, z));
  }
  return low;
}
const housed = polyIndex(buildings);
/** The height from which doors and windows count along a wall. The houses know one ground level, the lowest around them, so uphill their doors would stand in the ground. */
function doorstep(p, q, b, f) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(l / 1.5)), h = Math.hypot(f.n[0], f.n[2]), street = [];
  for (let k = 0; k < n; k++) {
    const x = p[0] + ((q[0] - p[0]) * (k + 0.5)) / n + (f.n[0] / h) * 0.7, z = p[1] + ((q[1] - p[1]) * (k + 0.5)) / n + (f.n[2] / h) * 0.7;
    if (!inWater(x, z) && !housed(x, z)) street.push(groundAt(x, z));
  }
  if (!street.length) return b.ground;
  // On a slope the door is halfway between a step up at the low end and a step down at the high end.
  const low = street.reduce((v, y) => Math.min(v, y)), high = street.reduce((v, y) => Math.max(v, y));
  return Math.max(low, Math.min(low + Math.max(0, high - low - 0.35) / 2, f.eave - 2.6));
}
const footOf = (b) => [b.outer, ...(b.holes ?? [])].reduce((low, ring) => ring.reduce((v, p, i) => lowestAlong(p, ring[(i + 1) % ring.length], v), low), b.ground);
let fromTiles = 0;
for (const [bi, b] of buildings.entries()) {
  const seed = hash(b.id), tone = 0.88 + hash(b.id + 'x') * 0.24;
  const wallCol = rgb(facades[Math.floor(seed * facades.length)], tone), roofCol = rgb(roofs[Math.floor(hash(b.id + 'r') * roofs.length)], tone);
  const top = Math.max(2.5, b.eave - b.ground), tris = soups.get(bi) ?? extrude(b);
  if (soups.has(bi)) fromTiles++;
  b.foot = footOf(b);
  const c = b.outer[0], faces = new Map(), parts = [], over = [];
  for (const [A, B, C, wall] of tris) {
    const e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
    if (l < 1e-6) continue;
    n[0] /= l; n[1] /= l; n[2] /= l;
    if (n[1] < -0.7) {
      // Floors are never seen, except from below: in a passage through the house, or where it leans out over the street.
      const y = Math.min(A[1], B[1], C[1]); if (y < b.ground + 1.9) continue;
      over.push({ y, r: [A, B, C].map((p) => [p[0], p[2]]) });
    }
    const isWall = Math.abs(n[1]) < 0.3 && (wall === null || wall === 1 || Math.abs(n[1]) < 0.05);
    const key = isWall ? 'w' + Math.round(Math.atan2(n[2], n[0]) * 20) + '|' + Math.round((n[0] * (A[0] - c[0]) + n[2] * (A[2] - c[1])) * 4) : 'r' + n.map((v) => Math.round(v * 20)).join();
    let face = faces.get(key); if (!face) faces.set(key, face = { isWall, n, tris: [] });
    face.tris.push(...(isWall ? [A, B, C].map((p) => (p[1] < b.ground + 0.3 ? [p[0], Math.min(p[1], b.foot - 0.3), p[2]] : p)) : [A, B, C]));
  }
  // What stands on the ground and what hangs above it, for the collisions. A strip of less than half a metre is an inaccuracy that would close the mouth of the passage.
  if (over.length) {
    const print = union([b.outer], b.holes ?? []), rings = over.map((o) => (signedArea(o.r) > 0 ? o.r : [...o.r].reverse())), open = intersect(inset(union(rings), -0.03), print);
    const solid = inset(inset(difference(print, open), 0.25), -0.25), hang = polygonsOf(difference(print, solid)).filter((p) => intersect([p.outer], open).length);
    if (Math.abs(open.reduce((s, r) => s + signedArea(r), 0)) > 0.4) {
      b.solid = polygonsOf(solid).filter((p) => Math.abs(signedArea(p.outer)) > 0.3);
      b.over = hang.map((p) => ({ ...p, y: Math.min(...over.filter((_, k) => intersect([rings[k]], [p.outer]).length).map((o) => o.y)) })).filter((p) => Number.isFinite(p.y));
    }
  }
  for (const f of faces.values()) if (f.isWall) parts.push(...splitWall(f)); else parts.push(f);
  const along = (f) => {
    const h = Math.hypot(f.n[0], f.n[2]), t = h > 0.01 ? [-f.n[2] / h, f.n[0] / h] : [1, 0]; // horizontal direction in the face
    let lo = Infinity, hi = -Infinity;
    for (const p of f.tris) { const u = p[0] * t[0] + p[2] * t[1]; lo = Math.min(lo, u); hi = Math.max(hi, u); }
    return { h, t, lo, hi };
  };
  for (const layer of ['wall', 'roof']) {
    const m = bucket(layer, c[0], c[1]), start = m.idx.length;
    for (const whole of parts) {
      if (whole.isWall !== (layer === 'wall')) continue;
      // Doors and windows count from the street along this wall, not from the highest side of the house.
      let base = b.ground;
      if (whole.isWall && whole.tris.some((p) => p[1] < b.ground + 0.3)) {
        const { t, lo, hi } = along(whole), ends = [lo, hi].map((v) => whole.tris.find((p) => p[0] * t[0] + p[2] * t[1] === v)); base = doorstep([ends[0][0], ends[0][2]], [ends[1][0], ends[1][2]], b, whole);
      }
      // A wall under an overhang is no house of its own: with doors and windows on scale it would look like one for dwarfs.
      const under = whole.isWall && b.over && whole.eave - base < 3 && b.over.some((o) => Math.abs(o.y - whole.eave) < 0.4);
      for (const f of whole.isWall && b.over && !under ? aroundPassages(whole, base) : [whole]) {
        const { h, t, lo, hi } = along(f), Y = (p) => p[1], bareTo = under ? Infinity : f.bareTo;
        const tris = bareTo === undefined ? f.tris : bareTo === Infinity ? [] : clipWall(f.tris, Y, bareTo, 1), bare = bareTo === undefined ? [] : bareTo === Infinity ? f.tris : clipWall(f.tris, Y, bareTo, -1);
        const extra = { col: f.isWall ? wallCol : roofCol, seed, top: f.isWall ? Math.max(2.5, f.eave - base) : top, width: hi - lo }, seen = new Map();
        for (const [q, p] of [...tris, ...bare].entries()) {
          const plain = q >= tris.length, k = (plain ? 'b' : '') + p.map((v) => Math.round(v * 100)).join();
          let i = seen.get(k);
          if (i === undefined) seen.set(k, i = vert(m, p, f.n, [p[0] * t[0] + p[2] * t[1] - lo, f.isWall ? p[1] - base : (h > 0.01 ? (p[1] - b.eave) / h : -p[0] * t[1] + p[2] * t[0])], plain ? { ...extra, width: 1 } : extra));
          m.idx.push(i);
        }
      }
    }
    if (m.idx.length > start) m.ranges.push([bi, start, m.idx.length - start]);
  }
}
console.timeEnd('gebouwen');

// ---------------------------------------------------------------- routes for other skaters
const routes = [];
{
  const open = obstacles.length ? difference(water, union(obstacles.map((o) => o.outer))) : water;
  for (const d of [3.5, 6.5]) for (const r of inset(open, d)) {
    let len = 0; for (let i = 0; i < r.length; i++) len += Math.hypot(r[(i + 1) % r.length][0] - r[i][0], r[(i + 1) % r.length][1] - r[i][1]);
    if (len > 120) routes.push(r);
  }
}

// ---------------------------------------------------------------- write
const SCALE = 200; // geometry is kept to 5 mm
const allLamps = [...new Map(read('lamps', []).map((l) => [`${l.x},${l.z},${l.kind}`, l])).values()]; // some are listed twice
fs.mkdirSync(output, { recursive: true });
// The geometry goes into parts, so the game can start with what is near and fetch the rest while you skate.
const PART = 400, stats = {}, parts = []; let raw = 0, small = 0;
/** One file: the length of the description, the description (meshes and packed sections), and the numbers. */
function writePart(file, list, box, extra = {}) {
  const chunks = [], packed = []; let offset = 0;
  // `how` = [stride, scale] for the sections that are packed; load.ts reads the list from the description.
  const put = (arr, how) => {
    const o = offset;
    let b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    if (how) { const [stride, scale = 0] = how; b = pack(arr, stride, scale); packed.push([o, arr.length, arr.BYTES_PER_ELEMENT, stride, scale]); }
    chunks.push(b); offset += b.length;
    const pad = (4 - (offset % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
    return [o, arr.length];
  };
  const meshes = list.map((m) => {
    const n = m.pos.length / 3, e = { layer: m.layer, tile: m.tile };
    if (m.deck !== undefined) e.deck = m.deck;
    e.position = put(Float32Array.from(m.pos), [3, SCALE]);
    e.normal = put(Int8Array.from(m.nor, (v) => Math.round(v * 127)));
    if (!['snow', 'road', 'pave', 'ice'].includes(m.layer)) e.uv = put(Float32Array.from(m.uv), [2, SCALE]); // others use x,z
    if (m.col.length) { e.color = put(Uint8Array.from(m.col)); e.aSeed = put(Float32Array.from(m.seed), [1, SCALE]); e.aTop = put(Float32Array.from(m.top), [1, SCALE]); e.aLen = put(Float32Array.from(m.width), [1, SCALE]); }
    e.index = put(n > 65535 ? Uint32Array.from(m.idx) : Uint16Array.from(m.idx), [1]); e.wide = n > 65535;
    if (m.ranges.length) e.ranges = m.ranges.flat();
    stats[m.layer] = (stats[m.layer] ?? 0) + m.idx.length / 3;
    return e;
  });
  const more = Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, put(v, [1])]));
  const head = Buffer.from(JSON.stringify({ meshes, packed, ...more })), length = Buffer.alloc(4); length.writeUInt32LE(head.length);
  const zipped = gzipSync(Buffer.concat([length, head, ...chunks]), { level: 9 });
  fs.writeFileSync(path.join(output, file), zipped); parts.push({ file, size: zipped.length, box }); raw += offset; small += zipped.length;
}
for (const f of fs.readdirSync(output)) if (/^(world|base|part-.*)\.bin$/.test(f)) fs.rmSync(path.join(output, f)); // from an earlier bake
const base = [], squares = new Map();
for (const m of layers.values()) {
  if (!m.idx.length) continue;
  if (m.layer === 'ice' || m.deck !== undefined) { base.push(m); continue; }
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3) { box[0] = Math.min(box[0], m.pos[i]); box[1] = Math.min(box[1], m.pos[i + 2]); box[2] = Math.max(box[2], m.pos[i]); box[3] = Math.max(box[3], m.pos[i + 2]); }
  const k = `${Math.floor((box[0] + box[2]) / 2 / PART)}_${Math.floor((box[1] + box[3]) / 2 / PART)}`, q = squares.get(k);
  if (!q) squares.set(k, { list: [m], box }); else { q.list.push(m); q.box = [Math.min(q.box[0], box[0]), Math.min(q.box[1], box[1]), Math.max(q.box[2], box[2]), Math.max(q.box[3], box[3])]; }
}
writePart('base.bin', base, null, { terrain: heights });
for (const [k, q] of squares) writePart(`part-${k}.bin`, q.list, q.box.map((v) => Math.round(v)));
fs.writeFileSync(path.join(output, 'parts.json'), JSON.stringify(parts));
const r2 = (a) => a.map((v) => Math.round(v * 100) / 100);
const ringOut = (p) => ({ outer: p.outer.map(r2), holes: (p.holes ?? []).map((h) => h.map(r2)) });
fs.writeFileSync(path.join(output, 'world.json'), JSON.stringify({
  placeholder: !!manifest.placeholder, bounds: { minX: X0, minZ: Z0, maxX: X1, maxZ: Z1 }, iceY, terrain: { nx, nz, cell: G }, water: polygonsOf(wet).map(ringOut),
  decks: decks.map((d) => ({ id: d.id, name: d.name, y: d.y, under: d.under, slope: { a: d.a, u: d.u, t0: d.t0, t1: d.t1, ends: d.ends, zone: d.zone }, low: d.low, klun: !!d.klun, ...ringOut(d) })),
  barriers: barriers.flatMap(r2), mist: mist.map((r) => r.flatMap(r2)),
  ramps, signs, blocks: blocks.flatMap(r2), limits: limits.flatMap(r2),
  quays: quays.flatMap(r2), rails: rails.flatMap(r2), ends: ends.flatMap(r2),
  buildings: buildings.map((b) => ({ id: String(b.id), g: b.ground, foot: Math.round(b.foot * 100) / 100, e: Math.round(Math.min(b.eave, b.top) * 100) / 100, t: b.top, r: [b.outer, ...(b.holes ?? [])].map((r) => r.flatMap(r2)),
    ...(b.over && { solid: b.solid.map((p) => [p.outer, ...p.holes].map((r) => r.flatMap(r2))), over: b.over.map((p) => ({ y: Math.round(headroom(p) * 100) / 100, r: [p.outer, ...p.holes].map((r) => r.flatMap(r2)) })) }) })),
  trees: read('trees', []).flatMap((t) => r2([t.x, t.z, t.h ?? 9])), lamps: allLamps.filter((l) => !l.kind || l.kind === 'mast').flatMap((t) => r2([t.x, t.z])),
  lanterns: allLamps.filter((l) => l.kind === 'wall' || l.kind === 'span').flatMap((t) => r2([t.x, t.z, t.kind === 'span' ? 1 : 0])),
  streets: read('streets', []), obstacles, routes: routes.map((r) => r.flatMap(r2)), sources: manifest.sources ?? [],
}));
for (const w of warnings) console.warn('let op:', w);
console.log('driehoeken', stats, `| gebouwen ${buildings.length} (${fromTiles} uit 3D-tegels) | ${parts.length} delen, ${(raw / 1e6).toFixed(1)} MB, ingepakt ${(small / 1e6).toFixed(1)} MB`);
