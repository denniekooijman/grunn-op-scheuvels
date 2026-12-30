// Aankleding van de pleinen: kerstboom, kramen, terras, fietsen, lantaarns, banken, sneeuwhopen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, ball, rng, V, type RGB } from './kit';

export const PARTY = [0xffcf7a, 0xffc463, 0xff6a4a, 0xffe0a0, 0x7fc4ff];
export const WARM = [0xffcf7a, 0xffd994, 0xffc463];

/** Grote kerstboom: takken als gebogen, besneeuwde waaiers in lagen. */
export function christmasTree(b: Builder, x: number, z: number, h: number, seed = 1): void {
  const r = rng(seed), R = h * 0.27, layers = Math.round(h * 1.7);
  b.cylinder('trim', x, 0, h * 0.95, z, h * 0.022, 0.03, 7, 0x4a3424);
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1), y = h * (0.1 + 0.86 * t), rad = R * Math.pow(1 - t, 0.85) + 0.18, n = Math.max(6, Math.round(9 + rad * 5));
    for (let k = 0; k < n; k++) {
      const a = (k + r() * 0.7 + i * 0.5) / n * Math.PI * 2, L = rad * (0.82 + r() * 0.3), dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x);
      const wd = 0.14 + L * 0.17, dropM = L * 0.14, dropE = L * 0.42 + 0.05;
      const c = V(x, y, z), m = c.clone().addScaledVector(dir, L * 0.55).add(V(0, -dropM, 0)), e = c.clone().addScaledVector(dir, L).add(V(0, -dropE, 0));
      const l = m.clone().addScaledVector(side, wd).add(V(0, -0.08 - L * 0.07, 0)), q = m.clone().addScaledVector(side, -wd).add(V(0, -0.08 - L * 0.07, 0));
      tri(b, 'trim', [[c, l, m], [c, m, q], [l, e, m], [m, e, q]], [0x1c3b24, 0x234a2c, 0x18331f][k % 3], true);
      if (r() < 0.72) { const up = V(0, 0.05, 0), s = 0.72; const f = (p: THREE.Vector3) => m.clone().lerp(p, s).add(up); tri(b, 'snow', [[f(c), m.clone().add(V(0, 0.09, 0)), f(l)], [f(c), f(q), m.clone().add(V(0, 0.09, 0))], [f(l), m.clone().add(V(0, 0.09, 0)), f(e)], [m.clone().add(V(0, 0.09, 0)), f(q), f(e)]], 0xffffff, true); }
      if (r() < 0.75) b.bulb(e.clone().add(V(0, 0.02, 0)), 0.055, WARM[k % 3]);
      if (r() < 0.12) { b.rod('trim', e, V(e.x, e.y - 0.09, e.z), 0.008, 0xc8b27a, 3); const g = new THREE.IcosahedronGeometry(0.13, 1); g.translate(e.x, e.y - 0.1, e.z); b.add('glass', g, [0xc0251f, 0xd0a23a][k % 2]); }
    }
  }
  star(b, x, h * 0.99, z, 0.55);
  b.cylinder('trim', x, 0, 0.55, z, 1.25, 1.15, 12, 0x5d5a55); b.cylinder('snow', x, 0.55, 0.68, z, 1.18, 0.95, 12);
}
function tri(b: Builder, mat: 'trim' | 'snow', t: THREE.Vector3[][], color: RGB, both: boolean): void {
  const p: number[] = [];
  for (const [a, c, d] of t) { for (const q of [a, c, d]) p.push(q.x, q.y, q.z); if (both) for (const q of [a, d, c]) p.push(q.x, q.y, q.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); b.add(mat, g, color);
}
function star(b: Builder, x: number, y: number, z: number, r: number): void {
  for (const rot of [0, Math.PI / 2]) {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); g.rotateY(rot); g.translate(x, y, z); b.add('bulb', g, 0xffe39a);
  }
}

