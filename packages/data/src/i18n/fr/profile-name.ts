export const frProfileName = {
  "name.edit": "Changer de nom",
  "name.label": "Votre nom",
  "name.cancel": "Annuler",
  "name.hint": "Tout le monde le verra. Un changement par semaine.",
  "name.choose": "Choisir ce nom",
  "name.choose.wait": "Choisir ce nom…",
  "name.changed": "Nom changé",
  "name.unread": "Le serveur n’a pas répondu.",
  "name.short": "Il faut au moins {min} caractères.",
  "name.long": "{max} caractères au plus.",
  "name.characters": "Lettres, chiffres, espace, tiret et apostrophe seulement.",
  "name.letters": "Il faut au moins deux lettres.",
  "name.reserved": "Ce nom est réservé à l’équipe du jeu.",
  "name.latin": "Ce nom est celui d’un organisme du jeu.",
  "name.insult": "Ce nom n’est pas permis. Essayez-en un autre.",
  "name.taken": "Ce nom est déjà pris. Essayez-en un autre.",
  "name.tooSoon": "Prochain changement dans {t}.",
  "name.sanctioned": "Pas de changement de nom pendant une sanction.",
  "name.failed": "Le nom n’est pas parti. Réessayez dans un instant.",
} as const;

export type ProfileNameTextKey = keyof typeof frProfileName;
