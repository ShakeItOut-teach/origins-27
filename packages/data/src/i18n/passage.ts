export const frPassageEntry = {
  "passage.entry.title": "Le jeu sur l’écran d’accueil",
  "passage.entry.text": "Il s’ouvre comme une application, avec votre partie.",
  "passage.entry.how": "Voir comment faire",
  "passage.entry.type": "Taper le code",
  "passage.here.title": "Votre partie du navigateur",
  "passage.here.text": "Commencée dans Safari ou dans Chrome, elle peut venir ici.",
  "passage.find": "Retrouver ma partie",
} as const;

export type PassageEntryKey = keyof typeof frPassageEntry;

export const enPassageEntry = {
  "passage.entry.title": "The game on your home screen",
  "passage.entry.text": "It opens like an app, with your game in it.",
  "passage.entry.how": "See how",
  "passage.entry.type": "Type the code",
  "passage.here.title": "Your game from the browser",
  "passage.here.text": "Started in Safari or Chrome, it can come here.",
  "passage.find": "Find my game",
} as const satisfies Readonly<Record<PassageEntryKey, string>>;

export const frPassage = {
  "passage.app.the": "l’application",
  "passage.app.The": "L’application",
  "passage.app.this": "cette application",
  "passage.app.of": "de l’application",
  "passage.browser.the": "le navigateur",
  "passage.browser.The": "Le navigateur",
  "passage.browser.this": "ce navigateur",
  "passage.browser.of": "du navigateur",
  "passage.waiting": "Un instant…",
  "passage.install.title": "Mettre le jeu sur l’écran d’accueil",
  "passage.install.safari.share":
    "Touchez «\u00a0Partager\u00a0». S’il ne se voit pas, ouvrez d’abord le «\u00a0Menu de la page\u00a0», à côté de l’adresse.",
  "passage.install.safari.add": "Descendez, puis touchez «\u00a0Sur l’écran d’accueil\u00a0».",
  "passage.install.safari.done":
    "Laissez «\u00a0Ouvrir comme app web\u00a0» allumé, puis touchez «\u00a0Ajouter\u00a0».",
  "passage.install.chrome.share": "Touchez «\u00a0Partager\u00a0», à droite de l’adresse.",
  "passage.install.chrome.add":
    "Descendez, puis touchez «\u00a0Ajouter à l’écran d’accueil\u00a0».",
  "passage.install.chrome.done": "Touchez «\u00a0Ajouter\u00a0».",
  "passage.install.open":
    "Ouvrez Origins\u00a027 depuis l’écran d’accueil et touchez «\u00a0Retrouver ma partie\u00a0». Un code s’affiche\u00a0: revenez le taper ici.",
  "passage.type.title": "Emporter ma partie",
  "passage.type.text": "{There} affiche un code de huit chiffres. Tapez-le ici.",
  "passage.type.label": "Code affiché par {there}",
  "passage.type.warning":
    "Votre partie ira sur l’appareil qui affiche ce code. Ne tapez jamais un code donné par quelqu’un d’autre.",
  "passage.type.wrong": "Ce code n’est affiché nulle part. Relisez-le, chiffre par chiffre.",
  "passage.type.expired": "Ce code ne sert plus. Dans {there}, demandez-en un nouveau.",
  "passage.type.same":
    "Ce code vient de la partie déjà ouverte ici. Tapez celui que {there} affiche.",
  "passage.type.tooMany": "Trop d’essais. Réessayez dans dix minutes.",
  "passage.type.changed":
    "La partie ouverte ici a changé\u00a0: rien n’est parti. Pour emporter celle d’ici maintenant, touchez «\u00a0Continuer\u00a0».",
  "passage.confirm.title": "Votre partie va quitter {here}",
  "passage.confirm.text":
    "Elle s’ouvrira sur l’appareil qui affiche ce code, demandé {when}. Tout la suit\u00a0: votre cellule, vos héros et tout ce que vous avez gagné.",
  "passage.confirm.now": "il y a moins d’une minute",
  "passage.confirm.ago": "il y a {n}\u00a0min",
  "passage.confirm.after":
    "Elle ne s’ouvrira plus ici, à moins que vous ne la rameniez. Si ce code vient de quelqu’un d’autre, c’est lui qui aura votre partie.",
  "passage.confirm.yes": "Oui, emporter ma partie",
  "passage.confirm.no": "Non, la garder ici",
  "passage.ready.title": "Votre partie est prête à partir",
  "passage.ready.text": "Retournez dans {there}\u00a0: elle y arrive.",
  "passage.ready.left": "Sinon, elle revient ici dans {n}\u00a0min.",
  "passage.ready.cancel": "La garder ici",
  "passage.gone.title": "Votre partie est dans {there}",
  "passage.gone.app": "Ouvrez Origins\u00a027 depuis l’écran d’accueil pour la retrouver.",
  "passage.gone.browser": "Ouvrez origins27.com dans Safari ou dans Chrome pour la retrouver.",
  "passage.gone.back": "La ramener ici",
  "passage.ask.title": "Avez-vous déjà une partie\u00a0?",
  "passage.ask.text":
    "Commencée dans Safari ou dans Chrome, elle peut venir ici, entière et sans courriel.",
  "passage.ask.new": "Commencer une partie",
  "passage.code.title": "Votre partie va venir ici",
  "passage.code.label": "Votre code",
  "passage.code.browser": "Ouvrez le navigateur où vous jouez, Safari ou Chrome.",
  "passage.code.app": "Ouvrez Origins\u00a027 depuis l’écran d’accueil.",
  "passage.code.path":
    "Touchez «\u00a0Ma partie\u00a0», «\u00a0Réglages\u00a0», puis «\u00a0Taper le code\u00a0».",
  "passage.code.return": "Revenez ici\u00a0: votre partie arrive.",
  "passage.code.left": "Ce code sert encore {n}\u00a0min.",
  "passage.code.copy": "Copier le code",
  "passage.code.copied": "Code copié",
  "passage.lost": "Le jeu ne répond pas pour l’instant. Cet écran redemande tout seul.",
  "passage.expired.title": "Ce code ne sert plus",
  "passage.expired.text":
    "Il valait quinze minutes. Votre partie n’a pas bougé\u00a0: elle est toujours dans {there}.",
  "passage.expired.again": "Voir un nouveau code",
  "passage.choice.title": "Quelle partie garder\u00a0?",
  "passage.choice.text":
    "Il y a deux parties, et une seule reste. L’autre sera effacée pour de bon.",
  "passage.choice.place": "Dans {there}",
  "passage.choice.facts": "{nucleus} niveau {level}, commencée le {date}",
  "passage.choice.since": "Commencée le {date}",
  "passage.choice.nameless": "Partie sans nom",
  "passage.choice.keep": "Garder celle {of}",
  "passage.choice.later": "Décider plus tard",
  "passage.erase.title": "Effacer «\u00a0{name}\u00a0»\u00a0?",
  "passage.erase.text":
    "C’est la partie {of}. {facts}. Sa cellule, ses héros et tout le reste disparaissent, et personne ne pourra les retrouver.",
  "passage.erase.other": "«\u00a0{name}\u00a0» reste, et s’ouvre ici.",
  "passage.erase.no": "Revenir au choix",
  "passage.erase.yes": "Effacer cette partie",
  "passage.done.title": "Votre partie est ici",
  "passage.done.text": "Elle s’ouvre maintenant ici, et plus dans {there}.",
  "passage.done.stayed":
    "Vous gardez la partie qui était déjà ici. Celle {of} s’efface pour de bon.",
  "passage.done.notify":
    "Pour que le téléphone vous prévienne, allumez les notifications dans «\u00a0Ma partie\u00a0», onglet Réglages.",
  "passage.refused.title": "Cette partie ne s’ouvre pas",
  "passage.refused.text": "Rien n’a été effacé. Vous retrouvez la partie qui était déjà ici.",
  "passage.refused.kept":
    "Rien n’a été effacé, mais la partie qui était déjà ici ne s’ouvre plus. Celle {of} est gardée sur cet appareil.",
  "passage.refused.way":
    "Pour la jouer, touchez «\u00a0Continuer\u00a0», puis «\u00a0Rouvrir ma partie d’avant\u00a0».",
  "passage.failed.title": "Le jeu ne répond pas",
  "passage.failed.text": "Aucune partie n’est perdue. Vérifiez la connexion, puis réessayez.",
  "passage.full.title": "Cet appareil n’a plus de place",
  "passage.full.text": "Aucune partie n’est perdue. Libérez de la place, puis réessayez.",
} as const;

