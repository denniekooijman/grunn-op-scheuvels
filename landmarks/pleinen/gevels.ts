// De gevels zelf. `a` en `b` zijn linker- en rechterhoek van de voorgevel (BAG), gezien vanaf het plein, in lokale meters;
// `g` is het maaiveld (AHN) in NAP en `spec.eave` de goothoogte (AHN) boven maaiveld.
import type { FacadeSpec, WindowStyle, Floor, Gable, Shop } from './facade';
import type { SignStyle } from './textures';
import { V, type Builder } from './kit';
import { bronco } from './zuid';

export interface Placed { a: [number, number]; b: [number, number]; g: number; spec: Omit<FacadeSpec, 'width'> }

// kleuren van Groningse gevels
const ROOD = 0x8c4332, DONKER = 0x6d3a2d, ORANJE = 0xa3593c, BRUIN = 0x7b5140, GEEL = 0xb99c6c, ZAND = 0xc9b48a;
const WIT = 0xeae5d8, CREME = 0xe4dac0, GRIJS = 0xc3c1ba, OKER = 0xc08f35, STEEN = 0xd8cfb9, LIJST = 0xf0ebdf;
const GROEN = 0x1f3a2c, ZWART = 0x1e2224, BLAUW = 0x24384d, BORDEAUX = 0x5b1f1f, HOUT = 0x57341e;

const goud: SignStyle = { bg: null, fg: '#f0d28a' };
const witS: SignStyle = { bg: null, fg: '#f7f3e8', font: 'sans' };
const donkerS: SignStyle = { bg: null, fg: '#2a2119' };

const raam = (w: number, h: number, sill: number, o: Partial<WindowStyle> = {}): WindowStyle => ({ w, h, sill, panes: [2, 1], ...o });
const laag = (h: number, bays: Floor['bays'], win: WindowStyle, o: Partial<Floor> = {}): Floor => ({ h, bays, win, ...o });
const pui = (text: string, o: Partial<Shop> & { style?: SignStyle } = {}): Shop => {
  const { style, ...rest } = o;
  return { h: 3.7, frame: ZWART, bays: 3, lit: 'shop', sign: text ? [{ text, style: style ?? witS }] : [], ...rest };
};
const kroeg = (text: string, o: Partial<Shop> & { style?: SignStyle } = {}): Shop => pui(text, { lit: 'pub', classic: true, garland: true, frame: GROEN, style: goud, ...o });
const lijst = (o: Partial<Extract<Gable, { type: 'cornice' }>> = {}): Gable => ({ type: 'cornice', h: 0.6, ...o });
const top = (type: 'bell' | 'neck' | 'step' | 'spout' | 'dutch', rise: number, o: Partial<Extract<Gable, { rise: number }>> = {}): Gable => ({ type, rise, win: raam(1, 1.5, 0.45), ...o });

const neon = (fg: string, font: SignStyle['font'] = 'script'): SignStyle => ({ bg: null, fg, font, neon: true });
const BLAUWNEON = neon('#5aa8ff'), ROODNEON = neon('#ff5a48', 'sans'), KOZIJN = 0xe9dcb4;
const N = null;

/** Oude baksteen is grauwer dan de kleurenwaaier doet denken. */
const verweerd = (c: number) => { const q = [c >> 16, (c >> 8) & 255, c & 255], m = (q[0] + q[1] + q[2]) / 3; return q.reduce((s, v) => s * 256 + Math.round(m + (v - m) * 0.74), 0); };
let seed = 100;
const G = (id: string, a: [number, number], b: [number, number], g: number, eave: number, wall: number, shop: Shop | undefined, floors: Floor[], gable: Gable, o: Partial<FacadeSpec> = {}): Placed =>
  ({ a, b, g, spec: { id, seed: seed++, wall: o.mat === 'trim' ? wall : verweerd(wall), trim: LIJST, eave, shop, floors, gable, ...o } });

// ---------------- Grote Markt, zuidzijde (van links naar rechts, dus van oost naar west) ----------------
export const zuidwand: Placed[] = [
  // Grand Theatre: bijna blinde bakstenen gevel met neonletters, hoog glas-in-loodraam en gele deuren onder de luifel
  G('grandtheatre', [425.3, -146.21], [406.71, -147.59], 7.46, 16.2, 0x6f6151, undefined, [
    laag(5.0, [N, N, N, N, N, N, N, N, N], raam(1, 1, 1)),
    laag(5.2, [raam(0.7, 0.9, 0.3, { mid: false, frame: OKER }), raam(0.7, 0.9, 0.3, { mid: false, frame: OKER }), N, raam(1.2, 1.4, 0.4, { mid: false, frame: OKER }), raam(1.7, 4.3, 0.5, { mid: false, panes: [5, 4], frame: 0x9da3a5 }), raam(1.2, 1.4, 0.4, { mid: false, frame: OKER }), N, raam(0.7, 0.9, 1.7, { mid: false, frame: OKER }), raam(0.7, 0.9, 1.7, { mid: false, frame: OKER })], raam(1, 1, 1)),
    laag(5.4, [N, N, raam(1.4, 0.75, 3.3, { mid: false, panes: [3, 1], frame: OKER }), N, raam(2, 0.75, 3.4, { mid: false, panes: [3, 1], frame: OKER }), N, raam(1.4, 0.75, 3.4, { mid: false, panes: [3, 1], frame: OKER }), N, raam(0.6, 0.9, 3.3, { mid: false, frame: OKER })], raam(1, 1, 1))],
  { type: 'flat', h: 0.16 }, { trim: 0xb9a26a, plinthH: 0.3, letters: [{ text: 'Grand Theatre', u: 0.32, v: 12.2, h: 2.1, style: neon('#fff0d0') }],
    extra: (b, W, E) => {
      b.box('brick', W * 0.24, W * 0.93, E + 0.1, E + 0.75, -0.3, 0, 0x6f6151); b.box('trim', W * 0.235, W * 0.935, E + 0.75, E + 0.88, -0.32, 0.05, 0xb9a26a); b.snow(W * 0.235, W * 0.935, E + 0.88, -0.32, 0.05, 0.1);
      b.box('brick', W * 0.27, W * 0.73, 3.75, 5.0, 0, 1.5, 0x7a6b58); b.box('trim', W * 0.265, W * 0.735, 3.62, 3.75, 0, 1.56, OKER); b.snow(W * 0.27, W * 0.73, 5, 0, 1.5, 0.16);
      for (let i = 0; i < 22; i++) b.bulb(V(W * (0.28 + i * 0.44 / 21), 3.58, 1.4), 0.05, 0xffd58a);
      b.rod('trim', V(W * 0.27, 5.55, 1.42), V(W * 0.73, 5.55, 1.42), 0.03, 0x2b2f31); for (let i = 0; i <= 12; i++) b.rod('trim', V(W * (0.27 + i * 0.46 / 12), 5, 1.42), V(W * (0.27 + i * 0.46 / 12), 5.55, 1.42), 0.018, 0x2b2f31, 3);
      const x0 = W * 0.3, x1 = W * 0.7, n = 8; // glazen entree
      b.box('trim', x0, x1, 0.02, 3.62, 0, 0.05, 0x2a2622);
      for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; b.litPane([[a + 0.06, 0.25], [c - 0.06, 0.25], [c - 0.06, 2.5], [a + 0.06, 2.5]], 0.07, 8 + i % 8, 0xfff0d0); b.litPane([[a + 0.06, 2.62], [c - 0.06, 2.62], [c - 0.06, 3.5], [a + 0.06, 3.5]], 0.07, 9 + i % 6, 0xffe2b0); b.box('trim', a - 0.05, a + 0.05, 0.02, 3.6, 0.05, 0.12, OKER); }
      b.box('trim', x0, x1, 2.5, 2.62, 0.05, 0.12, OKER); b.box('trim', x1 - 0.05, x1 + 0.05, 0.02, 3.6, 0.05, 0.12, OKER);
      for (const u of [0.05, 0.8, 0.85, 0.94]) { b.box('trim', W * u, W * u + 0.78, 0.05, 2.6, 0, 0.07, OKER); b.box('trim', W * u + 0.1, W * u + 0.68, 0.2, 2.45, 0.07, 0.085, 0xd0a545); }
      for (const [u0, u1] of [[0.3, 0.4], [0.44, 0.58], [0.62, 0.72]]) { b.box('trim', W * u0, W * u1, E - 1.55, E - 0.75, 0, 0.05, 0xb9a26a); b.litPane([[W * u0 + 0.08, E - 1.47], [W * u1 - 0.08, E - 1.47], [W * u1 - 0.08, E - 0.83], [W * u0 + 0.08, E - 0.83]], 0.056, 3, 0xffe2b0); for (let k = 1; k < 4; k++) { const u = W * (u0 + (u1 - u0) * k / 4); b.box('trim', u - 0.02, u + 0.02, E - 1.5, E - 0.8, 0.05, 0.07, 0xb9a26a); } }
      const cu = W / 9 * 4.5; // het glas-in-loodraam: een waaier van lood in art-decostijl
      for (let i = -3; i <= 3; i++) b.rod('trim', V(cu, 6.1, -0.09), V(cu + i * 0.27, 9.6, -0.09), 0.022, 0x2b2f31, 3);
      for (const [v, h] of [[8.0, 0.42], [7.3, 0.28]]) for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, c = Math.PI * (i + 1) / 8; b.rod('trim', V(cu + Math.cos(a) * h * 1.4, v + Math.sin(a) * h, -0.09), V(cu + Math.cos(c) * h * 1.4, v + Math.sin(c) * h, -0.09), 0.028, 0xd0a545, 3); }
      for (const u of [0.1, 0.13, 0.26]) b.rod('trim', V(W * u, 5.2, 0.09), V(W * u, 13.0, 0.09), 0.045, 0x3b3f41, 5);
      b.box('trim', W * 0.07, W * 0.24, 6.7, 9.1, 0, 0.12, 0x1d2022); b.sign('KERST', W * 0.155, 8.3, 0.7, 0.13, neon('#ffd98a', 'sans'), 2.7); b.sign('CONCERT', W * 0.155, 7.5, 0.6, 0.13, neon('#ffd98a', 'sans'), 2.7);
    } }),
  // Hotel De Doelen: bruine baksteen met crème lijst en kozijnen
  G('doelen', [406.44, -147.86], [396.24, -144.33], 7.24, 13.6, BRUIN, undefined, [
    laag(4.4, 4, raam(1.45, 3.0, 0.4, { panes: [4, 3], frame: KOZIJN, lintel: 'rollaag' }), { door: { bay: 1, w: 1.35, h: 3.2, color: 0x23302a, surround: KOZIJN, lanterns: true } }),
    laag(3.7, 4, raam(1.4, 2.5, 0.5, { frame: KOZIJN, lintel: 'rollaag', panes: [4, 3] })), laag(3.0, 4, raam(1.4, 1.7, 0.5, { frame: KOZIJN, lintel: 'rollaag', panes: [4, 2] }))],
    lijst({ brackets: true, h: 0.6, frieze: { h: 0.5, color: KOZIJN } }), { trim: KOZIJN, plinthH: 0.7, bulbs: true, chimneys: [0.45], letters: [{ text: 'HOTEL DE DOELEN', u: 0.5, v: 5.1, h: 0.95, style: { bg: null, fg: '#fff6df', neon: true } }],
    extra: (b, W) => {
      ([[0.3, [0xae1c28, 0xf1f1ec, 0x21468b]], [0.52, [0xb32a25, 0xb32a25, 0xb32a25]], [0.74, [0xf1f1ec, 0x2f6b45, 0xf1f1ec]]] as [number, number[]][]).forEach(([f, c]) => {
        const u = W * f; b.rod('trim', V(u, 5.7, 0.05), V(u, 7.3, 1.5), 0.028, 0xd8d8d2, 5);
        c.forEach((k, i) => b.box('trim', u - 0.012, u + 0.012, 6.3 - i * 0.28, 6.58 - i * 0.28, 0.75, 1.45, k));
      });
    } }),
];

