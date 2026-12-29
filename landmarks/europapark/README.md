# Europapark: the Euroborg, the station and the offices around it

`index.ts` provides `landmarks` following the contract in `docs/ARCHITECTURE.md`. It uses the building kit of `../centrum/`.

| file | what |
|---|---|
| `stadion.ts` | The Euroborg: ribbed concrete facade with round windows, two rings of stands, roof, floodlights and pitch |
| `torens.ts` | The white concrete apartment towers De Stoker and De Brander: balconies on the water side, window strips on the square, blind ends with one column of slits |
| `omgeving.ts` | The concrete steps from the square down to the water (you can walk on them), the slanted light masts and the triangular building to the north |
| `sportcentrum.ts` | Sportcentrum Europapark: two stacked layers of ribbed cladding and glass. South of the walking area, so seen from the ice; the east side is a guess |
| `station.ts` | Station Groningen Europapark: three platforms, the underpass between slate walls, stairs, lifts, flat roofs on slanted legs, a train. Every stair and platform can be walked |
| `kantoren.ts` | Winschoterdiep 70 (leaning faces with orange bands), the Europatoren (red steel grid), Van Elmptstraat 2-14 (white fins) and the white triangular office at the station |

You can walk in. The square around the stadium lies halfway up the stands, so its gates lead straight onto the concourse,
from where you look down on the pitch. A railing keeps you off the stands and the pitch.

## Measured and estimated
- Measured: outlines (BAG), height of the square, roof and pitch (AHN), roof opening, pitch and place of the floodlights (aerial photo).
- Drawn from photos: the ribbed concrete, the round windows, the seats and the towers. The windows on the west and south-west
  sides follow photos; on the other sides the pattern is a guess in the same style.
- Measured from the aerial photo: solar panels, steps and light masts. Estimated: the ground floor of the triangular building.
- Inside, drawn from a photo: seats in sections with concrete stairs, white seats that spell a word, the green back wall with
  narrow windows, the roof trusses, dugouts and boards. The seats spell GRONINGEN and GRUNN instead of the club name, and the
  boards are plain colours. Which stand carries which word is a choice.
- Estimated: the number of rows, the gates, the kiosks and everything else on the concourse.
- Station, measured: platforms, roofs, stairs, lifts and walls (BGT), heights of platforms, tracks, roofs and the paths down to the
  underpass (AHN). Guessed: benches, machines, planting, the thickness of the roofs and the train, which has made-up colours. The stairs
  stand beside the lifts; how wide each part is follows the map data only roughly.
- Offices, measured: outline (BAG) and height (AHN). Drawn from photos: the rhythm of windows, bands and fins. The lean of Winschoterdiep 70
  is estimated from photos and AHN; sides without a photo repeat the others. No names or logos of the companies inside.
- There is no club logo, sponsor name or advertising, and there should not be without permission.

## Sources
BAG and AHN via PDOK. The PDOK aerial photo and photos on Wikimedia Commons (search "Euroborg") were only looked at as
reference; nothing from them is in the repo. All models and textures are own work in code.
