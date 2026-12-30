# look/: winter atmosphere, ice, facades and people
Entry point for the game: `index.ts` (follows the contract in `../docs/ARCHITECTURE.md`). Example of everything together:
`demo/index.ts`.

- `npm i && npm run dev` opens the demo; `?t=ochtend|middag|schemer|nacht`, `?q=high|medium|low`, `?view=achter|voor|zij|kade`.
- `npm run shot -- index out.jpg "t=schemer" 5` takes a screenshot without a graphics card (needs Playwright installed globally).

## What the game needs to know
- `createLook({renderer, scene, camera, quality, time?, iceY?})`. Per frame: `player.update`,
  `look.tracks.update(player.feet, mode)`, set the camera, `look.update(dt, t, focus)`, `look.render()`. The reflection is
  drawn in `render()`. No own lights, fog or toneMapping.
- Meshes with `materials.ice` are looked up every 60 frames; all at one height.
- Vertex colour: facade = brick colour, roof = tile colour (grey becomes slate), other = tint with white as neutral.
- `turn` in rad/s, positive = left. `duck` 0..1, `climb` 0..1 or null; the game moves the character itself.
- Put a kerb (12 cm) between `road` and `snow`, otherwise the transition is a hard line.
- `look.setShore(water.json)` = more snow along the quays. `look.skipReflection(o)` saves drawing work.
- Building the character and people takes 1 to 3 s together; do that behind the loading screen.
- City light (`src/city-light.ts`): lanterns, shop windows and low windows share one light map, so there are no point
  lights. `look.setCity()` makes that map; it also knows the distance to the facade and where snow or street is.
- `look.dress()` gives panes with material `window-lit` a room, shop window or stained glass and reports their light
  (`src/windows.ts`).
- `look.pace(ms)` adapts the sharpness to the graphics card; when time is short, shadow and reflection refresh in turn
  (`src/post.ts`).
- Houseboats, string lights and chimney smoke: `src/dressing.ts`. Boats have three levels of detail; build loose shapes
  once and clone them to save loading time.
- `addSnowCap(material, {amount})` puts snow on everything that points up, landmarks too.

## Known limits
- Measured on an M1 (1792×1344, 2026-12-26): high 18 to 25 ms per frame with adapted sharpness, 40 ms at full sharpness;
  medium 24, low 12.
- All facades count as front facades, so side and back walls get windows and doors too.
- On 'low' the light spots in the ice are invented; they don't belong to real windows.

Everything is own work or made in code, except the shared Poly Haven CC0 texture sets in `../game/public/tex/`.

## People in our own style
- `createCharacter({ who: 'man' | 'vrouw' })`: the two main characters, `PLAYERS` in `src/character-body.ts`, colours in
  `WARDROBE` (`src/character.ts`).
- A body is a `BodySpec`: `top: 'trui'` with a `motif`, `breeches`, `hat: 'punt' | 'pet' | 'baret'`, `shawl`, `beard`,
  `hair: 'los'` and `face` (place in `FACES`: nose, jaw, chin, brows, eyes, freckles). The seven passers-by are in `BODIES`
  in `src/people.ts`.
- Knitting patterns (Peerd van Ome Loeks, Martinitoren, star) are stitches in `src/knitting.ts`. The pattern is in the
  material kind (20 and up), so everyone keeps sharing one material.
- After every change to a body: `npm run bake` in `game/`, otherwise the game builds the bodies while loading.
- Eierbal stalls: `createStalls`; sugar beet sled and lantern: `src/groningen.ts`.
