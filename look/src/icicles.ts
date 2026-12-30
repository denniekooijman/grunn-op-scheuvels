// IJspegels onder de dakranden: één trosje, per muurtegel geïnstanced, alleen dichtbij zichtbaar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quality } from './quality';
import { rng } from './shared';

/** Een trosje van 0,6 m breed; hangt vanaf y=0 omlaag. */
function cluster(): THREE.BufferGeometry {
  const r = rng(41), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const len = 0.07 + r() * r() * 0.34, rad = 0.012 + len * 0.045;
    parts.push(new THREE.ConeGeometry(rad, len, 3, 1, true).rotateX(Math.PI).translate(-0.27 + i * 0.09 + (r() - 0.5) * 0.04, -len / 2, (r() - 0.5) * 0.025));
  }
  return mergeGeometries(parts)!;
}

export function icicles(walls: THREE.Mesh[], quality: Quality) {
  const object = new THREE.Group(); object.name = 'ijspegels';
  const geometry = cluster(), material = new THREE.MeshStandardMaterial({ color: 0xcfe2f4, emissive: 0x1c2836, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.78 });
  const tiles: THREE.InstancedMesh[] = [], m = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3();
  for (const wall of walls) {
    const g = wall.geometry, pos = g.getAttribute('position'), uv = g.getAttribute('uv'), top = g.getAttribute('aTop'), seed = g.getAttribute('aSeed'), idx = g.index;
    if (!uv || !top || !seed) continue;
    wall.updateWorldMatrix(true, false);
    const list: THREE.Matrix4[] = [], seen = new Set<string>(), n = idx ? idx.count : pos.count;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let t = 0; t < n; t += 3) {
      const tri = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k));
      for (let e = 0; e < 3; e++) {
        const a = tri[e], b = tri[(e + 1) % 3], c = tri[(e + 2) % 3];
        // Een rand op goothoogte, met de rest van de driehoek eronder.
        if (Math.abs(uv.getY(a) - top.getX(a)) > 0.03 || Math.abs(uv.getY(b) - top.getX(b)) > 0.03 || uv.getY(c) > top.getX(c) - 0.3) continue;
        A.fromBufferAttribute(pos, a).applyMatrix4(wall.matrixWorld); B.fromBufferAttribute(pos, b).applyMatrix4(wall.matrixWorld); C.fromBufferAttribute(pos, c).applyMatrix4(wall.matrixWorld);
        const len = Math.hypot(B.x - A.x, B.z - A.z), s = seed.getX(a); if (len < 0.8) continue;
        const key = `${Math.round((A.x + B.x) * 5)},${Math.round((A.y + B.y) * 5)},${Math.round((A.z + B.z) * 5)}`; if (seen.has(key)) continue; seen.add(key);
        const r = rng(Math.floor(s * 1e6) + Math.round(A.x * 7 + A.z * 13));
        if (r() > 0.6) continue; // niet elk dak druipt
        const tx = (B.x - A.x) / len, tz = (B.z - A.z) / len;
        let nx = -tz, nz = tx; if (nx * (C.x - A.x) + nz * (C.z - A.z) > 1e-4) { nx = -nx; nz = -nz; }
        // Naar buiten: de kant van de muurnormaal.
        const nor = g.getAttribute('normal'); if (nor) { const o = new THREE.Vector3().fromBufferAttribute(nor, a).transformDirection(wall.matrixWorld); nx = o.x; nz = o.z; }
        const yaw = Math.atan2(nx, nz);
        for (let d = 0.35 + r() * 0.5; d < len - 0.3; d += 0.6 + (r() < 0.3 ? r() * 1.6 : 0)) {
          at.lerpVectors(A, B, d / len); at.x += nx * 0.07; at.z += nz * 0.07; at.y -= 0.04;
          turn.setFromAxisAngle(up, yaw + (r() < 0.5 ? Math.PI : 0));
          list.push(m.compose(at, turn, size.set(1, 0.6 + r() * 0.8, 1)).clone());
        }
      }
    }
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((x, i) => mesh.setMatrixAt(i, x)); mesh.computeBoundingSphere(); mesh.visible = false; tiles.push(mesh); object.add(mesh);
  }
  let q = quality;
  return {
    object,
    update(_dt: number, focus: THREE.Vector3) { const far = q.name === 'low' ? 0 : q.name === 'medium' ? 25 : 45; for (const t of tiles) { const s = t.boundingSphere!; t.visible = far > 0 && s.center.distanceTo(focus) - s.radius < far; } },
    setQuality(n: Quality) { q = n; },
  };
}
