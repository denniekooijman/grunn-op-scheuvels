// Phones close a page that uses too much memory, open it again by themselves, and give up after the second time.
import * as THREE from 'three';
import { store } from './ui/i18n';

/** True when the previous visit ended without a goodbye while the game was on the screen: the browser closed it. */
export function crashedBefore(): boolean {
  const crashed = store.get('bezig') === '1', mark = () => store.set('bezig', document.hidden ? '' : '1');
  // A page in the background may be cleared away at any moment; that is no crash.
  mark(); document.addEventListener('visibilitychange', mark);
  addEventListener('pagehide', () => store.set('bezig', '')); addEventListener('pageshow', mark);
  return crashed;
}

/** Hands the large drawn textures to the video card and empties the canvases they were drawn on, which saves well over 100 MB. */
export function freeCanvases(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const found = new Map<HTMLCanvasElement, Set<THREE.Texture>>();
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material; if (!m) return;
    for (const one of Array.isArray(m) ? m : [m]) for (const t of Object.values(one)) {
      if (!(t instanceof THREE.CanvasTexture)) continue;
      const c = t.image as HTMLCanvasElement; if (c.width * c.height < 512 * 512) continue; // the small ones are redrawn, such as the house plate
      const l = found.get(c); if (l) l.add(t); else found.set(c, new Set([t]));
    }
  });
  for (const [c, list] of found) { for (const t of list) renderer.initTexture(t); c.width = c.height = 0; }
}
