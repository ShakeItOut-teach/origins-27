/**
 * Les textes du déménagement vers la nouvelle adresse du jeu (ADR 0132) : l'attente, puis la
 * fenêtre. Ils sont rangés à part, hors des tables `fr` et `en` : l'une et l'autre se chargent à
 * la demande, et leurs textes avec elles (règle F-15). Chaque clé existe dans les deux langues.
 */
export const frAddress = {
  "address.moved.title": "Origins\u00a027 a une nouvelle adresse",
  "address.moved.text":
    "Votre partie a suivi\u00a0: elle se joue maintenant sur origins27.com. Gardez cette adresse dans vos favoris.",
  "address.moved.again":
    "Le jeu était installé sur votre écran d’accueil, ou vous prévenait par des notifications\u00a0? Installez-le de nouveau, et rallumez les notifications depuis «\u00a0Ma partie\u00a0», onglet Réglages.",
  "address.failed.title": "Votre partie n’a pas déménagé",
  "address.failed.conflict":
    "Une autre partie est déjà ouverte à cette adresse, dans ce navigateur. Votre partie de l’ancienne adresse n’a pas bougé\u00a0: elle vous y attend.",
  "address.failed.expired":
    "Le déménagement a pris trop de temps. Votre partie n’a pas bougé\u00a0: elle vous attend à l’ancienne adresse.",
  "address.failed.network": "Le serveur n’a pas répondu. Vérifiez la connexion, puis réessayez.",
  "address.back": "Retrouver ma partie",
  "address.retry": "Réessayer",
  "address.stay.title": "Votre partie est restée ici",
  "address.stay.text":
    "Origins\u00a027 se joue maintenant sur origins27.com. Votre partie n’a pas pu y déménager\u00a0; elle continue ici, sans rien perdre.",
  "address.stay.move": "Emporter ma partie",
  "address.unreachable.title": "Votre partie est en route",
  "address.wait.title": "Votre partie déménage",
  "address.wait.text": "Un instant, elle part pour origins27.com.",
  "address.unreachable.text":
    "Le serveur n’a pas répondu. Votre partie est gardée\u00a0: vérifiez la connexion, puis réessayez.",
} as const;

export type AddressTextKey = keyof typeof frAddress;

export const enAddress = {
  "address.moved.title": "Origins 27 has a new address",
  "address.moved.text":
    "Your game came along: it is now played at origins27.com. Keep this address in your bookmarks.",
  "address.moved.again":
    "Was the game installed on your home screen, or sending you notifications? Install it again, and turn notifications back on from “My game”, Settings tab.",
  "address.failed.title": "Your game did not move",
  "address.failed.conflict":
    "Another game is already open at this address, in this browser. Your game from the old address has not moved: it is waiting for you there.",
  "address.failed.expired":
    "The move took too long. Your game has not moved: it is waiting for you at the old address.",
  "address.failed.network": "The server did not answer. Check the connection, then try again.",
  "address.back": "Find my game",
  "address.retry": "Try again",
  "address.stay.title": "Your game stayed here",
  "address.stay.text":
    "Origins 27 is now played at origins27.com. Your game could not move there; it carries on here, with nothing lost.",
  "address.stay.move": "Take my game along",
  "address.unreachable.title": "Your game is on its way",
  "address.wait.title": "Your game is moving",
  "address.wait.text": "One moment, it is on its way to origins27.com.",
  "address.unreachable.text":
    "The server did not answer. Your game is safe: check the connection, then try again.",
} as const satisfies Record<AddressTextKey, string>;
