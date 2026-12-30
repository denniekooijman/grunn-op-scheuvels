// The stories on the boards beside the landmarks: what they tell and where they stand. The spoken versions are in ../audio/verhalen.

export interface Story {
  id: string; name: string; nameEn?: string;
  /** One line below the name on the board. */
  teaser: string;
  /** Foot of the board, and a point on the side it is read from. */
  at: [number, number]; from: [number, number];
  nl: string[]; en: string[];
}

const files = import.meta.glob<string>('../../audio/verhalen/verhaal-*.mp3', { eager: true, query: '?url', import: 'default' });
/** The recording, always in Dutch; undefined until there is one. */
export const recordingOf = (s: Story): string | undefined => files[`../../audio/verhalen/verhaal-${s.id}.mp3`];

export const stories: Story[] = [
  {
    id: 'martinitoren', name: 'Martinitoren', teaser: 'Hij was ooit nog hoger', at: [325.2, -208.9], from: [318, -205],
    nl: ['Kijk eens omhoog. Zevenennegentig meter. En toch is hij ooit hoger geweest.',
      'In 1577 vertrokken de Waalse soldaten uit de stad. Dat moest gevierd worden, met een vreugdevuur. Boven op de toren.',
      'Dat ging mis. De top brandde af, en pas vijftig jaar later was de toren weer heel. Een paar meter lager.',
      'In 1822 sloeg de bliksem in. Een zeeofficier klom met een bijl naar boven en hakte het brandende hout weg. Zo redde hij de toren, samen met een lange rij stadjers met emmers water.',
      'Wij noemen hem d’Olle Grieze. De oude grijze. En hij staat er nog.'],
    en: ['Look up. Ninety-seven metres. And yet it was once taller.',
      'In 1577 the Walloon soldiers left the city. That called for a bonfire. On top of the tower.',
      'It went wrong. The top burned down, and it took fifty years to make the tower whole again. A few metres shorter.',
      'In 1822 lightning struck. A naval officer climbed up with an axe and cut the burning wood away. He saved the tower, together with a long line of townspeople passing buckets of water.',
      'We call it d’Olle Grieze. The old grey one. And it is still standing.'],
  },
  {
    id: 'forum', name: 'Forum', teaser: 'Bijna niemand was het erover eens', at: [447, -213.5], from: [440, -213],
    nl: ['Vijfenveertig meter hoog, tien verdiepingen, en bijna niemand was het erover eens.',
      'In 2005 mocht de stad erover stemmen. Een krappe meerderheid was voor, maar er kwamen te weinig mensen opdagen. De uitslag telde niet.',
      'Tijdens de bouw kwam er nog iets bij. Door de gaswinning beeft hier de aarde, dus het ontwerp moest sterker worden. Dat kostte twee jaar extra, en een flinke zak geld.',
      'Eind 2019 ging het Forum open. Met een bibliotheek, bioscopen, een museum, en een dakterras voor iedereen.',
      'En de mopperaars? Die staan nu ook gewoon boven, van het uitzicht te genieten.'],
    en: ['Forty-five metres high, ten floors, and hardly anyone could agree on it.',
      'In 2005 the city was allowed to vote. A narrow majority was in favour, but too few people turned up. The result did not count.',
      'During construction something else came up. Gas extraction makes the ground shake here, so the design had to be made stronger. That took two more years, and a good deal of money.',
      'At the end of 2019 the Forum opened. With a library, cinemas, a museum, and a roof terrace for everyone.',
      'And the grumblers? They are up there too now, enjoying the view.'],
  },
  {
    id: 'aakerk', name: 'Der Aa-kerk', teaser: 'Drie keer is scheepsrecht', at: [-50, 76.5], from: [-56, 80],
    nl: ['Rond het jaar 1200 kregen de vissers en kooplui van de A hier hun eigen kerk. Gewijd aan Maria, en aan Sint Nicolaas, de beschermer van schippers.',
      'Met de toren hadden ze minder geluk. In 1671 sloeg de bliksem erin.',
      'Er kwam een nieuwe. En die stortte in 1710 zomaar in. Zonder storm, zonder waarschuwing. Twee mensen kwamen om, en het gloednieuwe orgel was verloren.',
      'De toren die je nu ziet, is dus nummer drie. En dat bekende geel? Dat kreeg hij pas in 1982.',
      'Drie keer is scheepsrecht. Zeker bij een schipperskerk.'],
    en: ['Around the year 1200 the fishermen and merchants of the river A were given their own church here. Dedicated to Mary, and to Saint Nicholas, protector of sailors.',
      'They had less luck with the tower. In 1671 it was struck by lightning.',
      'A new one was built. And in 1710 it simply collapsed. No storm, no warning. Two people died, and the brand new organ was lost.',
      'So the tower you see now is number three. And that famous yellow? It only got that in 1982.',
      'Third time lucky. The Dutch call that a sailor’s right, and this is a sailors’ church.'],
  },
  {
    id: 'stadhuis', name: 'Stadhuis', nameEn: 'City Hall', teaser: 'Vijfendertig jaar wachten', at: [338, -172], from: [345, -169],
    nl: ['Voor dit stadhuis hield Groningen in 1775 een wedstrijd. De eerste ontwerpwedstrijd van Nederland, met ruim veertig inzendingen.',
      'Architect Jacob Otten Husly won. En toen begon het wachten.',
      'Pas achttien jaar later ging de bouw van start. Twee jaar daarna lag alles alweer stil, want het geld was op. Husly overleed, en heeft zijn stadhuis nooit af gezien. Dat was het pas in 1810.',
      'Later kwam er een hek omheen. Niet tegen dieven, maar tegen de marktvrouwen. Die zaten zo lekker in de vensterbanken.',
      'Mooi gebouw, vonden zij. En nog uit de wind ook.'],
    en: ['In 1775 Groningen held a competition for this city hall. The first design competition in the Netherlands, with more than forty entries.',
      'The architect Jacob Otten Husly won. And then the waiting began.',
      'It took eighteen years before building started. Two years later everything stopped again, because the money had run out. Husly died and never saw his city hall finished. That was not until 1810.',
      'Later a fence was put around it. Not to keep out thieves, but the market women. They found the window sills such a good place to sit.',
      'A fine building, they thought. And out of the wind, too.'],
  },
  {
    id: 'academiegebouw', name: 'Academiegebouw', nameEn: 'University', teaser: 'Een klein brandje, dachten ze', at: [26, -219.5], from: [20, -215],
    nl: ['Dit gebouw lijkt eeuwenoud. Maar het is van 1909.',
      'Zijn voorganger ging drie jaar eerder in vlammen op. Schilders brandden oude verf weg, en er ontstond een klein brandje. Geblust, dachten ze.',
      'Later die dag stond de zolder in lichterlaaie. Daaronder stonden opgezette dieren en potten vol sterk water. En de brandweer? Die was er pas na zo’n twee uur.',
      'De universiteit zelf bestaat al sinds 1614. In 1871 begon Aletta Jacobs hier in Groningen aan haar studie. Als eerste vrouw in Nederland die geneeskunde mocht studeren.',
      'Zij werd dokter. En de deur bleef open.'],
    en: ['This building looks centuries old. But it dates from 1909.',
      'The one before it went up in flames three years earlier. Painters were burning off old paint, and a small fire started. They thought they had put it out.',
      'Later that day the attic was ablaze. Below it stood stuffed animals and jars of specimens in spirits. And the fire brigade? That took about two hours to arrive.',
      'The university itself has existed since 1614. In 1871 Aletta Jacobs began her studies here in Groningen. The first woman in the Netherlands who was allowed to study medicine.',
      'She became a doctor. And the door stayed open.'],
  },
  {
    id: 'peerd', name: '’t Peerd van Ome Loeks', nameEn: 'Uncle Loeks’ horse', teaser: 'Waarom hangt dat hoofd zo?', at: [128.8, 629.2], from: [129.8, 624],
    nl: ['Ken je ome Loeks? Loeks van Hemmen had een kroeg en een stalhouderij, hier in de stad. En hij had een renpaard, waar iedereen van wist.',
      'In 1910 ging het dier dood. Hoe precies, daar zijn de verhalen het niet over eens.',
      'Toen de paardenslager het kwam ophalen, zongen de jongens op straat dat het peerd van ome Loeks dood was. Zo gaat het verhaal. Anderen zeggen dat het gewoon een oud Duits studentenlied is.',
      'In 1959 kreeg het paard dit beeld. Te mager, vonden de critici. En het hoofd hing er zo treurig bij.',
      'Ja, nogal logisch. Hij is dood.'],
    en: ['Do you know Uncle Loeks? Loeks van Hemmen had a pub and a livery stable, here in the city. And he had a racehorse that everyone knew about.',
      'In 1910 the animal died. How exactly is something the stories do not agree on.',
      'When the horse butcher came to collect it, the boys in the street sang that Uncle Loeks’ horse was dead. So the story goes. Others say it is simply an old German student song.',
      'In 1959 the horse was given this statue. Too thin, said the critics. And its head hung so sadly.',
      'Well, what do you expect. It is dead.'],
  },
  {
    id: 'museum', name: 'Groninger Museum', teaser: 'Wat bouw je van 25 miljoen?', at: [230.9, 532.9], from: [234.5, 535.2],
    nl: ['Stel, je krijgt vijfentwintig miljoen gulden cadeau. Van de Gasunie. Wat bouw je dan?',
      'Groningen koos voor dit. De Italiaan Alessandro Mendini tekende de toren, en vroeg er andere ontwerpers bij. Philippe Starck maakte het ronde, zilveren deel. En een bureau uit Wenen liet aan de andere kant alles schots en scheef uit elkaar knallen.',
      'Niet iedereen was blij. Boze bewoners stapten naar de rechter, en de bouw lag een jaar stil.',
      'In 1994 ging het museum toch open. En die gouden toren? Die heeft geen ramen. Mendini bedacht hem als schatkamer, voor de kunst.',
      'Midden in het water. Voor iedereen te zien.'],
    en: ['Imagine you are given twenty-five million guilders. By the gas company. What would you build?',
      'Groningen chose this. The Italian Alessandro Mendini drew the tower, and invited other designers to join him. Philippe Starck made the round, silver part. And on the other side an office from Vienna let everything burst apart at odd angles.',
      'Not everyone was pleased. Angry residents went to court, and construction stopped for a year.',
      'In 1994 the museum opened after all. And that golden tower? It has no windows. Mendini meant it as a treasury, for the art.',
      'In the middle of the water. For everyone to see.'],
  },
];

/** In front of the board, looking past it. */
export function readingSpot(s: Story): { x: number; z: number; heading: number } {
  const dx = s.from[0] - s.at[0], dz = s.from[1] - s.at[1], l = Math.hypot(dx, dz), nx = dx / l, nz = dz / l;
  // A step aside, so that the player does not stand in front of the text.
  return { x: s.at[0] + nx * 2 + nz * 0.7, z: s.at[1] + nz * 2 - nx * 0.7, heading: Math.atan2(nx, nz) };
}

/** The board that someone standing here can read. */
export function storyNear(x: number, z: number, reach = 3): Story | null {
  let best: Story | null = null, dist = reach;
  for (const s of stories) { const d = Math.hypot(s.at[0] - x, s.at[1] - z); if (d < dist) { dist = d; best = s; } }
  return best;
}
