// Plays the built game in a headless browser, step by step, and checks the basics.
// Usage: npm run build && npm test [-- --foto folder]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import fs from 'node:fs';

const shots = process.argv.includes('--foto') ? process.argv[process.argv.indexOf('--foto') + 1] : null;
const executablePath = process.env.CHROMIUM ?? ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find((f) => fs.existsSync(f));
const server = await preview({ preview: { port: 4199 } });
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:4199/?stil&kwaliteit=low');
await page.waitForFunction(() => window.spel?.player, null, { timeout: 120000 });

let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'goed' : 'FOUT'}  ${name}${info ? '  ' + info : ''}`); };
const run = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => {
  if (!shots) return;
  await run(() => { const { player: p, follow: f, frame, draw } = spel; f.snap(p); for (let i = 0; i < 40; i++) f.update(1 / 30, p, spel.input); frame(1 / 60); draw(1 / 60); });
  fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${name}.png` });
};
await run(() => {
  // A spot below the bridge with room around it: the middle, or beside a pier.
  window.middle = (d) => {
    const { a, u, t0, t1 } = d.slope, c = spel.collision, mid = (t0 + t1) / 2; let first = null;
    for (let r = 0; r < (t1 - t0) / 2; r += 0.5) for (const s of [1, -1]) { const p = [a[0] + u[0] * (mid + r * s), a[1] + u[1] * (mid + r * s)]; first ??= p; if (c.inWater(...p) && c.free(...p, c.iceY, 1.5, ['low'])) return p; }
    return first;
  };
  window.idle = { forward: false, back: false, turn: 0, fast: false, jump: false, step: false };
  window.go = (secs, c) => { for (let i = 0; i < secs * 60; i++) spel.player.step(1 / 60, { ...idle, ...(typeof c === 'function' ? c(i / 60) : c) }); return { x: spel.player.pos.x, y: spel.player.pos.y, z: spel.player.pos.z, mode: spel.player.mode, speed: spel.player.speed }; };
});

const s0 = await run(() => ({ x: spel.player.pos.x, z: spel.player.pos.z, mode: spel.player.mode, y: spel.player.pos.y }));
check('start op het ijs', s0.mode === 'skate' && Math.abs(s0.y - await run(() => spel.data.iceY)) < 0.01, JSON.stringify(s0));
await shot('1-start');
const v = await run(() => go(6, { forward: true })); check('snelheid opbouwen', v.speed > 5.5, `${(v.speed * 3.6).toFixed(0)} km/u`);
const glide = await run(() => go(3, {})); check('uitglijden zonder te trappen', glide.speed > v.speed * 0.6 && glide.speed < v.speed, `${(glide.speed * 3.6).toFixed(0)} km/u`);
const stop = await run(() => go(3, (t) => ({ back: t < 1.2 }))); check('remmen', stop.speed < 1);
await shot('2-na-schaatsen');

// The real keys, through the page.
await run(() => { spel.player.placeOnIce(spel.player.pos.x, spel.player.pos.z, 0); });
await page.keyboard.down('KeyW'); const keyed = await run(() => { for (let i = 0; i < 120; i++) spel.frame(1 / 60); return spel.player.speed; }); await page.keyboard.up('KeyW');
await page.keyboard.down('ArrowLeft'); const turned = await run(() => { const h = spel.player.heading; for (let i = 0; i < 30; i++) spel.frame(1 / 60); return spel.player.heading - h; }); await page.keyboard.up('ArrowLeft');
check('toetsen werken', keyed > 3 && turned > 0.3, `${keyed.toFixed(1)} m/s, ${turned.toFixed(2)} rad`);

// Off and on the ice at many places along the quay.
const hop = await run(() => {
  const { player: p, collision: c, data } = spel, q = data.quays, r = { tried: 0, up: 0, down: 0, bad: 0, spots: [] };
  for (let i = 0; i < q.length; i += 6 * 25) {
    const mx = (q[i] + q[i + 2]) / 2, mz = (q[i + 1] + q[i + 3]) / 2, l = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), n = [-(q[i + 3] - q[i + 1]) / l, (q[i + 2] - q[i]) / l];
    const x = mx + n[0] * 1.2, z = mz + n[1] * 1.2; if (!c.inWater(x, z) || !c.free(x, z, c.iceY, 0.4)) continue;
    p.place(x, z, Math.atan2(n[0], n[1])); r.tried++;
    go(2.5, { forward: true }); if (p.mode !== 'walk') continue;
    r.up++; if (c.inBuilding(p.pos.x, p.pos.z, p.pos.y) || c.inWater(p.pos.x, p.pos.z)) r.bad++;
    if (r.spots.length < 4) r.spots.push([p.pos.x, p.pos.z, p.heading]);
    p.heading += Math.PI; go(4, { forward: true }); if (p.mode === 'skate') r.down++;
  }
  return r;
});
check('de kade op', hop.up > hop.tried * 0.5 && !hop.bad, `${hop.up} van ${hop.tried} plekken`); check('terug het ijs op', hop.down > hop.up * 0.85, `${hop.down} van ${hop.up}`);
if (hop.spots[1]) { await run((s) => spel.player.place(...s), hop.spots[1]); await shot('3-op-de-kade'); }

