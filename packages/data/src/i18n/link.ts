/**
 * Les textes de la fiche qui suit le retour d'un lien reçu par e-mail. Ils sont rangés à part,
 * hors des tables `fr` et `en` : la fiche se charge à la demande, et ses textes avec elle
 * (règle F-15). Chaque clé existe dans les deux langues.
 */
export const frLink = {
  "link.linked.title": "Votre courriel est lié",
  "link.linked.text":
    "Votre partie est liée à ce courriel. Pour la retrouver ailleurs, demandez le lien sur l’autre appareil.",
  "link.notHere.title": "Ce lien n’a pas été demandé ici",
  "link.notHere.text":
    "Un lien ne s’ouvre que sur l’appareil et dans le navigateur qui l’ont demandé.",
  "link.expired.title": "Ce lien a expiré",
  "link.expired.text": "Un lien ne sert qu’une fois, et peu de temps.",
  "link.failed.title": "Le lien ne s’est pas ouvert",
  "link.failed.text": "Le serveur n’a pas répondu. Vérifiez la connexion, puis réessayez.",
  "link.retry": "Réessayer",
  "link.again":
    "Votre partie n’a pas bougé : redemandez le lien ici, depuis « Ma partie », onglet Réglages.",
  "link.kept.title": "Votre partie d’avant est gardée",
  "link.kept.text":
    "Ce courriel avait déjà une partie\u00a0: c’est elle qui s’ouvre. Celle que vous jouiez ici n’est pas effacée.",
  "link.kept.where":
    "Elle vous attend sur cet appareil, dans ce navigateur\u00a0: «\u00a0Ma partie\u00a0», onglet Réglages.",
  "link.kept.back": "Rouvrir ma partie d’avant",
  "link.kept.menu": "Une autre partie gardée ici",
  "link.kept.since": "Gardée depuis le {date}. En l’ouvrant, vous gardez celle-ci à sa place.",
  "link.kept.open": "Ouvrir cette partie",
  "link.kept.opening": "Ouverture…",
  "link.kept.gone": "Votre autre partie ne s’ouvre plus",
  "link.kept.stays": "Celle que vous jouez maintenant ne change pas.",
} as const;

export type LinkTextKey = keyof typeof frLink;

export const enLink = {
  "link.linked.title": "Your email is linked",
  "link.linked.text":
    "Your game is linked to this email. To find it elsewhere, ask for the link on the other device.",
  "link.notHere.title": "This link was not requested here",
  "link.notHere.text": "A link only opens on the device and in the browser that asked for it.",
  "link.expired.title": "This link has expired",
  "link.expired.text": "A link works once, for a short time.",
  "link.failed.title": "The link did not open",
  "link.failed.text": "The server did not answer. Check the connection, then try again.",
  "link.retry": "Try again",
  "link.again":
    "Your game has not moved: ask for the link again here, from “My game”, Settings tab.",
  "link.kept.title": "Your previous game is kept",
  "link.kept.text":
    "This email already had a game: that one opens. The game you were playing here is not erased.",
  "link.kept.where": "It waits on this device, in this browser: “My game”, Settings tab.",
  "link.kept.back": "Open my previous game again",
  "link.kept.menu": "Another game kept here",
  "link.kept.since": "Kept since {date}. Opening it keeps this one in its place.",
  "link.kept.open": "Open this game",
  "link.kept.opening": "Opening…",
  "link.kept.gone": "Your other game no longer opens",
  "link.kept.stays": "The game you are playing now does not change.",
} as const satisfies Record<LinkTextKey, string>;
