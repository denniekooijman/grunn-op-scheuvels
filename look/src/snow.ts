import { photoUniforms } from './photo';
import * as THREE from 'three';
import { NOISE_GLSL, rng, shared } from './shared';
import type { Quality } from './quality';

// ---------------------------------------------------------------- gedeelde texturen
let noiseTex: THREE.DataTexture | undefined, bumpTex: THREE.DataTexture | undefined;
const N = 512;

/** Naadloze fbm (periode `base` cellen), genormaliseerd op gemiddelde 0,5 en spreiding 0,18. */
function field(seed: number, base: number, octaves: number, ridged = false): Float32Array {
  const out = new Float32Array(N * N), r = rng(seed); let amp = 0.5;
  for (let o = 0, p = base; o < octaves && p <= N / 2; o++, p *= 2, amp *= 0.52) {
    const g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = r();
    const i0 = new Int32Array(N), i1 = new Int32Array(N), f = new Float32Array(N);
    for (let x = 0; x < N; x++) { const c = (x / N) * p, k = Math.floor(c), t = c - k; i0[x] = k % p; i1[x] = (k + 1) % p; f[x] = t * t * t * (t * (t * 6 - 15) + 10); }
    // Eerst elke rij van het rooster uitrekken, dan pas tussen de rijen mengen: zelfde beeld, een stuk minder rekenwerk.
    const rows = new Float64Array(p * N); for (let j = 0; j < p; j++) for (let x = 0, a = j * p, q = j * N; x < N; x++) rows[q + x] = g[a + i0[x]] * (1 - f[x]) + g[a + i1[x]] * f[x];
    for (let y = 0; y < N; y++) for (let x = 0, a = i0[y] * N, b = i1[y] * N, t = f[y], q = y * N; x < N; x++) {
      const v = rows[a + x] * (1 - t) + rows[b + x] * t; out[q + x] += amp * (ridged ? 1 - Math.abs(2 * v - 1) : v);
    }
  }
  let m = 0, s = 0; for (const v of out) m += v; m /= out.length; for (const v of out) s += (v - m) ** 2; s = Math.sqrt(s / out.length);
  for (let i = 0; i < out.length; i++) out[i] = 0.5 + ((out[i] - m) / s) * 0.18;
  return out;
}
function pack(ch: Float32Array[]): THREE.DataTexture {
  const d = new Uint16Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = THREE.DataUtils.toHalfFloat(ch[c][i]);
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** R,G = grove fbm, B = fijne korrel, A = ribbels (ridged). Eén keer gebouwd en door alles gedeeld. */
export function noiseTexture() { return (noiseTex ??= pack([field(11, 4, 7), field(23, 5, 7), field(37, 40, 3), field(53, 6, 6, true)])); }
/** RG = helling van B per tegel, B = hoogte, A = losse ruis. Helling in de wereld = RG * hoogte / tegelmaat. */
export function bumpTexture() {
  if (bumpTex) return bumpTex; const h = field(71, 5, 6), sx = new Float32Array(N * N), sy = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    sx[y * N + x] = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * N * 0.5;
    sy[y * N + x] = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * N * 0.5;
  }
  return (bumpTex = pack([sx, sy, h, field(83, 9, 5)]));
}

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return [c, g] as const; }
function tileTexture(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; }

