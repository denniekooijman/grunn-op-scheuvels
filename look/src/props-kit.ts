import * as THREE from 'three';
import { photoUniforms } from './photo';
import { NOISE_GLSL, WARM, rng, shared } from './shared';

/** Materiaal per onderdeel; alles belandt als vertexdata in één mesh met één materiaal. */
export interface Mat {
  /** kleur */ c: string; /** ruwheid */ r?: number; /** metaal */ m?: number; /** gloed (x uLamps) */ e?: number;
  p?: 'plain' | 'wood' | 'paint' | 'cloth' | 'straw' | 'snow' | 'planks' | 'glass' | 'stripes';
  /** Sneeuw op vlakken die omhoog wijzen (standaard aan). */ s?: boolean;
}
const PATTERNS = ['plain', 'wood', 'paint', 'cloth', 'straw', 'snow', 'planks', 'glass', 'stripes'];
export const SNOW: Mat = { c: '#eef2f8', r: 0.86, p: 'snow' };
export type V3 = [number, number, number];
const v3 = (a: V3 | THREE.Vector3) => (Array.isArray(a) ? new THREE.Vector3(a[0], a[1], a[2]) : a);

/** Gladde waarderuis op de processor, voor vervormde vormen. */
export function noise2(x: number, y: number, seed = 0) {
  const h = (i: number, j: number) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

export type Cell = 'win0' | 'win1' | 'win2' | 'win3' | 'dark' | 'board' | 'sign' | 'name0' | 'name1' | 'name2' | 'port';
const CELLS: Record<Cell | 'white', [number, number, number, number]> = {
  win0: [0, 0, 256, 256], win1: [256, 0, 256, 256], win2: [512, 0, 256, 256], win3: [768, 0, 256, 256],
  board: [0, 256, 256, 384], sign: [256, 256, 768, 128], name0: [256, 384, 384, 64], name1: [640, 384, 384, 64], name2: [256, 448, 384, 64],
  dark: [640, 448, 192, 192], port: [832, 448, 128, 128], white: [256, 576, 64, 64],
};
const S = 1024;

/** Stapelt onderdelen op tot één geometrie. */
export class Kit {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private uv: number[] = []; private mat: number[] = []; private grain: number[] = []; private idx: number[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  readonly rand: () => number;
  /** d = detail 0..1; onder 0,5 vallen afschuiningen en kleine onderdelen weg. */
  constructor(readonly d = 1, seed = 1) { this.rand = rng(seed * 7919 + 13); }
  get fine() { return this.d >= 0.5; }
  seg(n: number, min = 3) { return Math.max(min, Math.round(n * (this.fine ? 1 : 0.5))); }
  pick<T>(a: T[]) { return a[Math.floor(this.rand() * a.length)]; }

  at(x: number, y: number, z: number, fn: () => void, rx = 0, ry = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); fn(); this.stack.pop();
  }
  /** Ruwe toevoeging: posities, normalen, vlakken; `g` = nerfrichting (m langs, m dwars). */
  raw(p: number[], n: number[], idx: number[], m: Mat, g: number[], uv?: number[]) {
    const M = this.stack[this.stack.length - 1], N = new THREE.Matrix3().getNormalMatrix(M), a = new THREE.Vector3(), base = this.pos.length / 3, c = new THREE.Color(m.c), w = CELLS.white;
    const id = PATTERNS.indexOf(m.p ?? 'plain') + (m.s === false ? 0 : 0.5), tint = 0.94 + this.rand() * 0.12, off = this.rand() * 40;
    for (let i = 0; i < p.length; i += 3) {
      a.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); this.pos.push(a.x, a.y, a.z);
      a.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(N).normalize(); this.nor.push(a.x, a.y, a.z);
      this.col.push(c.r * tint, c.g * tint, c.b * tint); this.mat.push(m.r ?? 0.7, m.m ?? 0, m.e ?? 0, id);
      const k = (i / 3) * 2; this.grain.push(g[k] + off, g[k + 1] + off * 0.37);
      if (uv) this.uv.push(uv[k], uv[k + 1]); else this.uv.push((w[0] + 32) / S, 1 - (w[1] + 32) / S);
    }
    for (const i of idx) this.idx.push(i + base);
  }
  /** Doos met zachte randen: 44 driehoeken, normalen lopen over de afschuining. */
  box(w: number, h: number, l: number, x: number, y: number, z: number, m: Mat, o: { b?: number; rx?: number; ry?: number; rz?: number } = {}) {
    const H = [w / 2, h / 2, l / 2], b = this.fine ? Math.min(o.b ?? 0.012, Math.min(...H) * 0.8) : 0, p: number[] = [], n: number[] = [], g: number[] = [], id: number[] = [];
    const L = H[0] >= H[1] && H[0] >= H[2] ? 0 : H[1] >= H[2] ? 1 : 2, P = (L + 1) % 3, Q = (L + 2) % 3;
    const V = (c: number, a: number) => c * 3 + a, sg = (c: number, a: number) => ((c >> a) & 1 ? 1 : -1);
    for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
      const q = [0, 1, 2].map((k) => sg(c, k) * (H[k] - (k === a ? 0 : b))), nn = [0, 0, 0]; nn[a] = sg(c, a); p.push(...q); n.push(...nn);
      g.push(q[L], q[P] + q[Q] + 0.31 * a);
    }
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
    const tri = (i: number, j: number, k: number) => {
      A.fromArray(p, i * 3); B.fromArray(p, j * 3); C.fromArray(p, k * 3); B.sub(A).cross(C.sub(A)); D.fromArray(n, i * 3); A.fromArray(n, j * 3); D.add(A); A.fromArray(n, k * 3); D.add(A);
      if (B.dot(D) >= 0) id.push(i, j, k); else id.push(i, k, j);
    };
    for (let a = 0; a < 3; a++) { const u = 1 << (a + 1) % 3, v = 1 << (a + 2) % 3; for (const s of [0, 1 << a]) { const q = [s, s + u, s + u + v, s + v].map((c) => V(c, a)); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } }
    if (b > 0) {
      for (let c = 0; c < 3; c++) { const a = (c + 1) % 3, e = (c + 2) % 3, k = 1 << c; for (let s = 0; s < 4; s++) { const q = (s & 1 ? 1 << a : 0) + (s & 2 ? 1 << e : 0); tri(V(q, a), V(q, e), V(q + k, e)); tri(V(q, a), V(q + k, e), V(q + k, a)); } }
      for (let c = 0; c < 8; c++) tri(V(c, 0), V(c, 1), V(c, 2));
    }
    this.at(x, y, z, () => this.raw(p, n, id, m, g), o.rx, o.ry, o.rz);
  }
  /** Oppervlak fn(u,v) met u,v in 0..1; normalen worden berekend, naden dichtgemaakt. */
  grid(nu: number, nv: number, fn: (u: number, v: number) => V3, m: Mat, o: { flip?: boolean; closeU?: boolean; closeV?: boolean; uv?: Cell; gs?: [number, number] } = {}) {
    const p: number[] = [], id: number[] = [], g: number[] = [], uv: number[] = [], W = nu + 1; const gs = o.gs ?? [1, 1];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); g.push((i / nu) * gs[0], (j / nv) * gs[1]); if (o.uv) uv.push(...cellUv(o.uv, i / nu, j / nv)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (o.flip) id.push(a, c, b, b, c, d); else id.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(id); geo.computeVertexNormals(); const n = Array.from(geo.attributes.normal.array);
    const weld = (a: number, b: number) => { const s = [0, 1, 2].map((k) => n[a * 3 + k] + n[b * 3 + k]), l = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) n[a * 3 + k] = n[b * 3 + k] = s[k] / l; };
    if (o.closeU) for (let j = 0; j <= nv; j++) weld(j * W, j * W + nu); if (o.closeV) for (let i = 0; i <= nu; i++) weld(i, nv * W + i);
    this.raw(p, n, id, m, g, o.uv ? uv : undefined);
  }
  tube(points: (V3 | THREE.Vector3)[], r: number | ((t: number) => number), m: Mat, o: { sides?: number; steps?: number; closed?: boolean; flat?: number; caps?: boolean } = {}) {
    let pts = points.map(v3); const R = typeof r === 'number' ? () => r : r;
    if (o.steps) pts = new THREE.CatmullRomCurve3(pts, o.closed, 'centripetal').getPoints(this.seg(o.steps, 2)); const s = o.sides ? (this.fine ? o.sides : Math.max(3, Math.ceil(o.sides / 2))) : 6, N = pts.length - 1;
    const T = pts.map((_, i) => pts[Math.min(N, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize()); if (o.closed) T[0] = T[N] = pts[1].clone().sub(pts[N - 1]).normalize();
    let u = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > 0.9) u.set(0, 0, 1); u.addScaledVector(T[0], -u.dot(T[0])).normalize(); const f = o.flat ?? 1, p: number[] = [], n: number[] = [], id: number[] = [], g: number[] = []; let len = 0;
    pts.forEach((q, i) => {
      u = u.clone().addScaledVector(T[i], -u.dot(T[i])).normalize(); const w = T[i].clone().cross(u), rr = R(i / N); if (i) len += q.distanceTo(pts[i - 1]);
      for (let k = 0; k <= s; k++) { const a = (k / s) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), nx = u.clone().multiplyScalar(c).addScaledVector(w, d); p.push(q.x + (u.x * c * f + w.x * d) * rr, q.y + (u.y * c * f + w.y * d) * rr, q.z + (u.z * c * f + w.z * d) * rr); n.push(nx.x, nx.y, nx.z); g.push(len, a * rr); }
    });
    for (let i = 0; i < N; i++) for (let k = 0; k < s; k++) { const a = i * (s + 1) + k, b = a + s + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
    if (o.caps && !o.closed) for (const e of [0, N]) { const c = p.length / 3, t = T[e], sg = e ? 1 : -1; p.push(pts[e].x, pts[e].y, pts[e].z); n.push(t.x * sg, t.y * sg, t.z * sg); g.push(0, 0); for (let k = 0; k <= s; k++) { const a = (e * (s + 1) + k) * 3; p.push(p[a], p[a + 1], p[a + 2]); n.push(t.x * sg, t.y * sg, t.z * sg); g.push(p[a], p[a + 2]); } for (let k = 0; k < s; k++) if (e) id.push(c, c + 1 + k, c + 2 + k); else id.push(c, c + 2 + k, c + 1 + k); }
    this.raw(p, n, id, m, g);
  }
  rod(a: V3, b: V3, r: number, m: Mat, sides = 6, caps = false) { this.tube([a, b], r, m, { sides, caps }); }
  /** Draaivorm rond y; profiel van onder naar boven als [straal, hoogte]; hard = facetten met scherpe randen. */
  lathe(prof: [number, number][], x: number, y: number, z: number, m: Mat, seg = 16, o: { hard?: boolean; rot?: number } = {}) {
    const s = o.hard ? seg : this.seg(seg, 5), n = prof.length - 1, R = o.rot ?? 0;
    const ring = (u: number, v: number): V3 => { const i = Math.min(n - 1, Math.floor(v * n + 1e-6)), f = v * n - i, r = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * f, a = R + u * Math.PI * 2; return [Math.sin(a) * r, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f, Math.cos(a) * r]; };
    this.at(x, y, z, () => {
      if (!o.hard) this.grid(s, n, ring, m, { closeU: true, gs: [prof[0][0] * 6, prof[n][1] - prof[0][1]] });
      else for (let k = 0; k < seg; k++) for (let i = 0; i < n; i++) this.grid(1, 1, (u, v) => ring((k + u) / seg, (i + v) / n), m, { gs: [0.2, 0.2] });
    });
  }
  /** Bobbelig pak sneeuw met ronde randen, bodem op y. */
  slab(w: number, l: number, th: number, x: number, y: number, z: number, o: { cell?: number; over?: number; ry?: number; rx?: number; rz?: number; wob?: number } = {}) {
    const q = o.cell ?? 0.35, nu = this.seg(Math.min(40, Math.max(6, w / q)), 3), nv = this.seg(Math.min(40, Math.max(6, l / q)), 3), sd = Math.floor(this.rand() * 999), ov = o.over ?? 0.02, wob = o.wob ?? Math.min(0.05, w * 0.06, l * 0.06);
    const cl = (t: number) => { const a = t * 2 - 1; return Math.sign(a) * (1 - Math.pow(1 - Math.abs(a), 1.7)); };
    const cx = Math.min(0.5, (th * 1.6) / w), cz = Math.min(0.5, (th * 1.6) / l), round = (d: number, c: number) => { const k = Math.max(0, 1 - d / c); return Math.sqrt(Math.max(0, 1 - k * k)); };
    this.at(x, y, z, () => this.grid(nu, nv, (u, v) => {
      const a = cl(u), b = cl(v), e = round(1 - Math.abs(a), cx * 2) * round(1 - Math.abs(b), cz * 2), X = a * (w / 2 + ov), Z = b * (l / 2 + ov), n = noise2(X * 1.7 + 9, Z * 1.7, sd), n2 = noise2(X * 5 + 9, Z * 5, sd + 3) - 0.5;
      return [X + a * a * a * n2 * wob * 2, e * th * (0.72 + 0.5 * n + 0.18 * n2) - (1 - e) * th * 0.16 * n, Z + b * b * b * (n - 0.5) * wob * 2];
    }, SNOW, { flip: true, gs: [w, l] }), o.rx, o.ry, o.rz);
  }
  /** Beschilderd vlak uit de gedeelde atlas, kijkt naar +z. */
  pane(cell: Cell, w: number, h: number, x: number, y: number, z: number, m: Mat, ry = 0, rx = 0) {
    this.at(x, y, z, () => this.grid(1, 1, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0], m, { uv: cell }), rx, ry);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.col, 3); f('uv', this.uv, 2); f('aMat', this.mat, 4); f('aGrain', this.grain, 2);
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); g.computeBoundingSphere(); return g;
  }
}
function cellUv(c: Cell, u: number, v: number): [number, number] { const [x, y, w, h] = CELLS[c]; return [(x + 3 + u * (w - 6)) / S, 1 - (y + h - 3 - v * (h - 6)) / S]; }

