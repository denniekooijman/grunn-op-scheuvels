import * as THREE from 'three';
import { WARM, shared } from './shared';
import type { Quality } from './quality';

/**
 * Licht van de hele stad in één kaart, van bovenaf gezien. Elke lantaarn en etalage telt mee, ook ver weg en ook op 'low',
 * voor de prijs van twee texture-lookups per beeldpunt; echte puntlichten zijn er niet meer.
 *   licht: R = sterkte, G en B = richting naar de lamp maal sterkte (m), A = hoogte van de lamp maal sterkte
 *   plek:  R = 1 tegen een gevel, 0 vanaf 6 m; G = 1 waar sneeuwgrond is, B = 1 waar bestrating ligt (die wint)
 *   grond: hoogte van het maaiveld
 */
const black = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
export const city = {
  uCityLight: { value: black() as THREE.Texture }, uCityMap: { value: black() as THREE.Texture }, uCityGround: { value: black() as THREE.Texture },
  /** x0, z0, 1/breedte, 1/diepte */ uCityBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uCityGroundBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** ijshoogte, 1 als de kaart er is, mist per meter */ uCityPar: { value: new THREE.Vector3(0, 0, 0) },
  uFogSun: { value: new THREE.Color() }, uCityLamps: shared.uLamps, uFogDir: shared.uSunDir, uCityNight: shared.uNight,
};

const PARS = /* glsl */ `
#ifndef CITY_LIT
#define CITY_LIT
uniform sampler2D uCityLight,uCityMap,uCityGround; uniform vec4 uCityBox,uCityGroundBox; uniform vec3 uCityPar,uFogSun,uFogDir; uniform float uCityNight,uCityLamps;
/** Hoeveel hemellicht hier nog komt: minder vlak bij gevels en laag bij de grond. */
float cityShade(vec3 p,vec3 n){
  if(uCityPar.y<.5) return 1.; float near=texture2D(uCityMap,(p.xz-uCityBox.xy)*uCityBox.zw).r; float g=texture2D(uCityGround,(p.xz-uCityGroundBox.xy)*uCityGroundBox.zw).r;
  float h=p.y-g; if(h<-.35) h=p.y-uCityPar.x; h=max(h,0.); float up=clamp(n.y,0.,1.);
  float corner=mix(1.,.40,near*near)*mix(1.,.86,near); float low=smoothstep(3.2,.4,h);
  return mix(mix(.50,1.,smoothstep(-.1,1.9,h)),mix(1.,corner,low),up);
}
#endif`;
const BEGIN = /* glsl */ `
#if defined( RE_Direct )
{ vec3 cP=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz; vec3 cN=(vec4(geometryNormal,0.)*viewMatrix).xyz;
  #ifdef RE_IndirectDiffuse
  irradiance*=cityShade(cP,cN);
  #endif
  vec4 cL=texture2D(uCityLight,(cP.xz-uCityBox.xy)*uCityBox.zw);
  if(cL.r*uCityLamps>.004){ vec3 cD=vec3(cL.g,cL.a-cP.y*cL.r,cL.b)/cL.r; float cr=dot(cD.xz,cD.xz);
    // De kaart geldt op de grond; hoger of lager langs een gevel verschuift de afstand. Boven de lamp houdt de kap het licht tegen.
    float ck=min((cr+11.)/(cr+cD.y*cD.y+1.2),2.6)*smoothstep(-4.5,.6,cD.y); IncidentLight cityLamp; cityLamp.visible=true;
    vec3 cV=(viewMatrix*vec4(cD,0.)).xyz; cityLamp.direction=cV/max(length(cV),1e-4); cityLamp.color=vec3(${[WARM.lamp.r, WARM.lamp.g, WARM.lamp.b].map((v) => v.toFixed(3)).join()})*cL.r*ck*uCityLamps*mix(.45,1.,uCityNight);
    RE_Direct( cityLamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
}
#endif`;
const FOG = /* glsl */ `
#if defined( USE_FOG ) && defined( CITY_LIT ) && defined( FOG_EXP2 )
{ vec3 fV=(vec4(-vViewPosition,0.)*viewMatrix).xyz; float fd=length(fV); float air=exp(-fogDensity*fogDensity*fd*fd);
  // Grondmist: een dunne deken die vooral boven het ijs en in de verte van de straat hangt.
  float y0=max(cameraPosition.y-uCityPar.x,0.)/4.5,y1=max(cameraPosition.y+fV.y-uCityPar.x,0.)/4.5; float dy=y1-y0; float lay=abs(dy)<.01?exp(-y0):(exp(-y0)-exp(-y1))/dy;
  float mist=exp(-uCityPar.z*max(fd-9.,0.)*lay); float toward=max(dot(normalize(fV.xz+1e-5),normalize(uFogDir.xz+1e-5)),0.);
  gl_FragColor.rgb=mix(mix(fogColor,uFogSun,toward*toward*toward*.75),gl_FragColor.rgb,air*mist); }
#elif defined( USE_FOG )`;