// Every bridge: skate under it, following the water.
const bridges = await run(() => {
  const { player: p, collision: c, data } = spel, out = [];
  data.decks.forEach((d, i) => {
    const [cx, cz] = middle(d);
    if (d.low) return;
    if (!c.inWater(cx, cz)) { out.push([i, d.name, 'geen water in het midden', cx, cz]); return; }
    // The way through is the direction with the most open ice.
    let best = 0, dir = 0;
    for (let k = 0; k < 36; k++) { const a = (k * Math.PI) / 36; let n = 0; for (const s of [-1, 1]) for (let t = 1; t < 40; t++) { if (!c.free(cx + Math.sin(a) * t * s, cz + Math.cos(a) * t * s, c.iceY, 0.4) || !c.inWater(cx + Math.sin(a) * t * s, cz + Math.cos(a) * t * s)) break; n++; } if (n > best) { best = n; dir = a; } }
    p.place(cx, cz, dir); const r = go(4.5, { forward: true }), d1 = Math.hypot(r.x - cx, r.z - cz);
    p.place(cx, cz, dir + Math.PI); const r2 = go(4.5, { forward: true }), d2 = Math.hypot(r2.x - cx, r2.z - cz);
    out.push([i, d.name, Math.min(d1, d2) > 8 && r.mode === 'skate' && r2.mode === 'skate' ? 'ok' : `vast na ${d1.toFixed(1)} en ${d2.toFixed(1)} m`, cx, cz, dir]);
  });
  return out;
});
const stuck = bridges.filter((b) => b[2] !== 'ok'); check('onder bruggen door', stuck.length <= bridges.length * 0.1, `${bridges.length - stuck.length} van ${bridges.length}`);
for (const b of stuck) console.log('      ', b.slice(0, 5).join(' '));
const ok = bridges.find((b) => b[2] === 'ok');
if (ok) { await run(([, , , x, z, a]) => spel.player.place(x + Math.sin(a) * 16, z + Math.cos(a) * 16, a), ok); await shot('4-voor-de-brug'); await run(([, , , x, z, a]) => { spel.player.place(x, z, a); go(0.7, {}); }, ok); await shot('5-onder-de-brug'); }

const runs = await run(() => { const p = spel.player; let best = 0; for (let k = 0; k < 8; k++) { p.place(400, -165, (k * Math.PI) / 4); best = Math.max(best, go(1.2, { forward: true, fast: true }).speed); } return best; });
check('rennen met shift', runs > 7, `${(runs * 3.6).toFixed(0)} km/u`);

// Running looks smooth on any screen: the player stays put in the picture and the hips never jump. And the view tilts up to a tower.
const smooth = await run(() => {
  const { player: p, follow: f, input, frame, camera, scene } = spel; let hips, k = 0; scene.getObjectByName('speler').traverse((o) => { if (o.isSkinnedMesh) hips = o.skeleton.bones[0]; });
  p.place(468.8, 195.9, -2.756); f.snap(p); input.down.add('KeyW'); input.down.add('ShiftLeft');
  const far = [], hip = [], at = p.pos.clone(); for (let i = 0; i < 300; i++) { frame(i % 2 ? 0.0145 : 0.0105); if (i < 120) continue; camera.updateMatrixWorld(); far.push(at.setFromMatrixPosition(hips.parent.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z); hip.push(hips.position.y); }
  input.down.clear(); const speed = p.speed; p.place(468.8, 195.9, -2.756); frame(1 / 60); f.snap(p); input.dragY = -1000; for (; k < 30; k++) frame(1 / 60);
  const most = (a) => Math.max(...a.slice(1).map((v, i) => Math.abs(v - a[i]))), up = Math.asin(camera.getWorldDirection(at).y); input.dragY = 300; frame(1 / 60);
  return { speed, shake: most(far), hop: most(hip), up };
});
check('rennen zonder schokken', smooth.speed > 7 && smooth.shake < 0.02 && smooth.hop < 0.03, `beeld ${(smooth.shake * 1000).toFixed(0)} mm, heup ${(smooth.hop * 1000).toFixed(0)} mm per beeld`);
check('omhoog kijken', smooth.up > 0.8, `${((smooth.up * 180) / Math.PI).toFixed(0)} graden`);

// Low bridges: up the planks, over the carpet and down on the other side.
const klun = await run(() => {
  const { player: p, collision: c, data } = spel, out = [], R = data.ramps;
  const to = (x, z, secs) => { for (let i = 0; i < secs * 60 && Math.hypot(p.pos.x - x, p.pos.z - z) > 0.7; i++) { const a = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)), d = Math.atan2(Math.sin(a - p.heading), Math.cos(a - p.heading)); p.step(1 / 60, { ...idle, forward: Math.abs(d) < 0.8, turn: Math.max(-1, Math.min(1, d * 3)) }); } return Math.hypot(p.pos.x - x, p.pos.z - z) <= 0.75; };
  for (let k = 0; k < R.length; k += 2) for (const [a, b] of [[R[k], R[k + 1]], [R[k + 1], R[k]]]) {
    const at = (r, t) => [r.x + r.nx * t, r.z + r.nz * t]; p.place(...at(a, a.len + 1.2), Math.atan2(a.nx, a.nz));
    const start = p.mode, steps = [to(...at(a, -1.8), 12), to(...at(b, -1.8), 60), to(...at(b, b.len + 1.2), 14)];
    out.push({ ok: start === 'skate' && steps.every(Boolean) && p.mode === 'skate', steps, at: at(a, 0).map(Math.round) });
  }
  return { out, low: data.decks.filter((d) => d.low).map((d) => `${d.name}${d.klun ? '' : ' (geen kluunplek)'}`) };
});
check('klunen om lage bruggen', klun.out.every((k) => k.ok), `${klun.out.filter((k) => k.ok).length} van ${klun.out.length} richtingen; laag: ${klun.low.join(', ')}`);
for (const k of klun.out) if (!k.ok) console.log('      ', JSON.stringify(k));
if (klun.out.length) { await run(() => { const r = spel.data.ramps[0]; spel.player.place(r.x + r.nx * (r.len + 4), r.z + r.nz * (r.len + 4), Math.atan2(r.nx, r.nz)); }); await shot('6-kluunplek'); await run(() => { const r = spel.data.ramps[0]; spel.player.place(r.x - r.nx * 4, r.z - r.nz * 4, Math.atan2(-r.nx, -r.nz) + 1.2); }); await shot('7-kluunloper'); }