/** Houten kerstkraam met puntdak, verlichte binnenkant en koopwaar. Voorkant naar +z. */
export function stall(b: Builder, name: string, color: RGB, seed: number): void {
  const r = rng(seed), W = 3, D = 2.2, H = 2.35, wood = 0x6f4a2c, dark = 0x4b2f1b;
  for (const u of [-W / 2, W / 2]) for (const w of [-D / 2, D / 2]) b.box('trim', u - 0.05, u + 0.05, 0, H, w - 0.05, w + 0.05, dark);
  for (let i = 0; i < 7; i++) b.box('trim', -W / 2, W / 2, i * H / 7 + 0.01, (i + 1) * H / 7 - 0.01, -D / 2 - 0.03, -D / 2, i % 2 ? wood : 0x7a5434);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box('trim', s * W / 2 - 0.02, s * W / 2 + 0.02, i * H / 7 + 0.01, (i + 1) * H / 7 - 0.01, -D / 2, D / 2, i % 2 ? wood : 0x7a5434);
  b.box('trim', -W / 2, W / 2, 0, H, -D / 2 - 0.012, -D / 2 + 0.01, dark);
  for (const s of [-1, 1]) b.box('trim', s * W / 2 - 0.008, s * W / 2 + 0.008, 0, H, -D / 2, D / 2, dark);
  b.litPane([[-W / 2 + 0.05, 1], [W / 2 - 0.05, 1], [W / 2 - 0.05, H], [-W / 2 + 0.05, H]], -D / 2 + 0.02, 8 + seed % 8, 0xffe6bf);
  for (let i = 0; i < 9; i++) b.box('trim', -W / 2 + i * W / 9 + 0.01, -W / 2 + (i + 1) * W / 9 - 0.01, 0, 0.92, D / 2 - 0.02, D / 2 + 0.03, i % 2 ? wood : 0x7a5434);
  b.box('trim', -W / 2 - 0.1, W / 2 + 0.1, 0.92, 0.98, D / 2 - 0.55, D / 2 + 0.2, 0x8a6238);
  for (let i = 0; i < 16; i++) { const u = -W / 2 + 0.2 + r() * (W - 0.4), s = 0.07 + r() * 0.1; b.box('trim', u - s, u + s, 0.98, 0.98 + s * (1 + r()), D / 2 - 0.4, D / 2 - 0.4 + s * 2, [0xb33a24, 0xd9a441, 0x3f6b3a, 0xe8dcc0, 0x7b3f6b][i % 5]); }
  // dak
  const ov = 0.35, rise = 0.95, ph = Math.atan2(rise, D / 2 + ov), L = Math.hypot(rise, D / 2 + ov);
  for (const s of [0, Math.PI]) b.move(0, H + rise, 0, s, () => b.at(new THREE.Matrix4().makeRotationX(ph), () => {
    b.box('trim', -W / 2 - 0.25, W / 2 + 0.25, -0.05, 0, 0, L, color);
    b.box('snow', -W / 2 - 0.24, W / 2 + 0.24, 0, 0.11, 0, L - 0.04);
  }));
  b.box('trim', -W / 2 - 0.2, W / 2 + 0.2, H - 0.12, H + 0.2, D / 2 + ov - 0.08, D / 2 + ov - 0.03, dark);
  b.sign(name, 0, H + 0.04, 0.3, D / 2 + ov - 0.02, { bg: '#4b2f1b', fg: '#f6dfa8', font: 'serif' }, W);
  b.lights(V(-W / 2 - 0.2, H - 0.12, D / 2 + ov), V(W / 2 + 0.2, H - 0.12, D / 2 + ov), 0.1, 0.25, PARTY, 0.035);
}

