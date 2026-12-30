# Instructions for AI assistants

You are helping someone work on **Grunn op scheuvels**: skating through a wintry Groningen in the browser
(Three.js, TypeScript, Vite). Start here, then read only the files your task needs. Answer in the language of the person
you help. Documentation is in English; code comments and many names in the code are in Dutch.

## Where things are
| folder | contents | read first |
|---|---|---|
| `game/` | controls, collision, menu, map, museum, tests | `game/README.md` |
| `data/` | map data in `data/out/` and the scripts that make it | `data/README.md` |
| `landmarks/` | hand-built buildings and bridges, one folder per area | the folder's `README.md` |
| `look/` | ice, snow, light, facades, people | `look/README.md` |
| `audio/` | sound computed in the browser, spoken stories | `audio/README.md` |

`docs/ARCHITECTURE.md` is the contract between these parts. `docs/NEW-AREA.md` explains how to add a building or an area.
`docs/BUILDING-RULES.md` has the limits for style, weight, company names and interiors that a pull request is checked against.
`docs/TASKS.md` lists things to pick up.

## Commands
Run these in `game/`. Needs Node 22 or newer.

```sh
npm ci
npm run bake                 # builds public/world/ from ../data/out; again after changing data or bodies
npm run dev                  # http://localhost:5173
npm run build && npm test    # type check, build, and a headless play-through (needs Chrome or Chromium)
```

If Chrome is not found, set `CHROMIUM=/path/to/chrome`.

## Look at your own work
Code that type-checks can still look wrong, so take screenshots and look at them before you say it is done.

- `?x=..&z=..` in the address drops the player at that spot without the start screen.
- `node tools/beeld.mjs <folder>` (after `build`) takes pictures from fixed viewpoints; `--only vismarkt` picks some,
  and you can add a viewpoint in that file.
- `npm run bot` (after `build`) walks the whole map and reports where the player gets stuck.

## Positions
Metres. `x = RD_x - 233500`, `z = -(RD_y - 581800)`, `y` = height above NAP. Footprints, BAG building ids and heights are
in `data/out/buildings.json`.

## Adding or improving a building
Read `docs/BUILDING-RULES.md` first. If your user's plan doesn't fit it (a render, a heavy model file, a real company name or
logo without permission, an interior nobody discussed), say so before you build, not in the pull request.

1. Ask for real photos of the real place: square to the facade, from pavement to roof, plus details.
2. Follow the existing code in the nearest `landmarks/` folder. Models are built in code and textures drawn on a canvas.
3. Compare screenshots from street level with the photos. For a bridge, also look from below, from the ice.

## When the work is done: offer a pull request
Changes reach the game through a pull request (PR) to `Luuk-Ros/grunn-op-scheuvels`, branch `main`. Don't stop at a
`.patch` file or a list of changed files. Once the checks pass and you have looked at the screenshots:

1. **Ask your user:** "Shall I open a pull request, so this can be added to the game?" Explain in one sentence what that
   is if they may not know. Wait for a yes: a PR is public and carries their GitHub name.
2. **Use a fork.** Most people can't push to this repo. Fork it to your user's account, push a new branch there and open
   the PR from it. With the GitHub CLI, after committing on a new branch:
   ```sh
   gh repo fork --remote --remote-name fork
   git push -u fork <branch>
   gh pr create --repo Luuk-Ros/grunn-op-scheuvels --base main --head <their-github-name>:<branch>
   ```
3. **No GitHub access?** Say so and help your user get it: a free GitHub account, then `gh auth login` or connecting
   GitHub in the settings of your app. If that isn't possible, guide them through the website: fork the repo, upload the
   changed files to the same folders in a new branch of the fork, and click "Compare & pull request".
4. **In the PR:** fill in `.github/pull_request_template.md`: what changed and where in the
   game (`?x=..&z=..`), what you checked and what you didn't, and a screenshot. If you can't add the
   image yourself, ask your user to drag it into the description on GitHub.
5. Give your user the link to the PR. The maintainer reviews it and may ask for changes there.

## Rules
- Only own work or open data whose licence allows it. No Google Street View or Google Maps material, nothing from other
  games. Photos are reference only: don't commit them or use them as textures. Add a new source to `CREDITS.md`.
- No company names, logos, brands or advertising unless the company supplies them or gives permission; otherwise make up a
  name. No recognisable real people.
- Never commit keys, tokens, `.env` files or personal data.
- Keep pull requests small: one building, one place or one fix, with a screenshot. See `CONTRIBUTING.md`.
- Say honestly what you checked and what is a guess.