/** Kanalen: R = tint per steen, G = steenvlak (0 = voeg), B = hoogte met afgeronde rand. */
function drawBrick(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number) {
  const tone = Math.floor(40 + r() * 190), j = () => (r() - 0.5) * 2;
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `rgb(${tone},${i ? 255 : 120},${90 + i * 42})`; g.beginPath();
    g.roundRect(x + i * 1.3 + j() * 0.6, y + i * 1.3 + j() * 0.6, w - i * 2.6 + j() * 0.7, h - i * 2.6 + j() * 0.7, 4); g.fill();
  }
  for (let i = 0; i < 9; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},255,${v ? 235 : 130},${0.05 + r() * 0.13})`; g.fillRect(x + 4 + r() * (w - 16), y + 4 + r() * (h - 12), 2 + r() * 10, 1 + r() * 4); }
}
let paving: THREE.Texture | undefined, brick: THREE.Texture | undefined;
/** Klinkers in keperverband, 1,6 x 1,6 m. */
function pavingTexture() {
  if (paving) return paving; const [c, g] = canvas(1024, 1024), u = 64;
  // Cel (x,y): k=(x-y) mod 4 bepaalt of hier een liggende (0,1) of staande (2,3) steen begint.
  for (let y = -2; y < 18; y++) for (let x = -2; x < 18; x++) {
    const k = (((x - y) % 4) + 4) % 4, s = rng(((x + 16) % 16) * 97 + ((y + 16) % 16) * 1031 + 9);
    if (k === 0) drawBrick(g, x * u + 3, y * u + 3, 2 * u - 6, u - 6, s); else if (k === 3) drawBrick(g, x * u + 3, y * u + 3, u - 6, 2 * u - 6, s);
  }
  return (paving = tileTexture(c));
}
/** Metselwerk in kruisverband, 1,76 m breed en 16 lagen van 6,5 cm (1,04 m). */
function brickTexture() {
  if (brick) return brick; const [c, g] = canvas(1024, 1024), H = 64, W = 128, r = rng(9);
  for (let y = 0; y < 16; y++) {
    const kop = y % 2 === 1, w = kop ? W / 2 : W, off = kop ? -W / 4 : y % 4 === 2 ? -W / 2 : 0;
    for (let x = 0; x * w < 1024; x++) { const s = Math.floor(r() * 1e9), px = x * w + off; for (const o of px < 0 ? [0, 1024] : [0]) drawBrick(g, px + o + 3, y * H + 4, w - 6, H - 8, rng(s)); }
  }
  return (brick = tileTexture(c));
}

let steps: THREE.Texture | undefined;
/** Voetstappen in de sneeuw, 5 x 5 m, naadloos. R = diepte van de zool, G = opgedrukt randje. */
function stepTexture() {
  if (steps) return steps; const S = 1024, m = S / 5, [c, g] = canvas(S, S), r = rng(77); g.globalCompositeOperation = 'lighter';
  const print = (x: number, y: number, a: number, k: number, deep: number) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -60 || x + ox > S + 60 || y + oy < -60 || y + oy > S + 60) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(k, 1);
      for (const [grow, col] of [[7, `rgba(0,255,0,${0.3 * deep})`], [3, `rgba(0,255,0,${0.4 * deep})`], [0, `rgba(255,0,0,${0.75 * deep})`], [-3, `rgba(255,0,0,${0.25 * deep})`]] as const) {
        g.fillStyle = col; g.beginPath(); g.ellipse(1, -0.055 * m, 0.047 * m + grow, 0.083 * m + grow, 0.06, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0.09 * m, 0.036 * m + grow, 0.046 * m + grow, 0, 0, 7); g.fill();
      }
      g.restore();
    }
  };
  // Elke wandelaar steekt de tegel één keer over en sluit dus aan op zichzelf.
  for (const [dx, dy, n, x0, y0, deep] of [[1, 0, 7, 0, 0.21, 1], [0, 1, 7, 0.37, 0, 0.8], [1, 1, 10, 0, 0.62, 0.9], [-1, 0, 7, 0, 0.47, 0.65], [1, -1, 10, 0.2, 0, 0.55], [0, -1, 7, 0.78, 0, 0.9]]) {
    const l = Math.hypot(dx, dy), a = Math.atan2(dx, -dy), w = r() * 6;
    for (let i = 0; i < n * 2; i++) { const t = (i + 0.5) / (n * 2), side = i % 2 ? 1 : -1, sway = Math.sin(t * Math.PI * 2 + w) * 0.05 * S + side * 0.085 * m; print((x0 + dx * t) * S - (dy / l) * sway + (r() - 0.5) * 6, (y0 + dy * t) * S + (dx / l) * sway + (r() - 0.5) * 6, a + side * 0.12 + (r() - 0.5) * 0.14, side, deep * (0.7 + 0.3 * r())); }
  }
  return (steps = tileTexture(c));
}

// ---------------------------------------------------------------- GLSL
/** Gedeeld door ijs, sneeuw en losse sneeuwkappen. */
export const SNOW_GLSL = /* glsl */ `
${NOISE_GLSL}
#ifndef LOOK_SNOW
#define LOOK_SNOW
uniform sampler2D uNoise,uBump; uniform float uSnow; uniform vec3 uSkyTop,uSkyHorizon;
const vec2 DRIFT=vec2(.912,.410);
vec2 driftUv(vec2 w){ return vec2(dot(w,DRIFT),dot(w,vec2(-DRIFT.y,DRIFT.x))); }
/** Schittering: losse kristallen die alleen vanuit een bepaalde hoek oplichten; celmaat groeit mee met de afstand. */
float glints(vec3 p,vec3 V,float dist){
  
#ifdef LOOK_LOW
  return 0.;
#endif
  float l=log2(max(dist*.55,1.)); float l0=floor(l); float s=0.;
  for(int i=0;i<2;i++){ float cell=.011*exp2(l0+float(i)); vec2 q=(p.xz+p.y*vec2(.71,.53))/cell; vec2 c=floor(q); vec2 h=hash22(c+float(i)*31.);
    float ph=fract(h.x*17.+dot(V,vec3(9.,5.,11.))*(1.+h.y)); float on=smoothstep(.045,.0,abs(ph-.5))*step(.82,hash21(c+3.3));
    s+=on*smoothstep(.34,.06,length(fract(q)-.3-.4*h))*(i==0?1.-fract(l):fract(l)); }
  return s*smoothstep(38.,10.,dist);
}
/** Helling (xz) en hoogte (z-kanaal) van een sneeuwdek. */
vec3 snowRelief(vec2 w){
  vec2 q=driftUv(w); vec3 a=texture2D(uBump,q/vec2(13.,7.)).xyz,b=texture2D(uBump,q/vec2(2.9,1.15)+.37).xyz,c=vec3(0.);
#ifndef LOOK_LOW
  c=texture2D(uBump,w/.43).xyz;
#endif
  vec2 s=a.xy/vec2(13.,7.)*.34+b.xy/vec2(2.9,1.15)*.034+c.xy/.43*.0035;
  return vec3(s.x*DRIFT+s.y*vec2(-DRIFT.y,DRIFT.x),(a.z-.5)*1.1+(b.z-.5)*.45);
}
vec3 snowAlbedo(float h){ return mix(vec3(.55,.645,.80),vec3(.775,.80,.835),clamp(.62+h*.9,0.,1.)); }
vec3 bend(vec3 n,vec2 slope){ return normalize(n-vec3(slope.x,0.,slope.y)+n*dot(n,vec3(slope.x,0.,slope.y))); }
/** Reliëf uit een hoogte in meters, via schermafgeleiden. */
vec3 bumpWorld(vec3 n,vec3 p,float h){
  
#ifdef LOOK_LOW
  return n;
#endif
  vec3 px=dFdx(p),py=dFdy(p); vec3 r1=cross(py,n),r2=cross(n,px); float det=dot(px,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g+n*1e-9);
}
#endif
`;

type Shader = THREE.WebGLProgramParametersWithUniforms;
/** Hangt wereldpositie `vSnW`, gedeelde uniforms en `body` (na normaal en ruwheid, vóór het licht) in een standaardmateriaal. */
export function inject(sh: Shader, uniforms: Record<string, THREE.IUniform>, body: string, opt: { pars?: string; after?: string } = {}) {
  Object.assign(sh.uniforms, { uNoise: { value: noiseTexture() }, uBump: { value: bumpTexture() }, uSnow: shared.uSnow, uSkyTop: shared.uSkyTop, uSkyHorizon: shared.uSkyHorizon }, uniforms);
  if (!sh.vertexShader.includes('vSnW')) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 snP=vec4(transformed,1.);
      #ifdef USE_BATCHING
        snP=batchingMatrix*snP;
      #endif
      #ifdef USE_INSTANCING
        snP=instanceMatrix*snP;
      #endif
        vSnW=(modelMatrix*snP).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSnW; float snGlint=0.,snCover=0.;\n${SNOW_GLSL}`)
      // De glinstering volgt het echte licht, dus blijft weg in de schaduw.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n// Zachte schouder: sneeuw vol in de zon blijft net onder de bloomgrens en houdt tekening.\n{ float sl=max(reflectedLight.directDiffuse.g+reflectedLight.indirectDiffuse.g-.55,0.); float sk=mix(1.,(.55+sl/(1.+sl*1.6))/(.55+sl),snCover); reflectedLight.directDiffuse*=sk; reflectedLight.indirectDiffuse*=sk; }\nreflectedLight.directSpecular+=(reflectedLight.directDiffuse*7.+reflectedLight.indirectDiffuse*2.2)*snGlint;');
  }
  if (opt.pars) sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${opt.pars}\nvoid main() {`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 W=vSnW,V=normalize(cameraPosition-vSnW); float dist=distance(cameraPosition,vSnW); vec3 Nw=inverseTransformDirection(normal,viewMatrix);
  ${body}
  normal=normalize((viewMatrix*vec4(Nw,0.)).xyz); }`);
  if (opt.after) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `${opt.after}\n#include <opaque_fragment>`);
}