const piles = new Map<number, THREE.BufferGeometry>();
/** Een halve kist fruit of kaas, één keer gebouwd per soort; twee helften in iets andere tinten vormen de stapel. */
function pile(k: number, half: number): THREE.BufferGeometry {
  let g = piles.get(k * 2 + half); if (g) return g; const r = rng(k * 7 + half + 3), parts: THREE.BufferGeometry[] = [];
  for (let n = half; n < 11; n += 2) {
    const top = n > 7, R = (k === 7 ? 0.095 : 0.072) * (0.9 + r() * 0.25), q = ball(1).clone().scale(R, R, R); if (k === 7) q.scale(1, 0.62, 1); if (k === 6) q.scale(0.8, 1.3, 0.8);
    q.rotateY(r() * 6); q.rotateX(r()); parts.push(q.translate(-0.13 + (top ? 0.07 + (n % 3) * 0.08 : (n % 4 < 2 ? 0 : 0.26) + (r() - 0.5) * 0.03), (top ? 1.09 : 1.0) + r() * 0.02, top ? 0.62 + (n - 8) * 0.15 : 0.54 + Math.floor(n / 2) * 0.155));
  }
  piles.set(k * 2 + half, (g = mergeGeometries(parts)!)); return g;
}

/** Marktkraam met gebogen zeil, zoals op de Vismarkt. */
export function marketStall(b: Builder, cA: RGB, cB: RGB, seed: number): void {
  const r = rng(seed), W = 4, D = 2.4, H = 2.3;
  for (const u of [-W / 2, 0, W / 2]) for (const w of [-D / 2, D / 2]) b.rod('trim', V(u, 0, w), V(u, H, w), 0.025, 0x9aa0a4);
  const n = 10, seg = 7;
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) {
    const u0 = -W / 2 - 0.2 + (W + 0.4) * i / n, u1 = -W / 2 - 0.2 + (W + 0.4) * (i + 1) / n;
    const p = (q: number): [number, number] => { const a = q / seg * Math.PI; return [-Math.cos(a) * (D / 2 + 0.4), H + Math.sin(a) * 0.75]; };
    const [w0, v0] = p(k), [w1, v1] = p(k + 1), quad = (o: number) => [V(u0, v0 + o, w0), V(u1, v0 + o, w0), V(u1, v1 + o, w1), V(u0, v1 + o, w1)];
    const [a, c, d, e] = quad(0); tri(b, 'trim', [[a, d, c], [a, e, d]], i % 2 ? cA : cB, true);
    if (k > 0 && k < seg - 1) { const [a2, c2, d2, e2] = quad(0.07); tri(b, 'snow', [[a2, d2, c2], [a2, e2, d2]], 0xffffff, false); }
  }
  b.box('trim', -W / 2, W / 2, 0.82, 0.88, -0.4, D / 2, 0x7c5a38);
  b.box('trim', -W / 2, W / 2, 0.74, 0.82, -0.42, -0.36, 0x4b3b2c);
  for (const s of [-1, 1]) b.box('trim', s * W / 2 - 0.03, s * W / 2 + 0.03, 0.74, 0.82, -0.4, D / 2, 0x4b3b2c);
  for (const u of [-W / 2, 0, W / 2]) b.rod('trim', V(u, 0, -0.38), V(u, 0.82, -0.38), 0.02, 0x7b8286);
  for (let i = 0; i < 8; i++) { // schuin opgezette kisten met groente, fruit en kaas, hoog opgetast
    const u = -W / 2 + 0.28 + i * (W - 0.5) / 7.6, k = (i + seed) % 8, col = [0xd8701f, 0xb8281c, 0x6f9a34, 0xe0b83a, 0x5a2f5e, 0xd9c9a0, 0x3f6b2a, 0xc98a3a][k];
    for (const s of [-1, 1]) b.box('trim', u + s * 0.215 - 0.012, u + s * 0.215 + 0.012, 0.88, 1.05, 0.42, 1.12, 0xa98352);
    b.box('trim', u - 0.22, u + 0.22, 0.88, 1.03, 1.1, 1.125, 0xb99261); b.box('trim', u - 0.2, u + 0.2, 0.88, 0.98, 0.44, 1.1, 0x5d4428);
    for (const half of [0, 1]) { const c = new THREE.Color(col).offsetHSL((r() - 0.5) * 0.04, 0, (half ? 0.03 : -0.03) + (r() - 0.5) * 0.04); b.add('trim', pile(k, half).clone().translate(u, 0, 0), c.getHex()); }
    b.box('trim', u - 0.075, u + 0.075, 1.06, 1.18, 0.4, 0.41, 0x1d2422); // prijsbordje
  }
  // Kleed in plooien langs de voorkant, met een sneeuwrandje op de bak.
  for (let i = 0; i < 20; i++) { const u0 = -W / 2 + (W * i) / 20, d = i % 2 ? 0.018 : 0; b.box('trim', u0, u0 + W / 20, 0.08, 0.84, D / 2 - 0.02, D / 2 + d, Math.floor(i / 2) % 2 ? cA : cB); }
  b.lights(V(-W / 2, H - 0.05, D / 2), V(W / 2, H - 0.05, D / 2), 0.12, 0.5, WARM, 0.055);
}

