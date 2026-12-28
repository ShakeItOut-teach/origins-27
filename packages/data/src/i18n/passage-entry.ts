export const frPassageEntry = {
  "passage.entry.title": "Le jeu sur l’écran d’accueil",
  "passage.entry.text": "Il s’ouvre comme une application, avec votre partie.",
  "passage.entry.how": "Voir comment faire",
  "passage.entry.type": "Taper le code",
  "passage.entry.type.wait": "Taper le code…",
  "passage.here.title": "Votre partie du navigateur",
  "passage.here.text": "Commencée dans Safari ou dans Chrome, elle peut venir ici.",
  "passage.find": "Retrouver ma partie",
  "passage.find.wait": "Retrouver ma partie…",
} as const;

export type PassageEntryKey = keyof typeof frPassageEntry;

export const enPassageEntry = {
  "passage.entry.title": "The game on your home screen",
  "passage.entry.text": "It opens like an app, with your game in it.",
  "passage.entry.how": "See how",
  "passage.entry.type": "Type the code",
  "passage.entry.type.wait": "Type the code…",
  "passage.here.title": "Your game from the browser",
  "passage.here.text": "Started in Safari or Chrome, it can come here.",
  "passage.find": "Find my game",
  "passage.find.wait": "Find my game…",
} as const satisfies Readonly<Record<PassageEntryKey, string>>;