function make(name: string, params: THREE.MeshStandardMaterialParameters, uniforms: Record<string, THREE.IUniform>, body: string, pars = '') {
  const m = new THREE.MeshStandardMaterial(params); m.name = name;
  m.onBeforeCompile = (sh) => inject(sh, uniforms, body, { pars }); m.customProgramCacheKey = () => `look-${name}-${body.length}`;
  return m;
}

/** Op 'low' vallen glinstering, fijn reliëf en schermafgeleiden weg. */
export function lowDefine(m: THREE.MeshStandardMaterial, q: Quality) { if (q.name === 'low') m.defines = { ...m.defines, LOOK_LOW: '' }; else if (m.defines) delete m.defines.LOOK_LOW; m.needsUpdate = true; }

/** Sneeuw op alles wat omhoog wijst; `amount` 0..1. Werkt op elk MeshStandardMaterial en behoudt een bestaande onBeforeCompile. */
export function addSnowCap<T extends THREE.MeshStandardMaterial>(material: T, { amount = 1 }: { amount?: number } = {}): T {
  if (material.userData.snowCap) { material.userData.snowCap.value = amount; return material; }
  const u = { value: amount }, prev = material.onBeforeCompile, key = material.customProgramCacheKey; material.userData.snowCap = u;
  material.onBeforeCompile = function (sh, r) {
    prev.call(material, sh, r);
    inject(sh, { uCap: u }, /* glsl */ `
      float capA=uCap*uSnow; vec3 capG=inverseTransformDirection(normalize(vNormal),viewMatrix);
      #ifdef DOUBLE_SIDED
        capG*=faceDirection;
      #endif
      float capN=texture2D(uNoise,W.xz/1.7+W.y*.13).r-.5+(texture2D(uNoise,W.xz/.31+W.y*.4).b-.5)*.5;
      float capH=capG.y+capN*.42-mix(1.05,.42,clamp(capA,0.,1.)); float capM=smoothstep(0.,.13+fwidth(capH),capH)*step(.001,capA);
      if(capM>.001){ vec3 sr=snowRelief(W.xz); vec3 sn=bend(normalize(mix(capG,vec3(0.,1.,0.),.35)),sr.xy*.7);
        Nw=normalize(mix(Nw,sn,capM)); diffuseColor.rgb=mix(diffuseColor.rgb,snowAlbedo(sr.z+(capM-1.)*.8),capM); roughnessFactor=mix(roughnessFactor,.86,capM); metalnessFactor*=1.-capM;
        totalEmissiveRadiance*=1.-capM; snCover=max(snCover,capM); snGlint=max(snGlint,capM*glints(W,V,dist)); }`, { pars: 'uniform float uCap;' });
  };
  material.customProgramCacheKey = () => `${key.call(material)}|cap`; material.needsUpdate = true;
  return material;
}

