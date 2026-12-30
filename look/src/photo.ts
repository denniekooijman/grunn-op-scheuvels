// Gedeelde CC0-fototexturen van Poly Haven op gevels, straten, daken, kades en houtwerk. Zonder de bestanden blijft alles zoals het was.
import * as THREE from 'three';

export const PHOTO_FILES = [
  'baksteen_kleur', 'baksteen_relief',
  'klinker_kleur', 'klinker_relief',
  'pleister_kleur', 'pleister_relief',
  'dak_kleur', 'dak_relief',
  'beton_kleur', 'beton_relief',
  'hout_kleur', 'hout_relief',
] as const;

const PHOTO_KEYS = [
  'uBrickCol', 'uBrickNor',
  'uCobbleCol', 'uCobbleNor',
  'uPlasterCol', 'uPlasterNor',
  'uRoofCol', 'uRoofNor',
  'uConcreteCol', 'uConcreteNor',
  'uWoodCol', 'uWoodNor',
] as const;

const makeBlank = (rgba: [number, number, number, number]) => {
  const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
  t.needsUpdate = true;
  return t;
};
const blankCol = makeBlank([128, 128, 128, 255]);
const blankNor = makeBlank([128, 128, 255, 255]);

export const photoUniforms = {
  uPhotoOn: { value: 0 },
  uBrickCol: { value: blankCol as THREE.Texture }, uBrickNor: { value: blankNor as THREE.Texture },
  uCobbleCol: { value: blankCol as THREE.Texture }, uCobbleNor: { value: blankNor as THREE.Texture },
  uPlasterCol: { value: blankCol as THREE.Texture }, uPlasterNor: { value: blankNor as THREE.Texture },
  uRoofCol: { value: blankCol as THREE.Texture }, uRoofNor: { value: blankNor as THREE.Texture },
  uConcreteCol: { value: blankCol as THREE.Texture }, uConcreteNor: { value: blankNor as THREE.Texture },
  uWoodCol: { value: blankCol as THREE.Texture }, uWoodNor: { value: blankNor as THREE.Texture },
};

let loading: Promise<void> | undefined;
/** Haalt de foto's op uit `base` en zet ze aan zodra ze er allemaal zijn. */
export function loadPhotos(base: string, anisotropy = 8): Promise<void> {
  return (loading ??= Promise.all(PHOTO_FILES.map((f) => new THREE.TextureLoader().loadAsync(`${base}${encodeURIComponent(f)}.jpg`))).then((list) => {
    list.forEach((t, i) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = anisotropy;
      t.colorSpace = PHOTO_FILES[i].endsWith('kleur') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      photoUniforms[PHOTO_KEYS[i]].value = t;
    });
    photoUniforms.uPhotoOn.value = 1;
  }).catch(() => {}));
}

interface PhotoMatCfg {
  col: keyof typeof photoUniforms;
  nor: keyof typeof photoUniforms;
  scale: number;
  minC: number;
  maxC: number;
  str: number;
  nStr: number;
  snowGate: boolean;
}

const PHOTO_MATS: Record<string, PhotoMatCfg> = {
  stone: { col: 'uConcreteCol', nor: 'uConcreteNor', scale: 2.0, minC: 0.55, maxC: 1.45, str: 0.65, nStr: 0.45, snowGate: false },
  roof: { col: 'uRoofCol', nor: 'uRoofNor', scale: 3.0, minC: 0.50, maxC: 1.50, str: 0.55, nStr: 0.50, snowGate: false },
  hout: { col: 'uWoodCol', nor: 'uWoodNor', scale: 1.8, minC: 0.45, maxC: 1.70, str: 0.85, nStr: 0.60, snowGate: true },
};

/** Voegt triplanaire fototextuur- en normaaldetail toe aan `stone`-, `roof`- en `hout`-materialen (slaat `euroborg` over). */
export function applyPhotoDetail(root: THREE.Object3D): void {
  if (root.name === 'euroborg') return;
  const stack: THREE.Object3D[] = [root];
  while (stack.length) {
    const obj = stack.pop()!;
    if (obj !== root && obj.name === 'euroborg') continue;
    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.photoPatched) continue;
        if (!Object.prototype.hasOwnProperty.call(PHOTO_MATS, m.name)) continue;
        const name = m.name;
        const cfg = PHOTO_MATS[name];
        m.userData.photoPatched = true;
        const prev = m.onBeforeCompile;
        const prevKey = m.customProgramCacheKey;
        m.onBeforeCompile = function (sh, r) {
          prev.call(m, sh, r);
          Object.assign(sh.uniforms, {
            uPhotoOn: photoUniforms.uPhotoOn,
            uPhCol: photoUniforms[cfg.col],
            uPhNor: photoUniforms[cfg.nor],
          });
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vPhW, vPhN;')
            .replace('#include <project_vertex>', `#include <project_vertex>
            { vec4 phP = vec4(transformed, 1.);
              vec3 phNv = objectNormal;
            #ifdef USE_BATCHING
              phP = batchingMatrix * phP;
              mat3 phBm = mat3(batchingMatrix);
              phNv /= vec3(dot(phBm[0], phBm[0]), dot(phBm[1], phBm[1]), dot(phBm[2], phBm[2]));
              phNv = phBm * phNv;
            #endif
            #ifdef USE_INSTANCING
              phP = instanceMatrix * phP;
              mat3 phIm = mat3(instanceMatrix);
              phNv /= vec3(dot(phIm[0], phIm[0]), dot(phIm[1], phIm[1]), dot(phIm[2], phIm[2]));
              phNv = phIm * phNv;
            #endif
              vPhW = (modelMatrix * phP).xyz;
              vPhN = normalize(mat3(modelMatrix) * phNv); }`);
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
uniform float uPhotoOn;
uniform sampler2D uPhCol, uPhNor;
varying vec3 vPhW, vPhN;`)
            .replace('#include <color_fragment>', `#include <color_fragment>
vec3 phN = normalize(vPhN);
vec3 phUp = abs(phN.y) > 0.7 ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
vec3 phT = normalize(cross(phUp, phN));
vec3 phB = cross(phN, phT);
vec2 phUv = vec2(dot(vPhW, phT), dot(vPhW, phB)) / ${cfg.scale.toFixed(1)};
vec3 phRel = texture2D(uPhCol, phUv).rgb / max(textureLod(uPhCol, phUv, 16.).rgb, vec3(.02));
float phGate = ${cfg.snowGate ? '(1. - smoothstep(.55, .75, dot(diffuseColor.rgb, vec3(.3, .6, .1))))' : '1.'};
float phOn = uPhotoOn * phGate;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * clamp(phRel, ${cfg.minC.toFixed(2)}, ${cfg.maxC.toFixed(2)}), phOn * ${cfg.str.toFixed(2)});`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec2 phNn = (texture2D(uPhNor, phUv).xy * 2. - 1.) * ${cfg.nStr.toFixed(2)} * phOn;
vec3 phNw = normalize(phN + phT * phNn.x + phB * phNn.y);
normal = normalize(mix(normal, (viewMatrix * vec4(phNw, 0.)).xyz, phOn));`);
        };
        m.customProgramCacheKey = () => `${prevKey.call(m)}|photo-${name}`;
        m.needsUpdate = true;
      }
    }
    for (const child of obj.children) stack.push(child);
  }
}
