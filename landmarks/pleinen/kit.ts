// Bouwdoos voor gevels: alles wordt per materiaal samengevoegd tot één mesh.
// Lokaal gevelstelsel: u = van links naar rechts (gezien vanaf het plein), v = omhoog, w = naar de kijker toe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, signUv, interiorUv, type MatName, type SignStyle } from './textures';

export type RGB = number;
export type Pt = [number, number];

export function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tmpColor = new THREE.Color();

const balls = new Map<number, THREE.BufferGeometry>();
/** Bolletje uit de voorraad; steeds opnieuw bouwen kost bij het laden merkbaar tijd. Eerst `clone()`, dan verplaatsen. */
export function ball(r: number): THREE.BufferGeometry { let g = balls.get(r); if (!g) balls.set(r, (g = new THREE.SphereGeometry(r, 7, 5).toNonIndexed())); return g; }

const diamonds = new Map<number, THREE.BufferGeometry>();
const diamond = (r: number) => { let g = diamonds.get(r); if (!g) diamonds.set(r, (g = new THREE.OctahedronGeometry(r, 0))); return g; };

/** Verzamelt geometrie per materiaal. `matrix` is het actieve assenstelsel. */
export class Builder {
  matrix = new THREE.Matrix4();
  private parts = new Map<MatName, THREE.BufferGeometry[]>();

