# Sontbrug

The bridge that carries the Sontweg over the Winschoterdiep: a long concrete approach from the west and a double-leaf
bascule bridge between two large piers. `index.ts` provides the landmark following the contract in `docs/ARCHITECTURE.md`.
It replaces the generic bridge of the same name in `data/out/bridges.json`.

You can walk over it from the Sontweg and skate under it. The bridge is always closed.

## Measured and estimated
- Measured: outline, width and length of the deck, footpath, cycle path and road (BGT), height along the deck (AHN), the place and shape of the
  fenders (PDOK aerial photo).
- Drawn from a photo supplied by a contributor: the leaves, the dark red cycle path on the north side, the lanes, the railings.
- Estimated: the underside, the thickness of the deck, the round of piers under the approach, barriers and lamps.
- Simplified: where the approach is too low to skate under, it is closed off.

The map ends about 45 m past the bridge, on the eastern ramp. That ramp is ground, not part of this model (`OPRIT` in
`data/scripts/area.py`).

Size: 21,252 triangles, 4 draw calls, no textures of its own.

## Sources
BAG, BGT, AHN and the aerial photo via PDOK, plus one photo that was only looked at. Nothing from them is in the repo;
all models are own work in code.
