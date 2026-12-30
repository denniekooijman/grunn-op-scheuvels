# Bridges at the start of the Eemskanaal

- `oosterhavenbrug.ts`: Oosterhavenbrug, between the Oosterhaven and the Eemskanaal. Wide bascule bridge with a closed white
  cellar pier, a control cabin on a stem and turquoise railings. Look at it from `?x=1130&z=-10`.
- `berlagebrug.ts`: Berlagebrug, over the Eemskanaal. Concrete bridge with a white leaf hung from two arms with a counterweight.
  Look at it from `?x=1800&z=-360`.
- `dek.ts`: building blocks for a road bridge whose deck rises and falls along its length.

`index.ts` provides the landmarks following the contract in `docs/ARCHITECTURE.md`. They replace the generic bridges of the same
name in `data/out/bridges.json`. You can walk over both and skate under them. They are always closed.

## Measured and estimated
- Measured: outline of the decks, lanes, footpaths and cycle paths (BGT), height along the deck (AHN), and the place of piers,
  posts, fenders, masts, cabin and landing stage (PDOK aerial photo).
- Drawn from photos: the shape and colour of the piers, arms, counterweights, cabin, masts and railings.
- Estimated: the underside of both decks, the thickness, the columns under the south side of the Oosterhavenbrug, the stairs, and the height of
  the lamps and barriers.
- Left out: advertising flags and signs.

Size: 11,112 triangles in 5 draw calls and 8,378 triangles in 4. No textures of their own.

## Sources
BAG, BGT, AHN and the aerial photo via PDOK, and photos on Wikimedia Commons (see `CREDITS.md`). Photos were only looked at.
Nothing from them is in the repo; all models are own work in code.