let atlas: THREE.Texture | undefined;
/** Eén canvas met ramen, bordjes en krijttekst. */
function propAtlas() {
  if (atlas) return atlas; const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d')!, R = rng(77);
  x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
  const clip = (c: Cell, f: (w: number, h: number) => void) => { const [a, b, w, h] = CELLS[c]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); f(w, h); x.restore(); };
  for (let i = 0; i < 4; i++) clip(`win${i}` as Cell, (w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b9702c'); g.addColorStop(0.45, '#d8913f'); g.addColorStop(1, '#7c421c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const lx = [70, 180, 128, 200][i], ly = [78, 60, 92, 110][i], r = x.createRadialGradient(lx, ly, 4, lx, ly, 150); r.addColorStop(0, 'rgba(255,240,196,1)'); r.addColorStop(0.25, 'rgba(255,205,120,.75)'); r.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h);
    // Kamer: kast met boeken, schilderij, lampenkap.
    x.fillStyle = 'rgba(128,70,34,.7)';
    if (i % 2) { x.fillRect(16, 90, 84, 166); for (let s = 0; s < 4; s++) for (let b = 20; b < 94; b += 7) { x.fillStyle = ['#8a3b22', '#3f5a52', '#b98a4a', '#57324a', '#c9b38a'][Math.floor(R() * 5)]; x.globalAlpha = 0.75; const bh = 24 + R() * 9; x.fillRect(b, 96 + s * 40 + 34 - bh, 5, bh); } x.globalAlpha = 1; }
    else { x.fillRect(150, 100, 66, 48); x.fillStyle = 'rgba(214,160,92,.8)'; x.fillRect(156, 106, 54, 36); x.fillStyle = 'rgba(84,64,60,.75)'; x.fillRect(156, 126, 54, 16); }
    x.strokeStyle = '#4a2814'; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, ly - 18); x.stroke(); x.fillStyle = '#ffe9b8'; x.beginPath(); x.moveTo(lx - 13, ly - 20); x.lineTo(lx + 13, ly - 20); x.lineTo(lx + 28, ly + 8); x.lineTo(lx - 28, ly + 8); x.fill();
    // Gordijnen en planten in silhouet.
    if (i !== 2) for (const s of [0, 1]) for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? 'rgba(236,196,140,.82)' : 'rgba(196,138,84,.86)'; const wd = 7; x.fillRect(s ? w - 42 + k * wd : k * wd, 0, wd, h); }
    x.fillStyle = 'rgba(92,50,26,.92)'; x.fillRect(0, h - 16, w, 16);
    for (let p = 0; p < 3; p++) { const px = 62 + p * 62 + R() * 18, ph = 18 + R() * 12; x.fillStyle = 'rgba(120,58,34,.95)'; x.fillRect(px - 10, h - 16 - ph, 20, ph); x.strokeStyle = 'rgba(62,74,38,.95)'; for (let b = 0; b < 11; b++) { x.lineWidth = 2 + R() * 3; const a = -Math.PI / 2 + (R() - 0.5) * 2.2, L = 22 + R() * 30; x.beginPath(); x.moveTo(px, h - 16 - ph); x.quadraticCurveTo(px + Math.cos(a) * L * 0.5, h - 20 - ph + Math.sin(a) * L, px + Math.cos(a) * L, h - 16 - ph + Math.sin(a) * L * 0.8); x.stroke(); } }
  });
  clip('dark', (w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5a6b86'); g.addColorStop(0.5, '#232c3c'); g.addColorStop(1, '#39475e'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  clip('port', (w, h) => { const g = x.createRadialGradient(64, 54, 4, 64, 64, 70); g.addColorStop(0, '#ffe6b0'); g.addColorStop(1, '#b0662a'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const text = (s: string, px: number, py: number, f: string, c = '#fff', al: CanvasTextAlign = 'center') => { x.font = f; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, px, py); };
  clip('board', (w, h) => {
    x.fillStyle = '#23292a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.035})`; x.beginPath(); x.ellipse(R() * w, R() * h, 20 + R() * 50, 6 + R() * 12, R() * 3, 0, 7); x.fill(); }
    const hand = '"Segoe Print","Bradley Hand","Comic Neue",cursive'; x.save(); x.rotate(-0.02); text('Moi!', 128, 74, `italic 700 78px Georgia,serif`, '#fbf6ea'); x.restore();
    x.strokeStyle = '#e9dcc0'; x.lineWidth = 2; x.beginPath(); x.moveTo(34, 142); x.bezierCurveTo(90, 134, 160, 150, 222, 140); x.stroke();
    [['Eierbal', 'heet!'], ['Mosterdsoep', 'vers'], ['Chocomel', 'warm'], ['Glühwein', 'kruidig'], ['Gron. koek', 'smeuïg']].forEach(([a, b], i) => { text(a, 26, 176 + i * 38, `25px ${hand}`, '#f1ede2', 'left'); text(b, 232, 176 + i * 38, `25px ${hand}`, '#f2c36b', 'right'); });
  });
  clip('sign', (w, h) => { x.fillStyle = '#12603c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#efe6d0'; x.lineWidth = 5; x.strokeRect(12, 12, w - 24, h - 24); text('EIERBALLEN', w / 2, h / 2 + 4, '700 84px Georgia,serif', '#f7efd9'); });
  ['VROUWE GRIETJE', 'DE HUNZE', 'NOORDERZON'].forEach((n, i) => clip(`name${i}` as Cell, (w, h) => { x.fillStyle = '#1d2f2a'; x.fillRect(0, 0, w, h); text(n, w / 2, h / 2 + 2, '700 34px Georgia,serif', '#e8cf95'); }));
  atlas = new THREE.CanvasTexture(cv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; return atlas;
}

export const BUMP_GLSL = /* glsl */ `
vec3 kitBump(vec3 n,vec3 vp,float h){ vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g+n*1e-9); }`;

let mat: THREE.MeshStandardMaterial | undefined;
/** Het ene materiaal voor alle straatmeubels, boten en lantaarns. */
export function propMaterial() {
  if (mat) return mat; mat = new THREE.MeshStandardMaterial({ map: propAtlas(), vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uLamps = shared.uLamps; s.uniforms.uSnow = shared.uSnow;
    s.uniforms.uPhotoOn = photoUniforms.uPhotoOn; s.uniforms.uWoodCol = photoUniforms.uWoodCol; s.uniforms.uWoodNor = photoUniforms.uWoodNor;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aMat; attribute vec2 aGrain; varying vec4 vMat; varying vec2 vGrain; varying vec3 vWP; varying float vUp; varying vec3 vBulb;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 kitM=modelMatrix;
#ifdef USE_INSTANCING
kitM=modelMatrix*instanceMatrix;
#endif
vMat=aMat; vGrain=aGrain; vWP=(kitM*vec4(position,1.)).xyz; vUp=normalize(mat3(kitM)*normal).y; vBulb=(kitM*vec4(0.,3.62,0.,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uLamps,uSnow,uPhotoOn; uniform sampler2D uWoodCol,uWoodNor; const float PROP_WOOD_M=1.8; varying vec4 vMat; varying vec2 vGrain; varying vec3 vWP; varying float vUp; varying vec3 vBulb; ${NOISE_GLSL} ${BUMP_GLSL}
float kFade(float w){ return 1.-smoothstep(.25,.7,w); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gdx=dFdx(vGrain.yx)/PROP_WOOD_M, gdy=dFdy(vGrain.yx)/PROP_WOOD_M;
int kP=int(floor(vMat.w+.01)); float kAllow=step(.25,fract(vMat.w+.01)); float kH=0., kR=vMat.x; vec3 kE=vec3(0.);
float kW=fwidth(vGrain.x)+fwidth(vGrain.y); float kB=vnoise(vWP.xz*1.7+vWP.y*2.3);
if(kP==1||kP==6){ // hout, eventueel met naden tussen planken
  float f=kFade(kW*40.), n=vnoise(vec2(vGrain.x*2.2,vGrain.y*46.)), n2=vnoise(vec2(vGrain.x*7.,vGrain.y*150.));
  diffuseColor.rgb*=mix(1.,.68+.44*n+.2*n2,f)*(.86+.28*kB); kH=(n+n2*.4)*.0011*f;
  if(uPhotoOn>0.){
    vec2 wuv=vGrain.yx/PROP_WOOD_M;
    vec3 wRel=textureGrad(uWoodCol,wuv,gdx,gdy).rgb/max(textureLod(uWoodCol,wuv,16.).rgb,vec3(.02));
    float wAmt=uPhotoOn*.8*f;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*clamp(wRel,.45,1.75),wAmt);
    vec2 wn=textureGrad(uWoodNor,wuv,gdx,gdy).xy*2.-1.;
    kH+=(wn.x+wn.y)*.0022*wAmt;
  }
  if(kP==6){ float q=vGrain.y/.14, e=abs(fract(q)-.5); float w=fwidth(q); float gap=smoothstep(.46-w,.49+w,e)*kFade(w); diffuseColor.rgb*=(1.-.62*gap)*(.9+.2*hash21(vec2(floor(q),3.))); kH-=gap*.004; }
}else if(kP==2){ // verf: vlekken, strepen en doffe plekken
  float n=fbm(vWP.xz*1.3+vWP.y*vec2(.9,1.7)), st=vnoise(vec2((vWP.x+vWP.z)*9.,vWP.y*.8)); diffuseColor.rgb*=.78+.34*n+.12*st; kR=clamp(kR+(n-.5)*.35,.15,1.); kH=vnoise(vWP.xy*7.+vWP.z*7.)*.0012*kFade(kW*7.);
}else if(kP==3){ float n=vnoise(vGrain*5.), f=kFade(kW*330.); diffuseColor.rgb*=.8+.3*n+.12*f*(sin(vGrain.x*900.)*sin(vGrain.y*900.)); kH=n*.01;
}else if(kP==4){ float f=kFade(kW*30.), n=vnoise(vec2(vGrain.x*9.,vGrain.y*90.)), n2=vnoise(vec2(vGrain.x*70.+vGrain.y*30.,vGrain.y*60.)); diffuseColor.rgb*=mix(.85,.4+.75*n+.35*n2,f)*(.8+.35*kB); kH=(n+n2)*.006*f;
}else if(kP==8){ float q=vGrain.x/.16, w=fwidth(q); float t=smoothstep(.25-w,.25+w,abs(fract(q)-.5)); t=mix(t,.5,smoothstep(.4,1.,w)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.77,.68),t)*(.85+.25*kB);
}else if(kP==0){ diffuseColor.rgb*=.9+.2*kB; }
if(kP==7){ // melkglas van een lantaarn: de gloeilamp schijnt erdoor, vanuit elke hoek
  vec3 rd=normalize(vWP-cameraPosition), bc=vBulb-cameraPosition; float d=length(bc-rd*dot(bc,rd));
  kE=${`vec3(${WARM.lamp.r.toFixed(3)},${WARM.lamp.g.toFixed(3)},${WARM.lamp.b.toFixed(3)})`}*(.42+3.6*exp(-d*d*260.)+.6*exp(-d*d*26.))*uLamps*vMat.z;
}else kE=diffuseColor.rgb*vMat.z*uLamps;
// Sneeuw: op alles wat omhoog kijkt, met een rafelrand.
float kn=vnoise(vWP.xz*14.+vWP.y*5.)*.6+vnoise(vWP.xz*47.)*.4; float ks=kAllow*uSnow*smoothstep(.5,.78,vUp*gl_FrontFacing_f()+(kn-.5)*.5); if(kP==5) ks=1.;
if(ks>.0){ vec3 sc=vec3(.69,.735,.81)*(.94+.1*vnoise(vWP.xz*3.)); diffuseColor.rgb=mix(diffuseColor.rgb,sc,ks); kE*=1.-ks; kR=mix(kR,.88,ks); kH=mix(kH,vnoise(vWP.xz*9.+vWP.y*7.)*.006*kFade(fwidth(vWP.x+vWP.z)*9.)+kn*.003*kFade(fwidth(vWP.x+vWP.z)*30.),ks); }`)
      .replace('float kFade(', 'float gl_FrontFacing_f(){ return gl_FrontFacing?1.:-1.; }\nfloat kFade(')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y*(1.-ks);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=kitBump(normal,-vViewPosition,kH);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=kE;').replace(/gl_FrontFacing_f/g, 'kitFace');
  };
  mat.customProgramCacheKey = () => 'look-props'; return mat;
}

export interface Glow { x: number; y: number; z: number; /** straal in m */ size: number; power?: number }
function spriteMaterial(vert: string, frag: string, extra: Record<string, THREE.IUniform> = {}, additive = true) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...extra }, vertexShader: vert, fragmentShader: frag + '\n',
  });
  m.uniforms.uLamps = shared.uLamps; m.uniforms.uTime = shared.uTime; m.uniforms.uWind = shared.uWind; m.uniforms.uSkyHorizon = shared.uSkyHorizon; m.uniforms.uNight = shared.uNight; return m;
}
const END = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
// Zonder nabewerking telt optellen in schermkleur; de kleurcurve zou dan zwart optillen en de rand zichtbaar maken.
const ADD_END = `\n#ifdef TONE_MAPPING\ngl_FragColor.rgb=.8*pow(1.-exp(-gl_FragColor.rgb),vec3(.75));\n#endif\n}`;
const rgb = (c: THREE.Color) => `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`;
let haloMat: THREE.ShaderMaterial | undefined, poolMat: THREE.ShaderMaterial | undefined, steamMat: THREE.ShaderMaterial | undefined;

function quads(n: number, fill: (i: number, a: Float32Array, b: Float32Array, k: number) => void) {
  const p = new Float32Array(n * 12), a = new Float32Array(n * 16), b = new Float32Array(n * 16), id: number[] = [], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { const o = i * 4 + k; a[o * 4] = C[k][0]; a[o * 4 + 1] = C[k][1]; const t = new Float32Array(7); fill(i, t, b.subarray(o * 4, o * 4 + 4), k); p.set(t.subarray(0, 3), o * 3); a[o * 4 + 2] = t[3]; a[o * 4 + 3] = t[4]; } id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4)); g.setIndex(id); g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius += 6; return g;
}
/** Zachte gloed rond lampen: één draw call voor de hele lijst. */
export function createHalos(list: Glow[]) {
  haloMat ??= spriteMaterial(/* glsl */ `attribute vec4 aA; varying vec2 vC; varying float vP; varying float vD;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float d=length(mv.xyz); mv.xyz*=1.-min(.45,d*.25)/d; float s=max(aA.z,d*.0045); vP=aA.w*min(1.,aA.z/s*1.4)*smoothstep(1.2,14.,d+2.)*smoothstep(1.2,4.,d); vC=aA.xy; vD=d; mv.xy+=aA.xy*s; gl_Position=projectionMatrix*mv; }`,
  /* glsl */ `uniform float uLamps,fogDensity; varying vec2 vC; varying float vP,vD;
void main(){ float r=length(vC); if(r>1.) discard; float w=(1.-r)*(1.-r); float a=w*(.10+.9*exp(-r*r*22.)+.28*exp(-r*r*5.)); a*=exp(-fogDensity*fogDensity*vD*vD*.6);
gl_FragColor=vec4(${rgb(WARM.lamp)}*a*vP*uLamps*uLamps,1.); ${ADD_END}`);
  const m = new THREE.Mesh(quads(list.length, (i, t) => { const l = list[i]; t[0] = l.x; t[1] = l.y; t[2] = l.z; t[3] = l.size; t[4] = l.power ?? 1; }), haloMat); m.name = 'gloed'; m.renderOrder = 60; return m;
}
export interface Pool { x: number; y: number; z: number; /** straal */ r?: number; power?: number; /** kap de vlek af op d meter in richting (x,z), bv. bij de kaderand */ edge?: { x: number; z: number; d: number } }
/** Warme lichtvlek op de grond. aA.w is sterkte, per lamp aan te passen. */
export function createPools(list: Pool[]) {
  poolMat ??= spriteMaterial(/* glsl */ `attribute vec4 aA,aB; varying vec2 vC; varying float vP; varying vec3 vE; varying float vD; varying vec2 vW;
void main(){ vec4 w=modelMatrix*vec4(position+vec3(aA.x,0.,-aA.y)*aA.z,1.); vC=aA.xy; vP=aA.w; vE=vec3(aB.xy,aB.z-dot(vec2(aA.x,-aA.y)*aA.z,aB.xy)); vW=w.xz; vec4 mv=viewMatrix*w; vD=length(mv.xyz); mv.xyz*=1.-.004; gl_Position=projectionMatrix*mv; }`,
  /* glsl */ `uniform float uLamps,uNight,fogDensity; varying vec2 vC,vW; varying float vP,vD; varying vec3 vE; ${NOISE_GLSL}
void main(){ float r=length(vC); if(r>1.) discard; float a=pow(1.+r*r*9.,-1.5)*(1.-r)*(1.-r*r)*smoothstep(.0,.12,vE.z); a*=.85+.3*vnoise(vW*2.); a*=exp(-fogDensity*fogDensity*vD*vD);
gl_FragColor=vec4(${rgb(WARM.window)}*a*vP*uLamps*(.35+.65*uNight),1.); ${ADD_END}`);
  const m = new THREE.Mesh(quads(list.length, (i, t, b) => { const l = list[i]; t[0] = l.x; t[1] = l.y + 0.035; t[2] = l.z; t[3] = l.r ?? 5; t[4] = l.power ?? 1; const e = l.edge; b[0] = e?.x ?? 0; b[1] = e?.z ?? 0; b[2] = e?.d ?? 99; }), poolMat); m.name = 'lichtvlek'; m.renderOrder = 40; return m;
}
/** Damp of rook: enkele slierten per punt, bewegen op de videokaart. */
export function createSteam(list: { x: number; y: number; z: number; size?: number; rise?: number; dark?: number }[], puffs = 9) {
  steamMat ??= spriteMaterial(/* glsl */ `attribute vec4 aA,aB; uniform float uTime; uniform vec2 uWind; varying vec2 vC; varying vec3 vI;
void main(){ float t=fract(uTime*(.16+.05*aB.y)+aB.x); vec3 p=position; p.y+=t*aA.w; p.xz+=uWind*t*t*aA.w*.35+vec2(sin(aB.y*40.+t*5.),cos(aB.y*70.+t*4.))*aA.z*.35*t;
vec4 mv=modelViewMatrix*vec4(p,1.); float a=aB.y*6.28+t*1.4; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); mv.xy+=r*aA.xy*aA.z*(.25+1.1*t); vC=aA.xy; vI=vec3(smoothstep(0.,.12,t)*(1.-t)*(1.-t),aB.y,aB.z); gl_Position=projectionMatrix*mv; }`,
  /* glsl */ `uniform vec3 uSkyHorizon; uniform float uNight; varying vec2 vC; varying vec3 vI; ${NOISE_GLSL}
void main(){ float r=length(vC); float n=fbm(vC*1.6+vI.y*30.); float a=smoothstep(1.,.1,r+(.5-n)*.9)*vI.x*.42; if(a<.004) discard; vec3 c=mix(mix(vec3(.9),uSkyHorizon+.12,.6),vec3(.16),vI.z*.5); gl_FragColor=vec4(c,a); ${END}`, {}, false);
  const R = rng(5), n = list.length * puffs; let ph = 0, sd = 0;
  const m = new THREE.Mesh(quads(n, (i, t, b, k) => { const l = list[Math.floor(i / puffs)]; if (!k) { ph = (i % puffs) / puffs + R() * 0.05; sd = R(); } t[0] = l.x; t[1] = l.y; t[2] = l.z; t[3] = l.size ?? 0.3; t[4] = l.rise ?? 1.2; b[0] = ph; b[1] = sd; b[2] = l.dark ?? 0; }), steamMat); m.name = 'damp'; m.renderOrder = 70; return m;
}

export interface Placement { x: number; y: number; z: number; /** draaiing om y (rad) */ rot?: number; scale?: number; /** rek langs de eigen x en z */ stretch?: [number, number]; seed?: number }
export interface LodLevel { geometry: THREE.BufferGeometry; material: THREE.Material; from: number; to: number; cast: boolean }
/** Verdeelt instanties op afstand over detailniveaus; per variant en niveau één InstancedMesh. */
export class InstanceLod {
  readonly object = new THREE.Group(); private last = new THREE.Vector3(1e9, 0, 0); private m: Float32Array; private by: number[][]; private meshes: THREE.InstancedMesh[][] = [];
  constructor(private list: Placement[], variantOf: (i: number) => number, readonly variants: LodLevel[][], private radius = 3, private margin = 0) {
    this.m = new Float32Array(list.length * 16); this.by = variants.map(() => []); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    list.forEach((l, i) => { const s = l.scale ?? 1; M.compose(new THREE.Vector3(l.x, l.y, l.z), q.setFromAxisAngle(up, l.rot ?? 0), new THREE.Vector3(s * (l.stretch?.[0] ?? 1), s, s * (l.stretch?.[1] ?? 1))).toArray(this.m, i * 16); this.by[variantOf(i)].push(i); });
    variants.forEach((lv, v) => { this.meshes.push(lv.map((L) => { const im = new THREE.InstancedMesh(L.geometry, L.material, Math.max(1, this.by[v].length)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = false; im.castShadow = L.cast; im.receiveShadow = true; im.boundingSphere = new THREE.Sphere(); this.object.add(im); return im; })); });
  }
  refresh() { this.last.set(1e9, 0, 0); }
  update(focus: THREE.Vector3) {
    if (Math.hypot(focus.x - this.last.x, focus.z - this.last.z) < 2.5) return false; this.last.copy(focus);
    this.variants.forEach((lv, v) => lv.forEach((L, k) => {
      const im = this.meshes[v][k], out = im.instanceMatrix.array as Float32Array; let n = 0; const a = L.from - this.margin, b = L.to + this.margin; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      if (L.to > L.from) for (const i of this.by[v]) { const p = this.list[i], d = Math.hypot(p.x - focus.x, p.z - focus.z); if (d < a || d >= b) continue; const o = i * 16, t = n++ * 16; for (let c = 0; c < 16; c++) out[t + c] = this.m[o + c]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      im.count = n; im.visible = n > 0; if (!n) return; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true;
      im.boundingSphere!.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); im.boundingSphere!.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + this.radius;
    })); return true;
  }
}
