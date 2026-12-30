// Every sound is computed here from noise and sine waves: no recordings, so nothing to license.
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function buffer(ctx: BaseAudioContext, seconds: number, fill: (d: Float32Array, rate: number) => void, rate = ctx.sampleRate, peak = 0.9) {
  const b = ctx.createBuffer(1, Math.ceil(seconds * rate), rate), d = b.getChannelData(0);
  fill(d, rate);
  let max = 1e-9; for (const v of d) max = Math.max(max, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] *= peak / max;
  return b;
}

/** Two-pole band-pass, one sample at a time. */
function resonator(freq: number, q: number, rate: number) {
  const w = (TAU * freq) / rate, a = Math.sin(w) / (2 * q), a0 = 1 + a, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - a) / a0, g = a / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => { const y = g * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

export const white = (ctx: BaseAudioContext) => buffer(ctx, 7, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd(-1, 1); });
/** Darker noise for wind and the city. The leak keeps it from drifting. */
export const brown = (ctx: BaseAudioContext) => buffer(ctx, 17, (d, rate) => {
  // A little extra is made and faded over the start, so the loop has no tick where it comes round.
  const fade = Math.floor(rate * 0.5);
  let v = 0;
  const next = () => (v = v * 0.985 + rnd(-1, 1) * 0.15);
  for (let i = 0; i < d.length; i++) d[i] = next();
  for (let i = 0; i < fade; i++) { const a = (i / fade) * (Math.PI / 2); d[i] = d[i] * Math.sin(a) + next() * Math.cos(a); }
});

/** One push of a skate: a scrape that swells and dies away. */
export const scrape = (ctx: BaseAudioContext) => buffer(ctx, 0.42, (d, rate) => {
  const hi = resonator(rnd(2600, 3600), 1.1, rate), top = resonator(rnd(6000, 7500), 2.5, rate);
  let grain = 1;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, x = rnd(-1, 1);
    if (i % 90 === 0) grain = rnd(0.55, 1);
    d[i] = (hi(x) + top(x) * 0.5) * Math.min(1, t / 0.07) * Math.exp(-Math.max(0, t - 0.09) * 11) * grain;
  }
});

/** A blade being set down. */
export const tick = (ctx: BaseAudioContext) => buffer(ctx, 0.09, (d, rate) => {
  const r = resonator(rnd(1700, 2300), 6, rate);
  for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = r(rnd(-1, 1)) * Math.exp(-t * 80) + Math.sin(TAU * 150 * t) * Math.exp(-t * 60) * 0.06; }
});

/** A boot in fresh snow: mostly a muffled press, with only a little creak of crystals in it. */
export const crunch = (ctx: BaseAudioContext) => buffer(ctx, 0.22, (d, rate) => {
  const dry = new Float32Array(d.length), dull = rnd(0.07, 0.13), body = resonator(rnd(450, 800), 0.6, rate);
  for (let g = 0; g < 26; g++) {
    const at = rnd(0.008, 0.14), start = Math.floor(at * rate), len = Math.floor(rnd(0.002, 0.007) * rate), amp = Math.random() ** 2 * 0.5;
    for (let i = 0; i < len && start + i < d.length; i++) dry[start + i] += rnd(-1, 1) * amp * Math.sin((Math.PI * i) / len);
  }
  const press = rnd(0.015, 0.03), away = rnd(28, 45);
  let low = 0, soft = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, env = Math.min(1, t / press) * Math.exp(-Math.max(0, t - press) * away);
    low += (rnd(-1, 1) * env - low) * dull;
    soft += (body(dry[i]) + dry[i] * 0.3 - soft) * 0.3; // takes the sharp edge off the crystals
    d[i] = low * 1.4 + soft;
  }
});

/** A skate or boot on the planks of a ramp. */
export const knock = (ctx: BaseAudioContext) => buffer(ctx, 0.25, (d, rate) => {
  const f = rnd(0.92, 1.1);
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    d[i] = Math.sin(TAU * 165 * f * t) * Math.exp(-t * 28) + Math.sin(TAU * 390 * f * t) * Math.exp(-t * 45) * 0.6 +
      Math.sin(TAU * 720 * f * t) * Math.exp(-t * 70) * 0.3 + rnd(-1, 1) * Math.exp(-t * 400) * 0.5;
  }
});

/** A glass put down or touched, somewhere on a terrace. */
export const clink = (ctx: BaseAudioContext) => buffer(ctx, 0.5, (d, rate) => {
  const f = rnd(2100, 3200), two = rnd(0.07, 0.22), second = Math.random() < 0.4 ? rnd(0.3, 0.7) : 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, hit = (t: number) => (t < 0 ? 0 : (Math.sin(TAU * f * t) + Math.sin(TAU * f * 2.32 * t) * 0.5 + Math.sin(TAU * f * 3.9 * t) * 0.2) * Math.exp(-t * 16));
    d[i] = hit(t) + hit(t - two) * second;
  }
});

