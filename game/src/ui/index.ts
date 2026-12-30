import '@fontsource-variable/rethink-sans';
import '@fontsource/barlow/600.css';
import './style.css';
import { sound } from '../../../audio';
import type { Quality, Who } from '../contract';
import type { Input } from '../input';
import type { Player } from '../player';
import { readingSpot, stories, storyNear, type Story } from '../stories';
import type { Collision } from '../world/collision';
import type { WorldData } from '../world/load';
import { BigMap } from './bigmap';
import { Hud } from './hud';
import { language, onLanguage, setLanguage, store, t, translate, type Lang, type Word } from './i18n';
import { icons } from './icons';
import { logo } from './logo';
import type { CityMap } from './map';
import { Minimap } from './minimap';
import { AddressSearch, arrive, nearestFree, type House } from './search';
import { headingTo, spots, type Spot } from './spots';
import { StoryCard } from './story';
import { TouchControls, isTouch } from './touch';

export { arrive, isTouch, spots, headingTo, type Spot };
export const TIMES = ['ochtend', 'middag', 'schemer', 'nacht'] as const;
export type Time = (typeof TIMES)[number];
export const WHO: readonly Who[] = ['man', 'vrouw'];
type View = 'start' | 'spel' | 'menu' | 'kaart';
type Choice = Quality | 'auto';
export interface Game {
  data: WorldData; player: Player; collision: Collision; input: Input; map: CityMap;
  setTime(name: Time, seconds: number): void; setWho(who: Who): void; setQuality(q: Choice): void;
  /** The player was put somewhere else. */ moved(): void;
  /** From the start screen into the game. */ begin(): void;
  plate(number: string, at: [number, number, number]): void;
}
export interface SoundSwitch { on: boolean; toggle(): boolean }

const stamps = import.meta.glob<string>('./plekken/*.webp', { eager: true, query: '?url', import: 'default' });
const spotName = (s: Spot) => (language() === 'en' && s.nameEn ? s.nameEn : s.name);
/** The public code of the game: on the start screen and in every part of the menu. */
const REPO = 'https://github.com/Luuk-Ros/grunn-op-scheuvels';
const repoLink = `<a class="github" href="${REPO}" target="_blank" rel="noopener">${icons.code}<span data-t="buildAlong"></span></a>`;
/** The stories as a list, each going straight to its board. */
const storyList = `<div class="verhalen" role="group" data-l="storyHint">${stories.map((s) => `<button type="button" class="luister" data-story="${s.id}"><i></i><span><b></b><small></small></span></button>`).join('')}</div>`;
/** The parts of the menu. */
const TABS = [['spel', 'tabGame', 'skate'], ['verhalen', 'tabStories', 'listen'], ['instellingen', 'tabSettings', 'settings'], ['uitleg', 'tabHelp', 'help']] as const;
type Tab = (typeof TABS)[number][0];
const key = (...k: string[]) => k.map((x) => `<kbd>${x}</kbd>`).join('');
const choices = (name: string, label: Word, options: readonly string[], icon = false) => `<fieldset class="keuze" data-keuze="${name}"><legend data-t="${label}"></legend><div>${options.map((o) => `<button type="button" data-waarde="${o}">${icon ? icons[o as Time] : ''}<span ${name === 'taal' ? '' : `data-t="${o}"`}>${name === 'taal' ? { nl: 'Nederlands', en: 'English' }[o as Lang] : ''}</span></button>`).join('')}</div></fieldset>`;
/** The two main characters, with their portraits. */
const persons = `<fieldset class="keuze wie" data-keuze="wie"><legend data-t="who"></legend><div>${WHO.map((w) => `<button type="button" data-waarde="${w}" data-l="${w}Look"><img alt="" src="${stamps[`./plekken/${w}.webp`] ?? ''}"><span data-t="${w}"></span></button>`).join('')}</div></fieldset>`;
const credits = `<a href="https://docs.3dbag.nl/en/copyright/" target="_blank" rel="noopener">© 3DBAG by tudelft3d and 3DGI</a>, <span data-t="adapted"></span>`;

