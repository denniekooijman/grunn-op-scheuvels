# Tasks

The starter tasks are [open issues](https://github.com/Luuk-Ros/grunn-op-scheuvels/issues). Comment on one to claim it.

## The big one: skating from the city to the Euroborg
[Issue #7](https://github.com/Luuk-Ros/grunn-op-scheuvels/issues/7). The map now follows the Oude Winschoterdiep to the stadium.
Still open:
1. The bridges at the ring road, Verlengde Winschoterdiep and Nanningapad were drawn from aerial photos: street-level photos would help.
2. Loading in parts: the geometry now comes in squares (`game/src/world/stream.ts`). The collision data (`world.json`) and the
   landmarks are still loaded in one go.
3. The new motorway tunnel beside the canal has no model of its own, and neither have the houses around the Cascadeplein and De Brink.
4. The Berlagebrug and the Oosterhavenbrug still use the generic bridge. The Sontbrug has its own model, drawn from one photo.
