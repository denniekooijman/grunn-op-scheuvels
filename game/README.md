# The game

```sh
npm install
npm run bake          # reads ../data/out and writes public/world/ (not in git)
npm run dev           # http://localhost:5173
npm run build && npm test   # plays the game without a screen; -- --foto <folder> also takes screenshots
```

Controls: W or arrow up skates or walks, A and D steer, S brakes, shift runs or skates harder, space jumps, E steps on or
off the quay and reads a story board (pushing against the quay works too), drag with the mouse to look around (drag up to
see the spires), scroll zooms.

T changes the time of day, G toggles sound, M opens the map and Esc the menu. Touch screens get a thumb stick and buttons.

The geometry is cut into squares of 400 m (`PART` in `tools/bake.mjs`): `base.bin` with the ground heights, ice and bridges, and a
`part-*.bin` for each square. The game starts with what lies within 500 m and fetches the rest while you skate, nearest first
(`src/world/stream.ts`); after a jump on the map the picture stays covered until the surroundings are there. Collision data is
loaded in one go. `?stil` (tests and pictures) waits for the whole map, unless you add `&delen`.

While loading, the game already builds the landmarks, prepares shaders and city behind the loading
screen (`look.prepare`) and opens the start screen only when the picture runs smoothly; on 'Automatic' it also picks the
quality there. The bodies of the player and the people are prebuilt in `public/world/bodies-*.bin` (`tools/bodies.mjs`,
part of `bake`): bake again after changing a body in `look/`. Lanterns without a post get their wall or cable in
`src/lanterns.ts`; `npm test` checks that nothing floats.

`src/ui/` is everything on top of the 3D picture: start screen, menu, map, address search, signs and texts (Dutch and
English in `i18n.ts`; the game starts in Dutch for everyone). The menu has four parts (`TABS` in `src/ui/index.ts`), and
`src/ui/style.css` ends with the rules for phones, tablets, and large and curved screens. The starting spots are in `src/ui/spots.ts`. If a place or building changed, remake the stamps with
`npm run build && node tools/postzegels.mjs [id]` and build once more. For the portraits of the two main characters that is
`node tools/postzegels.mjs man vrouw`; `node tools/og.mjs` refreshes the link preview. The required attribution is shown
bottom right and in the menu.

The story boards at the landmarks: texts and places in `src/stories.ts`, the board itself in `src/storyboards.ts`, the
card in `src/ui/story.ts`. The spoken version is `../audio/verhalen/verhaal-<id>.mp3`; if the file exists, the read-aloud
button appears by itself (build again).

You can go into the Groninger Museum: `src/museum/` builds the exhibition "Bowie was hier" as you come near and takes you
at the front door (`door.ts`) to the halls, which lie far outside the map. Floor plan, hall texts and captions are in
`plan.ts`; `bake.ts` computes the light in the halls and `outside.ts` makes the banners and the stars on the tower. It is
a tribute made of own work only: don't add photos, recordings, lyrics, logos or copied costumes. The music per hall is in
`../audio/museum.ts`.

`npm run bot` (after `bake` and `build`, about 5 minutes) lets the test bot walk the whole map and writes
`bot-rapport/kaart.png`, `rapport.md` and `rapport.json`: numbered places with their position and how to reproduce them.
Options: `-- --cel 2 --minuten 180 --uit bot-rapport`.

`node tools/beeld.mjs <folder> [--q low] [--t schemer,nacht] [--only vismarkt,ijs] [--dist <folder>]` takes a picture from
27 fixed places and counts draw calls and triangles; with `--dist` you compare two builds from exactly the same spot.

`look/` and `landmarks/*/` are loaded automatically if they have an `index.ts`; if something is missing the game uses
`src/placeholder.ts`. Handy for testing: `?x=..&z=..&h=..` drops you anywhere without the start screen, and
`?kwaliteit=low` renders lighter.

## Putting it online (Cloudflare Workers, static files only)

Once, in the Cloudflare dashboard: **Workers & Pages → Create application → GitHub → your own repo**.

| field | value |
|---|---|
| Project name | the same as `name` in `wrangler.jsonc` |
| Build command | `npm run bake && npm run build` |
| Deploy command | `npx wrangler deploy` (already right) |
| Root directory (under Advanced) | `game` |

Cloudflare runs `npm ci` itself first. After that every change on `main` goes live by itself. To check locally the way
Cloudflare serves it: `npm run bake && npm run build && npx wrangler dev`.

- This site (scheuvels.grunn.cc) runs on the Worker `groningen-winter` with the build variable
  `SITE_URL=https://scheuvels.grunn.cc`. Your own version gets its own name in `wrangler.jsonc` and its own address.
- Name and text of the link preview are in `site.json`, the image in `public/og.jpg`. Put the site's address in `url`
  (or in the build variable `SITE_URL`); without an address a shared link shows no image. The name is also in the logo
  (`src/ui/logo.ts`).
- `public/_headers` also holds the Content Security Policy: the browser refuses scripts and connections to any address
  other than the site itself and Cloudflare's visitor counter. Does your own version need another address?
  Add it to that line.
- Caching: `public/_headers`. Cloudflare does not compress `.bin` files itself, so they are already gzipped.