/** Everything on top of the 3D picture: start screen, signs, menu and map. */
export class UI {
  view: View = 'start';
  /** Set while the player is inside a building: where that is on the map, and what the hall is called. */
  indoors: { x: number; z: number; name: string } | null = null;
  time: Time = 'schemer';
  quality: Choice = (store.get('beeld') as Choice | null) ?? 'auto';
  who: Who = store.get('wie') === 'vrouw' ? 'vrouw' : 'man';
  spot: Spot = spots[0];
  private readonly root = document.querySelector<HTMLElement>('#ui')!;
  private readonly heard = new Set((store.get('verhalen') ?? '').split(',').filter((id) => stories.some((s) => s.id === id)));
  private readonly visited = new Set((store.get('stempels') ?? '').split(',').filter((id) => spots.some((s) => s.id === id)));
  private game: Game | null = null; private hud: Hud | null = null; private mini: Minimap | null = null; private big: BigMap | null = null; private touch: TouchControls | null = null; private mapSearch: AddressSearch | null = null;
  readonly story = new StoryCard(() => { if (this.sound && !this.sound.on) this.toggleSound(); });
  private sound: SoundSwitch | null = null; private stampWait = 0; private last: HTMLElement | null = null;
  private revealed = false;
  private dipTimers: number[] = [];

