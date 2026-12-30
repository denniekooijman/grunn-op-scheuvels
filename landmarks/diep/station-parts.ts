// Building blocks of the Hoofdstation: banded walls, cornices, mansards, gables and the shared drawn textures.
import * as THREE from 'three';
import { Kit, rng, type MatName, type Opening, type P2, type P3 } from './kit';

export const C = {
  brick: 0xcf7453, brickDark: 0xa9523c, stone: 0xe6d6b4, stoneDark: 0xb9ab8c, plinth: 0xb0aa9a,
  slate: 0x8d9298, lead: 0x9aa3ac, iron: 0x2b3438, wood: 0x5a2320, snow: 0xf4f8ff, frame: 0xe9dfc6,
};

export type Op = Opening & { gothic?: boolean; surround?: boolean };

let atlasMat: THREE.MeshStandardMaterial | undefined, slateMat: THREE.MeshStandardMaterial | undefined;

/** uv rectangles in the drawn atlas: [u0, v0, u1, v1]. */
export const UV = {
  gothic: [0, 0, 0.3125, 1], clock: [0.375, 0.625, 0.75, 1], sign: [0.34, 0.4, 1, 0.56],
} as const;

/** Stained glass, clock face and lettering share one emissive canvas, so they cost one draw call. */
function atlas(): THREE.MeshStandardMaterial {
  if (atlasMat) return atlasMat;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!, r = rng(5);
  // Gothic window, 320 x 1024: three lights with coloured borders, tracery and a rosette in the head.
  g.fillStyle = '#17120f'; g.fillRect(0, 0, 320, 1024);
  const pane = (x: number, y: number, w: number, h: number, cols: string[], cell: number) => {
    for (let yy = y; yy < y + h - 1; yy += cell)
      for (let xx = x; xx < x + w - 1; xx += cell) {
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.fillRect(xx + 1.5, yy + 1.5, Math.min(cell, x + w - xx) - 3, Math.min(cell, y + h - yy) - 3);
      }
  };
  const amber = ['#ffb347', '#f58f3a', '#ffcf73', '#e8743a'], rose = ['#d9583c', '#c2452f', '#ef8a4a', '#b8394a'], pale = ['#ffe9b0', '#f3dc9a', '#cfe0b4', '#ffdf98'];
  for (const [x, w] of [[14, 70], [236, 70]]) { pane(x, 400, w, 600, rose, 18); pane(x + 14, 420, w - 28, 560, amber, 21); }
  pane(98, 400, 124, 600, ['#6fa79b', '#4f8f9a', '#86b7a0'], 16);
  pane(114, 418, 92, 566, pale, 46);
  for (const x of [14, 125, 236]) {
    g.fillStyle = '#ffc860'; g.beginPath(); g.arc(x + 35, 350, 33, Math.PI, 0); g.lineTo(x + 68, 392); g.lineTo(x + 2, 392); g.fill();
    g.fillStyle = '#d9583c'; g.beginPath(); g.arc(x + 35, 356, 15, 0, 7); g.fill();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    g.fillStyle = i % 2 ? '#ffe08c' : '#ffb850'; g.beginPath(); g.arc(160 + Math.cos(a) * 58, 170 + Math.sin(a) * 58, 27, 0, 7); g.fill();
  }
  g.fillStyle = '#e2673c'; g.beginPath(); g.arc(160, 170, 23, 0, 7); g.fill();
  for (const x of [52, 268]) { g.fillStyle = '#7fb0a0'; g.beginPath(); g.arc(x, 262, 20, 0, 7); g.fill(); }
  // Clock face.
  g.fillStyle = '#fff4d6'; g.fillRect(384, 0, 384, 384);
  g.fillStyle = '#241f1c'; g.strokeStyle = '#241f1c';
  g.lineWidth = 10; g.beginPath(); g.arc(576, 192, 178, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 30) * Math.PI, h = i % 5 === 0;
    g.lineWidth = h ? 15 : 5; g.beginPath();
    g.moveTo(576 + Math.cos(a) * (h ? 128 : 152), 192 + Math.sin(a) * (h ? 128 : 152));
    g.lineTo(576 + Math.cos(a) * 166, 192 + Math.sin(a) * 166); g.stroke();
  }
  for (const [a, l, w] of [[-0.64, 88, 20], [0.52, 140, 13]]) {
    g.lineWidth = w; g.beginPath(); g.moveTo(576 - Math.sin(a) * 26, 192 + Math.cos(a) * 26); g.lineTo(576 + Math.sin(a) * l, 192 - Math.cos(a) * l); g.stroke();
  }
  // Lettering for the canopy on a transparent ground.
  g.fillStyle = '#ebe6da'; g.font = 'bold 140px Arial, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.strokeStyle = '#2b2f34'; g.lineWidth = 6; g.strokeText('Groningen', 686, 524, 660); g.fillText('Groningen', 686, 524, 660);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  atlasMat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.38, roughness: 0.4, alphaTest: 0.5 });
  atlasMat.name = 'window-lit';
  return atlasMat;
}

