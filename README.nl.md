# Grunn op scheuvels

**Schaats over het bevroren diep en loop door de sneeuw in de binnenstad van Groningen. Een 3D-spel in je browser.**

*Read this in [English](README.md).*

### ▶ [Spelen: scheuvels.grunn.cc](https://scheuvels.grunn.cc)

![Beelden uit het spel](docs/beeld/trailer.webp)

**Een project van mens en AI samen.** Een groot deel van het spel is met Claude geschreven, aangestuurd door
de maker. Zo hopen we ook dat het groeit: jij brengt het idee, de foto's van jouw straat en een
kritische blik, je AI-assistent helpt met bouwen. Geen programmeerervaring? Probeer het gewoon.

## Zelf draaien
Node 22 of nieuwer.

```sh
cd game
npm ci
npm run bake
npm run dev     # http://localhost:5173
```

## Meedoen
Kies een [beginklus](https://github.com/Luuk-Ros/grunn-op-scheuvels/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22),
of help met de grote: **schaatsen van de stad naar de Euroborg**. De documentatie en de issues zijn in het Engels;
in het Nederlands schrijven mag gewoon. Forken om je eigen versie te maken mag ook.

## Werken met een AI-assistent
**🤖 Wijs je AI hierheen: [AGENTS.md](AGENTS.md).** Daarin leest je assistent waar alles staat, hoe die het eigen werk
controleert en wat de regels zijn. Zo werkte het:

1. **Verzamel foto's van het pand.** Echte foto's van de plek werken het beste. Maak ze zelf, zo recht mogelijk voor de
   gevel, van stoep tot dak, plus een paar details. Of gebruik vrij te gebruiken foto's, bijvoorbeeld van Wikimedia
   Commons, en kijk naar de licentie. Gebruik geen Google Street View. Foto's zijn alleen voorbeeld: niet meesturen en
   niet als textuur gebruiken.
2. **Geef ook de feiten mee:** omtrek, pand-id en hoogtes staan in `data/out/buildings.json`.
3. **Vraag één pand tegelijk** en laat de assistent zelf schermbeelden maken, vergelijken met je foto's en verbeteren
   tot het klopt. Laat daarna `npm run build && npm test` draaien.
4. **Kijk zelf:** loop eromheen, kijk omhoog, en bekijk een brug ook van onderen. Zeg concreet wat er niet klopt.
5. **Laat je assistent de pull request maken.** Zo komt jouw werk in het spel. Ben je tevreden, zeg dan: "Maak een pull
   request naar Luuk-Ros/grunn-op-scheuvels." Je hebt een gratis GitHub-account nodig waar je assistent bij kan; in
   [AGENTS.md](AGENTS.md) staat hoe het werkt, ook zonder toegang. Houd het klein: één pand of één fout, met een
   schermbeeld. De regels voor stijl, gewicht, bedrijfsnamen en interieurs staan in
   [docs/BUILDING-RULES.md](docs/BUILDING-RULES.md).

## Licentie
Code: [MIT](LICENSE). Eigen modellen, teksten en plaatjes: [CC BY 4.0](LICENSE-CONTENT.md). Van anderen:
zie [CREDITS.md](CREDITS.md). **© 3DBAG by tudelft3d and 3DGI.** Verhalen: [eigen voorwaarden](audio/verhalen/LICENSE.md).