/** De Drie Gezusters: het pand uit 1730 (36), Groote Griet (37), het smalle rode pand (38) en het hoekpand (39). */
export const drieGezusters: Placed[] = [
  G('dg36', [395.8, -145.61], [388.61, -143.45], 7.16, 11.9, 0x5c3a30, undefined, [
    laag(4.3, 3, raam(1.5, 3.1, 0.4, { lintel: 'rollaag', panes: [4, 3], frame: KOZIJN }), { door: { bay: 1, w: 1.3, h: 3.1, color: 0x1f3a2c, surround: KOZIJN, lanterns: true } }),
    laag(3.9, 3, raam(1.45, 2.5, 0.75, { lintel: 'rollaag', panes: [4, 3], frame: KOZIJN })), laag(2.4, 3, raam(1.35, 1.3, 0.6, { lintel: 'rollaag', panes: [4, 2], frame: KOZIJN }))],
    top('neck', 5.6, { nw: 1.55, cap: 'segment', win: raam(1.2, 1.5, 0.9, { panes: [4, 2], frame: KOZIJN }), year: '1730', coping: 0x4a403a, ornament: 'schild' }),
    { trim: 0x8f8676, plinthH: 0.75, bulbs: true, extra: (b) => bronco(b, 0.15), letters: [{ text: 'Drie Gezusters', u: 0.52, v: 5.0, h: 1.15, style: BLAUWNEON }] }),
  G('dg37', [387.76, -144.76], [381.51, -143.89], 7.09, 12.4, ROOD, kroeg('GROOTE GRIET', { h: 4.3, frame: KOZIJN, panel: BORDEAUX, bays: 3, door: [1], style: { bg: '#3a1512', fg: '#ffd84a', font: 'serif' }, fasciaColor: 0x3a1512, awning: { color: 0x2c6b45, stripe: 0xf2eee2, depth: 1.5 } }), [
    laag(3.9, 3, raam(1.3, 2.7, 0.55, { lintel: 'rollaag', panes: [2, 2], frame: LIJST })), laag(3.4, 3, raam(1.3, 2.2, 0.5, { lintel: 'rollaag', panes: [2, 2], frame: LIJST }))],
    lijst({ brackets: true, h: 0.6, frieze: { h: 0.35, color: LIJST } }), { bulbs: true, lantern: true }),
  G('dg38', [381.28, -143.76], [376.42, -143.42], 7.04, 10.6, 0xa8261d, kroeg('KLEINE GRIET', { h: 3.9, frame: KOZIJN, bays: 2, door: [1], style: ROODNEON, fasciaColor: 0x2a1512 }), [
    laag(3.6, 2, raam(1.55, 2.4, 0.5, { panes: [4, 3], frame: KOZIJN, lintel: 'rollaag' })), laag(3, 2, raam(1.55, 1.9, 0.5, { panes: [4, 2], frame: KOZIJN, lintel: 'rollaag' }))],
    top('neck', 4.4, { nw: 1.0, cap: 'segment', win: raam(0.9, 1.5, 0.75, { panes: [2, 2], frame: KOZIJN, balcony: false }), scroll: 0.26, ornament: 'ovaal' }), { mat: 'trim', trim: KOZIJN, bulbs: true, lantern: true }),
  G('dg39', [376.37, -143.55], [367.52, -139.94], 6.96, 14.6, 0x84452f, undefined, [
    laag(4.9, 4, raam(1.5, 3.5, 0.35, { panes: [4, 4], frame: KOZIJN, lintel: 'rollaag' }), { door: { bay: 1, w: 1.35, h: 3.4, color: 0x17352a, surround: KOZIJN, lanterns: true } }),
    laag(3.9, 4, raam(1.45, 2.8, 0.7, { panes: [4, 4], frame: KOZIJN, lintel: 'rollaag' })), laag(3.0, 4, raam(1.45, 1.7, 0.6, { panes: [4, 2], frame: KOZIJN, lintel: 'rollaag' }))],
    lijst({ brackets: true, h: 0.6, frieze: { h: 0.55, color: KOZIJN, triglyphs: true }, pediment: 1.25 }), { trim: KOZIJN, plinth: 0x85888a, plinthH: 1.05, bulbs: true, litChance: 0.8, chimneys: [0.28, 0.72],
      letters: [{ text: 'Drie Gezusters', u: 0.53, v: 5.75, h: 1.3, style: BLAUWNEON }] }),
];