  /** `tests` leaves out the loading screen, `direct` the start screen. */
  constructor(direct: boolean, tests: boolean) {
    this.root.innerHTML = `
<section id="start"><div class="binnen">
  <div class="top"><button class="rond" id="andere-taal" data-l="otherLanguage"></button>${repoLink}</div>
  <div class="tekst">${logo()}<p class="intro" data-t="tagline"></p><p class="intro leer"><i>${icons.listen}</i><span data-t="learn"></span></p></div>
  <button class="knop goud" id="begin"><span></span><small></small></button><div class="zoekplek"></div>${persons}
  <div class="postzegels" role="group" data-l="spots">${spots.map((s) => `<button class="zegel" data-id="${s.id}"><span class="papier"><img alt="" src="${stamps[`./plekken/${s.id}.webp`] ?? ''}"><b></b></span><svg class="stempel" viewBox="0 0 100 60" aria-hidden="true"><circle cx="30" cy="30" r="25"/><circle cx="30" cy="30" r="16"/><path d="M58 18q6-5 12 0t12 0 12 0M58 27q6-5 12 0t12 0 12 0M58 36q6-5 12 0t12 0 12 0M58 45q6-5 12 0t12 0 12 0"/><text x="30" y="34">GRUNN</text></svg></button>`).join('')}</div>
</div></section>
<section id="spelbeeld" hidden>
  <div id="hud"><div id="plaats"></div><div id="snelheid"><b>0</b> <span data-t="speed"></span></div><button type="button" id="snel" data-l="run" aria-pressed="false" hidden>${icons.run}<span data-t="run"></span></button></div>
  <div id="tip" role="status"></div>
  <nav id="knoppen"><button class="rond" id="tijd" data-l="time"></button><button class="rond" id="geluid" data-l="sound" hidden></button><button class="rond" id="open-menu" data-l="menu">${icons.menu}</button></nav>
  <button id="open-kaart" data-l="openMap"><canvas id="minimap"></canvas></button>
  <div id="duimen" hidden></div>
</section>
<p id="bronnen"><span class="lang">${credits} · <span data-t="cityCredit"></span></span><span class="kort">© <a href="https://docs.3dbag.nl/en/copyright/" target="_blank" rel="noopener">3DBAG</a> · Gemeente Groningen (CC BY 4.0)</span></p>
<section id="menu" role="dialog" aria-modal="true" data-l="menu" hidden><div class="paneel" tabindex="-1">
  <div class="kop">${logo()}</div><button class="rond" data-do="close" data-l="close">${icons.close}</button>
  <nav class="tabs">${TABS.map(([id, label, i]) => `<button type="button" data-tab="${id}">${icons[i]}<span data-t="${label}"></span></button>`).join('')}</nav>${repoLink}
  <div class="vak">
  <div class="blok" data-blok="spel"><button class="knop goud" data-do="close" data-t="back"></button>
    <div class="tegels"><button type="button" data-do="map">${icons.map}<b data-t="map"></b><small data-t="mapSub"></small></button><button type="button" data-do="house">${icons.search}<b data-t="houseTile"></b><small data-t="houseSub"></small></button></div>
    ${persons}${choices('tijd', 'time', TIMES, true)}<button type="button" class="regel" data-do="start">${icons.home}<span data-t="toStart"></span></button></div>
  <div class="blok" data-blok="verhalen"><h2 data-t="storiesTitle"></h2><p data-t="storyHint"></p>${storyList}</div>
  <div class="blok" data-blok="instellingen"><h2 data-t="tabSettings"></h2><div id="menu-geluid" hidden>${choices('geluid', 'sound', ['on', 'off'])}</div>${choices('beeld', 'picture', ['auto', 'high', 'medium', 'low'])}${choices('taal', 'language', ['nl', 'en'])}</div>
  <div class="blok" data-blok="uitleg"><h2 data-t="controls"></h2>
  <dl class="toetsen"><dt data-t="cSkate"></dt><dd>${key('W', '↑')}</dd><dt data-t="cSteer"></dt><dd>${key('A', 'D')}</dd><dt data-t="cBrake"></dt><dd>${key('S')}</dd><dt data-t="cFast"></dt><dd>${key('Shift')}</dd><dt data-t="cStep"></dt><dd>${key('E')}</dd><dt data-t="cJump"></dt><dd><kbd data-t="space"></kbd></dd><dt data-t="cLook"></dt><dd data-t="cDrag"></dd></dl>
  <ul class="aanraakuitleg"><li data-t="tStick"></li><li data-t="tLook"></li><li data-t="tMove"></li><li data-t="tHome"></li></ul>
  <h2 data-t="openTitle"></h2><p data-t="openText"></p>
  <h2 data-t="sources"></h2><p class="klein">${credits}<br><span data-t="cityCredit"></span><br><span data-t="otherSources"></span></p></div>
  </div></div></section>
<div id="dip"></div>
<section id="laden"><div class="welkom">${logo('groot')}<p class="intro" data-t="tagline"></p>
  <div class="laadbalk" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><span data-t="loading"></span> <b></b></div><p class="mis" role="alert" data-t="failed" hidden></p></div></section>`;
    this.find('#spelbeeld').append(this.story.el);
    this.find('#start .zoekplek').append(this.search().el);
    this.root.addEventListener('click', (e) => this.click(e.target as HTMLElement));
    addEventListener('keydown', (e) => this.key(e));
    for (const [q, ev] of [['#begin', () => this.start()], ['#open-menu', () => this.show('menu')], ['#open-kaart', () => this.show('kaart')], ['#tijd', () => this.nextTime()], ['#geluid', () => this.toggleSound()], ['#andere-taal', () => setLanguage(language() === 'nl' ? 'en' : 'nl')]] as const) this.find(q).addEventListener('click', ev);
    this.find('#snel').addEventListener('click', (e) => { if (!this.game) return; this.game.input.running = !this.game.input.running; (e.currentTarget as HTMLElement).blur(); });
    onLanguage(() => this.refresh()); this.refresh(); this.progress(0);
    this.find('#laden').hidden = tests; for (const q of ['#start', '#spelbeeld']) this.find(q).inert = !tests;
    if (direct) { this.show('spel'); this.find('#start').hidden = true; } else this.show('start');
  }
  private find<T extends HTMLElement = HTMLElement>(q: string) { return this.root.querySelector<T>(q)!; }
  private search() { return new AddressSearch({ house: (h) => this.toHouse(h), spot: (s) => this.toSpot(s) }); }

