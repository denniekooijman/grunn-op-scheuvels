# Landmarks along the canals

`index.ts` provides 48 landmarks following the contract in `docs/ARCHITECTURE.md`. Together they replace 75 BAG buildings.

| file | what |
|---|---|
| `museum*.ts` | Groninger Museum: golden tower, west, east, square and the footbridge (H.N. Werkmanbrug) |
| `station*.ts` | Main station (main building, east, west) and the Peerd van Ome Loeks |
| `pakhuizen*.ts` | Facades and warehouses Hoge der A 5 to 35 and Lage der A 1 to 33 |
| `noorderhaven*.ts` | Seven rows of ships in the Noorderhaven, two ships in the A, warehouses Engeland and Albion, Hoek van Ameland |
| `bruggen*.ts` | Seventeen bridges of the ring, with a real underside |
| `kit.ts`, `types.ts` | Shared building blocks |

## Bridges: height above the ice
The height of the deck is measured (AHN). The headroom underneath is a **choice of the game, not a measurement**: you go
around at the Eelder-, Maagden-, St. Jans- and Museumbrug (1.0 m), you duck under the A-, Bonte-, Visser-, Plantsoen-,
Katten-, Poele- and Steentilbrug (1.65 m), and the others are roomy (about 1 m below the deck).

**Walking around.** At the Eelder-, Maagden-, St. Jans- and Museumbrug the wall, railing and mooring posts are open where
the planks and carpet are. Those places are `RAMPS` at the top of `bruggen-kit.ts`, taken from
`game/public/world/world.json`. If `npm run bake` moves a plank, adjust `RAMPS`. The test "klunen om lage bruggen" checks
that the routes stay clear; the mooring-post checks verify that the posts left beside the Eelderbrug and Maagdenbrug
ramps still stop a skater.

## Double boats
All 94 moorings from `obstacles.json` in the Noorderhaven (x -365 to -130, z -412 to -255) coincide with the rows of ships
here. Skip them for drawing and collision. Number 213 also touches the Eelderbrug and number 218 the Oosterbrug.

## Measured and estimated
- Measured: floor plans, eave and ridge heights, deck heights of the bridges and the position of the rows of ships.
- Drawn from photos: facades, colours and ornaments. Facades in `pakhuizen.ts` starting with `guess` had no good photo.
- The ships are types that fit, not portraits of the ships that lie there now.
- The Visserbrug is missing from the newest aerial photo and was made from older photos.
- The sculpture on the station facade is simplified, and the NS logo is left out.

## Sources
All models and textures are own work in code. There are no photos or models by others in them.

| source | used for | licence |
|---|---|---|
| BAG and BGT via PDOK | floor plans, water, bridge decks | public domain / CC0 |
| AHN via PDOK | heights | CC0 |
| Aerial photo via PDOK | measuring and checking | CC BY 4.0 (not included) |
| Wikimedia Commons | looked at as reference only | differs per photo (not included) |