let patched = false;
/** Moet vóór de eerste shader gebeuren; daarna rekent elk standaardmateriaal in het spel mee, ook dat van de herkenningspunten. */
export function installCityLight() {
  if (patched) return; patched = true; const C = THREE.ShaderChunk, U = THREE.UniformsUtils as { clone: (u: Record<string, THREE.IUniform>) => Record<string, THREE.IUniform> }, clone = U.clone;
  C.lights_pars_begin = PARS + '\n' + C.lights_pars_begin;
  C.lights_fragment_begin += BEGIN;
  if (!C.fog_fragment.includes('#ifdef USE_FOG')) console.warn('[look] mist niet gevonden in deze three-versie');
  C.fog_fragment = C.fog_fragment.replace('#ifdef USE_FOG', FOG);
  // Deze uniforms horen bij alle materialen samen, dus gedeeld in plaats van gekopieerd.
  U.clone = (u) => { const o = clone(u); if (u === THREE.ShaderLib.physical.uniforms) Object.assign(o, city); return o; };
}

export interface LightSource { x: number; /** hoogte van de lamp */ y: number; z: number; /** sterkte recht onder de lamp */ power: number; reach: number }
export interface CityInput {
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number }; iceY: number;
  /** Omtrekken van gebouwen: x,z,x,z,... */ buildings: number[][];
  ground: { heights: Int16Array; nx: number; nz: number; cell: number };
  sources: LightSource[]; /** Meshes met sneeuwgrond, in wereldcoördinaten. */ snow: THREE.BufferGeometry[]; /** Bestrating; ligt op de sneeuwgrond en wint dus. */ pave: THREE.BufferGeometry[];
}

