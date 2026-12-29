# Oosterhaven

The old harbour on the east side of the centre, and the two bridges on the way to the Euroborg.

| file | contents |
|---|---|
| `pakhuizen.ts` | Oosterkade 2 (1878), Trompkade 8 (1904), Albino (1916), the Graansilo |
| `herenhuizen.ts` | Oosterhaven 1–6 and 7–12 (1906–1907), drawn house by house |
| `bruggen.ts` | Griffebrug with the two blue artworks, Van Julsinghabrug; built with `../diep/bruggen-span.ts` |
| `hulp.ts` | a coordinate frame along a row of facades, windows by their corners |

Footprints and heights come from the BAG and AHN (`data/out/buildings.json`), the bridge decks from the BGT.
Facades follow photos; the files are listed in `CREDITS.md`. The facade of Oosterhaven 1–6 was measured on a photo taken
square to it, the other facades were read from photos at an angle.

Guesses: the sides and backs that are on no photo (they repeat the side that is), the underside of both bridges and the
row 7–12 to within about 30 cm. The Van Julsinghabrug lies lower in reality; the game lifts the deck so you can skate under it.
The painted name on Albino is the historic one. The logo of the present restaurant in the Graansilo was left out.

Look: `node tools/beeld.mjs <folder> --only oosterkade,trompkade,albino,graansilo,oosterhaven-1,oosterhaven-7,griffebrug-ijs,julsinghabrug`.
