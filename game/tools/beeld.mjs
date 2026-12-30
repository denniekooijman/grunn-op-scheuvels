// Takes pictures of the built game from fixed viewpoints, to compare the look before and after a change.
// Usage: node tools/beeld.mjs folder [--q high] [--t schemer] [--only a,b] [--size 1280x720] [--dist dist] [--port 4210]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import fs from 'node:fs';

const arg = (n, d) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
const out = process.argv[2], q = arg('q', 'high'), only = arg('only', '')?.split(',').filter(Boolean), [w, h] = arg('size', '1280x720').split('x').map(Number), port = Number(arg('port', 4210));
/** Free camera: from, to, angle of view; or a place for the player: at, looking to. */
const views = {
  start: { start: 'hoge-der-a' }, 'start-ui': { start: 'hoge-der-a', ui: true },
  'hoge-der-a': { at: [-207, 18], to: [-213, -45] }, noorderhaven: { at: [-300, -300], to: [-240, -345] }, schuitendiep: { at: [660, -240], to: [700, -150] },
  museum: { at: [150, 566], to: [255, 525] }, station: { at: [128, 624], to: [123, 670] }, aakerk: { at: [-56, 80], to: [0, 63] }, vismarkt: { at: [150, -15], to: [65, 36] },
  pintelier: { at: [-33, -171], to: [-45, -163] }, academie: { at: [20, -215], to: [50, -255] }, martinitoren: { at: [318, -205], to: [384, -265] }, gezusters: { at: [362, -178], to: [380, -143] }, forum: { at: [440, -215], to: [520, -225] },
  // Ordinary places, the ones people pass all the time.
  diep: { at: [-203, 90], to: [-207, 18] }, 'diep-schuin': { at: [-207, 40], to: [-250, 0] }, lopende: { at: [-60, -430], to: [60, -470] }, zuiderdiep: { at: [400, 520], to: [330, 545] }, folkinge: { at: [126, 79], to: [150, 134] }, heres: { at: [320, -23], to: [350, 43] }, boteringe: { at: [100, -323], to: [140, -253] }, visser: { at: [-215, -240], to: [-150, -276] },
  euroborg: { at: [1845, 1285], to: [1935, 1225] }, 'euroborg-omloop': { cam: [1950, 9.6, 1253], see: [1985, 7, 1180], fov: 65 }, 'euroborg-plein': { cam: [1935, 9.2, 1306], see: [1985, 13.5, 1275], fov: 60 }, 'euroborg-water': { away: true, cam: [1818, 3, 1268], see: [1885, 16, 1282], fov: 68 }, 'euroborg-trappen': { cam: [1868, 3.2, 1290], see: [1884, 5, 1262], fov: 65 }, 'euroborg-noord': { away: true, cam: [2110, 95, 990], see: [1965, 10, 1190], fov: 50 }, 'euroborg-driehoek': { away: true, cam: [1930, 6, 1000], see: [1968, 9, 1035], fov: 65 }, 'euroborg-veld': { cam: [2030, 17, 1236], see: [1955, 2, 1150], fov: 65 }, 'euroborg-binnen': { cam: [1926, 17.4, 1240], see: [1990, 7.5, 1150], fov: 62 }, 'euroborg-letters': { cam: [1950, 9.4, 1190], see: [2016, 6, 1178], fov: 60 }, 'brug-ringweg': { away: true, cam: [1436, 2.4, 812], see: [1420, 2.4, 787], fov: 65 }, 'brug-ringweg-ijs': { at: [1448, 830], to: [1424, 790] }, 'brug-verlengde': { away: true, cam: [1478, 3.8, 992], see: [1492, 2.7, 988], fov: 65 }, 'brug-nanningapad': { away: true, cam: [1583, 1.9, 1125], see: [1592, 2.6, 1114], fov: 70 }, 'brug-voet': { away: true, cam: [1662, 2.3, 1108], see: [1645, 3, 1097], fov: 70 }, 'brug-voet-dek': { cam: [1660.5, 3.6, 1082], see: [1645, 3.4, 1100], fov: 60 }, 'brug-voet-onder': { away: true, cam: [1650, 1.7, 1106], see: [1641, 2.8, 1096], fov: 75 }, 'euroborg-lucht': { cam: [1790, 120, 1400], see: [1965, 5, 1190], fov: 50 }, 'winschoterdiep': { at: [1370, 700], to: [1420, 800] }, griffebrug: { at: [1065, 205], to: [1118, 232] },
  sportcentrum: { away: true, cam: [1992, 5, 1604], see: [2030, 7, 1560], fov: 60 }, 'sportcentrum-noord': { away: true, cam: [1990, 6, 1492], see: [2030, 7, 1540], fov: 60 }, 'sportcentrum-lucht': { away: true, cam: [1960, 60, 1470], see: [2045, 5, 1555], fov: 50 }, 'sportcentrum-ijs': { away: true, cam: [2085, 3, 1420], see: [2050, 8, 1530], fov: 60 },
  // Along the Oude Winschoterdiep.
  'media-ijs': { away: true, cam: [1850, 5, 1325], see: [1868, 12, 1395], fov: 65 }, 'media-kop': { away: true, cam: [1950, 4, 1425], see: [1893, 13, 1432], fov: 65 }, 'media-zuid': { away: true, cam: [1800, 4, 1470], see: [1850, 11, 1420], fov: 65 }, 'alfa-college': { away: true, cam: [1812, 4, 1122], see: [1862, 13, 1096], fov: 62 }, 'winschoterdiep-50': { away: true, cam: [1560, 6, 905], see: [1600, 9, 865], fov: 65 },
  eelkemastraat: { away: true, cam: [1716, 2.6, 1150], see: [1709, 10, 1110], fov: 65 }, boumabrug: { away: true, cam: [1728, 2.4, 1160], see: [1748, 2.5, 1178], fov: 62 }, 'boumabrug-ijs': { at: [1720, 1148], to: [1745, 1180] },
  // Around the station Groningen Europapark.
  'ep-station': { away: true, cam: [1604, 0.4, 1325], see: [1588, 1.4, 1345], fov: 72 }, 'ep-plein': { away: true, cam: [1627, 3.8, 1302], see: [1590, 2.5, 1342], fov: 70 }, 'ep-zuid': { away: true, cam: [1559, 0.4, 1386], see: [1575, 1.5, 1361], fov: 72 }, 'ep-perron': { away: true, cam: [1546.7, 5.2, 1329.5], see: [1590, 5, 1362], fov: 68 }, 'ep-onder': { away: true, cam: [1583.5, 0, 1350.7], see: [1566, 0, 1373], fov: 75 }, 'ep-lucht': { away: true, cam: [1700, 60, 1290], see: [1560, 0, 1350], fov: 60 },
  menzis: { away: true, cam: [1690, 4, 925], see: [1738, 24, 862], fov: 70 }, 'menzis-oost': { away: true, cam: [1830, 5, 905], see: [1738, 26, 862], fov: 62 }, europatoren: { away: true, cam: [1570, 5, 680], see: [1614, 24, 611], fov: 65 }, elmpt: { away: true, cam: [1835, 5, 850], see: [1879, 14, 800], fov: 65 }, 'europapark-lucht': { away: true, cam: [1640, 90, 1050], see: [1800, 5, 820], fov: 65 },
  // Eemskanaal, Sontweg and Sontbrug.
  'sontbrug-ijs': { away: true, cam: [2275, 2.4, -375], see: [2318, 5, -335], fov: 68 }, 'sontbrug-onder': { away: true, cam: [2290, 2.3, -315], see: [2322, 4, -345], fov: 75 }, 'sontbrug-dek': { away: true, cam: [2215, 7, -290], see: [2320, 6.5, -336], fov: 65 }, 'sontbrug-aanbrug': { away: true, cam: [2150, 2.6, -330], see: [2200, 4, -285], fov: 70 }, 'sontbrug-begin': { away: true, cam: [1995, 4, -160], see: [2060, 2.5, -210], fov: 70 }, 'sontbrug-oost': { away: true, cam: [2392, 7.2, -372], see: [2340, 5.8, -347], fov: 70 }, 'sontbrug-lucht': { away: true, cam: [2230, 60, -430], see: [2260, 0, -300], fov: 60 },
  berlagebrug: { away: true, cam: [1800, 2.4, -360], see: [1868, 4, -372], fov: 65 }, oosterhavenbrug: { away: true, cam: [1130, 2.4, -10], see: [1183, 5, -21], fov: 65 }, 'oosterhavenbrug-kade': { away: true, cam: [1183, 3.2, 22], see: [1183, 6, -18], fov: 72 }, 'oosterhavenbrug-lucht': { away: true, cam: [1125, 38, 20], see: [1183, 3, -20], fov: 60 }, 'oosterhavenbrug-dek': { away: true, cam: [1158, 7, -52], see: [1190, 6.5, -10], fov: 70 }, 'berlagebrug-kade': { away: true, cam: [1833, 3, -372], see: [1862, 6, -374], fov: 72 }, 'berlagebrug-dek': { away: true, cam: [1849, 7, -412], see: [1866, 7, -372], fov: 68 }, 'berlagebrug-lucht': { away: true, cam: [1815, 38, -340], see: [1866, 3, -374], fov: 60 }, 'duo-tuin': { away: true, cam: [1226, 7.5, 1262], see: [1165, 30, 1225], fov: 78 }, 'duo-noord': { away: true, cam: [1150, 7, 1120], see: [1150, 30, 1200], fov: 80 }, 'duo-lucht': { away: true, cam: [1310, 95, 1330], see: [1175, 25, 1220], fov: 62 }, 'duo-paviljoen': { away: true, cam: [1225, 7, 1215], see: [1250, 9, 1192], fov: 72 }, eemskanaal: { away: true, cam: [1600, 2.4, -260], see: [1800, 6, -350], fov: 70 }, sontweg: { away: true, cam: [1560, 5, -40], see: [1660, 5, -70], fov: 70 }, 'sontweg-lucht': { away: true, cam: [1500, 110, 90], see: [1850, 0, -220], fov: 60 },
  // Theatres and concert halls.
  oosterpoort: { away: true, cam: [881.4, 5.6, 276.9], see: [895.3, 10, 291.4], fov: 78 }, 'oosterpoort-links': { away: true, cam: [879.8, 5.6, 286.8], see: [904.7, 10, 282.4], fov: 65 }, 'oosterpoort-rechts': { away: true, cam: [853.9, 5.6, 307.5], see: [888.8, 10, 297.6], fov: 65 }, 'oosterpoort-letters': { away: true, cam: [916.8, 5.6, 263.2], see: [893.9, 13, 291.4], fov: 68 }, 'oosterpoort-ijs': { away: true, cam: [863.9, 2.4, 268.8], see: [891.7, 11, 294.9], fov: 62 }, 'oosterpoort-lucht': { away: true, cam: [842.1, 60, 266.2], see: [911.8, 3, 310.2], fov: 58 },
  'schouwburg': { away: true, cam: [595.6, 3.8, -403], see: [611, 12.5, -416], fov: 68 }, 'schouwburg-hoek': { away: true, cam: [608.7, 3.8, -391.9], see: [618.2, 10.5, -415.9], fov: 72 }, 'schouwburg-links': { away: true, cam: [588.6, 3.8, -419.4], see: [609.9, 11, -417.7], fov: 70 }, 'schouwburg-ijs': { away: true, cam: [593.3, 2.6, -380.7], see: [611.0, 10, -416.0], fov: 55 }, 'schouwburg-lucht': { away: true, cam: [596.4, 45, -364.9], see: [629.5, 6, -427.9], fov: 50 }, 'schouwburg-deur': { away: true, cam: [605.1, 3.8, -408.6], see: [611, 7.5, -416], fov: 70 },
  // Around the Oosterhaven.
  oosterkade: { away: true, cam: [935, 3.2, 78], see: [932, 10, 36], fov: 60 }, trompkade: { away: true, cam: [1010, 6.5, 171], see: [997, 9.5, 192], fov: 58 }, albino: { away: true, cam: [1078, 3.4, 150], see: [1102, 11, 172], fov: 60 }, graansilo: { away: true, cam: [1042, 3.4, 246], see: [1062, 11, 221], fov: 60 },
  'oosterhaven-1': { away: true, cam: [1090, 3.2, 42], see: [1109, 7.5, 72], fov: 62 }, 'oosterhaven-7': { away: true, cam: [1138, 3.2, 27], see: [1157, 8, 45], fov: 62 }, 'griffebrug-ijs': { away: true, cam: [1104, 2.6, 212], see: [1119, 3.6, 222], fov: 55 }, 'graansilo-terras': { away: true, cam: [1036, 3.4, 205], see: [1060, 11.5, 220], fov: 58 }, 'griffebrug-dek': { away: true, cam: [1140, 5, 205], see: [1118, 4, 232], fov: 62 }, julsinghabrug: { at: [1277, 492], to: [1288, 513] }, 'julsinghabrug-zij': { away: true, cam: [1296, 3.4, 528], see: [1287, 5, 512], fov: 62 },
  ijs: { away: true, cam: [-205, 1.5, 70], see: [-206, 0.5, 64], fov: 50 }, dak: { cam: [-150, 46, 110], see: [40, 10, -40], fov: 55 }, held: { at: [-207, 18], to: [-213, -45], front: true }, gevel: { cam: [-206, 3.2, 40], see: [-225, 6, 32], fov: 50 },
};
const executablePath = process.env.CHROMIUM ?? ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find((f) => fs.existsSync(f));
const server = await preview({ preview: { port, strictPort: true }, build: { outDir: arg('dist', 'dist') } });
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.log('FOUT', String(e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|software/i.test(m.text())) console.log(m.type(), m.text().slice(0, 1500)); });
fs.mkdirSync(out, { recursive: true }); const t0 = Date.now();
await page.goto(`http://localhost:${port}/?stil&kwaliteit=${q}`); await page.waitForFunction(() => window.spel?.player, null, { timeout: 180000 });
console.log(`geladen ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const info = {};
for (const t of arg('t', 'schemer').split(',')) {
  await page.evaluate((t) => spel.look.setTime?.(t, 0), t);
  for (const [name, v] of Object.entries(views)) {
    if (only.length ? !only.includes(name) : name === 'start-ui') continue;
    const s = Date.now();
    const r = await page.evaluate(async (v) => {
      const { player: p, follow: f, frame, draw, camera: c, renderer, ui, spots } = spel, step = (n) => { for (let i = 0; i < n; i++) frame(1 / 30); };
      const V = c.position.constructor; const root = document.querySelector('#ui') ?? document.body; root.style.visibility = v.ui ? '' : 'hidden'; document.querySelector('canvas').style.visibility = 'visible';
      if (v.start) { ui.put(spots.find((s) => s.id === v.start)); const old = ui.view; ui.view = 'start'; step(20); if (!v.ui) queueMicrotask(() => { ui.view = old; }); }
      else {
        const [x, z] = v.at ?? [v.cam[0], v.cam[2] + (v.away ? 14 : 0)], [tx, tz] = v.to ?? [v.see[0], v.see[2]], a = Math.atan2(x - tx, z - tz);
        if (spel.collision.inWater(x, z)) p.placeOnIce(x, z, a); else p.place(x, z, a);
        f.snap(p); for (let i = 0; i < 40; i++) f.update(1 / 30, p, spel.input); step(45);
        if (v.cam) { c.position.set(...v.cam); c.fov = v.fov; c.lookAt(new V(...v.see)); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
        if (v.front) { const s = p.pos; c.position.set(s.x - Math.sin(a - 0.5) * 2.6, s.y + 1.5, s.z - Math.cos(a - 0.5) * 2.6); c.fov = 42; c.lookAt(s.x, s.y + 1.05, s.z); c.updateProjectionMatrix(); }
      }
      renderer.info.autoReset = false; renderer.info.reset(); draw(1 / 60); const n = renderer.info.render, g = renderer.info.memory;
      const res = { calls: n.calls, tri: n.triangles, tex: g.textures, geo: g.geometries, prog: renderer.info.programs.length }; res.url = v.ui ? null : renderer.domElement.toDataURL('image/jpeg', 0.92); return res;
    }, v);
    const file = `${out}/${name}${t === 'schemer' ? '' : '-' + t}${q === 'high' ? '' : '-' + q}.jpg`;
    if (r.url) fs.writeFileSync(file, Buffer.from(r.url.split(',')[1], 'base64')); else await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
    delete r.url; info[file.split('/').pop()] = r; console.log(name, t, JSON.stringify(r), `${((Date.now() - s) / 1000).toFixed(1)} s`);
  }
}
fs.writeFileSync(`${out}/info-${q}-${port}.json`, JSON.stringify(info, null, 1));
await browser.close(); await server.close();