export interface SnowMaterials {
  snow: THREE.MeshStandardMaterial; road: THREE.MeshStandardMaterial; roof: THREE.MeshStandardMaterial; quay: THREE.MeshStandardMaterial; bridge: THREE.MeshStandardMaterial;
  setIceY(y: number): void; setQuality(q: Quality): void; dispose(): void;
}

/** Baksteen/natuursteen langs het water; gedeeld door kade en brug. */
const WALL = (stone: string) => /* glsl */ `
  vec3 fN=Nw; float up=smoothstep(.55,.85,fN.y),under=smoothstep(.25,.7,-fN.y);
  vec2 t2=normalize(vec2(-fN.z,fN.x)+1e-5); vec2 bu=abs(fN.y)>.7?W.xz:vec2(dot(W.xz,t2),W.y);
  vec3 br=texture2D(uTile,bu/vec2(1.76,1.04)).rgb; float big=texture2D(uNoise,bu/9.).r,mid=texture2D(uNoise,bu/1.3).g,fine=texture2D(uNoise,bu/.24).b;
  vec3 warm=mix(vec3(.13,.042,.028),vec3(.30,.115,.068),br.r)*(.72+.56*big); warm=mix(warm,vec3(.07,.045,.045),step(.86,br.r)*.7);
  vec3 col=mix(vec3(.20,.18,.165)*(.7+.6*mid),warm,br.g);
  // Foto van metselwerk (dezelfde als op de gevels): alleen de afwijking van het gemiddelde.
  vec3 rel=texture2D(uBrickCol,bu/BRICK_M).rgb/max(textureLod(uBrickCol,bu/BRICK_M,16.).rgb,vec3(.02)); col=mix(col,vec3(.17,.068,.047)*clamp(rel,.2,2.8)*(.72+.56*big),uPhotoOn);
  vec2 bn=(texture2D(uBrickNor,bu/BRICK_M).xy*2.-1.)*uPhotoOn;
  // Natuursteen: grote blokken met een smalle voeg.
  vec2 sb=vec2(bu.x/1.1,bu.y/.42); sb.x+=.5*mod(floor(sb.y),2.); vec2 sf=abs(fract(sb)-.5); vec2 sw=fwidth(sb)+.012;
  float seam=max(smoothstep(.5-sw.x,.5,sf.x)*.012/sw.x*1.6,smoothstep(.5-sw.y,.5,sf.y)*.03/max(sw.y,.03)); float tone=hash21(floor(sb));
  vec3 st=vec3(.30,.285,.26)*(.68+.4*tone)*(.75+.5*mid)*(1.-.6*clamp(seam,0.,1.));
  vec2 ctu=bu/CONCRETE_M;
  vec3 stRel=texture2D(uConcreteCol,ctu).rgb/max(textureLod(uConcreteCol,ctu,16.).rgb,vec3(.02));
  st=mix(st,st*clamp(stRel,.45,1.85),uPhotoOn*.75);
  float isStone=${stone}; col=mix(col,st,isStone);
  // Uitgebeten witte zouten, vocht en roetstrepen.
  float drip=texture2D(uNoise,vec2(bu.x/2.1,bu.y/19.)).g; col*=mix(1.,.6,smoothstep(.5,.78,drip)*(1.-up)); col=mix(col,vec3(.42,.42,.41),smoothstep(.68,.95,mid)*.22*(1.-up));
  float hy=W.y-uIceY; float wet=smoothstep(.75,.2,hy+(mid-.5)*.5); col*=mix(vec3(1.),vec3(.45,.50,.47),wet*(1.-up));
  #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
    col*=vColor.rgb;
  #endif
  float detail=smoothstep(26.,6.,dist);
  Nw=bumpWorld(fN,W,detail*mix(br.b*.007*(1.-uPhotoOn),(mid-.5)*.004-clamp(seam,0.,1.)*.008,isStone));
  Nw=normalize(Nw+(vec3(t2.x,0.,t2.y)*bn.x+vec3(0.,1.,0.)*bn.y)*(1.-isStone)*(1.-up)*(1.-under));
  #ifndef LOOK_LOW
    vec2 ctn=(texture2D(uConcreteNor,ctu).xy*2.-1.)*isStone*(1.-up)*(1.-under)*uPhotoOn*.55;
    Nw=normalize(Nw+vec3(t2.x,0.,t2.y)*ctn.x+vec3(0.,1.,0.)*ctn.y);
  #endif
  // Rijp: dicht bij het ijs, in rafelige tongen, en een vleugje op de stenen erboven.
  float tongue=texture2D(uNoise,vec2(bu.x/3.7,bu.y/2.6)).r*1.3+mid*.35-.35; float frost=smoothstep(.26,-.06,hy-.34*tongue-.05*fine)*(.5+.55*fine+.25*mid)+.16*smoothstep(.45,.8,fine*.6+mid*.5)*smoothstep(2.2,.3,hy);
  frost=clamp(frost,0.,1.)*(1.-up)*uSnow; col=mix(col,vec3(.58,.68,.78)*(.72+.34*fine+.22*mid),frost*.68); Nw=normalize(mix(Nw,bumpWorld(fN,W,detail*(fine-.5)*.012),smoothstep(.15,.6,frost)));
  // Sneeuw alleen op wat omhoog wijst, plus een randje op de voegen.
  vec3 sr=snowRelief(W.xz); float thick=fN.y+(mid-.5)*.35+sr.z*.10; float sm=smoothstep(.5,.66,thick)*smoothstep(0.,.35,uSnow);
  float ledge=(1.-br.g)*(1.-isStone)*(1.-up)*(1.-under)*smoothstep(.5,.72,mid*.5+big*.5)*.34*detail*uSnow; col=mix(col,vec3(.70,.76,.85),ledge);
  col=mix(col*(1.-.35*under),snowAlbedo(sr.z),sm); Nw=normalize(mix(Nw,bend(fN,sr.xy*.8),sm)); snCover=sm; snGlint=sm*glints(W,V,dist)+frost*.5*glints(W.xzy,V,dist);
  diffuseColor.rgb=col*diffuse; roughnessFactor=mix(mix(.88,.62,wet),.85,max(sm,frost)); metalnessFactor=0.;`;