/** A quiet shift or creak in the frozen canal ice. */
export const iceCreak = (ctx: BaseAudioContext) => buffer(ctx, rnd(0.4, 0.7), (d, rate) => {
  const dur = d.length / rate, f0 = rnd(190, 260), f1 = rnd(65, 95), crack = resonator(rnd(1200, 2200), 3.5, rate);
  const bursts = Array.from({ length: 4 }, () => ({ at: rnd(0.03, dur * 0.75), len: rnd(0.008, 0.025), amp: rnd(0.25, 0.55) }));
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate, u = t / dur;
    phase += (TAU * (f0 + (f1 - f0) * u ** 0.75)) / rate;
    const env = Math.min(1, t / 0.04) * Math.exp(-Math.max(0, t - 0.05) * (4.5 / dur)) * Math.min(1, (dur - t) / 0.03);
    let pop = 0;
    for (const b of bursts) { const dt = t - b.at; if (dt >= 0 && dt < b.len) pop += Math.sin((Math.PI * dt) / b.len) * b.amp; }
    d[i] = (Math.sin(phase) + Math.sin(phase * 1.97) * 0.35) * env * 0.65 + crack(rnd(-1, 1)) * pop;
  }
});

/** A distant winter bird: two soft, band-passed notes. */
export const winterBird = (ctx: BaseAudioContext) => buffer(ctx, 0.45, (d, rate) => {
  const base = rnd(2300, 3400), body = resonator(base, 2.2, rate), gap = rnd(0.14, 0.2);
  const notes: [number, number, number, number][] = [
    [0.02, 0.11, base * 1.08, base * 0.94],
    [0.02 + gap, 0.16, base * 1.2, base * 0.88],
  ];
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    let sig = 0;
    for (const [at, len, f0, f1] of notes) {
      const dt = t - at;
      if (dt < 0 || dt > len) continue;
      const u = dt / len;
      phase += (TAU * (f0 + (f1 - f0) * u)) / rate;
      sig += Math.sin(phase) * Math.max(0, Math.sin(Math.PI * u)) ** 1.4;
    }
    d[i] = body(sig + rnd(-0.08, 0.08) * Math.abs(sig));
  }
});

/** A faint skate push further down the canal. */
export const distantSkate = (ctx: BaseAudioContext) => buffer(ctx, 0.5, (d, rate) => {
  const mid = resonator(rnd(950, 1450), 1.4, rate), soft = resonator(rnd(2000, 2800), 2.0, rate);
  let low = 0;
  for (let i = 0; i < d.length; i++) {
    const u = i / d.length, x = rnd(-1, 1);
    const env = Math.max(0, Math.sin(Math.PI * u)) ** 1.5 * Math.exp(-Math.max(0, u - 0.5) * 1.8);
    low += (mid(x) + soft(x) * 0.25 - low) * 0.35;
    d[i] = low * env;
  }
});

/**
 * A room full of people talking, no words. Many soft voices over a steady hum, so that no single syllable or voice
 * stands out. Made a voice at a time with a pause in between, so the game keeps running. Loops.
 */
export async function babble(ctx: BaseAudioContext, seconds: number, voices = 44) {
  const vowels = [[730, 1100], [530, 1850], [390, 2000], [570, 840], [440, 1020], [640, 1200]], rate = 11025;
  const b = ctx.createBuffer(1, Math.ceil(seconds * rate), rate), d = b.getChannelData(0);
  for (let v = 0; v < voices; v++) {
    await new Promise((done) => setTimeout(done));
    const base = v % 2 ? rnd(95, 140) : rnd(170, 240), loud = rnd(0.4, 0.8);
    let t = rnd(0, seconds), spoken = 0, words = 0, phase = 0;
    while (spoken < seconds) {
      const len = rnd(0.12, 0.34), [a, c] = vowels[Math.floor(Math.random() * vowels.length)];
      const one = resonator(a * rnd(0.9, 1.1), 3, rate), two = resonator(c * rnd(0.9, 1.1), 4, rate), f0 = base * rnd(0.85, 1.2), bend = rnd(-0.15, 0.1);
      const n = Math.floor(len * rate), from = Math.floor(t * rate);
      for (let i = 0; i < n; i++) {
        phase = (phase + (f0 * (1 + (bend * i) / n)) / rate) % 1;
        const x = phase * 2 - 1 + rnd(-0.5, 0.5);
        d[(from + i) % d.length] += (one(x) + two(x) * 0.5) * Math.sin((Math.PI * i) / n) * loud;
      }
      // Syllables run into each other; now and then someone listens.
      let gap = len * rnd(0.6, 0.95);
      if (++words > rnd(8, 30)) { gap += rnd(0.3, 2); words = 0; }
      t += gap; spoken += gap;
    }
  }
  // The hum of everyone further off.
  const low = resonator(420, 0.7, rate);
  let sum = 0; for (const v of d) sum += v * v;
  const hum = Math.sqrt(sum / d.length) * 1.5;
  for (let i = 0; i < d.length; i++) d[i] += low(rnd(-1, 1)) * hum;
  // Set the loudness by the average, not by one stray peak.
  sum = 0; for (const v of d) sum += v * v;
  const gain = 0.17 / Math.sqrt(sum / d.length);
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * gain);
  return b;
}

/** The echo under a bridge: a few hard reflections off brick and water, then a short tail. */
export function underBridge(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate, b = ctx.createBuffer(2, Math.ceil(rate * 0.9), rate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let low = 0;
    for (let i = 0; i < d.length; i++) { low += (rnd(-1, 1) - low) * 0.35; d[i] = low * Math.exp((-i / rate) * 7) * 0.22; }
    for (const [at, amp] of [[0.019, 0.7], [0.037, 0.5], [0.061, 0.4], [0.093, 0.25], [0.14, 0.15]]) d[Math.floor((at + c * 0.004) * rate)] += amp;
  }
  return b;
}
