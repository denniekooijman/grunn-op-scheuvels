# Map data

Scripts in `scripts/`, results in `out/`. Everything follows the contract in `docs/ARCHITECTURE.md`, in local metres.
To rebuild: `python data/scripts/fetch.py`, `build_core.py`, `build_rest.py` (Python 3.12 with the packages in
`requirements.txt`). Raw downloads go to `raw/` (about 1 GB, not in git).

## Sources and required attribution
| source | used for | licence | attribution |
|---|---|---|---|
| 3DBAG (release with reference date 2026-12-14) | buildings in 3D | CC BY 4.0 | **© 3DBAG by tudelft3d and 3DGI**, with a link to https://docs.3dbag.nl/en/copyright/ and a note that the data was modified |
| Municipality of Groningen, open data | trees, street lamps | CC BY 4.0 | **Trees and lighting: Gemeente Groningen (CC BY 4.0), adapted** |
| BGT via PDOK | water, streets, bridge decks, jetties | CC0 | not required |
| AHN4 via PDOK (surveyed 2020-2022) | ground level, height of bridge decks | CC0 | not required |
| BAG via PDOK (Kadaster) | addresses, year built, moorings | public domain | not required |
| National Road Database via PDOK (Rijkswaterstaat) | street names | CC0 | not required |

The two lines in bold must be visible in the game (3DBAG asks for bottom right on a map).

## Good to know
- The map runs along the Oude Winschoterdiep to the Euroborg (`EUROBORG` and `CUT` in `scripts/area.py`). The motorway next to
  it dives under the canal in a tunnel; the height data (2020-2022) is older than that tunnel.
- Around the Euroborg the map also covers the Europapark, its station and the Europatoren (`EUROPAPARK`, `PERRONS`, `EUROPATOREN`). The
  paths to the station underpass lie below the ice level. Ground is never lower than the ice, except inside `VERDIEPT` (`low` in `terrain.json`).
- The ice also runs along the Eemskanaal to just past the Sontbrug, and the map covers the Sontweg between the city and that bridge
  (`CUT` and `SONTWEG` in `scripts/area.py`). All sources are fetched up to RD x 236200 (`BB` in `scripts/common.py`).
  East of the bridge the ground model has a gap under the ramp; there the surface model is used (`OPRIT`).
- South of the station Europapark the map covers the offices at the Kempkensberg with their garden (`DUO` in `scripts/area.py`). The
  Sterrebos park next to it is left out on purpose.
- `buildings.json`: `back: 1` marks a building just behind the first row (within 25 m of it, or within 45 m of the area). It fills the view between houses; you cannot
  walk around it. Underground car parks and cellars in the BAG have no height in AHN and are left out.
- The deck of the Van Julsinghabrug is raised in the game (`OPGETILD` in `scripts/build_core.py`): the real one is too low to
  duck under and there is no room to walk around it.
- The ice is at NAP +0.53 m, the target level of the Eemskanaal water system. It is one continuous surface under all bridges.
- `bridges.json` has extra fields: `headroom` (metres between ice and underside), `endsY` (road height at both ends),
  `clearanceSource` and `deckSource`. The headroom is a choice of the game, not a measurement (see
  `scripts/build_core.py`). **A 1.8 m skater does not fit under many bridges**: see `headroom`.
- Visserbrug and Kattenbrug have no deck in BGT; their shape is derived from AHN.
- The GLB tiles use `KHR_mesh_quantization` for the normals (Three.js reads that as is). Attribute names become lower case
  in Three.js: `_building`, `_surface`. Y is height in NAP.
- `buildings.json`: `src: "extrusie"` means a block from the BAG outline, because 3DBAG has no model. Underground garages
  are left out.
- `surfaces.json` is cut per 200 m tile (field `tile`), otherwise triangulation is slow. Extra kinds: `yard` (yards and
  courtyards) and `ice-far` (water beyond the barriers: draw at `iceY`, not skateable).
- Extra files: `walkable.json` (ground and bridge decks without buildings), `ground.json` (outline of all ground),
  `addresses.json` (`{ street: [[house number, postcode, x, z, index in buildings.json or -1 for a mooring], ...] }`).
- `streets.json` also has names of waters: `kind: "water"`, a single point instead of a line.
- `trees.json` and `lamps.json` have `y` (ground level). Lamp kinds: `mast`, `wall` (on a facade), `span` (hung above the
  street). Tree heights are the middle of the municipality's height class.
- `obstacles.json`: `boat` is an official mooring from BAG with the height from AHN, so the place is right but the shape
  is a block.
- Where water, bridges or buildings hide the ground, the height is filled in from the surroundings.
