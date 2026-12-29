import type { WorldData } from '../world/load';
import type { Collision } from '../world/collision';
import { icons } from './icons';
import { language, onLanguage, t, translate } from './i18n';
import { headingTo, spots, type Spot } from './spots';

/** [house number, postcode, x, z, index in buildings or -1 for a berth] */
type Row = [string, string, number, number, number];
export interface House { street: string; number: string; x: number; z: number; building: number }
type Hit = { kind: 'spot'; spot: Spot } | { kind: 'street'; name: string; count: number } | { kind: 'house'; house: House; postcode: string };

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

let book: Promise<{ name: string; key: string; words: string[]; rows: Row[] }[]> | null = null;
const addresses = () => (book ??= fetch(`${import.meta.env.BASE_URL}world/adressen.json`).then(async (r) => {
  if (!r.ok) throw new Error(String(r.status));
  return Object.entries((await r.json()) as Record<string, Row[]>).map(([name, rows]) => ({ name, key: plain(name), words: name.split(/[\s.-]+/).map(plain), rows }));
}).catch((e) => { book = null; throw e; }));

async function find(text: string): Promise<Hit[]> {
  const list = await addresses(), all = plain(text); if (all.length < 2) return [];
  const post = /^\s*(\d{4})\s*([a-z]{2})\b[\s,]*(.*)$/i.exec(text);
  if (post) {
    const code = (post[1] + post[2]).toUpperCase(), nr = plain(post[3]);
    return list.flatMap((s) => s.rows.filter((r) => r[1] === code && plain(r[0]).startsWith(nr)).map((r) => houseHit(s.name, r))).sort(byNumber(nr)).slice(0, 7);
  }
  const m = /^(.*?\D)\s*(\d+\s*[a-z]?[\s-]*\w*)?\s*$/i.exec(text), street = plain(m?.[1] ?? text), nr = plain(m?.[2] ?? '');
  if (!street) return [];
  const rank = (s: { key: string; words: string[] }) => (s.key === street ? 0 : s.key.startsWith(street) ? 1 : s.words.some((w) => w.startsWith(street)) ? 2 : s.key.includes(street) ? 3 : 9);
  const found = list.map((s) => ({ s, r: rank(s) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.s.name.length - b.s.name.length);
  const places: Hit[] = nr ? [] : spots.filter((s) => street.length > 2 && plain(`${s.name} ${s.nameEn ?? ''}`).includes(street)).slice(0, 2).map((spot) => ({ kind: 'spot', spot }));
  if (!nr) return [...places, ...found.map(({ s }): Hit => ({ kind: 'street', name: s.name, count: s.rows.length }))].slice(0, 7);
  return found.flatMap(({ s }) => s.rows.filter((r) => plain(r[0]).startsWith(nr)).map((r) => houseHit(s.name, r)).sort(byNumber(nr))).slice(0, 7);
}
const houseHit = (street: string, [number, postcode, x, z, building]: Row): Hit => ({ kind: 'house', postcode, house: { street, number, x, z, building } });
/** The exact number first, then 5a, 5b, 51... */
const byNumber = (nr: string) => (a: Hit, b: Hit) => {
  const n = (h: Hit) => (h.kind === 'house' ? h.house.number : ''), score = (h: Hit) => (plain(n(h)) === nr ? 0 : parseInt(n(h), 10) === parseInt(nr, 10) ? 1 : 2);
  return score(a) - score(b) || n(a).localeCompare(n(b), 'nl', { numeric: true });
};

let count = 0;
/** A search field with suggestions, used on the start screen and on the map. */
export class AddressSearch {
  readonly el = document.createElement('form');
  private readonly input: HTMLInputElement; private readonly list: HTMLElement; private hits: Hit[] = []; private active = -1; private turn = 0; private query = ''; private note: 'noResult' | 'addressFailed' | 'houseNumber' | null = null;

  constructor(private readonly pick: { house(h: House): void; spot(s: Spot): void }) {
    const id = `zoek-${++count}`;
    this.el.className = 'zoek'; this.el.setAttribute('role', 'search');
    this.el.innerHTML = `<label for="${id}" data-t="findHouse"></label><div class="veld">${icons.search}<input id="${id}" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" data-p="findHint" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-lijst"></div><div class="lijst" id="${id}-lijst" role="listbox" data-l="results" hidden></div><p class="melding" role="status"></p>`;
    this.input = this.el.querySelector('input')!; this.list = this.el.querySelector('.lijst')!;
    this.input.addEventListener('focus', () => { addresses().catch(() => {}); if (this.input.value) this.search(); });
    this.input.addEventListener('input', () => this.search());
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (this.hits.length) { this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + this.hits.length) % this.hits.length; this.show(); } }
      else if (e.key === 'Escape' && !this.list.hidden) { e.stopPropagation(); this.close(); }
    });
    this.el.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.active >= 0 && this.hits[this.active] && this.query === this.input.value) { this.choose(this.hits[this.active]); return; }
      if (this.query !== this.input.value || !this.hits.length) await this.search();
      const h = this.hits[Math.max(0, this.active)];
      if (h) this.choose(h);
    });
    // Before blur, so that the list is still there when it is pressed.
    this.list.addEventListener('pointerdown', (e) => e.preventDefault());
    this.list.addEventListener('click', (e) => { const i = (e.target as HTMLElement).closest<HTMLElement>('[role=option]')?.dataset.i; if (i) this.choose(this.hits[Number(i)]); });
    this.input.addEventListener('blur', () => this.close());
    onLanguage(() => this.show()); translate(this.el);
  }
  focus() { this.input.focus(); }
  clear() { this.input.value = ''; this.hits = []; this.query = ''; this.note = null; this.close(); }
  private close() { this.active = -1; this.list.hidden = true; this.input.setAttribute('aria-expanded', 'false'); }

  private async search() {
    const mine = ++this.turn, text = this.input.value;
    try { const hits = await find(text); if (mine !== this.turn) return; this.hits = hits; this.query = text; this.note = hits.length || plain(text).length < 3 ? null : 'noResult'; }
    catch { if (mine !== this.turn) return; this.hits = []; this.query = ''; this.note = 'addressFailed'; }
    this.active = -1; this.show();
  }
  private show() {
    this.el.querySelector('.melding')!.textContent = this.note ? t(this.note) : '';
    this.list.replaceChildren(...this.hits.map((h, i) => {
      const o = document.createElement('div'), main = document.createElement('b'), extra = document.createElement('span');
      o.setAttribute('role', 'option'); o.dataset.i = String(i); o.id = `${this.list.id}-${i}`; o.setAttribute('aria-selected', String(i === this.active));
      if (h.kind === 'house') { main.textContent = `${h.house.street} ${h.house.number}`; extra.textContent = h.postcode; }
      else if (h.kind === 'street') { main.textContent = h.name; extra.textContent = t('houseNumber'); }
      else { main.textContent = language() === 'en' && h.spot.nameEn ? h.spot.nameEn : h.spot.name; extra.textContent = t('thisSpot'); }
      o.append(main, extra); return o;
    }));
    const open = this.hits.length > 0 && document.activeElement === this.input;
    this.list.hidden = !open; this.input.setAttribute('aria-expanded', String(open));
    if (open && this.active >= 0) this.input.setAttribute('aria-activedescendant', `${this.list.id}-${this.active}`); else this.input.removeAttribute('aria-activedescendant');
  }
  private choose(h: Hit) {
    if (h.kind === 'street') { this.input.value = `${h.name} `; this.input.focus(); this.hits = []; this.query = ''; this.note = 'houseNumber'; this.show(); return; }
    if (h.kind === 'house') this.input.value = `${h.house.street} ${h.house.number}`; else this.input.value = '';
    this.note = null; this.close(); this.show(); this.input.blur();
    if (h.kind === 'house') this.pick.house(h.house); else this.pick.spot(h.spot);
  }
}

