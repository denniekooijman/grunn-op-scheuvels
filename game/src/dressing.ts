// Where the boats, the strings of lights and the smoking chimneys go. How they look is up to the look module.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Bystander, LightSource, LookModule, Shop, Spot, XZ } from './contract';
import type { Collision, WallKind } from './world/collision';
import type { WorldData } from './world/load';

type BoatList = Parameters<NonNullable<LookModule['createBoats']>>[0];
type Strings = Parameters<NonNullable<LookModule['createFestoons']>>[0];

/** One boat per berth, on the smallest box around it, with the door towards the quay; and a gangplank where the quay is close enough. */
export function placeBoats(berths: { outer: XZ[]; y0: number; y1: number }[], c: Collision): { boats: BoatList; planks: THREE.Object3D } {
  const boats: BoatList = [], wood: THREE.BufferGeometry[] = [], snow: THREE.BufferGeometry[] = [];
  berths.forEach((b, i) => {
    let best = 0, dir = 0;
    b.outer.forEach((p, k) => { const q = b.outer[(k + 1) % b.outer.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; dir = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); } });
    const cs = Math.cos(dir), sn = Math.sin(dir), u = b.outer.map((p) => p[0] * cs - p[1] * sn), v = b.outer.map((p) => p[0] * sn + p[1] * cs);
    const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, length = u1 - u0, width = v1 - v0;
    const x = mu * cs + mv * sn, z = -mu * sn + mv * cs, q = c.nearest(x, z, 14, ['quay']), flip = q ? (q.px - x) * sn + (q.pz - z) * cs < 0 : i % 2 === 0, rot = dir + (flip ? Math.PI : 0);
    // Narrow and long is a sailing barge now and then; the rest are houseboats, and the very small ones rowing boats.
    const kind = length < 8 ? 'sloep' : length > 16 && length < 27 && width < 4.5 && (i * 7) % 5 < 2 ? 'tjalk' : 'woonboot';
    boats.push({ x, y: b.y0, z, rot, length, width, kind, seed: i * 7 + 3 });
    if (!q || kind !== 'woonboot') return;
    // The gangplank runs from the deck beside the door straight to the quay.
    const s = length / (length < 11.5 ? 9.7 : 15), dx = Math.cos(rot), dz = -Math.sin(rot), nx = Math.sin(rot), nz = Math.cos(rot), along = length * 0.1 + 0.3 * s;
    const ax = x + dx * along + nx * (width / 2 - 0.35), az = z + dz * along + nz * (width / 2 - 0.35); let reach = 0; for (let t = 0.4; t < 3.6; t += 0.2) if (!c.inWater(ax + nx * t, az + nz * t)) { reach = t + 0.35; break; }
    // Only where a skater cannot get in between: nobody should glide through a plank.
    if (!reach || reach - 0.7 > 0.75) return;
    const top = c.groundAt(ax + nx * reach, az + nz * reach) + 0.06, from = new THREE.Vector3(ax, b.y0 + 0.62, az), to = new THREE.Vector3(ax + nx * reach, top, az + nz * reach), l = from.distanceTo(to); if (Math.abs(top - from.y) > 2 || l > 5) return;
    const m = new THREE.Matrix4().lookAt(to, from, new THREE.Vector3(0, 1, 0)).setPosition(from.clone().lerp(to, 0.5)), add = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry) => list.push(g.applyMatrix4(m));
    add(wood, new THREE.BoxGeometry(0.9, 0.06, l)); add(snow, new THREE.BoxGeometry(0.82, 0.05, l - 0.08).translate(0, 0.05, 0));
    for (const e of [-0.43, 0.43]) { add(wood, new THREE.BoxGeometry(0.035, 0.035, l).translate(e, 0.92, 0)); add(snow, new THREE.BoxGeometry(0.045, 0.022, l).translate(e, 0.948, 0)); for (const t of [-0.47, 0, 0.47]) add(wood, new THREE.BoxGeometry(0.035, 0.92, 0.035).translate(e, 0.46, t * l)); }
  });
  const planks = new THREE.Group(); planks.name = 'loopplanken';
  for (const [g, color] of [[wood, 0x5f4a39], [snow, 0xe9eef6]] as const) if (g.length) { const m = new THREE.Mesh(mergeGeometries(g)!, new THREE.MeshStandardMaterial({ color, roughness: 0.9 })); m.castShadow = m.receiveShadow = true; planks.add(m); }
  return { boats, planks };
}