// Skate straight at the mooring posts left standing beside the ramps.
for (const [name, x, z, dx, dz] of [['Eelderbrug', -232.3, 496.5, 1, 0], ['Maagdenbrug', 405.5, -555.6, 0, -1]]) {
  const r = await run(([x, z, dx, dz]) => {
    const { player: p, collision: c } = spel;
    p.place(x - dx * 3, z - dz * 3, Math.atan2(-dx, -dz));
    const end = go(1.5, { forward: true });
    const short = (x - end.x) * dx + (z - end.z) * dz;
    return { blocked: !c.free(x, z, c.iceY, 0.1), mode: end.mode, short };
  }, [x, z, dx, dz]);
  check(`meerpalen blokkeren op het ijs: ${name}`, r.blocked && r.mode === 'skate' && r.short > 0 && r.short < 1,
    `${r.short.toFixed(2)} m voor de paal`);
  await shot(`7-meerpaal-${name.toLowerCase()}`);
}

// Stairs: the city hall, the university, and from the ice up onto the museum.
const stairs = await run(() => {
  const { player: p } = spel;
  const to = (x, z) => { for (let i = 0; i < 900 && Math.hypot(p.pos.x - x, p.pos.z - z) > 0.5; i++) { const a = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)), d = Math.atan2(Math.sin(a - p.heading), Math.cos(a - p.heading)); p.step(1 / 60, { ...idle, forward: Math.abs(d) < 0.5, turn: Math.max(-1, Math.min(1, d * 3)) }); } return p.pos.y; };
  const local = (at, turn) => (x, z) => [at[0] + x * Math.cos(turn) + z * Math.sin(turn), at[1] - x * Math.sin(turn) + z * Math.cos(turn)];
  const hall = local([305, -166], 0.394), uni = local([44.5, -243.4], 0.448), museum = local([240, 530], 0.083), out = [];
  p.place(...hall(15.1, 14.4), 0, 7.5); to(...hall(15.1, 4)); const top = to(...hall(15, -2.6)); to(...hall(15.1, -9.2)); const foot = to(...hall(15.1, -18));
  out.push(`stadhuis ${top > 11 && foot < 7.5 ? 'ok' : 'vast'}`);
  p.place(...uni(0, 7), 0, 8); out.push(`academiegebouw ${to(...uni(0, -2)) > 9.1 ? 'ok' : 'vast'}`);
  p.place(...museum(-65.6, -2.1), -Math.PI / 2 + 0.083); p.step(1 / 60, { ...idle, step: true }); for (let i = 0; i < 90; i++) p.step(1 / 60, idle);
  to(...museum(-61.4, -3.5)); const terrace = to(...museum(-60.45, -14.4)); to(...museum(-60.45, -14.4)); to(...museum(-61.4, -3.5)); to(...museum(-63.6, -2.1)); to(...museum(-64.4, -2.1));
  p.step(1 / 60, { ...idle, step: true }); for (let i = 0; i < 90; i++) p.step(1 / 60, idle);
  out.push(`museum ${terrace > 4.7 && p.mode === 'skate' ? 'ok' : 'vast'}`);
  return out;
});
check('trappen op en af', stairs.every((s) => s.endsWith(' ok')), stairs.join(', '));

// Start places and the address search: always on a free spot, close by and with the front of the house in sight.
const arrivals = await run(async () => {
  const { player: p, collision: c, data, ui, spots, arrive } = spel, book = await (await fetch('world/adressen.json')).json(), bad = [], far = [];
  for (const s of spots) { ui.put(s); const f = Math.hypot(p.pos.x - s.at[0], p.pos.z - s.at[1]); if ((p.mode === 'skate') !== s.ice || !c.free(p.pos.x, p.pos.z, p.pos.y, 0.4) || f > 15) bad.push(`${s.id} ${p.mode} ${f.toFixed(0)} m`); }
  let n = 0, i = 0;
  for (const [street, rows] of Object.entries(book)) for (const [number, , x, z, building] of rows) {
    if (i++ % 9) continue; n++;
    const a = arrive({ street, number, x, z, building }, data, c); p.place(a.x, a.z, a.heading);
    if (!c.inArea(p.pos.x, p.pos.z)) bad.push(`${street} ${number} buiten de rand`);
    if ((p.mode === 'skate') !== (building < 0) || !c.free(a.x, a.z, p.pos.y, 0.4)) bad.push(`${street} ${number} ${p.mode}`);
    if (Math.hypot(a.x - a.plate[0], a.z - a.plate[2]) > 25) far.push(`${street} ${number}`);
  }
  return { n, bad, far };
});
check('startplekken en adressen', !arrivals.bad.length && arrivals.far.length < arrivals.n * 0.05, `${arrivals.n} adressen, fout: ${arrivals.bad.slice(0, 6).join(', ') || 'geen'}, verder dan 25 m: ${arrivals.far.length} ${arrivals.far.slice(0, 5).join(', ')}`);