export type PassageTextKey = keyof typeof frPassage;

export const enPassage = {
  "passage.app.the": "the app",
  "passage.app.The": "The app",
  "passage.app.this": "this app",
  "passage.app.of": "in the app",
  "passage.browser.the": "the browser",
  "passage.browser.The": "The browser",
  "passage.browser.this": "this browser",
  "passage.browser.of": "in the browser",
  "passage.waiting": "One moment…",
  "passage.install.title": "Put the game on your home screen",
  "passage.install.safari.share":
    "Tap “Share”. If you cannot see it, open the “Page Menu” first, next to the address.",
  "passage.install.safari.add": "Scroll down, then tap “Add to Home Screen”.",
  "passage.install.safari.done": "Leave “Open as Web App” on, then tap “Add”.",
  "passage.install.chrome.share": "Tap “Share”, to the right of the address.",
  "passage.install.chrome.add": "Scroll down, then tap “Add to Home Screen”.",
  "passage.install.chrome.done": "Tap “Add”.",
  "passage.install.open":
    "Open Origins\u00a027 from your home screen and tap “Find my game”. A code appears: come back and type it here.",
  "passage.type.title": "Take my game with me",
  "passage.type.text": "{There} shows an eight-digit code. Type it here.",
  "passage.type.label": "Code shown by {there}",
  "passage.type.warning":
    "Your game will go to the device showing this code. Never type a code given by someone else.",
  "passage.type.wrong": "This code is not shown anywhere. Read it again, digit by digit.",
  "passage.type.expired": "This code no longer works. In {there}, ask for a new code.",
  "passage.type.same":
    "This code comes from the game already open here. Type the code {there} shows.",
  "passage.type.tooMany": "Too many tries. Try again in ten minutes.",
  "passage.type.changed":
    "The game open here has changed: nothing has left. To take the one open here now, tap “Continue”.",
  "passage.confirm.title": "Your game is about to leave {here}",
  "passage.confirm.text":
    "It will open on the device showing this code, requested {when}. Everything follows: your cell, your heroes and all you have earned.",
  "passage.confirm.now": "less than a minute ago",
  "passage.confirm.ago": "{n}\u00a0min ago",
  "passage.confirm.after":
    "It will no longer open here, unless you bring it back. If this code comes from someone else, they will have your game.",
  "passage.confirm.yes": "Yes, take my game",
  "passage.confirm.no": "No, keep it here",
  "passage.ready.title": "Your game is ready to leave",
  "passage.ready.text": "Go back to {there}: it arrives there.",
  "passage.ready.left": "Otherwise, it comes back here in {n}\u00a0min.",
  "passage.ready.cancel": "Keep it here",
  "passage.gone.title": "Your game is in {there}",
  "passage.gone.app": "Open Origins\u00a027 from your home screen to find it.",
  "passage.gone.browser": "Open origins27.com in Safari or Chrome to find it.",
  "passage.gone.back": "Bring it back here",
  "passage.ask.title": "Do you already have a game?",
  "passage.ask.text": "Started in Safari or Chrome, it can come here, whole and without an email.",
  "passage.ask.new": "Start a game",
  "passage.code.title": "Your game is coming here",
  "passage.code.label": "Your code",
  "passage.code.browser": "Open the browser you play in, Safari or Chrome.",
  "passage.code.app": "Open Origins\u00a027 from your home screen.",
  "passage.code.path": "Tap “My game”, “Settings”, then “Type the code”.",
  "passage.code.return": "Come back here: your game arrives.",
  "passage.code.left": "This code still works for {n}\u00a0min.",
  "passage.code.copy": "Copy the code",
  "passage.code.copied": "Code copied",
  "passage.lost": "The game is not answering right now. This screen keeps asking on its own.",
  "passage.expired.title": "This code no longer works",
  "passage.expired.text":
    "It lasted fifteen minutes. Your game has not moved: it is still in {there}.",
  "passage.expired.again": "See a new code",
  "passage.choice.title": "Which game do you keep?",
  "passage.choice.text":
    "There are two games, and only one stays. The other will be erased for good.",
  "passage.choice.place": "In {there}",
  "passage.choice.facts": "{nucleus} level {level}, started on {date}",
  "passage.choice.since": "Started on {date}",
  "passage.choice.nameless": "Game without a name",
  "passage.choice.keep": "Keep the game {of}",
  "passage.choice.later": "Decide later",
  "passage.erase.title": "Erase “{name}”?",
  "passage.erase.text":
    "This is the game {of}. {facts}. Its cell, its heroes and everything else disappear, and nobody can bring them back.",
  "passage.erase.other": "“{name}” stays, and opens here.",
  "passage.erase.no": "Back to the choice",
  "passage.erase.yes": "Erase this game",
  "passage.done.title": "Your game is here",
  "passage.done.text": "It now opens here, and no longer in {there}.",
  "passage.done.stayed":
    "You keep the game that was already here. The one {of} is being erased for good.",
  "passage.done.notify":
    "To have your phone alert you, turn notifications on in “My game”, Settings tab.",
  "passage.refused.title": "This game does not open",
  "passage.refused.text": "Nothing was erased. You are back in the game that was already here.",
  "passage.refused.kept":
    "Nothing was erased, but the game that was already here no longer opens. The one {of} is kept on this device.",
  "passage.refused.way": "To play it, tap “Continue”, then “Open my previous game again”.",
  "passage.failed.title": "The game is not answering",
  "passage.failed.text": "No game is lost. Check the connection, then try again.",
  "passage.full.title": "This device is out of space",
  "passage.full.text": "No game is lost. Free up some space, then try again.",
} as const satisfies Readonly<Record<PassageTextKey, string>>;