const vin = (o: Partial<WindowStyle> = {}) => raam(1.6, 2.3, 0.5, { mid: false, panes: [2, 1], frame: 0x3a3e40, ...o });
/** Wapenschild boven de deur en het ijzeren hek voor de ramen. */
function hooghoudt(b: Builder, W: number): void {
  const mg = Math.min(0.5, W * 0.05), u = mg + 2.5 * (W - 2 * mg) / 3;
  b.cylinder('trim', u, 3.45, 3.55, 0.08, 0.55, 0.55, 12, STEEN); b.cylinder('trim', u, 3.55, 4.25, 0.06, 0.38, 0.22, 10, STEEN);
  b.box('trim', u - 0.22, u + 0.22, 3.62, 4.08, 0.3, 0.33, 0x3a4a40);
  for (let x = 0.2; x < u - 0.9; x += 0.16) b.box('trim', x - 0.012, x + 0.012, 0, 0.95, 0.55, 0.575, 0x17191b);
  b.box('trim', 0.2, u - 0.9, 0.88, 0.93, 0.54, 0.585, 0x17191b);
}
export const zuidwandWest: Placed[] = [
  G('gm40', [361.12, -137.3], [354.23, -134.46], 6.93, 12.1, 0xa8654f, pui('', { h: 3.9, bays: 3, frame: 0x6a2f22, classic: true }), [
    laag(3.6, 3, raam(1.25, 2.4, 0.5, { panes: [2, 1], lintel: 'rollaag' })), laag(3.2, 3, raam(1.25, 1.9, 0.5, { panes: [2, 1], lintel: 'rollaag' }))], lijst({ brackets: true, h: 0.55, frieze: { h: 0.35, color: LIJST } })),
  G('gm42', [345.65, -129.56], [338.51, -126.56], 6.87, 12.9, 0x8a4738, undefined, [
    laag(4.4, 3, raam(1.5, 2.6, 0.45, { panes: [2, 1], awning: [0x17181b] }), { door: { bay: 2, w: 1.15, h: 2.9, color: 0x1f3a2c, surround: 0xa79c88 } }), laag(4.0, 3, raam(1.5, 2.2, 0.7, { panes: [2, 1], awning: [0x17181b] })), laag(3.4, 3, raam(1.3, 1.5, 0.7, { panes: [2, 1] }))],
    top('bell', 4.4, { win: raam(1.2, 1.3, 0.5, { panes: [2, 2] }), coping: STEEN, scroll: 0.22 }), { plinthH: 0.35, bulbs: true, extra: hooghoudt, letters: [{ text: 'Café Hooghoudt', u: 0.42, v: 4.85, h: 0.8, style: { bg: null, fg: '#fff8e8', neon: true } }, { text: 'RESTAURANT', u: 0.5, v: 8.75, h: 0.75, style: { bg: null, fg: '#fff8e8', neon: true } }] }),
  G('gm45', [326.19, -120.15], [321.52, -117.35], 6.81, 13.6, 0xa06a4e, pui('', { bays: 3, h: 4.1, frame: 0x7d7a8c, panel: 0x7d7a8c }), [
    laag(4.2, 3, raam(1.2, 2.7, 0.7, { panes: [1, 1], frame: 0x8f8ca0, surround: 0x8f8ca0 })), laag(3.6, 3, raam(1.2, 2.4, 0.3, { panes: [1, 1], frame: 0x8f8ca0, surround: 0x8f8ca0 }))], lijst({ h: 0.65, frieze: { h: 0.4, color: 0x8f8ca0 }, dormers: 1 }), { trim: 0x8f8ca0 }),
  G('gm46', [321.76, -116.93], [316.63, -113.85], 6.83, 11.8, WIT, pui('', { bays: 2, frame: 0xd9d4c6 }), [
    laag(3.4, 3, raam(1.05, 2.1, 0.5, { lintel: 'keystone', frame: 0x53616b })), laag(3.1, 3, raam(1.05, 1.8, 0.5, { lintel: 'keystone', frame: 0x53616b }))], lijst({ h: 0.5, brackets: true }), { mat: 'trim', quoins: true }),
];
/** Café Der Witz: het smalle rode pandje met halsgevel uit 1669. */
export const derWitz: Placed[] = [
  G('gm47', [316.41, -113.81], [313.14, -112.11], 6.74, 7.4, 0xb02319, kroeg('DER WITZ', { h: 3.5, bays: 2, door: [1], frame: KOZIJN, fasciaColor: 0x2b2018 }), [
    laag(3.4, 2, raam(1.05, 2.1, 0.5, { panes: [2, 2], awning: [0x2c6b45, 0xf2eee2] }))],
    top('neck', 3.9, { nw: 0.8, cap: 'pediment', win: raam(0.75, 1.1, 0.45, { awning: [0x2c6b45, 0xf2eee2] }), year: '1669', scroll: 0.24, ornament: 'ovaal' }), { mat: 'trim', bulbs: true, lantern: true, trim: 0xf0e6cc }),
];
export const zuidwandGuldenstraat: Placed[] = [
  G('gm48', [312.93, -112.01], [306.84, -108.84], 6.7, 14.6, 0x5a3d35, pui('', { bays: 3, h: 4.2, frame: ZWART, classic: true }), [
    laag(3.9, 3, raam(1.15, 2.4, 0.6, { lintel: 'keystone', panes: [2, 1] })), laag(3.6, 3, raam(1.15, 2.1, 0.5, { lintel: 'keystone', panes: [2, 1] }))], lijst({ brackets: true, h: 0.6, dormers: 1 })),
  G('gm49', [306.84, -108.84], [299.96, -105.25], 6.62, 13, WIT, pui('', { bays: 3, h: 4, frame: 0xe4dfd2, fasciaColor: 0xe4dfd2 }), [
    laag(4.1, 1, raam(4.9, 3.1, 0.45, { panes: [7, 2], surround: LIJST }), { band: LIJST }), laag(3.9, 3, raam(1.3, 2.4, 0.5, { arch: 'segment', surround: LIJST, crest: LIJST, panes: [2, 1] }), { band: LIJST })], lijst({ h: 0.55, frieze: { h: 0.5, color: LIJST } }), { mat: 'trim' }),
  G('gm50', [299.96, -105.25], [295.61, -103], 6.64, 13.4, 0xc39a45, pui('', { bays: 2, h: 3.9, frame: ZWART }), [
    laag(3.7, 2, raam(1.2, 2.4, 0.5, { panes: [2, 1], lintel: 'stone' }), { stripes: 0xa5783a }), laag(3.6, 2, raam(1.2, 2.3, 0.5, { panes: [2, 1], lintel: 'stone' }), { stripes: 0xa5783a })], top('spout', 3.1, { win: raam(1.1, 1.5, 0.4, { arch: 'round', lintel: 'boog', tint: 0x8c4332 }), coping: STEEN }), { trim: STEEN }),
];

// ---------------- Grote Markt, noordzijde: de wederopbouwpanden uit de jaren vijftig ----------------
const strook = (id: string, a: [number, number], b: [number, number], g: number, eave: number, bays: number, wall: number, fl: number, win: WindowStyle, o: Partial<FacadeSpec> = {}, f: Partial<Floor> = {}): Placed =>
  G(id, a, b, g, eave, wall, pui('', { h: 4, bays: Math.max(2, Math.round(bays / 2)), door: [0], frame: 0x2f3335 }), Array.from({ length: fl }, () => laag(3.2, bays, win, f)), { type: 'flat', h: 0.3 }, { trim: STEEN, ...o });