const SHOPPING = ['Herestraat', 'Folkingestraat', 'Oosterstraat', 'Gelkingestraat', 'Poelestraat', 'Peperstraat', 'Zwanestraat', "Oude Kijk in 't Jatstraat", 'Oude Boteringestraat', 'Brugstraat', 'Steentilstraat', 'Carolieweg', 'Haddingestraat', 'Nieuwstad', 'Stoeldraaierstraat', 'Kromme Elleboog', 'Astraat', 'Guldenstraat', 'Pelsterstraat', 'Oude Ebbingestraat', 'Papengang', 'Kleine Pelsterstraat', 'Akerkstraat', 'Visserstraat'];
const SQUARES = ['Grote Markt', 'Vismarkt', 'Gedempte Zuiderdiep', 'Akerkhof', 'Schoolstraat', 'Butjesstraat', 'Vishoek', 'Zuiderdiep', 'Gedempte Kattendiep', 'Sint Jansstraat', 'Hereplein', 'Rademarkt', 'Nieuwe Markt', 'Naberstraat', 'Popkenstraat'];
/** What a facade with this middle and this direction looks out on: 2 for a shopping street, 1 for another street, 0 for neither. */
export function streetInFront(data: Pick<WorldData, 'streets'>): (x: number, z: number, nx: number, nz: number) => number {
  const cell = 32, grid = new Map<string, [number, number, number, number, number][]>();
  for (const s of data.streets) if (s.kind !== 'water') for (let i = 1; i < s.line.length; i++) {
    const [ax, az] = s.line[i - 1], [bx, bz] = s.line[i], kind = SHOPPING.includes(s.name) || SQUARES.includes(s.name) ? 2 : 1;
    for (let u = Math.floor((Math.min(ax, bx) - 13) / cell); u <= (Math.max(ax, bx) + 13) / cell; u++) for (let v = Math.floor((Math.min(az, bz) - 13) / cell); v <= (Math.max(az, bz) + 13) / cell; v++) { const k = `${u},${v}`, l = grid.get(k); if (l) l.push([ax, az, bx, bz, kind]); else grid.set(k, [[ax, az, bx, bz, kind]]); }
  }
  return (x, z, nx, nz) => {
    let best = 0;
    for (const [ax, az, bx, bz, kind] of grid.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`) ?? []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t - x, pz = az + dz * t - z, d = Math.hypot(px, pz);
      if (kind > best && d < 13 && px * nx + pz * nz > 0.75 * d) best = kind;
    }
    return best;
  };
}
/** Shops with a level pavement in front: where the street climbs, an awning would hang at head height. */
export const onLevelGround = (shops: Shop[], c: Collision) => shops.map((s) => ({ ...s, awning: [-0.45, 0, 0.45].every((f) => c.groundAt(s.x + s.nz * s.len * f + s.nx * 0.9, s.z - s.nx * s.len * f + s.nz * 0.9) - s.y < 0.22) }));
const fraction = (v: number) => v - Math.floor(v);
/** Bicycles against the houses, and boards and planters at the shop doors. Never where it would leave less than 2.6 metres to walk through. */
export function placeStreetLife(data: Pick<WorldData, 'streets'>, shops: Shop[], c: Collision): { bikes: Spot[]; planters: Spot[]; chalk: Spot[] } {
  const bikes: Spot[] = [], planters: Spot[] = [], chalk: Spot[] = [], taken = new Map<number, [number, number, number][]>(), key = (x: number, z: number) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
  const take = (x: number, z: number, r: number) => { const k = key(x, z), l = taken.get(k); if (l) l.push([x, z, r]); else taken.set(k, [[x, z, r]]); };
  const full = (x: number, z: number, r: number) => { for (let i = -4; i <= 4; i += 4) for (let j = -4; j <= 4; j += 4) for (const t of taken.get(key(x + i, z + j)) ?? []) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + r) return true; return false; };
  // The room in front of a wall, and nothing else standing there yet.
  const free = (x: number, z: number, nx: number, nz: number, r: number, deep: number) => {
    const y = c.groundAt(x, z); if (full(x, z, r) || c.inWater(x, z) || c.inBuilding(x, z, y)) return false;
    if (c.nearest(x, z, 3.2, ['quay', 'edge', 'end', 'low']) || c.nearest(x, z, r + 0.2, ['object']) || c.ray(x, z, nx, nz, deep + 3, y + 1) < deep + 2.6) return false;
    const tx = -nz, tz = nx; for (const s of [-1, 1]) if (c.inBuilding(x + tx * s * r, z + tz * s * r, y) || c.inBuilding(x - nx * 0.24 + tx * s * r, z - nz * 0.24 + tz * s * r, y) || Math.abs(c.groundAt(x + tx * s * r, z + tz * s * r) - y) > 0.12 || Boolean(c.nearest(x + tx * s * (r * 0.85), z + tz * s * (r * 0.85), 0.22, ['building']))) return false;
    // Not on the corner of a house: there it stands in the mouth of an alley.
    for (const s of [-1, 1]) { const bx = x - nx * (deep + 0.6) + tx * s * (r + 0.9), bz = z - nz * (deep + 0.6) + tz * s * (r + 0.9); if (!c.inBuilding(bx, bz, y) && c.ray(bx, bz, tx * s, tz * s, 5, y + 1) < 5) return false; }
    return true;
  };
  const bike = (x: number, z: number, nx: number, nz: number, k: number) => {
    if (!free(x, z, nx, nz, 0.95, 0.4)) return false; const rot = Math.atan2(-nx, -nz) + (fraction(k * 7.7) < 0.5 ? Math.PI : 0) + (fraction(k * 3.1) - 0.5) * 0.12, y = c.groundAt(x, z);
    bikes.push({ x, y, z, rot }); take(x, z, 0.95); c.addLedge(x - nx * 0.44, y, z - nz * 0.44, nx, nz, 0.85, 0.58, 1.05); return true;
  };
  for (const s of shops) {
    const k = fraction(s.x * 0.173 + s.z * 0.319), door = fraction(Math.fround(s.seed) * 97.3) < 0.5 ? -1 : 1, rx = s.nz, rz = -s.nx, at = (r: number, o: number): XZ => [s.x + rx * r + s.nx * o, s.z + rz * r + s.nz * o];
    // The shader counts panes along the wall; the board stands beside the door and the bicycles at the other end.
    if (k < 0.2) { const [x, z] = at(door * (s.len / 2 - 2.1), 0.45); if (free(x, z, s.nx, s.nz, 0.4, 0.4)) { const rot = Math.atan2(s.nx, s.nz) + Math.PI / 2 + (k - 0.1) * 1.4, y = c.groundAt(x, z); chalk.push({ x, y, z, rot }); take(x, z, 0.5); c.addLedge(x - s.nx * 0.45, y, z - s.nz * 0.45, s.nx, s.nz, 0.3, 0.68, 0.95); } }
    if (fraction(k * 13.7) < 0.3) for (const e of [-1, 1]) { const [x, z] = at(door * (s.len / 2 - 0.95) + e * 0.95, 0.38); if (Math.abs(door * (s.len / 2 - 0.95) + e * 0.95) > s.len / 2 - 0.1 || !free(x, z, s.nx, s.nz, 0.32, 0.4)) continue; planters.push({ x, y: c.groundAt(x, z), z, rot: Math.atan2(-s.nx, -s.nz) }); take(x, z, 0.45); c.addLedge(x - s.nx * 0.38, c.groundAt(x, z), z - s.nz * 0.38, s.nx, s.nz, 0.3, 0.68, 2); }
    const n = Math.floor(fraction(k * 29.3) * 3.2); for (let i = 0; i < n && s.len > 5; i++) { const [x, z] = at(-door * (s.len / 2 - 1.2 - i * 2), 0.44); bike(x, z, s.nx, s.nz, k + i * 0.37); }
  }
  // Elsewhere in the city a bicycle or two against the facade, every twenty metres or so.
  for (const s of data.streets) {
    if (s.kind === 'water') continue; let left = 6 + fraction(s.line[0][0] * 0.37) * 14;
    for (let i = 1; i < s.line.length; i++) {
      const [ax, az] = s.line[i - 1], [bx, bz] = s.line[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
      for (; left < l; left += 13 + fraction(left * 0.77 + ax * 0.13) * 20) {
        const x = ax + dx * left, z = az + dz * left, k = fraction(x * 0.531 + z * 0.273), side = k < 0.5 ? 1 : -1, nx = -dz * side, nz = dx * side, y = c.groundAt(x, z);
        const d = c.ray(x, z, nx, nz, 13, y + 1); if (!(d < 12.5) || d < 1.2) continue; const w = c.nearest(x + nx * (d - 0.3), z + nz * (d - 0.3), 0.8, ['building']); if (!w) continue;
        const tx = -w.nz, tz = w.nx, n = 1 + Math.floor(fraction(k * 17.3) * 2.6); for (let j = 0; j < n; j++) bike(w.px + w.nx * 0.44 + tx * j * 2, w.pz + w.nz * 0.44 + tz * j * 2, w.nx, w.nz, k + j * 0.29);
      }
      left -= l;
    }
  }
  return { bikes, planters, chalk };
}

/** Leads a closed route past the counter of a stall in a wide curve, for whoever skates there. */
function around(r: number[], s: Spot): number[] {
  const cs = Math.cos(s.rot), sn = Math.sin(s.rot), out: number[] = [];
  for (let i = 0; i < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], bx = r[(i + 2) % r.length], bz = r[(i + 3) % r.length], l = Math.hypot(bx - ax, bz - az), near = Math.hypot(ax - s.x, az - s.z) < 14 + l, n = near ? Math.max(1, Math.ceil(l)) : 1;
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, u = (x - s.x) * cs - (z - s.z) * sn, v = (x - s.x) * sn + (z - s.z) * cs;
      const push = near && v > -2 && v < 5 ? (5 - v) * (1 - THREE.MathUtils.smoothstep(Math.abs(u), 3.5, 11)) : 0; out.push(x + sn * push, z + cs * push);
    }
  }
  return out;
}
/** Stalls with eierballen: on the ice with their back to the quay, and on the squares. Clear of the lines that people walk along; the skaters are led around the counter, in data.routes. */
export function placeStalls(data: Pick<WorldData, 'streets' | 'routes' | 'iceY'>, c: Collision): { stalls: Spot[]; zopie: Spot[]; light: LightSource[]; people: Bystander[] } {
  const lines = data.streets.filter((s) => s.kind !== 'water').map((s) => s.line);
  const away = (x: number, z: number) => {
    let d = Infinity; for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az; if (Math.min(Math.hypot(ax - x, az - z), Math.hypot(l[i][0] - x, l[i][1] - z)) > 12 + Math.hypot(dx, dz)) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z));
    }
    return d;
  };
  const stalls: Spot[] = [], zopie: Spot[] = [], light: LightSource[] = [], people: Bystander[] = [];
  for (const { at: [ax, az], ice, koek } of [{ at: [-192, 1], ice: true }, { at: [673, -228], ice: true }, { at: [137, 583], ice: true }, { at: [459, -216], ice: false }, { at: [130, -10], ice: false },
    { at: [-215, -55], ice: true, koek: true }, { at: [-290, -345], ice: true, koek: true }, { at: [700, -150], ice: true, koek: true }, { at: [230, 570], ice: true, koek: true }] as { at: XZ; ice: boolean; koek?: boolean }[]) {
    let best: Spot | null = null, score = Infinity;
    for (let i = 0; i < 700; i++) { // a spiral around the place
      const r = Math.sqrt(i) * 1.7, a = i * 2.39996, qx = ax + Math.cos(a) * r, qz = az + Math.sin(a) * r; let x = qx, z = qz, rot = 0; if (r >= score) break;
      if (c.inWater(qx, qz) !== ice || !c.inArea(qx, qz)) continue;
      const w = c.nearest(qx, qz, ice ? 9 : 16, ice ? ['quay'] : ['building']); if (!w) continue; rot = Math.atan2(w.nx, w.nz);
      if (ice) { x = w.px + w.nx * 1.4; z = w.pz + w.nz * 1.4; }
      const cs = Math.cos(rot), sn = Math.sin(rot), to = (u: number, v: number): XZ => [x + u * cs + v * sn, z - u * sn + v * cs], y = ice ? data.iceY : c.groundAt(x, z);
      const room = to(0, 0.9), kinds: WallKind[] = ['object', 'low', 'end', 'edge', ...(ice ? [] : ['quay', 'building'] as const)];
      if ((!ice && away(...room) < 3.2) || [-1.7, 0, 1.7].some((u) => [-0.2, 1.8].some((v) => c.nearest(...to(u, v), ice ? 1.05 : 2, kinds)))) continue;
      const corners = [to(-2.5, -1.1), to(2.4, -1.1), to(2.4, 3.2), to(-2.5, 3.2)]; if (corners.some(([u, v]) => c.inWater(u, v) !== ice || c.inBuilding(u, v, y) || (!ice && Math.abs(c.groundAt(u, v) - y) > 0.1))) continue;
      if (ice && [-1.6, 0, 1.6].some((u) => c.ray(...to(u, 1.2), sn, cs, 7, y + 0.5, ['building', 'object']) < 7)) continue; // not behind a boat
      if (ice && c.floor(x, z, y).ceiling < Infinity) continue; // not below a bridge
      score = Math.hypot(x - ax, z - az); best = { x, y, z, rot };
    }
    if (!best) continue;
    const { x, y, z, rot } = best, cs = Math.cos(rot), sn = Math.sin(rot), to = (u: number, v: number): XZ => [x + u * cs + v * sn, z - u * sn + v * cs], stand = (u: number, v: number, yaw: number) => { const [px, pz] = to(u, v); people.push({ x: px, y, z: pz, yaw }); };
    // Twee kramen op dezelfde plek kan niet.
    if ([...stalls, ...zopie].some((s) => Math.hypot(s.x - x, s.z - z) < 12)) continue;
    (koek ? zopie : stalls).push(best); c.addOutline([to(-2.45, -1.1), to(2.3, -1.1), to(2.3, 1.15), to(1.7, 0.95), to(-1.65, 0.95), to(-2.45, 1.45)], y, 2.6);
    // Filled up inside, so that nobody steps off the quay into the stall.
    for (const v of [-0.6, 0.2]) c.addOutline([to(-2.45, v), to(2.3, v), to(2.3, v + 0.4), to(-2.45, v + 0.4)], y, 2.6);
    stand(0.1, -0.25, rot + Math.PI); stand(-0.55, 1.6, rot + 0.12); stand(0.35, 1.75, rot - 0.2); // behind the counter, and waiting in front of it
    if (ice) data.routes = data.routes.map((r) => around(r, best!));
    const [lx, lz] = to(0, 1.4); light.push({ x: lx, y: y + 2, z: lz, power: 1.6, reach: 9 });
  }
  return { stalls, zopie, light, people };
}

/** Busier than an ordinary street? */
export const crowding = (name: string) => (SHOPPING.includes(name) || SQUARES.includes(name) ? 8 : 1);
/** People who stand still: talking in small groups on the squares, looking in at a shop window, watching the skaters from the quay. They are not solid: they step aside for the player, see people.ts. */
export function placeBystanders(data: Pick<WorldData, 'streets'>, shops: Shop[], c: Collision): Bystander[] {
  const out: Bystander[] = [], groups: XZ[] = [];
  const open = (x: number, z: number, r: number) => { const y = c.groundAt(x, z); return c.inArea(x, z) && !c.inWater(x, z) && !c.inBuilding(x, z, y) && !c.nearest(x, z, r, ['building', 'object', 'low', 'end', 'edge', 'quay']); };
  const stand = (x: number, z: number, yaw: number) => { const y = c.floor(x, z, c.groundAt(x, z) + 0.3).y; out.push({ x, y, z, yaw }); };
  const group = (x: number, z: number, n: number, k: number) => { groups.push([x, z]); const r = n === 2 ? 0.46 : 0.62; for (let i = 0; i < n; i++) { const a = k * 6.28 + (i * 6.283) / n + (fraction(k * 9.1 + i * 0.37) - 0.5) * 0.35, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; stand(px, pz, a + (fraction(k * 5.3 + i * 0.61) - 0.5) * 0.5); } };
  for (const [x0, z0, x1, z1, n] of [[318, -238, 402, -158, 15], [100, -62, 236, 26, 14], [-50, 40, 40, 104, 7], [440, -232, 478, -200, 5]] as const) { // Grote Markt, Vismarkt, A-Kerkhof, Nieuwe Markt
    for (let i = 0, placed = 0; i < 400 && placed < n; i++) { const x = x0 + (x1 - x0) * fraction(i * 0.7548777 + 0.31), z = z0 + (z1 - z0) * fraction(i * 0.5698403 + 0.17); if (!open(x, z, 2.5) || groups.some((g) => Math.hypot(g[0] - x, g[1] - z) < 8.5)) continue; group(x, z, 2 + Math.floor(fraction(i * 0.381) * 2.7), fraction(i * 0.618)); placed++; }
  }
  for (const s of shops) { // window shoppers
    const k = fraction(s.x * 0.291 + s.z * 0.117); if (k > 0.13) continue; const door = fraction(Math.fround(s.seed) * 97.3) < 0.5 ? -1 : 1, u = -door * s.len * 0.12, x = s.x + s.nz * u + s.nx * 1.2, z = s.z - s.nx * u + s.nz * 1.2;
    if (!open(x, z, 0.75) || c.ray(x, z, s.nx, s.nz, 5, c.groundAt(x, z) + 1) < 3.4 || groups.some((g) => Math.hypot(g[0] - x, g[1] - z) < 6)) continue; groups.push([x, z]); const yaw = Math.atan2(s.nx, s.nz); stand(x, z, yaw + 0.15);
    if (k > 0.05) { const px = x + s.nz * 0.62, pz = z - s.nx * 0.62; if (open(px, pz, 0.5)) stand(px, pz, yaw + 0.5); }
  }
  for (const s of data.streets) { // on the quay, looking at the ice
    if (s.kind === 'water') continue; let left = 12;
    for (let i = 1; i < s.line.length; i++) {
      const [ax, az] = s.line[i - 1], [bx, bz] = s.line[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
      for (; left < l; left += 23) {
        const x = ax + ((bx - ax) * left) / l, z = az + ((bz - az) * left) / l, k = fraction(x * 0.417 + z * 0.233); if (k > 0.45) continue; const q = c.nearest(x, z, 13, ['quay']); if (!q) continue;
        const px = q.px + q.nx * 1.0, pz = q.pz + q.nz * 1.0; if (c.inWater(px, pz) || !c.inWater(q.px - q.nx * 0.8, q.pz - q.nz * 0.8) || c.inBuilding(px, pz, c.groundAt(px, pz)) || c.nearest(px, pz, 1.4, ['object', 'building', 'low']) || groups.some((g) => Math.hypot(g[0] - px, g[1] - pz) < 25)) continue;
        groups.push([px, pz]); const yaw = Math.atan2(q.nx, q.nz); stand(px, pz, yaw); if (k < 0.3) stand(px - q.nz * 0.7, pz + q.nx * 0.7, yaw - 0.35);
      }
      left -= l;
    }
  }
  return out;
}

/** Strings of lights over the shopping streets, from facade to facade, every 17 metres, and the light they give. */
export function placeFestoons(data: Pick<WorldData, 'streets'>, c: Collision, cables: { x: number; z: number }[]): { strings: Strings; light: LightSource[] } {
  const strings: Strings = [], light: LightSource[] = [], done: XZ[] = [...cables.map((l): XZ => [l.x, l.z])]; let n = 0;
  for (const s of data.streets) {
    if (!SHOPPING.includes(s.name)) continue; let left = 9, step = 17;
    for (let i = 1; i < s.line.length; i++) {
      const [ax, az] = s.line[i - 1], [bx, bz] = s.line[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
      for (; left < l; left += step) {
        step = 3;
        const x = ax + dx * left, z = az + dz * left, g = c.groundAt(x, z); let y = 0; if (c.inWater(x, z) || c.inBuilding(x, z, g) || done.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)) continue;
        // Slightly askew is fine: the shortest way across near the square one.
        let p = 0, q = 0, ox = 0, oz = 0, least = 17; for (const h of [5.6, 4.7]) for (const a of [0, 0.15, -0.15, 0.3, -0.3]) { const nx = -dz * Math.cos(a) - dx * Math.sin(a), nz = dx * Math.cos(a) - dz * Math.sin(a), u = c.ray(x, z, nx, nz, 13, g + h), v = c.ray(x, z, -nx, -nz, 13, g + h); if (u + v < least && u > 0.8 && v > 0.8) { least = u + v; p = u; q = v; ox = nx; oz = nz; y = g + h; } }
        if (!p || least < 4) continue; done.push([x, z]); step = 17; const sag = 0.35 + least * 0.04, mx = x + (ox * (p - q)) / 2, mz = z + (oz * (p - q)) / 2;
        strings.push({ from: [x + ox * p, y, z + oz * p], to: [x - ox * q, y, z - oz * q], sag, star: n++ % 2 === 0 });
        for (const t of [-0.25, 0.25]) light.push({ x: mx + ox * least * t, y: y - sag, z: mz + oz * least * t, power: 0.75, reach: 11 });
      }
      left -= l;
    }
  }
  return { strings, light };
}

/** Snow shovelled together around a mast: a steep, lumpy pile with a few loose clods at its foot. */
function snowHeap(x: number, y: number, z: number, r: number, h: number, seed: number): THREE.BufferGeometry[] {
  const rings = 11, sides = 30, pos: number[] = [], uv: number[] = [], idx: number[] = [], lump = (a: number, t: number) => Math.sin(a * 3 + seed * 1.7) * 0.10 + Math.sin(a * 5 + t * 9 + seed * 4.1) * 0.06 + Math.sin(a * 8 - t * 17 + seed * 2.3) * 0.045;
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= sides; k++) {
    const t = i / rings, a = (k / sides) * Math.PI * 2, w = Math.min(1, t * 3), q = r * t * (1 + lump(a, 0) * 1.1), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q;
    const s = Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), 0.85); pos.push(px, y - 0.05 + h * s * (1 + lump(a, t) * w * 1.6), pz); uv.push(px, pz);
  }
  for (let i = 0; i < rings; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const pile = new THREE.BufferGeometry(); pile.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pile.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pile.setIndex(idx); pile.computeVertexNormals();
  const out = [pile];
  for (let i = 0; i < 6; i++) {
    const a = fraction(seed * 0.37 + i * 0.618) * Math.PI * 2, d = r * (0.95 + 0.3 * fraction(seed * 0.71 + i * 0.41)), c = 0.05 + 0.08 * fraction(seed * 0.53 + i * 0.77);
    out.push(new THREE.SphereGeometry(c, 7, 5).scale(1.2, 0.8, 1).rotateY(a * 3).translate(x + Math.cos(a) * d, y + c * 0.45, z + Math.sin(a) * d));
  }
  return out;
}

/** A tent of lights over the Grote Markt: strings from the Christmas tree to a ring of masts, each standing in a heap of swept snow. */
export function placeCanopy(c: Collision, snow: THREE.Material): { strings: Strings; light: LightSource[]; masts: THREE.Object3D } {
  const [tx, tz] = [373, -198], n = 10, ground = c.groundAt(tx, tz), tops: ([number, number, number] | null)[] = [], strings: Strings = [], light: LightSource[] = [], wood: THREE.BufferGeometry[] = [], heaps: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    let top: [number, number, number] | null = null;
    for (const r of [29, 26, 31, 23]) for (const da of [0, 0.09, -0.09]) {
      if (top) break; const a = (i / n) * Math.PI * 2 + 0.2 + da, x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r * 0.92, y = c.groundAt(x, z);
      if (c.inWater(x, z) || c.inBuilding(x, z, y) || c.nearest(x, z, 2.2, ['building', 'object', 'quay', 'edge'])) continue;
      top = [x, y + 5.7, z]; c.addRound(x, y, z, 0.95);
      wood.push(new THREE.CylinderGeometry(0.055, 0.085, 5.9, 8).translate(x, y + 2.95, z), new THREE.SphereGeometry(0.1, 8, 6).translate(x, y + 5.95, z));
      heaps.push(...snowHeap(x, y, z, 0.95 + 0.3 * fraction(i * 0.618), 0.62 + 0.2 * fraction(i * 0.41), i));
    }
    tops.push(top);
  }
  tops.forEach((t, i) => {
    if (!t) return; const a = Math.atan2(t[2] - tz, t[0] - tx), from: [number, number, number] = [tx + Math.cos(a) * 1.5, ground + 10.6, tz + Math.sin(a) * 1.5]; strings.push({ from, to: t, sag: 1.5 });
    for (const f of [0.42, 0.68, 0.92]) light.push({ x: from[0] + (t[0] - from[0]) * f, y: Math.min(6.2, from[1] - ground + (t[1] - from[1]) * f - 6 * f * (1 - f)) + ground, z: from[2] + (t[2] - from[2]) * f, power: 0.8, reach: 12 });
    const next = tops[(i + 1) % n]; if (next) { strings.push({ from: t, to: next, sag: 0.8 }); light.push({ x: (t[0] + next[0]) / 2, y: (t[1] + next[1]) / 2 - 0.8, z: (t[2] + next[2]) / 2, power: 0.7, reach: 11 }); }
  });
  const masts = new THREE.Group(); masts.name = 'lichtmasten';
  if (wood.length) { const m = new THREE.Mesh(mergeGeometries(wood)!, new THREE.MeshStandardMaterial({ color: 0x1c2422, roughness: 0.6 })), h = new THREE.Mesh(mergeGeometries(heaps)!, snow); m.castShadow = h.castShadow = h.receiveShadow = true; masts.add(m, h); }
  return { strings, light, masts };
}

/** Smoke rises from roughly one roof in twenty. */
export function placeSmoke(data: Pick<WorldData, 'buildings'>, hidden: Set<number>): { x: number; y: number; z: number }[] {
  return data.buildings.flatMap((b, i) => {
    if (i % 19 !== 4 || hidden.has(i) || b.t - b.g > 22 || b.t - b.g < 6) return []; const r = b.r[0]; let x = 0, z = 0; for (let k = 0; k < r.length; k += 2) { x += r[k]; z += r[k + 1]; }
    return [{ x: (x / r.length) * 2, y: b.t + 0.3, z: (z / r.length) * 2 }];
  });
}
