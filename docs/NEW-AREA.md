# Adding an area (example: the Euroborg)

The game is now built around one area: the canal ring and the city centre. A second area is possible, but it is more
than a setting. This guide was derived from the code; **a new area has not yet been tried from start to finish.**

## First choose a route
| route | when | work |
|---|---|---|
| A. Add a building | the place is already inside the map | small |
| B. A separate map of another area | the place is outside it, like the Euroborg | large |
| C. Enlarge the map of the centre | you want to get there from the city, as to the Euroborg | large |

The Euroborg was added by route C: the steps of B with a larger rectangle (now x 232400 to 236200, y 580200 to 582900),
keeping the origin, starting spots and landmarks of the centre. The numbers for the Euroborg below are for a separate map.
See also [TASKS.md](TASKS.md).

## A. Add a building
Read [BUILDING-RULES.md](BUILDING-RULES.md) first: style, weight, company names and interiors.

1. Make `landmarks/<name>/index.ts` that exports `landmarks`. The folder is loaded automatically. The shape is described
   in [ARCHITECTURE.md](ARCHITECTURE.md); `landmarks/centrum/` is a good example.
2. Find the BAG building ids your model replaces in `data/out/buildings.json` and put them in `replaces`.
3. `npm run bake && npm run dev` in `game/`, and go there with `?x=..&z=..` in the address.
   Local coordinates: `x = RD_x - 233500`, `z = -(RD_y - 581800)`.

## B. A new area
Work on your own fork or branch: you replace the map of the centre.

### 1. Make the map data
```sh
python -m venv .venv && . .venv/bin/activate
pip install -r data/requirements.txt
python data/scripts/fetch.py         # raw data into raw/
python data/scripts/build_core.py    # water, bridges, buildings
python data/scripts/build_rest.py    # ground, streets, trees, lamps, addresses
python data/scripts/preview.py       # picture to check: raw/prev.png
```

Change these fixed values first:

| file | what | for the Euroborg |
|---|---|---|
| `data/scripts/fetch.py` `BB` and the pieces `x0, x1` / `y0, y1` for AHN | rectangle to fetch (RD) | for example `(234900, 580200, 235900, 581200)` |
| `data/scripts/common.py` `BB`, `OX`, `OY` | the same rectangle; new origin in the middle | `OX, OY = 235400, 580700` |
| `data/scripts/common.py` `raster()` | raster size `(4600, 5000)` = height and width of `BB` in half metres | `(2000, 2000)` |
| `data/scripts/build_core.py` `load3d()` | filter on a fixed rectangle | your new rectangle |
| `data/scripts/bruggen.json`, `KLUNEN` and `BUKKEN` in `build_core.py` | the bridges with their place, and where you go around or duck under | your own list (may be empty) |
| `data/scripts/area.py` `ICE_Y`, `CUT`, `STATION` | water level, cut-offs of side canals, extra area | your own values |

Delete `raw/` when you change the rectangle: existing downloads are skipped.

### 2. The water: this is the real work
`area.py` takes the largest connected water as the rink and expects it to be a **ring around a piece of land** (the city
centre). At the Euroborg it is not. You have to change `ice()` and `build_area()` yourself, for example by giving the
walkable rectangle instead of the island in the ring, and base the buildings in `outer_row` and the walkable area in
`build_rest.py` on it. The game puts the player on the ice at the start (`player.placeOnIce` in `game/src/main.ts`), so
provide some water or a laid rink, or start on land.

### 3. Replace the content of the centre
These point at places in the centre:

| file | contents |
|---|---|
| `game/src/ui/spots.ts` | starting spots (the first one is where you begin) |
| `game/src/stories.ts` | story boards |
| `game/src/dressing.ts` | stalls, boats, lights |
| `game/src/lanterns.ts` | exceptions for street lanterns |
| `game/src/museum/door.ts` | museum entrance |
| `game/tools/drive.mjs` | the tests drive over fixed places and have to change too |
| `landmarks/*` | remove the folders of the centre |

### 4. The stadium itself
If 3DBAG has a model of the stadium, it comes with the map data. For stands, floodlights and the green facade, make a
landmark (route A). Club logos and sponsor names are trademarks: don't copy them without permission
([rules](BUILDING-RULES.md)).

### 5. Check
```sh
cd game && npm run bake && npm run build && npm test
npm run bot    # walks the whole map and reports where you get stuck
```

Keep the attribution for 3DBAG and the municipality on screen (`game/src/ui/`), and update `CREDITS.md`.
