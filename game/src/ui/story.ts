import { sound } from '../../../audio';
import { recordingOf, type Story } from '../stories';
import { icons } from './icons';
import { language, onLanguage, t, translate } from './i18n';

/** The story of a landmark. It lies beside the picture and the game goes on: walking away closes it. */
export class StoryCard {
  readonly el = document.createElement('section');
  story: Story | null = null;
  private hush: (() => void) | null = null;
  /** Why the voice did not play. */
  private problem = '';

  /** `unmute` turns the sound on, for someone who asks for the voice while it is off. */
  constructor(private readonly unmute: () => void) {
    this.el.id = 'verhaal'; this.el.hidden = true;
    this.el.innerHTML = `<header><h2></h2><button class="rond" data-l="close" data-verhaal="dicht">${icons.close}</button></header><div class="tekst" aria-live="polite"></div><p class="mis" role="status" hidden></p><button class="knop goud" data-verhaal="stem"></button>`;
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-verhaal]'); if (!b) return;
      b.blur(); // otherwise the space bar presses it again
      if (b.dataset.verhaal === 'dicht') this.close(); else if (this.hush) this.quiet(); else { this.unmute(); this.speak(); }
    });
    onLanguage(() => this.fill());
    sound.onChange((s) => { if (!s.enabled) this.quiet(); });
  }
  open(s: Story) {
    this.quiet(); this.story = s; this.el.hidden = false; this.fill(); this.el.querySelector('.tekst')!.scrollTop = 0;
    // The recording is in Dutch, so in English it only plays when asked for.
    if (sound.enabled && language() === 'nl') this.speak();
  }
  close() { this.quiet(); this.story = null; this.el.hidden = true; }

  private speak() {
    const url = this.story && recordingOf(this.story); if (!url) return;
    const stop = sound.speak(url, (problem = '') => { if (this.hush === stop) { this.hush = null; this.problem = problem; this.fill(); } });
    this.hush = stop; this.problem = ''; this.fill();
  }
  private quiet() { const stop = this.hush; this.hush = null; this.problem = ''; stop?.(); this.fill(); }
  private fill() {
    const s = this.story; if (!s) return;
    translate(this.el); this.el.querySelector('h2')!.textContent = language() === 'en' && s.nameEn ? s.nameEn : s.name;
    const text = s[language()], box = this.el.querySelector<HTMLElement>('.tekst')!;
    if (box.dataset.van !== `${s.id} ${language()}`) { box.dataset.van = `${s.id} ${language()}`; box.replaceChildren(...text.map((line) => Object.assign(document.createElement('p'), { textContent: line }))); }
    const mis = this.el.querySelector<HTMLElement>('.mis')!; mis.hidden = !this.problem; mis.textContent = this.problem && `${t('storyFailed')} (${this.problem})`;
    const b = this.el.querySelector<HTMLElement>('[data-verhaal=stem]')!; b.hidden = !recordingOf(s); b.textContent = t(this.hush ? 'storyStop' : 'storyListen');
  }
}