let prev: { light: THREE.WebGLRenderTarget; map: THREE.WebGLRenderTarget; ground: THREE.DataTexture } | null = null;
/** Tekent de kaarten op de videokaart; duurt hooguit enkele milliseconden. Opnieuw zodra er een stuk stad bij komt. */
export function bakeCity(renderer: THREE.WebGLRenderer, q: Quality, o: CityInput) {
  const { minX, minZ, maxX, maxZ } = o.bounds, w = maxX - minX, d = maxZ - minZ, S = q.name === 'low' ? 1024 : 2048, W = w >= d ? S : Math.round((S * w) / d), H = w >= d ? Math.round((S * d) / w) : S;
  const box = city.uCityBox.value.set(minX, minZ, 1 / w, 1 / d), cam = new THREE.Camera(), clip = 'vec4((w-uBox.xy)*uBox.zw*2.-1.,0.,1.)', u = { uBox: { value: box } };
  const mat = (vs: string, fs: string, max: boolean) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: `precision highp float; uniform vec4 uBox; ${vs}`, fragmentShader: `precision highp float; out vec4 o; ${fs}`, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: max ? THREE.MaxEquation : THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const quads = (n: number, attrs: Record<string, [Float32Array, number]>) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('corner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); return g; };
  const target = (type: THREE.TextureDataType) => { const t = new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); return t; };
  const draw = (rt: THREE.WebGLRenderTarget, scene: THREE.Scene) => {
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.render(scene, cam); renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(color, alpha);
  };
  const scene = new THREE.Scene(), add = (g: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh); };

  // De meetkunde van de stad zelf blijft; wat hier gemaakt is mag na het tekenen weg.
  // Licht
  const p = new Float32Array(o.sources.length * 3), a = new Float32Array(o.sources.length * 2); o.sources.forEach((s, i) => { p.set([s.x, s.y, s.z], i * 3); a.set([s.power, s.reach], i * 2); });
  const lm = mat('in vec2 corner; in vec3 at; in vec2 how; flat out vec3 vL; flat out vec2 vH; out vec2 vP; void main(){ vec2 w=at.xz+corner*how.y; vP=w; vL=at; vH=how; gl_Position=' + clip + '; }',
    'flat in vec3 vL; flat in vec2 vH; in vec2 vP; void main(){ vec2 d=vL.xz-vP; float r=dot(d,d),q=r/(vH.y*vH.y); if(q>=1.) discard; float e=vH.x*11./(r+11.)*(1.-q)*(1.-q); o=vec4(e,d*e,vL.y*e); }', false);
  const lg = quads(o.sources.length, { at: [p, 3], how: [a, 2] });
  add(lg, lm); const light = target(THREE.HalfFloatType); draw(light, scene); scene.clear(); lg.dispose();

  // Afstand tot gevels, en waar sneeuwgrond ligt
  let n = 0; for (const r of o.buildings) n += r.length / 2; const s = new Float32Array(n * 4); let k = 0;
  for (const r of o.buildings) for (let i = 0, m = r.length; i < m; i += 2) { s[k++] = r[i]; s[k++] = r[i + 1]; s[k++] = r[(i + 2) % m]; s[k++] = r[(i + 3) % m]; }
  const wm = mat('in vec2 corner; in vec4 seg; flat out vec4 vS; out vec2 vP; void main(){ vec2 c=(seg.xy+seg.zw)*.5,e=seg.zw-seg.xy; float l=length(e); e=l>1e-4?e/l:vec2(1.,0.); vec2 w=c+e*corner.x*(l*.5+6.)+vec2(-e.y,e.x)*corner.y*6.; vP=w; vS=seg; gl_Position=' + clip + '; }',
    'flat in vec4 vS; in vec2 vP; void main(){ vec2 e=vS.zw-vS.xy,q=vP-vS.xy; float d=length(q-e*clamp(dot(q,e)/max(dot(e,e),1e-6),0.,1.)); o=vec4(max(0.,1.-d/6.),0.,0.,0.); }', true);
  const sm = mat('in vec3 position; void main(){ vec2 w=position.xz; gl_Position=' + clip + '; }', 'void main(){ o=vec4(0.,1.,0.,0.); }', true);
  const pm = mat('in vec3 position; void main(){ vec2 w=position.xz; gl_Position=' + clip + '; }', 'void main(){ o=vec4(0.,0.,1.,0.); }', true);
  const wg = quads(n, { seg: [s, 4] });
  add(wg, wm); for (const g of o.snow) add(g, sm); for (const g of o.pave) add(g, pm); const map = target(THREE.UnsignedByteType); draw(map, scene); scene.clear(); wg.dispose(); for (const m of [lm, wm, sm, pm]) m.dispose();

  // Maaiveld
  const h = new Uint16Array(o.ground.heights.length); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(o.ground.heights[i] / 100);
  const g = new THREE.DataTexture(h, o.ground.nx, o.ground.nz, THREE.RedFormat, THREE.HalfFloatType); g.minFilter = g.magFilter = THREE.LinearFilter; g.unpackAlignment = 1; g.needsUpdate = true;
  const c = o.ground.cell; city.uCityGroundBox.value.set(minX - c / 2, minZ - c / 2, 1 / (o.ground.nx * c), 1 / (o.ground.nz * c));
  const old = prev, init = old ? null : [city.uCityLight.value, city.uCityMap.value, city.uCityGround.value];
  city.uCityLight.value = light.texture; city.uCityMap.value = map.texture; city.uCityGround.value = g; city.uCityPar.value.x = o.iceY; city.uCityPar.value.y = 1;
  prev = { light, map, ground: g };
  if (old) { old.light.dispose(); old.map.dispose(); old.ground.dispose(); } else init?.forEach((t) => t.dispose());
}