  // ---------------------------------------------------------------- loading
  /** Share of the city that has arrived, 0..1. */
  progress(f: number) {
    const bar = this.find('.laadbalk'); bar.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    bar.querySelector('i')!.style.transform = `scaleX(${f})`; bar.querySelector('b')!.textContent = `${Math.round(f * 100)}%`;
  }
  fail() { this.find('#laden').hidden = false; this.find('.laadbalk').hidden = true; this.find('.mis').hidden = false; }
  ready(game: Game) {
    this.game = game; this.hud = new Hud(game.data, this.root, isTouch()); this.mini = new Minimap(this.find<HTMLCanvasElement>('#minimap'), game.map);
    this.big = new BigMap(game.data, game.map, (this.mapSearch = this.search()), this.visited, (p) => { if (p.spot) this.toSpot(p.spot); else this.toPlace(p.x, p.z); }, () => this.show('spel'));
    this.big.el.hidden = true; this.root.insertBefore(this.big.el, this.find('#dip'));
    if (isTouch()) this.touch = new TouchControls(this.root, game.input);
    game.input.enabled = false;
  }
  /** Lifts the loading screen: from here on the player can do things. */
  reveal() {
    this.revealed = true;
    const cover = this.find('#laden'); cover.classList.add('weg'); setTimeout(() => { cover.hidden = true; }, 900);
    for (const q of ['#start', '#spelbeeld']) this.find(q).inert = false;
    this.game!.input.enabled = this.view === 'spel';
  }