  /** Voert fn uit in een stelsel dat relatief is aan het huidige. */
  at(m: THREE.Matrix4, fn: () => void): void {
    const old = this.matrix;
    this.matrix = old.clone().multiply(m);
    fn();
    this.matrix = old;
  }
  move(x: number, y: number, z: number, rotY: number, fn: () => void): void {
    this.at(new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z), fn);
  }

  add(mat: MatName, geo: THREE.BufferGeometry, color: RGB = 0xffffff, keepUv = false): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    if (!keepUv) planarUv(g);
    tmpColor.setHex(color);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = tmpColor.r; col[i * 3 + 1] = tmpColor.g; col[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    }
    g.applyMatrix4(this.matrix);
    let list = this.parts.get(mat);
    if (!list) this.parts.set(mat, (list = []));
    list.push(g);
  }

  box(mat: MatName, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, color?: RGB): void {
    const g = new THREE.BoxGeometry(Math.abs(u1 - u0), Math.abs(v1 - v0), Math.abs(w1 - w0));
    g.translate((u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2);
    this.add(mat, g, color);
  }

  /** Vlak in het uv-vlak op diepte w, eventueel met gaten. back = naar binnen gericht. */
  poly(mat: MatName, outline: Pt[], holes: Pt[][], w: number, color?: RGB, back = false): void {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p[0], p[1])));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ShapeGeometry(shape).toNonIndexed();
    if (back) {
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i += 3) {
        const x = p.getX(i), y = p.getY(i);
        p.setXY(i, p.getX(i + 1), p.getY(i + 1));
        p.setXY(i + 1, x, y);
      }
      g.computeVertexNormals();
    }
    g.translate(0, 0, w);
    this.add(mat, g, color);
  }

  /** Dagkanten: band langs een ring van w1 naar w0, kijkend naar het midden van de ring (inward) of naar buiten. */
  band(mat: MatName, ring: Pt[], w0: number, w1: number, inward: boolean, color?: RGB, closed = true): void {
    const pos: number[] = [];
    const ccw = area(ring) > 0;
    const n = ring.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5) continue;
      const flip = ccw === inward;
      const [p, q] = flip ? [b, a] : [a, b];
      pos.push(p[0], p[1], w1, p[0], p[1], w0, q[0], q[1], w0, p[0], p[1], w1, q[0], q[1], w0, q[0], q[1], w1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    this.add(mat, g, color);
  }

  /** Lijstwerk: profiel [w,v] (van onder naar boven) getrokken langs u, met dichte kopse kanten. */
  moulding(mat: MatName, u0: number, u1: number, profile: Pt[], color?: RGB): void {
    const shape = new THREE.Shape(profile.map((p) => new THREE.Vector2(-p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(shape, { depth: u1 - u0, bevelEnabled: false });
    // extrusie loopt langs z; draai z -> u en -x -> w
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    g.translate(u0, 0, 0);
    this.add(mat, g, color);
  }

  /** Laagje sneeuw met een afgeronde voorkant op een richel. */
  snow(u0: number, u1: number, v: number, w0: number, w1: number, h = 0.07): void {
    if (u1 - u0 < 0.05) return;
    const d = w1 - w0;
    this.moulding('snow', u0 + 0.01, u1 - 0.01, [
      [w0, v], [w1 + 0.01, v], [w1 + 0.015, v + h * 0.45], [w1 - Math.min(0.05, d * 0.3), v + h * 0.9], [w0 + d * 0.3, v + h], [w0, v + h],
    ]);
  }

  cylinder(mat: MatName, x: number, y0: number, y1: number, z: number, r0: number, r1: number, seg: number, color?: RGB, open = false): void {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open);
    g.translate(x, (y0 + y1) / 2, z);
    this.add(mat, g, color);
  }

  /** Dunne staaf tussen twee punten. */
  rod(mat: MatName, a: THREE.Vector3, b: THREE.Vector3, r: number, color?: RGB, seg = 4): void {
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    this.add(mat, g, color);
  }

  /** Lampje. Er zijn er duizenden, dus de hoekpunten gaan meteen in één lijst in plaats van elk in een eigen geometrie. */
  bulb(p: THREE.Vector3, r: number, color: RGB): void {
    const g = r >= 0.03 ? ball(r * 0.9) : diamond(r), P = g.attributes.position.array, N = g.attributes.normal.array, e = this.matrix.elements, o = this.bulbs;
    tmpColor.setHex(color);
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] + p.x, y = P[i + 1] + p.y, z = P[i + 2] + p.z, a = N[i], b = N[i + 1], c = N[i + 2];
      o.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      o.nor.push(e[0] * a + e[4] * b + e[8] * c, e[1] * a + e[5] * b + e[9] * c, e[2] * a + e[6] * b + e[10] * c);
      o.col.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }
  private bulbs = { pos: [] as number[], nor: [] as number[], col: [] as number[] };
  private flushBulbs(): void {
    const { pos, nor, col } = this.bulbs; if (!pos.length) return; const g = new THREE.BufferGeometry(), n = pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const list = this.parts.get('bulb'); if (list) list.push(g); else this.parts.set('bulb', [g]); this.bulbs = { pos: [], nor: [], col: [] };
  }

  /** Lichtsnoer dat doorhangt. */
  lights(a: THREE.Vector3, b: THREE.Vector3, sag: number, spacing: number, colors: RGB[], r = 0.035): void {
    const len = a.distanceTo(b);
    const n = Math.max(2, Math.round(len / spacing));
    let prev = a.clone();
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= sag * 4 * t * (1 - t);
      this.rod('trim', prev, p, 0.008, 0x1c1c1c, 3);
      if (i < n) this.bulb(p.clone().add(new THREE.Vector3(0, -0.05, 0)), r, colors[i % colors.length]);
      prev = p;
    }
  }

  /** Bord met tekst, voorkant op w. */
  sign(text: string, uc: number, vc: number, height: number, w: number, style: SignStyle, maxWidth = 99): number {
    const s = signUv(text, style);
    let h = height, wd = height * s.aspect;
    if (wd > maxWidth) { h *= maxWidth / wd; wd = maxWidth; }
    const g = new THREE.PlaneGeometry(wd, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, s.u0 + uv.getX(i) * (s.u1 - s.u0), s.v0 + uv.getY(i) * (s.v1 - s.v0));
    }
    g.translate(uc, vc, w);
    this.add('sign', g, 0xffffff, true);
    return wd;
  }

  /** Verlicht raam: kiest een interieur uit de atlas. */
  litPane(ring: Pt[], w: number, pick: number, color: RGB): void {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], p[1])))).toNonIndexed();
    g.translate(0, 0, w);
    const us = ring.map((p) => p[0]), vs = ring.map((p) => p[1]);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const c = interiorUv(pick);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = c.u0 + ((pos.getX(i) - u0) / (u1 - u0)) * (c.u1 - c.u0);
      uv[i * 2 + 1] = c.v0 + ((pos.getY(i) - v0) / (v1 - v0)) * (c.v1 - c.v0);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.add('window-lit', g, color, true);
  }

  finish(name: string, quality: 'low' | 'high'): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    const mats = materials(quality); this.flushBulbs();
    for (const [key, list] of this.parts) {
      const g = mergeGeometries(list, false);
      if (!g) throw new Error(`samenvoegen mislukt: ${name}/${key}`);
      const mesh = new THREE.Mesh(g, mats[key]);
      mesh.name = `${name}:${key}`;
      mesh.castShadow = key !== 'bulb' && key !== 'sign' && key !== 'window-lit' && key !== 'glass';
      mesh.receiveShadow = key !== 'bulb';
      group.add(mesh);
    }
    return group;
  }
}

function area(r: Pt[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** uv in meters, geprojecteerd langs de grootste normaalas. */
function planarUv(g: THREE.BufferGeometry): void {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny > nx && ny > nz) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); }
    else if (nx > nz) { uv[i * 2] = p.getZ(i); uv[i * 2 + 1] = p.getY(i); }
    else { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
