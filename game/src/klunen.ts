// Klunen: walking on skates over a carpet, around a bridge that is too low to skate under.
import * as THREE from 'three';

export function klunMaterials(): Record<string, THREE.Material> {
  return {
    hout: new THREE.MeshStandardMaterial({ color: 0x8a6646, roughness: 0.85, name: 'hout' }),
    loper: new THREE.MeshStandardMaterial({ color: 0x9c2f2a, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
}

export function klunSigns(at: [number, number, number][], y: number): THREE.Object3D {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f4efe2'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#9c2f2a'; c.lineWidth = 18; c.strokeRect(9, 9, 494, 238);
  c.fillStyle = '#2a2320'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 116px Georgia, serif'; c.fillText('Klunen', 256, 134);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4c33, roughness: 0.9 }), board = new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), group = new THREE.Group();
  const post = new THREE.BoxGeometry(0.09, 2, 0.09).translate(0, 1, 0), plate = new THREE.BoxGeometry(1.2, 0.6, 0.05).translate(0, 1.75, 0.06);
  for (const [x, z, angle] of at) {
    const sign = new THREE.Group(), p = new THREE.Mesh(post, wood), b = new THREE.Mesh(plate, [wood, wood, wood, wood, board, board]);
    p.castShadow = b.castShadow = true; sign.add(p, b); sign.position.set(x, y, z); sign.rotation.y = angle; group.add(sign);
  }
  return group;
}
