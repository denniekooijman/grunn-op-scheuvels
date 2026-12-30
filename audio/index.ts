// Sound for the game. The menu uses `sound.on/off/toggle/setVolume`; the game calls `sound.update` each frame.
import { BELL_RANGE, Soundscape, TOWER, type SoundFrame } from './engine';

export type { SoundFrame };
export interface SoundState { enabled: boolean; volume: number }

const KEY = 'groningen.geluid';
const saved = (): SoundState => {
  const s: SoundState = { enabled: true, volume: 0.8 };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (typeof v.enabled === 'boolean') s.enabled = v.enabled;
    if (typeof v.volume === 'number') s.volume = Math.min(1, Math.max(0, v.volume));
  } catch { /* storage blocked: start with the defaults */ }
  return s;
};

const state = saved(), listeners = new Set<(s: SoundState) => void>();
let audio: { ctx: AudioContext; master: GainNode; fade: GainNode; duck: GainNode; scape: Soundscape } | null = null;
let heard = 0, quarter = -1, intro = 20, busy = 0;
/** Seconds the game has been running smoothly, and whether the fade-in has begun. */
let running = 0, open = false;
/** Only true once the player has gone into the game: until then nothing is made and no other music is paused. */
let inside = false;

const level = () => (state.enabled ? state.volume ** 2 * 1.4 : 0);

/**
 * An iPhone on silent mutes Web Audio, unless the page says it plays media (navigator.audioSession, Safari 16.4 and
 * later). That also pauses music from other apps, so the claim is dropped again when the game's sound is off.
 */
function claim(on: boolean) {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  try { if (session) session.type = on ? 'playback' : 'auto'; } catch { /* an older browser */ }
}

/** Taps that did not get the audio going, and when the last one was. */
let failed = 0, tried = 0;

/** Browsers only allow sound after a click, key or touch, so this runs from those events. */
function unlock() {
  if (!inside || !state.enabled || document.hidden) return;
  claim(true);
  // After a call or a long time away a phone can be left with audio that never starts again: begin anew.
  if (audio && (audio.ctx.state === 'closed' || failed >= 3)) {
    void audio.ctx.close().catch(() => {});
    audio = null; failed = 0; open = false; running = 0; busy = 0; quarter = -1;
  }
  if (!audio) {
    try {
      const ctx = new AudioContext({ latencyHint: 'interactive' }), master = ctx.createGain();
      master.gain.value = level(); master.connect(ctx.destination);
      // Silent until the game itself is running: see update().
      const fade = ctx.createGain(); fade.gain.value = 0;
      // Goes down while someone tells a story.
      const duck = ctx.createGain(); fade.connect(duck); duck.connect(master);
      audio = { ctx, master, fade, duck, scape: new Soundscape(ctx, fade) };
    } catch (e) { console.warn('geen geluid', e); return; }
  }
  const { ctx } = audio;
  if (ctx.state === 'running') { failed = 0; return; }
  // One tap arrives as several events; count it once.
  if (performance.now() - tried > 1000) { tried = performance.now(); failed++; }
  void ctx.resume().then(() => { failed = 0; }, () => {});
  // iOS also wants to hear something start inside the tap itself.
  const hush = ctx.createBufferSource(); hush.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); hush.connect(ctx.destination); hush.start();
}

function changed() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* not remembered */ }
  if (audio) audio.master.gain.setTargetAtTime(level(), audio.ctx.currentTime, 0.05);
  // Off means off: stop the audio and let other apps have the phone's sound back.
  if (!state.enabled) setTimeout(() => { if (state.enabled) return; void audio?.ctx.suspend().catch(() => {}); claim(false); }, 300);
  listeners.forEach((f) => f({ ...state }));
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) addEventListener(type, unlock, { capture: true, passive: true });
  // Back from the background: try straight away. If the phone wants a tap first, the listeners above get it.
  const back = () => { if (audio && !document.hidden) unlock(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) void audio?.ctx.suspend().catch(() => {}); else back(); });
  addEventListener('pageshow', back); addEventListener('focus', back);
  setInterval(() => {
    if (!audio) return;
    const gap = performance.now() - heard;
    if (gap > 300) audio.scape.still();
    // Back on the start screen: fade out, and fade in again when play resumes.
    if (gap > 1000 && open) { open = false; running = 0; quarter = -1; audio.fade.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.3); }
  }, 200);
}

