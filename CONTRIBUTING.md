# Contributing

Working with an AI assistant? Point it at [AGENTS.md](AGENTS.md). It can open the pull request for you.

1. Pick an [issue](https://github.com/Luuk-Ros/grunn-op-scheuvels/issues) or open one with your idea. For anything big,
   say what you are going to do first, so nobody does the same work twice.
2. Fork the repo and keep your pull request small: one building, one place or one fix at a time. Add a screenshot.
3. Check in `game/`: `npm run bake && npm run build && npm test`.
4. Adding a building, shop or interior? Read [docs/BUILDING-RULES.md](docs/BUILDING-RULES.md) before you start: style,
   weight, company names and interiors.
5. Push to a branch in your fork and open a pull request to `main` here. Please don't send loose patch files.

Rules:
- Only your own work, or open data whose licence allows it. No photos as textures, no models taken from Google Maps or
  other games. New source? Add it to `CREDITS.md`.
- No company names, logos, brands or advertising unless the company supplies them or gives permission. Otherwise use a
  made-up name. No recognisable real people.
- By sending a pull request you license your contribution like the rest (code MIT, own content CC BY 4.0).

A pull request that touches the build, dependencies, scripts or settings gets the label `sensitive files` automatically,
usually within half an hour. That is not a problem, only a sign that it needs a closer look. Leave those files out if
your change doesn't need them.

Write issues and pull requests in English or Dutch.
