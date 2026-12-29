// Mediacentrale (A.H. van Rood, 1931-1932): de oude elektriciteitscentrale, met het witte kantoorblok dat in 2005 in de ketelhal is geschoven.
// Omtrek uit de BAG, indeling van de luchtfoto, hoogtes en gevels naar foto's (zie README). De noordwestkant staat op geen foto.
import { Kit, rng, type Opening, type P2 } from '../centrum/kit';
import { tube } from '../centrum/parts';
import type { Landmark } from '../centrum/types';
import { blok, ccw, dak, letters, muur, pui, raam, type XZ } from './hulp';

const O: XZ = [1841.75, 1375.81], U: XZ = [0.7982, 0.6024], G = 1.66, ROOD = 0xb25d3e, DONKER = 0x9c4e36, WIT = 0xd9dcd9, LOOD = 0x565d62, STAAL = 0x6b7579;
const wereld = (x: number, z: number): XZ => [O[0] + x * U[0] - z * U[1], O[1] + x * U[1] + z * U[0]];
const vak = (x0: number, x1: number, z0: number, z1: number, h: number) => ({ outer: ccw([wereld(x0, z0), wereld(x1, z0), wereld(x1, z1), wereld(x0, z1)]), y0: G - 1.5, y1: G + h });
const HAL = 25.4, ANNEX = 14.5, WEST = 13.6, KANTOOR = 10, VLEUGEL = 10.2, TOP = 30.4, ONDER = 13.4;
const rand = (k: Kit, len: number, y: number, uit = 0.35) => k.box('plain', len / 2, y - 0.12, uit / 2 - 0.1, len + 2 * uit, 0.36, uit + 0.2, LOOD, 0.12);
const pijp = (k: Kit, x: number, y0: number, y1: number) => k.box('metal', x, y0, 0.08, 0.14, y1 - y0, 0.14, 0x9aa1a4);
export const mediacentrale: Landmark = {
  id: 'mediacentrale', name: 'Mediacentrale', replaces: ['0014100010911611'], position: [O[0], G, O[1]], rotationY: 0,
  colliders: [vak(-6.1, 76, 0, 11.2, VLEUGEL), vak(-11.3, 76.3, 11.2, 35, HAL), vak(-10.9, 76.4, 35, 41.9, ANNEX), vak(-10.9, 23.9, 41.9, 52.2, WEST), vak(23.9, 39.3, 41.9, 56.9, 4.8), vak(39.3, 56.4, 41.9, 56, KANTOOR), vak(56.4, 61.8, 41.9, 46, 9)],
  build({ quality }) {
    const k = new Kit(quality), r = rng(1931);
    k.at(0, 0, 0, Math.atan2(-U[1], U[0]), () => {
      const steen = (len: number, y1: number, o: Opening[], y0 = -0.8, c = ROOD) => muur(k, 'brick', len, y0, y1, o, c);
      const strook = (van: number, n: number, y0: number, y1: number): Opening[] => Array.from({ length: n }, (_, i) => raam(r, van + i * 3.05, y0, van + i * 3.05 + 2.15, y1, { bars: [3, 4], barColor: STAAL, barW: 0.05 }));
      // Ketelhal, met hoge stalen ramen boven de aanbouwen langs.
      blok(k, -11.3, 76.3, 11.2, 35, (len, kant) => {
        if (kant === 'x+') return;
        if (kant === 'x-') { // naar het plein: gok, met drie hoge vensters
          steen(len, HAL, [4.4, 10.4, 16.4].map((x) => raam(r, x, 3, x + 3.2, 16, { bars: [3, 8], barColor: STAAL, barW: 0.06 }))); k.box('plain', len / 2, 17.4, 0.05, 17, 0.4, 0.12, 0xcfcabd);
        } else {
          steen(len, HAL, strook(kant === 'z+' ? 15 : 10.5, 20, 16.3, 20.9)); for (let i = 1; i < 6; i++) pijp(k, (len * i) / 6 + 1.4, kant === 'z+' ? ANNEX : VLEUGEL, HAL);
          for (let i = 0; i < 20; i++) k.box('plain', (kant === 'z+' ? 15 : 10.5) + i * 3.05 + 1.07, 16.1, 0.06, 2.35, 0.16, 0.16, 0xa9a396, 0.03);
        }
        rand(k, len, HAL, 0.7);
      });
      dak(k, -11.3, 76.3, 11.2, 35, HAL - 0.05);
      for (const [x0, x1] of [[-4, 23], [31, 47]]) { k.box('metal', (x0 + x1) / 2, HAL - 0.1, 25, x1 - x0, 1.9, 4, 0xaeb5b6, 0.14); } // lichtkappen
      // Kopse kant: twee gehavende bakstenen flanken met de glazen onderbouw en het witte blok ertussen.
      k.at(76.3, 0, 35, Math.PI / 2, () => {
        k.wall('brick', [[0, -0.8], [2.2, -0.8], [2.2, HAL], [0, HAL]], [], DONKER); k.box('plain', 1.1, 13.2, 0.02, 2.1, 1.5, 0.06, 0xd9d3c6); k.box('plain', 1.2, 7, 0.02, 1.5, 2.6, 0.08, 0x8d6d58);
        k.wall('brick', [[19.6, -0.8], [23.8, -0.8], [23.8, HAL], [19.6, HAL]], [], DONKER); k.box('plain', 11, HAL - 0.12, 0.05, 24.6, 0.3, 0.5, LOOD, 0.1);
        for (let f = 0; f < 4; f++) { pui(k, r, 2.2, 19.6, f * 3.35 + 0.15, f * 3.35 + 2.75, -0.35, 1.35, 0x55606a); k.box('plain', 10.9, f * 3.35 + 2.75, -0.1, 17.4, 0.75, 0.6, 0xdde0dd, 0.04); }
        for (const x of [2.2, 19.6]) k.at(x, 0, -0.2, x < 5 ? Math.PI / 2 : -Math.PI / 2, () => k.quad('brick', [-0.25, 0, 0], [0.25, 0, 0], [0.25, HAL, 0], [-0.25, HAL, 0], DONKER));
      });
      // Het witte blok: verticale ribben met smalle ramen, de ribben steken boven de dakrand uit.
      const T: [number, number, number, number] = [48.5, 77.4, 15.2, 33];
      blok(k, ...T, (len, kant) => {
        if (kant !== 'x+' && kant !== 'x-') { k.quad('plain', [0, HAL - 1, 0], [len, HAL - 1, 0], [len, TOP, 0], [0, TOP, 0], WIT); for (let i = 1; i < 7; i++) k.box('plain', (len * i) / 7, HAL - 0.2, 0.01, 0.05, TOP - HAL + 0.2, 0.03, 0xb7bcb9); return; }
        const y0 = kant === 'x+' ? ONDER : HAL - 1, n = 12, w = len / n; k.quad('plain', [0, y0, 0], [len, y0, 0], [len, TOP, 0], [0, TOP, 0], 0xb9bebc);
        for (let i = 0; i <= n; i++) k.box('plain', Math.min(len - 0.3, Math.max(0.3, i * w)), y0 - 0.25, 0.3, 0.62, TOP - y0 + 0.75, 0.75, WIT, 0.06);
        for (let f = 0; f < 4; f++) { const y = ONDER + 0.95 + f * 4.15; if (y < y0) continue; for (let i = 0; i < n; i++) k.quad(r() < 0.35 ? 'window-lit' : 'glass', [i * w + 0.36, y, 0.06], [(i + 1) * w - 0.36, y, 0.06], [(i + 1) * w - 0.36, y + 2.7, 0.06], [i * w + 0.36, y + 2.7, 0.06]); if (f) k.box('plain', len / 2, y - 0.55, 0.05, len, 0.14, 0.2, WIT); }
      });
      k.at(77.4, 0, 33, 0, () => { k.quad('plain', [-1.2, ONDER, 0], [0, ONDER, 0], [0, HAL, 0], [-1.2, HAL, 0], WIT); k.quad('plain', [0, ONDER, -17.8], [-1.2, ONDER, -17.8], [-1.2, HAL, -17.8], [0, HAL, -17.8], WIT); k.cap('plain', [[-1.3, 0], [0, 0], [0, -17.8], [-1.3, -17.8]], ONDER, 0x9da3a1, true); });
      dak(k, ...T, TOP - 0.15); k.box('metal', 64, TOP - 0.2, 24, 9, 2.1, 6, 0xa9b0b1, 0.14);
      // Aanbouw aan de zuidwestkant met smalle dubbele ramen, en de glimmende luchtpijpen op de kop.
      k.at(25, 0, 41.9, 0, () => { const o: Opening[] = []; for (let i = 0; i < 5; i++) for (const y of [1.6, 7.6]) { const x = 34.5 + i * 3.35; o.push(raam(r, x, y, x + 1.15, y + 4.4, { bars: [1, 3], barColor: 0xe6e6e0 })); } for (let i = 0; i < 4; i++) o.push(raam(r, 19 + i * 3, 11.4, 20.2 + i * 3, 12.8, { bars: [1, 1], barColor: 0xe6e6e0 })); steen(51.4, ANNEX, o); rand(k, 51.4, ANNEX); pijp(k, 50, 0, ANNEX); });
      k.at(76.4, 0, 41.9, Math.PI / 2, () => {
        steen(7.0, ANNEX, [raam(r, 1.6, 7, 2.9, 11.2, { bars: [2, 4], barColor: 0xe6e6e0 }), raam(r, 4.6, 7, 5.9, 11.2, { bars: [2, 4], barColor: 0xe6e6e0 })]); rand(k, 7, ANNEX); k.box('plain', 6, 0, 0.04, 1.1, 2.5, 0.08, 0xb9bfc0);
        for (const x of [3.2, 4.2]) { k.lathe('metal', x, 0.55, [[0.55, 2.6], [0.55, 3.0], [0.38, 3.6], [0.38, 13.9]], 10, 0xc3cacc); tube(k, 'metal', [[x, 13.9, 0.55], [x, 14.9, 0.2], [x, 15.1, -1.2]], 0.38, 0xc3cacc); }
      });
      dak(k, -10.9, 76.4, 35, 41.9, ANNEX);
      // Westelijke zaal: drie grote puien tussen bakstenen dammen, een rij kleine vierkante ramen onder de goot.
      k.at(-10.9, 0, 52.2, 0, () => {
        const o: Opening[] = []; for (let i = 0; i < 12; i++) o.push(raam(r, 1.6 + i * 2.75, 10.9, 2.7 + i * 2.75, 12.2, { bars: [1, 1], barColor: 0xd9d9d2 }));
        for (let i = 0; i < 3; i++) o.push(raam(r, 2.7 + i * 11.1, 0.2, 10.5 + i * 11.1, 9, { depth: 0.6, bars: [5, 5], barColor: 0x4d5a5a, fill: i === 1 ? 'glass' : 'window-lit' }));
        steen(34.8, WEST, o); rand(k, 34.8, WEST); for (let i = 0; i < 3; i++) { k.box('plain', 6.6 + i * 11.1, 8.0, 0.02, 8, 1.1, 0.3, 0xa4a69e); for (const s of [2.2, 11]) k.box('plain', s + i * 11.1, 6.8, 0.1, 0.7, 2.4, 0.3, 0xb4aa98, 0.04); }
      });
      k.at(-10.9, 0, 35, -Math.PI / 2, () => { steen(17.2, WEST, [3, 8.5].map((x) => raam(r, x, 1.2, x + 3.2, 8.6, { bars: [3, 5], barColor: 0x4d5a5a }))); rand(k, 17.2, WEST); });
      k.at(23.9, 0, 52.2, Math.PI / 2, () => { steen(10.3, WEST, []); rand(k, 10.3, WEST); }); dak(k, -10.9, 23.9, 35, 52.2, WEST);
      blok(k, -0.5, 25, 37.5, 45.5, (len) => { k.quad('brick', [0, WEST - 0.2, 0], [len, WEST - 0.2, 0], [len, 15.1, 0], [0, 15.1, 0], ROOD); for (let i = 0; i < 6; i++) k.box('plain', len / 2, 15.1 + i * 0.33, -0.05, len, 0.2, 0.14, i % 2 ? 0x8b7a55 : 0x6f6143); k.box('plain', len / 2, 17.1, -0.1, len + 0.7, 0.3, 1, LOOD, 0.1); }); dak(k, -0.5, 25, 37.5, 45.5, 17.35);
      // Garage met groen zink, het kantoortje en het trappenhuis.
      k.at(23.9, 0, 56.9, 0, () => { pui(k, r, 0.8, 14.6, 0.1, 3.5, -0.1, 1.15, 0x47605c); for (const y of [1.2, 2.3]) k.box('metal', 7.7, y, 0, 13.8, 0.12, 0.12, 0x47605c); k.box('metal', 7.7, 3.5, 0.05, 15.4, 1.3, 0.5, 0x6f958c, 0.14); for (const x of [0.35, 15.05]) k.box('metal', x, -0.6, 0, 0.7, 4.2, 0.4, 0x6f958c); });
      k.box('metal', 31.6, -0.6, 49.3, 15.4, 5.2, 14.8, 0x6f958c, 0.16);
      blok(k, 39.3, 56.4, 41.9, 56, (len, kant) => {
        if (kant === 'z-') return; const o: Opening[] = [], n = Math.round(len / 2.75);
        for (let i = 0; i < n; i++) { const x = (i + 0.5) * len / n; for (const y of [3.9, 7.1]) if (kant !== 'x-' || y > 5) o.push(raam(r, x - 0.95, y, x + 0.95, y + 1.7, { bars: [2, 1], barColor: 0xb8c2c4 })); if (i % 2 === 0) o.push(raam(r, x - 0.4, 1.6, x + 0.4, 2.3, { bars: [1, 1] })); else if (kant === 'z+') o.push(raam(r, x - 0.8, 0.1, x + 0.8, 2.5, { barColor: 0xb8c2c4 })); }
        steen(len, KANTOOR, o); rand(k, len, KANTOOR); k.box('plain', len / 2, 6.95, 0.04, len, 0.1, 0.1, 0x8f8a7e);
      }); dak(k, 39.3, 56.4, 41.9, 56, KANTOOR);
      blok(k, 56.4, 61.8, 41.5, 46, (len, kant) => { if (kant === 'z-') return; steen(len, 9.4, kant === 'z+' ? [1.2, 3.4].map((x) => raam(r, x, 4.2, x + 0.8, 8.4, { bars: [1, 5] })) : []); rand(k, len, 9.4); }); dak(k, 56.4, 61.8, 41.5, 46, 9.4);
      k.box('plain', 60, 3.1, 46.7, 7, 0.22, 1.6, 0x8b9391, 0.12);
      // Glazen vleugel aan de waterkant: glas afgewisseld met witte panelen, bovenste laag met smallere ruiten.
      blok(k, -6.1, 76, 0, 11.2, (len, kant) => {
        if (kant === 'z+') return; k.quad('plain', [0, 0, -0.3], [len, 0, -0.3], [len, VLEUGEL, -0.3], [0, VLEUGEL, -0.3], 0x3a4246); k.box('plain', len / 2, -0.9, -0.1, len, 1, 0.3, 0x9a9e9b);
        pui(k, r, 0, len, 0.1, 3.2, 0, 1.3, 0x7d878a, 0.12, WIT); pui(k, r, 0, len, 3.45, 6.4, 0, 1.3, 0x7d878a, 0.3, WIT); pui(k, r, 0, len, 6.7, 9.8, 0, 1.3, 0x7d878a, 0.45, WIT);
        for (const [y, h] of [[3.2, 0.25], [6.4, 0.3], [9.8, 0.4]]) k.box('plain', len / 2, y, 0.05, len + 0.15, h, 0.24, WIT, y > 9 ? 0.12 : 0.02);
      }); dak(k, -6.1, 76, 0, 11.2, VLEUGEL); k.box('metal', 40, VLEUGEL - 0.1, 7, 22, 1.8, 3, 0xaeb4b4, 0.12); k.box('metal', 70, VLEUGEL - 0.1, 6, 8, 1, 5, 0x5c6f7d, 0.12);
    });
    const g = k.finish('mediacentrale'), ry = Math.atan2(-U[1], U[0]);
    for (const s of [1, -1]) { // naam op beide lange kanten van het witte blok
      const m = letters('MEDIACENTRALE', 27.6, 3.5, '#24282b', '#d9dcd9'), [x, z] = wereld(62.95, s > 0 ? 33.06 : 15.14); m.position.set(x - O[0], TOP - 2.35, z - O[1]); m.rotation.y = ry + (s > 0 ? 0 : Math.PI); m.name = 'mediacentrale-naam'; g.add(m);
    }
    return g;
  },
};
