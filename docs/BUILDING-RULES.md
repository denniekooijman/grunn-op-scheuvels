# Rules for new buildings and shops

For everyone who adds something to the city, and for their AI assistant. Read this **before** you build: it is what a
pull request is checked against. How to build is in [NEW-AREA.md](NEW-AREA.md), the technical contract in
[ARCHITECTURE.md](ARCHITECTURE.md).

**Open an issue first** if you want an interior, a model file, a real company name or logo, or a shop for adults.

## 1. What you can send
- A model built in code (Three.js) in `landmarks/<name>/`, like the buildings that are already there.
- A render, picture or video is not a building. It can serve as an example to build from, if you made it yourself.
- No model files (Blender, `.glb`, `.fbx`) unless agreed in an issue. They are usually far too heavy and hard to review.

## 2. Style
- The building stands in its real place, with the real outline, height, windows and doors. Say what you estimated.
- A shop may have its own colours, neon and window display. The street, the neighbours and the weather stay as they are.
- The game provides the light, snow, fog and time of day. Don't add lights, a sky or post-processing of your own. Call the
  material of lit windows `window-lit`, and the game lights them.
- Put snow where it would lie: on ledges, roofs and awnings.
- It should look right at street level, from the ice, and in both daylight and dark.

## 3. Weight
The game has to run on a phone. A phone closes the page when it uses too much memory, so these are limits, not targets.

| | one building | one interior |
|---|---|---|
| triangles | 40,000 | 40,000 |
| draw calls | 8 | 20 |
| textures of its own, all together | 4 megapixels (one of 2048 × 2048) | 4 megapixels |
| files next to the code, all together | 500 kB | 500 kB |

- Most buildings in the game stay well below this. An ordinary house or shop front needs a few thousand triangles.
- Reuse the building kit, materials and textures of the nearest `landmarks/` folder. Shared textures don't count.
- No new packages, and nothing loaded from another website.
- Need more for a special building? Ask in an issue. A few existing models are over the limit; they are not the norm.

To measure, open the game with `?x=..&z=..`, wait until it has loaded, and paste this in the browser console with the `id`
of your landmark:

```js
(() => {
  let triangles = 0, calls = 0; const textures = new Map();
  spel.scene.getObjectByName('your-id').traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, list = [o.material].flat();
    calls += list.length; triangles += (g.index ?? g.attributes.position).count / 3 * (o.count ?? 1);
    for (const m of list) for (const t of Object.values(m)) if (t?.isTexture && t.image) textures.set(t.source.uuid, [t.image.width, t.image.height]);
  });
  return { triangles, calls, textures: [...textures.values()] };
})();
```

Add `&stil` to the address, or large textures show as 0 × 0: the game empties them after loading. The list includes
textures you share with other buildings.

## 4. Interiors
Most buildings don't need one. A lit window with something behind it already does a lot.

- The Groninger Museum (`game/src/museum/`) is the example: a separate space, away from the map, behind the front door.
- It must **not** load with the city. Import it only when the player comes near or goes in (`import('./...')`), and hide
  the city while the player is inside.
- Free its geometry and textures when the player leaves, so that several interiors don't pile up in memory. The museum
  does not do this yet.
- The door is now wired by hand in `game/src/main.ts`, for the museum only. That is why an interior starts with an issue.
- Send the outside first and the interior as a second pull request.

## 5. Company names, logos and brands
- A real company name, logo, slogan, house style or product brand is only allowed if **the company supplies it itself or
  gives permission**. That a shop really is there, or that you can see the sign from the street, is not permission.
- No permission? Use a made-up name and your own sign. Also avoid a name or logo that is clearly meant to look like the
  real one.
- Say in the pull request who gave permission and for what: a public link, or a comment by the company itself. Don't post
  private e-mails or personal data. The maintainer may ask for proof, and can decline or remove a name at any time.
- Permission covers what is in the pull request. It is no licence for others to reuse the name or logo; note that in
  `CREDITS.md`.
- Names of streets, bridges, public buildings and monuments are fine, and so is an old inscription that is part of the
  building.
- The same goes for other people's work: no copied artwork, posters, album covers, music, characters or packaging. No
  recognisable real people.
- Some facades and the museum exhibition already carry real names (see [CREDITS.md](../CREDITS.md)). They are no
  precedent for new ones.

## 6. For all ages
- Children play this. No nudity, sexual images or texts, explicit products, gore or hate.
- A shop for adults can only be there with a neutral front, window and products. Ask in an issue first.
- No real advertising: no prices, offers, web addresses or QR codes.

## Before you open the pull request
- [ ] It is one building or one place, in its own folder, and nothing else in the city changed.
- [ ] I measured it, and the numbers are in the pull request.
- [ ] `npm run bake && npm run build && npm test` passes in `game/`.
- [ ] I looked at it at street level by day and in the dark, and with `?kwaliteit=low`.
- [ ] Every real name, logo or brand has permission, or there are none.
- [ ] Nothing in it was copied from someone else, and new sources are in `CREDITS.md`.
- [ ] Screenshots are in the pull request, and I say what I estimated or did not check.

The maintainer has the last word, also on things that are not in this list.