export const sound = {
  get enabled() { return state.enabled; },
  get volume() { return state.volume; },
  on() { this.setEnabled(true); },
  off() { this.setEnabled(false); },
  toggle() { this.setEnabled(!state.enabled); return state.enabled; },
  setEnabled(on: boolean) { state.enabled = on; if (on) unlock(); changed(); },
  /** Beats of the music in the museum, or null while it is silent. */
  get beat() { return audio && state.enabled && audio.ctx.state === 'running' && audio.scape.music ? audio.scape.music.beat : null; },
  /** The player goes into the game. Call it from the tap or key that does so: a phone only starts sound from one. */
  enter() { if (!inside) { inside = true; unlock(); } },
  /** Back on the start screen: fade out, stop the audio and give the phone's sound back to other apps. */
  leave() {
    if (!inside) return;
    inside = false; open = false; running = 0; quarter = -1;
    if (audio) audio.fade.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.1);
    setTimeout(() => { if (inside) return; void audio?.ctx.suspend().catch(() => {}); claim(false); }, 400);
  },
  /** 0..1 */
  setVolume(v: number) { state.volume = Math.min(1, Math.max(0, v)); changed(); },
  /** Called with the new state after every change; returns a function that stops that. */
  onChange(f: (s: SoundState) => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  /** Plays a recorded voice while the city goes quieter. `done` is called once, when it has ended or could not be played;
   *  in that last case with the reason. Returns a function that stops it early. */
  speak(url: string, done: (problem?: string) => void) {
    unlock();
    let over = false, cut = () => {};
    const a = audio, finish = (problem?: string) => { if (over) return; over = true; a?.duck.gain.setTargetAtTime(1, a.ctx.currentTime, 0.5); done(problem); };
    const load = async (ctx: AudioContext, cache: RequestCache) => {
      const answer = await fetch(url, { cache }); if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
      const buffer = await ctx.decodeAudioData(await answer.arrayBuffer()); if (buffer.duration < 1) throw new Error('empty recording');
      return buffer;
    };
    void (async () => {
      await null; // so that the caller has its stop function before `done` can be called
      if (over) return;
      try {
        if (!a) throw new Error('no audio');
        if (over || !state.enabled || audio !== a) return finish();
        // Recordings are kept for a year. If the kept copy is damaged it would fail every time, so then fetch a fresh one.
        const buffer = await load(a.ctx, 'default').catch((e) => { console.warn('verhaal opnieuw ophalen', e); if (over) throw e; return load(a.ctx, 'reload'); });
        if (over || !state.enabled || audio !== a) return finish();
        const voice = new AudioBufferSourceNode(a.ctx, { buffer }), gain = new GainNode(a.ctx, { gain: 1 });
        voice.connect(gain).connect(a.master); voice.onended = () => finish(); a.duck.gain.setTargetAtTime(0.25, a.ctx.currentTime, 0.3); voice.start();
        cut = () => {
          try {
            gain.gain.setTargetAtTime(0, a.ctx.currentTime, 0.03);
            voice.stop(a.ctx.currentTime + 0.12);
          } catch { /* already stopped */ }
        };
      } catch (e) { console.warn('verhaal niet afgespeeld', e); finish(e instanceof Error ? `${e.name}: ${e.message}` : String(e)); }
    })();
    return () => { cut(); finish(); };
  },
  /** Once per drawn frame while playing (not on the start screen). Does nothing until the browser allows sound. */
  update(dt: number, frame: SoundFrame) {
    heard = performance.now();
    if (!audio || !state.enabled || audio.ctx.state !== 'running') return;
    audio.scape.update(dt, frame);
    // Hitches right after loading count for little, so the sound comes up once the picture moves well.
    running += dt < 0.09 ? dt : dt * 0.2;
    if (!open) {
      if (running < 1.5) return;
      open = true; audio.fade.gain.setTargetAtTime(1, audio.ctx.currentTime, 2); // about six seconds
    }
    // The carillon plays on every quarter of the real clock, and once shortly after the start, when within earshot.
    const now = new Date(), q = Math.floor(now.getMinutes() / 15), t = audio.ctx.currentTime;
    const nearTower = Math.hypot(frame.position.x - TOWER.x, frame.position.z - TOWER.z) < BELL_RANGE;
    if (quarter === -1) quarter = q;
    if (frame.indoors) return;
    if (q !== quarter) { quarter = q; if (nearTower && t > busy) busy = t + audio.scape.ring(q, now.getHours() % 12 || 12); intro = 0; }
    if (intro > 0 && (intro -= dt) <= 0 && nearTower) busy = t + audio.scape.ring(1);
  },
};
