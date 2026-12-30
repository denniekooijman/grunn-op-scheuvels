import * as THREE from 'three';
import { trait, wallLayout, findSeed } from './facade-traits';
import type { Quality } from './quality';
import { WARM, rng, shared } from './shared';

/**
 * Winkels in de gewone straten. De pui zelf (ruiten, plint, etalage) tekent de gevelshader; hier komt wat ervoor hangt:
 * naambord, luifel, uithangbord, lampjes en stoepbord. Alle namen zijn verzonnen.
 */
export interface Shop { /** midden van de pui op straathoogte */ x: number; y: number; z: number; /** naar buiten */ nx: number; nz: number; len: number; top: number; seed: number; awning?: boolean }

const fr = (x: number) => x - Math.floor(x);
interface Front extends Shop { from: number; to: number }
/** Gevels in een muurmesh; panden staan achter elkaar in de buffer en delen één aSeed. */
function fronts(m: THREE.Mesh): Front[] {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, S = g.attributes.aSeed, T = g.attributes.aTop, L = g.attributes.aLen, out: Front[] = []; if (!P || !U || !S || !T || !L) return out;
  for (let from = 0; from < S.count;) {
    let to = from + 1; const seed = S.getX(from); while (to < S.count && S.getX(to) === seed) to++;
    const ends = new Map<number, [number, number]>();
    for (let i = from; i < to; i++) {
      const len = L.getX(i), top = T.getX(i), u = U.getX(i), side = u < 0.05 ? 0 : u > len - 0.05 ? 1 : -1; if (side < 0 || len <= 4 || len >= 16 || top <= 5.5 || Math.abs(N.getY(i)) > 0.1) continue;
      const k = ((Math.round(len * 100) * 20000 + Math.round(top * 100)) * 21 + Math.round(N.getX(i) * 10) + 10) * 21 + Math.round(N.getZ(i) * 10) + 10, e = ends.get(k) ?? [-1, -1]; if (e[side] < 0 || U.getY(i) < U.getY(e[side])) e[side] = i; ends.set(k, e);
    }
    for (const [a, b] of ends.values()) if (a >= 0 && b >= 0 && Math.abs(U.getY(a)) < 0.9 && Math.abs(U.getY(b)) < 0.9)
      out.push({ from, to, seed, len: L.getX(a), top: T.getX(a), x: (P.getX(a) + P.getX(b)) / 2, z: (P.getZ(a) + P.getZ(b)) / 2, y: (P.getY(a) - U.getY(a) + P.getY(b) - U.getY(b)) / 2, nx: N.getX(a), nz: N.getZ(a) });
    from = to;
  }
  return out;
}
/**
 * Maakt van panden aan een winkelstraat een winkel, en van de meeste winkels daarbuiten een woonhuis. Geeft de winkels terug die
 * aan een straat liggen. street: 2 = winkelstraat, 1 = gewone straat, 0 = geen straat. Aanroepen vóór het lichtbakken.
 */
export function openShops(walls: THREE.Mesh[], street: (x: number, z: number, nx: number, nz: number) => number): Shop[] {
  const out: Shop[] = [];
  for (const m of walls) {
    const byHouse = new Map<number, Front[]>(); for (const f of fronts(m)) { const l = byHouse.get(f.from); if (l) l.push(f); else byHouse.set(f.from, [f]); }
    const S = m.geometry.attributes.aSeed;
    for (const [from, list] of byHouse) {
      const kinds = list.map((f) => street(f.x, f.z, f.nx, f.nz)), best = Math.max(...kinds), at = list.filter((_, i) => kinds[i] === best).sort((a, b) => b.len - a.len)[0], r = fr(at.x * 0.317 + at.z * 0.731);
      const want = best === 2 ? r < 0.86 : best === 1 && r < 0.045, is = list.some((f) => wallLayout(f.seed, f.top, f.len).shop);
      if (want !== is) { const s = Math.fround(findSeed(at.top, at.len, (l) => l.shop === want, r)); for (let i = from; i < at.to; i++) S.setX(i, s); S.needsUpdate = true; for (const f of list) f.seed = s; }
      if (want) list.forEach((f, i) => { if (kinds[i] && wallLayout(f.seed, f.top, f.len).shop) out.push({ x: f.x, y: f.y, z: f.z, nx: f.nx, nz: f.nz, len: f.len, top: f.top, seed: f.seed }); });
    }
  }
  return out;
}