const STAAL = 0x4a5054;
export const noordwand: Placed[] = [
  strook('gm4', [217.49, -201], [228.99, -205.75], 7.2, 15.8, 5, 0xcdbf9f, 3, raam(1.3, 2.1, 0.6, { frame: STAAL, surround: 0xded3b8 }), { mat: 'trim' }, { band: 0xded3b8 }),
  strook('gm7', [228.99, -205.75], [236.73, -208.58], 7.11, 14.1, 4, 0xe4e3dd, 3, raam(1.75, 1.6, 0.9, { mid: false, frame: STAAL }), { mat: 'trim' }),
  strook('gm9', [237.14, -208.22], [245.4, -211.65], 7.07, 14.9, 4, 0x8d5140, 3, raam(1.3, 1.9, 0.6, { balcony: true, frame: LIJST })),
  strook('gm9b', [245.4, -211.65], [253.57, -215.08], 7.07, 14.9, 4, 0xbd9c62, 3, raam(1.35, 1.9, 0.6, { frame: LIJST, surround: STEEN })),
  strook('gm19', [253.57, -215.08], [264.11, -219.76], 7.01, 13.2, 5, 0xe2ddcf, 3, raam(1.3, 1.8, 0.6, { frame: STAAL }), { mat: 'trim' }, { band: 0xd2ccbb }),
  strook('gm21', [318.17, -235.17], [324.18, -237.22], 6.95, 17.6, 3, 0xe2ddcf, 4, raam(1.25, 1.8, 0.6, { frame: STAAL }), { mat: 'trim' }),
  strook('gm22', [324.18, -237.22], [344.2, -244.17], 6.85, 18.8, 11, 0xb7b5ad, 4, raam(1.5, 2.6, 0.3, { mid: false, panes: [2, 2], frame: STAAL }), { mat: 'trim', trim: 0xc9c7bf }, { pilasters: 0xc9c7bf, band: 0xc9c7bf }),
  strook('gm23', [344.2, -244.17], [355.66, -248.18], 6.78, 15.4, 5, 0xd8d2c2, 3, raam(1.4, 2.0, 0.6, { frame: STAAL, surround: WIT }), { mat: 'trim' }),
];

