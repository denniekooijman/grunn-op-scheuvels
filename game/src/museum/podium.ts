// The concert hall. The player comes on from the back of the stage, straight in front of a full house.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quality } from '../contract';
import { EDGE, GAP, GEAR, HEAD, room } from './plan';
import { lettering, random } from './textures';

const HALL = room('podium'), Z0 = HALL.ring[0][1], Z1 = HALL.ring[2][1], X0 = HALL.ring[0][0], X1 = HALL.ring[1][0], MID = (Z0 + Z1) / 2, W = Z1 - Z0;
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const NOISE = 'float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }';
/** What the wall of lamps shows; p in metres from the middle of the wall at the floor. Four pictures, sixteen beats each. */
const SHOW = `${NOISE}
uniform float uBeat,uLoud,uHop; uniform sampler2D uWords;
vec3 hue(float t){ return .5+.5*cos(6.2832*(t+vec3(.0,.33,.62))); }
vec3 tone(float t){ t=fract(t)*4.; vec3 a=vec3(1.,.20,.24),b=vec3(1.,.62,.12),c=vec3(.10,.80,.80),d=vec3(.42,.22,1.); return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,a,t-3.); }
float star(vec2 p,float r){ float a=atan(p.x,p.y); float k=6.2832/5.; a=abs(mod(a+k*.5,k)-k*.5); vec2 q=length(p)*vec2(sin(a),cos(a)); vec2 e=vec2(sin(k*.5),cos(k*.5))*r*.42-vec2(0.,r); vec2 w=q-vec2(0.,r); return (e.y*w.x-e.x*w.y)/length(e); }
vec3 show(vec2 p){
  float part=mod(floor(uBeat/16.),4.),f=fract(uBeat),kick=exp(-f*5.)*uLoud; vec2 q=p-vec2(0.,5.1); float r=length(q),a=atan(q.y,q.x); vec3 c;
  if(part<.5){ float s=sin(a*9.+uBeat*.39); c=mix(vec3(.55,.03,.10),vec3(1.,.55,.10),smoothstep(-.12,.12,s)); c*=.55+.6*smoothstep(9.,1.,r); float st=star(q,2.5+.5*kick); c=mix(vec3(1.,.93,.75)*1.5,c,smoothstep(-.05,.08,st)); }
  else if(part<1.5){ c=vec3(.01,.01,.05); for(int i=0;i<9;i++){ float k=float(i),z=fract(k/9.+uBeat*.045); float s=star(mat2(cos(z*2.+k),sin(z*2.+k),-sin(z*2.+k),cos(z*2.+k))*q,pow(z,2.2)*15.); c+=tone(k*.21+uBeat*.03)*smoothstep(.10+.25*z,.0,abs(s))*smoothstep(0.,.25,z)*smoothstep(1.,.7,z)*1.5; } }
  else if(part<2.5){ vec3 sky=mix(vec3(.55,.06,.32),vec3(.05,.03,.22),clamp(p.y/8.,0.,1.)); vec2 g=floor(p*2.2); sky+=vec3(1.)*step(.94,h2(g))*(.4+.6*sin(uBeat*3.1416+h2(g+3.)*6.)); c=sky; vec2 u=mat2(.94,.34,-.34,.94)*q; float d=length(q); float e=length(u*vec2(1.,4.6)); float ring=smoothstep(.12,.0,abs(e-4.6)-.42); float ball=smoothstep(2.7,2.62,d); vec3 b=mix(vec3(1.,.42,.18),vec3(1.,.80,.42),smoothstep(-.2,.2,sin(u.y*5.+.6*sin(u.x*1.4+uBeat*.8)))); b*=.35+.8*clamp((q.x+q.y)*.22+.6,0.,1.); c=mix(c,vec3(1.,.86,.5)*1.3,ring*step(0.,u.y)); c=mix(c,b,ball); c=mix(c,vec3(1.,.86,.5)*1.3,ring*step(u.y,0.)); }
  else { float bar=floor((p.x+11.)*1.15); float h=.8+6.8*pow(h1(bar+floor(uBeat*2.)*7.),1.6)*(.45+.55*exp(-fract(uBeat*2.)*2.)); c=vec3(.02,.02,.06)+tone(bar*.045+uBeat*.06)*step(p.y,h)*(.55+.7*p.y/8.)*step(.12,fract((p.x+11.)*1.15)); }
  // Every eighth bar the hall gets a greeting.
  float say=step(24.,mod(uBeat,32.))*step(mod(uBeat,32.),31.); vec2 w=vec2((5.5-p.x)/11.,(p.y-5.2)/2.6); if(say>.5&&w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){ vec4 t=texture2D(uWords,w); c=mix(c*.25,vec3(1.,.96,.86)*1.6,t.a); }
  return c*(.75+.75*kick+.9*uHop); }`;

