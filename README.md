# Grunn op scheuvels

> 🇳🇱 Moi! Liever Nederlands? Lees de [Nederlandse versie](README.nl.md). Issues en pull requests mogen ook gewoon in het Nederlands.

**Skate across the frozen canals of Groningen and walk through the snow in the city centre. A 3D game in your browser.**

### ▶ [Play it: scheuvels.grunn.cc](https://scheuvels.grunn.cc)

![Scenes from the game](docs/beeld/trailer.webp)

The city is built from Dutch open map data, with landmarks and bridges recreated by hand in code: the Martinitoren,
the Forum, Der Aa-kerk, the Grote Markt and more. Three.js, TypeScript and Vite. Desktop and phone, Dutch and English.
(*Scheuvels* is the Gronings word for skates.)

**A project by people and AI together.** Much of the game was written with Claude, directed by its maker. That is also
how we hope it grows: you bring the idea, the photos of your street and a
critical eye, your AI assistant helps you build it. No coding experience? Give it a try.

## Run it yourself
Needs Node 22 or newer.

```sh
cd game
npm ci
npm run bake    # builds public/world/ from ../data/out
npm run dev     # http://localhost:5173
```

`npm run build && npm test` plays the game headlessly (needs Chrome or Chromium; set `CHROMIUM=/path/to/chrome` if needed).

## Join in
- Pick up a [good first issue](https://github.com/Luuk-Ros/grunn-op-scheuvels/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22),
  or help with the big one: **skating to the Euroborg stadium** ([docs/TASKS.md](docs/TASKS.md)).
- How to contribute: [CONTRIBUTING.md](CONTRIBUTING.md)
- How the parts fit together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Adding an area: [docs/NEW-AREA.md](docs/NEW-AREA.md)
- Rules for new buildings and shops: [docs/BUILDING-RULES.md](docs/BUILDING-RULES.md)

Forking to make your own city or version is welcome too. The documentation is in English. Code comments, many names in
the code and the in-game story recordings are in Dutch.

## Working with an AI assistant
Any coding assistant that can read the repo and run commands should be able to help you.

**🤖 Point your AI here: [AGENTS.md](AGENTS.md).** It tells your assistant where everything is, how to check its own work
and what the rules are. Open the repo with your assistant and tell it what you want to build. This is what worked here.

**1. Collect photos of the building.** Real photos of the real place work best.
- Take them yourself: stand as square to the facade as you can, get the whole front from pavement to roof, and add a
  few close-ups of windows, doors and lettering. A straight-on photo works far better than a slanted street view.
- Or use freely licensed photos, for example from Wikimedia Commons, and check the licence.
- Don't use Google Street View or other photos you have no right to use.
- Photos are reference only. Don't commit them and don't use them as textures.

**2. Give the assistant the facts, not only the picture.** The footprint and building id are in
`data/out/buildings.json`, with ground, eave and top height. The position in the game is `?x=..&z=..` in the address.

**3. Ask for one building at a time,** then let it look at its own work. For example:

> Read `docs/ARCHITECTURE.md` and `landmarks/pleinen/README.md`. Rebuild the building at Vismarkt … from the attached
> photos, in code, following the existing facades. Run `npm run bake`, take screenshots in the running game from street
> level, compare them with my photos and keep improving until they match. Then run `npm run build && npm test`.

**4. Check it yourself.** Walk around it, look up at it, and for a bridge also look from below, from the ice. Expect a
few rounds. Say concretely what is wrong ("the windows are too wide", "the gable is a stepped gable").

**5. Let your assistant open the pull request.** That is how your work gets into the game. When you are happy with it, say:
"Open a pull request to Luuk-Ros/grunn-op-scheuvels." You need a free GitHub account that your assistant can use;
[AGENTS.md](AGENTS.md) tells it how, and what to do without access. Keep it small: one building or one fix, with a
screenshot.

`node tools/beeld.mjs <folder>` (in `game/`) makes pictures from fixed viewpoints, and `npm run bot` walks the whole map
and reports where you get stuck.

## Folders
| folder | contents |
|---|---|
| `game/` | the game: controls, collision, menu, map, museum |
| `data/` | map data of the centre and the scripts that make it |
| `landmarks/` | hand-built buildings and bridges |
| `look/` | ice, snow, light, facades, people |
| `audio/` | sound (computed in the browser) and spoken stories |

## Licence
- Code: [MIT](LICENSE).
- Own models, textures, texts and images: [CC BY 4.0](LICENSE-CONTENT.md).
- Map data and materials by others keep their own licence, see [CREDITS.md](CREDITS.md). **© 3DBAG by tudelft3d and 3DGI.**
- Spoken stories: [separate terms](audio/verhalen/LICENSE.md).

Your own version: put your own address in `url` in `game/site.json`. The name is in that file, in
`game/public/manifest.webmanifest`, `game/index.html` and `game/src/ui/logo.ts`. Hosting: [game/README.md](game/README.md).
