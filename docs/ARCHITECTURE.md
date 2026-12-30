# Architecture: how the parts fit together

`game/` loads everything else. This file is the contract; the game follows it. If your part needs something different,
say so in your pull request and in your own folder's README.

## Shared conventions
- Metres. Local origin RD (EPSG:28992) x=233500, y=581800. `x = rdX - 233500`, `z = -(rdY - 581800)`, `y = NAP height`.
- Three.js (0.17x or newer, ES modules), TypeScript, Vite. Import as `import * as THREE from 'three'` and
  `three/addons/...`. Discuss new runtime dependencies first.
- Angles in radians, `rotationY` as in Three.js. Colours sRGB hex. Everything is our own work or open data; list the source.
- Every folder is optional for the game: if it is missing, a placeholder is used.

## data/ -> `data/out/`
JSON polygons are `{ "outer": [[x,z],...], "holes": [[[x,z],...]] }`, local metres, ring not closed. Round to cm.

| file | contents |
|---|---|
| `manifest.json` | `{ version, bounds:{minX,minZ,maxX,maxZ}, iceY, files:{...}, sources:[...] }` |
| `water.json` | `[{ id, name, outer, holes }]` skateable ice. Continuous UNDER bridges: do not cut at the bridge deck. Boats and piers are holes or go in `obstacles.json` |
| `terrain.json` + `terrain.bin` | `{ x0, z0, cell, nx, nz }` and a little-endian Int16 grid in cm NAP, row by row (z then x). Ground level only, no buildings; the diep filled with quay height, not water level. cell 2 m is fine |
| `surfaces.json` | `[{ kind:"road"\|"cycle"\|"pavement"\|"square"\|"grass"\|"rail"\|"quay", outer, holes }]` |
| `bridges.json` | `[{ id, name, outer, holes, deckY, clearanceY, axis:[[x,z],[x,z]], width }]` `clearanceY` = underside NAP. axis = along the road |
| `buildings.json` | `[{ id, outer, holes, ground, eave, top, tile, year? }]` footprints, used for collision and to hide a building when a landmark replaces it. `id` = BAG pand id, digits only |
| `tiles/<tile>.glb` | 3DBAG LoD2.2 meshes per 200 m tile, geometry already in local coordinates. One mesh with vertex attribute `_BUILDING` (float, index into buildings.json) and `_SURFACE` (float, 0 roof, 1 wall) |
| `streets.json` | `[{ name, line:[[x,z],...] }]` for the street name sign |
| `trees.json` | `[{ x, z, h }]` |
| `lamps.json` | `[{ x, z }]` |
| `obstacles.json` | `[{ kind:"boat"\|"pier"\|..., outer, y0, y1 }]` |

Ship early and partial: water + buildings footprints first is already very useful.

## landmarks/*/ -> `index.ts`
Every `landmarks/*/index.ts` is loaded automatically.
```ts
import * as THREE from 'three';
export interface Landmark {
  id: string;                       // 'martinitoren'
  name: string;                     // 'Martinitoren', shown to the player
  replaces: string[];               // BAG pand ids (digits only) whose 3DBAG mesh is hidden
  position: [number, number, number]; // local x, y (NAP ground or, for bridges, 0), z
  rotationY: number;
  build(ctx: { quality: 'low'|'high' }): THREE.Object3D; // model around its own origin, real metres
  // Optional collision, in LOCAL WORLD coordinates (not model space). Without it the replaced footprints are used.
  colliders?: { outer: [number, number][]; y0: number; y1: number }[];
  // Bridges only: replaces the generic bridge with this id/name in data/out/bridges.json
  bridge?: string;
  walkable?: { outer: [number, number][]; y: number }[]; // decks you can walk on
}
export const landmarks: Landmark[];
```
Budget per landmark: at most about 40k triangles (Martinitoren 80k), at most 8 draw calls (merge per material). Bridges must be
closed solids: undersides and arches are visible from the ice. Lit windows: a material named `window-lit`.
All limits, also for textures and interiors: [BUILDING-RULES.md](BUILDING-RULES.md).
Textures: generate on a canvas, or ship files next to the code and use `new URL('./x.webp', import.meta.url).href`.

## look/ -> `index.ts`
```ts
export interface LookContext { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; quality: 'low'|'high'; }
export interface Look {
  materials: { ice: THREE.Material; snow: THREE.Material; road: THREE.Material; quay: THREE.Material;
               wall: THREE.Material; roof: THREE.Material; bridge: THREE.Material };
  // called each frame before render; focus = player position
  update(dt: number, elapsed: number, focus: THREE.Vector3): void;
  // draws the frame, including post-processing. If absent the game calls renderer.render
  render?(dt: number): void;
  resize?(w: number, h: number): void;
}
export function createLook(ctx: LookContext): Look;       // adds sky, lights, fog, snowfall to the scene
export function createCharacter(o?: { who?: 'man' | 'vrouw' }): {   // the two main characters
  object: THREE.Object3D;            // origin between the feet, faces -z, about 1.8 m tall
  update(dt: number, s: { mode:'skate'|'walk'; speed:number; turn:number; grounded:boolean; braking:boolean; pushing:boolean;
    duck:number /* 0..1, low bridge */; climb:number|null /* 0..1 while stepping on or off the quay */ }): void;
};
```
Optional extras: `materials.pave`, `materials.coping`, `look.setTime(name, seconds)`, `look.setQuality(q)`, `look.tracks.update(feet, mode)`,
`createTrees([{x,y,z,h}])`, `createLamps([{x,y,z}])`, `createPeople(paths, stands)` with paths `{ line:[x,y,z][], mode:'skate'|'walk', closed, busy }[]` and `stands` for people who stand still;
each returns `{ object, update?(dt, focus) }`. The precise types are in `game/src/contract.ts`.

City light and dressing (all optional): `look.dress(object, groundAt)` turns `window-lit` panes into rooms and returns the light they give;
`look.setCity(...)` bakes lamps, windows and facades into one light map for the whole city (after everything is placed, before the first frame);
`look.pace(ms)` takes the real frame time in and returns whether the sharpness can still adapt; only when it cannot does the game step down a quality;
`openShops` turns houses on the shopping streets into shops (before `dress`), `createShopfronts` hangs up name boards and awnings.
`createBoats`, `createFestoons`, `createSmoke` and `createStreetProps` draw what `game/src/dressing.ts` has placed.

Geometry the materials get: `ice` and `snow` flat ground, uv = world x,z in metres; `wall`: uv = metres along the wall and
metres above ground, uv.x starts at 0 per facade; vertex attributes `aSeed` (0..1 per building), `aLen` (facade length) and `aTop` (eave height above ground), vertex colour = facade
colour; `roof`: uv in metres, normal attribute; `quay`/`bridge`: uv in metres. Materials must work with `vertexColors`.

## audio/ -> `index.ts`
Exports `sound`: `on()`, `off()`, `toggle()`, `setVolume(0..1)`, `enabled`, `volume`, `onChange(fn)` for the menu, and
`update(dt, frame)` which the game calls once per drawn frame. All sound effects and music are synthesized; see `audio/README.md`. Spoken stories are recordings in `audio/verhalen/`.

## Units of the player
Ice at `iceY` (NAP, about +0.5 m). Skating max about 9 m/s (32 km/h), walking about 2 m/s, running 4.5 m/s. Player radius 0.35 m, height 1.8 m.
Playable box: about x -1000..1000, z -900..1000, exact in `manifest.json`.