export interface Arrival { x: number; z: number; heading: number; /** Where the number plate hangs. */ plate: [number, number, number] }
/** A free spot in the street in front of a house, or on the ice next to a houseboat. */
export function arrive(h: House, data: WorldData, c: Collision): Arrival {
  const boat = h.building < 0;
  // The nearest point of the street the house belongs to; that side is the front.
  let sx = h.x, sz = h.z, best = 70;
  if (!boat) for (const s of data.streets) if (s.name === h.street && s.kind !== 'water') for (let i = 1; i < s.line.length; i++) {
    const [ax, az] = s.line[i - 1], ex = s.line[i][0] - ax, ez = s.line[i][1] - az, u = Math.min(1, Math.max(0, ((h.x - ax) * ex + (h.z - az) * ez) / (ex * ex + ez * ez || 1)));
    const d = Math.hypot(h.x - ax - ex * u, h.z - az - ez * u); if (d < best) { best = d; sx = ax + ex * u; sz = az + ez * u; }
  }
  const spot = nearestFree(c, sx, sz, boat ? 'ice' : 'land'), y = c.floor(spot[0], spot[1], 50).y + 1.6;
  const seen = c.sight(spot[0], y, spot[1], h.x, y, h.z), l = Math.hypot(h.x - spot[0], h.z - spot[1]) || 1, back = Math.max(0, seen - 0.35 / l);
  const front: [number, number] = [spot[0] + (h.x - spot[0]) * back, spot[1] + (h.z - spot[1]) * back];
  return { x: spot[0], z: spot[1], heading: headingTo(spot[0], spot[1], h.x, h.z), plate: [front[0], y + (boat ? 1.8 : 0.9), front[1]] };
}
export function nearestFree(c: Collision, x: number, z: number, on: 'ice' | 'land' | 'any'): [number, number] {
  for (let r = 0; r < 200; r += r < 12 ? 1 : 3) for (let a = 0, n = r ? 16 : 1; a < n; a++) {
    const px = x + Math.cos((a * Math.PI * 2) / n) * r, pz = z + Math.sin((a * Math.PI * 2) / n) * r, ice = c.inWater(px, pz);
    if (on !== 'any' && ice !== (on === 'ice')) continue;
    // The same floor as Player.place: a spot on a roof you can walk on may be inside the wall below it.
    const f = c.floor(px, pz, ice ? c.iceY : -5);
    if (f.ceiling === Infinity && c.free(px, pz, f.y, 0.7)) return [px, pz];
  }
  return [x, z];
}