// ---------------- Vismarkt, zuidzijde (links = oost) ----------------
const R = raam, GEELV = 0xd9b23a;
export const vismarktZuid: Placed[] = [
  G('vm2', [284, -75.46], [278.54, -72.55], 6.61, 13.9, WIT, pui('', { frame: GROEN, classic: true }), [laag(3.5, 3, R(1.05, 2.2, 0.5, { surround: LIJST })), laag(3.1, 3, R(1.05, 1.9, 0.5, { surround: LIJST })), laag(2.7, 3, R(1.05, 1.4, 0.5, { surround: LIJST }))], lijst({ brackets: true }), { mat: 'trim' }),
  G('vm6', [278.39, -72.6], [274.02, -70.47], 6.46, 10.4, STEEN, pui('', { frame: GEELV, panel: GEELV, bays: 3, door: [1] }), [laag(3.4, [R(1.05, 2.1, 0.4, { frame: BORDEAUX, surround: GEELV }), R(1.05, 2.3, 0.15, { frame: BORDEAUX, surround: GEELV, balusters: GEELV }), R(1.05, 2.1, 0.4, { frame: BORDEAUX, surround: GEELV })], R(1, 2, 0.4)), laag(3.3, [R(1.05, 2.0, 0.4, { frame: BORDEAUX, surround: GEELV }), R(1.05, 2.6, 0.15, { arch: 'round', frame: BORDEAUX, surround: GEELV, balusters: GEELV }), R(1.05, 2.0, 0.4, { frame: BORDEAUX, surround: GEELV })], R(1, 2, 0.4))], lijst({ dormers: 1, h: 0.45 }), { mat: 'trim', trim: 0xe0c04a }),
  G('vm8', [273.99, -70.31], [269.99, -68.04], 6.47, 10.2, DONKER, pui('', { bays: 2 }), [laag(3.3, 2, R(1.15, 2, 0.5, { lintel: 'rollaag', arch: 'segment', panes: [2, 2] })), laag(3, 2, R(1.15, 1.8, 0.5, { lintel: 'rollaag', arch: 'segment', panes: [2, 2] }))], top('neck', 2.9)),
  G('vm10', [269.99, -68.04], [265.83, -65.68], 6.43, 11.8, GRIJS, pui('', { bays: 2, frame: BLAUW }), [laag(3.4, 2, R(1.2, 2.1, 0.5, { surround: LIJST })), laag(3.1, 2, R(1.2, 1.8, 0.5, { surround: LIJST }))], lijst(), { mat: 'trim' }),
  G('vm12', [265.68, -65.6], [257.67, -60.22], 6.35, 10.6, 0x8c4a3a, pui('', { bays: 3, h: 3.7, frame: 0xd8d8d2 }), [laag(3.9, 5, R(1.15, 2.7, 0.6, { lintel: 'rollaag', panes: [2, 1] })), laag(2.4, 5, R(1.15, 1.1, 0.7, { lintel: 'rollaag', panes: [2, 1], mid: false }))], lijst({ h: 0.5, frieze: { h: 0.55, color: LIJST } }), { chimneys: [0.25, 0.75] }),
  G('vm14', [257.64, -59.97], [253.78, -57.02], 6.19, 12.4, 0x7a5040, pui('', { bays: 2, frame: 0x6b4a3c }), [laag(3.8, 2, R(1.15, 2.5, 0.5, { frame: OKER, panes: [2, 1], lintel: 'rollaag' })), laag(3.6, 2, R(1.15, 2.3, 0.5, { frame: OKER, panes: [2, 1], lintel: 'rollaag' }))], lijst({ h: 0.6, frieze: { h: 0.3, color: OKER } }), { trim: OKER }),
  G('vm16', [253.96, -56.72], [245.46, -49.51], 6.05, 13, 0xcf9a55, pui('', { bays: 5, h: 4.3, frame: 0x5a4028, classic: true, lit: 'pub' }), [laag(4, 4, R(1.35, 2.7, 0.5, { arch: 'segment', crest: 0x5a4028, frame: 0x4a3524, surround: 0x7a5836 }), { band: 0x5a4028, pilasters: 0x8a6238 }), laag(3.9, 4, R(1.35, 2.5, 0.5, { arch: 'segment', crest: 0x5a4028, frame: 0x4a3524, surround: 0x7a5836 }), { pilasters: 0x8a6238 })], lijst({ brackets: true, h: 0.6, frieze: { h: 0.45, color: 0x5a4028 } }), { mat: 'trim', trim: 0x5a4028 }),
  G('vm18', [245.35, -49.25], [236.73, -43.35], 5.97, 14.8, BRUIN, pui('', { bays: 4, h: 4.1 }), [laag(3.8, 4, R(1.45, 2.3, 0.6, { lintel: 'stone', panes: [3, 2] })), laag(3.4, 4, R(1.45, 2, 0.6, { lintel: 'stone', panes: [3, 2] })), laag(3.1, 4, R(1.45, 1.7, 0.6, { lintel: 'stone', panes: [3, 2] }))], lijst({ h: 0.7 })),
  G('vm20zij', [240.47, -22.62], [233.25, -37.77], 6.1, 12.4, ROOD, undefined, [laag(4.1, 4, R(1, 1.8, 1.2, { lintel: 'keystone' })), laag(4, 4, R(1.15, 2.2, 0.8, { lintel: 'keystone' })), laag(3.7, 4, R(1.15, 2, 0.8, { lintel: 'keystone' }))], lijst({ h: 0.6 })),
  G('vm20', [233.25, -37.77], [227.96, -34.33], 5.85, 12.4, ROOD, pui('', { bays: 1, h: 4.1, door: [], frame: 0x5b6066, panel: 0x5b6066 }), [laag(4, 3, R(1.35, 2.8, 0.4, { arch: 'round', surround: LIJST, panes: [2, 1] }), { stripes: LIJST, band: LIJST }), laag(4, [R(1.3, 2.6, 0.5, { arch: 'round', surround: LIJST }), R(1.3, 2.7, 0.4, { arch: 'round', surround: LIJST, balusters: LIJST }), R(1.3, 2.6, 0.5, { arch: 'round', surround: LIJST })], R(1.3, 2.6, 0.5), { stripes: LIJST, band: LIJST })], lijst({ brackets: true, h: 0.7, dormers: 1 }), { quoins: true }),
  G('vm22', [227.7, -34.09], [221.94, -30.39], 5.7, 13.4, 0x9a3a2a, pui('', { bays: 3, h: 4.1, frame: 0x6d7074 }), [laag(3.9, 1, R(3.0, 2.8, 0.4, { arch: 'segment', panes: [4, 1], surround: STEEN, balusters: STEEN }), { band: STEEN }), laag(3.6, 3, R(1.05, 2.4, 0.4, { arch: 'round', lintel: 'fan', tint: 0xa8a83c, panes: [2, 1] }), { stripes: STEEN })], top('step', 5.6, { steps: 4, win: R(1.1, 2, 0.5, { arch: 'round', lintel: 'fan', tint: 0xa8a83c }), pinnacles: true }), { trim: STEEN }),
  G('vm24', [221.94, -30.39], [216.91, -27.12], 5.66, 12.6, WIT, pui('', { bays: 2, h: 4.1, frame: 0xd8d4c8 }), [laag(3.8, 3, R(1.05, 2.4, 0.5, { surround: LIJST, lintel: 'keystone' }), { band: LIJST }), laag(3.4, 3, R(1.05, 2, 0.5, { surround: LIJST }))], lijst({ brackets: true, h: 0.7, dormers: 1 }), { mat: 'trim' }),
  G('vm26', [216.91, -27.12], [211.75, -23.53], 5.55, 12.2, WIT, pui('', { bays: 3, h: 3.9, frame: 0xc9cc3a, panel: 0x3a2a28, fasciaColor: 0xc9cc3a }), [laag(4, 3, R(1.15, 2.6, 0.5, { frame: 0x55606a, crest: LIJST }), { band: LIJST }), laag(3.9, 3, R(1.15, 2.4, 0.5, { frame: 0x55606a, arch: 'segment' }), { band: LIJST })], lijst({ brackets: true, h: 0.65, frieze: { h: 0.4, color: LIJST } }), { mat: 'trim' }),
  G('vm28', [211.58, -23.7], [206.98, -20.51], 5.49, 11, 0x5e4438, pui('RESTAURANT', { bays: 3, frame: ZWART, lit: 'pub' }), [laag(3.7, 3, R(1.05, 2.3, 0.45, { arch: 'segment', surround: KOZIJN, frame: KOZIJN, crest: 0xc9a24c, panes: [2, 1] })), laag(3.6, 3, R(1.05, 2.1, 0.5, { arch: 'segment', surround: KOZIJN, frame: KOZIJN, crest: 0xc9a24c, panes: [2, 1] }))], lijst({ brackets: true, h: 0.55, frieze: { h: 0.3, color: KOZIJN } }), { trim: KOZIJN }),
  G('vm30', [206.89, -20.17], [203.11, -17.72], 5.44, 9.1, WIT, pui('', { bays: 3, door: [1], frame: 0xeeeae0, panel: 0x20283f, fasciaColor: 0x20283f, lit: 'pub' }), [laag(3.2, 3, R(0.95, 2.1, 0.4, { frame: 0x222b45, panes: [2, 1] })), laag(2.3, 3, R(0.95, 1.05, 0.6, { frame: 0x222b45, mid: false }))], lijst({ h: 0.45 }), { mat: 'trim' }),
  G('vm32', [203.11, -17.72], [199.21, -15.25], 5.36, 7.5, 0xe6dfcb, pui('', { bays: 3, door: [2], frame: 0xb47a24, panel: 0x7c5116 }), [laag(3.4, 3, R(0.95, 2.2, 0.45, { panes: [2, 1] }))], top('spout', 3.6, { win: R(0.95, 1.3, 0.7), coping: 0xd9d1bb }), {}),
  G('vm34', [199.17, -15.12], [191.97, -9.72], 5.31, 13.2, 0x9a5c42, pui('VAN GEND & LOOS', { bays: 4, door: [0], h: 4.2, frame: 0xc9c08f, panel: 0x4a4a34, style: donkerS }), [laag(3.9, 4, R(1.25, 2.7, 0.4, { panes: [2, 2], frame: 0xe0d7a8, lintel: 'stone' }), { stripes: STEEN, band: STEEN }), laag(3.7, 4, R(1.25, 2.4, 0.5, { panes: [2, 2], frame: 0xe0d7a8, lintel: 'stone' }), { stripes: STEEN, band: STEEN })], top('step', 6.2, { steps: 8, win: R(1.9, 1.6, 0.6, { arch: 'segment', panes: [3, 1] }), coping: 0xb0745a }), { trim: STEEN, anchors: true }),
  G('vm36', [191.97, -9.72], [185.59, -6.29], 5.16, 13.2, 0xa8452f, pui('', { bays: 3, h: 4, frame: ZWART }), [laag(4.5, 3, R(1.4, 3.2, 0.4, { arch: 'round', surround: LIJST, panes: [2, 1] }), { band: STEEN, stripes: LIJST }), laag(4.2, 3, R(1.35, 2.8, 0.5, { arch: 'round', surround: LIJST, panes: [2, 1] }), { band: STEEN, stripes: LIJST })], lijst({ brackets: true, h: 0.8, dormers: 1 }), { trim: LIJST }),
  G('vm38', [185.59, -6.29], [182.14, -4.35], 5.07, 11, 0x84503e, pui('', { bays: 2, h: 3.6, door: [1], frame: LIJST, panel: 0xb5201c }), [laag(3.2, 2, R(1.25, 1.9, 0.4, { panes: [2, 1], lintel: 'rollaag' })), laag(3.2, 2, R(1.25, 1.9, 0.4, { panes: [2, 1], lintel: 'rollaag' }))], lijst({ h: 0.4, frieze: { h: 0.4, color: LIJST } })),
  // Vismarkt 40: de grote halsgevel met witte krullen en ronde schelptop
  G('vm40', [182.14, -4.35], [174.17, -0.3], 4.95, 13.0, 0x96604c, undefined, [laag(4.4, 3, R(1.35, 3, 0.4, { panes: [3, 2], lintel: 'rollaag' }), { door: { bay: 0, w: 1.25, h: 3.7, color: 0x1c2a26, surround: LIJST, fan: true } }), laag(3.9, 3, R(1.35, 2.7, 0.4, { panes: [2, 2], lintel: 'rollaag' })), laag(3.1, 3, R(1.35, 1.7, 0.6, { panes: [3, 2], lintel: 'rollaag' }))], top('dutch', 6.4, { nw: 1.65, scroll: 0.42, ornament: 'kuif', win: R(1.25, 1.4, 0.75, { panes: [2, 1] }) }), { plinthH: 0.9 }),
  G('vm42', [169.09, 6.71], [163.26, 10.02], 4.85, 12.4, WIT, pui('', { bays: 3, h: 3.8, frame: GROEN, lit: 'pub' }), [laag(3.6, 3, R(1.15, 2.3, 0.5, { surround: LIJST, panes: [2, 2] })), laag(3.1, 3, R(1.15, 1.9, 0.5, { surround: LIJST, panes: [2, 2] })), laag(2.3, 3, R(1.05, 1.1, 0.5, { surround: LIJST }))], lijst({ brackets: true }), { mat: 'trim' }),
  G('vm44', [162.79, 10.27], [158.33, 12.74], 4.77, 9.4, ROOD, pui('', { bays: 2 }), [laag(3.1, 2, R(1.2, 1.9, 0.5, { lintel: 'stone' })), laag(2.7, 2, R(1.2, 1.6, 0.5, { lintel: 'stone' }))], lijst({ dormers: 1 })),
  G('vm46', [158.11, 12.83], [154.35, 14.85], 4.72, 10.2, 0xf0ede5, undefined, [laag(3.8, 3, R(0.95, 2.6, 0.5, { crest: LIJST, frame: 0x2f3b38 }), { door: { bay: 2, w: 0.95, h: 2.7, color: 0x1c2a26 } }), laag(3.6, 3, R(0.95, 2.5, 0.4, { crest: LIJST, surround: LIJST, frame: 0x2f3b38 })), laag(2.1, 3, R(0.95, 0.95, 0.5, { crest: LIJST, mid: false, frame: 0x2f3b38 }))], lijst({ h: 0.5, brackets: true }), { mat: 'trim', plinthH: 0.3 }),
  G('vm48', [154.17, 14.94], [150, 17.01], 4.7, 11.3, 0x74777a, pui('', { bays: 3, h: 3.8, frame: 0x3c4043, classic: true, lit: 'pub' }), [laag(4, 3, R(1.0, 2.6, 0.5, { frame: 0x2f3335, surround: 0x8d9092 }), { band: 0x8d9092, pilasters: 0x7f8285 }), laag(3.5, 3, R(1.0, 2.1, 0.5, { frame: 0x2f3335, surround: 0x8d9092 }), { pilasters: 0x7f8285 })], lijst({ brackets: true, dormers: 1 }), { mat: 'trim', trim: 0x8d9092, quoins: true }),
  G('vm50', [150, 17.01], [144.64, 19.71], 4.64, 15.2, 0xb8b9b5, pui('', { bays: 2, h: 3.9, frame: 0xe2dccb }), [laag(3, 3, R(1.4, 2.2, 0.4, { mid: false, panes: [1, 1], frame: STAAL })), laag(3, 3, R(1.4, 2.2, 0.4, { mid: false, panes: [1, 1], frame: STAAL })), laag(3, 3, R(1.4, 2.2, 0.4, { mid: false, panes: [1, 1], frame: STAAL }))], { type: 'flat' }, { mat: 'trim' }),
  // voormalig bankgebouw: natuursteen, gele kozijnen, getrapte attiek
  G('vm54', [132.04, 26.18], [119.46, 32.67], 4.38, 13.4, 0xaea48f, undefined, [laag(4.8, [R(1.3, 2.8, 0.4, { frame: HOUT, mid: false }), ...Array(4).fill(R(1.6, 2.7, 0.6, { mid: false, panes: [2, 2], frame: OKER })), N], R(1, 1, 1), { door: { bay: 5, w: 1.4, h: 3, color: HOUT } }), laag(4.2, 6, R(1.35, 2.7, 0.6, { mid: false, panes: [2, 2], frame: OKER }), { pilasters: 0xbab09b, band: 0xbab09b }), laag(3.6, 6, R(1.35, 1.9, 0.5, { mid: false, panes: [2, 2], frame: OKER }), { pilasters: 0xbab09b })], { type: 'flat', h: 0.35 }, { mat: 'trim', trim: 0xbab09b, plinthH: 0.4,
    extra: (b, W, E) => { for (const [m, y, h, d] of [[1, E + 0.35, 0.8, 0.3], [2.6, E + 1.15, 0.65, 0.6]] as const) { b.box('trim', m, W - m, y, y + h, -d - 0.6, -d, 0xb4aa95); b.box('trim', m - 0.08, W - m + 0.08, y + h - 0.14, y + h, -d - 0.6, -d + 0.08, 0xc2b8a3); b.snow(m, W - m, y + h, -d - 0.6, -d + 0.06, 0.13); } } }),
  // Vismarkt 56: baksteen met gele bogen, stoep en witte deuromlijsting
  G('vm56', [118.49, 33.09], [110.15, 37.13], 4.27, 12.4, 0x8f4a36, undefined, [laag(4.6, 4, R(1.35, 3.1, 0.35, { panes: [2, 1], lintel: 'boog', tint: 0xc99a4a }), { door: { bay: 0, w: 1.2, h: 3.2, color: 0x23302a, surround: LIJST }, stripes: 0xb98a4a }), laag(4.2, 4, R(1.35, 2.7, 0.5, { panes: [2, 1], lintel: 'boog', tint: 0xc99a4a }), { stripes: 0xb98a4a }), laag(2.0, 4, R(1.2, 0.8, 0.6, { mid: false }))], lijst({ h: 0.5, brackets: true, frieze: { h: 0.4, color: LIJST } }), { plinthH: 1.0, chimneys: [0.5] }),
];
export const huizeMaas: Placed[] = [
  G('vm52', [144.64, 19.71], [132.22, 26.07], 4.53, 11.4, 0x93412f, undefined, [laag(4.4, 5, R(1.6, 3.0, 0.4, { lintel: 'fan', panes: [2, 1] }), { door: { bay: 0, w: 1.35, h: 3, color: 0x16181a, surround: STEEN, lanterns: true }, stripes: LIJST }), laag(3.9, 5, R(1.5, 2.6, 0.4, { lintel: 'fan', panes: [2, 1] }), { stripes: LIJST }), laag(3.0, 5, R(1.4, 1.8, 0.4, { panes: [2, 1], lintel: 'keystone' }), { stripes: LIJST })], lijst({ brackets: true, h: 0.7 }), { plinthH: 0.35, bulbs: true, lantern: false, letters: [{ text: 'HUIZE MAAS', u: 0.55, v: 4.55, h: 1.0, style: neon('#ff4a3a', 'sans') }] }),
];

