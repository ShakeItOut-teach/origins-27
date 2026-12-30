/**
 * Les icônes d'interface de la charte v3 (ADR 0138) : un trait d'encre de 1,5 sur une grille de 24,
 * sans remplissage, la couleur du texte qui les porte. Une icône dit un rôle ; elle n'est jamais
 * posée dans le monde, qui est fait de gravures. Un bouton qui n'en a pas encore garde la sienne
 * jusqu'au lot qui refait son écran.
 */
import "./LineIcon.css";

/** Un cercle en chemin : centre, rayon (rayon horizontal, vertical pour une ellipse). */
const ring = (x: number, y: number, rx: number, ry = rx): string =>
  `M${String(x - rx)} ${String(y)}a${String(rx)} ${String(ry)} 0 1 0 ${String(2 * rx)} 0a${String(rx)} ${String(ry)} 0 1 0 ${String(-2 * rx)} 0`;

const PATHS = {
  cell: [
    ring(12, 12, 9, 7.5),
    ring(12.5, 11.5, 3),
    "M6 14.5c1.2.8 2.3.8 3.2 0M16.5 16c.8-.4 1.4-1 1.6-1.8",
  ],
  // La lame du microscope, où vit votre cellule : la plaque de verre, son étiquette, la cellule.
  slide: ["M2.5 8h19v8h-19z", "M6.5 8v8", ring(14, 12, 2.5)],
  map: [
    "M3 7c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 12c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 17c3 0 3-2 6-2s3 2 6 2 3-2 6-2",
  ],
  evolve: [
    "M7 3c0 5 10 4.5 10 9s-10 4-10 9M17 3c0 5-10 4.5-10 9s10 4 10 9",
    "M8.3 6h7.4M8.3 18h7.4M10 9.3h4M10 14.7h4",
  ],
  season: [
    "M8 4h8v5.5a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1.3 4.8 3.8 5M16 5.5h3.5c0 3-1.3 4.8-3.8 5",
    "M12 13.5V17M8.5 20h7M10 17h4v3h-4z",
  ],
  news: ["M5 4h11v16H7a2 2 0 0 1-2-2zM16 9h3v9a2 2 0 0 1-2 2", "M8 8h5M8 12h5M8 16h5"],
  techs: [
    "M9 3.5h6M10 3.5v6L5 18.4a1.4 1.4 0 0 0 1.2 2.1h11.6a1.4 1.4 0 0 0 1.2-2.1L14 9.5v-6",
    "M7.4 15h9.2",
  ],
  shop: [
    "M4 9.5L5.5 4h13L20 9.5a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0",
    "M5.5 12v8h13v-8M10 20v-5h4v5",
  ],
  politics: [
    "M12 4v16M8 20h8M5 7h14",
    "M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z",
  ],
  chat: ["M4 5h16v11h-8.5l-4 4v-4H4z"],
  heroes: [
    "M12 10.5a1.5 1.5 0 0 1 1.5 1.5 3 3 0 0 1-3 3 4.5 4.5 0 0 1-4.5-4.5 6 6 0 0 1 6-6 7.5 7.5 0 0 1 7.5 7.5 9 9 0 0 1-9 9",
    "M16.3 7.3l1.4-1.5M18.2 15.2l1.9.9",
  ],
  stories: [
    "M4 5.5C6.5 4 9.5 4 12 5.8 14.5 4 17.5 4 20 5.5V19c-2.5-1.4-5.5-1.4-8 .4-2.5-1.8-5.5-1.8-8-.4z",
    "M12 5.8v13.6",
  ],
  // Les boutons de l'en-tête et les repères.
  account: [ring(12, 8.5, 3.5), "M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"],
  help: [ring(12, 12, 9), "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5M12 17h.01"],
  sound: [
    "M4 9.5v5h3.5l4.5 4v-13l-4.5 4z",
    "M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11",
  ],
  play: ["M8 5v14l11-7z"],
  mute: ["M4 9.5v5h3.5l4.5 4v-13l-4.5 4z", "M16 9.5l5 5M21 9.5l-5 5"],
  day: [
    ring(12, 12, 4),
    "M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8",
  ],
  alert: ["M12 3l9.5 17h-19z", "M12 10v4.5M12 17.3h.01"],
  tuto: ["M6 21V4M6 4h11l-2.5 4L17 12H6"],
  events: ["M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4"],
  close: ["M6 6l12 12M18 6L6 18"],
  lock: ["M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3"],
  // La richesse d'une zone de l'océan : une goutte pleine.
  rich: [
    "M12 3.5c3.5 4.6 5.5 7.6 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.9 2-5.9 5.5-10.5z",
    "M12 11v6M9 14h6",
  ],
  sendLink: ["M12 15V3.5M8 7.5l4-4 4 4", "M7 11H5v9.5h14V11h-2"],
  edit: [
    "M4 20l1-4.6L16.3 4.1a1.9 1.9 0 0 1 2.7 0l.9.9a1.9 1.9 0 0 1 0 2.7L8.6 19z",
    "M14 6.4l3.6 3.6",
  ],
  copy: ["M8.5 8.5h11v12h-11z", "M15.5 8.5v-5h-11v12h4"],
  qr: ["M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z", "M14 14h2.5v2.5M20 14v3M14 20h2M19.5 20h.5"],
  next: ["M9 5l7 7-7 7"],
  unfold: ["M5 9l7 7 7-7"],
  // « Puis », « devient » dans un fait : la hampe et sa pointe (le chevron seul dit « aller », G-04).
  then: ["M4 12h15M14 7l5 5-5 5"],
  previous: ["M15 5l-7 7 7 7"],
  table: ["M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9"],
  // Refaire le même envoi : la flèche qui revient sur elle-même.
  again: ["M19 12a7 7 0 1 1-2.05-4.95", "M19 4.5V8h-3.5"],
  // Les rapports en icônes (ADR 0146, G-60) : un rôle chacune, nommée par la légende du « ? ».
  attack: ["M20 4l-.8 4.3-9.4 9.4-3.5-3.5 9.4-9.4z", "M4.5 12.5l7 7M6.5 17.5l-3 3"],
  // La défense : une tour crénelée, pas un bouclier (la gravure de la Paroi en est un, G-04).
  defense: ["M6 20.5V5h2.5v2.5h2V5h3v2.5h2V5H18v15.5z", "M10.5 20.5V17a1.5 1.5 0 0 1 3 0v3.5"],
  won: ["M4.5 12.5l5 5L19.5 7"],
  beaten: [ring(12, 12, 8.5), "M6 18L18 6"],
  cells: [ring(8, 9, 3.2), ring(16, 9, 3.2), ring(12, 16, 3.2)],
  fallen: [ring(12, 8, 4.5), "M12 14v7M8.5 17.5L12 21l3.5-3.5"],
  spared: [ring(12, 16, 4.5), "M12 10V3M8.5 6.5L12 3l3.5 3.5"],
  loot: ["M6.5 9h11l1.8 11H4.7z", "M9 9L8 4.5h8L15 9"],
  full: ["M6 9.5h12l-1.4 10.5H7.4z", "M4 6.5c2.5-1.6 5.5-1.6 8 0s5.5 1.6 8 0"],
  spy: [
    "M2.5 12c2.4-4.3 5.6-6.5 9.5-6.5s7.1 2.2 9.5 6.5c-2.4 4.3-5.6 6.5-9.5 6.5S4.9 16.3 2.5 12z",
    ring(12, 12, 3),
  ],
  total: ["M18 5H6l6.5 7L6 19h12"],
  protection: ["M3 19.5h18", "M5 19.5a7 7 0 0 1 14 0M8.5 19.5a3.5 3.5 0 0 1 7 0"],
  place: ["M12 21c-4-4.5-6.5-8-6.5-11a6.5 6.5 0 0 1 13 0c0 3-2.5 6.5-6.5 11z", ring(12, 10, 2.3)],
  gap: ["M4 7.5h16M4 15.5h9", "M16.5 15.5h.01M20 15.5h.01"],
  key: [ring(7, 12, 3.5), "M10.5 12H21M17.5 12v3.5M20.5 12v2.5"],
  strike: [ring(11, 13, 7), "M18.5 3.5v4M16.5 5.5h4"],
  ally: [ring(9, 12, 5.5), ring(15, 12, 5.5)],
  strong: [ring(12, 12, 8.5), "M8 12l4-4 4 4M8 16.5l4-4 4 4"],
  weakened: ["M3.5 7l6 6 4-4 7 7", "M20.5 11v5h-5"],
  harvest: ["M12 3.5v10M8 9.5l4 4 4-4", "M4 14.5v5h16v-5"],
  famine: ["M3.5 11h17a8.5 8.5 0 0 1-17 0z"],
  turnback: ["M9 20.5V10a4.5 4.5 0 0 1 9 0v4.5", "M14.5 11.5L18 15l3.5-3.5"],
  approach: ["M4 19.5C6 12 11 7.5 19 6.5", "M15.5 3.5L19 6.5l-3 3.5"],
  clash: ["M2.5 12H10M6.5 8.5L10 12l-3.5 3.5", "M21.5 12H14M17.5 8.5L14 12l3.5 3.5"],
  slain: [
    "M12 3.5a7.5 7.5 0 0 0-5 13.1V20h10v-3.4a7.5 7.5 0 0 0-5-13.1zM12 20v-2.5",
    ring(9.2, 11.5, 1.5),
    ring(14.8, 11.5, 1.5),
  ],
  homeward: [ring(16.5, 12, 4.5), "M2.5 12H10M6.5 8.5L10 12l-3.5 3.5"],
  power: ["M12 3l2.6 5.8 6.4.6-4.8 4.3 1.4 6.3L12 16.8 6.4 20l1.4-6.3L3 9.4l6.4-.6z"],
  // La carte (ADR 0143) : revenir à soi, remonter, le trajet, la garde.
  rise: ["M5 4h14M12 20V8M7 13l5-5 5 5"],
  zones: ["M12 3.5v17M7.5 8L12 3.5 16.5 8M7.5 16l4.5 4.5 4.5-4.5"],
  route: ["M5 19L19 5M13 5h6v6M5 13v6h6"],
  // Le zoom de la carte : la loupe, plus ou moins.
  zoomIn: [ring(10.5, 10.5, 6.5), "M15.5 15.5L20.5 20.5M8 10.5h5M10.5 8v5"],
  zoomOut: [ring(10.5, 10.5, 6.5), "M15.5 15.5L20.5 20.5M8 10.5h5"],
  // « Aller à… » : la mire posée sur une case ; les calques : trois feuilles posées l'une sur l'autre.
  goto: [ring(12, 12, 7), "M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"],
  layers: ["M12 4l8.5 4.5L12 13 3.5 8.5z", "M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"],
  // La prévision, la marche et les calques en icônes (ADR 0143, règle du propriétaire du
  // 20/12/2026 : « des icônes à la place des mots »).
  maybe: ["M4 12h16M7.5 8.5L4 12l3.5 3.5M16.5 8.5L20 12l-3.5 3.5"],
  fit: ["M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5", "M9 12h6"],
  rest: ["M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"],
  rival: [ring(8, 12, 4.5), ring(16, 12, 4.5), "M12 6v12"],
  deposit: ["M12 3.5l6.5 7L12 20.5 5.5 10.5z", "M5.5 10.5h13"],
  march: ["M4 20l2-2M8.5 15.5l2-2M13 11l2-2M17.5 6.5L20 4M15.5 4H20v4.5"],
  cycle: [
    "M19.5 10A7.5 7.5 0 0 0 6 6.5L4.5 8M4.5 3.5V8H9",
    "M4.5 14A7.5 7.5 0 0 0 18 17.5l1.5-1.5M19.5 20.5V16H15",
  ],
  // G-60 partout : la Cellule, ses fiches, sa file. L'heure de fin (le cadran), attendre en file,
  // retirer de la file ; monter, bâtir, la durée et accélérer sont ceux des héros, plus bas.
  clock: [ring(12, 12, 8.5), "M12 7.5V12l3 2"],
  queue: ["M4 6.5h11M4 11.5h11M4 16.5h6", "M18 12v8M15.5 17.5L18 20l2.5-2.5"],
  remove: [ring(12, 12, 8.5), "M8 12h8"],
  // La profondeur : la flèche qui descend vers le fond (l'inverse de « remonter »).
  depth: ["M5 20h14M12 4v12M7 11l5 5 5-5"],
  // L'entraide de l'alliance : les membres (deux silhouettes), ceux qui sont près de vous (le point
  // et ses ondes), ce que vous donnez (la flèche qui sort, l'inverse de « récolter »), les crédits
  // (la pièce frappée).
  members: [
    ring(9, 8, 3),
    ring(16.5, 9, 2.5),
    "M3.5 19.5c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M15 14.2c3-.5 5.5 1.5 5.5 4.8",
  ],
  alliance: [
    "M12 3l4.3 2.5v5L12 13l-4.3-2.5v-5z",
    "M7.7 10.5L3.4 13v5l4.3 2.5L12 18v-5M16.3 10.5l4.3 2.5v5l-4.3 2.5L12 18",
  ],
  aid: [
    ring(13, 6.5, 3),
    "M2.5 13h3v7.5h-3M5.5 14.2c1.8-1.3 3.6-1.2 5.2.2h3.1a1.6 1.6 0 0 1 0 3.2h-3.6",
    "M15.3 16.3l3.9-2.6a1.6 1.6 0 0 1 1.9 2.6l-4.9 3.7a4 4 0 0 1-3.3.7l-7.4-1.6",
  ],
  near: [
    ring(12, 12, 2),
    "M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14",
  ],
  give: ["M12 14.5v-10M8 8.5l4-4 4 4", "M4 14.5v5h16v-5"],
  credits: [ring(12, 12, 8.5), ring(12, 12, 5)],
  // Officier : le fanion de la bannière et ses deux galons.
  officer: ["M6 3.5h12v17l-6-4-6 4z", "M9.5 8.5h5M9.5 11.5h5"],
  advise: [
    "M3.5 9.5v5h3.5l9.5 4.5v-14L7 9.5z",
    "M7 14.5l1.3 5.5h2.9l-1-4",
    "M19 9.2a3.9 3.9 0 0 1 0 5.6",
  ],
  // Changer (la langue) : deux flèches qui se croisent.
  swap: ["M5 9h13M15 6l3 3-3 3M19 15H6M9 12l-3 3 3 3"],
  // Les signes des ressources, les mêmes partout (G-09).
  sugar: ["M12 3l7.5 4.3v8.4L12 20l-7.5-4.3V7.3z", "M12 3v8.5l7.5 4.2M12 11.5l-7.5 4.2"],
  bricks: [
    ring(12, 6, 7, 2.4),
    "M5 6v4c0 1.3 3.1 2.4 7 2.4s7-1.1 7-2.4V6M5 10v4.5c0 1.3 3.1 2.4 7 2.4s7-1.1 7-2.4V10M8 13v4M12 13.4v4M16 13v4",
  ],
  proteins: [
    ring(6, 16, 2.4),
    ring(12, 11, 2.4),
    ring(18, 6, 2.4),
    "M7.8 14.4l2.4-1.8M13.8 9.4l2.4-1.8",
  ],
  energy: ["M13 3L6 13h5l-1 8 7-10h-5z"],
  chest: [
    "M4 10.5h16v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10.5V8.5a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M4 14h16M10.4 12.3h3.2v3.6h-3.2z",
  ],
  amber: [
    "M12 3c3.5 4.6 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.4 6-11zM9.6 14.6c.7.9 2 1 2.9.3M13.3 10.4a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8",
  ],
  devour: [
    "M9.5 5.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13M9.5 9.8a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4M19.6 9.9a2.1 2.1 0 1 1 0 4.2a2.1 2.1 0 1 1 0-4.2M16.9 12h-3.6M14.9 10.2L13.2 12l1.7 1.8",
  ],
  // Monter d'un niveau.
  levelUp: ["M6 13l6-6 6 6M6 19l6-6 6 6"],
  // Fait, pris, en place : la coche dans son rond (la coche seule dit « gagné », G-04).
  done: [ring(12, 12, 8.5), "M8 12.3l2.8 2.8 5.2-5.6"],
  // Ce qui ne se rattrape pas : le point d’exclamation dans un rond (le triangle dit l’alerte).
  warning: [ring(12, 12, 8.5), "M12 7.5v5.5M12 16.2v.3"],
  // Une étoile d'un héros, à quatre branches (la puissance en a cinq) : pleine si elle est gagnée.
  star: ["M12 3l2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z"],
  rating: [
    "M12 2.4l1.9 6.4 6.4-1.6-4.6 4.8 4.6 4.8-6.4-1.6L12 21.6l-1.9-6.4-6.4 1.6L8.3 12 3.7 7.2l6.4 1.6z",
  ],
  // Les cellules d'un héros, qui le forment (pas les cellules filles, `cells`).
  heroCells: [
    "M8 6a3 3 0 1 1 0 6a3 3 0 1 1 0-6M15.5 5.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5M12 12.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7",
  ],
  // Une liste : ce qu'un coffre peut donner.
  list: [
    "M5 5a2 2 0 1 1 0 4a2 2 0 1 1 0-4M5 10a2 2 0 1 1 0 4a2 2 0 1 1 0-4M5 15a2 2 0 1 1 0 4a2 2 0 1 1 0-4M9.5 7h10M9.5 12h10M9.5 17h7",
  ],
  // Les héros, les coffres et les recherches en icônes (G-60) : un rôle chacune (G-04).
  // Une durée, ou le temps qui reste : le chronomètre (l'heure de `share` est une part).
  time: [ring(12, 13.5, 7.5), "M12 13.5V10M10 3h4M12 3v3M18 6.5l1.5-1.5"],
  // Un accélérateur : l'avance rapide.
  boost: ["M5 6l6 6-6 6M12 6l6 6-6 6"],
  // Le rang d'un coffre : quatre barres qui montent (la pierre taillée est le gisement de la carte).
  rank: ["M5 20v-4M10 20v-8M15 20v-12M20 20V4"],
  // Un garanti : la rosette.
  guaranteed: [ring(12, 9, 5.5), "M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"],
  // Le bonus propre d'un héros : la couronne.
  unique: ["M4 17.5L3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z", "M4.5 20.5h15"],
  // Les effets des recherches et des héros : récolter au toucher, les réserves, l'entretien, le
  // butin porté, les chantiers, leur coût, les trajets dans l'océan.
  tap: [
    "M10 12V5a1.5 1.5 0 0 1 3 0v6M13 10.5a1.5 1.5 0 0 1 3 0v1.5M16 11.5a1.5 1.5 0 0 1 3 0V15c0 3.3-2.2 5.5-5.5 5.5h-1c-2 0-3.3-.9-4.4-2.4L5.3 15a1.5 1.5 0 0 1 2.4-1.8L10 15.5",
  ],
  storage: [
    "M8 3.5h8M9 3.5v3C6.5 7.5 5 9.5 5 12.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5c0-3-1.5-5-4-6v-3",
    "M5 13h14",
  ],
  upkeep: ["M7 3v6a2 2 0 0 0 4 0V3M9 3v18", "M17 21V3c-2 0-3 2.5-3 5.5S15 13 17 13"],
  carry: [ring(12, 6.5, 2.5), "M7 10h10l2 10H5z"],
  build: ["M14 4.5l5.5 5.5-2.5 2.5-5.5-5.5z", "M13.2 10.8L4.5 19.5"],
  price: ["M3.5 12.5l9-9h8v8l-9 9z", ring(16, 8, 1.3)],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type LineIconName = keyof typeof PATHS;

/** Une icône au trait, cachée aux lecteurs d'écran : le bouton qui la porte dit son nom. */
export function LineIcon(props: {
  readonly name: LineIconName;
  readonly size?: 20 | 24;
  readonly className?: string;
  readonly filled?: boolean;
}) {
  const size = props.size ?? 24;
  const classes = ["line-icon", props.filled === true ? "line-icon-filled" : "", props.className];
  return (
    <svg
      className={classes.filter((name) => name !== undefined && name !== "").join(" ")}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-icon={props.name}
    >
      {PATHS[props.name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
