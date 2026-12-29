// Gedeelde hulp voor de gebouwen langs het Oude Winschoterdiep.
import * as THREE from 'three';
import type { Kit, MatName, Opening, P2 } from '../centrum/kit';

export type XZ = [number, number];
export function ccw(p: XZ[]): XZ[] {
  const a = p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
  return a < 0 ? p : [...p].reverse();
}
/** De vier wanden van een blok; in `fn` loopt x langs de wand (0 = links voor wie ervoor staat) en wijst z naar buiten. */
export type Kant = 'z+' | 'x+' | 'z-' | 'x-';
export function blok(k: Kit, x0: number, x1: number, z0: number, z1: number, fn: (len: number, kant: Kant) => void) {
  const w = x1 - x0, d = z1 - z0;
  k.at(x0, 0, z1, 0, () => fn(w, 'z+')); k.at(x1, 0, z1, Math.PI / 2, () => fn(d, 'x+'));
  k.at(x1, 0, z0, Math.PI, () => fn(w, 'z-')); k.at(x0, 0, z0, -Math.PI / 2, () => fn(d, 'x-'));
}
export const muur = (k: Kit, mat: MatName, len: number, y0: number, y1: number, o: Opening[], color: number) => k.wall(mat, [[0, y0], [len, y0], [len, y1], [0, y1]], o, color);
export function raam(r: () => number, x0: number, y0: number, x1: number, y1: number, o: Partial<Opening> = {}): Opening {
  return { x: (x0 + x1) / 2, y: y0, w: x1 - x0, h: y1 - y0, depth: 0.2, fill: r() < 0.4 ? 'window-lit' : 'glass', bars: [2, 1], barW: 0.08, barColor: 0x3a4044, sill: false, ...o };
}
/** Vliesgevel: ruiten met stijlen, sommige velden dicht. `dicht` = kans op een paneel in plaats van glas. */
export function pui(k: Kit, r: () => number, x0: number, x1: number, y0: number, y1: number, z: number, stap: number, stijl: number, dicht = 0, paneel = 0xd4d8d6) {
  const n = Math.max(1, Math.round((x1 - x0) / stap)), w = (x1 - x0) / n; let aan = r() < 0.5;
  for (let i = 0; i < n; i++) {
    if (r() < 0.35) aan = !aan; const a = x0 + i * w, p = r() < dicht;
    k.quad(p ? 'plain' : aan ? 'window-lit' : 'glass', [a, y0, z], [a + w, y0, z], [a + w, y1, z], [a, y1, z], p ? paneel : undefined);
    k.box('metal', a, y0, z + 0.05, 0.08, y1 - y0, 0.1, stijl);
  }
  k.box('metal', x1, y0, z + 0.05, 0.08, y1 - y0, 0.1, stijl);
}
export const dak = (k: Kit, x0: number, x1: number, z0: number, z1: number, y: number) => k.cap('snow', [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as P2[], y);
/** Letters op een vlak bord. */
export function letters(tekst: string, w: number, h: number, inkt: string, grond: string): THREE.Mesh {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round((2048 * h) / w); const x = cv.getContext('2d')!;
  x.fillStyle = grond; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = inkt; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${Math.round(cv.height * 0.95)}px Arial, sans-serif`;
  const b = x.measureText(tekst).width; x.translate(1024, cv.height * 0.54); x.scale((2048 * 0.97) / b, 1); x.fillText(tekst, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
}