// ---------------- Vismarkt, noordzijde (links = west) ----------------
export const vismarktNoord: Placed[] = [
  G('vm41', [90.9, -15.51], [105.65, -21.64], 4.64, 16.2, 0x9c7a55, pui('SCHUURMAN SCHOENEN', { bays: 5, h: 4.4, door: [2], frame: 0xe6e3da, style: { bg: null, fg: '#5a5650', font: 'sans' } }), [laag(3.3, 9, R(1.15, 1.6, 0.8, { mid: false, panes: [1, 1], frame: STAAL }), { band: 0x8c6c4a }), laag(3.3, 9, R(1.15, 1.6, 0.8, { mid: false, panes: [1, 1], frame: STAAL })), laag(3.3, 9, R(1.15, 1.6, 0.8, { mid: false, panes: [1, 1], frame: STAAL })), laag(2.4, 9, R(0.8, 0.95, 0.7, { mid: false, panes: [1, 1], frame: STAAL }))], lijst({ h: 0.4, dormers: 2, brackets: true }), { trim: 0x5a5046 }),
  G('vm39', [106.04, -21.94], [116.14, -26.26], 4.67, 14.6, 0xe6e5e0, pui('', { bays: 3, h: 4, frame: 0xd6d5cf }), [laag(3.5, 4, R(1.9, 2, 0.6, { mid: false, frame: STAAL })), laag(3.5, 4, R(1.9, 2, 0.6, { mid: false, frame: STAAL })), laag(3.5, 4, R(1.9, 2, 0.6, { mid: false, frame: STAAL }))], { type: 'flat' }, { mat: 'trim' }),
  G('vm35', [126.79, -30.71], [140.08, -37.83], 4.98, 13.8, 0xe9e2bf, pui('', { bays: 5, h: 4.2, frame: 0x4a4d50 }), [laag(3.9, 7, R(1.2, 2.5, 0.5, { surround: LIJST, frame: 0x4a5258 }), { band: LIJST }), laag(3.4, 7, R(1.2, 2, 0.5, { surround: LIJST, frame: 0x4a5258 }))], lijst({ brackets: true, h: 0.8 }), { mat: 'trim', quoins: true, trim: 0xd9d3a4 }),
  G('vm33', [140.08, -37.83], [147.89, -42.28], 5.06, 12.7, 0x6d463a, pui('', { bays: 3, h: 4.6, frame: 0x32363c, fasciaColor: 0xe3e0d6 }), [laag(4.2, 5, R(0.95, 2.9, 0.5, { panes: [1, 1], surround: 0xa39c8a, frame: 0xd9d3c4 }), { margin: 1.5, band: 0xa39c8a }), laag(3.9, 5, R(0.95, 2.4, 0.5, { arch: 'round', panes: [1, 1], surround: 0xa39c8a, frame: 0xd9d3c4 }), { margin: 1.5, band: 0xa39c8a })], { type: 'flat', h: 0.25 }, { trim: 0xa39c8a, extra: (b, W, E) => { for (const u of [0, W - 1]) { b.box('brick', u, u + 1, 4.8, E + 0.7, 0, 0.16, 0x6d463a); b.box('trim', u - 0.03, u + 1.03, E + 0.7, E + 0.86, -0.3, 0.2, 0xa39c8a); b.snow(u, u + 1, E + 0.86, -0.3, 0.2, 0.12); } } }),
  G('vm31', [147.89, -42.28], [153.61, -45.47], 5.14, 14.5, ORANJE, pui('', { bays: 2, h: 4 }), [laag(3.7, 3, R(1.2, 2.2, 0.5, { arch: 'round', lintel: 'rollaag', panes: [2, 2] })), laag(3.4, 3, R(1.2, 2, 0.5, { lintel: 'keystone' })), laag(3.1, 3, R(1.1, 1.7, 0.5, { lintel: 'stone' }))], lijst({ h: 0.7 }), { trim: STEEN }),
  G('vm29', [153.61, -45.47], [159.29, -48.85], 5.25, 14.4, GRIJS, pui('', { bays: 2, h: 4, frame: GROEN }), [laag(3.6, 3, R(1.15, 2.2, 0.5, { surround: LIJST })), laag(3.3, 3, R(1.15, 1.9, 0.5, { surround: LIJST })), laag(3.1, 3, R(1.15, 1.6, 0.5, { surround: LIJST }))], lijst({ brackets: true }), { mat: 'trim' }),
  G('vm27', [159.29, -48.85], [172.64, -55.99], 5.33, 15.1, DONKER, pui('', { bays: 5, h: 4.3 }), [laag(3.9, 6, R(1.35, 2.4, 0.5, { surround: STEEN, panes: [2, 2] }), { band: STEEN, pilasters: STEEN }), laag(3.5, 6, R(1.35, 2.1, 0.5, { surround: STEEN }), { pilasters: STEEN }), laag(2.9, 6, R(1.2, 1.5, 0.5, { surround: STEEN }))], lijst({ h: 0.9, brackets: true }), { trim: STEEN }),
  G('vm21', [176.23, -60.09], [185.82, -63.11], 5.54, 12.1, ZAND, pui('', { bays: 4, h: 4 }), [laag(3.2, 4, R(1.7, 1.9, 0.6, { mid: false, panes: [3, 1] })), laag(3.2, 4, R(1.7, 1.9, 0.6, { mid: false, panes: [3, 1] }))], { type: 'flat' }),
  G('vm15c', [185.82, -63.11], [191.28, -65.99], 5.59, 15.2, ROOD, pui('', { bays: 2, h: 4 }), [laag(3.7, 3, R(1.15, 2.3, 0.5, { lintel: 'keystone', panes: [2, 2] }), { band: STEEN }), laag(3.4, 3, R(1.15, 2, 0.5, { lintel: 'keystone' })), laag(3.1, 3, R(1.1, 1.7, 0.5, { lintel: 'keystone' }))], top('step', 3.4, { steps: 5 }), { trim: STEEN }),
  G('vm15b', [191.28, -65.99], [196.48, -68.85], 5.6, 14.1, CREME, pui('', { bays: 2, h: 4, frame: HOUT }), [laag(3.6, 3, R(1.1, 2.2, 0.5, { surround: LIJST, lintel: 'hood' })), laag(3.3, 3, R(1.1, 1.9, 0.5, { surround: LIJST })), laag(2.8, 3, R(1.1, 1.5, 0.5, { surround: LIJST }))], lijst({ brackets: true }), { mat: 'trim' }),
  G('vm15a', [196.48, -68.85], [201.68, -71.71], 5.7, 14.1, BRUIN, pui('', { bays: 2, h: 4 }), [laag(3.5, 2, R(1.8, 1.9, 0.6, { mid: false })), laag(3.3, 2, R(1.8, 1.9, 0.6, { mid: false })), laag(3, 2, R(1.8, 1.7, 0.6, { mid: false }))], { type: 'flat' }),
  // voormalig modehuis Gerzon: klok in een klein fronton onder een lang pannendak
  G('vm9', [202.17, -71.85], [216.46, -80.02], 5.79, 11.6, 0x8a3f2c, pui('', { bays: 7, h: 4.4, door: [3], frame: 0x3b3833 }), [laag(3.7, 7, R(1.65, 2.1, 0.7, { mid: false, panes: [2, 3], frame: KOZIJN })), laag(3.5, 7, R(1.65, 1.9, 0.7, { mid: false, panes: [2, 3], frame: KOZIJN }))], lijst({ h: 0.35 }), { trim: KOZIJN,
    extra: (b, W, E) => { const c = W / 2, t = E + 0.25; b.poly('brick', [[c - 2.4, t - 0.4], [c + 2.4, t - 0.4], [c + 2.4, t + 0.5], [c, t + 1.7], [c - 2.4, t + 0.5]], [], 0.3, 0x8a3f2c); b.band('brick', [[c - 2.4, t - 0.4], [c + 2.4, t - 0.4], [c + 2.4, t + 0.5], [c, t + 1.7], [c - 2.4, t + 0.5]], -0.3, 0.3, false, 0x8a3f2c);
      const d = Array.from({ length: 20 }, (_, i): [number, number] => [c + Math.cos(i * Math.PI / 10) * 0.55, t + 0.55 + Math.sin(i * Math.PI / 10) * 0.55]); b.poly('trim', d, [], 0.36, 0xf4edd6); b.band('trim', d, 0.3, 0.36, false, 0x2a2622);
      b.box('trim', c - 0.025, c + 0.025, t + 0.55, t + 0.95, 0.36, 0.38, 0x1a1a1a); b.box('trim', c, c + 0.28, t + 0.53, t + 0.57, 0.36, 0.38, 0x1a1a1a);
      for (const s of [-1, 1]) { b.poly('trim', s < 0 ? [[c - 2.6, t + 0.45], [c, t + 1.7], [c, t + 1.85], [c - 2.6, t + 0.6]] : [[c, t + 1.7], [c + 2.6, t + 0.45], [c + 2.6, t + 0.6], [c, t + 1.85]], [], 0.4, KOZIJN); b.poly('snow', s < 0 ? [[c - 2.6, t + 0.6], [c, t + 1.85], [c, t + 1.97], [c - 2.6, t + 0.72]] : [[c, t + 1.85], [c + 2.6, t + 0.6], [c + 2.6, t + 0.72], [c, t + 1.97]], [], 0.41); } } }),
  G('vm7', [216.46, -80.02], [220.68, -82.52], 5.89, 14.6, WIT, pui('', { bays: 2, h: 3.9, frame: GROEN }), [laag(3.6, 2, R(1.3, 2.2, 0.5, { surround: LIJST })), laag(3.3, 2, R(1.3, 2, 0.5, { surround: LIJST })), laag(3, 2, R(1.2, 1.6, 0.5, { surround: LIJST }))], lijst(), { mat: 'trim' }),
  G('vm5', [220.68, -82.52], [224.87, -84.87], 5.97, 14.4, ROOD, pui('', { bays: 2, h: 3.9 }), [laag(3.5, 2, R(1.2, 2.1, 0.5, { lintel: 'stone' })), laag(3.2, 2, R(1.2, 1.9, 0.5, { lintel: 'stone' })), laag(3, 2, R(1.2, 1.6, 0.5, { lintel: 'stone' }))], lijst()),
  G('vm3', [225.05, -84.53], [228.68, -86.35], 6.02, 14.8, DONKER, pui('', { bays: 2, h: 3.9, frame: BORDEAUX }), [laag(3.6, 2, R(1.05, 2.2, 0.5, { lintel: 'rollaag', arch: 'segment' })), laag(3.3, 2, R(1.05, 1.9, 0.5, { lintel: 'rollaag', arch: 'segment' })), laag(3, 2, R(1.05, 1.6, 0.5, { lintel: 'rollaag', arch: 'segment' }))], lijst()),
];

