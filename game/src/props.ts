// Things the map data only gives as a spot: jetties, and lanterns on walls and over the street.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Prop, XZ } from './contract';
import { REACH, type Arm, type Cable } from './lanterns';

const lit = () => Object.assign(new THREE.MeshStandardMaterial({ color: 0xffd59a, emissive: 0xffb45e, emissiveIntensity: 1.6, roughness: 0.6 }), { name: 'window-lit' });
function paint(g: THREE.BufferGeometry, color: number) {
  const c = new THREE.Color(color), a = new Float32Array(g.getAttribute('position').count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/** Jetties and mooring posts: planks on their real outline, with the snow still on them. */
export function buildPiers(piers: { outer: XZ[]; y0: number; y1: number }[]): THREE.Object3D {
  const slab = (p: { outer: XZ[] }, y: number, depth: number, color: number) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(p.outer.map(([x, z]) => new THREE.Vector2(x, -z))), { depth, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color);
  const parts = piers.flatMap((p) => [slab(p, p.y0 - 0.1, p.y1 - p.y0 + 0.02, 0x4a3b30), slab(p, p.y1 - 0.08, 0.1, 0xe9eef6)]);
  if (!parts.length) return new THREE.Group();
  const mesh = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, name: 'hout' }));
  mesh.name = 'steigers'; mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

/** Lanterns without a post: on a bracket against a facade, or on a cable over the street. */
export function buildLanterns(arms: Arm[], cables: Cable[]): Prop {
  const iron = 0x16231d, group = new THREE.Group(); group.name = 'lantaarns-gevel';
  const part = (g: THREE.BufferGeometry, color: number) => paint(g.toNonIndexed().deleteAttribute('uv'), color);
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, color = iron) => part(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5, 1, true)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  // The lantern itself, around its light: a glass that widens upwards, below a cap with snow.
  const glass = new THREE.CylinderGeometry(0.17, 0.1, 0.32, 6);
  const head = [part(new THREE.CylinderGeometry(0.1, 0.22, 0.1, 6), iron).translate(0, 0.21, 0), part(new THREE.CylinderGeometry(0.05, 0.19, 0.06, 6), 0xeef2fa).translate(0, 0.28, 0), part(new THREE.CylinderGeometry(0.11, 0.05, 0.05, 6), iron).translate(0, -0.185, 0)];
  // The bracket: a plate on the wall (at z = -REACH), an arm and a curved stay.
  const curve = Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * Math.PI * 0.5; return v(0, 0.42 - 0.42 * (1 - Math.sin(a)), -REACH + 0.03 + 0.4 * (1 - Math.cos(a))); });
  const bracket = [...head, part(new THREE.BoxGeometry(0.1, 0.56, 0.04), iron).translate(0, 0.2, -REACH), rod(v(0, 0.42, -REACH - 0.05), v(0, 0.42, 0.06), 0.02), rod(v(0, 0.42, 0), v(0, 0.28, 0), 0.014), ...curve.slice(1).map((p, i) => rod(curve[i], p, 0.012))];
  const hanger = [...head, rod(v(0, 0.55, 0), v(0, 0.28, 0), 0.012)];
  const m = new THREE.Matrix4(), copies = (g: THREE.BufferGeometry, mat: THREE.Material, at: (Arm | Cable)[]) => {
    if (!at.length) return;
    const mesh = new THREE.InstancedMesh(g, mat, at.length); at.forEach((p, i) => mesh.setMatrixAt(i, m.makeRotationY('nx' in p ? Math.atan2(p.nx, p.nz) : i).setPosition(p.x, p.y, p.z))); group.add(mesh);
  };
  copies(glass, lit(), [...arms, ...cables]); copies(mergeGeometries(bracket)!, metal, arms); copies(mergeGeometries(hanger)!, metal, cables);
  // The cable sags a little towards the lantern, and is fixed to an eye on both walls.
  const lines = cables.flatMap((c) => {
    const mid = v(c.x, c.y + 0.55, c.z);
    return [c.a, c.b].flatMap((e) => { const end = v(...e), half = end.clone().lerp(mid, 0.5); half.y -= end.distanceTo(mid) * 0.006; return [rod(end, half, 0.014, 0x23262a), rod(half, mid, 0.014, 0x23262a), part(new THREE.BoxGeometry(0.12, 0.12, 0.12), iron).translate(...e)]; });
  });
  if (lines.length) group.add(new THREE.Mesh(mergeGeometries(lines)!, metal));
  return { object: group };
}