function slate(): THREE.MeshStandardMaterial {
  if (slateMat) return slateMat;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!, r = rng(9);
  g.fillStyle = '#6d6d6d'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 10; y++)
    for (let x = -1; x < 8; x++) {
      const v = 195 + r() * 60;
      g.fillStyle = `rgb(${v - 6},${v - 2},${v})`;
      g.fillRect((x + (y % 2) / 2) * 64 + 1, y * 51.2 + 1, 62, 48);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  slateMat = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.62, metalness: 0.08 });
  slateMat.name = 'slate';
  return slateMat;
}

/** Kit with a second bucket for the atlas; the tile bucket is shown as slate. */
export class Station extends Kit {
  private art = new Kit(2);

  drawn(uv: readonly number[], a: P3, b: P3, c: P3, d: P3): void {
    const [u0, v0, u1, v1] = uv, w = (p: P3) => new THREE.Vector3(...p).applyMatrix4(this.m).toArray() as P3;
    this.art.quad('window-lit', 0xffffff, w(a), w(b), w(c), w(d), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }

  /** Polygon from corners in any winding, turned towards `out`. */
  face(mat: MatName, color: number, pts: P3[], out: P3): void {
    const v = pts.map((p) => new THREE.Vector3(...p));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    const q = n.dot(new THREE.Vector3(...out)) < 0 ? pts.slice().reverse() : pts;
    for (let i = 1; i + 1 < q.length; i++) this.tri(mat, color, q[0], q[i], q[i + 1]);
  }

  override build(name: string): THREE.Group {
    const g = super.build(name);
    for (const o of g.children as THREE.Mesh[]) if (o.name.endsWith('-tile')) o.material = slate();
    if (this.art.triangles()) {
      const m = this.art.build(name + '-art').children[0] as THREE.Mesh;
      m.material = atlas();
      g.add(m);
    }
    return g;
  }

  /** The kit turns the window reveals away from the viewer, so draw the sides of every opening here as well. */
  override wall(mat: MatName, color: number, outline: P2[], openings: Opening[] = []): void {
    super.wall(mat, color, outline, openings);
    for (const o of openings) {
      const d = o.depth ?? 0.14, a = o.arch ?? 0, spring = o.y + o.h - a, c = o.x + o.w / 2;
      const ring: P2[] = [[o.x, spring], [o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, spring]];
      if (a) for (let i = 1; i < 10; i++) { const q = (Math.PI * i) / 10; ring.push([c + (Math.cos(q) * o.w) / 2, spring + Math.sin(q) * a]); }
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        this.quad(mat, color, [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], -d], [p[0], p[1], -d]);
      });
    }
  }

  /** Run `fn` in the frame of a wall from a to b (x, z); the wall faces the right-hand side seen from above, z down. */
  along(a: P2, b: P2, fn: (w: number) => void): void {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    this.at(a[0], 0, a[1], Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz)));
  }

  /** Free stretches of [0, w] at height y..y+h, leaving out the openings and their surrounds. */
  private free(w: number, y: number, h: number, ops: Op[], pad: number): P2[] {
    const cut = ops.filter((o) => y < o.y + o.h + pad * 0.6 && y + h > o.y - 0.05).map((o): P2 => {
      const c = o.x + o.w / 2, spring = o.y + o.h - (o.arch ?? 0);
      let hw = o.w / 2 + pad;
      if (o.arch && y > spring) hw *= Math.sqrt(Math.max(0, 1 - ((y - spring) / (o.arch + pad)) ** 2));
      return [c - hw, c + hw];
    }).sort((p, q) => p[0] - q[0]);
    const r: P2[] = [];
    let x = 0;
    for (const [a, b] of cut) { if (a - x > 0.05) r.push([x, a]); x = Math.max(x, b); }
    if (w - x > 0.05) r.push([x, w]);
    return r;
  }

  /** Brick wall with pale stone bands, quoins, a stone plinth and dressed openings, in the current wall frame. */
  facade(w: number, y0: number, y1: number, ops: Op[] = [], o: { bands?: number; plinth?: number; quoins?: string } = {}): void {
    const flat = ops.map((p) => (p.gothic ? { ...p, fill: 'none' as const, depth: 0.32, sill: null } : { sill: C.stone, frame: C.frame, depth: 0.2, ...p }));
    this.wall('brick', C.brick, [[0, y0], [w, y0], [w, y1], [0, y1]], flat);
    const step = o.bands ?? 0.8, pl = o.plinth ?? 0;
    const from = pl ? pl + 0.45 : Math.ceil((y0 + 0.2) / step) * step;
    const strip = (c: number, a: number, b: number, y: number, h: number, z: number) =>
      this.quad('plain', c, [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z]);
    if (step > 0) for (let y = from; y < y1 - 0.25; y += step) for (const [a, b] of this.free(w, y, 0.12, ops, 0.2)) strip(C.stone, a, b, y, 0.12, 0.02);
    if (pl) {
      // Two courses, so basement windows only interrupt the upper one. Ends run on to close the outer corners.
      const course = (y: number, h: number, d: number, c: number, mat: MatName, [a, b]: P2) => {
        const p = a < 0.01 ? a - d : a, q = b > w - 0.01 ? b + d : b;
        this.box(mat, c, (p + q) / 2, y, d / 2, q - p, h, d, 'sb');
      };
      for (const f of this.free(w, -0.6, 1.05, ops, 0)) course(-0.6, 1.1, 0.1, C.plinth, 'plain', f);
      for (const f of this.free(w, 0.5, pl - 0.5, ops, 0)) {
        course(0.5, pl - 0.5, 0.1, C.plinth, 'plain', f);
        course(pl, 0.14, 0.16, C.stoneDark, 'plain', f);
        course(pl + 0.14, 0.05, 0.17, C.snow, 'snow', f);
      }
    }
    for (const e of o.quoins ?? '') {
      let i = 0;
      for (let y = pl ? pl + 0.14 : y0; y < y1 - 0.4; y += 0.4, i++) {
        const l = i % 2 ? 0.42 : 0.75;
        strip(i % 3 ? C.stone : C.stoneDark, e === 'l' ? 0 : w - l, e === 'l' ? l : w, y, 0.36, 0.035);
      }
    }
    for (const p of ops) {
      if (p.surround !== false && p.fill !== 'none') this.dress(p);
      if (p.gothic) this.gothic(p);
    }
  }

  /** Toothed stone jambs and an arch of alternating brick and stone voussoirs. */
  dress(p: Op): void {
    const c = p.x + p.w / 2, spring = p.y + p.h - (p.arch ?? 0);
    let i = 0;
    for (let y = p.y; y < spring - 0.05; y += 0.38, i++) {
      const h = Math.min(0.35, spring - y), l = i % 2 ? 0.16 : 0.3;
      for (const [a, b] of [[p.x - l, p.x], [p.x + p.w, p.x + p.w + l]])
        this.quad('plain', C.stone, [a, y, 0.045], [b, y, 0.045], [b, y + h, 0.045], [a, y + h, 0.045]);
    }
    if (p.arch) this.arch(c, spring, p.w / 2, p.arch, 0.34, Math.max(7, Math.round(p.w * 4) | 1));
    else {
      this.box('plain', C.stone, c, p.y + p.h, 0.03, p.w + 0.5, 0.28, 0.1, 's');
      this.box('snow', C.snow, c, p.y + p.h + 0.28, 0.03, p.w + 0.46, 0.04, 0.09, 'sb');
    }
  }

  /** Arch ring of `n` voussoirs around an elliptical head. */
  arch(cx: number, cy: number, rx: number, ry: number, t: number, n: number, a = C.stone, b = C.brickDark, z = 0.05): void {
    const at = (i: number, e: number): P3 => {
      const q = (Math.PI * i) / n;
      return [cx + Math.cos(q) * (rx + e), cy + Math.sin(q) * (ry + e), z];
    };
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? b : a;
      this.quad(col === C.brickDark ? 'brick' : 'plain', col, at(i, 0), at(i, t), at(i + 1, t), at(i + 1, 0));
      const o0 = at(i, t), o1 = at(i + 1, t);
      this.quad('plain', a, o0, [o0[0], o0[1], 0], [o1[0], o1[1], 0], o1);
    }
  }

  /** Stained glass behind the wall plus stone mullions and tracery in front of it. */
  private gothic(p: Op): void {
    const z = -0.3, c = p.x + p.w / 2, spring = p.y + p.h - p.arch!, r = p.w / 2;
    this.drawn(UV.gothic, [p.x, p.y, z], [p.x + p.w, p.y, z], [p.x + p.w, p.y + p.h, z], [p.x, p.y + p.h, z]);
    const m = z + 0.09;
    for (const e of [-1, 1]) this.box('plain', C.stone, c + e * p.w * 0.2, p.y, m, 0.09, p.h - p.arch! + 0.15, 0.14, 's');
    for (const f of [0.33, 0.66]) this.box('plain', C.stone, c, p.y + (spring - p.y) * f, m, p.w, 0.06, 0.1, 's');
    // Rosette ring in the head and the three small arches under it.
    this.hoop(c, spring + p.arch! * 0.42, 0.42 * r, m, 0.08, 12);
    for (const e of [-1, 0, 1]) this.hoop(c + e * r * 0.66, spring - 0.08, r * 0.3, m, 0.06, 6, Math.PI);
    this.box('plain', C.stone, c, p.y - 0.18, 0.08, p.w + 0.5, 0.18, 0.4, 's');
    this.snow(c, p.y, 0.1, p.w + 0.4, 0.3, 0.08);
  }

  /** Flat stone ring (or part of one) in the wall plane. */
  hoop(cx: number, cy: number, r: number, z: number, t: number, n: number, span = Math.PI * 2, mat: MatName = 'plain', col = C.stone): void {
    for (let i = 0; i < n; i++) {
      const p = (e: number, j: number, zz: number): P3 => [cx + Math.cos((span * j) / n) * e, cy + Math.sin((span * j) / n) * e, zz];
      this.quad(mat, col, p(r - t / 2, i, z + t / 2), p(r + t / 2, i, z + t / 2), p(r + t / 2, i + 1, z + t / 2), p(r - t / 2, i + 1, z + t / 2));
      this.quad(mat, col, p(r - t / 2, i, z - t / 2), p(r - t / 2, i, z + t / 2), p(r - t / 2, i + 1, z + t / 2), p(r - t / 2, i + 1, z - t / 2));
      this.quad(mat, col, p(r + t / 2, i, z + t / 2), p(r + t / 2, i, z - t / 2), p(r + t / 2, i + 1, z - t / 2), p(r + t / 2, i + 1, z + t / 2));
    }
  }

  /** Stacked stone cornice with corbels below and snow on top. `l`/`r`: 1 outer corner, 0 flush, -1 inner corner. */
  cornice(w: number, y: number, o: { l?: number; r?: number; big?: boolean; corbels?: boolean } = {}): void {
    const l = o.l ?? 1, r = o.r ?? 1;
    const layer = (y0: number, h: number, d: number, c: number, mat: MatName = 'plain', skip = 's') =>
      this.box(mat, c, (w + (r - l) * d) / 2, y0, d / 2, w + (l + r) * d, h, d, skip);
    if (o.big) {
      layer(y - 0.62, 0.14, 0.1, C.stone);
      layer(y, 0.18, 0.22, C.stoneDark); layer(y + 0.18, 0.16, 0.4, C.stone); layer(y + 0.34, 0.14, 0.55, C.stoneDark);
      layer(y + 0.48, 0.09, 0.5, C.snow, 'snow', 'sb');
    } else {
      layer(y, 0.14, 0.12, C.stoneDark); layer(y + 0.14, 0.12, 0.24, C.stone);
      layer(y + 0.26, 0.06, 0.21, C.snow, 'snow', 'sb');
    }
    if (o.corbels !== false && o.big) {
      const n = Math.round(w / 0.62);
      for (let i = 0; i < n; i++) this.box('plain', i % 2 ? C.stone : C.stoneDark, ((i + 0.5) * w) / n, y - 0.48, 0.09, 0.24, 0.48, 0.18, 'st');
    }
  }

  /** Extruded slab with any outline, for gables. */
  slab(mat: MatName, color: number, line: P2[], z0: number, z1: number, edge = C.stone, openings: Op[] = []): void {
    const area = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const o = area < 0 ? line.slice().reverse() : line;
    this.at(0, 0, z1, 0, () => { this.wall(mat, color, o, openings); });
    this.at(0, 0, z0, Math.PI, () => this.wall(mat, color, o.map(([x, y]): P2 => [-x, y])));
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      this.quad('plain', edge, [p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]);
      // Snow on every edge that is flat enough to hold it.
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (p[0] - q[0] > l * 0.55) {
        const h = 0.09;
        this.quad('snow', C.snow, [p[0], p[1] + h, z1], [p[0], p[1] + h, z0], [q[0], q[1] + h, z0], [q[0], q[1] + h, z1]);
        this.quad('snow', C.snow, [q[0], q[1], z1], [p[0], p[1], z1], [p[0], p[1] + h, z1], [q[0], q[1] + h, z1]);
        this.quad('snow', C.snow, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1] + h, z0], [p[0], p[1] + h, z0]);
      }
    });
  }

  /** Corner pinnacle: brick block, stone cap, urn and spike. */
  pinnacle(x: number, y: number, z: number, s = 1): void {
    this.box('brick', C.brick, x, y, z, 0.85 * s, 0.75 * s, 0.85 * s, 'b');
    this.box('plain', C.stoneDark, x, y + 0.75 * s, z, 1.1 * s, 0.2 * s, 1.1 * s);
    this.snow(x, y + 0.95 * s, z, 1.06 * s, 1.06 * s, 0.1);
    this.at(x, y + 0.95 * s, z, 0, () => this.lathe('plain', C.stoneDark, [[0.36 * s, 0], [0.42 * s, 0.25 * s], [0.18 * s, 0.6 * s], [0.12 * s, 0.75 * s], [0.24 * s, 0.95 * s], [0.2 * s, 1.1 * s], [0.05 * s, 1.35 * s], [0, 1.75 * s]], 8));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      this.at(x + a * 0.4 * s, y + 0.95 * s, z + b * 0.4 * s, 0, () => this.lathe('plain', C.stoneDark, [[0.09 * s, 0], [0.12 * s, 0.2 * s], [0, 0.55 * s]], 5));
  }

  /** Slate slope a-b (eave) to d-c (top) with drifted snow along foot and top. */
  slope(a: P3, b: P3, c: P3, d: P3, out: P3, hip = true): void {
    this.face('tile', C.slate, [a, b, c, d], out);
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), Q = new THREE.Vector3(...c), D = new THREE.Vector3(...d);
    const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
    if (n.dot(new THREE.Vector3(...out)) < 0) n.negate();
    const p = (u: number, v: number, lift: number): P3 => A.clone().lerp(B, u).lerp(D.clone().lerp(Q, u), v).addScaledVector(n, lift).toArray() as P3;
    const m = Math.max(2, Math.round(A.distanceTo(B) / 0.75)), H = A.distanceTo(D);
    let f0 = this.rand(), g0 = this.rand();
    for (let i = 0; i < m; i++) {
      const f1 = this.rand(), g1 = this.rand(), u = i / m, w = (i + 1) / m;
      const lo = (f: number) => Math.min(0.5, (0.35 + f * f * 1.3) / H), hi = (g: number) => 1 - Math.min(0.3, (0.1 + g * g * 0.6) / H);
      this.face('snow', C.snow, [p(u, 0, 0.12), p(w, 0, 0.12), p(w, lo(f1), 0.02), p(u, lo(f0), 0.02)], out);
      this.face('snow', C.snow, [p(u, hi(g0), 0.02), p(w, hi(g1), 0.02), p(w, 1, 0.09), p(u, 1, 0.09)], out);
      f0 = f1; g0 = g1;
    }
    if (hip) this.bar('metal', C.lead, a, d, 0.16);
  }

  /** Mansard over a rectilinear outline (order as for `along`), with a flat snowy top and iron cresting. */
  mansard(line: P2[], y0: number, y1: number, inset: number, crest = true): P2[] {
    const n = line.length, nor = line.map((p, i) => {
      const q = line[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] as P2;
    });
    const top = line.map((p, i): P2 => {
      const a = nor[(i + n - 1) % n], b = nor[i];
      return [p[0] - (a[0] + b[0]) * inset, p[1] - (a[1] + b[1]) * inset];
    });
    line.forEach((p, i) => {
      const j = (i + 1) % n, q = line[j];
      this.slope([p[0], y0, p[1]], [q[0], y0, q[1]], [top[j][0], y1, top[j][1]], [top[i][0], y1, top[i][1]], [nor[i][0], 0.4, nor[i][1]]);
    });
    this.prism('snow', C.snow, top, y1 - 0.02, y1 + 0.14, { bottom: false });
    if (crest) this.crest([...top, top[0]].map(([x, z]): P3 => [x, y1 + 0.1, z]));
    return top;
  }

  crest(line: P3[]): void {
    this.railing(line, { h: 0.6, step: 1.1, rails: 2, t: 0.045, color: C.iron, snow: false });
  }

  /** Dormer standing on a slope; origin is the middle of the sill, facing +z of the frame. */
  dormer(x: number, y: number, z: number, ry: number, w = 1.15, h = 1.25, depth = 1.5): void {
    this.at(x, y, z, ry, () => {
      this.box('plain', C.iron, 0, 0, -depth / 2, w, h, depth, 'nbs');
      this.at(-w / 2, 0, 0, 0, () => this.wall('plain', C.stoneDark, [[0, 0], [w, 0], [w, h], [0, h]], [{ x: 0.14, y: 0.14, w: w - 0.28, h: h - 0.28, fill: this.rand() > 0.45 ? 'lit' : 'dark', cols: 2, rows: 1, sill: null, depth: 0.1 }]));
      const e = w / 2 + 0.2, t = h + 0.55;
      for (const s of [-1, 1]) {
        this.face('tile', C.slate, [[s * e, h - 0.05, 0.2], [s * e, h - 0.05, -depth], [0, t, -depth], [0, t, 0.2]], [s, 1, 0]);
        this.face('snow', C.snow, [[s * e * 0.92, h + 0.1, 0.17], [s * e * 0.92, h + 0.1, -depth], [0, t + 0.12, -depth], [0, t + 0.12, 0.17]], [s, 1, 0]);
      }
      this.face('snow', C.snow, [[-e * 0.92, h, 0.18], [e * 0.92, h, 0.18], [0, t + 0.12, 0.18]], [0, 0, 1]);
      this.face('plain', C.stoneDark, [[-e, h - 0.05, 0.2], [e, h - 0.05, 0.2], [0, t - 0.05, 0.2]], [0, 0, 1]);
    });
  }
}