export class Stage {
  readonly object = new THREE.Group();
  private readonly u = { uBeat: { value: 0 }, uLoud: { value: 0 }, uHop: { value: 0 }, uWords: { value: null as THREE.Texture | null }, uWho: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Color() }, uPhones: { value: 0 }, uGrace: { value: 0 }, uAt: { value: new THREE.Vector3() } };
  private readonly beams: THREE.InstancedMesh; private readonly heads: { x: number; y: number; z: number; follow: boolean; k: number }[] = []; private readonly trash: { dispose(): void }[] = []; private readonly seen = new THREE.Vector3(23, 0, MID); private up = 0;

  constructor(quality: Quality, origin: THREE.Vector3) {
    this.object.name = 'podium'; this.u.uAt.value.copy(origin); const low = quality === 'low';
    const words = lettering(11, 2.6, [{ text: 'MOI GRONNEN', size: 1.75, color: '#fff', weight: 800, gap: 1.12 }], { px: 64, align: 'center' }); this.u.uWords.value = words; this.trash.push(words);
    const vs = 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    // The wall: lamps of nine centimetres, that melt together from further away.
    const wall = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: `${SHOW} varying vec3 vP; void main(){ vec2 p=vec2(vP.z-(${MID.toFixed(1)}),vP.y); if(abs(p.x)<${(GAP / 2 + 0.14).toFixed(2)}&&p.y<${(HEAD + 0.14).toFixed(2)}) discard; vec2 g=p/.09; float px=max(fwidth(g.x),fwidth(g.y)); vec2 i=(floor(g)+.5)*.09; float dot_=smoothstep(.5,.22,length(fract(g)-.5))*1.75; vec3 c=show(i)*mix(dot_,1.,smoothstep(.25,.7,px)); vec2 m=abs(fract(p/vec2(1.1,1.125))-.5); c*=1.-.35*smoothstep(.488,.497,max(m.x,m.y)); gl_FragColor=vec4(c*c*1.15,1.);${TAIL}}` });
    const g = new THREE.PlaneGeometry(W, HALL.high).rotateY(Math.PI / 2).translate(X0 + 0.05, HALL.high / 2, MID); this.object.add(new THREE.Mesh(g, wall));
    // Black lacquer that mirrors the wall, with tiles that light up around whoever stands there.
    const floor = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: `${SHOW} varying vec3 vP; uniform vec3 uWho,uAt; void main(){ vec3 eye=cameraPosition-uAt; vec3 d=normalize(vP-eye); d.y=abs(d.y); vec3 c=vec3(.006,.006,.010); if(d.x<-.01){ float t=(${X0.toFixed(1)}-vP.x)/d.x; vec3 h=vP+d*t; if(h.y<${HALL.high.toFixed(1)}&&abs(h.z-(${MID.toFixed(1)}))<${(W / 2).toFixed(1)}&&!(abs(h.z-(${MID.toFixed(1)}))<${(GAP / 2).toFixed(1)}&&h.y<${HEAD.toFixed(1)})) c+=pow(show(vec2(h.z-(${MID.toFixed(1)}),h.y)),vec3(2.))*(.10+.55*pow(1.-d.y,3.)); }
      vec2 q=vP.xz; vec2 i=floor(q),f=abs(fract(q)-.5); float r=length(i+.5-uWho.xz); float edge=smoothstep(.5,.47,max(f.x,f.y)); float lit=smoothstep(2.3,.4,r)*(.7+.5*exp(-fract(uBeat)*4.)); float wave=exp(-pow(r-uHop*0.-fract(uBeat*.25)*14.,2.)*.6)*(1.-fract(uBeat*.25))*uLoud; c+=tone(h2(i)*.4+uBeat*.03)*edge*(lit*.42+wave*.12)*(.55+.45*smoothstep(.1,.5,max(f.x,f.y)));
      float pool=smoothstep(1.35,.95,length((q-uWho.xz)*vec2(.8,1.))); c+=vec3(1.,.90,.72)*pool*.26; gl_FragColor=vec4(c,1.);${TAIL}}` });
    const f = new THREE.PlaneGeometry(EDGE - X0, W).rotateX(-Math.PI / 2).translate((X0 + EDGE) / 2, 0.006, MID); this.object.add(new THREE.Mesh(f, floor)); this.trash.push(wall, floor, g, f);
    this.gear(); this.crowd(low ? 300 : 680); this.phones(low ? 60 : 130); this.beams = this.lamps(low);
  }

  private gear() {
    const list: THREE.BufferGeometry[] = [], C = new THREE.Color(), put = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); q.deleteAttribute('uv'); const n = q.attributes.position.count, a = new Float32Array(n * 3); C.set(c); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(q); };
    const box = (c: THREE.ColorRepresentation, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz), tube = (c: THREE.ColorRepresentation, x: number, y: number, z: number, r0: number, r1: number, h: number, rx = 0, rz = 0, n = 18) => put(new THREE.CylinderGeometry(r1, r0, h, n), c, x, y, z, rx, 0, rz);
    const STEEL = '#c9d0d8', INK = '#131418', GOLD = '#e5ac3f';
    { const [x, z] = GEAR.mic; tube(INK, x, 0.02, z, 0.17, 0.15, 0.04); tube(STEEL, x, 0.76, z, 0.012, 0.012, 1.46, 0, 0, 10); tube(INK, x - 0.05, 1.5, z, 0.018, 0.024, 0.17, 0, 1.0); put(new THREE.SphereGeometry(0.036, 14, 10), STEEL, x - 0.135, 1.555, z); }
    { const [x, z] = GEAR.keys; for (const [y, c, dx] of [[0.86, '#8f1f3c', 0], [1.08, INK, -0.16]] as const) { box(c, x + dx, y, z, 0.36, 0.1, 1.55); box('#f3efe6', x + dx + 0.09, y + 0.055, z, 0.15, 0.02, 1.4); for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) box(INK, x + dx + 0.055, y + 0.07, z - 0.66 + i * 0.05, 0.085, 0.02, 0.022); for (let i = 0; i < 9; i++) tube(i % 3 ? STEEL : GOLD, x + dx - 0.1, y + 0.06, z - 0.6 + i * 0.15, 0.014, 0.012, 0.03, 0, 0, 10); } for (const s of [-0.6, 0.6]) { box(STEEL, x, 0.42, z + s, 0.03, 0.95, 0.03, 0, 0, 0.62); box(STEEL, x, 0.42, z + s, 0.03, 0.95, 0.03, 0, 0, -0.62); } }
    { const [x, z] = GEAR.drums, drum = (a: number, y: number, b: number, r: number, h: number, rx = 0, rz = 0) => { tube('#b3203a', x + a, y, z + b, r, r, h, rx, rz, 28); for (const k of [-1, 1]) { const o = new THREE.Vector3(0, (k * h) / 2, 0).applyEuler(new THREE.Euler(rx, 0, rz)); tube('#f4f1ea', x + a + o.x, y + o.y, z + b + o.z, r * 0.95, r * 0.95, 0.012, rx, rz, 28); tube(GOLD, x + a + o.x * 0.96, y + o.y * 0.96, z + b + o.z * 0.96, r * 1.03, r * 1.03, 0.025, rx, rz, 28); } }; drum(0.35, 0.34, 0, 0.31, 0.42, 0, Math.PI / 2); drum(0.3, 0.86, -0.24, 0.16, 0.2, 0, -0.35); drum(0.3, 0.86, 0.2, 0.17, 0.22, 0, -0.35); drum(-0.35, 0.5, -0.62, 0.23, 0.42); drum(-0.25, 0.7, 0.5, 0.18, 0.14); for (const [a, y, b, r] of [[0.45, 1.3, -0.72, 0.25], [0.45, 1.36, 0.72, 0.28], [-0.1, 0.98, 0.86, 0.18]]) { tube(STEEL, x + a, y / 2, z + b, 0.01, 0.01, y, 0, 0, 8); put(new THREE.CylinderGeometry(0.02, r, 0.035, 28), GOLD, x + a, y, z + b, 0, 0, -0.16); } tube(INK, x - 0.72, 0.48, z, 0.17, 0.17, 0.08); tube(STEEL, x - 0.72, 0.24, z, 0.02, 0.02, 0.46); }
    // Two guitars with a body in the shape of a star.
    { const [x, z] = GEAR.guitars, s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 0.115 : 0.25; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } for (const [k, c] of [[-0.42, '#f2c230'], [0.42, '#1fa2a4']] as const) { const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }); put(g, c, x, 0.42, z + k, -0.16, Math.PI / 2); const up = (y: number, back: number): V3 => [x - 0.035 - y * 0.16 + back, 0.42 + y, z + k]; box('#5a3620', ...up(0.42, 0.09), 0.025, 0.62, 0.05, 0, 0, 0.16); box(c, ...up(0.78, 0.09), 0.02, 0.15, 0.09, 0, 0, 0.16); for (const w of [-0.06, 0.02]) box(INK, x + 0.055, 0.42 + w, z + k, 0.02, 0.035, 0.1); tube(INK, x - 0.05, 0.12, z + k, 0.13, 0.05, 0.24); } }
    for (const z of [-34, -30, -22, -18]) { box(INK, EDGE - 0.62, 0.2, z, 0.5, 0.42, 0.95, 0, 0, 0.55); } box('#0b0b10', EDGE + 0.06, 0.02, MID, 0.16, 0.1, W);
    for (const x of [16.2, 23.6]) { for (const [a, b] of [[-0.14, 0], [0.14, 0], [0, -0.2]]) tube(STEEL, x + a, 8.3 + b, MID, 0.025, 0.025, W - 1, Math.PI / 2, 0, 8); for (let i = 0; i < 26; i++) box(STEEL, x, 8.2, Z0 + 0.9 + i * 0.8, 0.02, 0.3, 0.02, 0.7 * (i % 2 ? 1 : -1)); }
    const g = mergeGeometries(list)!, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45, envMapIntensity: 1.1 }), o = new THREE.Mesh(g, m); o.name = 'instrumenten'; o.castShadow = o.receiveShadow = true; this.object.add(o); this.trash.push(g, m);
  }

  private crowd(n: number) {
    const r = random(71), parts: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, arm: number) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.setAttribute('aArm', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count).fill(arm), 1)); parts.push(q); };
    add(new THREE.SphereGeometry(0.115, 9, 7).scale(0.86, 1.12, 0.95).translate(0, 1.62, 0), 0); add(new THREE.LatheGeometry([[0.185, 0.4], [0.18, 0.8], [0.155, 1.0], [0.185, 1.25], [0.2, 1.38], [0.165, 1.455], [0.065, 1.495], [0.055, 1.56]].map(([x, y]) => new THREE.Vector2(x, y)), 10).scale(0.66, 1, 1.12), 0); for (const s of [-1, 1]) add(new THREE.LatheGeometry([[0, -0.03], [0.058, 0], [0.05, 0.28], [0.034, 0.52], [0.045, 0.58], [0.035, 0.66], [0, 0.69]].map(([x, y]) => new THREE.Vector2(x, y)), 6), s);
    const g = new THREE.InstancedBufferGeometry(), b = mergeGeometries(parts)!; for (const k of ['position', 'normal', 'aArm']) g.setAttribute(k, b.attributes[k]); const at = new Float32Array(n * 4), look = new Float32Array(n * 4); let i = 0;
    // Rows from the front to the back, each person a little off.
    const deep = X1 - EDGE - 1.6, rows = Math.ceil(Math.sqrt((n * deep) / (W - 1) / 0.9)); while (i < n) { const row = i % rows, x = EDGE + 0.95 + ((row + r() * 0.7) / rows) * deep, z = Z0 + 0.7 + r() * (W - 1.4); at.set([x, z, r(), 0.9 + r() * 0.2], i * 4); look.set([r(), r(), r(), r()], i * 4); i++; }
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `attribute float aArm; attribute vec4 aAt,aLook; uniform float uBeat,uLoud,uHop,uGrace; uniform vec3 uWho; varying vec3 vN,vP; varying vec4 vL; varying float vHead,vTop;
      void main(){ float wild=uLoud*(.35+.65*uGrace)+uHop; float t=uBeat*3.14159+(aAt.z-.5)*.9; float up=abs(sin(t))*(.05+.13*aLook.x)*wild+uHop*.30*(.6+.4*aLook.y); vec3 p=position,n=normal;
        if(abs(aArm)>.5){ float high=smoothstep(.62,.80,aLook.z*.8+wild*.22+aArm*.05); float a=mix(2.95,.18+.25*sin(t*.5+aLook.y*6.),high)*aArm; float c=cos(a),s=sin(a); mat2 R=mat2(c,-s,s,c); p.zy=R*p.zy; n.zy=R*n.zy; p+=vec3(-.02,1.40,aArm*.21); }
        vec2 w=vec2(-(uWho.x-aAt.x),uWho.z-aAt.y); float turn=atan(w.y,max(w.x,.5))*.6; float c=cos(turn),s=sin(turn); p.xz=mat2(c,-s,s,c)*p.xz; n.xz=mat2(c,-s,s,c)*n.xz; p*=aAt.w; p+=vec3(aAt.x+.05*sin(t*.5+aLook.w*6.),-.62+up,aAt.y+.05*sin(uBeat*1.5708+aLook.w*6.)); vP=p; vN=n; vL=aLook; vTop=step(abs(aArm),.5)*(position.y-1.62+position.x*.7); vHead=step(1.5,position.y)*step(abs(aArm),.5)+step(.53,position.y)*step(.5,abs(aArm)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec3 uGlow,uAt; uniform float uBeat,uLoud; varying vec3 vN,vP; varying vec4 vL; varying float vHead,vTop; void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-uAt-vP); vec3 coat=mix(vec3(.05,.05,.07),vec3(.35,.12+.3*vL.y,.10+.4*vL.w),step(.55,vL.x)*.7); vec3 skin=mix(vec3(.62,.38,.26),vec3(.20,.11,.07),vL.w*vL.w); vec3 hair=mix(vec3(.03,.02,.02),mix(vec3(.30,.17,.07),vec3(.45,.08,.10),step(.85,vL.z)),step(.5,vL.y)); skin=mix(skin,hair,step(.02,vTop)); vec3 b=mix(coat,skin,vHead); float front=clamp(-n.x*.8+n.y*.35+.1,0.,1.); float far=exp(-(vP.x-${EDGE.toFixed(1)})*.17); vec3 c=b*uGlow*front*front*(.10*far+.006); c+=b*vec3(.10,.07,.28)*(.5+.5*n.y)*.22; float rim=pow(1.-abs(dot(n,v)),2.5); c+=rim*mix(vec3(.10,.08,.34),uGlow*.35,.5)*(.22+.38*exp(-fract(uBeat)*4.)*uLoud); gl_FragColor=vec4(c,1.);${TAIL}}` });
    // The hall itself stays dark: only the first rows catch some light from the stage.
    const pit = new THREE.PlaneGeometry(X1 - EDGE, W).rotateX(-Math.PI / 2).translate((X1 + EDGE) / 2, 0.006, MID), dark = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying float vX; void main(){ vX=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 uGlow; varying float vX; void main(){ gl_FragColor=vec4(vec3(.004,.004,.008)+uGlow*.022*exp(-(vX-${EDGE.toFixed(1)})*.6),1.);${TAIL}}` }); this.object.add(new THREE.Mesh(pit, dark)); this.trash.push(pit, dark);
    const o = new THREE.Mesh(g, m); o.name = 'publiek'; o.frustumCulled = false; this.object.add(o); this.trash.push(g, m);
  }
  /** Lights that people hold up for whoever stands at the microphone. */
  private phones(n: number) {
    const r = random(29), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([EDGE + 1.6 + r() * (X1 - EDGE - 2.4), 1.35 + r() * 0.35, Z0 + 0.8 + r() * (W - 1.6)], i * 3); s[i] = r(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aSeed; uniform float uBeat,uPhones; varying float vA; void main(){ vec3 p=position; p.z+=.16*sin(uBeat*.7854+p.x*.3); vA=smoothstep(aSeed*.8,aSeed*.8+.2,uPhones); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(150./-v.z,3.,26.); }', fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.93,.80)*vA*(smoothstep(.22,.08,d)*2.4+pow(max(0.,1.-d),3.)*.5),1.);${TAIL}}` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; this.object.add(o); this.trash.push(g, m);
  }
  private lamps(low: boolean) {
    for (let i = 0; i < (low ? 6 : 10); i++) { const k = i / ((low ? 6 : 10) - 1); this.heads.push({ x: i % 2 ? 16.2 : 23.6, y: 8, z: Z0 + 2 + k * (W - 4), follow: false, k: i }); } for (const s of [-1, 1]) this.heads.push({ x: X1 - 1.5, y: 7.6, z: MID + s * 7, follow: true, k: 0 });
    const g = new THREE.CylinderGeometry(1, 0.05, 1, 28, 1, true).translate(0, 0.5, 0), m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV; varying float vY; varying vec3 vC; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); mat3 M=mat3(modelViewMatrix*instanceMatrix); vN=normalize(M*vec3(normal.x,0.,normal.z)); vV=-p.xyz; vY=position.y; vC=instanceColor; gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec3 vN,vV; varying float vY; varying vec3 vC; void main(){ float s=pow(abs(dot(normalize(vN),normalize(vV))),3.4); gl_FragColor=vec4(vC*s*(.07+.75*pow(1.-vY,3.))*smoothstep(1.,.75,vY),1.);${TAIL}}` });
    const o = new THREE.InstancedMesh(g, m, this.heads.length); this.heads.forEach((_, i) => o.setColorAt(i, new THREE.Color())); o.frustumCulled = false; o.renderOrder = 6; o.name = 'schijnwerpers'; this.object.add(o); this.trash.push(g, m);
    const lens = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d8').multiplyScalar(4) }), this.heads.length); this.heads.forEach((h, i) => lens.setMatrixAt(i, new THREE.Matrix4().setPosition(h.x, h.y, h.z))); lens.frustumCulled = false; this.object.add(lens); this.trash.push(lens.geometry, lens.material as THREE.Material);
    // Truss beam and ceiling hangers for the back follow-spots, plus housings and stems for all lamp heads.
    const trussGeo = new THREE.BoxGeometry(0.16, 0.16, 16), rodGeo = new THREE.BoxGeometry(0.05, 1.05, 0.05), trussMat = new THREE.MeshStandardMaterial({ color: 0x18191e, roughness: 0.55, metalness: 0.4 });
    const truss = new THREE.Mesh(trussGeo, trussMat); truss.position.set(X1 - 1.5, 7.95, MID); this.object.add(truss);
    const rods = new THREE.InstancedMesh(rodGeo, trussMat, 3); [-7, 0, 7].forEach((dz, i) => rods.setMatrixAt(i, new THREE.Matrix4().setPosition(X1 - 1.5, 8.475, MID + dz))); rods.frustumCulled = false; this.object.add(rods);
    const canGeo = new THREE.CylinderGeometry(0.13, 0.11, 0.32, 10), stemGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 6), housingMat = new THREE.MeshStandardMaterial({ color: 0x16171c, roughness: 0.55, metalness: 0.4 });
    const cans = new THREE.InstancedMesh(canGeo, housingMat, this.heads.length), stems = new THREE.InstancedMesh(stemGeo, housingMat, this.heads.length);
    this.heads.forEach((h, i) => {
      if (h.follow) A.set(23, 0.9, MID); else A.set(h.x + 3, 0, h.z);
      B.set(h.x, h.y, h.z); D.subVectors(A, B).normalize(); Q.setFromUnitVectors(UP, D);
      cans.setMatrixAt(i, M.compose(B.addScaledVector(D, -0.1), Q, S.set(1, 1, 1)));
      const y0 = h.y + 0.12, y1 = h.follow ? 7.95 : 9.0, len = y1 - y0;
      stems.setMatrixAt(i, M.compose(A.set(h.x, y0 + len / 2, h.z), Q.identity(), S.set(1, len, 1)));
    });
    cans.frustumCulled = stems.frustumCulled = false; this.object.add(cans, stems);
    this.trash.push(trussGeo, rodGeo, trussMat, canGeo, stemGeo, housingMat);
    return o;
  }

  /** p: the player in local metres. loud: 0..1, how full the music plays. Returns how much the audience cheers. */
  update(dt: number, p: THREE.Vector3, beat: number, loud: number): number {
    const u = this.u, on = p.x > X0 - 1 && Math.abs(p.z - MID) < W / 2, off = Math.max(0, p.y - 0.12); if (off > this.up) this.up = off; else this.up = Math.max(0, this.up - dt * 1.1); u.uHop.value += (Math.min(1, this.up * 2.4) - u.uHop.value) * Math.min(1, dt * 12);
    u.uBeat.value = beat; u.uLoud.value = loud; u.uWho.value.copy(p); this.seen.lerp(p, Math.min(1, dt * 5)); const near = on ? THREE.MathUtils.clamp((p.x - X0) / 6, 0.15, 1) : 0, mic = Math.hypot(p.x - GEAR.mic[0], p.z - GEAR.mic[1]) < 2.4 && p.x < EDGE; u.uGrace.value += (near - u.uGrace.value) * Math.min(1, dt * 1.5); u.uPhones.value += ((mic ? 1 : 0) - u.uPhones.value) * Math.min(1, dt * 0.9);
    const tone = [['#ff4a2e', '#ffb03a'], ['#3fd0d0', '#7a4dff'], ['#ff3f86', '#ffb454'], ['#4d6bff', '#33d6b0']][Math.floor(beat / 16) % 4], kick = Math.exp(-(((beat % 1) + 1) % 1) * 4) * loud; u.uGlow.value.set(tone[0]).lerp(T.set(tone[1]), 0.5 + 0.5 * Math.sin(beat * 0.39)).multiplyScalar(0.9 + 0.9 * kick + u.uHop.value);
    this.heads.forEach((h, i) => {
      if (h.follow) A.set(this.seen.x, this.seen.y + 0.9, this.seen.z); else { const t = beat * 0.3927 + h.k * 0.7; A.set(h.x + 3 + 5 * Math.sin(t * 0.5 + h.k), 0, h.z + 5 * Math.sin(t)); }
      B.set(h.x, h.y, h.z); D.subVectors(A, B); let l = D.length(); if (h.follow) l += 1.2; D.normalize(); Q.setFromUnitVectors(UP, D); const wide = h.follow ? 1.15 : 1.0; M.compose(B, Q, S.set(wide, l, wide)); this.beams.setMatrixAt(i, M); this.beams.setColorAt(i, h.follow ? T.set('#ffe7c0').multiplyScalar(0.55 * (0.25 + 0.75 * near)) : T.set(tone[i % 2]).multiplyScalar((0.35 + 0.65 * kick) * (0.35 + 0.65 * loud)));
    }); this.beams.instanceMatrix.needsUpdate = true; this.beams.instanceColor!.needsUpdate = true;
    return on ? Math.min(1, 0.22 * u.uGrace.value + 0.35 * u.uPhones.value + u.uHop.value) : 0;
  }
  get glow() { return this.u.uGlow.value; }
  dispose() { for (const t of this.trash) t.dispose(); this.beams.dispose(); }
}
type V3 = [number, number, number];
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = new THREE.Color();
