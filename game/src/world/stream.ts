import { loadPart, metresTo, type Part, type PartInfo } from './load';

/** The game starts with what lies this close, and waits for it after a jump across the map. */
export const NEAR = 500;
/** From this far away a part is fetched while you skate. Meshes are drawn up to VIEW (main.ts), so a part is there well before that. */
export const AHEAD = 1300;

/** Fetches the parts of the map that were left out at the start, nearest first, and hands each to `build`. `done` follows when nothing is left to do for now. */
export class Stream {
  private busy = false; private wait = 0; private at: [number, number] = [0, 0]; private readonly fetched = new Map<PartInfo, Promise<Part>>();
  constructor(readonly later: PartInfo[], private readonly build: (p: Part) => Promise<void>, private readonly done: () => void) {}

  private within(x: number, z: number, reach: number) { return this.later.filter((p) => metresTo(p, x, z) < reach).sort((a, b) => metresTo(a, x, z) - metresTo(b, x, z)); }
  missing(x: number, z: number, reach = NEAR) { return this.within(x, z, reach).length > 0; }
  private fetch(p: PartInfo) {
    let f = this.fetched.get(p); if (!f) { f = loadPart(p); f.catch(() => this.fetched.delete(p)); this.fetched.set(p, f); }
    return f;
  }

  /** Each frame: looks twice a second whether something is coming closer. */
  update(dt: number, x: number, z: number) {
    this.at = [x, z]; if ((this.wait -= dt) > 0 || this.busy || !this.later.length) return; this.wait = 0.5;
    if (this.missing(x, z, AHEAD)) void this.run(AHEAD).catch((e) => { this.wait = 5; console.warn('deel van de kaart nog niet binnen', e); });
  }
  /** Waits until everything near this place is there. */
  async reach(x: number, z: number) {
    this.at = [x, z];
    while (this.missing(x, z)) if (this.busy) await new Promise((r) => setTimeout(r, 30)); else await this.run(NEAR);
    this.done();
  }
  private async run(reach: number) {
    this.busy = true; let built = 0;
    try {
      // Look again after each part: the player skates on, or jumps to the other side of the city.
      for (let list = this.within(...this.at, reach); list.length; list = this.within(...this.at, reach)) {
        for (const p of list.slice(1, 3)) void this.fetch(p); // two ahead
        const [p] = list; await this.build(await this.fetch(p)); this.later.splice(this.later.indexOf(p), 1); this.fetched.delete(p); built++;
      }
    } finally { this.busy = false; if (built) this.done(); }
  }
}
