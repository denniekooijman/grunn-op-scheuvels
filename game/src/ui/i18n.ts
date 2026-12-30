export type Lang = 'nl' | 'en';

const words = {
  tagline: ['Schaats over het bevroren diep en loop door de sneeuw in de echte binnenstad van Groningen.', 'Skate the frozen canals of Groningen and walk through the snow in the real city centre. Scheuvels? That’s Gronings for skates.'],
  onIce: ['Het ijs op', 'Hit the ice'], intoTown: ['De stad in', 'Into town'], from: ['vanaf', 'from'],
  loading: ['Het ijs wordt geveegd', 'Sweeping the ice'], failed: ['De stad kon niet worden geladen. Ververs de pagina om het opnieuw te proberen.', 'The city could not be loaded. Refresh the page to try again.'],
  findHouse: ['Vind je eigen huis', 'Find your own house'], findHint: ['Straat en huisnummer', 'Street and house number'],
  noResult: ['Niet gevonden. De kaart loopt tot en met de straten langs het diep.', 'Not found. The map ends at the streets along the canals.'],
  addressFailed: ['De adressen konden niet worden geladen.', 'The addresses could not be loaded.'],
  houseNumber: ['Kies een huisnummer', 'Add a house number'], results: ['Gevonden adressen', 'Addresses found'],
  spots: ['Begin bij een van deze plekken', 'Start at one of these places'], stamped: ['Afgestempeld', 'Stamped'], allStamped: ['Je hebt ze allemaal. De kaart is vol!', 'You found them all. Your card is full!'],
  learn: ['Leer de stad kennen: op iconische plekken hoor je het verhaal.', 'Get to know the city: iconic places tell you their story.'], buildAlong: ['Bouw mee op GitHub', 'Build along on GitHub'], otherLanguage: ['Switch to English', 'Naar het Nederlands'],
  tabGame: ['Spel', 'Game'], tabStories: ['Verhalen', 'Stories'], tabSettings: ['Instellingen', 'Settings'], tabHelp: ['Uitleg', 'Help'], storiesTitle: ['Verhalen van de stad', 'Stories of the city'],
  mapSub: ['Ga naar een plek', 'Go to a place'], houseTile: ['Vind je huis', 'Find your house'], houseSub: ['Straat en nummer', 'Street and number'],
  openTitle: ['Van en voor iedereen', 'By and for everyone'], openText: ['De code van dit spel is open. Bouw een gebouw na, meld een fout of begin aan je eigen stad.', 'The code of this game is open. Build a building, report a mistake or start on your own city.'],
  menu: ['Menu', 'Menu'], close: ['Sluiten', 'Close'], back: ['Verder schaatsen', 'Back to the ice'], toStart: ['Naar het startscherm', 'To the start screen'],
  map: ['Kaart', 'Map'], openMap: ['Grote kaart openen', 'Open the large map'], here: ['Hierheen', 'Go here'], zoomIn: ['Inzoomen', 'Zoom in'], zoomOut: ['Uitzoomen', 'Zoom out'], locate: ['Naar mijn plek', 'To where I am'],
  mapHint: ['Klik op een plek om erheen te gaan. Bij de gele bordjes hoort een verhaal.', 'Click a place to go there. The yellow signs have a story.'], thisSpot: ['Deze plek', 'This spot'],
  who: ['Met wie ga je op pad?', 'Who are you today?'], man: ['Harm', 'Harm'], vrouw: ['Trijn', 'Trijn'], manLook: ['Harm, een man met een rode baard', 'Harm, a man with a red beard'], vrouwLook: ['Trijn, een vrouw met lang blond haar', 'Trijn, a woman with long blond hair'],
  time: ['Tijd van de dag', 'Time of day'], ochtend: ['Ochtend', 'Morning'], middag: ['Middag', 'Midday'], schemer: ['Schemer', 'Dusk'], nacht: ['Nacht', 'Night'],
  picture: ['Beeldkwaliteit', 'Graphics'], auto: ['Automatisch', 'Automatic'], high: ['Hoog', 'High'], medium: ['Middel', 'Medium'], low: ['Laag', 'Low'],
  backToAuto: ['Het spel liep vast. De beeldkwaliteit staat weer op Automatisch.', 'The game crashed. Graphics are back on Automatic.'],
  sound: ['Geluid', 'Sound'], on: ['Aan', 'On'], off: ['Uit', 'Off'], language: ['Taal', 'Language'],
  controls: ['Besturing', 'Controls'], cSkate: ['Schaatsen of lopen', 'Skate or walk'], cSteer: ['Sturen', 'Steer'], cBrake: ['Remmen', 'Brake'], cFast: ['Rennen of harder schaatsen (aan/uit)', 'Run or skate faster (on/off)'], cStep: ['De kade op of af, verhaal beluisteren', 'On or off the quay, open a story'], cJump: ['Springen', 'Jump'], cLook: ['Rondkijken', 'Look around'], cDrag: ['Slepen', 'Drag'],
  tStick: ['Linkerduim: bewegen en sturen', 'Left thumb: move and steer'], tLook: ['Vegen: rondkijken', 'Swipe: look around'], space: ['Spatie', 'Space'],
  tMove: ['Knoppen rechts: rennen en springen', 'Buttons on the right: run and jump'],
  tHome: ['Volledig scherm op iPhone: in Safari op Delen, dan Zet op beginscherm', 'Full screen on iPhone: in Safari tap Share, then Add to Home Screen'],
  sources: ['Kaartdata', 'Map data'], adapted: ['bewerkt', 'adapted'], cityCredit: ['Bomen en verlichting: Gemeente Groningen (CC BY 4.0), bewerkt', 'Trees and lighting: Gemeente Groningen (CC BY 4.0), adapted'],
  otherSources: ['Straten, water, hoogtes en adressen: BGT, AHN, BAG en NWB via PDOK', 'Streets, water, heights and addresses: BGT, AHN, BAG and NWB via PDOK'],
  tipSkate: ['Houd W of ↑ ingedrukt om te schaatsen, stuur met A en D', 'Hold W or ↑ to skate, steer with A and D'], tipWalk: ['Houd W of ↑ ingedrukt om te lopen, stuur met A en D', 'Hold W or ↑ to walk, steer with A and D'],
  tipUp: ['Druk op E om de kade op te stappen', 'Press E to step onto the quay'], tipDown: ['Druk op E om het ijs op te stappen', 'Press E to step onto the ice'],
  tipRun: ['Druk op Shift om te rennen', 'Press Shift to run'], tipLow: ['Te laag om onderdoor te gaan. Klunen: volg de loper over de straat', 'Too low to pass under. Follow the carpet across the street on your skates'],
  tipMuseum: ['Loop door de deuren het museum in', 'Walk through the doors into the museum'],
  up: ['Kade op', 'Step up'], down: ['Het ijs op', 'Onto the ice'], run: ['Rennen', 'Run'], jump: ['Springen', 'Jump'], stick: ['Bewegen', 'Move'],
  tipStory: ['Druk op E om het verhaal van deze plek te beluisteren', 'Press E for the story of this place'], story: ['Luister', 'Story'],
  storyHint: ['Kies een verhaal en je staat bij het bord', 'Pick a story and you are next to its sign'], storyListen: ['Laat voorlezen', 'Listen (in Dutch)'], storyFailed: ['De stem kon niet worden afgespeeld.', 'The voice could not be played.'], storyStop: ['Stop met voorlezen', 'Stop the voice'],
  speed: ['km/u', 'km/h'], minimap: ['Minimap', 'Minimap'],
} satisfies Record<string, [string, string]>;
export type Word = keyof typeof words;

/** localStorage, but fine without it (private windows, embedded pages). */
export const store = {
  get(k: string) { try { return localStorage.getItem(`grunn.${k}`); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(`grunn.${k}`, v); } catch { /* only for this visit then */ } },
};

// Dutch for everyone, until someone picks English.
let lang: Lang = store.get('taal') === 'en' ? 'en' : 'nl';
const listeners = new Set<() => void>();
export const language = () => lang;
export const t = (w: Word) => words[w][lang === 'nl' ? 0 : 1];
export const onLanguage = (f: () => void) => { listeners.add(f); };
export function setLanguage(l: Lang) { lang = l; store.set('taal', l); listeners.forEach((f) => f()); }

/** Fills in data-t (text), data-l (label for screen readers) and data-p (placeholder). */
export function translate(root: ParentNode) {
  for (const e of root.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = t(e.dataset.t as Word);
  for (const e of root.querySelectorAll<HTMLElement>('[data-l]')) { e.setAttribute('aria-label', t(e.dataset.l as Word)); if (e.tagName === 'BUTTON') e.title = t(e.dataset.l as Word); }
  for (const e of root.querySelectorAll<HTMLInputElement>('[data-p]')) e.placeholder = t(e.dataset.p as Word);
}