// The story boards: E opens the story from the side it is read, the card stays while looking around and closes when walking away.
const told = await run(() => {
  const { player: p, collision: c, ui, stories, readingSpot, frame, input } = spel, out = [];
  const press = () => { input.press('KeyE'); frame(1 / 60); };
  for (const s of stories) {
    const [x, z] = s.at, l = Math.hypot(s.from[0] - x, s.from[1] - z), n = [(s.from[0] - x) / l, (s.from[1] - z) / l], at = (d) => [x + n[0] * d, z + n[1] * d], bad = (why) => out.push(`${s.id} ${why}`);
    // Where the start screen and the menu put the player.
    const r = readingSpot(s); p.place(r.x, r.z, r.heading, 50); frame(1 / 60); if (p.mode !== 'walk' || !c.free(r.x, r.z, p.pos.y, 0.36) || p.offer) bad('startplek bij het bord niet vrij');
    p.place(...at(1.8), Math.atan2(n[0], n[1]), 50); frame(1 / 60);
    if (!c.free(...at(1.8), p.pos.y, 0.4)) bad('geen plek om te lezen');
    if (p.offer) bad('te dicht bij de kade');
    press(); if (ui.story.story !== s || ui.story.el.hidden) bad('gaat niet open');
    if (s.nl.length !== s.en.length) bad('vertaling mist een alinea');
    go(2, { forward: true }); if ((p.pos.x - x) * n[0] + (p.pos.z - z) * n[1] < 0) bad('je loopt door het bord heen');
    press(); if (ui.story.story) bad('gaat niet dicht'); press();
    p.place(...at(12), 0); frame(1 / 60); if (ui.story.story) bad('blijft open op afstand');
  }
  return { n: stories.length, out };
});
check('verhalenborden', told.n === 7 && !told.out.length, `${told.n} borden, fout: ${told.out.join(' | ') || 'geen'}`);
// The stalls: at every counter there is room to stand, nobody gets behind it, and no skating route runs through one.
const snacks = await page.evaluate(() => {
  const { stalls, collision: c, data } = spel, out = [];
  for (const s of stalls) {
    const cs = Math.cos(s.rot), sn = Math.sin(s.rot), at = (u, v) => [s.x + u * cs + v * sn, s.z - u * sn + v * cs], name = `${Math.round(s.x)},${Math.round(s.z)}`;
    if (!c.free(...at(0, 1.5), s.y, 0.36)) out.push(`${name} geen plek aan de toonbank`);
    for (let u = -2.2; u < 2.2; u += 0.1) for (let v = -1; v < 0.9; v += 0.1) if (c.free(...at(u, v), s.y, 0.36)) { out.push(`${name} je kunt erin staan`); u = v = 9; }
    if (data.routes.some((r) => { for (let i = 0; i < r.length; i += 2) { const x = r[i] - s.x, z = r[i + 1] - s.z, u = x * cs - z * sn, v = x * sn + z * cs; if (Math.abs(u) < 2.4 && v > -1.5 && v < 4) return true; } return false; })) out.push(`${name} schaatsers rijden erdoor`);
  }
  return { n: stalls.length, out };
});
check('eierballenkramen', snacks.n === 5 && !snacks.out.length, `${snacks.n} kramen, fout: ${snacks.out.join(' | ') || 'geen'}`);
// The other main character takes over on the spot, and the choice is remembered.
const chosen = await page.evaluate(() => {
  const { ui, character, player, frame } = spel, seen = [];
  for (const who of ['vrouw', 'man']) { document.querySelector(`#menu [data-waarde=${who}]`).click(); frame(1 / 60); seen.push(ui.who === who && character.all[who].object.visible && Object.values(character.all).filter((p) => p.object.visible).length === 1 && character.object.position.distanceTo(player.pos) < 0.2 && localStorage.getItem('grunn.wie') === who); }
  return seen;
});
check('kiezen tussen man en vrouw', chosen.every(Boolean), chosen.join());
const menu = await page.evaluate(() => {
  const { ui } = spel, q = (x) => document.querySelector(x), was = ui.view, bad = [];
  if (document.documentElement.lang !== 'nl') bad.push('niet Nederlands');
  ui.show('menu');
  for (const b of document.querySelectorAll('#menu [data-tab]')) { b.click(); const open = [...document.querySelectorAll('#menu [data-blok]')].filter((e) => !e.hidden); if (open.length !== 1 || open[0].dataset.blok !== b.dataset.tab) bad.push(b.dataset.tab); if (!q('#menu .github').offsetWidth) bad.push('geen GitHub'); }
  q('#menu [data-tab=spel]').click(); q('#menu [data-do=house]').click(); if (ui.view !== 'kaart' || document.activeElement !== q('#kaart input')) bad.push('vind je huis');
  ui.show('start'); if (!q('#start .github').offsetWidth) bad.push('geen GitHub op start'); ui.show(was); return bad;
});
check('menu en taal', !menu.length, menu.join(', ') || 'geen fouten');

