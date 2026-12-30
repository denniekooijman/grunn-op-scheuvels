# Sound

All sound effects and music are computed in the browser from noise and sine waves (Web Audio), with no recordings or
samples by others. The bell melody is our own, not the real carillon music of the Martinitoren. The only recordings are
the spoken stories in `verhalen/`. No extra packages.

- Skating: gliding, pushing off, setting down a blade, turns, braking.
- Walking: footsteps in snow and on the planks around a low bridge, jumping, stepping on or off the quay.
- Surroundings: gusts of wind (stronger on open ice and outside the centre), wind from your own speed, distant winter
  birds, canal ice creaks and faint distant skaters while on the ice, an echo and muffled outside sound under bridges.
- City: distance-aware city hum (warmer and brighter near Hoofdstation), bicycle bells in the city centre, murmur on the
  Grote Markt, Vismarkt, Nieuwe Markt / Forum, Hoofdstation and Euroborg, and pubs (Drie Gezusters, Poelestraat,
  Peperstraat, Pintelier, A-Kerkhof / Hoge der A) with the odd clink of a glass.
- Martinitoren: a carillon every quarter of the real clock, hour strikes on the hour, and once shortly after the start.
  Fades out smoothly to silence beyond `BELL_RANGE` (650 m), so it is silent outside the inner city (such as at Euroborg).
- Groninger Museum: its own piece in every hall (`museum.ts`), with a crowd at the stage that cheers louder when you
  jump. All original, no music by Bowie; outside goes quiet.

## On, off, volume (for the menu)

```ts
import { sound } from '../../audio';
sound.toggle();              // or sound.on() / sound.off()
sound.setVolume(0.5);        // 0..1
sound.enabled; sound.volume;
sound.onChange(({ enabled, volume }) => { /* update the button */ });
```

The choice is remembered. On an iPhone the sound also plays in silent mode (`navigator.audioSession`, iOS 16.4 and
later), and music from other apps then pauses; not when sound is off in the game. Nothing happens with sound until the
player enters the game (`sound.enter()` from that tap; `sound.leave()` on the start screen), so music from other apps is
not paused before that. The browser only allows sound after a click, key or tap. It fades in over about six seconds once
`sound.update` has been called smoothly for a while, and fades out when that stops (start screen).

## Wiring it into the game

Once per drawn frame while playing (not on the start screen), after `character.update`:

```ts
const floor = collision.floor(shown.x, shown.z, shown.y);
sound.update(dt, { ...player.state, position: shown, camera, feet: character.feet, ground: floor.kind, covered: floor.ceiling < Infinity });
```

The positions of the tower and the pubs are at the top of `engine.ts`. `node audio/tools/demo.mjs out.wav` (after
`npm install` in `game/`) renders a listening sample without a screen and checks that every part is audible and nothing
gets stuck.