// ---------- atlas ----------
const NAMES: [string, number][] = [ // naam en uithangbord
  ['Bakkerij Stad', 0], ['Moi Boeken', 1], ['Kovvie & Kouk', 2], ['De Warme Wol', 3], ['Platenzaak 050', 4], ['De IJzeren Fiets', 5], ['Bloemenhuis Noord', 6], ['Kaas uit Stad', 7], ['Wijn & Zo', 8], ['De Gouden Leest', 9], ['Schaatsen & Slijpen', 10], ['De Oude Klok', 11],
  ['Oliebollen', 0], ['Papier & Pen', 1], ['Theehuis De Tol', 2], ['Sjaals & Wanten', 3], ['Muziekhandel', 4], ['Fietsenmakerij', 5], ['Kamerplanten', 6], ['Mosterd & Zoet', 7], ['Het Glazen Vat', 8], ['Schoenmakerij', 9], ['Wintersport Noord', 10], ['Uurwerken', 11],
  ['Koekfabriek', 0], ['Tweedehands Boek', 1], ['Snert & Soep', 2], ['De Naaidoos', 3], ['Vinyl & Vuur', 4], ['Twee Wielen', 5], ['De Tulpenbol', 6], ['Delicatessen', 7], ['Drankenhandel', 8], ['Stap voor Stap', 9], ['IJzers Onder', 10], ['Goud & Zilver', 11],
  ['Broodnodig', 0], ['De Leeslamp', 1], ['Chocolade', 2], ['Stof & Garen', 3], ['Snaren', 4], ['Rijwielen', 5], ['Groen in Huis', 6], ['Kruidenier', 7], ['Het Proefglas', 8], ['Leer & Zool', 9], ['Winterwaar', 10], ['Antiek', 11],
];
const BOARDS: [string, string][] = [['#14342a', '#e9d9a8'], ['#14233c', '#efe6d2'], ['#4b1518', '#f0dcae'], ['#17191b', '#e6c37a'], ['#e6dec9', '#23302b'], ['#2d4a4f', '#f2ead8'], ['#6a3a1c', '#f4e4c0'], ['#d9b45c', '#2a1d14']];
const FONTS = ['700 58px Georgia,serif', 'italic 700 58px Georgia,serif', '600 54px "Trebuchet MS",Verdana,sans-serif', '700 60px "Times New Roman",serif', '800 50px "Arial Black",Arial,sans-serif'];
const W = 2048, H = 2048, NW = 680, NH = 85, IC = 170, ICY = 16 * NH, CLY = ICY + IC, CL = 256, BDY = CLY + CL;
type Cell = [number, number, number, number];
const nameCell = (i: number): Cell => [(i % 3) * NW, Math.floor(i / 3) * NH, NW, NH], iconCell = (i: number): Cell => [i * IC, ICY, IC, IC], clothCell = (i: number, val: boolean): Cell => [i * CL, CLY + (val ? CL * 0.75 : 0), CL, val ? CL * 0.25 : CL * 0.75], chalkCell = (i: number): Cell => [i * 150, BDY, 150, 220], WHITE: Cell = [1000, BDY + 20, 60, 60];
const CLOTHS = [['#7c1f1c', '#e4dcc9'], ['#1c4a36', '#e4dcc9'], ['#1d3557', '#e4dcc9'], ['#b9822b', '#ece3cf'], ['#3a3d40', '#d9d4c8'], ['#5b1d33', '#5b1d33'], ['#20403a', '#20403a'], ['#6d5b48', '#e4dcc9']];