// Every street light stands on something or hangs from a wall that is really drawn, and no landmark starts above the ground.
const loose = await run(() => {
  const { lights, trees, scene, camera, collision: c, landmarks } = spel, V = camera.position.constructor, out = [];
  for (const p of lights.posts) if (Math.abs(c.floor(p.x, p.z, p.y + 0.1).y - p.y) > 0.15 || c.inBuilding(p.x, p.z, p.y)) out.push(`mast ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  for (const p of trees) if (Math.abs(c.groundAt(p.x, p.z) - p.y) > 0.15 || c.inWater(p.x, p.z)) out.push(`boom ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  // From half a metre before each fixing towards the wall: how far is the first triangle?
  scene.updateMatrixWorld(true);
  const rays = [], cells = new Map();
  const ray = (name, x, y, z, dx, dz) => { const r = { name, o: new V(x - dx * 0.5, y, z - dz * 0.5), d: new V(dx, 0, dz), t: 99 }, k = `${Math.floor(x / 4)},${Math.floor(z / 4)}`; rays.push(r); if (cells.has(k)) cells.get(k).push(r); else cells.set(k, [r]); };
  for (const l of lights.cables) for (const e of [l.a, l.b]) { const n = Math.hypot(e[0] - l.x, e[2] - l.z); ray('kabel', ...e, (e[0] - l.x) / n, (e[2] - l.z) / n); }
  for (const l of lights.arms) ray('gevel', l.x - l.nx * 0.55, l.y + 0.2, l.z - l.nz * 0.55, -l.nx, -l.nz);
  const low = new Map(landmarks.map((l) => [l.id, Infinity])), a = new V(), b = new V(), d = new V(), e1 = new V(), e2 = new V(), h = new V(), s = new V(), q = new V();
  scene.traverse((o) => {
    let top = o; while (top.parent && top.parent !== scene) top = top.parent;
    const P = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && (low.has(top.name) || /^(wall|roof) /.test(top.name)) ? o.geometry.getAttribute('position') : null; if (!P) return;
    const I = o.geometry.index, n = I ? I.count : P.count; let y = Infinity;
    for (let i = 0; i + 2 < n; i += 3) {
      [a, b, d].forEach((v, j) => v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(o.matrixWorld)); y = Math.min(y, a.y, b.y, d.y);
      const x0 = Math.floor((Math.min(a.x, b.x, d.x) - 2) / 4), x1 = Math.floor((Math.max(a.x, b.x, d.x) + 2) / 4), z0 = Math.floor((Math.min(a.z, b.z, d.z) - 2) / 4), z1 = Math.floor((Math.max(a.z, b.z, d.z) + 2) / 4);
      if (x1 - x0 > 60 || z1 - z0 > 60) continue;
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const r of cells.get(`${i},${j}`) ?? []) {
        e1.subVectors(b, a); e2.subVectors(d, a); h.crossVectors(r.d, e2); const det = e1.dot(h); if (Math.abs(det) < 1e-7) continue;
        s.subVectors(r.o, a); const u = s.dot(h) / det; if (u < 0 || u > 1) continue;
        q.crossVectors(s, e1); const v = r.d.dot(q) / det, t = e2.dot(q) / det; if (v >= 0 && u + v <= 1 && t > 0) r.t = Math.min(r.t, t);
      }
    }
    if (low.has(top.name)) low.set(top.name, Math.min(low.get(top.name), y));
  });
  for (const r of rays) if (r.t > 0.95) out.push(`${r.name} ${r.o.x.toFixed(1)},${r.o.z.toFixed(1)}`);
  // The gold tower of the museum stands on the base that belongs to its neighbour.
  for (const l of landmarks) { const [x, , z] = l.position, gap = low.get(l.id) - (c.inWater(x, z) ? c.iceY : c.groundAt(x, z)); if (gap > 0.1 && !l.bridge && l.id !== 'museum-goudtoren') out.push(`${l.id} ${gap.toFixed(2)} m`); }
  return { n: rays.length + lights.posts.length + trees.length + landmarks.length, out };
});
check('niets zweeft', loose.n > 100 && !loose.out.length, `${loose.n} lantaarns, bomen en gebouwen, los: ${loose.out.slice(0, 12).join(' | ') || 'geen'}`);

// The outer edge: run, skate and jump at it every few metres, from every open spot just inside.
const rim = await run(() => {
  const { player: p, collision: c, data } = spel, l = data.limits, e = data.ends, out = []; let n = 0;
  const go = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(len / 4));
    for (let i = 0; i < k; i++) for (const side of [-1, 1]) for (const jump of [false, true]) {
      const t = (i + 0.5) / k, nx = (-(bz - az) / len) * side, nz = ((bx - ax) / len) * side, x = ax + (bx - ax) * t + nx * 2.5, z = az + (bz - az) * t + nz * 2.5;
      if (!c.inArea(x, z)) continue;
      const f = c.floor(x, z, c.inWater(x, z) ? c.iceY : 50); if (!c.free(x, z, f.y, 0.4)) continue;
      n++; p.place(x, z, Math.atan2(nx, nz)); let gone = false;
      for (let s = 0; s < 150 && !gone; s++) { p.step(1 / 60, { forward: true, back: false, turn: 0, fast: true, jump: jump && s % 20 === 0, step: s % 30 === 0 }); gone = !c.inArea(p.pos.x, p.pos.z); }
      if (gone) out.push(`${x.toFixed(0)},${z.toFixed(0)}`);
    }
  };
  for (let i = 0; i < l.length; i += 4) go(l[i], l[i + 1], l[i + 2], l[i + 3]);
  for (let i = 0; i < e.length; i += 4) go(e[i], e[i + 1], e[i + 2], e[i + 3]);
  return { n, out };
});
check('buitenrand dicht', rim.n > 200 && !rim.out.length, `${rim.n} pogingen, erdoor: ${rim.out.slice(0, 8).join(' ') || 'nergens'}`);

