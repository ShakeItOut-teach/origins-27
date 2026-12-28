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
  "link.kept.note":
    "Ouvrez le lien sur cet appareil, dans ce navigateur. Si ce courriel a déjà une partie, le lien l’ouvrira ici à la place de celle-ci, que vous risquez de ne plus pouvoir rouvrir.",
  "link.kept.title": "Votre partie d’avant est gardée",
  "link.kept.text":
    "Une autre partie est ouverte ici. Celle que vous jouiez avant d’ouvrir un lien n’est pas effacée.",
  "link.kept.where":
    "Elle vous attend sur cet appareil, dans ce navigateur\u00a0: «\u00a0Ma partie\u00a0», onglet Réglages.",
  "link.kept.back": "Rouvrir ma partie d’avant",
  "link.kept.back.wait": "Rouvrir ma partie d’avant…",
  "link.kept.menu": "Une autre partie gardée ici",
  "link.kept.since": "Gardée depuis le {date}. En l’ouvrant, vous gardez celle-ci à sa place.",
  "link.kept.alone": "Gardée depuis le {date}.",
  "link.kept.open": "Ouvrir cette partie",
  "link.kept.open.wait": "Ouvrir cette partie…",
  "link.kept.full":
    "Cet appareil n’a pas pu enregistrer le changement. Libérez de la place, puis réessayez.",
  "link.kept.gone": "Votre autre partie ne s’ouvre plus",
  "link.kept.lost":
    "Cet appareil n’a plus accès à votre autre partie. Si elle est liée à un courriel, donnez-le dans «\u00a0Ma partie\u00a0», onglet Réglages, ici ou dans un autre navigateur.",
  "link.kept.lostAlone":
    "Cet appareil n’a plus accès à votre autre partie. Si elle est liée à un courriel, donnez-le dans un autre navigateur\u00a0: «\u00a0Ma partie\u00a0», onglet Réglages.",
  "link.kept.stays": "Celle que vous jouez maintenant ne change pas.",
  "link.kept.remove": "Retirer de la liste",
  "link.kept.forget": "Retirer de cet appareil",
  "link.kept.forget.text":
    "Cet appareil n’ouvrira plus cette partie. Si aucun courriel n’y est lié, elle sera perdue pour de bon.",
  "link.kept.forget.no": "Non, la garder",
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
  "link.kept.note":
    "Open the link on this device, in this browser. If this email already has a game, the link will open it here instead of this one, which you may not be able to open again.",
  "link.kept.title": "Your previous game is kept",
  "link.kept.text":
    "Another game is open here. The one you were playing before opening a link is not erased.",
  "link.kept.where": "It waits on this device, in this browser: “My game”, Settings tab.",
  "link.kept.back": "Open my previous game again",
  "link.kept.back.wait": "Open my previous game again…",
  "link.kept.menu": "Another game kept here",
  "link.kept.since": "Kept since {date}. Opening it keeps this one in its place.",
  "link.kept.alone": "Kept since {date}.",
  "link.kept.open": "Open this game",
  "link.kept.open.wait": "Open this game…",
  "link.kept.full": "This device could not save the change. Free up some space, then try again.",
  "link.kept.gone": "Your other game no longer opens",
  "link.kept.lost":
    "This device can no longer reach your other game. If it is linked to an email, give it in “My game”, Settings tab, here or in another browser.",
  "link.kept.lostAlone":
    "This device can no longer reach your other game. If it is linked to an email, give it in another browser: “My game”, Settings tab.",
  "link.kept.stays": "The game you are playing now does not change.",
  "link.kept.remove": "Remove from the list",
  "link.kept.forget": "Remove from this device",
  "link.kept.forget.text":
    "This device will no longer open this game. If no email is linked to it, it is lost for good.",
  "link.kept.forget.no": "No, keep it",
} as const satisfies Record<LinkTextKey, string>;