export function createSnowMaterials(q: Quality, opt: { iceY?: number } = {}): SnowMaterials {
  const iceY = { value: opt.iceY ?? 0 };
  const snow = make('sneeuw', { roughness: 0.88 }, { uSteps: { value: stepTexture() } }, /* glsl */ `
    vec3 sr=snowRelief(W.xz); float gr=texture2D(uNoise,W.xz/.19).b-.5; float far=texture2D(uNoise,W.xz/61.).r-.5;
    Nw=bend(Nw,sr.xy*mix(.68,.35,smoothstep(20.,120.,dist)));
    vec3 col=snowAlbedo(sr.z+far*.35)*(1.+gr*.13*smoothstep(14.,2.,dist)); 
    // Oude, half ondergesneeuwde stappen en ingezakte plekken.
    float dim=smoothstep(.60,.80,texture2D(uNoise,W.xz/1.35+.2).g)*smoothstep(.45,.62,texture2D(uNoise,W.xz/23.).g); col*=1.-dim*vec3(.20,.15,.08);
    // Langs de gevels wordt gelopen: daar staan voetstappen.
    float wd=(1.-(uCityPar.y<.5?0.:texture2D(uCityMap,(W.xz-uCityBox.xy)*uCityBox.zw).r))*6.; float nearS=smoothstep(26.,7.,dist); vec3 fp=texture2D(uSteps,W.xz/5.).rgb;
    float walk=smoothstep(.42,.60,texture2D(uNoise,W.xz/9.+.6).g)*smoothstep(.3,1.,wd); col*=1.-fp.r*walk*vec3(.30,.24,.15); Nw=bumpWorld(Nw,W,nearS*walk*(fp.g*.012-fp.r*.045));
    float duin=smoothstep(1.3,.0,wd+(sr.z-.1)*.8); col=mix(col,snowAlbedo(.5),duin*.6);
    col=mix(vec3(.10,.095,.09),col,smoothstep(0.,.5,uSnow+sr.z*.3)); diffuseColor.rgb=col*diffuseColor.rgb; snCover=1.; snGlint=glints(W,V,dist);`, 'uniform sampler2D uSteps;');
  const road = make('straat', { roughness: 0.9 }, { uTile: { value: pavingTexture() }, uSteps: { value: stepTexture() }, uPhotoOn: photoUniforms.uPhotoOn, uCobbleCol: photoUniforms.uCobbleCol, uCobbleNor: photoUniforms.uCobbleNor }, /* glsl */ `
    vec3 pv=texture2D(uTile,W.xz/1.6).rgb; float a=texture2D(uNoise,W.xz/27.).r,b=texture2D(uNoise,W.xz/4.3+.3).g,c=texture2D(uNoise,mat2(.8,.6,-.6,.8)*W.xz/2.37).g*.62+texture2D(uNoise,W.xz/.83).r*.38,f=texture2D(uNoise,W.xz/.17).b;
    vec2 cu=W.xz/COBBLE_M; vec3 cRel=texture2D(uCobbleCol,cu).rgb/max(textureLod(uCobbleCol,cu,16.).rgb,vec3(.02));
    // Bandensporen: twee evenwijdige banen langs een vloeiende hoogtelijn.
    vec3 n1=ndw(W.xz/34.); float d1=(n1.x-.5)/max(length(n1.yz)/34.,.004); vec3 n2=ndw(W.xz/21.+7.3); float d2=(n2.x-.47)/max(length(n2.yz)/21.,.006);
    float soft=.05+fwidth(d1)*.7; float car=(1.-smoothstep(.10,.10+soft+.05*c,abs(abs(d1)-.74)))*smoothstep(0.,1.,length(n1.yz)*1.6-.1);
    float bs=.02+fwidth(d2)*.7; float zw=.13*sin(W.x*.83+W.z*.31)+.06*sin(W.z*1.7-W.x*.6); float bike=(1.-smoothstep(.02,.02+bs,min(abs(d2+zw),abs(d2+zw*.55+.05*sin(W.x*.47+W.z*.9)))))*min(1.,.05/bs)*smoothstep(0.,1.,length(n2.yz)*1.6-.1);
    float rg=(abs(abs(d1)-.74)-.24)/.07; float ridge=exp(-rg*rg)*smoothstep(.2,.9,length(n1.yz)*1.6);
    float tread=.5+.5*sin((W.x+W.z*.6)*46.+c*2.); tread=mix(.5,tread,smoothstep(9.,3.,dist));
    // Hoogte van de aangereden sneeuw; waar die onder de stenen zakt komen klinkers door.
    // Midden in de straat is het platgelopen en schoongeveegd, tegen de gevels ligt een opgewaaide rand, en naast een berm loopt de sneeuw rafelig over de stoeprand.
    vec2 pl=place(W.xz); float rag=(c-.5)*.9+(f-.5)*.35+(b-.5)*.5; float duin=smoothstep(1.15,.10,pl.x+rag*.75); float berm=smoothstep(.18,.55,pl.y+rag*.42)*step(.004,pl.y); float loop=smoothstep(.7,2.2,pl.x)*smoothstep(6.,3.6,pl.x);
    vec3 fp=texture2D(uSteps,W.xz/5.).rgb;
    float h=.50+(a-.5)*.8+(b-.5)*.55+(c-.5)*.42+(f-.5)*.24-car*(.20+.10*tread+.20*b)-bike*.13+ridge*.24-loop*.07; h=max(h+duin*.40,berm*.9); h=mix(-.4,h,smoothstep(0.,.8,uSnow));
    float walk=smoothstep(.22,.42,h)*(1.-car)*smoothstep(.36,.52,texture2D(uNoise,W.xz/8.+.6).g);
    float ew=.035+min(fwidth(h)*.7,.12); float ch=h-(pv.b-.62)*.42-fp.r*walk*.10; float cover=smoothstep(.27-ew,.27+ew,ch);
    float slush=smoothstep(.02,.27,ch)*(1.-cover);
    vec3 st=mix(vec3(.105,.050,.042),vec3(.235,.120,.090),pv.r)*(.7+.6*a); st=mix(vec3(.045,.043,.045),st,pv.g)*.82;
    st=mix(st,st*clamp(cRel,.35,2.2),uPhotoOn*.85);
    st=mix(st,vec3(.34,.37,.43),slush*mix(.62,.2,pv.g));
    float pack=smoothstep(.80,.32,h); vec3 sn=mix(vec3(.73,.765,.815),vec3(.47,.50,.56),pack*.7)*(.88+.24*c); sn=mix(sn,snowAlbedo(.35),max(berm,duin*.8)); sn*=1.-.10*car*tread; sn*=1.-fp.r*walk*vec3(.30,.25,.17);
    diffuseColor.rgb*=mix(st,sn,cover);
    vec3 sr=snowRelief(W.xz); vec4 tr=texture2D(uBump,W.xz/.85); float near=smoothstep(28.,6.,dist);
    Nw=bend(Nw,(sr.xy*mix(.45,.68,berm)+tr.xy/.85*.022)*cover); Nw=bumpWorld(Nw,W,near*(mix(pv.b*.006,h*.075+duin*.10+(fp.g*.010-fp.r*.032)*walk,cover)));
    #ifndef LOOK_LOW
      vec2 cn=(texture2D(uCobbleNor,cu).xy*2.-1.)*.75*uPhotoOn*(1.-cover)*near;
      Nw=normalize(Nw+vec3(cn.x,0.,cn.y));
    #endif
    // Natte klinkers spiegelen het lamplicht.
    float gl=pack*cover*smoothstep(.55,.8,b); roughnessFactor=mix(mix(.34+.25*pv.r,.9,cover),.40,gl*.8); snCover=cover; snGlint=cover*(1.-pack*.7)*glints(W,V,dist);`, /* glsl */ `
    uniform sampler2D uTile,uSteps,uCobbleCol,uCobbleNor; uniform float uPhotoOn; const float COBBLE_M=2.0;
    /** Afstand tot de gevel (m, hooguit 6) en hoeveel sneeuwgrond hier ligt. */
    vec2 place(vec2 w){ if(uCityPar.y<.5) return vec2(6.,0.); vec4 t=texture2D(uCityMap,(w-uCityBox.xy)*uCityBox.zw); return vec2((1.-t.r)*6.,t.g*(1.-t.b)); }
    /** Gladde ruis met afgeleide. */
    vec3 ndw(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
      float a=hash21(i),b=hash21(i+vec2(1,0)),c=hash21(i+vec2(0,1)),d=hash21(i+vec2(1,1)); float k=a-b-c+d;
      return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,du*(vec2(b-a,c-a)+k*u.yx)); }`);
  const roof = make('dak', { roughness: 0.8, color: 0xffffff }, { uPhotoOn: photoUniforms.uPhotoOn, uRoofCol: photoUniforms.uRoofCol, uRoofNor: photoUniforms.uRoofNor }, /* glsl */ `
    vec3 fN=Nw; float flat_=smoothstep(.93,.985,fN.y); vec3 t=normalize(cross(vec3(0.,1.,0.),fN)+vec3(1e-4,0.,0.)); vec3 dn=cross(t,fN); vec2 u=vec2(dot(W,t),dot(W,dn));
    float big=texture2D(uNoise,W.xz/11.+W.y*.05).r,mid=texture2D(uNoise,u/1.9).g,fine=texture2D(uNoise,u/.33).b;
    #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
      vec3 base=vColor.rgb;
    #else
      vec3 base=mix(vec3(.25,.075,.045),vec3(.085,.082,.092),step(.62,hash21(floor(W.xz/31.))));
    #endif
    float sat=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b)); float slate=1.-smoothstep(.02,.06,sat);
    // Oud-Hollandse pan: 20,5 cm breed, 28 cm zichtbaar; lei: 18 x 14 cm in halfsteensverband.
    vec2 p=u/vec2(.205,.28); float aa=max(fwidth(p.x),fwidth(p.y)); float vis=smoothstep(.75,.2,aa); vec2 pf=fract(p); vec2 id=floor(p);
    float wave=.5+.5*sin((pf.x+.12*sin(pf.x*6.283))*6.283); float hP=wave*.045+(1.-pf.y)*-.022; 
    vec2 s=u/vec2(.18,.14); s.x+=.5*mod(floor(s.y),2.); vec2 sf=fract(s); float hS=sf.y*.012-.006*smoothstep(.06,.0,min(sf.x,1.-sf.x));
    float h=mix(hP,hS,slate)*vis; float tone=mix(.5,mix(hash21(id),hash21(floor(s)),slate),vis);
    vec3 col=base*(.66+.6*tone)*(.75+.5*big)*(1.-.45*vis*mix(smoothstep(.5,0.,wave)*.8+smoothstep(.86,1.,pf.y),smoothstep(.85,1.,sf.y),slate));
    vec2 ru=u/ROOF_M; vec3 rRel=texture2D(uRoofCol,ru).rgb/max(textureLod(uRoofCol,ru,16.).rgb,vec3(.02));
    col=mix(col,base*clamp(rRel,.35,2.1)*(.75+.5*big),uPhotoOn*mix(.55,.85,slate));
    col=mix(col,vec3(.10,.115,.07),smoothstep(.62,.85,mid)*.35);
    // Dik pak op flauwe hellingen; op steile daken schuift het af en blijven banen en richels liggen.
    float slide=texture2D(uNoise,vec2(u.x/2.6,u.y/9.)).r; float am=smoothstep(.30,.86,fN.y)*.95-.17+(big-.5)*1.05+(slide-.5)*.85+(mid-.5)*.38+(fine-.5)*.10-vis*mix(wave*.13,.0,slate)+vis*pf.y*.07;
    am=max(am,flat_*.9)*smoothstep(0.,.7,uSnow); float e=fwidth(am); float sm=smoothstep(.36-e,.45+e,am)*step(.12,fN.y); float depth=smoothstep(.36,.8,am);
    vec3 sr=snowRelief(W.xz+u.yy*.2);
    float near=smoothstep(.055,.010,length(fwidth(W))); Nw=bumpWorld(fN,W,near*mix(h,.07*smoothstep(.36,.62,am)+h*.35*(1.-depth),sm)); Nw=normalize(mix(Nw,bend(Nw,sr.xy*.6),sm));
    #ifndef LOOK_LOW
      vec2 rn=(texture2D(uRoofNor,ru).xy*2.-1.)*.65*uPhotoOn*(1.-sm)*near;
      Nw=normalize(Nw+t*rn.x+dn*rn.y);
    #endif
    diffuseColor.rgb=diffuse*mix(col,snowAlbedo(sr.z*.6+depth*.25-.12)*(1.-.10*vis*(1.-depth)*(1.-wave)),sm); 
    roughnessFactor=mix(mix(.55,.42,slate),.87,sm); snCover=sm; snGlint=sm*glints(W,V,dist);`, 'uniform float uPhotoOn; uniform sampler2D uRoofCol,uRoofNor; const float ROOF_M=3.0;');
  const wallU = { uTile: { value: brickTexture() }, uIceY: iceY, uPhotoOn: photoUniforms.uPhotoOn, uBrickCol: photoUniforms.uBrickCol, uBrickNor: photoUniforms.uBrickNor, uConcreteCol: photoUniforms.uConcreteCol, uConcreteNor: photoUniforms.uConcreteNor }, wallP = 'uniform sampler2D uTile,uBrickCol,uBrickNor,uConcreteCol,uConcreteNor; uniform float uIceY,uPhotoOn; const float BRICK_M=1.0,CONCRETE_M=2.0;';
  const quay = make('kade', { roughness: 0.88 }, wallU, WALL('smoothstep(.6,.8,abs(fN.y))'), wallP);
  const bridge = make('brug', { roughness: 0.88 }, wallU, WALL('max(smoothstep(.6,.8,fN.y),smoothstep(.40,.36,W.y-uIceY))'), wallP);
  const all = [snow, road, roof, quay, bridge];
  const setQuality = (n: Quality) => all.forEach((m) => lowDefine(m, n)); setQuality(q);
  return { snow, road, roof, quay, bridge, setIceY: (y) => { iceY.value = y; }, setQuality, dispose: () => all.forEach((m) => m.dispose()) };
}