// Over every bridge on foot.
const over = await run(() => {
  const { player: p, collision: c, data } = spel; let n = 0, good = 0; const bad = [];
  data.decks.forEach((d, i) => {
    const [cx, cz] = middle(d);
    if (!c.inWater(cx, cz)) return; n++;
    let fine = 0; const a0 = [];
    for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; p.place(cx, cz, a); p.pos.y = d.y; p.mode = 'walk'; for (let t = 0; t < 40 && c.inWater(p.pos.x, p.pos.z); t++) go(0.5, { forward: true, fast: true }); if (!c.inWater(p.pos.x, p.pos.z) && p.pos.y > c.iceY + 0.5) { fine++; a0.push(a); } }
    if (fine >= 2) good++; else bad.push([i, d.name, cx.toFixed(0), cz.toFixed(0), fine]);
  });
  return { n, good, bad };
});
check('lopend over bruggen', over.good >= over.n * 0.9, `${over.good} van ${over.n}`); for (const b of over.bad) console.log('      ', b.join(' '));

// Passages below houses are open, and so are the mouths of the alleys.
const alleys = await run(() => [['Jaspersgang', -270, 528, -256, 524.4], ['Soephuisstraatje', 70, -92.5, 92, -99.4], ['Engelenpoortje', 471.6, -185, 471.6, -170], ['Vismarkt - Herestraat', 280, -76.3, 295, -83.5], ['Bleekveld', 459, -570, 441, -554], ['Turftorenstraat', -196, -74.4, -180, -79.5]].flatMap(([name, ax, az, bx, bz]) => [[ax, az, bx, bz], [bx, bz, ax, az]].filter(([x, z, tx, tz]) => {
  const p = spel.player; p.place(x, z, 0); for (let i = 0; i < 60 * 20; i++) { const dx = tx - p.pos.x, dz = tz - p.pos.z; if (Math.hypot(dx, dz) < 1) return false; p.heading = Math.atan2(-dx, -dz); p.step(1 / 60, { ...idle, forward: true }); } return true;
}).map(() => name)));
check('steegjes en poorten open', !alleys.length, alleys.join(', '));

// Other people stand on the ground, on the deck or on the ice, and not in a wall.
const folk = await run(() => {
  const { player: p, collision: c, scene, frame } = spel, r = { seen: 0, off: 0, spots: [] }, V = p.pos.constructor, v = new V(), people = scene.getObjectByName('mensen');
  for (const [x, z] of [[126, 79], [-42, 552], [1150, -50], [232, 512], [460, -570], [748, -70], [-300, -330], [700, -170]]) {
    p.place(x, z, 0, c.groundAt(x, z) + 1);
    for (let i = 0; i < 6; i++) { for (let k = 0; k < 30; k++) frame(1 / 30); people.traverse((m) => { if (!m.isSkinnedMesh || !m.parent.visible) return; m.parent.getWorldPosition(v); r.seen++; if (Math.abs(v.y - c.floor(v.x, v.z, v.y, 1).y) > 0.2 || c.inBuilding(v.x, v.z, v.y)) { r.off++; r.spots.push(`${v.x.toFixed(0)},${v.z.toFixed(0)}`); } }); }
  }
  return r;
});
check('mensen lopen op de grond', folk.seen > 500 && folk.off <= folk.seen * 0.005, `${folk.off} van ${folk.seen} niet ${folk.spots.slice(0, 5).join(' ')}`);

// The street meets the deck at both ends of every bridge.
const lips = await run(() => spel.data.decks.flatMap(({ name, y, slope: d }) => [-1, 1].map((dir) => {
  const c = spel.collision, m = (d.t0 + d.t1) / 2; let last = null;
  for (let t = m; Math.abs(t - m) < d.t1 - d.t0 + 20; t += dir * 0.25) {
    const f = c.floor(d.a[0] + d.u[0] * t, d.a[1] + d.u[1] * t, y + 2, 9);
    if (f.kind === 'deck') last = f.y; else if (last !== null && f.kind === 'ground') return { name, step: last - f.y };
  }
  return { name, step: 0 };
})));
check('straat sluit aan op bruggen', lips.length > 30 && lips.every((l) => Math.abs(l.step) < 0.25), `${lips.length} kanten, hoogste drempel ${Math.max(...lips.map((l) => Math.abs(l.step))).toFixed(2)} m ${lips.filter((l) => Math.abs(l.step) >= 0.25).map((l) => l.name).join(', ')}`);
check('beeld laat niets doorschijnen', await run(() => !spel.renderer.getContext().getContextAttributes().alpha), 'achtergrond van de pagina');

for (const l of process.argv.includes('--landmarks') ? await run(() => spel.landmarks.map((l) => l.id)) : []) { await run((id) => { const l = spel.landmarks.find((l) => l.id === id), a = Math.PI * 0.25; for (let r = 25; r < 160; r += 5) for (let k = 0; k < 24; k++) { const t = (k * Math.PI) / 12, x = l.position[0] + Math.sin(t) * r, z = l.position[2] + Math.cos(t) * r; if (spel.collision.free(x, z, spel.collision.groundAt(x, z), 0.5) && spel.collision.sight(x, l.position[1] + 3, z, l.position[0] + Math.sin(t) * 18, l.position[1] + 3, l.position[2] + Math.cos(t) * 18) === 1) { spel.player.place(x, z, t); return; } } }, l); await shot('l-' + l); }