  // ---------------------------------------------------------------- views
  show(v: View) {
    const was = this.view; this.view = v; this.root.dataset.view = v; if (v === 'menu') this.setTab('spel');
    if (v === 'start') sound.leave(); else sound.enter();
    for (const [id, on] of [['#start', v === 'start'], ['#spelbeeld', v !== 'start'], ['#menu', v === 'menu'], ['#kaart', v === 'kaart']] as const) { const e = this.root.querySelector<HTMLElement>(id); if (e) e.hidden = !on; }
    this.find('#spelbeeld').inert = v === 'menu' || v === 'kaart';
    const g = this.game; if (g) g.input.enabled = v === 'spel';
    if (v === 'kaart' && g) this.big!.show({ x: this.indoors?.x ?? g.player.pos.x, z: this.indoors?.z ?? g.player.pos.z, heading: g.player.heading }); else this.big?.hide();
    if (v === 'menu' || v === 'kaart') { if (was === 'spel') this.last = document.activeElement as HTMLElement | null; this.root.querySelector<HTMLElement>(v === 'menu' ? '#menu .paneel' : '#kaart [data-do=close]')?.focus({ preventScroll: true }); }
    else if (was === 'menu' || was === 'kaart') { this.last?.blur(); (document.activeElement as HTMLElement | null)?.blur(); }
    this.refresh();
  }
  private click(el: HTMLElement) {
    const act = el.closest<HTMLElement>('[data-do]')?.dataset.do, zegel = el.closest<HTMLElement>('.zegel'), choice = el.closest<HTMLElement>('[data-waarde]');
    if (el.id === 'menu') this.show('spel');
    if (el.closest('#menu')) { if (act === 'close') this.show('spel'); else if (act === 'map' || act === 'house') { this.show('kaart'); if (act === 'house') this.mapSearch!.focus(); } else if (act === 'start') this.toStart(); }
    const tab = el.closest<HTMLElement>('[data-tab]')?.dataset.tab as Tab | undefined; if (tab) this.setTab(tab);
    const story = stories.find((s) => s.id === el.closest<HTMLElement>('[data-story]')?.dataset.story); if (story) this.toStory(story);
    if (zegel) this.select(spots.find((s) => s.id === zegel.dataset.id)!);
    if (choice) this.choose(choice.closest<HTMLElement>('[data-keuze]')!.dataset.keuze!, choice.dataset.waarde!);
  }
  private setTab(tab: Tab) {
    this.find('.vak').scrollTop = 0;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-tab]')) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-blok]')) b.hidden = b.dataset.blok !== tab;
  }
  private choose(what: string, value: string) {
    if (what === 'taal') setLanguage(value as Lang);
    else if (what === 'wie') { this.who = value as Who; store.set('wie', value); this.game?.setWho(this.who); }
    else if (what === 'tijd') this.setTime(value as Time);
    else if (what === 'beeld') { this.quality = value as Choice; store.set('beeld', value); this.game?.setQuality(this.quality); }
    else if (what === 'geluid' && this.sound && this.sound.on !== (value === 'on')) this.toggleSound();
    this.refresh();
  }
  private key(e: KeyboardEvent) {
    if (!this.revealed) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.code === 'Escape') { if (this.view === 'menu' || this.view === 'kaart') this.show('spel'); else if (this.story.story) this.story.close(); else if (this.view === 'spel' && this.game) this.show('menu'); return; }
    if (e.key === 'Tab' && (this.view === 'menu' || this.view === 'kaart')) return this.trap(e);
    if ((e.target as HTMLElement).closest?.('input') || this.view === 'start' || !this.game) return;
    if (e.code === 'KeyM') this.show(this.view === 'kaart' ? 'spel' : 'kaart');
    else if (e.code === 'KeyT') this.nextTime();
    else if (e.code === 'KeyG') this.toggleSound();
  }
  /** Keeps Tab inside the open menu or map. */
  private trap(e: KeyboardEvent) {
    const list = [...this.find(`#${this.view}`).querySelectorAll<HTMLElement>('button, input, a[href]')].filter((x) => x.offsetParent), at = list.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey ? at <= 0 : at === list.length - 1) { e.preventDefault(); list[e.shiftKey ? list.length - 1 : 0]?.focus(); }
  }

  // ---------------------------------------------------------------- choices
  addSound(s: SoundSwitch) { this.sound = { ...s }; this.find('#geluid').hidden = false; this.find('#menu-geluid').hidden = false; this.refresh(); }
  private toggleSound() { if (!this.sound) return; this.sound.on = this.sound.toggle(); this.refresh(); }
  private nextTime() { this.setTime(TIMES[(TIMES.indexOf(this.time) + 1) % TIMES.length]); this.hud?.say(t(this.time), 1.5); }
  private setTime(v: Time) { this.time = v; this.game?.setTime(v, 2.5); this.refresh(); }

  // ---------------------------------------------------------------- going places
  private start() {
    if (this.dipTimers.length) { this.cancelDip(true); this.put(this.spot); }
    this.show('spel'); this.game!.begin(); if (this.lowered) { this.lowered = false; setTimeout(() => this.hud!.say(t('backToAuto'), 7), 4500); /* after the stamp */ }
  }
  /** The chosen quality was too heavy for this phone; without this the page would close again on every visit. */
  backToAuto() { this.quality = 'auto'; store.set('beeld', 'auto'); this.lowered = true; }
  private lowered = false;
  private select(s: Spot) { this.spot = s; this.refresh(); this.dip(() => { this.put(s); }); }
  /** Puts the player at a spot, without leaving the start screen. */
  put(s: Spot) {
    const g = this.game!, h = headingTo(...s.at, ...s.to);
    if (s.ice) g.player.placeOnIce(...s.at, h); else { const [x, z] = nearestFree(g.collision, ...s.at, 'land'); g.player.place(x, z, h); }
    g.moved();
  }
  private toStart() { this.dip(() => { this.show('start'); this.put(this.spot); }); }
  private toSpot(s: Spot) { sound.enter(); this.spot = s; this.dip(() => { this.put(s); this.show('spel'); }); }
  /** Puts the player in front of the board; the hint there tells how to open it. */
  private toStory(s: Story) {
    sound.enter();
    this.dip(() => { const g = this.game!, p = readingSpot(s); this.story.close(); g.player.place(p.x, p.z, p.heading, 50); g.moved(); this.stampWait = 7; this.show('spel'); });
  }
  private toPlace(x: number, z: number) {
    this.dip(() => { const g = this.game!, [a, b] = nearestFree(g.collision, x, z, 'any'); g.player.place(a, b, g.player.heading); g.moved(); this.show('spel'); });
  }
  private toHouse(h: House) {
    sound.enter();
    this.dip(() => {
      const g = this.game!, to = arrive(h, g.data, g.collision); g.player.place(to.x, to.z, to.heading); g.plate(h.number, to.plate);
      this.big!.house = this.mini!.house = { x: h.x, z: h.z }; g.moved(); this.show('spel'); this.hud!.say(`${h.street} ${h.number}`, 5);
    });
  }
  /** Several things may cover the picture at once; it comes back when the last one is done. */
  private covers = 0;
  private cover(n: number) { this.covers += n; this.find('#dip').classList.toggle('aan', this.covers > 0); }
  /** Cancels any pending dip transition timers, optionally lifting the curtain. */
  private cancelDip(clear = false) {
    if (!this.dipTimers.length) return;
    for (const id of this.dipTimers) clearTimeout(id);
    this.dipTimers.length = 0; this.covers--;
    if (clear) this.cover(0);
  }
  /** A short fade, so that the world never jumps. */
  private dip(f: () => void) {
    this.cancelDip(); this.cover(1);
    this.dipTimers.push(window.setTimeout(() => {
      this.dipTimers.length = 0;
      try { f(); } finally { this.dipTimers.push(window.setTimeout(() => { this.dipTimers.length = 0; this.cover(-1); }, 60)); }
    }, 190));
  }

  // ---------------------------------------------------------------- stories
  /** E beside a board opens its story, and closes it again. False when there is no board here. */
  tellStory(): boolean {
    const g = this.game, s = g && storyNear(g.player.pos.x, g.player.pos.z); if (!s || this.view !== 'spel') return false;
    if (this.story.story === s) this.story.close(); else { this.story.open(s); this.heard.add(s.id); store.set('verhalen', [...this.heard].join()); this.refresh(); }
    return true;
  }

  // ---------------------------------------------------------------- each frame
  /** Keeps the picture covered while something makes it stutter. */
  async behind(work: () => Promise<void>) {
    this.cover(1); await new Promise((r) => setTimeout(r, 200));
    try { await work(); } finally { setTimeout(() => this.cover(-1), 60); }
  }
  /** The large map covers the whole picture, so nothing needs to be drawn below it. */
  get covered() { return this.view === 'kaart'; }
  update(dt: number, x: number, z: number) {
    const g = this.game; if (!g) return; if (this.indoors) ({ x, z } = this.indoors);
    if (this.view === 'kaart') return this.big!.update();
    const told = this.story.story; if (told && (this.view === 'start' || Math.hypot(told.at[0] - x, told.at[1] - z) > 9)) this.story.close();
    if (this.view === 'start') return;
    const board = !this.indoors && !this.story.story && storyNear(x, z) !== null;
    this.hud!.update(dt, g.player, board, this.indoors?.name, g.input.fast); this.mini!.update(x, z, g.player.heading); this.touch?.update(g.player, board);
    if ((this.stampWait -= dt) < 0) {
      this.stampWait = 0.5; const s = spots.find((q) => !this.visited.has(q.id) && Math.hypot(q.at[0] - x, q.at[1] - z) < 28);
      if (s) { this.visited.add(s.id); store.set('stempels', [...this.visited].join()); this.hud!.say(this.visited.size === spots.length ? t('allStamped') : `${t('stamped')}: ${spotName(s)} (${this.visited.size}/${spots.length})`, 4); this.refresh(); }
    }
  }

  private refresh() {
    document.documentElement.lang = language(); translate(this.root);
    const begin = this.find('#begin');
    begin.querySelector('span')!.textContent = t(this.spot.ice ? 'onIce' : 'intoTown'); begin.querySelector('small')!.textContent = `${t('from')} ${spotName(this.spot)}`;
    for (const b of this.root.querySelectorAll<HTMLElement>('.zegel')) { const s = spots.find((q) => q.id === b.dataset.id)!; b.querySelector('b')!.textContent = spotName(s); b.setAttribute('aria-pressed', String(s === this.spot)); b.classList.toggle('geweest', this.visited.has(s.id)); }
    for (const b of this.root.querySelectorAll<HTMLElement>('.luister')) { const s = stories.find((q) => q.id === b.dataset.story)!, done = this.heard.has(s.id); b.querySelector('b')!.textContent = language() === 'en' && s.nameEn ? s.nameEn : s.name; b.querySelector('small')!.textContent = language() === 'nl' ? s.teaser : ''; b.querySelector('i')!.innerHTML = done ? icons.check : icons.listen; b.classList.toggle('gehoord', done); }
    this.find('#andere-taal').textContent = language() === 'nl' ? 'EN' : 'NL';
    this.find('#tijd').innerHTML = icons[this.time]; this.find('#geluid').innerHTML = this.sound?.on ? icons.soundOn : icons.soundOff;
    const now: Record<string, string> = { wie: this.who, taal: language(), tijd: this.time, beeld: this.quality, geluid: this.sound?.on ? 'on' : 'off' };
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-waarde]')) b.setAttribute('aria-pressed', String(now[b.closest<HTMLElement>('[data-keuze]')!.dataset.keuze!] === b.dataset.waarde));
  }
}