export function table(b: Builder, seed: number): void {
  const r = rng(seed);
  b.cylinder('trim', 0, 0, 0.72, 0, 0.03, 0.03, 5, 0x23282b); b.cylinder('trim', 0, 0, 0.03, 0, 0.24, 0.2, 8, 0x23282b);
  b.cylinder('trim', 0, 0.72, 0.75, 0, 0.36, 0.36, 12, 0x6a4a2e); b.cylinder('snow', 0, 0.75, 0.8, 0, 0.35, 0.29, 12);
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) { const a = r() * 0.8 + i * 2.2; b.move(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, -a - Math.PI / 2, () => chair(b)); }
}
function chair(b: Builder): void {
  const c = 0x2b3134;
  for (const u of [-0.2, 0.2]) { b.rod('trim', V(u, 0, 0.2), V(u, 0.45, 0.17), 0.013, c, 3); b.rod('trim', V(u, 0, -0.24), V(u, 0.88, -0.2), 0.013, c, 3); }
  b.box('trim', -0.21, 0.21, 0.43, 0.46, -0.2, 0.2, 0xb08a55); b.snow(-0.2, 0.2, 0.46, -0.18, 0.19, 0.06);
  for (const v of [0.58, 0.7, 0.82]) b.box('trim', -0.21, 0.21, v - 0.03, v + 0.03, -0.22, -0.2, 0xb08a55);
}
export function parasol(b: Builder, color: RGB, open = true): void {
  b.cylinder('trim', 0, 0, 2.6, 0, 0.03, 0.03, 6, 0x5b4632); b.box('trim', -0.3, 0.3, 0, 0.09, -0.3, 0.3, 0x6e6c67);
  if (open) { const g = new THREE.ConeGeometry(2, 0.6, 8, 1, true); g.translate(0, 2.65, 0); b.add('trim', g, color); const u = g.clone(); u.translate(0, -0.005, 0); b.add('trim', flip(u), color); const s = new THREE.ConeGeometry(1.86, 0.55, 8, 1, true); s.translate(0, 2.74, 0); b.add('snow', s); b.cylinder('trim', 0, 2.2, 2.37, 0, 2, 2, 8, color, true); }
  else { b.cylinder('trim', 0, 1.0, 2.7, 0, 0.17, 0.05, 7, color); b.cylinder('snow', 0, 2.55, 2.74, 0, 0.08, 0.03, 6); }
}
function flip(g: THREE.BufferGeometry): THREE.BufferGeometry { const n = g.toNonIndexed(); const p = n.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, a[0], a[1], a[2]); } n.computeVertexNormals(); return n; }