// The museum: in through the front door, past all halls, and out again by the door or the map.
const museum = await run(async () => {
  const { player: p, frame, scene, ui } = spel, r = { halls: [], names: [], out: 0 }, wait = async (ok) => { for (let i = 0; i < 400 && !ok(); i++) await new Promise((f) => setTimeout(f, 25)); return ok(); };
  const D = { x: 240 + 5 * Math.cos(0.083) - 2.15 * Math.sin(0.083), z: 530 - 5 * Math.sin(0.083) - 2.15 * Math.cos(0.083) }, town = () => scene.children.filter((o) => o.visible).length;
  const walk = (x, z, secs = 14) => { const X = x, Z = 3000 + z; for (let i = 0; i < secs * 60; i++) { const dx = X - p.pos.x, dz = Z - p.pos.z; if (Math.hypot(dx, dz) < 0.5) return true; p.heading = Math.atan2(-dx, -dz); p.step(1 / 60, { ...idle, forward: true, fast: true }); } return false; };
  await spel.openMuseum();
  const enter = async () => { p.place(D.x, D.z, Math.atan2(-Math.cos(0.083), Math.sin(0.083)), 4.5); frame(1 / 60); for (let i = 0; i < 240 && !spel.museum.hall; i++) { p.step(1 / 60, { ...idle, forward: true }); if (i % 6 === 0) { frame(1 / 60); await new Promise((f) => setTimeout(f, 0)); } } const inside = await wait(() => spel.museum.hall && ui.view === 'spel'); frame(1 / 60); return inside; };
  p.place(D.x, D.z, 0); frame(1 / 60); const before = town();
  r.entered = await enter(); r.hidden = town() < before / 2;
  const ok = []; for (const [x, z] of [[0, -13], [0, -20], [-9, -26], [-17, -24], [-20, -31], [-26, -31], [-29, -26], [-26, -20.5], [-20, -20.5], [-16, -26], [9, -26], [20, -26]]) { ok.push(walk(x, z)); frame(1 / 60); r.halls.push(spel.museum.hall); r.names.push(ui.indoors?.name); }
  // The edge of the stage holds, and so does every wall.
  for (let i = 0; i < 24; i++) { p.place(p.pos.x, p.pos.z, (i * Math.PI) / 12, 100); go(3, { forward: true, fast: true, jump: i % 3 === 0 }); if (p.pos.x > 25 || p.pos.x < -32 || p.pos.y < 99.5) r.out++; }
  spel.museum.enter(0, -26); ok.push(walk(0, -39), walk(0, -50)); frame(1 / 60); r.halls.push(spel.museum.hall); r.walked = ok.map((v, i) => (v ? '' : i)).filter((v) => v !== '');
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (const [x, z] of [[0, -6], [0, -26], [-28, -26], [18, -26], [0, -50]]) { spel.museum.enter(x, z, rnd() * 6); for (let s = 0; s < 60; s++) { p.heading += (rnd() - 0.5) * 3; go(1, { forward: true, fast: rnd() < 0.5, jump: rnd() < 0.3 }); const q = p.pos; if (q.y < 99.5 || q.x < -32.1 || q.x > 25.1 || q.z > 3000.3 || q.z < 2939.9) { r.out++; break; } } }
  spel.museum.enter(0, -10); ok.push(walk(0, -0.3)); for (let i = 0; i < 60 && spel.museum.hall; i++) { p.heading = Math.PI; p.step(1 / 60, { ...idle, forward: true }); frame(1 / 60); await new Promise((f) => setTimeout(f, 5)); }
  r.left = await wait(() => !spel.museum.hall && ui.view === 'spel') && Math.hypot(p.pos.x - D.x, p.pos.y - 4.5, p.pos.z - D.z) < 3; frame(1 / 60); r.back = town() === before && !ui.indoors;
  r.again = await enter(); p.placeOnIce(-205, 60, 0); for (let i = 0; i < 3; i++) frame(1 / 60); r.teleport = !spel.museum.hall && town() >= before * 0.8 && p.pos.y < 10; return r;
});
// The path to its door runs between two ponds you can not climb out of.
const path = await run(() => {
  const p = spel.player; let seed = 5, wet = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 400; n++) { p.place(240.8 + rnd() * 6.8, 527.6 + (rnd() - 0.5), rnd() * 6.28, 4.5); for (let i = 0; i < 16; i++) { p.heading += rnd() - 0.5; p.step(1 / 60, { ...idle, forward: true, step: true }); go(0.5, { forward: true, fast: rnd() < 0.5 }); if (p.pos.y < 3.5) { wet++; break; } if (p.pos.x < 238) break; } }
  return wet;
});
check('pad naar het museum', !path, `${path} van 400 keer in de vijver`);
check('het museum in', museum.entered && museum.hidden, 'stad verborgen'); check('door alle zalen lopen', !museum.walked.length && ['zwerm', 'leven', 'podium', 'sterren'].every((h) => museum.halls.includes(h)), `${[...new Set(museum.halls)].join(', ')} ${museum.walked.join(' ')}`);
check('muren van de zalen dicht', !museum.out, `${museum.out} keer erdoor`); check('het museum weer uit', museum.left && museum.back, 'stad terug'); check('via de kaart uit het museum', museum.again && museum.teleport);