// ---------------- Kroegen buiten de pleinen ----------------
/** De Pintelier, Kleine Kromme Elleboog 9: het pakhuis Zonkant met de puntgevel aan het eind van het steegje. */
const pand = raam(1.9, 2.1, 0.55, { panes: [4, 2], mid: false, frame: KOZIJN, lintel: 'rollaag' });
export const pintelier: Placed[] = [
  G('pint-kop', [-49.14, -175.98], [-54.43, -173.89], 4.52, 12.4, 0x6c483c, undefined, [laag(3.9, 2, raam(1.4, 2.1, 0.7, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] })), laag(4, 2, raam(1.4, 1.9, 0.8, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] })), laag(4, 2, raam(1.2, 1.5, 0.8, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] }))], lijst({ h: 0.35 }), { anchors: true }),
  G('pint-top', [-41.56, -158.65], [-44.6, -165.6], 4.36, 12, 0x6c483c, kroeg('De Pintelier', { h: 3.4, bays: 3, door: [1], frame: 0x3b2314, fasciaColor: 0x4a3026, style: { bg: '#f1ead6', fg: '#3a1c12', font: 'gothic', border: '#3a1c12' } }), [
    laag(4.2, 2, pand), laag(3.9, 2, pand)], top('spout', 4, { win: raam(1.3, 1.9, 0.35, { mid: false, panes: [2, 1], frame: 0x4a3a2c }), coping: 0x6a4a3c }), { trim: KOZIJN, anchors: true, lantern: true, bulbs: true, litChance: 0.9,
    letters: [{ text: 'ZONKANT', u: 0.5, v: 11.75, h: 0.55, style: { bg: null, fg: '#efe6d0', font: 'sans' }, max: 2.6 }],
    blade: { text: 'BIER', style: { bg: '#5b1f1f', fg: '#f0d28a' }, at: 0.4 },
    extra: (b, W) => { // klimop langs de rechterkant
      let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) { const y = 3.6 + Math.pow(r(), 1.4) * 6.5, hw = 0.75 * (1 - (y - 3.6) / 9), u = W - 0.1 - r() * hw * 1.6, s = 0.09 + r() * 0.1, w = 0.04 + r() * 0.09; b.poly('trim', [[u - s, y], [u, y - s * 1.1], [u + s, y + s * 0.2], [u, y + s]], [], w, [0x2f4a2a, 0x3f5a30, 0x24391f][i % 3]); if (i % 9 === 0) b.poly('snow', [[u - s, y + 0.02], [u + s, y + s * 0.3], [u, y + s]], [], w + 0.01); }
    } }),
  G('pint-lang', [-44.6, -165.6], [-49.14, -175.98], 4.49, 12.6, 0x6c483c, undefined, [laag(3.9, 5, raam(1.2, 2, 0.7, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] })), laag(4.1, 5, raam(1.2, 1.9, 0.8, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] })), laag(4.1, 5, raam(1.1, 1.5, 0.8, { lintel: 'rollaag', arch: 'segment', panes: [3, 2] }))], lijst({ h: 0.35 }), { anchors: true }),
];
export const wolthoorn: Placed[] = [
  G('wolthoorn', [-43.87, -128.27], [-50.16, -126.91], 3.96, 11.4, ROOD, kroeg('Café Wolthoorn & Co', { h: 3.8, bays: 3, frame: 0x4a2a18 }), [laag(3.5, 3, R(1.15, 2.2, 0.5, { lintel: 'keystone', panes: [2, 2] })), laag(3.1, 3, R(1.15, 1.8, 0.5, { lintel: 'keystone', panes: [2, 2] }))], lijst({ h: 0.5, brackets: true }), { lantern: true, bulbs: true, blade: { text: 'CAFÉ', style: { bg: '#4a2a18', fg: '#f0d28a' }, at: 0.35 } }),
];
export const mulder: Placed[] = [
  G('mulder', [-23.04, -125.36], [-31.7, -130.27], 4.14, 8.6, DONKER, kroeg('Café Mulder', { h: 3.6, bays: 4, door: [1], frame: GROEN }), [laag(3.2, 4, R(1.1, 1.9, 0.6, { lintel: 'rollaag', arch: 'segment', panes: [2, 2] })), laag(2, 4, R(0.9, 0.9, 0.5))], lijst({ h: 0.5 }), { lantern: true, bulbs: true }),
];
/** Huis de Beurs (1904): okergeel, met de naam in blauwe letters op de afgeschuinde hoek. */
const BG = 0xc9ae63, BD = 0x8f7a42, blauwS: SignStyle = { bg: null, fg: '#1f3f66', font: 'sans' };
const beurs = (id: string, a: [number, number], b: [number, number], n: number, door: number[], o: Partial<FacadeSpec>, text = ''): Placed =>
  G(id, a, b, 4.12, 13.6, BG, kroeg('', { h: 4.3, bays: n, door, frame: 0x5a4a28, panel: 0x4a3c20, fasciaColor: BG, garland: false, awning: { color: 0xe0bd4a, stripe: 0xf5efd8, depth: 1.5 } }), [
    laag(4.9, n, R(1.3, 3.0, 0.45, { panes: [2, 1], frame: 0x4a4a3a, surround: BD })), laag(4.4, n, R(1.3, 2.7, 0.75, { panes: [2, 1], frame: 0x4a4a3a, surround: BD }), { band: 0xe4d9ae })], { type: 'flat', h: 0.22, crenel: 0xe4d9ae }, { mat: 'trim', trim: BD, lantern: true, bulbs: true, litChance: 0.9,
      letters: text ? [{ text, u: 0.5, v: 8.75, h: 0.75, style: blauwS }] : [], ...o });
