export const frArrivalFilm = {
  "film.play": "Lancer le film",
  "film.comes": "Le film arrive…",
  "film.missed": "Le film n’est pas venu. Vous pouvez réessayer, ou continuer.",
  "film.base": "Créez votre base",
  "film.harvest": "Récoltez",
  "film.army": "Créez une armée",
  "film.hero": "Renforcez votre héros",
  "film.zone": "Dominez votre zone",
  "film.world": "Dominez le monde",
  "film.free": "Gratuit",
  "film.fair": "Sans\npay to win",
  "film.nights": "Protection\nde vos nuits",
  "film.goal":
    "Collectionnez\net évoluez|pour devenir\nl’APEX|en\n{days} jours|parmi\nles {others} autres",
} as const;

export type ArrivalFilmTextKey = keyof typeof frArrivalFilm;
