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
    "Votre partie est gardée\u00a0: redemandez le lien ici, depuis «\u00a0Ma partie\u00a0», onglet Réglages.",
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
  "link.again": "Your game is safe: ask for the link again here, from “My game”, Settings tab.",
} as const satisfies Record<LinkTextKey, string>;