/** Pictogrammen op een vlak van 100 x 100, met het midden op 0,0. */
const ICONS: ((x: CanvasRenderingContext2D) => void)[] = [
  (x) => { x.lineWidth = 8; x.beginPath(); x.arc(-13, -4, 15, 0.6, 5.2); x.stroke(); x.beginPath(); x.arc(13, -4, 15, -2.05, 2.5); x.stroke(); x.beginPath(); x.moveTo(-20, 22); x.quadraticCurveTo(0, 16, 14, -14); x.moveTo(20, 22); x.quadraticCurveTo(0, 16, -14, -14); x.stroke(); },
  (x) => { x.beginPath(); x.moveTo(0, -14); x.quadraticCurveTo(-16, -26, -32, -16); x.lineTo(-32, 18); x.quadraticCurveTo(-16, 8, 0, 20); x.quadraticCurveTo(16, 8, 32, 18); x.lineTo(32, -16); x.quadraticCurveTo(16, -26, 0, -14); x.lineTo(0, 20); x.stroke(); },
  (x) => { x.beginPath(); x.moveTo(-22, -8); x.lineTo(16, -8); x.quadraticCurveTo(16, 22, -3, 22); x.quadraticCurveTo(-22, 22, -22, -8); x.fill(); x.beginPath(); x.arc(18, 3, 9, -1.3, 1.6); x.stroke(); for (const u of [-13, -2, 9]) { x.beginPath(); x.moveTo(u, -15); x.quadraticCurveTo(u + 6, -21, u, -27); x.quadraticCurveTo(u - 5, -32, u + 1, -36); x.stroke(); } },
  (x) => { x.beginPath(); x.arc(-4, 0, 22, 0, 7); x.stroke(); for (const d of [-10, 0, 10]) { x.beginPath(); x.moveTo(-22 + Math.abs(d), d - 12); x.quadraticCurveTo(-4, d + 8, 14 - Math.abs(d), d - 10); x.stroke(); } x.beginPath(); x.moveTo(14, 12); x.quadraticCurveTo(26, 26, 36, 14); x.stroke(); },
  (x) => { x.beginPath(); x.arc(0, 0, 29, 0, 7); x.arc(0, 0, 4, 0, 7, true); x.fill(); x.save(); x.globalCompositeOperation = 'destination-over'; x.restore(); },
  (x) => { for (const u of [-20, 20]) { x.beginPath(); x.arc(u, 10, 14, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(-20, 10); x.lineTo(-8, -10); x.lineTo(13, -10); x.lineTo(20, 10); x.moveTo(-8, -10); x.lineTo(0, 10); x.lineTo(-20, 10); x.moveTo(0, 10); x.lineTo(13, -10); x.lineTo(10, -20); x.lineTo(20, -20); x.moveTo(-13, -17); x.lineTo(-3, -17); x.stroke(); },
  (x) => { for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(Math.cos(i * 1.047) * 13, -10 + Math.sin(i * 1.047) * 13, 8.5, 8.5, 0, 0, 7); x.fill(); } x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 34); x.moveTo(0, 26); x.quadraticCurveTo(16, 26, 18, 14); x.stroke(); },
  (x) => { x.beginPath(); x.moveTo(-32, 14); x.lineTo(-32, -2); x.lineTo(20, -22); x.quadraticCurveTo(32, -14, 32, -2); x.lineTo(32, 14); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(-32, -2); x.lineTo(32, -2); x.stroke(); for (const [u, w, r] of [[-14, 6, 4], [8, 7, 3], [20, 3, 3]]) { x.beginPath(); x.arc(u, w, r, 0, 7); x.fill(); } },
  (x) => { x.beginPath(); x.moveTo(-17, -30); x.lineTo(17, -30); x.quadraticCurveTo(19, 2, 0, 4); x.quadraticCurveTo(-19, 2, -17, -30); x.stroke(); x.beginPath(); x.moveTo(-15, -14); x.lineTo(15, -14); x.quadraticCurveTo(12, 3, 0, 4); x.quadraticCurveTo(-12, 3, -15, -14); x.fill(); x.beginPath(); x.moveTo(0, 4); x.lineTo(0, 28); x.moveTo(-14, 29); x.lineTo(14, 29); x.stroke(); },
  (x) => { x.beginPath(); x.moveTo(-20, -28); x.lineTo(0, -28); x.lineTo(2, -2); x.quadraticCurveTo(28, 2, 30, 18); x.lineTo(-18, 18); x.quadraticCurveTo(-24, -6, -20, -28); x.fill(); x.fillRect(-19, 21, 16, 8); x.fillRect(0, 21, 30, 4); },
  (x) => { x.beginPath(); x.moveTo(-18, -30); x.lineTo(0, -30); x.lineTo(2, -6); x.quadraticCurveTo(22, -4, 24, 9); x.lineTo(-18, 9); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-26, 24); x.lineTo(26, 24); x.quadraticCurveTo(36, 24, 34, 13); x.moveTo(-10, 9); x.lineTo(-10, 24); x.moveTo(14, 9); x.lineTo(14, 24); x.stroke(); },
  (x) => { x.beginPath(); x.arc(0, 0, 28, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -18); x.lineTo(0, 0); x.lineTo(13, 8); x.stroke(); for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(Math.sin(i * 0.5236) * 22, Math.cos(i * 0.5236) * 22, 1.8, 0, 7); x.fill(); } },
];
let atlas: THREE.CanvasTexture | undefined;
function shopAtlas() {
  if (atlas) return atlas; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!, R = rng(50);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  NAMES.forEach(([n], i) => {
    const [cx, cy, w, h] = nameCell(i), [bg, ink] = BOARDS[(i * 5 + Math.floor(i / 8)) % BOARDS.length]; x.save(); x.translate(cx, cy); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 26; k++) { x.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},${R() * 0.05})`; x.fillRect(0, R() * h, w, 1 + R() * 3); } // verf over hout
    x.strokeStyle = ink; x.globalAlpha = 0.75; x.lineWidth = 2.5; x.strokeRect(9, 9, w - 18, h - 18); x.globalAlpha = 1;
    x.font = FONTS[(i * 3 + Math.floor(i / 5)) % FONTS.length]; const tw = x.measureText(n).width, k = Math.min(1.06, (w - 84) / tw); x.translate(w / 2, h / 2 + 3); x.scale(k, 1);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText(n, 1.5, 3); x.fillStyle = ink; x.fillText(n, 0, 0); x.restore();
  });
  ICONS.forEach((draw, i) => {
    const [cx, cy, w] = iconCell(i), [bg, ink] = BOARDS[(i * 3 + 1) % 7]; x.save(); x.translate(cx + w / 2, cy + w / 2); x.fillStyle = bg; x.beginPath();
    if (i % 3 === 0) x.arc(0, 0, w * 0.46, 0, 7); else if (i % 3 === 1) x.roundRect(-w * 0.42, -w * 0.46, w * 0.84, w * 0.92, 14); else { x.moveTo(-w * 0.42, -w * 0.44); x.lineTo(w * 0.42, -w * 0.44); x.lineTo(w * 0.42, w * 0.08); x.quadraticCurveTo(w * 0.36, w * 0.38, 0, w * 0.47); x.quadraticCurveTo(-w * 0.36, w * 0.38, -w * 0.42, w * 0.08); x.closePath(); }
    x.fill(); x.save(); x.clip(); x.strokeStyle = ink; x.lineWidth = 9; x.globalAlpha = 0.8; x.stroke(); x.restore(); x.globalAlpha = 1; x.scale(1.22, 1.22); x.lineWidth = 4.6; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = ink; draw(x); x.restore();
  });
  CLOTHS.forEach(([a, b], i) => {
    const x0 = i * CL, s = CL / 8, top = CL * 0.75; x.fillStyle = b; x.fillRect(x0, CLY, CL, top); x.fillStyle = a; for (let k = 0; k < 8; k += 2) x.fillRect(x0 + k * s, CLY, s, top);
    const g = x.createLinearGradient(0, CLY, 0, CLY + top); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(x0, CLY, CL, top);
    // Sneeuw van boven, met een rand die aan beide kanten aansluit.
    const f = (Math.PI * 2) / CL, edge = (u: number) => top * (0.6 + 0.1 * Math.sin(u * f + i) + 0.07 * Math.sin(u * f * 3 + i * 2) + 0.025 * Math.sin(u * f * 7)); for (const [o, c] of [[7, 'rgba(60,72,98,.55)'], [0, '#e3e9f3']] as const) { x.fillStyle = c; x.beginPath(); x.moveTo(x0, CLY); for (let u = 0; u <= CL; u += 4) x.lineTo(x0 + u, CLY + edge(u) + o); x.lineTo(x0 + CL, CLY); x.fill(); }
    // Voorstrook met schulprand.
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? b : a; const y0 = CLY + top + 2, h = CL * 0.25 - 4; x.fillRect(x0 + k * s, y0, s, h * 0.6); x.beginPath(); x.ellipse(x0 + (k + 0.5) * s, y0 + h * 0.58, s / 2, h * 0.4, 0, 0, Math.PI); x.fill(); }
  });
  const hand = 'italic 700'; [['Moi!', 'Snert', 'met roggebrood', 'dagvers'], ['Vandaag', 'Kouk', 'vers uit de oven', 'op = op'], ['Binnen is', "'t warm", "kom d'r in", '☕'], ['Warm de', 'Winter in', 'wanten & sjaals', 'zacht'], ['Slijpen', 'Schaatsen', 'klaar terwijl u wacht', 'scherp!'], ['Eierballen', 'Heet!', 'echt Gronings', 'vers!']].forEach((l, i) => {
    const [cx, cy, w, h] = chalkCell(i); x.fillStyle = '#6a4326'; x.fillRect(cx, cy, w, h); x.fillStyle = '#20272a'; x.fillRect(cx + 9, cy + 9, w - 18, h - 18); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(255,255,255,${R() * 0.04})`; x.fillRect(cx + 9, cy + 9 + R() * (h - 40), w - 18, 6 + R() * 16); }
    l.forEach((t, k) => { x.font = `${hand} ${[25, 38, 17, 32][k]}px Georgia,serif`; x.fillStyle = ['#f3efe4', '#f4c968', '#d9e2dd', '#f3efe4'][k]; const m = Math.min(1, (w - 30) / x.measureText(t).width); x.save(); x.translate(cx + w / 2, cy + [42, 92, 134, 178][k]); x.scale(m, 1); x.fillText(t, 0, 0); x.restore(); });
  });
  x.fillStyle = '#fff'; x.fillRect(WHITE[0] - 10, WHITE[1] - 10, 80, 80);
  atlas = new THREE.CanvasTexture(cv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; return atlas;
}

function shopMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: shopAtlas(), vertexColors: true, roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide }); m.name = 'winkelpui';
  // aGlow: 0 = gewoon, tot 1 = aangelicht bord; de onderkant van een luifel vangt altijd licht uit de etalage.
  m.onBeforeCompile = (s) => {
    s.uniforms.uLamps = shared.uLamps; s.uniforms.uWarm = { value: WARM.window };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps; uniform vec3 uWarm; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', `if(!gl_FrontFacing&&vGlow>=0.) discard;
      // Vlak voor de camera lost een luifel op in een fijn raster, dan zit hij de speler nooit in de weg. Het naambord (0.55) zit plat op de gevel en blijft heel.
      float dichtbij=length(vViewPosition); if(dichtbij<4.4&&!(vGlow>.5&&vGlow<.6)&&smoothstep(2.6,4.4,dichtbij)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
      totalEmissiveRadiance+=diffuseColor.rgb*uLamps*(vGlow<0.?(gl_FrontFacing?.04:.42)*uWarm:vGlow*mix(uWarm,vec3(1.),.45));`);
  };
  m.customProgramCacheKey = () => 'winkelpui'; return m;
}

type V3 = [number, number, number]; interface Buf { p: number[]; n: number[]; u: number[]; c: number[]; g: number[]; i: number[] }
/** Alles voor alle winkels in één materiaal, per vak van 220 m één mesh. */
export function createShopfronts(shops: Shop[], chalk: { x: number; y: number; z: number; rot: number }[] = []) {
  const object = new THREE.Group(); object.name = 'winkelpuien'; const cells = new Map<string, Buf>(), used: { x: number; z: number; i: number }[] = [];
  let B: Buf = { p: [], n: [], u: [], c: [], g: [], i: [] }, col: V3 = [1, 1, 1], glow = 0;
  const open = (x: number, z: number) => { const k = `${Math.floor(x / 220)},${Math.floor(z / 220)}`; let b = cells.get(k); if (!b) cells.set(k, (b = { p: [], n: [], u: [], c: [], g: [], i: [] })); B = b; };
  // Hoeken linksonder, rechtsonder, rechtsboven, linksboven, gezien vanaf de voorkant.
  const quad = (a: V3, b: V3, c: V3, d: V3, cell: Cell, flip = false) => {
    const e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    let u0 = (cell[0] + 1.5) / W, u1 = (cell[0] + cell[2] - 1.5) / W; const v0 = 1 - (cell[1] + cell[3] - 1.5) / H, v1 = 1 - (cell[1] + 1.5) / H; if (flip) [u0, u1] = [u1, u0];
    const nx = n[0] / l, ny = n[1] / l, nz = n[2] / l, i = B.g.length; B.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); B.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); B.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let k = 0; k < 4; k++) B.c.push(col[0], col[1], col[2]); B.g.push(glow, glow, glow, glow); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (const s of shops) {
    open(s.x, s.z); const R = rng(Math.floor(fr(s.x * 0.137 + s.z * 0.911) * 1e6)), rx = s.nz, rz = -s.nx; // rechts, gezien vanaf de straat
    const at = (r: number, y: number, o: number): V3 => [s.x + rx * r + s.nx * o, s.y + y, s.z + rz * r + s.nz * o];
    const box = (r0: number, r1: number, y0: number, y1: number, o0: number, o1: number, front: Cell = WHITE) => {
      quad(at(r0, y0, o1), at(r1, y0, o1), at(r1, y1, o1), at(r0, y1, o1), front); const k = col, g = glow; if (front !== WHITE) { col = [0.12, 0.1, 0.09]; glow = 0; }
      quad(at(r0, y1, o1), at(r1, y1, o1), at(r1, y1, o0), at(r0, y1, o0), WHITE); quad(at(r0, y0, o0), at(r1, y0, o0), at(r1, y0, o1), at(r0, y0, o1), WHITE); quad(at(r0, y0, o0), at(r0, y0, o1), at(r0, y1, o1), at(r0, y1, o0), WHITE); quad(at(r1, y0, o1), at(r1, y0, o0), at(r1, y1, o0), at(r1, y1, o1), WHITE); col = k; glow = g;
    };
    // Naam die in de buurt nog niet hangt.
    let i = 0; for (let t = 0; t < 12; t++) { i = Math.floor(R() * NAMES.length); if (!used.some((u) => u.i === i && Math.hypot(u.x - s.x, u.z - s.z) < 260)) break; } used.push({ x: s.x, z: s.z, i });
    const bw = Math.min(s.len - 0.7, 3.9), bh = bw / 8.2, by = 3.06; col = [1, 1, 1]; glow = 0.55; box(-bw / 2, bw / 2, by - bh / 2, by + bh / 2, 0, 0.055, nameCell(i));
    // Zwanenhalslampjes boven het bord, en sneeuw op de kroonlijst.
    glow = 0; for (const u of bw > 2.6 ? [-0.3, 0.3] : [0]) { col = [0.05, 0.05, 0.055]; box(u * bw - 0.012, u * bw + 0.012, 3.5, 3.525, 0, 0.34); box(u * bw - 0.07, u * bw + 0.07, 3.4, 3.5, 0.26, 0.42); col = [1, 0.86, 0.6]; glow = 3; quad(at(u * bw - 0.055, 3.395, 0.28), at(u * bw + 0.055, 3.395, 0.28), at(u * bw + 0.055, 3.395, 0.4), at(u * bw - 0.055, 3.395, 0.4), WHITE); glow = 0; }
    col = [0.8, 0.85, 0.94]; box(-s.len / 2 + 0.15, s.len / 2 - 0.15, 3.42, 3.465, 0, 0.09);
    if (s.awning !== false && trait(s.seed, 2) < 0.5) { // luifel met sneeuw en schulprand
      const w = s.len - 0.5, n = Math.max(1, Math.round(w / 1.45)), c = Math.floor(R() * CLOTHS.length), out = 0.95 + R() * 0.25, y0 = 2.78, y1 = 2.42; col = [1, 1, 1];
      for (let k = 0; k < n; k++) { const a = -w / 2 + (w * k) / n, b = -w / 2 + (w * (k + 1)) / n; glow = -1; quad(at(a, y1, out), at(b, y1, out), at(b, y0, 0.02), at(a, y0, 0.02), clothCell(c, false)); glow = -1; quad(at(a, y1 - 0.2, out + 0.012), at(b, y1 - 0.2, out + 0.012), at(b, y1 + 0.005, out), at(a, y1 + 0.005, out), clothCell(c, true)); }
      glow = 0; col = [0.1, 0.1, 0.11]; for (const e of [-w / 2 + 0.05, w / 2 - 0.05]) for (const o of [-0.012, 0.012]) quad(at(e + o, 2.05, 0), at(e + o, 2.09, 0), at(e + o, y1 - 0.02, out - 0.03), at(e + o, y1 - 0.06, out - 0.03), WHITE);
    }
    if (R() < 0.62) { // uithangbord aan een smeedijzeren arm
      const e = (R() < 0.5 ? -1 : 1) * (s.len / 2 - 0.4), c = iconCell(NAMES[i][1]), y = 3.88, r = 0.33; glow = 0; col = [0.04, 0.04, 0.045]; box(e - 0.014, e + 0.014, y + r + 0.06, y + r + 0.09, 0, 1); box(e - 0.03, e + 0.03, y + r - 0.12, y + r + 0.18, 0, 0.03); for (const o of [0.32, 0.72]) box(e - 0.006, e + 0.006, y + r - 0.04, y + r + 0.07, o - 0.006, o + 0.006);
      quad(at(e, y + r - 0.32, 0.02), at(e + 0.02, y + r - 0.32, 0.02), at(e + 0.02, y + r + 0.06, 0.42), at(e, y + r + 0.06, 0.4), WHITE); col = [0.86, 0.9, 0.97]; box(e - 0.022, e + 0.022, y + r + 0.09, y + r + 0.115, 0.05, 1);
      col = [1, 1, 1]; glow = 0.3; quad(at(e - 0.022, y - r, 0.52 + r), at(e - 0.022, y - r, 0.52 - r), at(e - 0.022, y + r, 0.52 - r), at(e - 0.022, y + r, 0.52 + r), c, true); quad(at(e + 0.022, y - r, 0.52 - r), at(e + 0.022, y - r, 0.52 + r), at(e + 0.022, y + r, 0.52 + r), at(e + 0.022, y + r, 0.52 - r), c, true);
    }
  }
  chalk.forEach((b, i) => { // stoepbord: twee schuine borden tegen elkaar
    open(b.x, b.z); const c = Math.cos(b.rot), s = Math.sin(b.rot), at = (r: number, y: number, o: number): V3 => [b.x + r * c + o * s, b.y + y, b.z - r * s + o * c]; col = [1, 1, 1]; glow = 0.12;
    quad(at(-0.31, 0.02, 0.24), at(0.31, 0.02, 0.24), at(0.31, 0.95, 0.02), at(-0.31, 0.95, 0.02), chalkCell(i % 6)); quad(at(0.31, 0.02, -0.24), at(-0.31, 0.02, -0.24), at(-0.31, 0.95, -0.02), at(0.31, 0.95, -0.02), chalkCell((i + 3) % 6));
    col = [0.86, 0.9, 0.97]; glow = 0; quad(at(-0.32, 0.965, 0.05), at(0.32, 0.965, 0.05), at(0.32, 0.975, -0.05), at(-0.32, 0.975, -0.05), WHITE); quad(at(-0.32, 0.93, 0.05), at(0.32, 0.93, 0.05), at(0.32, 0.97, 0.05), at(-0.32, 0.97, 0.05), WHITE);
  });
  const material = shopMaterial();
  for (const b of cells.values()) {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3], ['aGlow', b.g, 1]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(b.i); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.name = 'winkelpuien'; m.matrixAutoUpdate = false; object.add(m);
  }
  return { object, setQuality(_q: Quality) {} };
}