/** Gazelle-achtige stadsfiets met sneeuw op zadel en drager. Rijrichting +x. */
export function bike(b: Builder, color: RGB): void {
  const c = 0x17191a, A = V(-0.55, 0.34, 0), F = V(0.55, 0.34, 0), S = V(-0.2, 0.86, 0), H = V(0.36, 0.92, 0), K = V(-0.05, 0.3, 0);
  for (const p of [A, F]) { const g = new THREE.TorusGeometry(0.32, 0.024, 3, 12); g.translate(p.x, p.y, p.z); b.add('trim', g, c); b.rod('trim', p.clone().add(V(0, -0.3, 0)), p.clone().add(V(0, 0.3, 0)), 0.005, 0x9a9a9a, 3); b.rod('trim', p.clone().add(V(-0.3, 0, 0)), p.clone().add(V(0.3, 0, 0)), 0.005, 0x9a9a9a, 3); }
  for (const [p, q] of [[A, K], [K, S], [K, H], [A, S], [H, F], [S, V(0.38, 0.8, 0)]]) b.rod('trim', p, q, 0.017, color, 4);
  b.rod('trim', H, V(0.32, 1.08, 0), 0.014, 0xaaaaaa); b.rod('trim', V(0.25, 1.1, -0.27), V(0.25, 1.1, 0.27), 0.014, 0x202020);
  b.box('trim', -0.36, -0.1, 0.9, 0.96, -0.08, 0.08, 0x1c1512); b.box('snow', -0.37, -0.09, 0.96, 1.03, -0.085, 0.085);
  b.box('trim', -0.85, -0.35, 0.7, 0.72, -0.07, 0.07, c); b.box('snow', -0.85, -0.36, 0.72, 0.79, -0.075, 0.075);
}
export function bikeRow(b: Builder, n: number, seed: number): void {
  const r = rng(seed);
  for (let i = 0; i < n; i++) b.move((i - (n - 1) / 2) * 0.55 + (r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.2, (r() < 0.5 ? 1 : -1) * Math.PI / 2 + (r() - 0.5) * 0.25, () => bike(b, [0x1e2a24, 0x20242c, 0x5a1f1f, 0x26415c, 0x2a2a2a][Math.floor(r() * 5)]));
}
/** Klassieke lantaarn met kerstkrans. */
export function lamp(b: Builder, wreathed = true): void {
  const c = 0x18231f;
  b.cylinder('trim', 0, 0, 0.7, 0, 0.16, 0.11, 8, c); b.cylinder('trim', 0, 0.7, 3.6, 0, 0.065, 0.045, 8, c); b.cylinder('trim', 0, 3.55, 3.68, 0, 0.05, 0.17, 6, c);
  b.cylinder('bulb', 0, 3.68, 4.12, 0, 0.13, 0.21, 6, 0xffd58a); b.cylinder('trim', 0, 4.12, 4.36, 0, 0.27, 0.05, 6, c); b.cylinder('snow', 0, 4.2, 4.42, 0, 0.22, 0.03, 6);
  if (wreathed) { const g = new THREE.TorusGeometry(0.27, 0.07, 5, 12); g.translate(0, 2.9, 0.08); b.add('trim', g, 0x21412a); for (let i = 0; i < 8; i++) b.bulb(V(Math.cos(i * 0.785) * 0.27, 2.9 + Math.sin(i * 0.785) * 0.27, 0.16), 0.024, WARM[i % 3]); b.box('trim', -0.09, 0.09, 2.52, 2.68, 0.1, 0.16, 0xa81e1e); }
}
export function bench(b: Builder): void {
  for (const u of [-0.8, 0.8]) b.box('trim', u - 0.05, u + 0.05, 0, 0.42, -0.22, 0.22, 0x2a2f31);
  for (const w of [-0.18, 0, 0.18]) b.box('trim', -1, 1, 0.42, 0.47, w - 0.075, w + 0.075, 0x7b5a3a);
  b.snow(-1, 1, 0.47, -0.25, 0.25, 0.1);
}
export function snowHeap(b: Builder, R: number, h: number, seed: number): void {
  const r = rng(seed), g = new THREE.SphereGeometry(R, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  const wob = Array.from({ length: 12 }, () => 0.78 + r() * 0.35);
  for (let i = 0; i < p.count; i++) { const a = ((Math.round(Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI / 6)) % 12) + 12) % 12; p.setXYZ(i, p.getX(i) * wob[a], Math.pow(Math.max(0, p.getY(i) / R), 1.45) * h * 0.78 - 0.02, p.getZ(i) * wob[a]); }
  g.computeVertexNormals(); b.add('snow', g);
}
export function brazier(b: Builder): void {
  b.cylinder('trim', 0, 0.35, 0.85, 0, 0.22, 0.34, 8, 0x1d1a18, true); b.cylinder('trim', 0, 0.35, 0.36, 0, 0.22, 0.22, 8, 0x1d1a18);
  for (let i = 0; i < 3; i++) b.rod('trim', V(Math.cos(i * 2.1) * 0.2, 0.4, Math.sin(i * 2.1) * 0.2), V(Math.cos(i * 2.1) * 0.3, 0, Math.sin(i * 2.1) * 0.3), 0.02, 0x1d1a18);
  for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(0.09, 0.3 + (i % 3) * 0.12, 5); g.translate(Math.cos(i) * 0.14, 0.98, Math.sin(i) * 0.14); b.add('bulb', g, [0xff9a2e, 0xffc24a, 0xff6a1e][i % 3]); }
}