// Random play: never inside a building, below the floor or outside the map.
const roam = await run(() => {
  const { player: p, collision: c, data } = spel; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const r = { inside: 0, fallen: 0, out: 0, km: 0, ex: [] }, b = data.bounds;
  for (let k = 0; k < 30; k++) {
    const w = data.quays, i = Math.floor((rnd() * w.length) / 6) * 6; p.placeOnIce(w[i], w[i + 1], rnd() * 6.28);
    let turn = 0, stay = 0; for (let s = 0; s < 40 * 60; s++) {
      if (s % 45 === 0) turn = Math.floor(rnd() * 5) === 0 ? (rnd() < 0.5 ? -1 : 1) : 0;
      const x = p.pos.x, z = p.pos.z; p.step(1 / 60, { ...idle, forward: true, fast: rnd() < 0.3, turn: turn || (p.speed < 0.5 ? 1 : 0), jump: rnd() < 0.003, step: rnd() < 0.01 });
      r.km += Math.hypot(p.pos.x - x, p.pos.z - z) / 1000;
      stay = c.inBuilding(p.pos.x, p.pos.z, p.pos.y) ? stay + 1 : 0;
      if (stay > 60) { r.inside++; if (r.ex.length < 5) r.ex.push(['in gebouw', x, z]); break; } if (p.pos.y < c.iceY - 0.05) { r.fallen++; break; }
      if (p.pos.x < b.minX || p.pos.x > b.maxX || p.pos.z < b.minZ || p.pos.z > b.maxZ) { r.out++; break; }
    }
  }
  return r;
});
check('20 minuten willekeurig spelen', !roam.inside && !roam.fallen && !roam.out, JSON.stringify(roam));
const info = await run(() => { spel.player.placeOnIce(-205, 60, 0); spel.frame(1 / 60); spel.renderer.info.reset(); spel.draw(1 / 60); const i = spel.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries }; });
console.log('tekenwerk', JSON.stringify(info));
check('geen fouten in de browser', !errors.length, errors.slice(0, 5).join(' | '));
// The voice of a story: a damaged copy is fetched again, and if that fails too the card says why.
const voice = async (broken) => {
  let asked = 0; await page.route('**/verhaal-*.mp3', (r) => (asked++ < broken ? r.fulfill({ contentType: 'audio/mpeg', body: 'kapot' }) : r.continue()));
  await run(() => { spel.ui.show('spel'); spel.ui.story.open({ id: 'forum', name: 'Forum', teaser: '', at: [0, 0], from: [0, 0], nl: ['x'], en: ['x'] }); });
  await page.waitForTimeout(1500);
  const r = await run(() => ({ button: document.querySelector('[data-verhaal=stem]').textContent, problem: document.querySelector('#verhaal .mis').textContent }));
  await run(() => spel.ui.story.close()); await page.unroute('**/verhaal-*.mp3'); return { ...r, asked };
};
const mended = await voice(1), silent = await voice(9);
check('verhaal: beschadigde opname opnieuw opgehaald', mended.asked === 2 && !mended.problem && mended.button === 'Stop met voorlezen', JSON.stringify(mended));
check('verhaal: zegt waarom de stem niet speelt', silent.asked === 2 && !!silent.problem && silent.button === 'Laat voorlezen', JSON.stringify(silent));
// After the line above, because a refused address is an error in the browser too.
const refused = await run(async () => {
  const seen = new Set(); document.addEventListener('securitypolicyviolation', (e) => { if (e.disposition === 'enforce') seen.add(e.effectiveDirective); });
  await fetch('https://example.com/').catch(() => {});
  const script = document.createElement('script'); script.src = 'https://example.com/x.js'; document.head.append(script);
  const inline = document.createElement('script'); inline.textContent = 'window.ingebroken = true'; document.head.append(inline);
  await new Promise((r) => setTimeout(r, 500)); return { seen: [...seen], broken: !!window.ingebroken };
});
check('andere adressen en losse scripts geweigerd', refused.seen.includes('connect-src') && refused.seen.includes('script-src-elem') && !refused.broken, refused.seen.join(', '));
// Loading in parts: a start in the city, then a jump to the far end of the map.
await page.close();
const second = await browser.newPage({ viewport: { width: 640, height: 360 } }), fetched = [], trouble = []; let refuse = 1;
second.on('pageerror', (e) => trouble.push(String(e))); second.on('request', (r) => { const f = r.url().match(/world\/(part-.*)$/); if (f) fetched.push(f[1]); });
await second.goto('http://localhost:4199/?stil&delen&kwaliteit=low'); await second.waitForFunction(() => window.spel?.player, null, { timeout: 120000 });
const atStart = fetched.length, waiting = await second.evaluate(() => spel.stream.later.length);
check('begint met de delen dichtbij', atStart > 0 && waiting > atStart, `${atStart} delen geladen, ${waiting} later`);
await second.route('**/world/part-4_2.bin', (r) => (refuse-- > 0 ? r.abort() : r.continue())); // a hiccup in the connection
const jump = await second.evaluate(async () => {
  const until = async (f) => { const t = performance.now(); while (!f() && performance.now() - t < 30000) { spel.frame(1 / 60); await new Promise((r) => setTimeout(r, 20)); } return f(); };
  spel.ui.put(spel.spots.find((s) => s.id === 'euroborg')); const cover = document.querySelector('#dip'), covered = cover.classList.contains('aan'), { x, z } = spel.player.pos;
  const there = await until(() => !spel.stream.missing(x, z)), lifted = await until(() => !cover.classList.contains('aan'));
  return { covered, there, lifted, near: spel.scene.children.filter((o) => /^wall/.test(o.name) && Math.hypot(o.geometry.boundingSphere.center.x - x, o.geometry.boundingSphere.center.z - z) < 500).length };
});
check('verre sprong: wacht achter het doek op de omgeving', jump.covered && jump.there && jump.lifted && jump.near > 5 && refuse < 1, JSON.stringify(jump));
check('elk deel een keer opgehaald', new Set(fetched).size === fetched.length - (fetched.filter((f) => f === 'part-4_2.bin').length - 1) && !trouble.length, trouble.join(' | '));
await browser.close(); await server.close();
process.exit(failed ? 1 : 0);