export const huisDeBeurs: Placed[] = [
  beurs('beurs-o', [110.56, 54.74], [104.09, 41.45], 6, [], {}, 'CAFÉ'),
  beurs('beurs-hoek', [104.09, 41.45], [102.16, 40.77], 1, [0], { lantern: false, bulbs: false,
    letters: [{ text: 'HUIS', u: 0.5, v: 14.25, h: 0.95, style: blauwS }, { text: 'DE', u: 0.5, v: 9.62, h: 0.55, style: blauwS }, { text: 'BEURS', u: 0.5, v: 8.6, h: 0.8, style: blauwS }],
    extra: (b, W, E) => { b.box('trim', -0.05, W + 0.05, E, E + 1.35, -0.5, 0.03, BG); b.box('trim', -0.15, W + 0.15, E + 1.35, E + 1.55, -0.55, 0.12, BD); b.snow(-0.15, W + 0.15, E + 1.55, -0.55, 0.12, 0.14); } }),
  beurs('beurs-n', [102.16, 40.77], [94.0, 44.57], 4, [2], {}, 'RESTAURANT'),
  G('beurs-w', [94.0, 44.57], [79.88, 51.16], 4.08, 12.6, 0x9c5a44, pui('', { h: 4.1, bays: 5, frame: 0x57241c }), [laag(3.9, 7, R(1.2, 2.5, 0.5, { panes: [2, 2], lintel: 'keystone' }), { band: STEEN }), laag(3.6, 7, R(1.2, 2.1, 0.5, { panes: [2, 2], lintel: 'keystone' }))], lijst({ brackets: true, h: 0.6, dormers: 3 }), { trim: STEEN }),
];
/** Het Concerthuis, Poelestraat 30. */
export const poelestraat: Placed[] = [
  G('ps28', [532.64, -157.92], [536.32, -158.83], 5.54, 10.6, 0xb5ab96, kroeg('DE GRONINGER STADSKRANT', { h: 3.8, bays: 3, door: [1], frame: 0xcfc5a8, panel: 0x57564f, style: donkerS }), [laag(3.7, 2, R(1.15, 2.4, 0.5, { surround: 0xc9bfa9, frame: 0x3e4448, panes: [2, 1] })), laag(2.9, 2, R(1.15, 1.6, 0.5, { surround: 0xc9bfa9, frame: 0x3e4448, panes: [2, 1] }))], lijst({ h: 0.4 }), { mat: 'trim', trim: 0xcfc5a8, bulbs: true }),
  G('ps30', [537.44, -159.11], [545.98, -161.38], 5.36, 11.9, 0xefede6, kroeg('', { h: 3.9, bays: 5, door: [2], frame: 0x24282a, fasciaColor: 0xe6e3da, awning: { color: 0x74787b, depth: 2.2 } }), [laag(4.4, 4, R(1.35, 2.9, 0.9, { panes: [3, 3], frame: 0x2a2f33, awning: [0xa33a30, 0xf2eee2] })), laag(2.5, 4, R(1.35, 1.3, 0.6, { panes: [3, 1], mid: false, frame: 0x2a2f33 }))], lijst({ h: 0.6, frieze: { h: 0.5, color: 0xe9dfbc } }), { mat: 'trim', trim: 0xe9dfbc, bulbs: true, lantern: true, letters: [{ text: 'CONCERTHUIS', u: 0.5, v: 11.53, h: 0.5, style: { bg: null, fg: '#6a5a34' } }, { text: 'CONCERTHUIS', u: 0.5, v: 4.45, h: 0.75, style: { bg: null, fg: '#30363a', font: 'sans' } }] }),
  G('ps32', [546.16, -161.39], [553.44, -163.11], 5.1, 14, 0x5f4238, kroeg('', { h: 4, bays: 3, frame: 0x3a2018, awning: { color: 0xb02a1c, depth: 1.8 } }), [laag(3.8, 4, R(1.15, 2.6, 0.5, { arch: 'segment', lintel: 'keystone', panes: [2, 1] }), { band: LIJST }), laag(3.6, 4, R(1.15, 2.3, 0.5, { arch: 'segment', lintel: 'keystone', panes: [2, 1] }), { band: LIJST })], lijst({ h: 0.7, brackets: true, dormers: 2 }), { bulbs: true }),
];