/** Kale stadsboom met besneeuwde takken en lichtsnoeren rond stam en kroon. */
export function bareTree(b: Builder, h: number, seed: number): void {
  const r = rng(seed), bark = 0x4b4038;
  const grow = (p: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number): void => {
    const e = p.clone().addScaledVector(dir, len), g = new THREE.CylinderGeometry(rad * 0.62, rad, len, depth > 2 ? 6 : 3, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)); const m = p.clone().lerp(e, 0.5); g.translate(m.x, m.y, m.z); b.add('trim', g, bark);
    if (depth < 3 && Math.abs(dir.y) < 0.8) { const s = V(-dir.z, 0, dir.x).normalize().multiplyScalar(rad * 0.8), up = V(0, rad * 0.9, 0); const q = [p.clone().add(up).sub(s), p.clone().add(up).add(s), e.clone().add(up).add(s.clone().multiplyScalar(0.6)), e.clone().add(up).sub(s.clone().multiplyScalar(0.6))]; tri(b, 'snow', [[q[0], q[1], q[2]], [q[0], q[2], q[3]]], 0xffffff, true); }
    const n = depth >= 3 ? 1 : Math.max(1, Math.round(len / 0.7)); for (let i = 1; i <= n; i++) b.bulb(p.clone().lerp(e, i / n).add(V(0, -rad * 0.4, 0.02)), 0.045, WARM[i % 3]);
    if (!depth) return;
    const k = depth >= 3 ? 5 : 3, spin = r() * 6;
    for (let i = 0; i < k; i++) { const a = spin + i / k * Math.PI * 2 + r() * 0.5, t = 0.45 + r() * 0.4, d = dir.clone().multiplyScalar(0.8).add(V(Math.cos(a) * t, 0.28, Math.sin(a) * t)).normalize(); grow(p.clone().lerp(e, i === 0 ? 1 : 0.72 + r() * 0.26), d, len * (0.6 + r() * 0.18), rad * 0.55, depth - 1); }
  };
  grow(V(0, 0, 0), V(0, 1, 0), h * 0.34, h * 0.02, 3);
  for (let i = 0; i < 26; i++) { const a = i * 0.9; b.bulb(V(Math.cos(a) * h * 0.021, 0.5 + i * h * 0.012, Math.sin(a) * h * 0.021), 0.04, WARM[i % 3]); }
  b.cylinder('snow', 0, 0, 0.09, 0, 0.8, 0.5, 9);
}
